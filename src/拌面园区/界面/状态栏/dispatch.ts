import { ROSTER_SOFT_CAP, Schema, type RosterMember } from '../../schema';
import {
  DISPATCH_JOB_BY_ID,
  evaluateJobFit,
  type CityLocation,
  type DispatchFitTier,
  type DispatchJobId,
} from '../../dispatch-jobs';
import type { ArchivedRosterMember, RosterArchiveMap } from './roster-archive';

export interface DispatchAssignment {
  name: string;
  jobId: DispatchJobId;
}

export interface DispatchedItemReport {
  name: string;
  species: string;
  personality: string;
  jobTitle: string;
  location: CityLocation;
  uniformStyle: string;
  fitTier: DispatchFitTier;
  fitReason: string;
}

export interface RecalledItemReport {
  name: string;
  species: string;
  previousJob: string;
  previousLocation: CityLocation;
  uniformStyle: string;
  obedienceStage: string;
  trustStage: string;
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
    名册: rosterCopy,
  };
}

/**
 * Atomically moves selected park roster members into the single chat archive
 * with their assigned job, city location, evaluated fit tier, and forced uniform style.
 */
export function applyDispatchOut(
  data: Schema,
  archive: RosterArchiveMap,
  assignments: readonly DispatchAssignment[],
): {
  nextData: Schema;
  nextArchive: RosterArchiveMap;
  dispatched: DispatchedItemReport[];
} {
  const draft = cloneSchema(data);
  const nextArchive: RosterArchiveMap = { ...archive };
  const dispatched: DispatchedItemReport[] = [];
  const seen = new Set<string>();

  for (const item of assignments) {
    const name = item.name.trim();
    if (!name || seen.has(name)) continue;
    const member = draft.名册[name];
    const job = DISPATCH_JOB_BY_ID[item.jobId];
    if (!member || !job || member.位置 === '调教室') continue;
    seen.add(name);

    const fit = evaluateJobFit(member, job.id);
    const archivedMember: ArchivedRosterMember = {
      ...member,
      当前职业: job.title,
      工作地点: job.location,
      岗位适配度: fit.tier,
      服装风格: job.uniformStyle,
      archivedDay: data.系统.天数,
    };

    nextArchive[name] = archivedMember;
    delete draft.名册[name];
    dispatched.push({
      name,
      species: member.种族,
      personality: member.性格,
      jobTitle: job.title,
      location: job.location,
      uniformStyle: job.uniformStyle,
      fitTier: fit.tier,
      fitReason: fit.reason,
    });
  }

  return {
    nextData: Schema.parse(draft),
    nextArchive,
    dispatched,
  };
}

/**
 * Atomically recalls selected dispatched heteromorphs from the chat archive back
 * into the active park roster while preserving their acquired job title, uniform style,
 * and updated obedience/trust values.
 */
export function applyDispatchRecall(
  data: Schema,
  archive: RosterArchiveMap,
  names: readonly string[],
): {
  nextData: Schema;
  nextArchive: RosterArchiveMap;
  recalled: RecalledItemReport[];
  skippedForCap: string[];
} {
  const draft = cloneSchema(data);
  const nextArchive: RosterArchiveMap = { ...archive };
  const recalled: RecalledItemReport[] = [];
  const skippedForCap: string[] = [];
  const seen = new Set<string>();

  for (const rawName of names) {
    const name = rawName.trim();
    if (!name || seen.has(name)) continue;
    const archived = nextArchive[name];
    if (!archived) continue;
    seen.add(name);

    if (Object.keys(draft.名册).length >= ROSTER_SOFT_CAP) {
      skippedForCap.push(name);
      continue;
    }

    const { archivedDay: _ignoredDay, ...memberFields } = archived;
    draft.名册[name] = {
      ...memberFields,
      当前职业: archived.当前职业,
      工作地点: '',
      岗位适配度: archived.岗位适配度,
      服装风格: archived.服装风格,
      位置: '办公区',
    };
    delete nextArchive[name];

    recalled.push({
      name,
      species: archived.种族,
      previousJob: archived.当前职业,
      previousLocation: archived.工作地点,
      uniformStyle: archived.服装风格,
      obedienceStage: archived.$驯服阶段,
      trustStage: archived.$信任阶段,
    });
  }

  return {
    nextData: Schema.parse(draft),
    nextArchive,
    recalled,
    skippedForCap,
  };
}

