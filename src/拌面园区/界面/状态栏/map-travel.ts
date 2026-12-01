import {
  isCityLocation,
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

export interface TravelPlanResult {
  nextData: Schema;
  from: MapLocation;
  to: MapLocation;
  moved: boolean;
  companionNames: string[];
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
 * Computes the next variable snapshot when traveling to a city location or returning to the park.
 * Automatically manages Lvqingqing's presence flag so solo city trips drop her prompt token usage to 0.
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

  draft.系统.玩家位置 = to;

  const companionSet = new Set(selectedCompanionIds);
  const lvqingqingAccompanying = companionSet.has('heroine:吕青青');
  const companionNames: string[] = [];

  if (lvqingqingAccompanying) {
    draft.吕青青.在场 = true;
    draft.吕青青.位置 = to;
    companionNames.push('吕青青');
  } else if (isCityLocation(to)) {
    // Solo city trip (or accompanied only by other girls): Lvqingqing stays in the park and off-stage.
    draft.吕青青.在场 = false;
    if (isCityLocation(draft.吕青青.位置)) {
      draft.吕青青.位置 = '办公区';
    }
  } else {
    // Returning to the park: Lvqingqing is present only if she is already in the destination room.
    draft.吕青青.在场 = draft.吕青青.位置 === to;
  }

  for (const name of Object.keys(draft.名册)) {
    if (companionSet.has(`roster:${name}`)) {
      companionNames.push(name);
    }
  }

  const stationedAtDest: Array<{ name: string; member: ArchivedRosterMember }> = [];
  if (isCityLocation(to)) {
    for (const [name, member] of Object.entries(archive)) {
      if (member.工作地点 === to) {
        stationedAtDest.push({ name, member });
      }
    }
  }

  return {
    nextData: Schema.parse(draft),
    from,
    to,
    moved,
    companionNames,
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
  const routeText = plan.moved
    ? `从【${plan.from}】移动到【${plan.to}】`
    : `停留在【${plan.to}】`;
  const companionsText = plan.companionNames.length > 0 ? plan.companionNames.join('、') : '独自前往';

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
        : '- 已回到拌面园区内部，可与当前同室人员自然互动。';

  const presenceRule = plan.lvqingqingAccompanying
    ? '核心主角吕青青正随同{{user}}一起行动，请自然写出她沿途及抵达后的表现与反应（如见到其他外派猫娘时可能会小幅吃醋争宠）。'
    : '本次未带核心主角吕青青同行（`吕青青.在场` 已设为 false），严禁让吕青青凭空瞬移出场或无故变动她的数值。';

  const hiddenBlock = [
    `<MapTravelEvent day="${escapeAttr(dayText)}" slot="${escapeAttr(slotText)}" route="${escapeAttr(routeText)}" companions="${escapeAttr(companionsText)}">`,
    `【系统事件 · 地图移动与行程展开】`,
    `- 时间：${dayText} · ${slotText}`,
    `- 行程轨迹：{{user}}${routeText}`,
    `- 同行人员：${companionsText}`,
    `- 目的地在岗/在场提示：`,
    stationedSummary,
    `- 出场与视角要求：${presenceRule}`,
    `- 演出要求：请紧扣上方{{user}}写下的出行前因、目的与小动作（若有），结合当前地点的环境细节与驻岗外派异种娘的完整档案（性格、制服、适配度、驯服与好感）展开自然生动的抵达与互动剧情。`,
    `- 变量说明：系统已预先将 /系统/玩家位置 更新为「${plan.to}」并同步了同行状态；若本回合与驻岗外派异种娘发生实质互动使关系进展，请通过 JSONPatch 更新 /外勤变更/<名字>（含好感度、服从度或简介），系统会自动写回冷库，严禁将已外派成员重新写进 /名册。`,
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
