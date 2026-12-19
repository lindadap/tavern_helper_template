import { z } from 'zod';
import {
  CITY_LOCATIONS,
  DISPATCH_FIT_TIERS,
  isCityLocation,
  normalizeCityLocation,
  type CityLocation,
  type DispatchFitTier,
} from './dispatch-jobs';
import {
  hasMeowLocationPrefix,
  isMeowLocation,
  MEOW_LOCATION_PREFIX,
  MEOW_LOCATIONS,
  normalizeMeowLocation,
  type MeowLocation,
} from './meow-planet';

export {
  CITY_LOCATIONS,
  DISPATCH_FIT_TIERS,
  hasMeowLocationPrefix,
  isCityLocation,
  isMeowLocation,
  MEOW_LOCATION_PREFIX,
  MEOW_LOCATIONS,
  normalizeCityLocation,
  normalizeMeowLocation,
};
export type { CityLocation, DispatchFitTier, MeowLocation };

export const EMOTIONS = ['平静', '开心', '发情', '沉溺快感', '生气', '暴怒', '委屈', '无语', '害羞'] as const;
export const WUTIANTIAN_EMOTIONS = ['平静', '开心', '发情', '生气', '吃醋', '委屈', '害羞'] as const;
export type WutiantianEmotion = (typeof WUTIANTIAN_EMOTIONS)[number];
export const TANSANGSANG_EMOTIONS = [
  '平静',
  '开心',
  '得意坏笑',
  '害羞',
  '傲娇',
  '生气',
  '委屈',
  '发情',
  '得意忘形',
  '挑衅',
  '沉溺快感',
  '深爱依恋',
] as const;
export type TansangsangEmotion = (typeof TANSANGSANG_EMOTIONS)[number];
export const ALL_EMOTIONS = [
  '平静',
  '开心',
  '得意坏笑',
  '害羞',
  '傲娇',
  '生气',
  '暴怒',
  '吃醋',
  '委屈',
  '无语',
  '发情',
  '得意忘形',
  '挑衅',
  '沉溺快感',
  '深爱依恋',
] as const;
export type AnyEmotion = (typeof ALL_EMOTIONS)[number];

export function normalizeWutiantianEmotion(raw: unknown): WutiantianEmotion {
  const val = String(raw ?? '').trim();
  if ((WUTIANTIAN_EMOTIONS as readonly string[]).includes(val)) {
    return val as WutiantianEmotion;
  }
  if (val === '沉溺快感') return '发情';
  if (val === '暴怒') return '生气';
  if (val === '无语') return '委屈';
  return '委屈';
}

export function normalizeTansangsangEmotion(raw: unknown): TansangsangEmotion {
  const val = String(raw ?? '').trim();
  if ((TANSANGSANG_EMOTIONS as readonly string[]).includes(val)) {
    return val as TansangsangEmotion;
  }
  if (val === '暴怒') return '生气';
  if (val === '无语') return '傲娇';
  if (val === '吃醋') return '委屈';
  if (val === '得意') return '得意坏笑';
  if (val === '嚣张') return '挑衅';
  if (val === '深爱' || val === '依恋' || val === '撒娇') return '深爱依恋';
  if (val === '高潮') return '沉溺快感';
  return '委屈';
}

export const TIME_SLOTS = ['上午', '中午', '黄昏', '夜晚'] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

export const COMPANY_LOCATIONS = [
  '老板办公室',
  '老板卧室',
  '异种娘宿舍',
  '办公区',
  '餐厅',
  '医疗室',
  '训练场/斗兽场',
  '调教室',
] as const;

export type CompanyLocation = (typeof COMPANY_LOCATIONS)[number];

export const ALL_MAP_LOCATIONS = [...COMPANY_LOCATIONS, ...CITY_LOCATIONS, ...MEOW_LOCATIONS] as const;
export type MapLocation = CompanyLocation | CityLocation | MeowLocation;

