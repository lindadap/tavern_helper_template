import type { EMOTIONS, NutritionStage, TansangsangEmotion, WutiantianEmotion } from '../../schema';

export type PortraitEntry = string | readonly string[];
export type PortraitPool = Record<string, PortraitEntry>;
export type EmotionPortraitPool = Record<(typeof EMOTIONS)[number], readonly string[]>;
export type WutiantianEmotionPool = Record<WutiantianEmotion, readonly string[]>;
export type WutiantianStagePortraitMap = Record<NutritionStage, WutiantianEmotionPool>;
export type TansangsangEmotionPool = Record<TansangsangEmotion, readonly string[]>;

export const LVQINGQING_PORTRAITS: EmotionPortraitPool = {
  平静: [
    'https://i.meee.com.tw/fa5NMmb.png',
    'https://i.meee.com.tw/PpwButo.png',
  ],
  开心: [
    'https://i.meee.com.tw/QcKV3AR.png',
    'https://i.meee.com.tw/M70PPXr.png',
    'https://i.meee.com.tw/pPgW5XG.png',
    'https://i.meee.com.tw/2cE9LYC.png',
  ],
  发情: [
    'https://i.meee.com.tw/ERILMdn.png',
    'https://i.meee.com.tw/IYpKrTX.png',
    'https://i.meee.com.tw/tn2zndz.png',
    'https://i.meee.com.tw/MwUNW3l.png',
  ],
  沉溺快感: [
    'https://i.meee.com.tw/ORqR7h6.png',
  ],
  生气: [
    'https://i.meee.com.tw/klD9Ncz.png',
    'https://i.meee.com.tw/LbjeNcY.png',
    'https://i.meee.com.tw/79011Q5.png',
    'https://i.meee.com.tw/OQWYVxZ.png',
  ],
  暴怒: [
    'https://i.meee.com.tw/8TweEml.png',
    'https://i.meee.com.tw/msARjqC.png',
    'https://i.meee.com.tw/lwuxNbm.png',
  ],
  委屈: [
    'https://i.meee.com.tw/wbhHOFA.png',
    'https://i.meee.com.tw/ibcpWm6.png',
    'https://i.meee.com.tw/D1zDAPE.png',
  ],
  无语: [
    'https://i.meee.com.tw/GYHlQy3.png',
    'https://i.meee.com.tw/CXdYS0D.png',
    'https://i.meee.com.tw/8CA3h7R.png',
  ],
  害羞: [
    'https://i.meee.com.tw/YiXoJVB.png',
    'https://i.meee.com.tw/vSPMdUd.png',
    'https://i.meee.com.tw/gkUJBTw.png',
    'https://i.meee.com.tw/Xwv4zUl.png',
    'https://i.meee.com.tw/ZxUv3BH.png',
    'https://i.meee.com.tw/7GaJnij.png',
  ],
};

// Backward-compatible alias for single-heroine callers.
export const PORTRAITS: EmotionPortraitPool = LVQINGQING_PORTRAITS;

const WUTIANTIAN_OVERWEIGHT_PORTRAITS = ['https://i.meee.com.tw/Ri1LUhW.png'] as const;

