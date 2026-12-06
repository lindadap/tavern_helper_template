import type { DispatchFitTier } from './dispatch-jobs';

export const FAME_KEY = 'banmian_park_fame';
export const PARK_NAME = '拌面园区';
export const INITIAL_RANK = 2860;
export const TOTAL_PARKS = 3000;
export const SETTLEMENT_INTERVAL_DAYS = 5;
export const DEFAULT_FAME_SEED = 20260401;

export const FIT_TIER_RANK_GAIN: Record<DispatchFitTier, number> = {
  如鱼得水: 3,
  充实工作: 2,
  摸鱼工作: 1,
};

export interface FixedTopCompany {
  rank: 1 | 2 | 3;
  name: string;
  subtitle: string;
}

export const TOP_THREE_COMPANIES: readonly FixedTopCompany[] = [
  { rank: 1, name: '银穹灵裔集团', subtitle: '百年财阀巨擘' },
  { rank: 2, name: '黄金新月育成公馆', subtitle: '顶奢名流公馆' },
  { rank: 3, name: '苍翠方舟生态园', subtitle: '生态标杆名园' },
] as const;

export type FameTierName =
  | '无名小园'
  | '街坊初闻'
  | '城区口碑园'
  | '都市热门新锐'
  | '明星示范园区'
  | '行业传奇名园';

export interface FameTierSpec {
  name: FameTierName;
  minFame: number;
  nextThreshold: number | null;
  nextName: FameTierName | null;
}

export const FAME_TIERS: readonly FameTierSpec[] = [
  { name: '无名小园', minFame: 0, nextThreshold: 30, nextName: '街坊初闻' },
  { name: '街坊初闻', minFame: 30, nextThreshold: 100, nextName: '城区口碑园' },
  { name: '城区口碑园', minFame: 100, nextThreshold: 250, nextName: '都市热门新锐' },
  { name: '都市热门新锐', minFame: 250, nextThreshold: 600, nextName: '明星示范园区' },
  { name: '明星示范园区', minFame: 600, nextThreshold: 1500, nextName: '行业传奇名园' },
  { name: '行业传奇名园', minFame: 1500, nextThreshold: null, nextName: null },
] as const;

export type FameBonusSource = 'event' | 'milestone';
export type PublicEffectLevel = 'strong' | 'moderate' | 'mild' | 'private';

export interface FameRewardRange {
  min: number;
  max: number;
  publicEffect: PublicEffectLevel;
  reason: string;
}

export interface ParkFameBonusRecord {
  id: string;
  source: FameBonusSource;
  title: string;
  reason: string;
  day: number;
  floorId?: number;
  gain: number;
}

export interface ParkFameCycleRecord {
  cycleDay: number;
  gain: number;
  excellent: number;
  solid: number;
  slacking: number;
}

export interface ParkFameState {
  initialRank: number;
  fame: number;
  rank: number;
  tier: FameTierName;
  lastSettledDay: number;
  lastGain: number;
  bonusTotal: number;
  cycles: Record<string, ParkFameCycleRecord>;
  bonuses: ParkFameBonusRecord[];
  seed: number;
}

export interface FameViewContext {
  currentFloorId?: number;
  latestFloorId?: number;
}

export interface ArchiveLikeMember {
  岗位适配度: DispatchFitTier;
  archivedDay?: number;
}

export interface CycleContribution {
  totalStaff: number;
  excellent: number;
  solid: number;
  slacking: number;
  gain: number;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  subtitle?: string;
  isPlayer: boolean;
  isTopThree: boolean;
}

export interface LeaderboardView {
  topThree: LeaderboardEntry[];
  showGap: boolean;
  surrounding: LeaderboardEntry[];
}

export interface NextSettlementInfo {
  nextDay: number;
  daysRemaining: number;
  projected: CycleContribution;
}