export const DEFAULT_LOCATION: CompanyLocation = '训练场/斗兽场';
export const LVQINGQING_COMBAT_POWER = 75;
export const WUTIANTIAN_COMBAT_POWER = 65;
export const TANSANGSANG_COMBAT_POWER = 52;
export const TANSANGSANG_DAILY_COOLING = 30;
export const TANSANGSANG_CONFIRMED_FLOOR = 90;
export const ROSTER_SOFT_CAP = 8;
export const BATTLE_IDLE_SHUTOFF_TURNS = 3;

export const TANSANGSANG_STAGES = ['傲傲傲娇', '傲傲娇娇', '傲娇娇', '傲娇娇娇'] as const;
export type TansangsangStage = (typeof TANSANGSANG_STAGES)[number];

export function tansangsangStageOf(value: number, confirmed = false): TansangsangStage {
  return value < 90 ? '傲傲傲娇' : value < 180 ? '傲傲娇娇' : value < 270 || !confirmed ? '傲娇娇' : '傲娇娇娇';
}

/**
 * Natural cooling for Tan Sangsang's sugar-tiger melting meter:
 * - Only activates AFTER love confirmation (`confirmed === true`).
 * - Every calendar day advance cools melting by 30 points, with a hard floor at 90 (stage 2: 傲傲娇娇)
 *   so she only gets playfully pouty and NEVER drops back into stage 1 (傲傲傲娇).
 */
export function settleTansangsangMelting(
  currentMelting: number,
  daysElapsed: number,
  confirmed = false,
): number {
  const base = Math.max(0, Math.min(300, Number.isFinite(currentMelting) ? Math.round(currentMelting) : 20));
  if (!confirmed) return base;
  const steps = Math.max(0, Math.floor(Number.isFinite(daysElapsed) ? daysElapsed : 0));
  const cooled = base - steps * TANSANGSANG_DAILY_COOLING;
  return Math.max(TANSANGSANG_CONFIRMED_FLOOR, Math.min(300, cooled));
}

export const NUTRITION_STAGES = ['初始', '纤细', '匀称', '丰满', '超重'] as const;
export type NutritionStage = (typeof NUTRITION_STAGES)[number];

/**
 * Wu Tiantian's D20 combat stage bonus based on her settled nutrition stage:
 * - 初始: +0, 纤细: +2, 匀称: +3 (peak balance), 丰满: +2, 超重: +1
 */
export function wutiantianCombatBonusOf(stage: NutritionStage): number {
  switch (stage) {
    case '初始':
      return 0;
    case '纤细':
      return 2;
    case '匀称':
      return 3;
    case '丰满':
      return 2;
    case '超重':
      return 1;
  }
}

export function nutritionStageOf(value: number): NutritionStage {
  if (value < 40) return '初始';
  if (value < 90) return '纤细';
  if (value < 140) return '匀称';
  if (value < 190) return '丰满';
  return '超重';
}

export function nextDayNutritionPreview(
  nutrition: number,
  settledStage: NutritionStage,
): { label: string; delta: number | null; resetsTo?: number } {
  if (settledStage === '超重') {
    return { label: '次日回落 150', delta: null, resetsTo: 150 };
  }
  if (settledStage === '丰满') {
    if (nutrition >= 190) {
      return { label: '次日晋级超重', delta: 0 };
    }
    return { label: '次日结算 -5', delta: -5 };
  }
  if (settledStage === '匀称') {
    return { label: '次日结算 0（平衡）', delta: 0 };
  }
  return { label: '次日结算 +5', delta: 5 };
}

/**
 * Settles Wu Tiantian's nutrition across `daysElapsed` day transitions:
 * - 初始 / 纤细: daily net +5 (absorption +10, stomach drain -5)
 * - 匀称: daily net 0 (absorption +10, stomach drain -10)
 * - 丰满: daily net -5 (absorption +5, stomach drain -10); if already fed to >= 190 on that day, promotes directly into 超重
 * - 超重: unconditionally falls back to 150 (丰满) on the next day change
 */
