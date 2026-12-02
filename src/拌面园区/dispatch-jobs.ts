export const CITY_LOCATIONS = [
  '甜心女仆咖啡厅',
  '街角甜品烘焙屋',
  '市立静谧图书馆',
  '仁心社区诊所',
  '霓虹星光舞台',
  '都市融媒报社',
  '中心治安警署',
  '圣洁静谧教堂',
] as const;

export type CityLocation = (typeof CITY_LOCATIONS)[number];

export const DISPATCH_FIT_TIERS = ['摸鱼工作', '充实工作', '如鱼得水'] as const;
export type DispatchFitTier = (typeof DISPATCH_FIT_TIERS)[number];

export type DispatchJobId =
  | 'maid_cafe'
  | 'bakery'
  | 'library'
  | 'clinic'
  | 'idol_stage'
  | 'newsroom'
  | 'police_station'
  | 'church';

export type CityIconKey = 'cafe' | 'bakery' | 'library' | 'clinic' | 'idol' | 'press' | 'police' | 'church';

export interface DispatchJobSpec {
  id: DispatchJobId;
  title: string;
  location: CityLocation;
  difficulty: '基础' | '进阶' | '复杂';
  category: string;
  uniformStyle: string;
  shortDesc: string;
  fitMode: 'personality' | 'combat_power';
  idealTraits: readonly string[];
  goodTraits: readonly string[];
  clashTraits: readonly string[];
  fitHint: string;
  mapX: number;
  mapY: number;
  accentHex: string;
  icon: CityIconKey;
  /** Optional 2D location illustration URL for modal header background. */
  imageUrl?: string;
}

/** Optional full 2D city map illustration URL; leave empty to use the built-in porcelain blueprint SVG. */
export const CITY_MAP_BG_URL = '';

