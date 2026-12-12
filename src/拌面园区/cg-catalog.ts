import {
  isMilestoneUnlocked,
  type MilestoneViewContext,
  type StoryMilestonesMap,
} from './story-milestones';
import type { MapLocation, NutritionStage, Schema } from './schema';

export const CG_GALLERY_KEY = 'banmian_cg_gallery';
export const CG_GLOBAL_STORAGE_KEY = 'banmian_cg_global_v1';

/**
 * Reusable image host base roots.
 * Add your GitHub / jsDelivr / R2 / meee root here so catalog entries stay short and typo-free.
 */
export const CG_HOST_BASES = {
  meee: 'https://i.meee.com.tw/',
} as const;

export type CgHostKey = keyof typeof CG_HOST_BASES;
export type CgHeroineGroup = '吕青青' | '吴恬恬' | '双人' | '园区通用';
export type CgCategory = '专属剧情' | '日常插图' | '亲密互动';
export type CgTriggerMode = 'milestone' | 'prose_auto' | 'stat_derived';

export interface CgGateRule {
  /** Linked milestone ID for verbatim milestone CGs (auto-unlocked when milestone completes). */
  milestoneId?: string;
  /** Legacy fallback: auto-unlock when Lvqingqing shaping already passed this value on older saves. */
  legacyMinLqqShaping?: number;
  /** Lvqingqing prerequisite thresholds. */
  minLqqShaping?: number;
  maxLqqShaping?: number;
  lqqStages?: readonly ('宠物期' | '暧昧期' | '恋爱期' | '妻子期')[];
  requiresLqqConfirmed?: boolean;
  /** Wu Tiantian prerequisite thresholds (automatically requires 吴恬恬.已入园 === true). */
  requiresWttJoined?: boolean;
  wttStages?: readonly NutritionStage[];
  minWttNutrition?: number;
  /** Shared world/scene constraints. */
  minDay?: number;
  locations?: readonly MapLocation[];
  requiresBattle?: boolean;
  /**
   * Whether the heroine(s) must currently be on-stage for `prose_auto` EJS injection.
   * Defaults to true for Lvqingqing / Wu Tiantian / 双人 entries (strictly 0-token when off-stage).
   */
  requiresPresent?: boolean;
}

export interface CgCatalogEntry {
  /** Stable ASCII ID (never rename once shipped so old chat saves keep their unlocks). */
  id: string;
  /** Display title in gallery and image alt text. */
  title: string;
  heroine: CgHeroineGroup;
  category: CgCategory;
  mode: CgTriggerMode;
  /** Cover / primary image URL. */
  url: string;
  /** Optional multi-variant image list for this scene (includes cover URL). */
  variants?: readonly string[];
  /** True for explicit NSFW illustrations so players can toggle blur protection in the gallery. */
  isNsfw?: boolean;
  /** Concise spoiler-free unlock hint shown on locked gallery cards. */
  condText: string;
  /**
   * For `mode === 'prose_auto'`: one concise sentence telling the AI the exact moment in prose
   * to embed `<StoryCg src="..." alt="..."/>`.
   */
  sceneHint?: string;
  /** Defaults to false: once shown in this chat, omitted from future AI prose-illustration prompts. */
  repeatable?: boolean;
  /** Optional prerequisite gate based purely on existing stat_data & milestones (zero new MVU keys). */
  gate?: CgGateRule;
}

export interface CgUnlockRecord {
  unlocked: true;
  messageId: number;
  day: number;
  source?: 'prose' | 'milestone' | 'stat' | 'preset';
}

export type CgGalleryMap = Record<string, CgUnlockRecord>;

function meee(file: string): string {
  return `${CG_HOST_BASES.meee}${file}`;
}

/**
 * Returns all variant URLs belonging to a CG entry (always at least 1 URL, deduplicated).
 */
export function getCgUrls(entry: Pick<CgCatalogEntry, 'url' | 'variants'>): readonly string[] {
  if (!entry.variants || entry.variants.length === 0) return [entry.url];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of entry.variants) {
    if (raw && !seen.has(raw)) {
      seen.add(raw);
      out.push(raw);
    }
  }
  if (entry.url && !seen.has(entry.url)) {
    out.unshift(entry.url);
  }
  return out;
}

/**
 * Helper to join a base URL and filename safely (URL-encoding non-ASCII filenames for GitHub/CDN hosts).
 */
