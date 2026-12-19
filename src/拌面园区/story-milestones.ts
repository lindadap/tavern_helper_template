import {
  stageOf,
  tansangsangStageOf,
  type AnyEmotion,
  type CompanyLocation,
  type NutritionStage,
  type TansangsangStage,
  type TimeSlot,
} from './schema';
import type { FameRewardRange } from './park-fame';

export const STORY_MILESTONES_KEY = 'banmian_story_milestones';

export type HeroineEmotion = AnyEmotion;

export interface StoryMilestoneAfterPatch {
  /** Progress value set after completion for Lvqingqing shaping milestones. */
  shapingAfter?: number;
  /** Progress value set after completion for Tan Sangsang melting milestones. */
  meltingAfter?: number;
  /** True for heroines joining the park via this milestone (e.g. Wu Tiantian Day 7+, Tan Sangsang Day 12+). */
  joinHeroine?: boolean;
  nutritionAfter?: number;
  settledStageAfter?: NutritionStage;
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
  /**
   * - 'progress': gates shaping thresholds (Lvqingqing 90/180/270)
   * - 'day_join': triggers when day >= minDay and heroine has not yet joined
   * - 'heroine_story': triggers when joined heroine has spent >= minDaysInPark days in park and matches requiredStage
   * - 'meow_first_visit': triggers automatically on the player's first portal departure to Meow Planet
   */
  triggerKind?: 'progress' | 'day_join' | 'heroine_story' | 'meow_first_visit';
  /** Minimum calendar day required for 'day_join' milestones (triggers on any day >= minDay so +5 day skips never miss). */
  minDay?: number;
  /** Optional prerequisite: requires Wu Tiantian to have already joined the park (prevents continuity conflict in arrival prose). */
  requiresWttJoined?: boolean;
  /** Minimum elapsed days since the heroine joined the park for 'heroine_story' milestones. */
  minDaysInPark?: number;
  /** Required settled nutrition stage for 'heroine_story' milestones. */
  requiredStage?: NutritionStage;
  /** Display priority when multiple milestones are ready simultaneously (lower number appears first). */
  priority?: number;
  threshold: number;
  fromStage: string;
  toStage: string;
  /** Optional short badge override (e.g. '新成员入园') instead of 'fromStage → toStage'. */
  stageBadgeLabel?: string;
  title: string;
  /** Short spoiler-free teaser shown inside the confirmation dialog. */
  teaser: string;
  /** 'script' outputs verbatim author prose directly; 'prompt' delegates to AI with an outline. */
  mode: 'script' | 'prompt';
  /** If true, the advance button only highlights after love/bond confirmation is true. */
  requiresConfirmed?: boolean;
  /** Short badge text shown on meter when threshold is reached before prerequisite is met. */
  prerequisiteHint?: string;
  /** Floating park fame rank bonus scaled by public visibility (baseline ~50). */
  fameReward?: FameRewardRange;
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
    fameReward: {
      min: 54,
      max: 66,
      publicEffect: 'strong',
      reason: '商业街百猫咖啡厅公开同行，昔日高危黑猫温顺反差引来不少瞩目',
    },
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
    fameReward: {
      min: 36,
      max: 46,
      publicEffect: 'private',
      reason: '深夜私密疗愈彻底解开心结，园区内在风貌更显温润安稳',
    },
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
    fameReward: {
      min: 50,
      max: 62,
      publicEffect: 'moderate',
      reason: '体检日公开签署终身伴侣建档，成为全园与业界赞叹的温情典范',
    },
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
  {
    id: 'wtt_join_day7',
    heroineId: '吴恬恬',
    heroineName: '吴恬恬',
    triggerKind: 'day_join',
    minDay: 7,
    priority: 20,
    threshold: 7,
    fromStage: '未入园',
    toStage: '初始',
    stageBadgeLabel: '新成员入园',
    title: '雨夜接回的小公主',
    teaser: '深秋雨夜，你在异种转让公示板最底下翻到一条零元弃养帖——自掏专车运费，去园区大门接回一只瘦弱的银渐层猫娘。',
    mode: 'script',
    fameReward: {
      min: 28,
      max: 38,
      publicEffect: 'private',
      reason: '雨夜自掏运费救下被弃养的病弱银渐层猫娘，暖心善举在异种圈子里悄悄传开',
    },
    after: {
      joinHeroine: true,
      nutritionAfter: 20,
      settledStageAfter: '初始',
      dayDelta: 0,
      timeSlot: '夜晚',
      playerLocation: '医疗室',
      heroineLocation: '医疗室',
      heroinePresent: true,
      emotion: '委屈',
      voice: '这里暖呼呼的,王子殿下真的不会再丢下恬恬了吗?',
    },
  },
  {
    id: 'wtt_day8_pillar',
    heroineId: '吴恬恬',
    heroineName: '吴恬恬',
    triggerKind: 'heroine_story',
    minDaysInPark: 8,
    requiredStage: '匀称',
    priority: 21,
    threshold: 8,
    fromStage: '匀称',
    toStage: '匀称',
    stageBadgeLabel: '入园8天 · 匀称专属',
    title: '午后苦药与石柱后的暗爪',
    teaser: '午后三楼办公室里正哄着赖在怀里的恬恬喝温胃中药，邻区宏达公司的周副总带着一只脾气不小的狸花猫娘上门拜访。',
    mode: 'script',
    fameReward: {
      min: 44,
      max: 54,
      publicEffect: 'moderate',
      reason: '邻区同行宏达公司周副总专程拜访，对园区养育水准赞不绝口并在业内传开',
    },
    after: {
      dayDelta: 0,
      timeSlot: '黄昏',
      playerLocation: '办公区',
      heroineLocation: '办公区',
      heroinePresent: true,
      emotion: '开心',
      voice: '敢对主人龇牙的坏猫教训完啦,快摸摸恬恬的头嘛!',
    },
  },
  {
    id: 'wtt_day20_reporters',
    heroineId: '吴恬恬',
    heroineName: '吴恬恬',
    triggerKind: 'heroine_story',
    minDaysInPark: 20,
    requiredStage: '丰满',
    priority: 22,
    threshold: 20,
    fromStage: '丰满',
    toStage: '丰满',
    stageBadgeLabel: '入园20天 · 丰满专属',
    title: '冰雪神女与被窝里的大猫饼',
    teaser: '市政融媒体与多家生活频道记者团来园专访，一楼中庭花园外却突然安静得出奇——忙完回到黑漆漆的卧室，床上似乎多了一团软乎乎的东西。',
    mode: 'script',
    fameReward: {
      min: 56,
      max: 68,
      publicEffect: 'strong',
      reason: '市政融媒体与多家生活频道来园深度专访，高冷银白猫娘的惊艳出镜瞬间引爆全城热议',
    },
    after: {
      dayDelta: 0,
      timeSlot: '夜晚',
      playerLocation: '老板卧室',
      heroineLocation: '老板卧室',
      heroinePresent: true,
      emotion: '开心',
      voice: '被窝捂得好暖和,王子殿下今晚要一直抱着恬恬睡哦!',
    },
  },
  {
    id: 'tss_join_meow',
    heroineId: '谭丧丧',
    heroineName: '谭丧丧',
    triggerKind: 'meow_first_visit',
    priority: 25,
    threshold: 1,
    fromStage: '未入园',
    toStage: '傲傲傲娇',
    stageBadgeLabel: '首次探索喵星 · 新成员入园',
    title: '占山为王的糖画小虎与混合双打',
    teaser: '首次开启传送门踏入喵星废墟城堡外，你一眼撞见二楼破窗框上叉腰霸占他人石屋的薄荷色短发猫娘——拎回园区，等待她的却是一场眼神变清澈的迎新礼。',
    mode: 'script',
    fameReward: {
      min: 24,
      max: 34,
      publicEffect: 'private',
      reason: '首次跨星探索喵星废墟便随手擒回作威作福的野生猫娘并迅速驯服，园区实力再添一笔谈资',
    },
    after: {
      joinHeroine: true,
      meltingAfter: 20,
      dayDelta: 0,
      timeSlot: '夜晚',
      playerLocation: '异种娘宿舍',
      heroineLocation: '异种娘宿舍',
      heroinePresent: true,
      emotion: '委屈',
      voice: '谁哭了!本小姐明天就要回喵星…炖蛋不准给白面馒头!',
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
  return STORY_MILESTONES.filter(
    m => m.heroineId === heroineId && (m.triggerKind ?? 'progress') === 'progress',
  ).sort((a, b) => a.threshold - b.threshold);
}

/**
 * Resolves the calendar day Wu Tiantian officially joined the park from the unlock ledger
 * (or falls back to day 7 for legacy/manual saves where she is already joined without a ledger entry).
 */
export function resolveWutiantianJoinDay(
  wutiantianJoined: boolean,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): number | null {
  if (!wutiantianJoined) return null;
  if (isMilestoneUnlocked('wtt_join_day7', milestones, ctx)) {
    const recDay = Number(milestones.wtt_join_day7?.day);
    if (Number.isFinite(recDay) && recDay >= 1) return Math.floor(recDay);
  }
  return 7;
}

/**
 * Returns joined-heroine conditional exclusive stories ready to trigger
 * (e.g. Wu Tiantian >= 8 days in park & 匀称, or >= 20 days in park & 丰满).
 */
export function getPendingWutiantianStories(
  currentDay: number,
  wutiantianJoined: boolean,
  settledStage: NutritionStage,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): StoryMilestoneMeta[] {
  if (!wutiantianJoined || !Number.isFinite(currentDay)) return [];
  const joinDay = resolveWutiantianJoinDay(wutiantianJoined, milestones, ctx);
  if (joinDay === null) return [];
  const daysInPark = Math.floor(currentDay) - joinDay;
  const out: StoryMilestoneMeta[] = [];
  for (const item of STORY_MILESTONES) {
    if (item.triggerKind !== 'heroine_story' || item.heroineId !== '吴恬恬') continue;
    if (item.minDaysInPark !== undefined && daysInPark < item.minDaysInPark) continue;
    if (item.requiredStage !== undefined && settledStage !== item.requiredStage) continue;
    if (isMilestoneUnlocked(item.id, milestones, ctx)) continue;
    out.push(item);
  }
  return out;
}

/**
 * Returns day-gated new-heroine arrival milestones ready to trigger.
 * Uses `currentDay >= minDay` so +5-day time skips (e.g. Day 2 -> Day 7 or Day 3 -> Day 8) never miss the arrival.
 */
export function getPendingDayJoinMilestones(
  currentDay: number,
  wutiantianJoined: boolean,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
  tansangsangJoined = false,
): StoryMilestoneMeta[] {
  if (!Number.isFinite(currentDay)) return [];
  const out: StoryMilestoneMeta[] = [];
  for (const item of STORY_MILESTONES) {
    if (item.triggerKind !== 'day_join') continue;
    const minDay = item.minDay ?? item.threshold;
    if (currentDay < minDay) continue;
    if (item.requiresWttJoined && !wutiantianJoined) continue;
    if (item.heroineId === '吴恬恬' && wutiantianJoined) continue;
    if (item.heroineId === '谭丧丧' && tansangsangJoined) continue;
    if (isMilestoneUnlocked(item.id, milestones, ctx)) continue;
    out.push(item);
  }
  return out;
}

export function getPendingMeowFirstVisitMilestone(
  tansangsangJoined: boolean,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): StoryMilestoneMeta | null {
  if (tansangsangJoined) return null;
  for (const item of STORY_MILESTONES) {
    if (item.triggerKind !== 'meow_first_visit') continue;
    if (isMilestoneUnlocked(item.id, milestones, ctx)) continue;
    return item;
  }
  return null;
}

/**
 * Sorts simultaneously pending milestones in narrative priority order
 * (Lvqingqing stage breakthroughs first, Wu Tiantian entrance second).
 */
export function sortPendingMilestones(list: readonly StoryMilestoneMeta[]): StoryMilestoneMeta[] {
  return [...list].sort((a, b) => (a.priority ?? 10) - (b.priority ?? 10) || a.threshold - b.threshold);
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

/**
 * Computes effective stage for Tan Sangsang, holding her in `fromStage` while she is
 * locked at any configured breakthrough threshold (ready for future 90/180/270 stories).
 */
export function resolveTansangsangStage(
  melting: number,
  confirmed: boolean,
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): TansangsangStage {
  const lock = getHeroineLockState('谭丧丧', melting, confirmed, milestones, ctx);
  if (lock.milestone) {
    return lock.milestone.fromStage as TansangsangStage;
  }
  return tansangsangStageOf(melting, confirmed);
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