export const DISPATCH_JOBS: readonly DispatchJobSpec[] = [
  {
    id: 'maid_cafe',
    title: '女仆咖啡厅侍者',
    location: '甜心女仆咖啡厅',
    difficulty: '基础',
    category: '服务接待',
    uniformStyle: '可爱女仆风',
    shortDesc: '人气极高的主题咖啡厅，端茶点、逗客人开心，适合活泼黏人的姑娘。',
    fitMode: 'personality',
    idealTraits: ['开朗', '贪玩', '调皮', '黏人'],
    goodTraits: ['天然呆', '傲娇', '嘴硬心软', '护食'],
    clashTraits: ['阴沉', '高冷', '沉重'],
    fitHint: '适合开朗、贪玩、调皮、黏人等元气热情性格',
    mapX: 47,
    mapY: 34,
    accentHex: '#e07a9c',
    icon: 'cafe',
  },
  {
    id: 'bakery',
    title: '甜品烘焙屋店员',
    location: '街角甜品烘焙屋',
    difficulty: '基础',
    category: '轻松照料',
    uniformStyle: '奶油围裙甜妹风',
    shortDesc: '整日飘着黄油与焦糖香气的临街甜品屋，打包点心与招揽客人，氛围治愈。',
    fitMode: 'personality',
    idealTraits: ['护食', '天然呆', '贪玩', '嘴硬心软'],
    goodTraits: ['开朗', '懦弱', '容易受惊', '黏人'],
    clashTraits: ['傲慢', '高冷'],
    fitHint: '适合护食、天然呆、贪玩、嘴硬心软等吃货软萌性格',
    mapX: 30,
    mapY: 53,
    accentHex: '#d9934c',
    icon: 'bakery',
  },
  {
    id: 'library',
    title: '市立图书馆司书',
    location: '市立静谧图书馆',
    difficulty: '进阶',
    category: '静谧整理',
    uniformStyle: '知性学院司书风',
    shortDesc: '阳光透过高窗洒在书架间的安静场馆，整理典籍与登记借阅，无需频繁应酬。',
    fitMode: 'personality',
    idealTraits: ['阴沉', '高冷', '沉重', '懦弱', '容易受惊'],
    goodTraits: ['嘴硬心软', '天然呆', '心机'],
    clashTraits: ['贪玩', '调皮', '开朗'],
    fitHint: '适合阴沉、高冷、沉重、懦弱、容易受惊等喜静性格',
    mapX: 21,
    mapY: 20,
    accentHex: '#5b7db8',
    icon: 'library',
  },
  {
    id: 'clinic',
    title: '社区诊所护士',
    location: '仁心社区诊所',
    difficulty: '进阶',
    category: '细心照护',
    uniformStyle: '甜心护士风',
    shortDesc: '干净柔和的社区医疗点，协助问诊、分发药包与安抚病患，讲究耐心和温柔。',
    fitMode: 'personality',
    idealTraits: ['嘴硬心软', '黏人', '懦弱', '沉重'],
    goodTraits: ['高冷', '开朗', '天然呆', '容易受惊'],
    clashTraits: ['傲慢', '调皮', '好胜'],
    fitHint: '适合嘴硬心软、黏人、温柔或沉静细心的性格',
    mapX: 56,
    mapY: 66,
    accentHex: '#48a898',
    icon: 'clinic',
  },
  {
    id: 'church',
    title: '教堂见习修女',
    location: '圣洁静谧教堂',
    difficulty: '进阶',
    category: '祈福侍奉',
    uniformStyle: '清纯修女风',
    shortDesc: '彩绘花窗与柔暖烛光笼罩的静谧教堂，负责整理圣坛、倾听忏悔与照看花圃，圣洁又带着隐秘反差感。',
    fitMode: 'personality',
    idealTraits: ['沉重', '懦弱', '容易受惊', '嘴硬心软', '心机'],
    goodTraits: ['高冷', '阴沉', '黏人', '天然呆'],
    clashTraits: ['调皮', '贪玩'],
    fitHint: '适合沉重、懦弱、容易受惊、嘴硬心软或暗藏小心思的性格',
    mapX: 19,
    mapY: 77,
    accentHex: '#7d8ec7',
    icon: 'church',
  },
  {
    id: 'idol_stage',
    title: '霓虹街区小偶像',
    location: '霓虹星光舞台',
    difficulty: '进阶',
    category: '舞台演艺',
    uniformStyle: '闪耀打歌偶像风',
    shortDesc: '商业区核心的地下星光剧场与握手会场，聚光灯下唱跳互动，人气变现极快。',
    fitMode: 'personality',
    idealTraits: ['开朗', '傲娇', '傲慢', '好胜', '调皮'],
    goodTraits: ['贪玩', '心机', '黏人'],
    clashTraits: ['阴沉', '懦弱', '容易受惊'],
    fitHint: '适合开朗、傲娇、傲慢、好胜、调皮等爱表现性格',
    mapX: 73,
    mapY: 23,
    accentHex: '#9b74dc',
    icon: 'idol',
  },
  {
    id: 'newsroom',
    title: '都市报社记者',
    location: '都市融媒报社',
    difficulty: '复杂',
    category: '采访交际',
    uniformStyle: '黑丝记者风',
    shortDesc: '玻璃幕墙林立的都市融媒中心，负责社会专题与人物专访，考验机敏与气场。',
    fitMode: 'personality',
    idealTraits: ['心机', '傲慢', '高冷', '傲娇'],
    goodTraits: ['好胜', '调皮', '开朗'],
    clashTraits: ['天然呆', '懦弱', '容易受惊'],
    fitHint: '适合心机、傲慢、高冷、傲娇等精明干练性格',
    mapX: 83,
    mapY: 50,
    accentHex: '#647299',
    icon: 'press',
  },
  {
    id: 'police_station',
    title: '城市治安警官',
    location: '中心治安警署',
    difficulty: '复杂',
    category: '执法协勤',
    uniformStyle: '飒爽警花风',
    shortDesc: '协助维护街区治安与突发现场控制，极其看重体能素质与实战压制力。',
    fitMode: 'combat_power',
    idealTraits: ['好胜', '高冷', '傲慢'],
    goodTraits: ['嘴硬心软', '开朗'],
    clashTraits: [],
    fitHint: '特殊岗位：主要依据实战体能素质分为三档适配度',
    mapX: 78,
    mapY: 79,
    accentHex: '#355c96',
    icon: 'police',
  },
] as const;

