import {
  isAwayLocation,
  isCityLocation,
  isMeowLocation,
  ROSTER_SOFT_CAP,
  Schema,
  type MapLocation,
  type RosterMember,
} from '../../schema';
import type { ArchivedRosterMember, RosterArchiveMap } from './roster-archive';

export interface CompanionOption {
  id: string;
  name: string;
  kind: 'heroine' | 'roster';
  roleLabel: string;
  location: MapLocation;
  colorHex?: string;
}

export type TravelMode = 'city_outbound' | 'meow_outbound' | 'return_to_park' | 'park_private_move';

export interface TravelPlanOptions {
  /** When returning from Meow Planet, prompt the story/MVU layer to register any brought-back wild heteromorph into 名册. */
  captureNewHeteromorph?: boolean;
}

export interface TravelPlanResult {
  mode: TravelMode;
  nextData: Schema;
  from: MapLocation;
  to: MapLocation;
  moved: boolean;
  companionNames: string[];
  existingAtDestNames: string[];
  lvqingqingAccompanying: boolean;
  stationedAtDest: Array<{ name: string; member: ArchivedRosterMember }>;
  returningFromMeow: boolean;
  captureRosterCheck: boolean;
  rosterCount: number;
  rosterCap: number;
}

function escapeAttr(text: string): string {
  return text.replace(/["<>]/g, '').replace(/\s+/g, ' ').trim();
}

function cloneSchema(src: Schema): Schema {
  const rosterCopy: Record<string, RosterMember> = {};
  for (const [k, v] of Object.entries(src.名册)) {
    rosterCopy[k] = { ...v };
  }
  return {
    系统: { ...src.系统 },
    吕青青: { ...src.吕青青 },
    吴恬恬: { ...src.吴恬恬 },
    谭丧丧: { ...src.谭丧丧 },
    名册: rosterCopy,
  };
}

/**
 * Returns everyone currently accompanying the player outside the park (either in city locations or on Meow Planet).
 * These members MUST always return to the park with the player to prevent stranding bugs.
 */
export function listOutingCompanionsAway(
  data: Schema,
): Array<{ id: string; name: string; kind: 'heroine' | 'roster' }> {
  const list: Array<{ id: string; name: string; kind: 'heroine' | 'roster' }> = [];
  if (isAwayLocation(data.吕青青.位置)) {
    list.push({ id: 'heroine:吕青青', name: '吕青青', kind: 'heroine' });
  }
  if (data.吴恬恬.已入园 && isAwayLocation(data.吴恬恬.位置)) {
    list.push({ id: 'heroine:吴恬恬', name: '吴恬恬', kind: 'heroine' });
  }
  if (data.谭丧丧.已入园 && isAwayLocation(data.谭丧丧.位置)) {
    list.push({ id: 'heroine:谭丧丧', name: '谭丧丧', kind: 'heroine' });
  }
  for (const [name, member] of Object.entries(data.名册)) {
    if (isAwayLocation(member.位置)) {
      list.push({ id: `roster:${name}`, name, kind: 'roster' });
    }
  }
  return list;
}

/** Backwards-compatible alias for city-era callers. */
export const listOutingCompanionsInCity = listOutingCompanionsAway;

/**
 * Lists characters already present at the destination room/location BEFORE the move
 * (excluding those who are traveling with the player).
 */
function listExistingOccupantsAt(
  data: Schema,
  archive: RosterArchiveMap,
  destination: MapLocation,
  travelingNames: Set<string>,
): string[] {
  const names: string[] = [];
  if (data.吕青青.位置 === destination && !travelingNames.has('吕青青')) {
    names.push('吕青青');
  }
  if (data.吴恬恬.已入园 && data.吴恬恬.位置 === destination && !travelingNames.has('吴恬恬')) {
    names.push('吴恬恬');
  }
  if (data.谭丧丧.已入园 && data.谭丧丧.位置 === destination && !travelingNames.has('谭丧丧')) {
    names.push('谭丧丧');
  }
  for (const [name, member] of Object.entries(data.名册)) {
    if (member.位置 === destination && !travelingNames.has(name)) {
      names.push(name);
    }
  }
  if (isCityLocation(destination)) {
    for (const [name, member] of Object.entries(archive)) {
      if (member.工作地点 === destination && !travelingNames.has(name)) {
        names.push(name);
      }
    }
  }
  return names;
}

/**
 * Computes the next variable snapshot across all four movement flows:
 * 1. `city_outbound`: Heading to a city location (selected companions move with player; unselected stay inside park).
 * 2. `meow_outbound`: Opening a high-tech interplanetary portal to a Meow Planet zone (selected companions enter portal with player).
 * 3. `return_to_park`: Returning from city or Meow Planet to any park room (ALL away companions are MANDATORILY brought back;
 *    when returning from Meow Planet, optionally runs the wild-heteromorph roster registration check).
 * 4. `park_private_move`: Pulling specific chosen characters privately into a target park room (others stay where they are).
 */
export function applyMapTravelState(
  data: Schema,
  archive: RosterArchiveMap,
  destination: MapLocation,
  selectedCompanionIds: readonly string[],
  options: TravelPlanOptions = {},
): TravelPlanResult {
  const draft = cloneSchema(data);
  const from = draft.系统.玩家位置;
  const to = destination;
  const moved = from !== to;

  const fromAway = isAwayLocation(from);
  const fromMeow = isMeowLocation(from);
  const toCity = isCityLocation(to);
  const toMeow = isMeowLocation(to);
  const mode: TravelMode = toMeow
    ? 'meow_outbound'
    : toCity
      ? 'city_outbound'
      : fromAway
        ? 'return_to_park'
        : 'park_private_move';

  draft.系统.玩家位置 = to;

  const companionNames: string[] = [];
  let lvqingqingAccompanying = false;
  let wutiantianAccompanying = false;
  let tansangsangAccompanying = false;
  const wttJoined = draft.吴恬恬.已入园 === true;
  const tssJoined = draft.谭丧丧.已入园 === true;

  if (mode === 'return_to_park') {
    // Mandatory full-party return: every heroine/roster member currently away returns with the player.
    const awayParty = listOutingCompanionsAway(data);
    for (const member of awayParty) {
      companionNames.push(member.name);
      if (member.id === 'heroine:吕青青') {
        lvqingqingAccompanying = true;
        draft.吕青青.位置 = to;
        draft.吕青青.在场 = true;
      } else if (member.id === 'heroine:吴恬恬' && wttJoined) {
        wutiantianAccompanying = true;
        draft.吴恬恬.位置 = to;
        draft.吴恬恬.在场 = true;
      } else if (member.id === 'heroine:谭丧丧' && tssJoined) {
        tansangsangAccompanying = true;
        draft.谭丧丧.位置 = to;
        draft.谭丧丧.在场 = true;
      } else if (draft.名册[member.name]) {
        draft.名册[member.name].位置 = to;
      }
    }
    if (!lvqingqingAccompanying) {
      draft.吕青青.在场 = draft.吕青青.位置 === to;
    }
    if (wttJoined && !wutiantianAccompanying) {
      draft.吴恬恬.在场 = draft.吴恬恬.位置 === to;
    }
    if (tssJoined && !tansangsangAccompanying) {
      draft.谭丧丧.在场 = draft.谭丧丧.位置 === to;
    }
  } else if (mode === 'city_outbound' || mode === 'meow_outbound') {
    const companionSet = new Set(selectedCompanionIds);
    if (companionSet.has('heroine:吕青青')) {
      lvqingqingAccompanying = true;
      draft.吕青青.在场 = true;
      draft.吕青青.位置 = to;
      companionNames.push('吕青青');
    } else {
      draft.吕青青.在场 = false;
      if (isAwayLocation(draft.吕青青.位置)) {
        draft.吕青青.位置 = '办公区';
      }
    }

    if (wttJoined) {
      if (companionSet.has('heroine:吴恬恬')) {
        wutiantianAccompanying = true;
        draft.吴恬恬.在场 = true;
        draft.吴恬恬.位置 = to;
        companionNames.push('吴恬恬');
      } else {
        draft.吴恬恬.在场 = false;
        if (isAwayLocation(draft.吴恬恬.位置)) {
          draft.吴恬恬.位置 = '办公区';
        }
      }
    } else {
      draft.吴恬恬.在场 = false;
    }

    if (tssJoined) {
      if (companionSet.has('heroine:谭丧丧')) {
        tansangsangAccompanying = true;
        draft.谭丧丧.在场 = true;
        draft.谭丧丧.位置 = to;
        companionNames.push('谭丧丧');
      } else {
        draft.谭丧丧.在场 = false;
        if (isAwayLocation(draft.谭丧丧.位置)) {
          draft.谭丧丧.位置 = '办公区';
        }
      }
    } else {
      draft.谭丧丧.在场 = false;
    }

    for (const [name, member] of Object.entries(draft.名册)) {
      if (companionSet.has(`roster:${name}`)) {
        member.位置 = to;
        companionNames.push(name);
      } else if (isAwayLocation(member.位置)) {
        // Never leave an unselected park roster member stranded outside.
        member.位置 = '办公区';
      }
    }
  } else {
    // park_private_move: selectively pull chosen girls into target park room; everyone else stays put.
    const companionSet = new Set(selectedCompanionIds);
    if (companionSet.has('heroine:吕青青')) {
      lvqingqingAccompanying = true;
      draft.吕青青.位置 = to;
      draft.吕青青.在场 = true;
      companionNames.push('吕青青');
    } else {
      draft.吕青青.在场 = draft.吕青青.位置 === to;
    }

    if (wttJoined) {
      if (companionSet.has('heroine:吴恬恬')) {
        wutiantianAccompanying = true;
        draft.吴恬恬.位置 = to;
        draft.吴恬恬.在场 = true;
        companionNames.push('吴恬恬');
      } else {
        draft.吴恬恬.在场 = draft.吴恬恬.位置 === to;
      }
    } else {
      draft.吴恬恬.在场 = false;
    }

    if (tssJoined) {
      if (companionSet.has('heroine:谭丧丧')) {
        tansangsangAccompanying = true;
        draft.谭丧丧.位置 = to;
        draft.谭丧丧.在场 = true;
        companionNames.push('谭丧丧');
      } else {
        draft.谭丧丧.在场 = draft.谭丧丧.位置 === to;
      }
    } else {
      draft.谭丧丧.在场 = false;
    }

    for (const [name, member] of Object.entries(draft.名册)) {
      if (companionSet.has(`roster:${name}`)) {
        member.位置 = to;
        companionNames.push(name);
      }
    }
  }

  const travelingSet = new Set(companionNames);
  const existingAtDestNames = listExistingOccupantsAt(data, archive, to, travelingSet);

  const stationedAtDest: Array<{ name: string; member: ArchivedRosterMember }> = [];
  if (toCity) {
    for (const [name, member] of Object.entries(archive)) {
      if (member.工作地点 === to) {
        stationedAtDest.push({ name, member });
      }
    }
  }

  const returningFromMeow = mode === 'return_to_park' && fromMeow;
  const rosterCount = Object.keys(draft.名册).length;
  const captureRosterCheck = returningFromMeow
    ? options.captureNewHeteromorph !== false
    : false;

  return {
    mode,
    nextData: Schema.parse(draft),
    from,
    to,
    moved,
    companionNames,
    existingAtDestNames,
    lvqingqingAccompanying,
    stationedAtDest,
    returningFromMeow,
    captureRosterCheck,
    rosterCount,
    rosterCap: ROSTER_SOFT_CAP,
  };
}

export function buildMapTravelPrompt(
  playerInput: string,
  plan: TravelPlanResult,
): string {
  const dayText = `第${plan.nextData.系统.天数}天`;
  const slotText = plan.nextData.系统.时段;

  const destWhoText =
    plan.existingAtDestNames.length > 0 ? plan.existingAtDestNames.join('、') : '暂无他人';

  let routeText: string;
  let metaText: string;

  if (plan.mode === 'park_private_move') {
    if (plan.companionNames.length > 0) {
      routeText = `单独把【${plan.companionNames.join('、')}】带去了【${plan.to}】`;
    } else if (plan.moved) {
      routeText = `从【${plan.from}】独自前往【${plan.to}】`;
    } else {
      routeText = `停留在【${plan.to}】`;
    }
    metaText = `目的地有：${destWhoText}`;
  } else if (plan.mode === 'meow_outbound') {
    const companionText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '独自前往';
    routeText = plan.moved
      ? `开启高科技传送门，从【${plan.from}】前往【${plan.to}】`
      : `停留在【${plan.to}】继续探索`;
    metaText = `同行：${companionText} ｜ 跨星际传送门`;
  } else if (plan.mode === 'return_to_park') {
    const companionText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '独自返回';
    routeText = plan.returningFromMeow
      ? `开启传送门，从【${plan.from}】返回园区【${plan.to}】`
      : `从【${plan.from}】返回园区【${plan.to}】`;
    metaText = plan.returningFromMeow
      ? `随行：${companionText} ｜ 室内原有：${destWhoText}${plan.captureRosterCheck ? ' ｜ 结算新异种娘入册' : ''}`
      : `随行：${companionText} ｜ 室内原有：${destWhoText}`;
  } else {
    const companionText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '独自前往';
    routeText = plan.moved
      ? `从【${plan.from}】移动到【${plan.to}】`
      : `停留在【${plan.to}】`;
    metaText = `同行：${companionText} ｜ 目的地有：${destWhoText}`;
  }

  const stationedSummary =
    plan.mode === 'meow_outbound'
      ? '- 本区域属于魔法中世纪异种星球（喵星）野生据点，无园区外派岗位；请紧扣当前喵星区域生态、饥饿可怜的野生小型异种娘反应以及上方{{user}}指定想寻找的异种娘类型展开探索遭遇。'
      : plan.stationedAtDest.length > 0
        ? plan.stationedAtDest
            .map(
              item =>
                `- ${item.name}（${item.member.种族}｜${item.member.当前职业}｜${item.member.服装风格}｜${item.member.岗位适配度}｜${item.member.$驯服阶段}/${item.member.$信任阶段}）`,
            )
            .join('\n')
        : isCityLocation(plan.to)
          ? '- 当前暂无园区外派异种娘驻扎在此地（可作为城市逛街、踩点或日常遭遇自由展开）。'
          : plan.existingAtDestNames.length > 0
            ? `- 目的地房间「${plan.to}」原本在场人员：${plan.existingAtDestNames.join('、')}`
            : `- 目的地房间「${plan.to}」目前暂无其他人在场，环境私密安静。`;

  const presentHeroines: string[] = [];
  if (plan.nextData.吕青青.在场) {
    presentHeroines.push(
      plan.lvqingqingAccompanying
        ? '核心主角吕青青正与{{user}}同行到达此地'
        : `核心主角吕青青原本就在「${plan.to}」`,
    );
  }
  if (plan.nextData.吴恬恬.已入园 && plan.nextData.吴恬恬.在场) {
    presentHeroines.push(
      plan.companionNames.includes('吴恬恬')
        ? '核心主角吴恬恬正与{{user}}同行到达此地'
        : `核心主角吴恬恬原本就在「${plan.to}」`,
    );
  }
  if (plan.nextData.谭丧丧.已入园 && plan.nextData.谭丧丧.在场) {
    presentHeroines.push(
      plan.companionNames.includes('谭丧丧')
        ? '核心主角谭丧丧正与{{user}}同行到达此地'
        : `核心主角谭丧丧原本就在「${plan.to}」`,
    );
  }
  const presenceRule =
    presentHeroines.length > 0
      ? `${presentHeroines.join('；')}，请自然衔接她们的在场表现与互动反应。未随行且不在该地点的其他核心主角严禁凭空瞬移出场或无故变动其数值。`
      : '本次无核心主角随行或同处此地（在场标记已设为 false），严禁让未随行的主角凭空瞬移出场或无故变动其数值。';

  let modeDirective: string;
  if (plan.mode === 'park_private_move') {
    modeDirective =
      plan.companionNames.length > 0
        ? `本次为园区内私密/点名带人行动：{{user}}只单独叫上了【${plan.companionNames.join('、')}】前往【${plan.to}】，其他未选中的角色留在各自原房间不会跟来；若目的地原本已有他人在场（${destWhoText}），请自然体现现场相遇感。`
        : `本次为园区内独自移动：{{user}}独自前往【${plan.to}】，请承接该房间内原本在场人员（${destWhoText}）的自然反应。`;
  } else if (plan.mode === 'meow_outbound') {
    const showOffHint =
      plan.companionNames.length > 0
        ? `同行同伴【${plan.companionNames.join('、')}】随{{user}}一起跨入高科技传送门抵达喵星，她们干净柔顺、衣食无忧的现代模样在饥饿野生异种娘眼中极具震撼与反差感。`
        : '{{user}}独自激活跨星际高科技传送门抵达喵星，全程保留纳米机器人贴身护体与随身乌托邦高科技装备/零食。';
    modeDirective = `本次为跨星际传送门前往喵星探索与打猎行程：${showOffHint} 请严格切换为剑与魔法的中世纪奇幻异星环境，并紧扣上方{{user}}写下的前因或指定寻找的异种娘类型展开遭遇。`;
  } else if (plan.mode === 'return_to_park') {
    if (plan.returningFromMeow) {
      const partyText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '无，独自返园';
      const slotsLeft = Math.max(0, plan.rosterCap - plan.rosterCount);
      let captureNote: string;
      if (plan.captureRosterCheck && slotsLeft > 0) {
        captureNote = `【离开喵星 · 新异种娘入册判定（当前名册 ${plan.rosterCount}/${plan.rosterCap}，剩余空位 ${slotsLeft}）】若在刚结束的喵星探索中{{user}}成功收买、哄乖、抱走或带回了新的野生异种娘，请在本次返园正文中清晰写出她随{{user}}跨过传送门抵达园区「${plan.to}」时的震撼好奇反应，并明确交代她的姓名、种族、外貌特征、性格与态度（后台变量系统将据此把她正式登记入园区名册，初始落点为「${plan.to}」，好感与服从依收买安抚程度结算）；若本次只是空手逛逛并未带回新异种娘，则不要凭空捏造新人入册。`;
      } else if (plan.captureRosterCheck && slotsLeft === 0) {
        captureNote = `【园区名册提醒】当前在园名册已满（${plan.rosterCount}/${plan.rosterCap}），无法再自动登记新成员；若带回了新异种娘，请在剧情中自然安顿或提醒可先去 3F 老板办公室外派空出名额。`;
      } else {
        captureNote = '本次离开喵星选择空手返园（不新增园区名册），仅随行同伴一并安全返回园区。';
      }
      modeDirective = `本次为开启高科技传送门离开喵星、返回地球拌面园区「${plan.to}」：随行的所有同伴（${partyText}）均已一并安全返园，环境恢复为 2099 地球乌托邦现代园区。${captureNote}`;
    } else {
      modeDirective = `本次为结束城外行程统一返回园区：随行的所有同伴（${plan.companionNames.length > 0 ? plan.companionNames.join('、') : '无，独自返园'}）均已与{{user}}一并安全回到园区【${plan.to}】，绝无任何人遗留在城外。`;
    }
  } else {
    modeDirective =
      '本次为前往城市合作地点行程，请结合当前地点的环境细节与在岗外派异种娘完整档案展开生动抵达与重逢剧情。';
  }

  const hiddenBlock = [
    `<MapTravelEvent day="${escapeAttr(dayText)}" slot="${escapeAttr(slotText)}" route="${escapeAttr(routeText)}" companions="${escapeAttr(metaText)}">`,
    `【系统事件 · 移动与场景转场】`,
    `- 时间：${dayText} · ${slotText}`,
    `- 行动轨迹：{{user}}${routeText}`,
    `- 行程详情：${metaText}`,
    `- 目的地在岗/在场情况：`,
    stationedSummary,
    `- 转场规则：${modeDirective}`,
    `- 主角在场约束：${presenceRule}`,
    `- 演出要求：请紧扣上方{{user}}亲手写下的前因与自由行动展开剧情；系统已预先同步本次出行位置与随行角色，正文只需专注描写故事，严禁在正文中输出任何变量更新标签或 JSON 代码。`,
    `</MapTravelEvent>`,
  ].join('\n');

  const trimmed = playerInput.trim();
  return trimmed ? `${trimmed}\n\n${hiddenBlock}` : hiddenBlock;
}

export async function sendMapTravelPrompt(source: 'tavern' | 'preview', prompt: string): Promise<void> {
  if (source === 'preview') return;
  await createChatMessages([{ role: 'user', message: prompt, is_hidden: false }], {
    insert_before: 'end',
    refresh: 'affected',
  });
  await triggerSlash('/trigger');
}