export function settleWutiantianNutrition(
  currentNutrition: number,
  currentSettledStage: NutritionStage,
  daysElapsed: number,
): { nutrition: number; settledStage: NutritionStage } {
  let val = Math.max(0, Math.min(200, Math.round(Number.isFinite(currentNutrition) ? currentNutrition : 20)));
  let stage: NutritionStage = (NUTRITION_STAGES as readonly string[]).includes(currentSettledStage)
    ? currentSettledStage
    : nutritionStageOf(val);
  const steps = Math.max(0, Math.floor(Number.isFinite(daysElapsed) ? daysElapsed : 0));

  for (let i = 0; i < steps; i++) {
    if (stage === '超重') {
      val = 150;
      stage = '丰满';
    } else if (stage === '初始' || stage === '纤细') {
      val = Math.max(0, Math.min(200, val + 5));
      stage = nutritionStageOf(val);
    } else if (stage === '匀称') {
      val = Math.max(0, Math.min(200, val));
      stage = nutritionStageOf(val);
    } else {
      // 丰满
      if (val >= 190) {
        val = Math.max(190, Math.min(200, val));
        stage = '超重';
      } else {
        val = Math.max(0, Math.min(200, val - 5));
        stage = nutritionStageOf(val);
      }
    }
  }

  return { nutrition: val, settledStage: stage };
}

export type ScheduleBucket = '上午' | '中午' | '黄昏';

function toScheduleBucket(slot: TimeSlot): ScheduleBucket {
  if (slot === '中午') return '中午';
  if (slot === '黄昏') return '黄昏';
  return '上午';
}

// Lvqingqing can visit the boss's office and bedroom; she never auto-wanders into 调教室.
export const LVQINGQING_LOCATION_WEIGHTS = {
  early: {
    上午: {
      '训练场/斗兽场': 30,
      餐厅: 20,
      办公区: 20,
      异种娘宿舍: 15,
      老板办公室: 5,
      老板卧室: 5,
      医疗室: 5,
      调教室: 0,
    },
    中午: {
      餐厅: 35,
      '训练场/斗兽场': 25,
      办公区: 15,
      异种娘宿舍: 10,
      老板办公室: 5,
      老板卧室: 5,
      医疗室: 5,
      调教室: 0,
    },
    黄昏: {
      餐厅: 25,
      异种娘宿舍: 25,
      '训练场/斗兽场': 20,
      办公区: 15,
      老板办公室: 5,
      老板卧室: 5,
      医疗室: 5,
      调教室: 0,
    },
  },
  late: {
    上午: {
      老板卧室: 25,
      老板办公室: 20,
      办公区: 20,
      餐厅: 15,
      '训练场/斗兽场': 10,
      异种娘宿舍: 5,
      医疗室: 5,
      调教室: 0,
    },
    中午: {
      餐厅: 30,
      老板办公室: 20,
      老板卧室: 15,
      办公区: 15,
      '训练场/斗兽场': 10,
      异种娘宿舍: 5,
      医疗室: 5,
      调教室: 0,
    },
    黄昏: {
      老板卧室: 30,
      餐厅: 25,
      老板办公室: 15,
      办公区: 15,
      '训练场/斗兽场': 5,
      异种娘宿舍: 5,
      医疗室: 5,
      调教室: 0,
    },
  },
} as const satisfies Record<'early' | 'late', Record<ScheduleBucket, Record<CompanyLocation, number>>>;

