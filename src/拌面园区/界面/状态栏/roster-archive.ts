import {
  obedienceStageOf,
  RosterMemberSchema,
  trustStageOf,
  type DispatchFitTier,
  type OutpostDelta,
  type RosterMember,
} from '../../schema';
import {
  DISPATCH_JOB_BY_ID,
  evaluateJobFit,
  findJobByTitleOrLocation,
  recommendBestJob,
  type CityLocation,
} from '../../dispatch-jobs';

export const ARCHIVE_KEY = 'banmian_roster_archive';

export interface ArchivedRosterMember extends RosterMember {
  当前职业: string;
  工作地点: CityLocation;
  岗位适配度: DispatchFitTier;
  archivedDay: number;
}

export type RosterArchiveMap = Record<string, ArchivedRosterMember>;

export function sanitizeArchive(raw: unknown): RosterArchiveMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: RosterArchiveMap = {};
  for (const [name, entry] of Object.entries(raw as Record<string, unknown>)) {
    const trimmed = name.trim();
    if (!trimmed || !entry || typeof entry !== 'object') continue;
    const rawObj = entry as Record<string, unknown>;
    const parsed = RosterMemberSchema.safeParse(rawObj);
    if (!parsed.success) continue;

    const existingJob = findJobByTitleOrLocation(
      typeof rawObj.当前职业 === 'string' ? rawObj.当前职业 : parsed.data.当前职业,
      typeof rawObj.工作地点 === 'string' ? rawObj.工作地点 : parsed.data.工作地点,
    );
    const job = existingJob ?? DISPATCH_JOB_BY_ID[recommendBestJob(parsed.data)];
    const fitEval = evaluateJobFit(parsed.data, job.id);
    const fitTier: DispatchFitTier =
      parsed.data.岗位适配度 === '摸鱼工作' ||
      parsed.data.岗位适配度 === '充实工作' ||
      parsed.data.岗位适配度 === '如鱼得水'
        ? parsed.data.岗位适配度
        : fitEval.tier;

    const rawDay = Number(rawObj.archivedDay);
    result[trimmed] = {
      ...parsed.data,
      当前职业: parsed.data.当前职业 || job.title,
      工作地点: job.location,
      岗位适配度: fitTier,
      archivedDay: Number.isFinite(rawDay) && rawDay >= 1 ? Math.round(rawDay) : 1,
    };
  }
  return result;
}

export function applyOutpostUpdatesToArchive(
  archive: RosterArchiveMap,
  changes: Record<string, OutpostDelta> | undefined,
): { nextArchive: RosterArchiveMap; changedNames: string[] } {
  if (!changes || typeof changes !== 'object') {
    return { nextArchive: archive, changedNames: [] };
  }
  const nextArchive: RosterArchiveMap = { ...archive };
  const changedNames: string[] = [];

  for (const [rawName, patch] of Object.entries(changes)) {
    const name = rawName.trim();
    if (!name || !patch || typeof patch !== 'object') continue;
    const existing = nextArchive[name];
    if (!existing) continue;

    let touched = false;
    const updated: ArchivedRosterMember = { ...existing };

    if (patch.好感度 !== undefined && Number.isFinite(Number(patch.好感度))) {
      const clamped = Math.max(0, Math.min(100, Math.round(Number(patch.好感度))));
      if (clamped !== updated.好感度) {
        updated.好感度 = clamped;
        updated.$信任阶段 = trustStageOf(clamped);
        touched = true;
      }
    }

    if (patch.服从度 !== undefined && Number.isFinite(Number(patch.服从度))) {
      const clamped = Math.max(0, Math.min(100, Math.round(Number(patch.服从度))));
      if (clamped !== updated.服从度) {
        updated.服从度 = clamped;
        updated.$驯服阶段 = obedienceStageOf(clamped);
        touched = true;
      }
    }

    if (typeof patch.简介 === 'string' && patch.简介.trim() && patch.简介.trim() !== updated.简介) {
      updated.简介 = patch.简介.trim();
      touched = true;
    }

    if (touched) {
      nextArchive[name] = updated;
      changedNames.push(name);
    }
  }

  return { nextArchive, changedNames };
}

export function readRosterArchive(source: 'tavern' | 'preview'): RosterArchiveMap {
  if (source === 'preview') return {};
  const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
  return sanitizeArchive(vars?.[ARCHIVE_KEY]);
}

export async function writeRosterArchive(
  source: 'tavern' | 'preview',
  archive: RosterArchiveMap,
): Promise<void> {
  if (source === 'preview') return;
  await updateVariablesWith(
    vars => {
      vars[ARCHIVE_KEY] = archive;
      return vars;
    },
    { type: 'chat' },
  );
}