// 83 verified stage x emotion portraits for Wu Tiantian (7 emotions: 平静/开心/发情/生气/吃醋/委屈/害羞; 超重 shares 1 portrait).
export const WUTIANTIAN_STAGE_PORTRAITS: WutiantianStagePortraitMap = {
  初始: {
    平静: ['https://i.meee.com.tw/riAZuGK.png'],
    开心: ['https://i.meee.com.tw/OtQTmmE.png'],
    发情: ['https://i.meee.com.tw/6o6UyWm.png'],
    生气: ['https://i.meee.com.tw/T0lrsnG.png'],
    吃醋: ['https://i.meee.com.tw/HEllIYn.png'],
    委屈: [
      'https://i.meee.com.tw/xRgwxHa.png',
      'https://i.meee.com.tw/u1ucF3d.png',
    ],
    害羞: [
      'https://i.meee.com.tw/oNFRjdt.png',
      'https://i.meee.com.tw/wx4pjFv.png',
    ],
  },
  纤细: {
    平静: ['https://i.meee.com.tw/tjQb8TG.png'],
    开心: [
      'https://i.meee.com.tw/yMczcCr.png',
      'https://i.meee.com.tw/0c0X9oI.png',
      'https://i.meee.com.tw/18EqgrB.png',
    ],
    发情: [
      'https://i.meee.com.tw/6DzvnSe.png',
      'https://i.meee.com.tw/QsZ0AUK.png',
      'https://i.meee.com.tw/9VZbKm2.png',
      'https://i.meee.com.tw/aYd0NJ2.png',
      'https://i.meee.com.tw/xOkpBmp.png',
      'https://i.meee.com.tw/mQQ9SgC.png',
      'https://i.meee.com.tw/7vGUqu3.png',
      'https://i.meee.com.tw/FIpHDv3.png',
    ],
    生气: ['https://i.meee.com.tw/7Tweto9.png'],
    吃醋: [
      'https://i.meee.com.tw/FxFHiGy.png',
      'https://i.meee.com.tw/izg2oRv.png',
    ],
    委屈: [
      'https://i.meee.com.tw/UFSG216.png',
      'https://i.meee.com.tw/eGqKPAf.png',
      'https://i.meee.com.tw/tGW32Bj.png',
      'https://i.meee.com.tw/WL7yv4G.png',
    ],
    害羞: [
      'https://i.meee.com.tw/8iVJOHm.png',
      'https://i.meee.com.tw/W5xtP1u.png',
      'https://i.meee.com.tw/rFVFFr3.png',
      'https://i.meee.com.tw/EE7QAvm.png',
      'https://i.meee.com.tw/hiItwEd.png',
      'https://i.meee.com.tw/uLu7SIW.png',
      'https://i.meee.com.tw/t7UJrEL.png',
    ],
  },
  匀称: {
    平静: [
      'https://i.meee.com.tw/vpjCsGp.png',
      'https://i.meee.com.tw/ooK2omt.png',
      'https://i.meee.com.tw/2AQukdA.png',
    ],
    开心: [
      'https://i.meee.com.tw/1MxVb6K.png',
      'https://i.meee.com.tw/H5qlDSC.png',
      'https://i.meee.com.tw/7sGiI96.png',
      'https://i.meee.com.tw/DMoCLdh.png',
    ],
    发情: [
      'https://i.meee.com.tw/E8PJnDH.png',
      'https://i.meee.com.tw/8Yskhg7.png',
      'https://i.meee.com.tw/kE1ZCct.png',
      'https://i.meee.com.tw/dTLrfV8.png',
      'https://i.meee.com.tw/b2o5WNg.png',
      'https://i.meee.com.tw/iP4JsDo.png',
    ],
    生气: ['https://i.meee.com.tw/jTakRlK.png'],
    吃醋: ['https://i.meee.com.tw/DYFL3Vy.png'],
    委屈: [
      'https://i.meee.com.tw/9oA6eox.png',
      'https://i.meee.com.tw/DfrlGbR.png',
    ],
    害羞: [
      'https://i.meee.com.tw/J0balMC.png',
      'https://i.meee.com.tw/D2kSsFB.png',
      'https://i.meee.com.tw/80OclVX.png',
    ],
  },
  丰满: {
    平静: [
      'https://i.meee.com.tw/0JhvCPW.png',
      'https://i.meee.com.tw/ux4ScRL.png',
      'https://i.meee.com.tw/elblFto.png',
      'https://i.meee.com.tw/YJ6hgEg.png',
      'https://i.meee.com.tw/7eqvUuh.png',
      'https://i.meee.com.tw/HrsNi2K.png',
    ],
    开心: [
      'https://i.meee.com.tw/xlw7MsP.png',
      'https://i.meee.com.tw/bw8jfHz.png',
      'https://i.meee.com.tw/0Twf0gy.png',
      'https://i.meee.com.tw/QH2qwka.png',
      'https://i.meee.com.tw/YGIxHTx.png',
      'https://i.meee.com.tw/KzBirdq.png',
      'https://i.meee.com.tw/KXfzL6q.png',
    ],
    发情: [
      'https://i.meee.com.tw/ddwANMO.png',
      'https://i.meee.com.tw/OPLJI7b.png',
      'https://i.meee.com.tw/93n8KJ2.png',
      'https://i.meee.com.tw/Jq2mDpu.png',
    ],
    生气: ['https://i.meee.com.tw/OEi93aJ.png'],
    吃醋: [
      'https://i.meee.com.tw/cn3dn0Y.png',
      'https://i.meee.com.tw/rxoh1T7.png',
    ],
    委屈: [
      'https://i.meee.com.tw/6PMe3KM.png',
      'https://i.meee.com.tw/Dt3tMiw.png',
      'https://i.meee.com.tw/PcHTfJm.png',
      'https://i.meee.com.tw/3Xeo5f2.png',
    ],
    害羞: [
      'https://i.meee.com.tw/V4k6plA.png',
      'https://i.meee.com.tw/COs5b42.png',
      'https://i.meee.com.tw/JTRfFVd.png',
    ],
  },
  超重: {
    平静: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
    开心: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
    发情: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
    生气: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
    吃醋: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
    委屈: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
    害羞: WUTIANTIAN_OVERWEIGHT_PORTRAITS,
  },
};

