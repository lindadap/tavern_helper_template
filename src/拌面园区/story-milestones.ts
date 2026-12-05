import { stageOf, type CompanyLocation, type EMOTIONS, type TimeSlot } from './schema';

export const STORY_MILESTONES_KEY = 'banmian_story_milestones';

export type HeroineEmotion = (typeof EMOTIONS)[number];

export interface StoryMilestoneAfterPatch {
  /** Progress value set after completion (guaranteed to exceed threshold). */
  shapingAfter: number;
  dayDelta: number;
  timeSlot: TimeSlot;
  playerLocation: CompanyLocation;
  heroineLocation: CompanyLocation;
  heroinePresent: boolean;
  emotion: HeroineEmotion;
  /** 10..30 chars, no whitespace. */
  voice: string;
}

export interface StoryMilestoneMeta {
  id: string;
  heroineId: string;
  heroineName: string;
  threshold: number;
  fromStage: string;
  toStage: string;
  title: string;
  /** Short spoiler-free teaser shown inside the confirmation dialog. */
  teaser: string;
  /** 'script' outputs verbatim author prose directly; 'prompt' delegates to AI with an outline. */
  mode: 'script' | 'prompt';
  /** If true, the advance button only highlights after love/bond confirmation is true. */
  requiresConfirmed?: boolean;
  /** Short badge text shown on meter when threshold is reached before prerequisite is met. */
  prerequisiteHint?: string;
  after: StoryMilestoneAfterPatch;
}

export interface MilestoneUnlockRecord {
  unlocked: true;
  messageId: number;
  day: number;
}

export type StoryMilestonesMap = Record<string, MilestoneUnlockRecord>;

/**
 * Extensible registry of stage-breakthrough story milestones across all core heroines.
 * Adding 270 for Lvqingqing or new heroines (e.g. Wu Tiantian) only requires appending entries here
 * (plus prose in `story-scripts.ts` when mode === 'script').
 */
export const STORY_MILESTONES: readonly StoryMilestoneMeta[] = [
  {
    id: 'lqq_90_cafe',
    heroineId: '吕青青',
    heroineName: '吕青青',
    threshold: 90,
    fromStage: '宠物期',
    toStage: '暧昧期',
    title: '猫娘咖啡厅的乌龙约会',
    teaser: '趁着周末午后天朗气清，带最近神经绷得太紧的青青去商业街新开的猫娘主题咖啡厅散散心。',
    mode: 'script',
    after: {
      shapingAfter: 95,
      dayDelta: 1,
      timeSlot: '夜晚',
      playerLocation: '办公区',
      heroineLocation: '异种娘宿舍',
      heroinePresent: true,
      emotion: '害羞',
      voice: '刚才居然主动亲了主人脸颊,心跳快得要炸掉了!',
    },
  },
  {
    id: 'lqq_180_hairdryer',
    heroineId: '吕青青',
    heroineName: '吕青青',
    threshold: 180,
    fromStage: '暧昧期',
    toStage: '恋爱期',
    title: '暖风里的旧梦魇',
    teaser: '夜深之后在三楼办公室翻开编号 LQ-07 封存的底层卷宗，下楼偶遇抱着三条干毛巾准备洗澡的青青。',
    mode: 'script',
    after: {
      shapingAfter: 185,
      dayDelta: 1,
      timeSlot: '夜晚',
      playerLocation: '异种娘宿舍',
      heroineLocation: '异种娘宿舍',
      heroinePresent: true,
      emotion: '开心',
      voice: '吹风机的风好暖和,原来在主人怀里什么都不用怕。',
    },
  },
  {
    id: 'lqq_270_wedding',
    heroineId: '吕青青',
    heroineName: '吕青青',
    threshold: 270,
    fromStage: '恋爱期',
    toStage: '妻子期',
    title: '医疗室的勇敢示范',
    teaser: '昨晚放下了《终身伴侣确认书》，今早带兴奋得一整夜没睡好的青青去一楼医疗室完成伴侣建档体检。',
    mode: 'script',
    requiresConfirmed: true,
    prerequisiteHint: '待确认爱恋',
    after: {
      shapingAfter: 300,
      dayDelta: 1,
      timeSlot: '上午',
      playerLocation: '办公区',
      heroineLocation: '办公区',
      heroinePresent: true,
      emotion: '开心',
      voice: '青青这辈子都是老公的老婆了,绝对不许松手!',
    },
  },
];

export const STORY_MILESTONE_BY_ID: Record<string, StoryMilestoneMeta> = Object.fromEntries(
  STORY_MILESTONES.map(item => [item.id, item]),
);

export function sanitizeStoryMilestones(raw: unknown): StoryMilestonesMap {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!obj || typeof obj !== 'object') return {};
  const result: StoryMilestonesMap = {};
  for (const [id, entry] of Object.entries(obj as Record<string, unknown>)) {
    if (!id.trim()) continue;
    if (entry === true) {
      result[id] = { unlocked: true, messageId: 0, day: 1 };
      continue;
    }
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      if (rec.unlocked === false) continue;
      const msgId = Number(rec.messageId);
      const day = Number(rec.day);
      result[id] = {
        unlocked: true,
        messageId: Number.isFinite(msgId) && msgId >= 0 ? Math.floor(msgId) : 0,
        day: Number.isFinite(day) && day >= 1 ? Math.floor(day) : 1,
      };
    }
  }
  return result;
}

