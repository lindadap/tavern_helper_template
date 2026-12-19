export const MEOW_LOCATION_PREFIX = '喵星-' as const;

export const MEOW_LOCATIONS = ['喵星-战后废墟城堡'] as const;

export type MeowLocation = (typeof MEOW_LOCATIONS)[number];

export type MeowIconKey = 'castle';

export interface MeowZoneSpec {
  id: 'ruined_castle';
  location: MeowLocation;
  shortTitle: string;
  dangerLevel: string;
  dangerBadge: string;
  speciesFocus: string;
  shortDesc: string;
  expeditionTip: string;
  mapX: number;
  mapY: number;
  accentHex: string;
  icon: MeowIconKey;
  /** Optional 2D zone header illustration URL. */
  imageUrl?: string;
}

/** Optional full 2D Meow Planet map illustration URL; leave empty to use the built-in starlight ruins SVG. */
export const MEOW_MAP_BG_URL = '';

export const MEOW_ZONES: readonly MeowZoneSpec[] = [
  {
    id: 'ruined_castle',
    location: '喵星-战后废墟城堡',
    shortTitle: '战后废墟城堡',
    dangerLevel: '极低（人类无人机已清扫完毕）',
    dangerBadge: '低危废墟',
    speciesFocus: '野生猫娘与小型哺乳动物异种娘',
    shortDesc:
      '星际战争收尾后被人类部队彻底清扫的边境旧领主城堡与外城残垣。断壁、拱廊与干草堆间几乎没有危险，栖息着大批常年挨饿、攒不下温饱的小型异种娘，其中以可怜巴巴的流浪猫娘居多。',
    expeditionTip:
      '初见人类会炸毛奶凶哈气，但对2099现代零食毫无抵抗力；趁她埋头吃东西时轻轻顺毛摸头，很快就会变乖粘人。',
    mapX: 50,
    mapY: 50,
    accentHex: '#c084fc',
    icon: 'castle',
  },
] as const;

export const MEOW_ZONE_BY_LOCATION: Record<MeowLocation, MeowZoneSpec> = MEOW_ZONES.reduce(
  (acc, zone) => {
    acc[zone.location] = zone;
    return acc;
  },
  {} as Record<MeowLocation, MeowZoneSpec>,
);

export function isMeowLocation(value: string): value is MeowLocation {
  return (MEOW_LOCATIONS as readonly string[]).includes(value);
}

/**
 * Broad prefix check for worldbook/UI gating: any `喵星-XXX` location activates
 * the sword-and-magic Meow Planet expedition worldbook.
 */
export function hasMeowLocationPrefix(value: string): boolean {
  return typeof value === 'string' && value.trim().startsWith(MEOW_LOCATION_PREFIX);
}

export function normalizeMeowLocation(raw: string): MeowLocation | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isMeowLocation(trimmed)) return trimmed;
  if (
    trimmed.startsWith(MEOW_LOCATION_PREFIX) ||
    trimmed.includes('喵星') ||
    trimmed.includes('战后废墟') ||
    trimmed.includes('废墟城堡')
  ) {
    return '喵星-战后废墟城堡';
  }
  return null;
}

export function stripMeowPrefix(location: string): string {
  return location.startsWith(MEOW_LOCATION_PREFIX)
    ? location.slice(MEOW_LOCATION_PREFIX.length)
    : location;
}
