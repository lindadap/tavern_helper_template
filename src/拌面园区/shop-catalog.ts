import type { DispatchFitTier } from './dispatch-jobs';
import type { NutritionStage } from './schema';

export const SHOP_STATE_KEY = 'banmian_shop_state';

/**
 * Credit economy anchored to dispatch earnings:
 * - A "如鱼得水" dispatched heteromorph earns 100 credits/day => 700 credits per week (1 standard item).
 * - Initial credits = 2,100 (enough to purchase 3 standard 700-credit items right away).
 */
export const INITIAL_CREDITS = 2100;
export const STANDARD_ITEM_PRICE = 700;
export const WEEKLY_LIMIT_DAYS = 7;

export const DAILY_INCOME_BY_FIT: Record<DispatchFitTier, number> = {
  如鱼得水: 100,
  充实工作: 70,
  摸鱼工作: 40,
};

export type ShopCategory = '专属换装' | '个人装备' | '斗兽场机关' | '专属防护' | '调教互动' | '美食照护';

export const SHOP_CATEGORIES: readonly ShopCategory[] = [
  '专属换装',
  '个人装备',
  '斗兽场机关',
  '专属防护',
  '调教互动',
  '美食照护',
] as const;

export type OutfitHeroineId = '吕青青' | '吴恬恬';

export interface OutfitSpec {
  heroine: OutfitHeroineId;
  /** Short label displayed inside the compact portrait outfit switcher pill. */
  shortLabel: string;
  /** When true, automatically equips visually during B1 arena battles (`系统.战斗中 === true`). */
  isBattleArmor?: boolean;
  /** Concise appearance note injected into 0-token EJS when this outfit is owned/worn. */
  aiAppearance: string;
  /** Stage-independent portrait images (used for Lvqingqing or stage-shared sets). */
  images?: readonly string[];
  /** Optional emotion-tagged images blended into Lvqingqing's normal emotion pool once purchased. */
  emotionImages?: Partial<Record<string, readonly string[]>>;
  /** Stage-adapted portrait pools for Wu Tiantian. */
  stageImages?: Partial<Record<NutritionStage, readonly string[]>>;
  /** Stage + emotion tagged images blended into Wu Tiantian's normal emotion pool once purchased. */
  stageEmotionImages?: Partial<Record<NutritionStage, Partial<Record<string, readonly string[]>>>>;
  /** Optional heavier-plump transition pool (preferred when 丰满 & nutrition >= 165). */
  plumpHeavyImages?: readonly string[];
}

export interface ShopItemSpec {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  /** True for consumable / giftable items (can be ordered repeatedly); false for permanent unlocks. */
  repeatable?: boolean;
  /** When true, enforces a 7-day cooldown between purchases (rewind-safe). */
  weeklyLimit?: boolean;
  /** When true, locked until Wu Tiantian has joined the park (`吴恬恬.已入园 === true`). */
  requiresWttJoined?: boolean;
  /** Immediate unconditional Wu Tiantian nutrition delta on purchase (settled stage still updates next day). */
  wttNutritionDelta?: number;
  /** Optional paired item ID (e.g. protective gear paired with an arena hazard). */
  pairsWithId?: string;
  /** Short badge hint shown on card (e.g. "适配：高压脉冲水枪模块" or "战斗自动换装"). */
  pairHint?: string;
  /** Concise effect description shown in shop & warehouse. */
  summary: string;
  /** Short AI-facing usage reminder injected when owned. */
  aiHint: string;
  /** Optional product illustration URL (renders crisp SVG icon placeholder when empty). */
  imageUrl?: string;
  /** Present for unlockable heroine outfits (`category === '专属换装'`). */
  outfit?: OutfitSpec;
}

function meee(file: string): string {
  return `https://i.meee.com.tw/${file}`;
}

/**
 * Full Banmian Park Utopia Shop Catalog (41 items total):
 * - 14 unlockable heroine outfits (67 verified HTTP 200 images: 1 Lvqingqing combat armor + 1 Wu Tiantian tactical armor + 12 Wu Tiantian outfits)
 * - 6 user personal high-tech gadgets (dimensional storage bracelet, translator earpiece, etc.)
 * - 6 arena tactical hazards
 * - 5 paired protective gears
 * - 5 training & intimate toys
 * - 5 utopia food & care items (including weekly-limited -50 diet capsule & +50 high-calorie dessert)
 */