export interface MilestoneViewContext {
  /** Floor being rendered; records created after this floor are treated as not yet unlocked. */
  currentFloorId?: number;
  /** Latest existing floor in chat; records beyond latestFloorId were deleted/rewound. */
  latestFloorId?: number;
}

/**
 * Removes milestone unlock records whose generated story floor was deleted by the user,
 * allowing them to replay the breakthrough scene cleanly.
 */
export function pruneRewoundMilestones(
  milestones: StoryMilestonesMap,
  latestFloorId?: number,
): { next: StoryMilestonesMap; changed: boolean } {
  if (latestFloorId === undefined || !Number.isFinite(latestFloorId) || latestFloorId < 0) {
    return { next: milestones, changed: false };
  }
  let changed = false;
  const next: StoryMilestonesMap = {};
  for (const [id, rec] of Object.entries(milestones)) {
    if (rec.messageId > latestFloorId) {
      changed = true;
      continue;
    }
    next[id] = rec;
  }
  return { next, changed };
}

export function isMilestoneUnlocked(
  milestoneId: string,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): boolean {
  const rec = milestones[milestoneId];
  if (!rec || rec.unlocked !== true) return false;
  if (ctx.latestFloorId !== undefined && Number.isFinite(ctx.latestFloorId) && rec.messageId > ctx.latestFloorId) {
    return false;
  }
  if (ctx.currentFloorId !== undefined && Number.isFinite(ctx.currentFloorId) && rec.messageId > ctx.currentFloorId) {
    return false;
  }
  return true;
}

export function getHeroineMilestones(heroineId: string): StoryMilestoneMeta[] {
  return STORY_MILESTONES.filter(m => m.heroineId === heroineId).sort((a, b) => a.threshold - b.threshold);
}

export interface HeroineLockState {
  status: 'none' | 'waiting_prereq' | 'ready';
  milestone: StoryMilestoneMeta | null;
}

/**
 * Inspects whether a heroine is currently sitting on an unlocked breakthrough threshold,
 * distinguishing between waiting for a prerequisite (e.g. confession/love confirmation at 270)
 * vs. ready to highlight the advance button and launch the story.
 * Saves whose value already exceeds a threshold (e.g. legacy saves or Greeting #2) never stall.
 */
export function getHeroineLockState(
  heroineId: string,
  currentValue: number,
  confirmed: boolean,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): HeroineLockState {
  if (!Number.isFinite(currentValue)) return { status: 'none', milestone: null };
  const list = getHeroineMilestones(heroineId);
  for (const item of list) {
    if (currentValue === item.threshold && !isMilestoneUnlocked(item.id, milestones, ctx)) {
      if (item.requiresConfirmed && !confirmed) {
        return { status: 'waiting_prereq', milestone: item };
      }
      return { status: 'ready', milestone: item };
    }
  }
  return { status: 'none', milestone: null };
}

/**
 * Returns the trigger-ready milestone for highlighting the advance button.
 * Returns null if the heroine is still waiting on a prerequisite (such as love confirmation at 270).
 */
export function getPendingMilestoneForHeroine(
  heroineId: string,
  currentValue: number,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
  confirmed = false,
): StoryMilestoneMeta | null {
  const state = getHeroineLockState(heroineId, currentValue, confirmed, milestones, ctx);
  return state.status === 'ready' ? state.milestone : null;
}

/**
 * Clamps a heroine's progress value with both per-turn step limits and active milestone gates:
 * upward growth stops right on the threshold until its breakthrough story is completed.
 * Downward changes are never blocked.
 */
export function clampHeroineProgressWithLocks(
  heroineId: string,
  previousValue: number,
  proposedValue: number,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
  options: { maxDown?: number; maxUp?: number; min?: number; max?: number } = {},
): number {
  const maxDown = options.maxDown ?? 5;
  const maxUp = options.maxUp ?? 7;
  const minVal = options.min ?? 0;
  const maxVal = options.max ?? 300;

  let next = Math.max(minVal, Math.min(maxVal, Math.max(previousValue - maxDown, Math.min(previousValue + maxUp, proposedValue))));

  if (next >= previousValue) {
    const list = getHeroineMilestones(heroineId);
    for (const item of list) {
      if (isMilestoneUnlocked(item.id, milestones, ctx)) continue;
      if (previousValue <= item.threshold && next >= item.threshold) {
        next = item.threshold;
        break;
      }
    }
  }
  return next;
}

/**
 * Computes effective stage for Lvqingqing, holding her in `fromStage` while she is
 * locked at an unlocked breakthrough threshold (90, 180, or 270).
 */
export function resolveLvqingqingStage(
  shaping: number,
  confirmed: boolean,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): '宠物期' | '暧昧期' | '恋爱期' | '妻子期' {
  const lock = getHeroineLockState('吕青青', shaping, confirmed, milestones, ctx);
  if (lock.milestone) {
    return lock.milestone.fromStage as '宠物期' | '暧昧期' | '恋爱期' | '妻子期';
  }
  return stageOf(shaping, confirmed);
}

export function createPresetMilestonesForLvqingqing(shaping: number, day = 18): StoryMilestonesMap {
  const out: StoryMilestonesMap = {};
  for (const item of getHeroineMilestones('吕青青')) {
    if (shaping > item.threshold) {
      out[item.id] = { unlocked: true, messageId: 0, day: Math.max(1, day - 4) };
    }
  }
  return out;
}