export const DISPATCH_JOB_BY_ID: Record<DispatchJobId, DispatchJobSpec> = DISPATCH_JOBS.reduce(
  (acc, job) => {
    acc[job.id] = job;
    return acc;
  },
  {} as Record<DispatchJobId, DispatchJobSpec>,
);

export const DISPATCH_JOB_BY_LOCATION: Record<CityLocation, DispatchJobSpec> = DISPATCH_JOBS.reduce(
  (acc, job) => {
    acc[job.location] = job;
    return acc;
  },
  {} as Record<CityLocation, DispatchJobSpec>,
);

// Synonym normalization so custom AI-written personality phrases also map cleanly.
const TRAIT_ALIASES: ReadonlyArray<[RegExp, string]> = [
  [/元气|热情|活泼|阳光|爽朗/u, '开朗'],
  [/阴郁|内向|孤僻|寡言|安静/u, '阴沉'],
  [/冷静|清冷|淡漠|理性|帅气|干练/u, '高冷'],
  [/温柔|体贴|善良|细心|贤惠|软糯|虔诚|清纯/u, '嘴硬心软'],
  [/胆小|腼腆|怕生|怯懦|自卑|乖巧/u, '懦弱'],
  [/害羞|敏感|易惊|受惊/u, '容易受惊'],
  [/呆萌|迷糊|憨厚|单纯|天然/u, '天然呆'],
  [/病娇|执拗|偏执|深沉/u, '沉重'],
  [/精明|腹黑|狡黠|聪明|毒舌/u, '心机'],
  [/贪吃|吃货|馋嘴/u, '护食'],
  [/撒娇|依恋|粘人|爱蹭/u, '黏人'],
  [/争强|强势|霸道|自信|骄傲/u, '好胜'],
  [/爱玩|顽皮|淘气|鬼马/u, '调皮'],
];

export function parsePersonalityTokens(rawPersonality: string): string[] {
  const tokens = rawPersonality
    .split(/[、，,\/／\s|·;；]+/u)
    .map(s => s.trim())
    .filter(Boolean);
  const normalized = new Set<string>();
  for (const token of tokens) {
    normalized.add(token);
    for (const [pattern, canonical] of TRAIT_ALIASES) {
      if (pattern.test(token)) {
        normalized.add(canonical);
      }
    }
  }
  return Array.from(normalized);
}

export interface JobFitEvaluation {
  tier: DispatchFitTier;
  score: number;
  reason: string;
}

