import type { EMOTIONS } from '../../schema';

export type PortraitEntry = string | readonly string[];
export type PortraitPool = Record<string, PortraitEntry>;
export type EmotionPortraitPool = Record<(typeof EMOTIONS)[number], readonly string[]>;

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