// Tiered rival park name pools for deterministic procedural leaderboard rows.
const GRASSROOTS_PREFIXES = [
  '老王巷口', '脆皮烤鸭', '早八咖啡', '城南绿萝', '晚风天桥',
  '铁锈街角', '阿强夜宵', '顺路快递', '葱油饼摊', '橘子汽水',
  '便利店旁', '老槐树下', '西站天台', '豆浆油条', '红砖厂房',
  '彩虹夜市', '二环胡同', '青石台阶', '小卖部后', '糖炒栗子',
  '街口修车', '奶茶半糖', '向阳菜场', '蓝铁皮棚', '月台旧仓',
  '河堤柳岸', '白瓷砖楼', '午后书报', '北巷晒台', '碎石小院',
  '热干面馆', '烧烤炭火', '老街茶铺', '东门花鸟', '电车终点',
  '砖窑旧址', '三叉路口', '卤味小档', '风铃杂货', '秋千空地',
] as const;

const GRASSROOTS_SUFFIXES = [
  '异种托管所', '异种驿站', '小猫舍', '临时收容屋', '异种互助社',
  '育成小铺', '兼职异种屋', '寄养小院', '异种茶话屋', '暖灯小筑',
  '育成杂货铺', '街坊异种站', '萌耳小馆', '轻养工坊', '异种歇脚亭',
  '巷尾育成室', '毛绒照顾所', '社区异种屋', '小本育成社', '街角照顾亭',
  '异种招待所', '平价育成间',
] as const;

const URBAN_PREFIXES = [
  '星湾', '明珠', '云杉', '澄蓝', '晨曦', '琥珀', '浅岸', '枫桥',
  '青禾', '兰亭', '风雅', '星澜', '锦城', '月港', '南风', '微光',
  '清泉', '玉兰', '翠微', '瑞景', '晴川', '朗润', '林溪', '花语',
  '新悦', '海韵', '安澜', '辰星', '云栖', '银杏', '暖阳', '望江',
  '栖霞', '嘉禾', '松风', '知秋',
] as const;

const URBAN_SUFFIXES = [
  '伴侣育成社', '都市异种事务所', '异种生活馆', '星级育成中心',
  '现代异种工坊', '城市协作园区', '风尚培育院', '合欢异种会馆',
  '优雅育成沙龙', '星光异种经纪', '品质育成庄园', '都市驯养院',
  '人文异种学院', '精选伴侣馆', '新锐育成公司', '异种人才驿站',
] as const;

const LUXURY_PREFIXES = [
  '霓虹风华', '金穗雅苑', '白金星轨', '紫曜华庭', '天穹锦绣',
  '翡翠冠冕', '星海圣殿', '鎏金月桂', '琉璃皇冠', '霜华公爵',
  '曦光伯爵', '御风典藏', '璀璨王座', '碧落名门', '云巅绮梦',
  '琼楼瑞雪', '明月御苑', '天鹅绒光', '金铃圣约', '星辰秘境',
  '皇家紫薇', '晨星荣耀', '圣咏花庭', '银羽世家', '琥珀殿堂',
  '兰耀臻品', '蓝钻华府', '绯红桂冠', '白鸽颂歌', '镜湖神殿',
] as const;

const LUXURY_SUFFIXES = [
  '育成公馆', '皇家育成院', '顶奢异种沙龙', '国际灵裔中心',
  '明星艺人公馆', '高定育成集团', '臻选伴侣殿堂', '典范生态庄园',
  '礼宾育成财团', '盛世灵裔园', '风华培育总院', '领航异种控股',
] as const;

function normalizeSeed(raw: unknown, fallback = DEFAULT_FAME_SEED): number {
  const n = Math.floor(Number(raw));
  if (Number.isFinite(n) && n >= 1) return n >>> 0;
  return fallback >>> 0;
}

export function generateRandomFameSeed(): number {
  return Math.max(1, Math.floor(Math.random() * 0x7fffffff));
}

export function fameTierOf(fame: number): FameTierSpec {
  const safe = Math.max(0, Math.floor(Number(fame) || 0));
  for (let i = FAME_TIERS.length - 1; i >= 0; i--) {
    if (safe >= FAME_TIERS[i].minFame) return FAME_TIERS[i];
  }
  return FAME_TIERS[0];
}