// Wu Tiantian is gentle, food-loving, and clings to {{user}}; she never auto-wanders into 训练场/斗兽场 or 调教室.
export const WUTIANTIAN_LOCATION_WEIGHTS = {
  上午: {
    异种娘宿舍: 25,
    餐厅: 20,
    老板卧室: 20,
    办公区: 15,
    老板办公室: 10,
    医疗室: 10,
    '训练场/斗兽场': 0,
    调教室: 0,
  },
  中午: {
    餐厅: 40,
    老板办公室: 15,
    办公区: 15,
    异种娘宿舍: 15,
    老板卧室: 10,
    医疗室: 5,
    '训练场/斗兽场': 0,
    调教室: 0,
  },
  黄昏: {
    老板卧室: 25,
    餐厅: 25,
    异种娘宿舍: 20,
    老板办公室: 15,
    办公区: 10,
    医疗室: 5,
    '训练场/斗兽场': 0,
    调教室: 0,
  },
} as const satisfies Record<ScheduleBucket, Record<CompanyLocation, number>>;

// Tan Sangsang loves sweets and claiming cozy territory; early she sulks in dorm/lounge/dining, later she crowds into boss's office & bedroom.
export const TANSANGSANG_LOCATION_WEIGHTS = {
  early: {
    上午: {
      异种娘宿舍: 30,
      办公区: 25,
      餐厅: 25,
      '训练场/斗兽场': 5,
      老板办公室: 5,
      老板卧室: 5,
      医疗室: 5,
      调教室: 0,
    },
    中午: {
      餐厅: 40,
      办公区: 25,
      异种娘宿舍: 15,
      老板办公室: 10,
      老板卧室: 5,
      '训练场/斗兽场': 0,
      医疗室: 5,
      调教室: 0,
    },
    黄昏: {
      异种娘宿舍: 30,
      餐厅: 30,
      办公区: 20,
      老板卧室: 10,
      老板办公室: 5,
      '训练场/斗兽场': 0,
      医疗室: 5,
      调教室: 0,
    },
  },
  late: {
    上午: {
      老板卧室: 30,
      老板办公室: 25,
      餐厅: 20,
      办公区: 15,
      异种娘宿舍: 5,
      医疗室: 5,
      '训练场/斗兽场': 0,
      调教室: 0,
    },
    中午: {
      餐厅: 30,
      老板办公室: 25,
      老板卧室: 20,
      办公区: 15,
      异种娘宿舍: 5,
      医疗室: 5,
      '训练场/斗兽场': 0,
      调教室: 0,
    },
    黄昏: {
      老板卧室: 35,
      餐厅: 25,
      老板办公室: 20,
      办公区: 10,
      异种娘宿舍: 5,
      医疗室: 5,
      '训练场/斗兽场': 0,
      调教室: 0,
    },
  },
} as const satisfies Record<'early' | 'late', Record<ScheduleBucket, Record<CompanyLocation, number>>>;

// Common park heteromorph NPCs NEVER auto-enter 老板办公室, 老板卧室, or 调教室.
export const NPC_LOCATION_WEIGHTS = {
  上午: {
    '训练场/斗兽场': 25,
    办公区: 25,
    异种娘宿舍: 25,
    餐厅: 20,
    医疗室: 5,
    老板办公室: 0,
    老板卧室: 0,
    调教室: 0,
  },
  中午: {
    餐厅: 40,
    办公区: 25,
    异种娘宿舍: 15,
    '训练场/斗兽场': 15,
    医疗室: 5,
    老板办公室: 0,
    老板卧室: 0,
    调教室: 0,
  },
  黄昏: {
    异种娘宿舍: 30,
    餐厅: 30,
    '训练场/斗兽场': 20,
    办公区: 15,
    医疗室: 5,
    老板办公室: 0,
    老板卧室: 0,
    调教室: 0,
  },
} as const satisfies Record<ScheduleBucket, Record<CompanyLocation, number>>;

export function isCompanyLocation(value: string): value is CompanyLocation {
  return (COMPANY_LOCATIONS as readonly string[]).includes(value);
}

export function isAwayLocation(value: string): boolean {
  return isCityLocation(value) || isMeowLocation(value);
}