export function buildDispatchOutPrompt(
  playerInput: string,
  data: Schema,
  dispatched: readonly DispatchedItemReport[],
): string {
  const dayText = `第${data.系统.天数}天`;
  const slotText = data.系统.时段;
  const summaryRaw = dispatched.map(d => `${d.name}→${d.jobTitle}`).join('、');
  const summaryAttr = escapeAttr(summaryRaw.length > 42 ? `${summaryRaw.slice(0, 40)}…` : summaryRaw);

  const lines = dispatched.map(
    (item, idx) =>
      `${idx + 1}. ${item.name}（${item.species} · 性格：${item.personality}）→ 指派岗位：【${item.jobTitle}】｜工作地点：【${item.location}】｜当场换装：【${item.uniformStyle}】｜适配评估：【${item.fitTier}】（${item.fitReason}）`,
  );

  const hiddenBlock = [
    `<DispatchEvent day="${escapeAttr(dayText)}" slot="${escapeAttr(slotText)}" action="外派工作" summary="${summaryAttr}">`,
    `【系统事件 · 老板办公室外派指派】`,
    `- 时间：${dayText} · ${slotText}`,
    `- 行动类型：从园区名册正式外派至城市合作岗位（共 ${dispatched.length} 人）`,
    `- 精准指派清单（一一对应，不得错配）：`,
    ...lines,
    `- 剧情指引：请承接上方{{user}}的叮嘱或行动（若有），生动描写被指派的异种娘们得知新工作、换上各自对应新制服（如飒爽警花风、甜心护士风、可爱女仆风、黑丝记者风等）后的鲜活反应与告别出发过程；她们的态度须贴合各自性格、服从度与好感度。`,
    `- 变量说明：系统已在后台精准将上述成员写入外派档案并从 /名册 移出以空出在园名额，本回合严禁再重复删除或重新插入这些成员到 /名册；若{{user}}当前在 3F 老板办公室下达指派，可保持 /系统/玩家位置 为「老板办公室」。`,
    `</DispatchEvent>`,
  ].join('\n');

  const trimmed = playerInput.trim();
  return trimmed ? `${trimmed}\n\n${hiddenBlock}` : hiddenBlock;
}

export function buildDispatchRecallPrompt(
  playerInput: string,
  data: Schema,
  recalled: readonly RecalledItemReport[],
): string {
  const dayText = `第${data.系统.天数}天`;
  const slotText = data.系统.时段;
  const summaryRaw = recalled.map(r => `${r.name}（${r.previousJob}）回园`).join('、');
  const summaryAttr = escapeAttr(summaryRaw.length > 42 ? `${summaryRaw.slice(0, 40)}…` : summaryRaw);

  const lines = recalled.map(
    (item, idx) =>
      `${idx + 1}. ${item.name}（${item.species}）← 从【${item.previousLocation} · ${item.previousJob}】调回拌面园区报到｜仍穿着/保留【${item.uniformStyle}】与职业身份气质｜当前状态：${item.obedienceStage} / ${item.trustStage}`,
  );

  const hiddenBlock = [
    `<DispatchEvent day="${escapeAttr(dayText)}" slot="${escapeAttr(slotText)}" action="收回园区" summary="${summaryAttr}">`,
    `【系统事件 · 召回外派异种娘】`,
    `- 时间：${dayText} · ${slotText}`,
    `- 行动类型：从城市工作岗位调回园区（共 ${recalled.length} 人，已到 1F 办公区报到）`,
    `- 召回清单：`,
    ...lines,
    `- 剧情指引：请承接上方{{user}}的召回理由与话语（若有），写出她们带着外派工作的经历与身上的职业制服回到园区见到{{user}}时的生动重逢场面（依各自性格、驯服与好感展现想念、汇报工作或撒娇）。`,
    `- 变量说明：系统已在后台精准将上述成员恢复进 /名册 并保留了她们的职业履历与换装风格，本回合勿重复插入。`,
    `</DispatchEvent>`,
  ].join('\n');

  const trimmed = playerInput.trim();
  return trimmed ? `${trimmed}\n\n${hiddenBlock}` : hiddenBlock;
}

export async function sendDispatchPrompt(source: 'tavern' | 'preview', prompt: string): Promise<void> {
  if (source === 'preview') return;
  await createChatMessages([{ role: 'user', message: prompt, is_hidden: false }], {
    insert_before: 'end',
    refresh: 'affected',
  });
  await triggerSlash('/trigger');
}