export function rollFameReward(
  range: FameRewardRange | undefined,
  rng: () => number = Math.random,
): number {
  if (!range) return 0;
  const lo = Math.max(0, Math.round(Math.min(range.min, range.max)));
  const hi = Math.max(lo, Math.round(Math.max(range.min, range.max)));
  if (hi <= 0) return 0;
  if (lo === hi) return lo;
  const r = rng();
  const clampedR = Number.isFinite(r) ? Math.max(0, Math.min(0.999999999, r)) : 0.5;
  return lo + Math.floor(clampedR * (hi - lo + 1));
}

export function createInitialParkFame(seed?: number): ParkFameState {
  const resolvedSeed = seed !== undefined ? normalizeSeed(seed) : generateRandomFameSeed();
  return {
    initialRank: INITIAL_RANK,
    fame: 0,
    rank: INITIAL_RANK,
    tier: '无名小园',
    lastSettledDay: 0,
    lastGain: 0,
    bonusTotal: 0,
    cycles: {},
    bonuses: [],
    seed: resolvedSeed,
  };
}

function rebuildDerivedFields(
  initialRank: number,
  cycles: Record<string, ParkFameCycleRecord>,
  bonuses: ParkFameBonusRecord[],
  seed: number,
): ParkFameState {
  const safeInitial = Math.max(1, Math.min(TOTAL_PARKS, Math.round(initialRank || INITIAL_RANK)));
  const orderedCycles = Object.values(cycles).sort((a, b) => a.cycleDay - b.cycleDay);
  let cycleFame = 0;
  for (const record of orderedCycles) {
    cycleFame += Math.max(0, Math.round(record.gain));
  }
  let bonusTotal = 0;
  for (const bonus of bonuses) {
    bonusTotal += Math.max(0, Math.round(bonus.gain));
  }
  const totalFame = cycleFame + bonusTotal;
  const latestCycle = orderedCycles.length > 0 ? orderedCycles[orderedCycles.length - 1] : undefined;
  const rank = Math.max(1, safeInitial - totalFame);
  return {
    initialRank: safeInitial,
    fame: totalFame,
    rank,
    tier: fameTierOf(totalFame).name,
    lastSettledDay: latestCycle ? latestCycle.cycleDay : 0,
    lastGain: latestCycle ? latestCycle.gain : 0,
    bonusTotal,
    cycles,
    bonuses,
    seed,
  };
}

function sanitizeBonuses(raw: unknown): ParkFameBonusRecord[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ParkFameBonusRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    const gain = Math.max(0, Math.round(Number(rec.gain) || 0));
    if (!id || !title || gain <= 0 || seen.has(id)) continue;
    seen.add(id);
    const source: FameBonusSource = rec.source === 'milestone' ? 'milestone' : 'event';
    const reason = typeof rec.reason === 'string' ? rec.reason.trim() : '';
    const rawDay = Math.floor(Number(rec.day));
    const day = Number.isFinite(rawDay) && rawDay >= 1 ? rawDay : 1;
    const rawFloor = Number(rec.floorId);
    const floorId = Number.isFinite(rawFloor) && rawFloor >= 0 ? Math.floor(rawFloor) : undefined;
    out.push({
      id,
      source,
      title,
      reason,
      day,
      ...(floorId !== undefined ? { floorId } : {}),
      gain,
    });
  }
  return out;
}