export function makeWutiantianPortraitKey(stage: NutritionStage, emotion: WutiantianEmotion): string {
  return `${stage}:${emotion}`;
}

export const WUTIANTIAN_PORTRAIT_POOL: PortraitPool = Object.fromEntries(
  (Object.entries(WUTIANTIAN_STAGE_PORTRAITS) as [NutritionStage, WutiantianEmotionPool][]).flatMap(
    ([stage, pool]) =>
      (Object.entries(pool) as [WutiantianEmotion, readonly string[]][]).map(([emotion, urls]) => [
        makeWutiantianPortraitKey(stage, emotion),
        urls,
      ]),
  ),
);

// Backward-compatible alias pointing to Wu Tiantian's initial-stage emotion map.
export const WUTIANTIAN_PORTRAITS: WutiantianEmotionPool = WUTIANTIAN_STAGE_PORTRAITS.初始;

// 59 verified portraits across 12 dedicated emotions for 3rd core heroine Tan Sangsang.
export const TANSANGSANG_PORTRAITS: TansangsangEmotionPool = {
  平静: [
    'https://i.meee.com.tw/X73NP9h.png',
    'https://i.meee.com.tw/ScykRrd.png',
    'https://i.meee.com.tw/fCh4xw4.png',
    'https://i.meee.com.tw/nOFqjVK.png',
    'https://i.meee.com.tw/YxHdTbP.png',
    'https://i.meee.com.tw/Sdgrb6E.png',
  ],
  开心: [
    'https://i.meee.com.tw/rUxBx7X.png',
    'https://i.meee.com.tw/c390JHF.png',
    'https://i.meee.com.tw/79oX0NJ.png',
    'https://i.meee.com.tw/v6NKeBJ.png',
    'https://i.meee.com.tw/Fz6xPcb.png',
    'https://i.meee.com.tw/RAVMppX.png',
    'https://i.meee.com.tw/G5F9qUB.png',
    'https://i.meee.com.tw/wdEnwOe.png',
    'https://i.meee.com.tw/Pa2pbBO.png',
  ],
  得意坏笑: [
    'https://i.meee.com.tw/up7As7B.png',
    'https://i.meee.com.tw/zRwAGl5.png',
    'https://i.meee.com.tw/RYQbXQh.png',
    'https://i.meee.com.tw/EovuMNC.png',
    'https://i.meee.com.tw/xWhDXyy.png',
    'https://i.meee.com.tw/FoTaxJg.png',
    'https://i.meee.com.tw/dbEjdZ9.png',
  ],
  害羞: [
    'https://i.meee.com.tw/8Ps2j6b.png',
    'https://i.meee.com.tw/AHoIdtH.png',
    'https://i.meee.com.tw/JvgoS3u.png',
  ],
  傲娇: [
    'https://i.meee.com.tw/o9kyuvu.png',
    'https://i.meee.com.tw/plv2yTh.png',
    'https://i.meee.com.tw/1Ywe41A.png',
    'https://i.meee.com.tw/0wW4HNa.png',
    'https://i.meee.com.tw/iWy12sN.png',
  ],
  生气: [
    'https://i.meee.com.tw/0YzSw2k.png',
    'https://i.meee.com.tw/pEkxMzN.png',
    'https://i.meee.com.tw/BmynO9g.png',
    'https://i.meee.com.tw/12FP6aK.png',
    'https://i.meee.com.tw/dSrIHk5.png',
  ],
  委屈: [
    'https://i.meee.com.tw/nHHtWrh.png',
    'https://i.meee.com.tw/Dj2sVZQ.png',
    'https://i.meee.com.tw/XGaZbNQ.png',
    'https://i.meee.com.tw/tZZ6I72.png',
    'https://i.meee.com.tw/WG6Ldtk.png',
    'https://i.meee.com.tw/wV4DLXT.png',
  ],
  发情: [
    'https://i.meee.com.tw/j8AUHC3.png',
    'https://i.meee.com.tw/g5fgzl4.png',
    'https://i.meee.com.tw/qAj1HQb.png',
    'https://i.meee.com.tw/toIoASl.png',
  ],
  得意忘形: [
    'https://i.meee.com.tw/0MewlF7.png',
    'https://i.meee.com.tw/SHvHj6f.png',
    'https://i.meee.com.tw/M5L0p8D.png',
    'https://i.meee.com.tw/hMgn37L.png',
    'https://i.meee.com.tw/Gg275ji.png',
    'https://i.meee.com.tw/XdagBBm.png',
  ],
  挑衅: [
    'https://i.meee.com.tw/IpAGhdt.png',
    'https://i.meee.com.tw/gyjLYqo.png',
  ],
  沉溺快感: [
    'https://i.meee.com.tw/oG318uh.png',
  ],
  深爱依恋: [
    'https://i.meee.com.tw/jBHGhTX.png',
    'https://i.meee.com.tw/fsTzvKT.png',
    'https://i.meee.com.tw/U60POgK.png',
    'https://i.meee.com.tw/BxXqLmy.png',
    'https://i.meee.com.tw/f4Cqzu3.png',
  ],
};