export function isMapLocation(value: string): value is MapLocation {
  return isCompanyLocation(value) || isCityLocation(value) || isMeowLocation(value);
}

export function normalizeLocation(raw: string): CompanyLocation {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_LOCATION;
  if (isCompanyLocation(trimmed)) return trimmed;

  if (trimmed.includes('调教室') || trimmed.includes('训诫室') || trimmed.includes('小黑屋')) return '调教室';
  if (trimmed.includes('办公区') || trimmed === '大厅' || trimmed.includes('客厅') || trimmed.includes('公共办公')) {
    return '办公区';
  }
  if (trimmed.includes('办公室') || trimmed.includes('3F') || trimmed.includes('3f') || trimmed.includes('三楼')) {
    return '老板办公室';
  }
  if (trimmed.includes('卧室') || trimmed.includes('主卧')) return '老板卧室';
  if (trimmed.includes('宿舍')) return '异种娘宿舍';
  if (trimmed.includes('餐厅') || trimmed.includes('食堂') || trimmed.includes('厨房')) return '餐厅';
  if (trimmed.includes('医疗室') || trimmed.includes('医务室') || trimmed.includes('治疗室')) return '医疗室';
  if (trimmed.includes('训练场') || trimmed.includes('斗兽场') || trimmed.includes('B1') || trimmed.includes('b1')) {
    return '训练场/斗兽场';
  }

  return '办公区';
}

export function normalizeMapLocation(raw: string): MapLocation {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_LOCATION;
  if (isCompanyLocation(trimmed)) return trimmed;
  const city = normalizeCityLocation(trimmed);
  if (city) return city;
  const meow = normalizeMeowLocation(trimmed);
  if (meow) return meow;
  return normalizeLocation(trimmed);
}