export function evaluateJobFit(
  member: { 性格: string; _战力: number },
  jobId: DispatchJobId,
): JobFitEvaluation {
  const job = DISPATCH_JOB_BY_ID[jobId];
  if (job.fitMode === 'combat_power') {
    const power = Number.isFinite(Number(member._战力)) ? Number(member._战力) : 40;
    if (power >= 65) {
      return {
        tier: '如鱼得水',
        score: 3,
        reason: '体能与压制力出众，巡逻执勤游刃有余',
      };
    }
    if (power >= 45) {
      return {
        tier: '充实工作',
        score: 2,
        reason: '身手稳健，能扎实胜任日常治安协勤',
      };
    }
    return {
      tier: '摸鱼工作',
      score: 1,
      reason: '实战体格偏娇弱，执勤略显吃力容易偷懒',
    };
  }

  const tokens = parsePersonalityTokens(member.性格 || '');
  let score = 0;
  const matchedIdeal: string[] = [];
  const matchedGood: string[] = [];
  const matchedClash: string[] = [];

  for (const token of tokens) {
    if (job.idealTraits.includes(token)) {
      score += 2;
      if (!matchedIdeal.includes(token)) matchedIdeal.push(token);
    } else if (job.goodTraits.includes(token)) {
      score += 1;
      if (!matchedGood.includes(token)) matchedGood.push(token);
    } else if (job.clashTraits.includes(token)) {
      score -= 1;
      if (!matchedClash.includes(token)) matchedClash.push(token);
    }
  }

  if (score >= 2) {
    const label = matchedIdeal.length > 0 ? matchedIdeal.join('、') : matchedGood.join('、');
    return {
      tier: '如鱼得水',
      score,
      reason: label ? `${label}特质与岗位高度契合` : '性格与岗位氛围十分契合',
    };
  }
  if (score === 1) {
    const label = matchedIdeal[0] ?? matchedGood[0] ?? '';
    return {
      tier: '充实工作',
      score,
      reason: label ? `带有${label}的一面，能稳妥完成工作` : '节奏合拍，能够认真胜任岗位',
    };
  }
  return {
    tier: '摸鱼工作',
    score,
    reason:
      matchedClash.length > 0
        ? `${matchedClash.join('、')}性格与岗位不太对付，容易偷懒摸鱼`
        : '兴趣与岗位匹配一般，工作时偶尔走神摸鱼',
  };
}

export function recommendBestJob(member: { 性格: string; _战力: number }): DispatchJobId {
  let bestId: DispatchJobId = DISPATCH_JOBS[0].id;
  let bestRank = -999;
  for (const job of DISPATCH_JOBS) {
    const res = evaluateJobFit(member, job.id);
    const tierWeight = res.tier === '如鱼得水' ? 100 : res.tier === '充实工作' ? 50 : 0;
    const rank = tierWeight + res.score * 5 + (job.fitMode === 'personality' ? 1 : 0);
    if (rank > bestRank) {
      bestRank = rank;
      bestId = job.id;
    }
  }
  return bestId;
}

export function isCityLocation(value: string): value is CityLocation {
  return (CITY_LOCATIONS as readonly string[]).includes(value);
}

export function normalizeCityLocation(raw: string): CityLocation | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isCityLocation(trimmed)) return trimmed;
  if (trimmed.includes('女仆') || trimmed.includes('咖啡')) return '甜心女仆咖啡厅';
  if (trimmed.includes('甜品') || trimmed.includes('烘焙') || trimmed.includes('面包')) return '街角甜品烘焙屋';
  if (trimmed.includes('图书') || trimmed.includes('司书') || trimmed.includes('书馆')) return '市立静谧图书馆';
  if (trimmed.includes('诊所') || trimmed.includes('医院') || trimmed.includes('护士')) return '仁心社区诊所';
  if (trimmed.includes('教堂') || trimmed.includes('修女') || trimmed.includes('礼拜') || trimmed.includes('圣坛')) {
    return '圣洁静谧教堂';
  }
  if (trimmed.includes('偶像') || trimmed.includes('舞台') || trimmed.includes('剧场')) return '霓虹星光舞台';
  if (trimmed.includes('报社') || trimmed.includes('融媒') || trimmed.includes('记者')) return '都市融媒报社';
  if (trimmed.includes('警署') || trimmed.includes('警局') || trimmed.includes('警察')) return '中心治安警署';
  return null;
}

export function findJobByTitleOrLocation(title?: string, location?: string): DispatchJobSpec | undefined {
  if (location) {
    const normLoc = normalizeCityLocation(location);
    if (normLoc) return DISPATCH_JOB_BY_LOCATION[normLoc];
  }
  if (title) {
    const exact = DISPATCH_JOBS.find(j => j.title === title.trim());
    if (exact) return exact;
    const normLoc = normalizeCityLocation(title);
    if (normLoc) return DISPATCH_JOB_BY_LOCATION[normLoc];
  }
  return undefined;
}