export const SHOP_CATALOG: readonly ShopItemSpec[] = [
  // ===== 1. 专属换装（14 套 · 67 张实测 HTTP 200 立绘，不买不解锁）=====
  {
    id: 'outfit_lqq_mecha',
    name: '吕青青 · 科幻红黑机甲战斗服',
    category: '专属换装',
    price: 700,
    pairHint: '开战自动换装 · 2P',
    imageUrl: meee('SNaoHhR.png'),
    summary: '红黑机甲护肩与臂铠配高叉紧身战术连体衣（含紧身/高开叉双差分）；购入即解锁状态栏换装，斗兽场开战自动变身！',
    aiHint: '已购吕青青专属「科幻红黑机甲战斗服」，开战或换装时可穿戴上阵',
    outfit: {
      heroine: '吕青青',
      shortLabel: '机甲战斗服',
      isBattleArmor: true,
      aiAppearance: '科幻红黑机甲护肩与臂铠、暗灰高叉紧身战术连体衣配大腿绑带过膝黑丝，英气飒爽又极富冲击力',
      images: [meee('32RZoMn.png'), meee('SNaoHhR.png')],
      emotionImages: {
        平静: [meee('32RZoMn.png'), meee('SNaoHhR.png')],
      },
    },
  },
  {
    id: 'outfit_wtt_tactical_armor',
    name: '吴恬恬 · 白红轻机甲战术护甲装',
    category: '专属换装',
    price: 700,
    requiresWttJoined: true,
    pairHint: '开战自动换装 · 体态适配 · 8P',
    imageUrl: meee('7djW5O0.png'),
    summary: '白红轻机甲短款卫衣配黑紧身衣战术护甲，自动随吴恬恬纤细/丰满体态切换立绘；斗兽场开战自动换装！',
    aiHint: '已购吴恬恬专属「白红轻机甲战术护甲装」，开战时随当前体态自动换装上阵',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '战术护甲装',
      isBattleArmor: true,
      aiAppearance: '白红配色轻机甲战术短款卫衣、贴身黑色战术紧身内衬与轻巧臂甲护具，兼顾可爱与飒爽',
      stageImages: {
        初始: [meee('7djW5O0.png'), meee('l9ipNlW.png'), meee('Cc4OUW0.png'), meee('xXV1Ncv.png'), meee('o4PxcPu.png')],
        纤细: [meee('7djW5O0.png'), meee('l9ipNlW.png'), meee('Cc4OUW0.png'), meee('xXV1Ncv.png'), meee('o4PxcPu.png')],
        匀称: [meee('7djW5O0.png'), meee('l9ipNlW.png'), meee('Cc4OUW0.png'), meee('xXV1Ncv.png'), meee('o4PxcPu.png')],
        丰满: [meee('8BGbc3B.png'), meee('XQOhVCC.png'), meee('G0Zmh5B.png')],
        超重: [meee('8BGbc3B.png'), meee('XQOhVCC.png'), meee('G0Zmh5B.png')],
      },
      stageEmotionImages: {
        纤细: { 开心: [meee('7djW5O0.png'), meee('l9ipNlW.png'), meee('Cc4OUW0.png'), meee('xXV1Ncv.png'), meee('o4PxcPu.png')] },
        匀称: { 开心: [meee('7djW5O0.png'), meee('l9ipNlW.png'), meee('Cc4OUW0.png'), meee('xXV1Ncv.png'), meee('o4PxcPu.png')] },
        丰满: {
          平静: [meee('8BGbc3B.png'), meee('XQOhVCC.png')],
          开心: [meee('G0Zmh5B.png')],
        },
      },
    },
  },
  {
    id: 'outfit_wtt_gym_suit',
    name: '吴恬恬 · 红白竞技体操服套装',
    category: '专属换装',
    price: 600,
    requiresWttJoined: true,
    pairHint: '含战损差分 · 纤细/匀称 · 4P',
    imageUrl: meee('dvivzk8.png'),
    summary: '贴身红白竞技体操服（含常态与战损跪地版共 4 张差分），购入后自动融入纤细/匀称平静立绘池随机展示。',
    aiHint: '已购吴恬恬「红白竞技体操服套装」（含常态与战损版）',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '竞技体操服',
      aiAppearance: '高弹贴身红白竞技体操服，勾勒出纤细匀称的腰臀线条与白皙修长双腿',
      stageImages: {
        纤细: [meee('dvivzk8.png'), meee('L2uPGN5.png'), meee('vRvB0fK.png'), meee('PcMckzh.png')],
        匀称: [meee('dvivzk8.png'), meee('L2uPGN5.png'), meee('vRvB0fK.png'), meee('PcMckzh.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('dvivzk8.png'), meee('L2uPGN5.png'), meee('vRvB0fK.png'), meee('PcMckzh.png')] },
        匀称: { 平静: [meee('dvivzk8.png'), meee('L2uPGN5.png'), meee('vRvB0fK.png'), meee('PcMckzh.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_blackred_suit',
    name: '吴恬恬 · 黑红长袖紧身战斗服',
    category: '专属换装',
    price: 600,
    requiresWttJoined: true,
    pairHint: '纤细/匀称 · 2P',
    imageUrl: meee('6biFbLO.png'),
    summary: '冷艳干练的黑红长袖紧身战术服，衬得银白长发与浅蓝圆眼格外惊艳（购入后自动融入平静立绘池）。',
    aiHint: '已购吴恬恬「黑红长袖紧身战斗服」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '黑红紧身服',
      aiAppearance: '黑红拼色长袖紧身战斗服，利落贴合身形，与柔顺银白长发形成冷艳反差',
      stageImages: {
        纤细: [meee('6biFbLO.png'), meee('3vSredj.png')],
        匀称: [meee('6biFbLO.png'), meee('3vSredj.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('6biFbLO.png'), meee('3vSredj.png')] },
        匀称: { 平静: [meee('6biFbLO.png'), meee('3vSredj.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_lace_princess',
    name: '吴恬恬 · 红缎蕾丝公主体操服',
    category: '专属换装',
    price: 600,
    requiresWttJoined: true,
    pairHint: '纤细/匀称 · 4P',
    imageUrl: meee('rAkRAIh.png'),
    summary: '华丽红缎与精致白蕾丝拼接的公主风体操服，甜美优雅又不失贴身质感（购入后融入平静立绘池）。',
    aiHint: '已购吴恬恬「红缎蕾丝公主体操服」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '蕾丝公主服',
      aiAppearance: '红缎蕾丝公主风贴身体操服，层叠精致蕾丝花边衬托出瓷白肌肤与小公主气质',
      stageImages: {
        纤细: [meee('rAkRAIh.png'), meee('0J1EWAM.png'), meee('36lr71q.png'), meee('sSOueXx.png')],
        匀称: [meee('rAkRAIh.png'), meee('0J1EWAM.png'), meee('36lr71q.png'), meee('sSOueXx.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('rAkRAIh.png'), meee('0J1EWAM.png'), meee('36lr71q.png'), meee('sSOueXx.png')] },
        匀称: { 平静: [meee('rAkRAIh.png'), meee('0J1EWAM.png'), meee('36lr71q.png'), meee('sSOueXx.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_puff_princess',
    name: '吴恬恬 · 红白露肩泡泡袖公主装',
    category: '专属换装',
    price: 600,
    requiresWttJoined: true,
    pairHint: '纤细/匀称 · 3P',
    imageUrl: meee('IF3PrpK.png'),
    summary: '露出纤细锁骨与香肩的红白泡泡袖短裤公主装，俏丽娇软如童话洋娃娃（购入后融入平静立绘池）。',
    aiHint: '已购吴恬恬「红白露肩泡泡袖公主装」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '泡泡袖公主',
      aiAppearance: '红白露肩泡泡袖公主短裤装，精致锁骨微露，娇俏灵动如宫廷小公主',
      stageImages: {
        纤细: [meee('IF3PrpK.png'), meee('RAgV7u8.png'), meee('AxYXNYg.png')],
        匀称: [meee('IF3PrpK.png'), meee('RAgV7u8.png'), meee('AxYXNYg.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('IF3PrpK.png'), meee('RAgV7u8.png'), meee('AxYXNYg.png')] },
        匀称: { 平静: [meee('IF3PrpK.png'), meee('RAgV7u8.png'), meee('AxYXNYg.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_satin_gown',
    name: '吴恬恬 · 白红缎面礼服紧身衣',
    category: '专属换装',
    price: 600,
    requiresWttJoined: true,
    pairHint: '纤细/匀称 · 4P',
    imageUrl: meee('VhnPV7e.png'),
    summary: '光润丝滑的白红缎面长袖礼服紧身衣，圣洁清冷与贴身曲线兼具（购入后融入平静立绘池）。',
    aiHint: '已购吴恬恬「白红缎面礼服紧身衣」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '缎面礼服衣',
      aiAppearance: '泛着柔光的白红缎面长袖礼服紧身衣，清冷圣洁又完美勾勒曲线',
      stageImages: {
        纤细: [meee('VhnPV7e.png'), meee('l0UxH7t.png'), meee('b53WkcV.png'), meee('4JMBY9i.png')],
        匀称: [meee('VhnPV7e.png'), meee('l0UxH7t.png'), meee('b53WkcV.png'), meee('4JMBY9i.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('VhnPV7e.png'), meee('l0UxH7t.png'), meee('b53WkcV.png'), meee('4JMBY9i.png')] },
        匀称: { 平静: [meee('VhnPV7e.png'), meee('l0UxH7t.png'), meee('b53WkcV.png'), meee('4JMBY9i.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_knight_armor',
    name: '吴恬恬 · 白金红公主骑士轻甲',
    category: '专属换装',
    price: 700,
    requiresWttJoined: true,
    pairHint: '纤细/匀称 · 3P',
    imageUrl: meee('TeGbXfN.png'),
    summary: '白金镶边配绯红披风与精致轻甲的宫廷公主骑士装，威风凛凛又不失华贵仙气（购入后融入平静立绘池）。',
    aiHint: '已购吴恬恬「白金红公主骑士轻甲」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '公主骑士甲',
      aiAppearance: '白金红三色宫廷公主骑士轻甲装，肩饰精巧华贵，既有仪仗威仪又不失柔美',
      stageImages: {
        纤细: [meee('TeGbXfN.png'), meee('CIyzyMQ.png'), meee('Wtfg6Lw.png')],
        匀称: [meee('TeGbXfN.png'), meee('CIyzyMQ.png'), meee('Wtfg6Lw.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('TeGbXfN.png'), meee('CIyzyMQ.png'), meee('Wtfg6Lw.png')] },
        匀称: { 平静: [meee('TeGbXfN.png'), meee('CIyzyMQ.png'), meee('Wtfg6Lw.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_red_dress',
    name: '吴恬恬 · 红缎礼服与束缚露腰装',
    category: '专属换装',
    price: 600,
    requiresWttJoined: true,
    pairHint: '含露腰束缚差分 · 纤细/匀称 · 5P',
    imageUrl: meee('MCcwAGK.png'),
    summary: '改短宽袖红缎礼服裙搭配红缎绑带束缚露腰装，热烈华美中藏着致命娇媚（购入后融入平静立绘池）。',
    aiHint: '已购吴恬恬「宽袖红缎礼服与红缎绑带束缚露腰装」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '红缎礼服裙',
      aiAppearance: '改短宽袖红缎礼服裙与红缎绑带露腰设计，绯红绸缎衬得肌肤雪白剔透',
      stageImages: {
        纤细: [meee('MCcwAGK.png'), meee('CgRy1Io.png'), meee('sNGCfdF.png'), meee('9sHM6lD.png'), meee('OIGjfGd.png')],
        匀称: [meee('MCcwAGK.png'), meee('CgRy1Io.png'), meee('sNGCfdF.png'), meee('9sHM6lD.png'), meee('OIGjfGd.png')],
      },
      stageEmotionImages: {
        纤细: { 平静: [meee('MCcwAGK.png'), meee('CgRy1Io.png'), meee('sNGCfdF.png'), meee('9sHM6lD.png'), meee('OIGjfGd.png')] },
        匀称: { 平静: [meee('MCcwAGK.png'), meee('CgRy1Io.png'), meee('sNGCfdF.png'), meee('9sHM6lD.png'), meee('OIGjfGd.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_hoodie_redwhite',
    name: '吴恬恬 · 白红露脐卫衣黑丝私服',
    category: '专属换装',
    price: 500,
    requiresWttJoined: true,
    pairHint: '纤细/丰满自动适配 · 9P',
    imageUrl: meee('2EA2dqa.png'),
    summary: '潮流白红短款露脐卫衣搭贴身内衣与黑丝，购入后自动按当前体态融入开心立绘池随机展示（9 张差分）。',
    aiHint: '已购吴恬恬「白红露脐卫衣黑丝私服」（随体态自动贴合身形）',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '白红露脐卫衣',
      aiAppearance: '潮酷白红短款露脐卫衣配黑色贴身内衬与黑丝，活力满满又微露柔软腰线',
      stageImages: {
        纤细: [meee('2EA2dqa.png'), meee('Nerbhb7.png'), meee('mXZD98F.png')],
        匀称: [meee('2EA2dqa.png'), meee('Nerbhb7.png'), meee('mXZD98F.png')],
        丰满: [
          meee('bGDhArf.png'),
          meee('Tndggmy.png'),
          meee('VHD0HL3.png'),
          meee('FXraORY.png'),
          meee('TThJhAu.png'),
          meee('EGhVeoH.png'),
        ],
        超重: [
          meee('bGDhArf.png'),
          meee('Tndggmy.png'),
          meee('VHD0HL3.png'),
          meee('FXraORY.png'),
          meee('TThJhAu.png'),
          meee('EGhVeoH.png'),
        ],
      },
      stageEmotionImages: {
        纤细: { 开心: [meee('2EA2dqa.png'), meee('Nerbhb7.png'), meee('mXZD98F.png')] },
        丰满: {
          开心: [
            meee('bGDhArf.png'),
            meee('Tndggmy.png'),
            meee('VHD0HL3.png'),
            meee('FXraORY.png'),
            meee('TThJhAu.png'),
            meee('EGhVeoH.png'),
          ],
        },
      },
    },
  },
  {
    id: 'outfit_wtt_hoodie_cargo',
    name: '吴恬恬 · 白红半拉链工装私服',
    category: '专属换装',
    price: 500,
    requiresWttJoined: true,
    pairHint: '纤细/丰满自动适配 · 10P',
    imageUrl: meee('w1AEemY.png'),
    summary: '白红半拉链短卫衣配红运动内衣与黑工装短裤，购入后自动按当前体态融入开心立绘池随机展示（10 张差分）。',
    aiHint: '已购吴恬恬「白红半拉链运动工装私服」（随体态自动适配）',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '运动工装私服',
      aiAppearance: '白红半拉链短款卫衣配红色运动内衣与黑色工装绑带短裤，元气十足又贴身诱人',
      stageImages: {
        纤细: [meee('w1AEemY.png'), meee('9u6wDNE.png'), meee('vH06XYx.png'), meee('QQGIeDX.png')],
        匀称: [meee('w1AEemY.png'), meee('9u6wDNE.png'), meee('vH06XYx.png'), meee('QQGIeDX.png')],
        丰满: [
          meee('K2tHQ8N.png'),
          meee('sW6cW6a.png'),
          meee('rcuMfyX.png'),
          meee('8fb43Sf.png'),
          meee('YpiGWPA.png'),
          meee('3SLcgM0.png'),
        ],
        超重: [
          meee('K2tHQ8N.png'),
          meee('sW6cW6a.png'),
          meee('rcuMfyX.png'),
          meee('8fb43Sf.png'),
          meee('YpiGWPA.png'),
          meee('3SLcgM0.png'),
        ],
      },
      stageEmotionImages: {
        纤细: { 开心: [meee('w1AEemY.png'), meee('9u6wDNE.png'), meee('vH06XYx.png'), meee('QQGIeDX.png')] },
        丰满: {
          开心: [
            meee('K2tHQ8N.png'),
            meee('sW6cW6a.png'),
            meee('rcuMfyX.png'),
            meee('8fb43Sf.png'),
            meee('YpiGWPA.png'),
            meee('3SLcgM0.png'),
          ],
        },
      },
    },
  },
  {
    id: 'outfit_wtt_hoodie_pink',
    name: '吴恬恬 · 樱粉甜酷短款卫衣私服',
    category: '专属换装',
    price: 500,
    requiresWttJoined: true,
    pairHint: '纤细/匀称 · 4P',
    imageUrl: meee('2pezZWE.png'),
    summary: '集齐樱花粉、米白粉边、渐变护目镜与粉白拼色 4 套甜酷短卫衣，购入后融入纤细开心立绘池（4 张差分）。',
    aiHint: '已购吴恬恬「樱粉甜酷短款卫衣私服」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '樱粉甜酷卫衣',
      aiAppearance: '樱花粉拼米白甜酷短款卫衣配绑带短裤与护目镜饰品，软萌甜美得像颗蜜桃糖',
      stageImages: {
        纤细: [meee('2pezZWE.png'), meee('W0Sac4g.png'), meee('lscXluK.png'), meee('I6AJl0j.png')],
        匀称: [meee('2pezZWE.png'), meee('W0Sac4g.png'), meee('lscXluK.png'), meee('I6AJl0j.png')],
      },
      stageEmotionImages: {
        纤细: { 开心: [meee('2pezZWE.png'), meee('W0Sac4g.png'), meee('lscXluK.png'), meee('I6AJl0j.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_hoodie_frayed',
    name: '吴恬恬 · 手改毛边俏皮卫衣私服',
    category: '专属换装',
    price: 500,
    requiresWttJoined: true,
    pairHint: '纤细/丰满自动适配 · 3P',
    imageUrl: meee('Pu3hhob.png'),
    summary: '手工剪裁毛边白无袖卫衣配黑袖套与短裤，眨眼俏皮（购入后按体态融入开心立绘池，3 张差分）。',
    aiHint: '已购吴恬恬「手改毛边俏皮卫衣私服」',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '毛边俏皮卫衣',
      aiAppearance: '手改毛边白色短款无袖卫衣配黑色袖套与热裤，随性俏皮又透着几分小恶魔气息',
      stageImages: {
        纤细: [meee('Pu3hhob.png'), meee('G71tPJk.png')],
        匀称: [meee('Pu3hhob.png'), meee('G71tPJk.png')],
        丰满: [meee('Wla8B91.png')],
        超重: [meee('Wla8B91.png')],
      },
      stageEmotionImages: {
        纤细: { 开心: [meee('Pu3hhob.png'), meee('G71tPJk.png')] },
        丰满: { 开心: [meee('Wla8B91.png')] },
      },
    },
  },
  {
    id: 'outfit_wtt_hoodie_burgundy',
    name: '吴恬恬 · 酒红束腰紧绷微胖私服',
    category: '专属换装',
    price: 500,
    requiresWttJoined: true,
    pairHint: '丰满偏重/超重专属 · 6P',
    imageUrl: meee('SPDcCsE.png'),
    summary: '酒红紧身拼接卫衣配红束腰绑带与黑短裤，购入后自动融入丰满/超重害羞立绘池随机展示（6 张差分）。',
    aiHint: '已购吴恬恬「酒红束腰紧绷微胖私服」（专为丰满偏重与超重体态定制）',
    outfit: {
      heroine: '吴恬恬',
      shortLabel: '酒红微胖私服',
      aiAppearance: '略显紧绷的酒红拼接短款卫衣配红色束腰绑带与黑短裤，把圆润软肉与羞赧小表情衬得格外诱人',
      stageImages: {
        丰满: [meee('SPDcCsE.png'), meee('a0Ssv7d.png'), meee('Yu5xlAL.png')],
        超重: [meee('rM3hD8K.png'), meee('0q3R9Q8.png'), meee('K7jBNtg.png')],
      },
      stageEmotionImages: {
        丰满: { 害羞: [meee('SPDcCsE.png'), meee('a0Ssv7d.png'), meee('Yu5xlAL.png')] },
        超重: { 害羞: [meee('rM3hD8K.png'), meee('0q3R9Q8.png'), meee('K7jBNtg.png')] },
      },
      plumpHeavyImages: [meee('SPDcCsE.png'), meee('a0Ssv7d.png'), meee('Yu5xlAL.png')],
    },
  },

  // ===== 2. 个人装备（6 件，给 {{user}} 随身佩戴的 2099 乌托邦黑科技，去喵星探险极佳）=====
  {
    id: 'user_storage_bracelet',
    name: '次元储物手环',
    category: '个人装备',
    price: 700,
    pairHint: '随身保鲜空间 · 喵星神装',
    summary: '2099 折叠空间腕带，内置超大恒温保鲜仓；外出逛街或去喵星打猎时可随时凭空掏出热乎罐头、小鱼干、烤肉、替洗衣裙与各类道具。',
    aiHint: '{{user}}佩戴次元储物手环，可随时凭空取出海量恒温保鲜零食、热饭、替洗衣物与随身道具（去喵星收买野生异种娘极佳）',
  },
  {
    id: 'user_translator_earpiece',
    name: '星际同声翻译耳钉',
    category: '个人装备',
    price: 500,
    pairHint: '听懂异星语与炸毛低语',
    summary: '轻巧隐形微晶耳钉，实时互译地球语与异种星球中世纪方言及兽族呜咽语调；听懂废墟小猫娘炸毛骂街的每句小声嘟囔。',
    aiHint: '{{user}}佩戴星际同声翻译耳钉，能无障碍听懂异星方言与野生异种娘的炸毛嘟囔并顺畅安抚交流',
  },
  {
    id: 'user_nano_cleaner',
    name: '便携纳米香氛净身雾化器',
    category: '个人装备',
    price: 500,
    pairHint: '野外无水洗猫 · 秒变蓬松',
    summary: '掌心大小的无水纳米清洁仪，轻喷暖雾数秒去污除尘并留淡雅奶香；在喵星废墟当场把灰扑扑的小病猫洗得香喷喷、毛发蓬松。',
    aiHint: '{{user}}随身备有便携纳米香氛净身雾化器，可在废墟或野外无水瞬间将脏兮兮的异种娘洗净留香、吹松毛发',
  },
  {
    id: 'user_bio_visor',
    name: '全息生命扫描单片镜',
    category: '个人装备',
    price: 600,
    pairHint: '废墟寻猫 · 潜质体检',
    summary: '轻若无物的战术光学镜片，一键透视断壁热源锁定藏匿的野生异种娘，并评估其营养缺口、健康状况与隐藏体能潜质。',
    aiHint: '{{user}}佩戴全息生命扫描单片镜，可在废墟迅速锁定藏匿的野生异种娘并查看健康与潜质',
  },
  {
    id: 'user_warm_cloak',
    name: '恒温隐匿力场披风',
    category: '个人装备',
    price: 600,
    pairHint: '收敛气息 · 暖怀抱猫',
    summary: '防风防尘的乌托邦轻质智能斗篷，可收敛陌生气息悄然接近胆小猎物，也能一键升温把冻得发抖的小猫娘整只裹进暖烘烘的怀里。',
    aiHint: '{{user}}身穿恒温隐匿力场披风，可收敛气息接近胆小野生异种娘，也能将怕冷的小姑娘裹进温暖斗篷里抱回',
  },
  {
    id: 'user_portal_beacon',
    name: '双频折叠传送门锚点仪',
    category: '个人装备',
    price: 800,
    pairHint: '宽幅稳态传送 · 零眩晕',
    summary: '高功率便携空间信标，可将跨星传送门展开得宽阔平稳、消除空间跃迁晕眩；无论怀里抱着新拐来的小猫娘还是带全员远征都能从容往返。',
    aiHint: '{{user}}装备高功率双频折叠传送门锚点仪，可在喵星任意地点瞬开平稳零眩晕的高科技传送门从容带人往返',
  },

  // ===== 3. 斗兽场机关（6 件）=====
  {
    id: 'arena_water_cannon',
    name: '高压脉冲水枪模块',
    category: '斗兽场机关',
    price: 700,
    summary: '安装于斗兽场观战台，一键喷射定向高压水柱；专克怕水猫娘与长毛种，瞬间淋透炸毛失衡。',
    aiHint: '观战台已加装高压脉冲水枪模块，可暗中喷水克制怕水/长毛异种娘',
  },
  {
    id: 'arena_heat_field',
    name: '场地极速升温系统',
    category: '斗兽场机关',
    price: 700,
    summary: '数秒内将斗兽场烘至桑拿级酷热；专克雪狐、白熊、北极狼与厚毛种，迅速榨干对手体力。',
    aiHint: '观战台已加装场地极速升温系统，可迅速升温克制厚毛/耐寒异种娘',
  },
  {
    id: 'arena_sonic_emitter',
    name: '高频定向声波发生器',
    category: '斗兽场机关',
    price: 700,
    summary: '释放人类无感却直击敏感兽耳的高频嗡鸣；令猫、狼、狐、兔等听觉敏锐种族瞬间捂耳破防。',
    aiHint: '观战台已加装高频定向声波发生器，可震慑听觉敏锐的兽耳种族',
  },
  {
    id: 'arena_catnip_mist',
    name: '浓缩猫薄荷雾化炮',
    category: '斗兽场机关',
    price: 700,
    summary: '向场内弥漫高纯度猫薄荷微雾；猫娘与虎/豹等猫科吸入后眼神迷离、双腿发软翻肚皮。',
    aiHint: '观战台已加装浓缩猫薄荷雾化炮，可令猫科异种娘迷离腿软瓦解战意',
  },
  {
    id: 'arena_flash_array',
    name: '爆闪致盲灯阵',
    category: '斗兽场机关',
    price: 600,
    summary: '暗场瞬间触发定向高频强光；专克瞳孔敏感的夜行异种娘，令其短暂失明晕眩露出破绽。',
    aiHint: '观战台已加装爆闪致盲灯阵，可强光致盲夜行性异种娘',
  },
  {
    id: 'arena_tactical_mist',
    name: '特调缓释喷雾（致倦/催情）',
    category: '斗兽场机关',
    price: 600,
    repeatable: true,
    summary: '2099 无害双档喷雾，可提前渗入待战室——致倦档令猛兽浑身发软，催情档令其燥热求饶。',
    aiHint: '仓库备有致倦/催情双档缓释喷雾，可用于赛前削弱对手或调教助兴',
  },

  // ===== 3. 己方专属防护（5 件，精准配对上述机关）=====
  {
    id: 'gear_waterproof_shield',
    name: '贴身防水微膜护罩',
    category: '专属防护',
    price: 500,
    pairsWithId: 'arena_water_cannon',
    pairHint: '适配：高压脉冲水枪模块',
    summary: '纳米疏水隐形护膜，水流落地滑落不沾半滴湿气；水枪全开时保住自家猫娘干爽毛发并博得满眼崇拜。',
    aiHint: '拥有贴身防水微膜护罩，赛前佩戴可完全免疫高压水枪波及',
  },
  {
    id: 'gear_cooling_insoles',
    name: '隔热冰感鞋垫与凉感项圈',
    category: '专属防护',
    price: 500,
    pairsWithId: 'arena_heat_field',
    pairHint: '适配：场地极速升温系统',
    summary: '内置相变制冷循环，脚踩滚烫地板依然冰凉舒爽；在高温斗兽场里越打越稳、反衬对手热到瘫软。',
    aiHint: '拥有隔热冰感鞋垫与凉感项圈，赛前佩戴可完全免疫场地升温波及',
  },
  {
    id: 'gear_nano_earplugs',
    name: '纳米降噪兽耳塞',
    category: '专属防护',
    price: 500,
    pairsWithId: 'arena_sonic_emitter',
    pairHint: '适配：高频定向声波发生器',
    summary: '贴合兽耳耳道定制的隐形软塞，精准过滤高频警报却保留主人说话声；声波一开己方纹丝不动。',
    aiHint: '拥有纳米降噪兽耳塞，赛前佩戴可免疫高频声波且仍能听清主人指挥',
  },
  {
    id: 'gear_filter_mask',
    name: '纳米防雾呼吸滤膜',
    category: '专属防护',
    price: 500,
    pairsWithId: 'arena_catnip_mist',
    pairHint: '适配：猫薄荷雾化炮 / 缓释喷雾',
    summary: '轻薄贴合鼻尖的隐形微孔滤膜，彻底阻隔猫薄荷与催情/致倦雾气，雾中保持清醒轻松收割。',
    aiHint: '拥有纳米防雾呼吸滤膜，赛前佩戴可免疫猫薄荷雾与催情/致倦喷雾',
  },
  {
    id: 'gear_glare_visor',
    name: '自适应偏光护目镜',
    category: '专属防护',
    price: 500,
    pairsWithId: 'arena_flash_array',
    pairHint: '适配：爆闪致盲灯阵',
    summary: '毫秒级变暗防爆闪护目镜，线条飒爽帅气；强光一闪视野清晰如常，戴在猫娘脸上更添威风。',
    aiHint: '拥有自适应偏光护目镜，赛前佩戴可完全免疫爆闪致盲灯阵',
  },

  // ===== 4. 调教与亲密互动（5 件）=====
  {
    id: 'toy_yoga_ball',
    name: '高弹防爆瑜伽球',
    category: '调教互动',
    price: 600,
    summary: '宽大柔弹的健身与调教专用球，既可日常拉伸，也能让猫娘伏趴球面维持羞耻平衡乖乖侍奉。',
    aiHint: '拥有高弹防爆瑜伽球，可用于拉伸或调教互动',
  },
  {
    id: 'toy_silent_wand',
    name: '多频静音微震按摩棒',
    category: '调教互动',
    price: 600,
    summary: '十档变频超静音亲肤硅胶材质，轻轻抵住敏感点即可令嘴硬的刺头瞬间弓腰缴械。',
    aiHint: '拥有多频静音微震按摩棒，可用于调教室或亲密互动',
  },
  {
    id: 'toy_silk_collar',
    name: '感应丝绒项圈与牵引绳',
    category: '调教互动',
    price: 500,
    summary: '内衬真丝的定制归属项圈，佩戴柔软舒适却自带强烈宣示主权意味，轻拽即可将小兽牵进怀里。',
    aiHint: '拥有感应丝绒项圈与牵引绳，适合强化归属感与亲密互动',
  },
  {
    id: 'toy_plush_restraints',
    name: '毛绒快拆束缚带套装',
    category: '调教互动',
    price: 500,
    summary: '亲肤绒面高承重腕踝束带，绝不磨伤娇嫩肌肤却牢固可靠，专为 B1 调教室立规矩定制。',
    aiHint: '拥有毛绒快拆束缚带套装，可用于 B1 调教室约束调教',
  },
  {
    id: 'toy_laser_feather',
    name: '智能全息逗猫棒',
    category: '调教互动',
    price: 400,
    summary: '全息光点与仿真羽毛双模式切换，专治一切猫科异种娘的高冷架子，视线和爪子根本挪不开。',
    aiHint: '拥有智能全息逗猫棒，日常逗弄猫娘极易卸下防备',
  },

  // ===== 5. 乌托邦美食与照护（5 件，含每周限购 ±50 养分药与增肥甜点）=====
  {
    id: 'food_diet_capsule',
    name: '极速燃脂纤体胶囊（减肥药）',
    category: '美食照护',
    price: 500,
    repeatable: true,
    weeklyLimit: true,
    requiresWttJoined: true,
    wttNutritionDelta: -50,
    pairHint: '吴恬恬养分 -50 · 每周限购 1 次',
    summary: '2099 乌托邦温和燃脂黑科技，服下后无条件令吴恬恬养分值立刻暴减 50 点，次日跨天结算生效体型变化。',
    aiHint: '备有温和燃脂纤体胶囊，可快速帮助吴恬恬减重塑形',
  },
  {
    id: 'food_cream_puffs',
    name: '高热量爆浆奶油泡芙塔（增肥甜点）',
    category: '美食照护',
    price: 500,
    repeatable: true,
    weeklyLimit: true,
    requiresWttJoined: true,
    wttNutritionDelta: 50,
    pairHint: '吴恬恬养分 +50 · 每周限购 1 次',
    summary: '特浓牧场鲜奶油与焦糖脆皮堆叠的豪华甜点塔，吃下后无条件令吴恬恬养分值立刻暴增 50 点，次日跨天结算生效体型变化。',
    aiHint: '备有高热量爆浆奶油泡芙塔，是让吴恬恬快速养出软肉的头号甜点',
  },
  {
    id: 'food_wagyu_stew',
    name: '鲜鱼鸡茸养胃御膳盒',
    category: '美食照护',
    price: 400,
    repeatable: true,
    summary: '乌托邦低温慢炖鲜鱼鸡茸粥与温胃甜汤，热气腾腾秒送达；日常暖胃投喂吴恬恬与全园异种娘。',
    aiHint: '可随时拿出热气腾腾的鲜鱼鸡茸养胃御膳投喂异种娘（尤其适合吴恬恬）',
  },
  {
    id: 'care_pet_dryer',
    name: '超静音恒温柔风吹毛仪',
    category: '美食照护',
    price: 500,
    summary: '模拟午后阳光暖风、近乎零噪音的尖端黑科技，彻底消除吹风轰鸣应激，洗完澡舒服得直打呼噜。',
    aiHint: '拥有超静音恒温柔风吹毛仪，洗护吹毛不再触发猫耳应激',
  },
  {
    id: 'care_plush_nest',
    name: '云朵恒温懒人毛绒大窝',
    category: '美食照护',
    price: 600,
    summary: '随体温微调暖度的超大云朵软垫，铺在办公区或卧室角落，瞬间长出一排打呼噜露肚皮的毛绒团子。',
    aiHint: '办公区与卧室铺有云朵恒温懒人毛绒大窝，异种娘极爱窝在里面撒娇',
  },
];

export const SHOP_ITEM_BY_ID: Record<string, ShopItemSpec> = Object.fromEntries(
  SHOP_CATALOG.map(item => [item.id, item]),
);

export const OUTFIT_ITEMS: readonly ShopItemSpec[] = SHOP_CATALOG.filter(it => Boolean(it.outfit));

const STAGE_FALLBACK_ORDER: Record<NutritionStage, readonly NutritionStage[]> = {
  初始: ['初始', '纤细', '匀称', '丰满', '超重'],
  纤细: ['纤细', '匀称', '初始', '丰满', '超重'],
  匀称: ['匀称', '纤细', '丰满', '初始', '超重'],
  丰满: ['丰满', '超重', '匀称', '纤细', '初始'],
  超重: ['超重', '丰满', '匀称', '纤细', '初始'],
};

/**
 * Resolves the exact portrait image pool for an unlocked outfit, automatically adapting
 * to Wu Tiantian's current settled body stage (with graceful nearest-stage fallback).
 */
export function resolveOutfitImages(
  item: ShopItemSpec | undefined,
  wttStage: NutritionStage = '纤细',
  wttNutrition = 65,
): readonly string[] {
  const outfit = item?.outfit;
  if (!outfit) return [];
  if (outfit.images && outfit.images.length > 0) return outfit.images;
  if (wttStage === '丰满' && wttNutrition >= 165 && outfit.plumpHeavyImages && outfit.plumpHeavyImages.length > 0) {
    return outfit.plumpHeavyImages;
  }
  const map = outfit.stageImages;
  if (!map) return item.imageUrl ? [item.imageUrl] : [];
  for (const st of STAGE_FALLBACK_ORDER[wttStage]) {
    const list = map[st];
    if (list && list.length > 0) return list;
  }
  return item.imageUrl ? [item.imageUrl] : [];
}

/**
 * Returns unlocked outfit images that match the heroine's current emotion (and Wu Tiantian's settled stage),
 * so owned private outfits blend naturally into the heroine's normal emotion portrait pool without locking out expressions.
 */
export function getUnlockedOutfitEmotionBonus(
  heroine: OutfitHeroineId,
  emotion: string,
  ownedOutfits: readonly ShopItemSpec[],
  wttStage: NutritionStage = '纤细',
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of ownedOutfits) {
    const o = item.outfit;
    if (!o || o.heroine !== heroine) continue;
    const list =
      heroine === '吕青青'
        ? o.emotionImages?.[emotion]
        : o.stageEmotionImages?.[wttStage]?.[emotion];
    if (!list) continue;
    for (const url of list) {
      if (url && !seen.has(url)) {
        seen.add(url);
        out.push(url);
      }
    }
  }
  return out;
}

/**
 * Returns every unique image URL referenced by an outfit (used for testing & HTTP audits).
 */
export function getAllOutfitImageUrls(item: ShopItemSpec): string[] {
  const outfit = item.outfit;
  if (!outfit) return [];
  const out = new Set<string>();
  for (const u of outfit.images ?? []) out.add(u);
  if (outfit.stageImages) {
    for (const list of Object.values(outfit.stageImages)) {
      for (const u of list ?? []) out.add(u);
    }
  }
  for (const u of outfit.plumpHeavyImages ?? []) out.add(u);
  return Array.from(out);
}

export interface DailyIncomeRecord {
  day: number;
  amount: number;
  staffCount: number;
  floorId?: number;
}

export interface ShopPurchaseRecord {
  id: string;
  day: number;
  floorId: number;
  items: { itemId: string; count: number; price: number }[];
  totalCost: number;
}

export type EquippedOutfitsMap = Partial<Record<OutfitHeroineId, string>>;

export interface ParkShopState {
  initialCredits: number;
  lastIncomeDay: number;
  incomeLogs: DailyIncomeRecord[];
  purchases: ShopPurchaseRecord[];
  /** Currently selected portrait outfit ID per heroine (`undefined` / empty = default emotion portraits). */
  equipped?: EquippedOutfitsMap;
}

export interface ShopArchiveStaffLike {
  岗位适配度?: string;
  archivedDay?: number;
}

export interface ShopViewContext {
  currentFloorId?: number;
  latestFloorId?: number;
}

export function createInitialShopState(initialCredits = INITIAL_CREDITS): ParkShopState {
  return {
    initialCredits: Math.max(0, Math.round(initialCredits)),
    lastIncomeDay: 1,
    incomeLogs: [],
    purchases: [],
    equipped: {},
  };
}

export function sanitizeShopState(raw: unknown): ParkShopState {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return createInitialShopState();
    }
  }
  if (!obj || typeof obj !== 'object') return createInitialShopState();
  const r = obj as Record<string, unknown>;
  const initialCredits = Number(r.initialCredits);
  const lastIncomeDay = Number(r.lastIncomeDay);

  const incomeLogs: DailyIncomeRecord[] = [];
  if (Array.isArray(r.incomeLogs)) {
    for (const entry of r.incomeLogs) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const day = Number(e.day);
      const amount = Number(e.amount);
      const staffCount = Number(e.staffCount);
      const floorId = e.floorId !== undefined ? Number(e.floorId) : undefined;
      if (!Number.isFinite(day) || day < 2 || !Number.isFinite(amount) || amount < 0) continue;
      incomeLogs.push({
        day: Math.floor(day),
        amount: Math.round(amount),
        staffCount: Number.isFinite(staffCount) && staffCount >= 0 ? Math.floor(staffCount) : 0,
        ...(floorId !== undefined && Number.isFinite(floorId) && floorId >= 0
          ? { floorId: Math.floor(floorId) }
          : {}),
      });
    }
  }

  const purchases: ShopPurchaseRecord[] = [];
  if (Array.isArray(r.purchases)) {
    for (const entry of r.purchases) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const id = String(e.id ?? '').trim();
      const day = Number(e.day);
      const floorId = Number(e.floorId);
      const totalCost = Number(e.totalCost);
      if (!id || !Array.isArray(e.items)) continue;
      const items: { itemId: string; count: number; price: number }[] = [];
      for (const it of e.items) {
        if (!it || typeof it !== 'object') continue;
        const x = it as Record<string, unknown>;
        const itemId = String(x.itemId ?? '').trim();
        const count = Number(x.count);
        const price = Number(x.price);
        if (!itemId || !Number.isFinite(count) || count < 1) continue;
        items.push({
          itemId,
          count: Math.floor(count),
          price: Number.isFinite(price) && price >= 0 ? Math.round(price) : (SHOP_ITEM_BY_ID[itemId]?.price ?? 0),
        });
      }
      if (items.length === 0) continue;
      purchases.push({
        id,
        day: Number.isFinite(day) && day >= 1 ? Math.floor(day) : 1,
        floorId: Number.isFinite(floorId) && floorId >= 0 ? Math.floor(floorId) : 0,
        items,
        totalCost:
          Number.isFinite(totalCost) && totalCost >= 0
            ? Math.round(totalCost)
            : items.reduce((s, it) => s + it.price * it.count, 0),
      });
    }
  }

  const equipped: EquippedOutfitsMap = {};
  if (r.equipped && typeof r.equipped === 'object') {
    const eq = r.equipped as Record<string, unknown>;
    for (const heroine of ['吕青青', '吴恬恬'] as const) {
      const val = typeof eq[heroine] === 'string' ? eq[heroine].trim() : '';
      if (val && SHOP_ITEM_BY_ID[val]?.outfit?.heroine === heroine) {
        equipped[heroine] = val;
      }
    }
  }

  return {
    initialCredits: Number.isFinite(initialCredits) && initialCredits >= 0 ? Math.round(initialCredits) : INITIAL_CREDITS,
    lastIncomeDay: Number.isFinite(lastIncomeDay) && lastIncomeDay >= 1 ? Math.floor(lastIncomeDay) : 1,
    incomeLogs,
    purchases,
    equipped,
  };
}

export function computeDailyDispatchIncome(
  archive: Record<string, ShopArchiveStaffLike>,
  targetDay?: number,
): { dailyAmount: number; staffCount: number } {
  let dailyAmount = 0;
  let staffCount = 0;
  for (const member of Object.values(archive)) {
    if (!member) continue;
    if (targetDay !== undefined && Number.isFinite(member.archivedDay)) {
      if (Math.floor(member.archivedDay!) >= targetDay) continue;
    }
    const fit = member.岗位适配度 as DispatchFitTier | undefined;
    const rate = fit && fit in DAILY_INCOME_BY_FIT ? DAILY_INCOME_BY_FIT[fit] : DAILY_INCOME_BY_FIT.摸鱼工作;
    dailyAmount += rate;
    staffCount += 1;
  }
  return { dailyAmount, staffCount };
}

export function settleShopStateForDay(
  rawState: unknown,
  currentDay: number,
  archive: Record<string, ShopArchiveStaffLike>,
  ctx: ShopViewContext = {},
): { state: ParkShopState; changed: boolean; earnedToday: number } {
  const safeDay = Number.isFinite(currentDay) && currentDay >= 1 ? Math.floor(currentDay) : 1;
  const base = sanitizeShopState(rawState);
  let changed = !rawState || typeof rawState !== 'object';

  const maxFloor =
    ctx.latestFloorId !== undefined && Number.isFinite(ctx.latestFloorId) && ctx.latestFloorId >= 0
      ? Math.floor(ctx.latestFloorId)
      : undefined;

  const keptPurchases = base.purchases.filter(p => {
    if (p.day > safeDay) return false;
    if (maxFloor !== undefined && p.floorId > maxFloor) return false;
    return true;
  });
  if (keptPurchases.length !== base.purchases.length) changed = true;

  const keptIncome = base.incomeLogs.filter(log => {
    if (log.day > safeDay) return false;
    if (maxFloor !== undefined && log.floorId !== undefined && log.floorId > maxFloor) return false;
    return true;
  });
  if (keptIncome.length !== base.incomeLogs.length) changed = true;

  // Ensure equipped outfits are still owned after any rewind
  const ownedIds = new Set<string>();
  for (const p of keptPurchases) {
    for (const it of p.items) ownedIds.add(it.itemId);
  }
  const nextEquipped: EquippedOutfitsMap = {};
  for (const heroine of ['吕青青', '吴恬恬'] as const) {
    const id = base.equipped?.[heroine];
    if (id && ownedIds.has(id)) {
      nextEquipped[heroine] = id;
    } else if (id) {
      changed = true;
    }
  }

  const existingIncomeDays = new Set(keptIncome.map(l => l.day));
  let lastIncomeDay = keptIncome.reduce((max, l) => Math.max(max, l.day), Math.min(base.lastIncomeDay, safeDay));
  if (lastIncomeDay > safeDay) {
    lastIncomeDay = safeDay;
    changed = true;
  }

  let earnedToday = 0;
  for (let d = lastIncomeDay + 1; d <= safeDay; d++) {
    if (existingIncomeDays.has(d)) continue;
    const { dailyAmount, staffCount } = computeDailyDispatchIncome(archive, d);
    if (dailyAmount > 0) {
      keptIncome.push({
        day: d,
        amount: dailyAmount,
        staffCount,
        ...(maxFloor !== undefined ? { floorId: maxFloor } : {}),
      });
      earnedToday += dailyAmount;
      changed = true;
    }
    lastIncomeDay = d;
    changed = true;
  }

  const nextState: ParkShopState = {
    initialCredits: base.initialCredits,
    lastIncomeDay: Math.max(1, lastIncomeDay),
    incomeLogs: keptIncome,
    purchases: keptPurchases,
    equipped: nextEquipped,
  };

  return { state: nextState, changed, earnedToday };
}

export interface ResolvedShopView {
  credits: number;
  totalEarned: number;
  totalSpent: number;
  dailyProjectedIncome: number;
  workingStaffCount: number;
  inventoryCounts: Record<string, number>;
  lastPurchaseDayByItem: Record<string, number>;
  weeklyCooldownByItem: Record<string, number>;
  ownedUniqueCount: number;
  ownedItemSpecs: { spec: ShopItemSpec; count: number }[];
  ownedOutfitsByHeroine: Record<OutfitHeroineId, ShopItemSpec[]>;
  equippedOutfits: EquippedOutfitsMap;
  battleArmorByHeroine: Partial<Record<OutfitHeroineId, ShopItemSpec>>;
}

export function resolveShopView(
  state: ParkShopState,
  archive: Record<string, ShopArchiveStaffLike>,
  ctx: ShopViewContext = {},
  currentDay = 1,
): ResolvedShopView {
  const safeDay = Number.isFinite(currentDay) && currentDay >= 1 ? Math.floor(currentDay) : 1;
  const floorCap =
    ctx.currentFloorId !== undefined && Number.isFinite(ctx.currentFloorId) && ctx.currentFloorId >= 0
      ? Math.floor(ctx.currentFloorId)
      : ctx.latestFloorId !== undefined && Number.isFinite(ctx.latestFloorId) && ctx.latestFloorId >= 0
        ? Math.floor(ctx.latestFloorId)
        : undefined;

  let totalEarned = 0;
  for (const log of state.incomeLogs) {
    if (floorCap !== undefined && log.floorId !== undefined && log.floorId > floorCap) continue;
    totalEarned += log.amount;
  }

  let totalSpent = 0;
  const inventoryCounts: Record<string, number> = {};
  const lastPurchaseDayByItem: Record<string, number> = {};
  for (const purchase of state.purchases) {
    if (floorCap !== undefined && purchase.floorId > floorCap) continue;
    totalSpent += purchase.totalCost;
    for (const it of purchase.items) {
      inventoryCounts[it.itemId] = (inventoryCounts[it.itemId] ?? 0) + it.count;
      const prevDay = lastPurchaseDayByItem[it.itemId] ?? 0;
      if (purchase.day > prevDay) {
        lastPurchaseDayByItem[it.itemId] = purchase.day;
      }
    }
  }

  const weeklyCooldownByItem: Record<string, number> = {};
  for (const spec of SHOP_CATALOG) {
    if (!spec.weeklyLimit) continue;
    const lastDay = lastPurchaseDayByItem[spec.id];
    if (lastDay !== undefined) {
      const elapsed = safeDay - lastDay;
      if (elapsed < WEEKLY_LIMIT_DAYS) {
        weeklyCooldownByItem[spec.id] = Math.max(1, WEEKLY_LIMIT_DAYS - elapsed);
      }
    }
  }

  const credits = Math.max(0, state.initialCredits + totalEarned - totalSpent);
  const { dailyAmount, staffCount } = computeDailyDispatchIncome(archive);

  const ownedItemSpecs: { spec: ShopItemSpec; count: number }[] = [];
  const ownedOutfitsByHeroine: Record<OutfitHeroineId, ShopItemSpec[]> = {
    吕青青: [],
    吴恬恬: [],
  };
  const battleArmorByHeroine: Partial<Record<OutfitHeroineId, ShopItemSpec>> = {};

  for (const spec of SHOP_CATALOG) {
    const count = inventoryCounts[spec.id] ?? 0;
    if (count > 0) {
      ownedItemSpecs.push({ spec, count });
      if (spec.outfit) {
        ownedOutfitsByHeroine[spec.outfit.heroine].push(spec);
        if (spec.outfit.isBattleArmor && !battleArmorByHeroine[spec.outfit.heroine]) {
          battleArmorByHeroine[spec.outfit.heroine] = spec;
        }
      }
    }
  }

  const equippedOutfits: EquippedOutfitsMap = {};
  for (const heroine of ['吕青青', '吴恬恬'] as const) {
    const eqId = state.equipped?.[heroine];
    if (eqId && (inventoryCounts[eqId] ?? 0) > 0) {
      equippedOutfits[heroine] = eqId;
    }
  }

  return {
    credits,
    totalEarned,
    totalSpent,
    dailyProjectedIncome: dailyAmount,
    workingStaffCount: staffCount,
    inventoryCounts,
    lastPurchaseDayByItem,
    weeklyCooldownByItem,
    ownedUniqueCount: ownedItemSpecs.length,
    ownedItemSpecs,
    ownedOutfitsByHeroine,
    equippedOutfits,
    battleArmorByHeroine,
  };
}

export function setHeroineEquippedOutfit(
  state: ParkShopState,
  heroine: OutfitHeroineId,
  outfitId: string | null,
): ParkShopState {
  const nextEq: EquippedOutfitsMap = { ...(state.equipped ?? {}) };
  if (!outfitId || outfitId === 'default') {
    delete nextEq[heroine];
  } else {
    const spec = SHOP_ITEM_BY_ID[outfitId];
    if (spec?.outfit?.heroine === heroine) {
      nextEq[heroine] = outfitId;
    }
  }
  return {
    ...state,
    equipped: nextEq,
  };
}

export function applyShopOrder(
  state: ParkShopState,
  archive: Record<string, ShopArchiveStaffLike>,
  itemIds: readonly string[],
  day: number,
  floorId: number,
  options: { wutiantianJoined?: boolean } = {},
):
  | {
      ok: true;
      nextState: ParkShopState;
      purchased: ShopItemSpec[];
      totalCost: number;
      wttNutritionDelta: number;
    }
  | { ok: false; error: string } {
  const safeDay = Number.isFinite(day) && day >= 1 ? Math.floor(day) : 1;
  const view = resolveShopView(state, archive, {}, safeDay);
  const uniqueOrder: ShopItemSpec[] = [];
  const seen = new Set<string>();

  for (const rawId of itemIds) {
    const spec = SHOP_ITEM_BY_ID[rawId];
    if (!spec || seen.has(spec.id)) continue;
    if (spec.requiresWttJoined && options.wutiantianJoined === false) {
      return { ok: false, error: `「${spec.name}」需待吴恬恬入园后开放购买` };
    }
    if (!spec.repeatable && (view.inventoryCounts[spec.id] ?? 0) > 0) continue;
    if (spec.weeklyLimit) {
      const waitDays = view.weeklyCooldownByItem[spec.id] ?? 0;
      if (waitDays > 0) {
        return { ok: false, error: `「${spec.name}」每周限购 1 次，还需等待 ${waitDays} 天` };
      }
    }
    seen.add(spec.id);
    uniqueOrder.push(spec);
  }

  if (uniqueOrder.length === 0) {
    return { ok: false, error: '请先勾选可购买的商品' };
  }

  const totalCost = uniqueOrder.reduce((sum, item) => sum + item.price, 0);
  if (totalCost > view.credits) {
    return { ok: false, error: `信用点不足（需要 ${totalCost} 点，当前 ${view.credits} 点）` };
  }

  const safeFloor = Number.isFinite(floorId) && floorId >= 0 ? Math.floor(floorId) : 0;
  const record: ShopPurchaseRecord = {
    id: `order:${safeDay}:${safeFloor}:${Date.now()}`,
    day: safeDay,
    floorId: safeFloor,
    items: uniqueOrder.map(spec => ({ itemId: spec.id, count: 1, price: spec.price })),
    totalCost,
  };

  // Newly bought outfits automatically blend into the heroine's matching emotion portrait pool
  // (and battle armors auto-equip in combat) without overriding normal emotion expressions;
  // players can still optionally lock a specific outfit manually from the portrait pill or warehouse.
  const nextEquipped: EquippedOutfitsMap = { ...(state.equipped ?? {}) };
  let wttNutritionDelta = 0;
  for (const spec of uniqueOrder) {
    if (spec.wttNutritionDelta && options.wutiantianJoined !== false) {
      wttNutritionDelta += spec.wttNutritionDelta;
    }
  }

  return {
    ok: true,
    nextState: {
      ...state,
      purchases: [...state.purchases, record],
      equipped: nextEquipped,
    },
    purchased: uniqueOrder,
    totalCost,
    wttNutritionDelta,
  };
}