export function sanitizeParkFame(raw: unknown, fallbackSeed = DEFAULT_FAME_SEED): ParkFameState {
  let obj: Record<string, unknown> | undefined;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') obj = parsed as Record<string, unknown>;
    } catch {
      obj = undefined;
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>;
  }

  if (!obj) {
    return createInitialParkFame(fallbackSeed);
  }

  const initialRank = Number.isFinite(Number(obj.initialRank))
    ? Math.max(1, Math.min(TOTAL_PARKS, Math.round(Number(obj.initialRank))))
    : INITIAL_RANK;
  const seed = normalizeSeed(obj.seed, fallbackSeed);

  const cleanCycles: Record<string, ParkFameCycleRecord> = {};
  if (obj.cycles && typeof obj.cycles === 'object') {
    for (const [key, val] of Object.entries(obj.cycles as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const rec = val as Record<string, unknown>;
      const cycleDay = Math.round(Number(rec.cycleDay ?? key));
      if (!Number.isFinite(cycleDay) || cycleDay < SETTLEMENT_INTERVAL_DAYS || cycleDay % SETTLEMENT_INTERVAL_DAYS !== 0) {
        continue;
      }
      const excellent = Math.max(0, Math.round(Number(rec.excellent) || 0));
      const solid = Math.max(0, Math.round(Number(rec.solid) || 0));
      const slacking = Math.max(0, Math.round(Number(rec.slacking) || 0));
      const computedGain =
        excellent * FIT_TIER_RANK_GAIN.如鱼得水 +
        solid * FIT_TIER_RANK_GAIN.充实工作 +
        slacking * FIT_TIER_RANK_GAIN.摸鱼工作;
      const rawGain = Number(rec.gain);
      const gain = Number.isFinite(rawGain) && rawGain >= 0 ? Math.round(rawGain) : computedGain;
      cleanCycles[String(cycleDay)] = {
        cycleDay,
        gain,
        excellent,
        solid,
        slacking,
      };
    }
  }

  const cleanBonuses = sanitizeBonuses(obj.bonuses);
  return rebuildDerivedFields(initialRank, cleanCycles, cleanBonuses, seed);
}

export function computeArchiveCycleContribution(
  archive: Record<string, ArchiveLikeMember> | undefined,
  asOfCycleDay?: number,
): CycleContribution {
  let excellent = 0;
  let solid = 0;
  let slacking = 0;
  if (archive && typeof archive === 'object') {
    for (const member of Object.values(archive)) {
      if (!member || typeof member !== 'object') continue;
      if (asOfCycleDay !== undefined) {
        const archivedDay = Number(member.archivedDay);
        if (Number.isFinite(archivedDay) && archivedDay > asOfCycleDay) continue;
      }
      if (member.岗位适配度 === '如鱼得水') excellent++;
      else if (member.岗位适配度 === '充实工作') solid++;
      else slacking++;
    }
  }
  const totalStaff = excellent + solid + slacking;
  const gain =
    excellent * FIT_TIER_RANK_GAIN.如鱼得水 +
    solid * FIT_TIER_RANK_GAIN.充实工作 +
    slacking * FIT_TIER_RANK_GAIN.摸鱼工作;
  return { totalStaff, excellent, solid, slacking, gain };
}

function filterBonusesForContext(
  bonuses: readonly ParkFameBonusRecord[],
  safeDay: number,
  viewCtx?: FameViewContext,
): { kept: ParkFameBonusRecord[]; pruned: boolean } {
  const latestFloor =
    viewCtx?.latestFloorId !== undefined && Number.isFinite(viewCtx.latestFloorId) && viewCtx.latestFloorId >= 0
      ? Math.floor(viewCtx.latestFloorId)
      : undefined;
  const currentFloor =
    viewCtx?.currentFloorId !== undefined && Number.isFinite(viewCtx.currentFloorId) && viewCtx.currentFloorId >= 0
      ? Math.floor(viewCtx.currentFloorId)
      : undefined;

  const kept: ParkFameBonusRecord[] = [];
  let pruned = false;
  for (const b of bonuses) {
    if (b.floorId !== undefined) {
      // Exact floor-based rewind & historical snapshot protection.
      if (latestFloor !== undefined && b.floorId > latestFloor) {
        pruned = true;
        continue;
      }
      if (currentFloor !== undefined && b.floorId > currentFloor) {
        continue;
      }
      kept.push(b);
      continue;
    }
    if (b.day > safeDay) {
      pruned = true;
      continue;
    }
    kept.push(b);
  }
  return { kept, pruned };
}

/**
 * Records a floating-gain reputation bonus from a time-advance event or breakthrough story.
 * Deduplicates by `record.id` so the same milestone/event instance never double-counts.
 */
