import {
  isCityLocation,
  isCompanyLocation,
  Schema,
  type CompanyLocation,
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

export type TravelMode = 'city_outbound' | 'return_to_park' | 'park_private_move';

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
    名册: rosterCopy,
  };
}

/**
 * Returns everyone currently accompanying the player outside the park in city locations.
 * These members MUST always return to the park with the player to prevent stranding bugs.
 */
export function listOutingCompanionsInCity(data: Schema): Array<{ id: string; name: string; kind: 'heroine' | 'roster' }> {
  const list: Array<{ id: string; name: string; kind: 'heroine' | 'roster' }> = [];
  if (isCityLocation(data.吕青青.位置)) {
    list.push({ id: 'heroine:吕青青', name: '吕青青', kind: 'heroine' });
  }
  for (const [name, member] of Object.entries(data.名册)) {
    if (isCityLocation(member.位置)) {
      list.push({ id: `roster:${name}`, name, kind: 'roster' });
    }
  }
  return list;
}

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
 * Computes the next variable snapshot across all three movement flows:
 * 1. `city_outbound`: Heading to a city location (selected companions move with player; unselected stay inside park).
 * 2. `return_to_park`: Returning from a city location to any park room (ALL city companions are MANDATORILY brought back).
 * 3. `park_private_move`: Pulling specific chosen characters privately into a target park room (others stay where they are).
 */
export function applyMapTravelState(
  data: Schema,
  archive: RosterArchiveMap,
  destination: MapLocation,
  selectedCompanionIds: readonly string[],
): TravelPlanResult {
  const draft = cloneSchema(data);
  const from = draft.系统.玩家位置;
  const to = destination;
  const moved = from !== to;

  const fromCity = isCityLocation(from);
  const toCity = isCityLocation(to);
  const mode: TravelMode = toCity
    ? 'city_outbound'
    : fromCity
      ? 'return_to_park'
      : 'park_private_move';

  draft.系统.玩家位置 = to;

  const companionNames: string[] = [];
  let lvqingqingAccompanying = false;

  if (mode === 'return_to_park') {
    // Mandatory full-party return: every heroine/roster member currently outside in the city returns with the player.
    const cityParty = listOutingCompanionsInCity(data);
    for (const member of cityParty) {
      companionNames.push(member.name);
      if (member.kind === 'heroine') {
        lvqingqingAccompanying = true;
        draft.吕青青.位置 = to;
        draft.吕青青.在场 = true;
      } else if (draft.名册[member.name]) {
        draft.名册[member.name].位置 = to;
      }
    }
    if (!lvqingqingAccompanying) {
      draft.吕青青.在场 = draft.吕青青.位置 === to;
    }
  } else if (mode === 'city_outbound') {
    const companionSet = new Set(selectedCompanionIds);
    // If already outside in the city and moving to another city spot, keep existing city companions moving with player too
    // unless explicitly unchecked (city-to-city allows adjusting or keeping party).
    if (companionSet.has('heroine:吕青青')) {
      lvqingqingAccompanying = true;
      draft.吕青青.在场 = true;
      draft.吕青青.位置 = to;
      companionNames.push('吕青青');
    } else {
      draft.吕青青.在场 = false;
      if (isCityLocation(draft.吕青青.位置)) {
        draft.吕青青.位置 = '办公区';
      }
    }

    for (const [name, member] of Object.entries(draft.名册)) {
      if (companionSet.has(`roster:${name}`)) {
        member.位置 = to;
        companionNames.push(name);
      } else if (isCityLocation(member.位置)) {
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
      // Lvqingqing stays in her own room; she is present only if she was already in the target room.
      draft.吕青青.在场 = draft.吕青青.位置 === to;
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
  } else if (plan.mode === 'return_to_park') {
    const companionText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '独自返回';
    routeText = `从【${plan.from}】返回园区【${plan.to}】`;
    metaText = `随行：${companionText} ｜ 室内原有：${destWhoText}`;
  } else {
    const companionText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '独自前往';
    routeText = plan.moved
      ? `从【${plan.from}】移动到【${plan.to}】`
      : `停留在【${plan.to}】`;
    metaText = `同行：${companionText} ｜ 目的地有：${destWhoText}`;
  }

  const stationedSummary =
    plan.stationedAtDest.length > 0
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

  const lvqingqingPresentNow = plan.nextData.吕青青.在场;
  const presenceRule = lvqingqingPresentNow
    ? plan.lvqingqingAccompanying
      ? '核心主角吕青青正与{{user}}同行到达此地，请自然描写她的随行表现与互动反应。'
      : `核心主角吕青青原本就在「${plan.to}」，请自然衔接她与{{user}}的碰面互动。`
    : '本次吕青青不在当前场景（`吕青青.在场` 已设为 false），严禁让吕青青凭空瞬移出场或无故变动她的数值。';

  const modeDirective =
    plan.mode === 'park_private_move'
      ? plan.companionNames.length > 0
        ? `本次为园区内私密/点名带人行动：{{user}}只单独叫上了【${plan.companionNames.join('、')}】前往【${plan.to}】，其他未选中的角色留在各自原房间不会跟来；若目的地原本已有他人在场（${destWhoText}），请自然体现现场相遇感。`
        : `本次为园区内独自移动：{{user}}独自前往【${plan.to}】，请承接该房间内原本在场人员（${destWhoText}）的自然反应。`
      : plan.mode === 'return_to_park'
        ? `本次为结束城外行程统一返回园区：随行的所有同伴（${plan.companionNames.length > 0 ? plan.companionNames.join('、') : '无，独自返园'}）均已与{{user}}一并安全回到园区【${plan.to}】，绝无任何人遗留在城外。`
        : `本次为前往城市合作地点行程，请结合当前地点的环境细节与在岗外派异种娘完整档案展开生动抵达与重逢剧情。`;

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
    `- 演出与变量要求：请紧扣上方{{user}}亲手写下的前因与自由行动展开剧情；系统已预先同步 /系统/玩家位置 及随行角色位置，本回合无需重复搬运已同步位置。若在城市地点与外派异种娘发生实质互动使关系进展，通过 JSONPatch 写入 /外勤变更/<名字>（严禁将外派成员重新写进 /名册）。`,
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