export function buildCgUrl(baseUrl: string, filename: string): string {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cleanFile = filename.replace(/^\/+/, '');
  const encodedPath = cleanFile
    .split('/')
    .map(segment => encodeURIComponent(decodeURIComponentSafe(segment)))
    .join('/');
  return `${cleanBase}${encodedPath}`;
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Normalizes a URL for robust matching between raw Chinese filenames and percent-encoded URLs.
 */
export function normalizeCgUrlForMatch(rawUrl: string): string {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const decodedPath = parsed.pathname
      .split('/')
      .map(seg => decodeURIComponentSafe(seg))
      .join('/');
    return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${decodedPath}`;
  } catch {
    return decodeURIComponentSafe(trimmed).toLowerCase();
  }
}

/**
 * Single Source of Truth for ALL Banmian Park CGs & Prose Illustrations.
 * Currently contains 21 scene groups (52 verified HTTP 200 images):
 * - 3 exclusive story milestone CGs (3 images)
 * - 8 Lvqingqing intimate prose CG groups (18 images)
 * - 6 Wu Tiantian stage-locked intimate prose CG groups (20 images: 纤细 12 / 匀称 4 / 丰满 4)
 * - 4 Dual-heroine (Lvqingqing & Wu Tiantian) intimate prose CG groups (11 images)
 */
export const CG_CATALOG: readonly CgCatalogEntry[] = [
  // ===== 专属剧情 CG（3 组 · 3 图）=====
  {
    id: 'lqq_180_bath',
    title: '暖风里的旧梦魇',
    heroine: '吕青青',
    category: '专属剧情',
    mode: 'milestone',
    url: meee('DnNGWCP.png'),
    isNsfw: false,
    condText: '触发吕青青 180 塑形度专属剧情《暖风里的旧梦魇》解锁',
    gate: {
      milestoneId: 'lqq_180_hairdryer',
      legacyMinLqqShaping: 181,
    },
  },
  {
    id: 'wtt_day7_porridge',
    title: '雨夜里的一碗热粥',
    heroine: '吴恬恬',
    category: '专属剧情',
    mode: 'milestone',
    url: meee('ob42iES.png'),
    isNsfw: false,
    condText: '第 7 天起触发吴恬恬入园剧情《雨夜接回的小公主》（或使用双女主开局）解锁',
    gate: {
      milestoneId: 'wtt_join_day7',
      requiresWttJoined: true,
    },
  },
  {
    id: 'wtt_day20_bed',
    title: '被窝里的大猫饼',
    heroine: '吴恬恬',
    category: '专属剧情',
    mode: 'milestone',
    url: meee('DAZeTiV.png'),
    isNsfw: false,
    condText: '吴恬恬入园满 20 天且处于丰满阶段时，触发专属剧情《冰雪神女与被窝里的大猫饼》解锁',
    gate: {
      milestoneId: 'wtt_day20_reporters',
    },
  },

  // ===== 吕青青 · 正文亲密插图（8 组 · 18 图）=====
  {
    id: 'lqq_doggy_creampie',
    title: '后入·跪趴按床流精高潮',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('ORqR7h6.png'),
    variants: [meee('ORqR7h6.png'), meee('IBx9vi8.png')],
    isNsfw: true,
    condText: '与吕青青在正文中触发跪趴按床后入至流精高潮时解锁',
    sceneHint: '吕青青跪趴在床上被按住腰臀从背后猛烈后入至失神流精高潮',
  },
  {
    id: 'lqq_standing_doggy_squirt',
    title: '站立后入·高举双臂潮吹',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('o0HQmI7.png'),
    variants: [meee('o0HQmI7.png'), meee('EE0ltQX.png'), meee('ZkKW7nX.png')],
    isNsfw: true,
    condText: '与吕青青在正文中触发站立后入高举双臂并潮吹时解锁',
    sceneHint: '吕青青站立被从后方抬高双臂顶弄后入至失控潮吹喷水',
  },
  {
    id: 'lqq_yogaball_oral_vibe',
    title: '瑜伽球口交与按摩棒调教',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('4tLZACS.png'),
    variants: [meee('4tLZACS.png'), meee('rzpWrY2.png')],
    isNsfw: true,
    condText: '在正文中对吕青青进行瑜伽球口交与按摩棒阴蒂调教时解锁',
    sceneHint: '吕青青伏在瑜伽球上口交侍奉、同时被按摩棒抵住阴蒂震动调教',
  },
  {
    id: 'lqq_kneel_lookup_tongue',
    title: '跪姿仰视·吐舌承欢',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('wtWtdvt.png'),
    variants: [meee('wtWtdvt.png'), meee('xOJOeQD.png'), meee('bPa3bd1.png')],
    isNsfw: true,
    condText: '与吕青青在正文中触发跪姿仰视吐舌承欢画面时解锁',
    sceneHint: '吕青青跪在身前湿润仰视、微吐粉舌等待承欢或颜射特写',
  },
  {
    id: 'lqq_sit_masturbate_squirt',
    title: '坐姿自慰潮吹',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('2MfeWtJ.png'),
    variants: [meee('2MfeWtJ.png')],
    isNsfw: true,
    condText: '在正文中触发吕青青坐姿掰穴自慰至潮吹喷水时解锁',
    sceneHint: '吕青青坐着分开双腿掰开私处自慰抚弄至潮吹喷水',
  },
  {
    id: 'lqq_supine_masturbate_squirt',
    title: '仰卧自慰潮吹',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('P99kIGP.png'),
    variants: [meee('P99kIGP.png'), meee('tRFFcrm.png')],
    isNsfw: true,
    condText: '在正文中触发吕青青仰卧掰穴自慰至潮吹喷水时解锁',
    sceneHint: '吕青青仰卧躺倒掰开私处自慰抚弄至高潮喷水潮吹',
  },
  {
    id: 'lqq_mspread_natural',
    title: 'M字开腿展示（有毛版）',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('mFSWC7C.png'),
    variants: [meee('mFSWC7C.png'), meee('uIRnDeO.png'), meee('DyXi5rl.png')],
    isNsfw: true,
    condText: '在正文中让吕青青仰卧 M 字开腿展示自然私处时解锁',
    sceneHint: '吕青青仰卧呈M字大开双腿羞耻展示私处（自然有毛状态）',
  },
  {
    id: 'lqq_mspread_shaved',
    title: 'M字开腿展示（去毛版）',
    heroine: '吕青青',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('LiWki4P.png'),
    variants: [meee('LiWki4P.png'), meee('dfekfUE.png')],
    isNsfw: true,
    condText: '在正文中让去毛后的吕青青仰卧 M 字开腿展示私处时解锁',
    sceneHint: '吕青青仰卧呈M字大开双腿羞耻展示光滑去毛后的白虎私处',
  },

  // ===== 吴恬恬 · 纤细阶段正文亲密插图（4 组 · 12 图）=====
  {
    id: 'wtt_slim_suspended_doggy',
    title: '雌悬浮后入（纤细）',
    heroine: '吴恬恬',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('LE36qar.png'),
    variants: [meee('LE36qar.png')],
    isNsfw: true,
    condText: '吴恬恬处于纤细阶段时，在正文中触发提起悬空后入解锁',
    sceneHint: '纤细体态的吴恬恬被整个提起悬空架起双腿从后方顶弄后入',
    gate: {
      requiresWttJoined: true,
      wttStages: ['纤细'],
    },
  },
  {
    id: 'wtt_slim_supine_vibe',
    title: '仰卧弓腰·按摩棒调教（纤细）',
    heroine: '吴恬恬',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('UBrcYo4.png'),
    variants: [meee('UBrcYo4.png')],
    isNsfw: true,
    condText: '吴恬恬处于纤细阶段时，在正文中触发仰卧按摩棒阴蒂调教解锁',
    sceneHint: '纤细体态的吴恬恬仰卧弓起细腰被按摩棒抵住阴蒂震动调教',
    gate: {
      requiresWttJoined: true,
      wttStages: ['纤细'],
    },
  },
  {
    id: 'wtt_slim_prone_doggy_lick',
    title: '趴伏后入·舔胸透视（纤细）',
    heroine: '吴恬恬',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('2G2LmqS.png'),
    variants: [meee('2G2LmqS.png'), meee('ZkKo5Wq.png'), meee('GFRn9EA.png')],
    isNsfw: true,
    condText: '吴恬恬处于纤细阶段时，在正文中触发趴伏后入并舔胸时解锁',
    sceneHint: '纤细体态的吴恬恬趴伏着被从背后深入顶弄、同时俯身舔吻胸口',
    gate: {
      requiresWttJoined: true,
      wttStages: ['纤细'],
    },
  },
  {
    id: 'wtt_slim_carry_bento',
    title: '面对面抱操·火车便当（纤细）',
    heroine: '吴恬恬',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('8VKOWeN.png'),
    variants: [
      meee('8VKOWeN.png'),
      meee('TZoPnR1.png'),
      meee('BRxZwCI.png'),
      meee('thz3VSb.png'),
      meee('1KFADfx.png'),
      meee('fJ97iu6.png'),
      meee('XbrDfYE.png'),
    ],
    isNsfw: true,
    condText: '吴恬恬处于纤细阶段时，在正文中触发面对面火车便当抱操舔胸解锁',
    sceneHint: '将纤细轻巧的吴恬恬整个面对面抱起做火车便当抱操并含舔胸口',
    gate: {
      requiresWttJoined: true,
      wttStages: ['纤细'],
    },
  },

  // ===== 吴恬恬 · 匀称阶段正文亲密插图（1 组 · 4 图）=====
  {
    id: 'wtt_balanced_suspended_doggy',
    title: '雌悬浮后入（匀称）',
    heroine: '吴恬恬',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('F2Eyqa9.png'),
    variants: [meee('F2Eyqa9.png'), meee('f8dRR0D.png'), meee('w4YnVsR.png'), meee('QoJSp0I.png')],
    isNsfw: true,
    condText: '吴恬恬处于匀称阶段时，在正文中触发提起悬空后入解锁',
    sceneHint: '匀称体态的吴恬恬被整个提起悬空架着大腿后入顶弄',
    gate: {
      requiresWttJoined: true,
      wttStages: ['匀称'],
    },
  },

  // ===== 吴恬恬 · 丰满阶段正文亲密插图（1 组 · 4 图）=====
  {
    id: 'wtt_plump_bent_doggy_squirt',
    title: '弯腰站立后入·潮吹（丰满）',
    heroine: '吴恬恬',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('2aZG4rg.png'),
    variants: [meee('2aZG4rg.png'), meee('8RuxTaE.png'), meee('nk2SiVL.png'), meee('CkRFwjX.png')],
    isNsfw: true,
    condText: '吴恬恬处于丰满阶段时，在正文中触发弯腰扶地站立后入潮吹解锁',
    sceneHint: '丰满体态的吴恬恬弯腰扶地高高撅起丰臀被站立后入顶弄至潮吹喷水',
    gate: {
      requiresWttJoined: true,
      wttStages: ['丰满'],
    },
  },

  // ===== 双人 · 吕青青 & 吴恬恬 正文亲密插图（4 组 · 11 图）=====
  {
    id: 'dual_half_lick_tailplay',
    title: '双猫趴伏舔胸与尾巴缠绕',
    heroine: '双人',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('OwXXj96.png'),
    variants: [
      meee('OwXXj96.png'),
      meee('r93fmA9.png'),
      meee('2VUmard.png'),
      meee('6qx37mw.png'),
      meee('f4c5rir.png'),
    ],
    isNsfw: true,
    condText: '吕青青与吴恬恬同场时，触发双人趴伏舔胸并尾巴缠绕肉棒解锁',
    sceneHint: '吕青青与吴恬恬双人趴伏一起舔吻胸口，并用蓬松猫尾缠绕摩擦肉棒（尾巴play）',
    gate: {
      requiresWttJoined: true,
    },
  },
  {
    id: 'dual_half_lick_service',
    title: '双猫趴伏舔胸侍奉',
    heroine: '双人',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('KDW8H1Z.png'),
    variants: [meee('KDW8H1Z.png')],
    isNsfw: true,
    condText: '吕青青与吴恬恬同场时，触发双人趴伏舔胸侍奉解锁',
    sceneHint: '吕青青与吴恬恬双人趴伏在身前一起舔胸侍奉',
    gate: {
      requiresWttJoined: true,
    },
  },
  {
    id: 'dual_slim_lick_tail',
    title: '双猫舔胸与尾巴侍奉（初始/纤细）',
    heroine: '双人',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('CR2MWtf.png'),
    variants: [meee('CR2MWtf.png'), meee('EH93OGc.png'), meee('wiWMiEb.png')],
    isNsfw: true,
    condText: '吴恬恬处于初始或纤细阶段且双女主同场时，触发双人舔胸与尾巴侍奉解锁',
    sceneHint: '吕青青与初始或纤细体态的吴恬恬双人贴身舔胸、并用猫尾缠绕夹磨肉棒侍奉',
    gate: {
      requiresWttJoined: true,
      wttStages: ['初始', '纤细'],
    },
  },
  {
    id: 'dual_balanced_lick_oral_tail',
    title: '青青舔胸·恬恬口交与尾巴侍奉（匀称）',
    heroine: '双人',
    category: '亲密互动',
    mode: 'prose_auto',
    url: meee('qEL3AU9.png'),
    variants: [meee('qEL3AU9.png'), meee('7X03Vx4.png')],
    isNsfw: true,
    condText: '吴恬恬处于匀称阶段且双女主同场时，触发青青舔胸+恬恬口交与尾巴侍奉解锁',
    sceneHint: '双人侍奉时吕青青舔吻胸口、匀称体态的吴恬恬口交舔舐肉棒并配合猫尾缠绕',
    gate: {
      requiresWttJoined: true,
      wttStages: ['匀称'],
    },
  },
];

export const CG_BY_ID: Record<string, CgCatalogEntry> = Object.fromEntries(
  CG_CATALOG.map(entry => [entry.id, entry]),
);

function buildUrlToIdMap(catalog: readonly CgCatalogEntry[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of catalog) {
    for (const url of getCgUrls(entry)) {
      const normalized = normalizeCgUrlForMatch(url);
      if (normalized && !map.has(normalized)) {
        map.set(normalized, entry.id);
      }
    }
  }
  return map;
}

const CG_ID_BY_NORMALIZED_URL = buildUrlToIdMap(CG_CATALOG);

export function sanitizeCgGallery(raw: unknown): CgGalleryMap {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!obj || typeof obj !== 'object') return {};
  const result: CgGalleryMap = {};
  for (const [id, entry] of Object.entries(obj as Record<string, unknown>)) {
    const key = id.trim();
    if (!key) continue;
    if (entry === true) {
      result[key] = { unlocked: true, messageId: 0, day: 1 };
      continue;
    }
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      if (rec.unlocked === false) continue;
      const msgId = Number(rec.messageId);
      const day = Number(rec.day);
      const source =
        rec.source === 'prose' || rec.source === 'milestone' || rec.source === 'stat' || rec.source === 'preset'
          ? rec.source
          : undefined;
      result[key] = {
        unlocked: true,
        messageId: Number.isFinite(msgId) && msgId >= 0 ? Math.floor(msgId) : 0,
        day: Number.isFinite(day) && day >= 1 ? Math.floor(day) : 1,
        ...(source ? { source } : {}),
      };
    }
  }
  return result;
}

export function pruneRewoundCgGallery(
  gallery: CgGalleryMap,
  latestFloorId?: number,
): { next: CgGalleryMap; changed: boolean } {
  if (latestFloorId === undefined || !Number.isFinite(latestFloorId) || latestFloorId < 0) {
    return { next: gallery, changed: false };
  }
  let changed = false;
  const next: CgGalleryMap = {};
  for (const [id, rec] of Object.entries(gallery)) {
    if (rec.messageId > latestFloorId) {
      changed = true;
      continue;
    }
    next[id] = rec;
  }
  return { next, changed };
}

/**
 * Extracts registered CG IDs embedded inside an assistant/greeting message.
 * Matches ANY variant URL belonging to a CG entry, across:
 * 1) `<StoryCg src="URL" alt="..."/>` (and attribute-reversed `<StoryCg alt="..." src="URL"/>`)
 * 2) Standard Markdown image `![alt](URL)`
 * 3) Optional short ID tag `<StoryCg id="cg_id"/>` or `<Cg id="cg_id"/>`
 */
export function extractCgIdsFromMessage(
  messageText: string,
  catalog: readonly CgCatalogEntry[] = CG_CATALOG,
): string[] {
  if (!messageText || typeof messageText !== 'string') return [];
  const urlMap = catalog === CG_CATALOG ? CG_ID_BY_NORMALIZED_URL : buildUrlToIdMap(catalog);
  const validIds = new Set(catalog.map(entry => entry.id));
  const found = new Set<string>();

  const tagPattern = /<(?:StoryCg|Cg)\b([^>]*)>/gi;
  for (const match of messageText.matchAll(tagPattern)) {
    const attrs = match[1] ?? '';
    const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
    if (idMatch && validIds.has(idMatch[1].trim())) {
      found.add(idMatch[1].trim());
    }
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (srcMatch) {
      const normalized = normalizeCgUrlForMatch(srcMatch[1]);
      const id = urlMap.get(normalized);
      if (id) found.add(id);
    }
  }

  const mdPattern = /!\[[^\]]*\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
  for (const match of messageText.matchAll(mdPattern)) {
    const rawUrl = (match[1] ?? '').replace(/^<|>$/g, '');
    const normalized = normalizeCgUrlForMatch(rawUrl);
    const id = urlMap.get(normalized);
    if (id) found.add(id);
  }

  return Array.from(found);
}

export interface SimpleChatFloor {
  message_id: number;
  role?: string;
  message?: string;
}

/**
 * Reconciles chat-level `banmian_cg_gallery` against actual chat floors (`0..latestFloorId`).
 * - Records first floor where each prose CG (any variant) appears.
 * - Automatically revokes records from deleted floors or swiped-away replies.
 * - Preserves non-prose records (`milestone` / `preset` / `stat`) within valid floor bounds.
 */
export function reconcileCgGalleryWithFloors(
  existing: CgGalleryMap,
  floors: readonly SimpleChatFloor[],
  currentDay: number,
  latestFloorId?: number,
  catalog: readonly CgCatalogEntry[] = CG_CATALOG,
): { next: CgGalleryMap; changed: boolean; newlyUnlocked: string[] } {
  const safeDay = Number.isFinite(currentDay) && currentDay >= 1 ? Math.floor(currentDay) : 1;
  const maxFloor =
    latestFloorId !== undefined && Number.isFinite(latestFloorId) && latestFloorId >= 0
      ? Math.floor(latestFloorId)
      : undefined;

  const floorHits = new Map<string, number>();
  for (const floor of floors) {
    if (!floor || typeof floor.message !== 'string') continue;
    if (floor.role && floor.role !== 'assistant') continue;
    const msgId = Number(floor.message_id);
    if (!Number.isFinite(msgId) || msgId < 0) continue;
    if (maxFloor !== undefined && msgId > maxFloor) continue;
    for (const cgId of extractCgIdsFromMessage(floor.message, catalog)) {
      const prev = floorHits.get(cgId);
      if (prev === undefined || msgId < prev) {
        floorHits.set(cgId, Math.floor(msgId));
      }
    }
  }

  const next: CgGalleryMap = {};
  const newlyUnlocked: string[] = [];

  for (const [id, rec] of Object.entries(existing)) {
    if (maxFloor !== undefined && rec.messageId > maxFloor) continue;
    if (rec.source === 'prose') {
      const liveFloor = floorHits.get(id);
      if (liveFloor === undefined) continue;
      next[id] = { ...rec, messageId: liveFloor };
    } else {
      next[id] = rec;
    }
  }

  for (const [cgId, floorNum] of floorHits.entries()) {
    if (!next[cgId]) {
      next[cgId] = {
        unlocked: true,
        messageId: floorNum,
        day: safeDay,
        source: 'prose',
      };
      newlyUnlocked.push(cgId);
    }
  }

  const changed = JSON.stringify(existing) !== JSON.stringify(next);
  return { next, changed, newlyUnlocked };
}

export function isCgGateSatisfied(
  entry: CgCatalogEntry,
  stat: Schema,
  effectiveLvqingqingStage: Schema['吕青青']['$阶段'],
  milestones: StoryMilestonesMap,
  ctx: MilestoneViewContext = {},
): boolean {
  const gate = entry.gate;
  if (!gate) return true;

  if (gate.milestoneId && !isMilestoneUnlocked(gate.milestoneId, milestones, ctx)) {
    const legacyShapingOk =
      gate.legacyMinLqqShaping !== undefined && stat.吕青青.塑形度 >= gate.legacyMinLqqShaping;
    const legacyWttJoinedOk =
      gate.requiresWttJoined === true && stat.吴恬恬.已入园 === true && gate.milestoneId === 'wtt_join_day7';
    if (!legacyShapingOk && !legacyWttJoinedOk) return false;
  }

  if (gate.minDay !== undefined && stat.系统.天数 < gate.minDay) return false;
  if (gate.minLqqShaping !== undefined && stat.吕青青.塑形度 < gate.minLqqShaping) return false;
  if (gate.maxLqqShaping !== undefined && stat.吕青青.塑形度 > gate.maxLqqShaping) return false;
  if (gate.lqqStages && !gate.lqqStages.includes(effectiveLvqingqingStage)) return false;
  if (gate.requiresLqqConfirmed && !stat.吕青青.爱恋确认) return false;

  if (
    (gate.requiresWttJoined || gate.wttStages || gate.minWttNutrition !== undefined) &&
    !stat.吴恬恬.已入园
  ) {
    return false;
  }
  if (gate.wttStages && !gate.wttStages.includes(stat.吴恬恬.已结算阶段)) return false;
  if (gate.minWttNutrition !== undefined && stat.吴恬恬.养分值 < gate.minWttNutrition) return false;

  if (gate.locations && !gate.locations.includes(stat.系统.玩家位置)) return false;
  if (gate.requiresBattle && !stat.系统.战斗中) return false;

  return true;
}

export interface ResolvedCgItem {
  entry: CgCatalogEntry;
  unlockedInChat: boolean;
  unlockedGlobally: boolean;
  unlockedDay?: number;
}

/**
 * Evaluates unlock status for every CG in the catalog for a given floor & view context.
 */
export function resolveCgGalleryItems(
  stat: Schema,
  effectiveLvqingqingStage: Schema['吕青青']['$阶段'],
  milestones: StoryMilestonesMap,
  chatGallery: CgGalleryMap,
  globalUnlockedIds: ReadonlySet<string> = new Set(),
  ctx: MilestoneViewContext = {},
  catalog: readonly CgCatalogEntry[] = CG_CATALOG,
): ResolvedCgItem[] {
  return catalog.map(entry => {
    const rec = chatGallery[entry.id];
    const unlockedByRecord =
      Boolean(rec?.unlocked) &&
      (ctx.latestFloorId === undefined || rec.messageId <= ctx.latestFloorId) &&
      (ctx.currentFloorId === undefined || rec.messageId <= ctx.currentFloorId);

    let unlockedByRule = false;
    let ruleDay: number | undefined;

    if (entry.mode === 'milestone' || entry.mode === 'stat_derived') {
      if (isCgGateSatisfied(entry, stat, effectiveLvqingqingStage, milestones, ctx)) {
        unlockedByRule = true;
        if (entry.gate?.milestoneId && milestones[entry.gate.milestoneId]) {
          ruleDay = milestones[entry.gate.milestoneId].day;
        }
      }
    }

    const unlockedInChat = unlockedByRecord || unlockedByRule;
    const unlockedGlobally = unlockedInChat || globalUnlockedIds.has(entry.id);
    const unlockedDay = rec?.day ?? ruleDay;

    return {
      entry,
      unlockedInChat,
      unlockedGlobally,
      unlockedDay,
    };
  });
}

/**
 * Compact descriptor serialized into `世界书/正文插图目录_EJS.txt` during assembly.
 * Only `mode === 'prose_auto'` entries are included; multi-variant scenes rotate 1 crisp URL per turn
 * inside EJS to keep token cost minimal while exposing all variants in the gallery lightbox.
 */
export interface ProseAutoCgDescriptor {
  id: string;
  title: string;
  heroine: CgHeroineGroup;
  urls: readonly string[];
  sceneHint: string;
  repeatable?: boolean;
  gate?: CgGateRule;
}

export function buildProseAutoCatalog(
  catalog: readonly CgCatalogEntry[] = CG_CATALOG,
): ProseAutoCgDescriptor[] {
  return catalog
    .filter(entry => entry.mode === 'prose_auto' && Boolean(entry.url) && Boolean(entry.sceneHint))
    .map(entry => ({
      id: entry.id,
      title: entry.title,
      heroine: entry.heroine,
      urls: getCgUrls(entry),
      sceneHint: entry.sceneHint!,
      ...(entry.repeatable ? { repeatable: true } : {}),
      ...(entry.gate ? { gate: entry.gate } : {}),
    }));
}

export function readGlobalUnlockedCgIds(): Set<string> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return new Set();
    const raw = window.localStorage.getItem(CG_GLOBAL_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0));
  } catch {
    return new Set();
  }
}

export function mergeGlobalUnlockedCgIds(newIds: readonly string[]): Set<string> {
  const current = readGlobalUnlockedCgIds();
  let changed = false;
  for (const id of newIds) {
    if (id && !current.has(id)) {
      current.add(id);
      changed = true;
    }
  }
  if (changed) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CG_GLOBAL_STORAGE_KEY, JSON.stringify(Array.from(current)));
      }
    } catch {
      // Ignore storage quota or sandbox restrictions silently.
    }
  }
  return current;
}