export function applyParkFameBonus(
  rawState: unknown,
  record: ParkFameBonusRecord,
  fallbackSeed?: number,
): { state: ParkFameState; added: boolean } {
  const base = sanitizeParkFame(rawState, fallbackSeed ?? DEFAULT_FAME_SEED);
  const gain = Math.max(0, Math.round(Number(record.gain) || 0));
  const id = record.id.trim();
  const title = record.title.trim();
  if (!id || !title || gain <= 0) {
    return { state: base, added: false };
  }
  if (base.bonuses.some(b => b.id === id)) {
    return { state: base, added: false };
  }
  const cleanRecord: ParkFameBonusRecord = {
    id,
    source: record.source === 'milestone' ? 'milestone' : 'event',
    title,
    reason: record.reason.trim(),
    day: Math.max(1, Math.floor(Number(record.day) || 1)),
    ...(record.floorId !== undefined && Number.isFinite(record.floorId) && record.floorId >= 0
      ? { floorId: Math.floor(record.floorId) }
      : {}),
    gain,
  };
  const nextBonuses = [...base.bonuses, cleanRecord];
  return {
    state: rebuildDerivedFields(base.initialRank, base.cycles, nextBonuses, base.seed),
    added: true,
  };
}

/**
 * Deterministically reconciles 5-day fame cycles and floor-bound event/story bonuses up to `currentDay`.
 * - Settles any crossed 5-day milestones (Day 5, 10, 15, ...) once each.
 * - Rolls back future cycles & deleted-floor bonuses cleanly when the player deletes/rewinds messages.
 */
export function settleParkFameForDay(
  rawState: unknown,
  currentDay: number,
  archive: Record<string, ArchiveLikeMember> | undefined,
  fallbackSeed?: number,
  viewCtx?: FameViewContext,
): { state: ParkFameState; changed: boolean; newlySettled: ParkFameCycleRecord[] } {
  const hadRawObject = Boolean(rawState && typeof rawState === 'object');
  const seedFallback = fallbackSeed ?? DEFAULT_FAME_SEED;
  const base = sanitizeParkFame(rawState, seedFallback);
  const safeDay = Math.max(1, Math.floor(Number(currentDay) || 1));
  const targetMaxCycle = Math.floor(safeDay / SETTLEMENT_INTERVAL_DAYS) * SETTLEMENT_INTERVAL_DAYS;

  const nextCycles: Record<string, ParkFameCycleRecord> = {};
  let changed = !hadRawObject;
  const newlySettled: ParkFameCycleRecord[] = [];

  for (const [key, rec] of Object.entries(base.cycles)) {
    if (rec.cycleDay <= targetMaxCycle) {
      nextCycles[key] = rec;
    } else {
      changed = true;
    }
  }

  for (
    let cycleDay = SETTLEMENT_INTERVAL_DAYS;
    cycleDay <= targetMaxCycle;
    cycleDay += SETTLEMENT_INTERVAL_DAYS
  ) {
    const key = String(cycleDay);
    if (!Object.hasOwn(nextCycles, key)) {
      const contrib = computeArchiveCycleContribution(archive, cycleDay);
      const record: ParkFameCycleRecord = {
        cycleDay,
        gain: contrib.gain,
        excellent: contrib.excellent,
        solid: contrib.solid,
        slacking: contrib.slacking,
      };
      nextCycles[key] = record;
      newlySettled.push(record);
      changed = true;
    }
  }

  const { kept: nextBonuses, pruned: bonusPruned } = filterBonusesForContext(base.bonuses, safeDay, viewCtx);
  if (bonusPruned) {
    changed = true;
  }

  const nextState = rebuildDerivedFields(base.initialRank, nextCycles, nextBonuses, base.seed);
  if (
    !changed &&
    (nextState.fame !== base.fame ||
      nextState.rank !== base.rank ||
      nextState.tier !== base.tier ||
      nextState.lastSettledDay !== base.lastSettledDay ||
      nextState.lastGain !== base.lastGain ||
      nextState.bonusTotal !== base.bonusTotal)
  ) {
    changed = true;
  }

  return { state: nextState, changed, newlySettled };
}

export function getNextSettlementInfo(
  currentDay: number,
  archive: Record<string, ArchiveLikeMember> | undefined,
): NextSettlementInfo {
  const safeDay = Math.max(1, Math.floor(Number(currentDay) || 1));
  const nextDay = (Math.floor(safeDay / SETTLEMENT_INTERVAL_DAYS) + 1) * SETTLEMENT_INTERVAL_DAYS;
  return {
    nextDay,
    daysRemaining: nextDay - safeDay,
    projected: computeArchiveCycleContribution(archive),
  };
}