function pickFromWeights(
  weights: Record<CompanyLocation, number>,
  rng: () => number = Math.random,
  fallback: CompanyLocation = DEFAULT_LOCATION,
): CompanyLocation {
  const entries = Object.entries(weights) as [CompanyLocation, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  if (total <= 0) return fallback;
  let cursor = rng() * total;
  for (const [location, weight] of entries) {
    if (weight <= 0) continue;
    cursor -= weight;
    if (cursor <= 0) return location;
  }
  return fallback;
}

export function pickLvqingqingLocation(
  stage: string,
  slot: TimeSlot = '上午',
  rng: () => number = Math.random,
): CompanyLocation {
  const phase = stage === '恋爱期' || stage === '妻子期' ? 'late' : 'early';
  const bucket = toScheduleBucket(slot);
  return pickFromWeights(LVQINGQING_LOCATION_WEIGHTS[phase][bucket], rng, DEFAULT_LOCATION);
}

export function pickWutiantianLocation(
  slot: TimeSlot = '上午',
  rng: () => number = Math.random,
): CompanyLocation {
  const bucket = toScheduleBucket(slot);
  return pickFromWeights(WUTIANTIAN_LOCATION_WEIGHTS[bucket], rng, '异种娘宿舍');
}

export function pickTansangsangLocation(
  stage: string,
  slot: TimeSlot = '上午',
  rng: () => number = Math.random,
): CompanyLocation {
  const phase = stage === '傲娇娇' || stage === '傲娇娇娇' ? 'late' : 'early';
  const bucket = toScheduleBucket(slot);
  return pickFromWeights(TANSANGSANG_LOCATION_WEIGHTS[phase][bucket], rng, '异种娘宿舍');
}

export function pickNpcLocation(
  slot: TimeSlot = '上午',
  rng: () => number = Math.random,
): CompanyLocation {
  const bucket = toScheduleBucket(slot);
  return pickFromWeights(NPC_LOCATION_WEIGHTS[bucket], rng, '异种娘宿舍');
}

export function stageOf(value: number, confirmed = false) {
  return value < 90 ? '宠物期' : value < 180 ? '暧昧期' : value < 270 || !confirmed ? '恋爱期' : '妻子期';
}

export function obedienceStageOf(value: number) {
  return value < 30 ? '野性戒备' : value < 60 ? '勉强低头' : value < 90 ? '温顺听话' : '彻底驯服';
}

export function trustStageOf(value: number) {
  return value < 30 ? '疏离戒心' : value < 60 ? '微有好感' : value < 90 ? '亲近依恋' : '深爱黏人';
}

const mapLocationField = z.string().transform(normalizeMapLocation).prefault(DEFAULT_LOCATION);
const wutiantianLocationField = z.string().transform(normalizeMapLocation).prefault('医疗室');
const tansangsangLocationField = z.string().transform(normalizeMapLocation).prefault('异种娘宿舍');
const rosterLocationField = z.string().transform(normalizeMapLocation).prefault('调教室');
const optionalFitTierField = z
  .enum(['', ...DISPATCH_FIT_TIERS])
  .catch('')
  .prefault('');

export const RosterMemberSchema = z.object({
  种族: z.string().trim().min(1).prefault('猫娘'),
  性格: z.string().trim().prefault('傲娇'),
  外貌: z.string().trim().prefault('匀称可爱'),
  印象颜色: z.string().trim().prefault('暖橘橙'),
  服装风格: z.string().trim().prefault('宽松居家针织风'),
  当前职业: z.string().trim().prefault(''),
  工作地点: z.string().trim().prefault(''),
  岗位适配度: optionalFitTierField,
  简介: z.string().trim().prefault('刚入园的新异种娘，还在警惕地打量四周。'),
  位置: rosterLocationField,
  好感度: z.coerce.number().transform(v => Math.max(0, Math.min(100, Math.round(v)))).prefault(10),
  服从度: z.coerce.number().transform(v => Math.max(0, Math.min(100, Math.round(v)))).prefault(15),
  _战力: z.coerce.number().transform(v => Math.max(10, Math.min(100, Math.round(v)))).prefault(40),
}).prefault({}).transform(member => ({
  ...member,
  $驯服阶段: obedienceStageOf(member.服从度),
  $信任阶段: trustStageOf(member.好感度),
}));

export type RosterMember = z.output<typeof RosterMemberSchema>;

export const DEFAULT_INITIAL_ROSTER: Record<string, z.input<typeof RosterMemberSchema>> = {
  小倩: {
    种族: '狐娘',
    性格: '黏人、心机、调皮',
    外貌: '赤狐特征，正常身高、身材匀称柔软、C罩杯、美艳娇俏系，狐耳灵敏泛粉，蓬松红棕大狐尾总爱缠人撒娇',
    印象颜色: '浅樱粉',
    服装风格: '慵懒睡衣开衫风',
    当前职业: '',
    工作地点: '',
    岗位适配度: '',
    简介: '爱撒娇爱耍小聪明的狐娘，惯会甜言蜜语讨要零食，被拆穿就装无辜，是可可的欢喜冤家。',
    位置: '办公区',
    好感度: 35,
    服从度: 70,
    _战力: 42,
  },
  可可: {
    种族: '犬娘',
    性格: '开朗、天然呆、黏人',
    外貌: '金毛犬特征，正常身高、丰满娇软、E罩杯、元气甜妹系，胸前饱满沉甸甸，凑近闻东西或扑人时宽松领口总傻乎乎险些走光',
    印象颜色: '琥珀金',
    服装风格: '宽松居家针织风',
    当前职业: '',
    工作地点: '',
    岗位适配度: '',
    简介: '精力过剩的犬娘，忠诚热情一根筋，看到什么都好奇地凑上去闻，和小倩是欢喜冤家。',
    位置: '办公区',
    好感度: 50,
    服从度: 80,
    _战力: 46,
  },
};

export const OutpostDeltaSchema = z.object({
  好感度: z.coerce.number().optional(),
  服从度: z.coerce.number().optional(),
  简介: z.string().trim().optional(),
});

export type OutpostDelta = z.output<typeof OutpostDeltaSchema>;

export const Schema = z.object({
  系统: z.object({
    天数: z.coerce.number().int().min(1).prefault(1),
    时段: z.enum(TIME_SLOTS).prefault('上午'),
    玩家位置: mapLocationField,
    战斗中: z.boolean().prefault(false),
    _战斗静止计数: z.coerce.number().int().min(0).prefault(0),
  }).prefault({}),
  吕青青: z.object({
    塑形度: z.coerce.number().transform(v => Math.max(0, Math.min(300, v))).prefault(20),
    爱恋确认: z.boolean().prefault(false),
    情绪: z.enum(EMOTIONS).prefault('委屈'),
    在场: z.boolean().prefault(true),
    位置: mapLocationField,
    _战力: z.coerce.number().transform(v => Math.max(10, Math.min(100, Math.round(v)))).prefault(LVQINGQING_COMBAT_POWER),
    心声: z.string().trim().refine(s => !/\s/u.test(s) && Array.from(s).length >= 10 && Array.from(s).length <= 30, '心声必须为10至30个字符，不能包含空白').prefault('青青再也不想被丢出去了,能留在这里吗?'),
  }).prefault({}).transform(data => ({ ...data, $阶段: stageOf(data.塑形度, data.爱恋确认) })),
  吴恬恬: z.object({
    已入园: z.boolean().prefault(false),
    养分值: z.coerce.number().transform(v => Math.max(0, Math.min(200, Math.round(v)))).prefault(20),
    已结算阶段: z.enum(NUTRITION_STAGES).catch('初始').prefault('初始'),
    情绪: z.string().transform(normalizeWutiantianEmotion).prefault('委屈'),
    在场: z.boolean().prefault(false),
    位置: wutiantianLocationField,
    _战力: z.coerce.number().transform(v => Math.max(10, Math.min(100, Math.round(v)))).prefault(WUTIANTIAN_COMBAT_POWER),
    心声: z.string().trim().refine(s => !/\s/u.test(s) && Array.from(s).length >= 10 && Array.from(s).length <= 30, '心声必须为10至30个字符，不能包含空白').prefault('这里暖呼呼的,王子殿下真的不会再丢下恬恬了吗?'),
  }).prefault({}).transform(data => ({
    ...data,
    在场: data.已入园 ? data.在场 : false,
  })),
  谭丧丧: z.object({
    已入园: z.boolean().prefault(false),
    融化度: z.coerce.number().transform(v => Math.max(0, Math.min(300, Math.round(v)))).prefault(20),
    爱恋确认: z.boolean().prefault(false),
    情绪: z.string().transform(normalizeTansangsangEmotion).prefault('委屈'),
    在场: z.boolean().prefault(false),
    位置: tansangsangLocationField,
    _战力: z.coerce.number().transform(v => Math.max(10, Math.min(100, Math.round(v)))).prefault(TANSANGSANG_COMBAT_POWER),
    心声: z.string().trim().refine(s => !/\s/u.test(s) && Array.from(s).length >= 10 && Array.from(s).length <= 30, '心声必须为10至30个字符，不能包含空白').prefault('谁哭了!本小姐明天就要回喵星…炖蛋不准给白面馒头!'),
  }).prefault({}).transform(data => ({
    ...data,
    在场: data.已入园 ? data.在场 : false,
    $阶段: tansangsangStageOf(data.融化度, data.爱恋确认),
  })),
  名册: z.record(z.string().trim().min(1), RosterMemberSchema).prefault(DEFAULT_INITIAL_ROSTER),
  // Ephemeral write-back channel for city-dispatched heteromorph updates; pruned after merging into chat archive.
  外勤变更: z.record(z.string().trim().min(1), OutpostDeltaSchema).optional(),
}).prefault({});

export type Schema = z.output<typeof Schema>;