export function normalizePortraitList(entry: PortraitEntry | undefined): readonly string[] {
  if (!entry) return [];
  if (typeof entry === 'string') {
    const trimmed = entry.trim();
    return trimmed ? [trimmed] : [];
  }
  return entry.map(url => url.trim()).filter(Boolean);
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShuffledCycle(count: number, key: string, cycle: number): number[] {
  const order = Array.from({ length: count }, (_, idx) => idx);
  const rng = createMulberry32(fnv1a32(`${key}|c:${cycle}`));
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Deterministically picks a portrait index for a given floor so:
 * 1. Re-rendering/scrolling the same floor never flickers to a different image.
 * 2. Consecutive AI floors (e.g. 0, 2, 4, 6...) rotate through every portrait in shuffled
 *    cycles without repeating the immediately preceding image across cycle boundaries.
 * 3. Different chats (via chatSeed) and different heroines/emotions get independent orders.
 */
export function pickStablePortraitIndex(
  count: number,
  floorId: number,
  heroineName: string,
  emotion: string,
  chatSeed = 0,
): number {
  if (count <= 1) return 0;
  const safeFloor = Number.isFinite(floorId) ? Math.max(0, Math.floor(floorId)) : 0;
  const step = Math.floor(safeFloor / 2);
  const cycle = Math.floor(step / count);
  const posInCycle = step % count;
  const key = `${heroineName}|${emotion}|s:${chatSeed}`;

  // Cap sequential boundary lookback to keep runtime strictly O(1) even for huge floor numbers.
  const startCycle = Math.max(0, cycle - 64);
  let prevLast = -1;
  let currentOrder: number[] = [];

  for (let c = startCycle; c <= cycle; c++) {
    const order = buildShuffledCycle(count, key, c);
    if (prevLast >= 0 && order[0] === prevLast) {
      [order[0], order[1]] = [order[1], order[0]];
    }
    prevLast = order[count - 1];
    currentOrder = order;
  }

  return currentOrder[posInCycle] ?? 0;
}