function hashUint32(seed: number, rank: number, salt: number): number {
  let h = (seed ^ Math.imul(rank, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function getRivalCompanyName(rank: number, seed = DEFAULT_FAME_SEED, salt = 0): string {
  const safeRank = Math.max(1, Math.round(rank));
  if (safeRank <= 3) {
    return TOP_THREE_COMPANIES[safeRank - 1].name;
  }

  const prefixes =
    safeRank >= 1800 ? GRASSROOTS_PREFIXES : safeRank >= 500 ? URBAN_PREFIXES : LUXURY_PREFIXES;
  const suffixes =
    safeRank >= 1800 ? GRASSROOTS_SUFFIXES : safeRank >= 500 ? URBAN_SUFFIXES : LUXURY_SUFFIXES;

  const h1 = hashUint32(seed, safeRank, salt * 2);
  const h2 = hashUint32(seed, safeRank, salt * 2 + 1);
  return `${prefixes[h1 % prefixes.length]}${suffixes[h2 % suffixes.length]}`;
}

export function buildLeaderboardView(state: ParkFameState): LeaderboardView {
  const usedNames = new Set<string>([PARK_NAME]);
  const topThree: LeaderboardEntry[] = [];

  // Build Top 3 slots, gracefully inserting the player park if it breaks into Top 3.
  let legendCursor = 0;
  for (let slot = 1; slot <= 3; slot++) {
    if (state.rank === slot) {
      topThree.push({
        rank: slot,
        name: PARK_NAME,
        subtitle: state.tier,
        isPlayer: true,
        isTopThree: true,
      });
    } else {
      const fixed = TOP_THREE_COMPANIES[legendCursor++];
      usedNames.add(fixed.name);
      topThree.push({
        rank: slot,
        name: fixed.name,
        subtitle: fixed.subtitle,
        isPlayer: false,
        isTopThree: true,
      });
    }
  }

  const windowStart = Math.max(1, state.rank - 2);
  const windowEnd = Math.min(TOTAL_PARKS, state.rank + 2);
  const surrounding: LeaderboardEntry[] = [];

  for (let r = windowStart; r <= windowEnd; r++) {
    if (r <= 3) continue;
    if (r === state.rank) {
      surrounding.push({
        rank: r,
        name: PARK_NAME,
        subtitle: state.tier,
        isPlayer: true,
        isTopThree: false,
      });
      continue;
    }
    // If player broke into Top 3 and displaced the #3 legend down to #4, show that legend at #4.
    if (r === 4 && state.rank <= 3 && legendCursor < TOP_THREE_COMPANIES.length) {
      const displaced = TOP_THREE_COMPANIES[legendCursor++];
      usedNames.add(displaced.name);
      surrounding.push({
        rank: r,
        name: displaced.name,
        subtitle: displaced.subtitle,
        isPlayer: false,
        isTopThree: false,
      });
      continue;
    }

    let name = getRivalCompanyName(r, state.seed, 0);
    for (let salt = 1; usedNames.has(name) && salt < 12; salt++) {
      name = getRivalCompanyName(r, state.seed, salt);
    }
    usedNames.add(name);
    surrounding.push({
      rank: r,
      name,
      isPlayer: false,
      isTopThree: false,
    });
  }

  const showGap = surrounding.length > 0 && surrounding[0].rank > 4;
  return { topThree, showGap, surrounding };
}

export function readParkFame(source: 'tavern' | 'preview'): { state: ParkFameState; exists: boolean } {
  if (source === 'preview') {
    return { state: createInitialParkFame(DEFAULT_FAME_SEED), exists: true };
  }
  const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
  const raw = vars?.[FAME_KEY];
  const exists = Boolean(raw && typeof raw === 'object');
  return {
    state: exists ? sanitizeParkFame(raw) : createInitialParkFame(DEFAULT_FAME_SEED),
    exists,
  };
}

export async function writeParkFame(
  source: 'tavern' | 'preview',
  state: ParkFameState,
): Promise<void> {
  if (source === 'preview') return;
  await updateVariablesWith(
    vars => {
      vars[FAME_KEY] = state;
      return vars;
    },
    { type: 'chat' },
  );
}
