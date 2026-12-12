import { DEFAULT_INITIAL_ROSTER, Schema } from '../../schema';
import {
  applyParkFameBonus,
  createInitialParkFame,
  DEFAULT_FAME_SEED,
  FAME_KEY,
  settleParkFameForDay,
  type ParkFameState,
} from '../../park-fame';
import { ARCHIVE_KEY, sanitizeArchive, type RosterArchiveMap } from './roster-archive';
import {
  createPresetMilestonesForLvqingqing,
  STORY_MILESTONES_KEY,
  type StoryMilestonesMap,
} from '../../story-milestones';
import { CG_GALLERY_KEY, type CgGalleryMap } from '../../cg-catalog';
import {
  createInitialShopState,
  settleShopStateForDay,
  SHOP_STATE_KEY,
} from '../../shop-catalog';

export const DUAL_PRESET_MARKER = '<BanmianDualPreset/>';
export const TEST_PRESET_MARKER = '<BanmianTestPreset/>';
export const TEST_PRESET_FLAG_KEY = 'banmian_test_preset_applied';
export const GREETING_PRESET_KIND_KEY = 'banmian_greeting_preset_kind';

export interface GreetingPresetBundle {
  statData: Schema;
  archive: RosterArchiveMap;
  fame: ParkFameState;
  milestones: StoryMilestonesMap;
}

/**
 * Alternate Greeting #2: Dual-Heroine Opening (Day 7 rainy-night rescue of Wu Tiantian).
 * - Wu Tiantian: joined & on-stage in 医疗室 (初始, 养分值 20, 委屈)
 * - Lvqingqing: 暧昧期 (塑形度 110) sleeping in 老板卧室 (在场: false)
 * - Roster: default 小倩 + 可可 + petite mesugaki bunny girl 桃桃 (好感度 40, 服从度 50)
 */
export function createDualHeroinePresetState(): GreetingPresetBundle {
  const statData = Schema.parse({
    系统: {
      天数: 7,
      时段: '夜晚',
      玩家位置: '医疗室',
      战斗中: false,
      _战斗静止计数: 0,
    },
    吕青青: {
      塑形度: 110,
      爱恋确认: false,
      情绪: '平静',
      在场: false,
      位置: '老板卧室',
      _战力: 75,
      心声: '主人的床上有熟悉的味道,青青先替他暖好被窝。',
    },
    吴恬恬: {
      已入园: true,
      养分值: 20,
      已结算阶段: '初始',
      情绪: '委屈',
      在场: true,
      位置: '医疗室',
      _战力: 65,
      心声: '这里暖呼呼的,王子殿下真的不会再丢下恬恬了吗?',
    },
    名册: {
      ...DEFAULT_INITIAL_ROSTER,
      桃桃: {
        种族: '兔娘',
        性格: '调皮、傲慢、嘴硬心软',
        外貌: '侏儒垂耳兔特征，矮小身高、纤细苗条、B罩杯、雌小鬼系，白粉双马尾配一对神气微翘的小兔耳，最爱叉腰踮脚挑衅',
        印象颜色: '浅樱粉',
        服装风格: '软萌百褶学院风',
        当前职业: '',
        工作地点: '',
        岗位适配度: '',
        简介: '满嘴挑衅的矮个子雌小鬼兔娘，平时总爱叉腰放狠话装嚣张，真被按住揉耳朵又立刻脸红结巴嘴硬求饶。',
        位置: '异种娘宿舍',
        好感度: 40,
        服从度: 50,
        _战力: 34,
      },
    },
  });

  const archive: RosterArchiveMap = {};
  const fame = settleParkFameForDay(
    createInitialParkFame(DEFAULT_FAME_SEED),
    statData.系统.天数,
    archive,
    DEFAULT_FAME_SEED,
  ).state;

  const milestones: StoryMilestonesMap = {
    ...createPresetMilestonesForLvqingqing(statData.吕青青.塑形度, statData.系统.天数),
    wtt_join_day7: { unlocked: true, messageId: 0, day: 7 },
  };

  return { statData, archive, fame, milestones };
}

export function createTestPresetState(): {
  statData: Schema;
  archive: RosterArchiveMap;
  fame: ParkFameState;
  milestones: StoryMilestonesMap;
} {
  const statData = Schema.parse({
    系统: {
      天数: 18,
      时段: '上午',
      玩家位置: '老板卧室',
      战斗中: false,
      _战斗静止计数: 0,
    },
    吕青青: {
      塑形度: 300,
      爱恋确认: true,
      情绪: '开心',
      在场: true,
      位置: '老板卧室',
      _战力: 75,
      心声: '早上醒来就在老公怀里蹭耳朵,当老公的老婆好幸福!',
    },
    吴恬恬: {
      已入园: true,
      养分值: 160,
      已结算阶段: '丰满',
      情绪: '开心',
      在场: true,
      位置: '老板卧室',
      _战力: 65,
      心声: '窝在王子殿下被窝里好暖和呀,才不让青青一个人独占呢!',
    },
    名册: {
      姜糖糖: {
        种族: '虎娘',
        性格: '好胜、傲慢',
        外貌: '白虎特征，高挑身高、匀称可爱、D罩杯、野性飒爽系',
        印象颜色: '月光银',
        服装风格: '飒爽工装机能风',
        简介: '昨晚刚在斗兽场落败押进调教室的白虎刺头，嘴上仍不肯服软。',
        位置: '调教室',
        好感度: 12,
        服从度: 18,
        _战力: 74,
      },
      林团团: {
        种族: '狐娘',
        性格: '阴沉、心机',
        外貌: '雪狐特征，正常身高、纤细苗条、C罩杯、阴沉美人系',
        印象颜色: '薰衣草紫',
        服装风格: '慵懒睡衣开衫风',
        简介: '刚学会按规矩听话的雪狐娘，总在宿舍窗边暗暗观察老板动向。',
        位置: '异种娘宿舍',
        好感度: 42,
        服从度: 45,
        _战力: 40,
      },
      白糯糯: {
        种族: '猫娘',
        性格: '开朗、黏人',
        外貌: '三花猫特征，正常身高、匀称可爱、C罩杯、娇软可爱系',
        印象颜色: '暖橘橙',
        服装风格: '软萌百褶学院风',
        简介: '一闻到早饭香就守在餐厅摇尾巴的小三花，最爱等老板摸头投喂。',
        位置: '餐厅',
        好感度: 78,
        服从度: 76,
        _战力: 38,
      },
      软豆包: {
        种族: '犬娘',
        性格: '天然呆、嘴硬心软',
        外貌: '萨摩耶特征，正常身高、微胖有肉感、D罩杯、元气甜妹系',
        印象颜色: '奶杏白',
        服装风格: '宽松居家针织风',
        简介: '彻底认主的软糯犬娘，看见老板就激动吐舌掉口水、在办公区晒太阳等主人。',
        位置: '办公区',
        好感度: 92,
        服从度: 94,
        _战力: 46,
      },
    },
  });

  // 9 dispatched heteromorphs covering ALL 8 city locations (2 at 甜心女仆咖啡厅 to verify multi-staff rendering & prompts),
  // spanning all 4 obedience/trust stages and all 3 fit tiers (摸鱼工作 / 充实工作 / 如鱼得水).
  const archive = sanitizeArchive({
    奶糖: {
      种族: '猫娘',
      性格: '开朗、黏人',
      外貌: '布偶猫特征，正常身高、匀称可爱、C罩杯、元气甜妹系',
      印象颜色: '浅樱粉',
      服装风格: '可爱女仆风',
      当前职业: '女仆咖啡厅侍者',
      工作地点: '甜心女仆咖啡厅',
      岗位适配度: '如鱼得水',
      简介: '咖啡厅人气第一的招牌布偶猫女仆，私下满脑子都盼着老板溜来休息室抱她。',
      位置: '办公区',
      好感度: 94,
      服从度: 88,
      _战力: 36,
      archivedDay: 8,
    },
    布丁: {
      种族: '兔娘',
      性格: '高冷、阴沉',
      外貌: '垂耳兔特征，矮小身高、纤细苗条、B罩杯、清冷美丽系',
      印象颜色: '雾霾蓝',
      服装风格: '可爱女仆风',
      当前职业: '女仆咖啡厅侍者',
      工作地点: '甜心女仆咖啡厅',
      岗位适配度: '摸鱼工作',
      简介: '被派去女仆厅却极不擅长营业的垂耳兔娘，总爱躲在吧台角落偷偷摸鱼。',
      位置: '办公区',
      好感度: 22,
      服从度: 26,
      _战力: 34,
      archivedDay: 14,
    },
    小栗子: {
      种族: '松鼠娘',
      性格: '护食、贪玩',
      外貌: '红松鼠特征，矮小身高、匀称可爱、B罩杯、娇软可爱系',
      印象颜色: '焦糖棕',
      服装风格: '奶油围裙甜妹风',
      当前职业: '甜品烘焙屋店员',
      工作地点: '街角甜品烘焙屋',
      岗位适配度: '如鱼得水',
      简介: '每天嘴角沾着奶油香气的松鼠店员，总偷偷给老板留最甜的刚出炉泡芙。',
      位置: '办公区',
      好感度: 76,
      服从度: 66,
      _战力: 35,
      archivedDay: 10,
    },
    墨团团: {
      种族: '狐娘',
      性格: '阴沉、高冷',
      外貌: '银狐特征，高挑身高、纤细苗条、C罩杯、清冷美丽系',
      印象颜色: '炭墨黑',
      服装风格: '知性学院司书风',
      当前职业: '市立图书馆司书',
      工作地点: '市立静谧图书馆',
      岗位适配度: '如鱼得水',
      简介: '在古籍书架间静静排书的银狐司书，嘴上冷淡却总是按规矩把借阅台理得一丝不苟。',
      位置: '办公区',
      好感度: 46,
      服从度: 72,
      _战力: 42,
      archivedDay: 9,
    },
    雪绵绵: {
      种族: '熊娘',
      性格: '嘴硬心软、黏人',
      外貌: '北极白熊特征，高挑身高、微胖有肉感、E罩杯、人妻感系',
      印象颜色: '薄荷绿',
      服装风格: '甜心护士风',
      当前职业: '社区诊所护士',
      工作地点: '仁心社区诊所',
      岗位适配度: '如鱼得水',
      简介: '温热软糯的人气护士姐姐，值班午休时最想把老板拉进拉帘诊床里好好抱一会儿。',
      位置: '办公区',
      好感度: 91,
      服从度: 92,
      _战力: 62,
      archivedDay: 6,
    },
    米露露: {
      种族: '水獭娘',
      性格: '沉重、嘴硬心软',
      外貌: '海獭特征，正常身高、匀称可爱、C罩杯、病娇楚楚系',
      印象颜色: '松石青',
      服装风格: '清纯修女风',
      当前职业: '教堂见习修女',
      工作地点: '圣洁静谧教堂',
      岗位适配度: '如鱼得水',
      简介: '身着素雅修女长裙的肌肤水润水獭娘，每天在祷告后都躲在忏悔室默默念着主人的名字。',
      位置: '办公区',
      好感度: 95,
      服从度: 90,
      _战力: 41,
      archivedDay: 11,
    },
    橘泡泡: {
      种族: '猫娘',
      性格: '傲娇、好胜',
      外貌: '橘猫特征，正常身高、匀称可爱、C罩杯、元气甜妹系',
      印象颜色: '琥珀金',
      服装风格: '闪耀打歌偶像风',
      当前职业: '霓虹街区小偶像',
      工作地点: '霓虹星光舞台',
      岗位适配度: '如鱼得水',
      简介: '舞台上闪闪发光的傲娇小偶像，下台后最盼着老板来后台化妆间夸她今天唱得最好。',
      位置: '办公区',
      好感度: 82,
      服从度: 58,
      _战力: 43,
      archivedDay: 7,
    },
    银霜霜: {
      种族: '狼娘',
      性格: '心机、傲慢',
      外貌: '北极银狼特征，高挑身高、纤细苗条、D罩杯、慵懒御姐系',
      印象颜色: '酒暗红',
      服装风格: '黑丝记者风',
      当前职业: '都市报社记者',
      工作地点: '都市融媒报社',
      岗位适配度: '如鱼得水',
      简介: '踩着高跟鞋穿梭融媒中心的银狼王牌记者，偏爱拉上采访室百叶窗独占老板的味道。',
      位置: '办公区',
      好感度: 86,
      服从度: 64,
      _战力: 68,
      archivedDay: 12,
    },
    赤飒飒: {
      种族: '马娘',
      性格: '好胜、高冷',
      外貌: '栗色骏马特征，高挑身高、匀称可爱、D罩杯、野性飒爽系',
      印象颜色: '暖橘橙',
      服装风格: '飒爽警花风',
      当前职业: '城市治安警官',
      工作地点: '中心治安警署',
      岗位适配度: '充实工作',
      简介: '长腿笔直、执勤认真的骏马警花，巡逻完回到值班室就会摘下警帽软声等主人夸奖。',
      位置: '办公区',
      好感度: 79,
      服从度: 84,
      _战力: 58,
      archivedDay: 13,
    },
  });

  const settledFame = settleParkFameForDay(
    createInitialParkFame(DEFAULT_FAME_SEED),
    statData.系统.天数,
    archive,
    DEFAULT_FAME_SEED,
  ).state;

  // Completion save puts 拌面园区 directly inside the city's Top 500 enterprises (rank #468 / 3000, 行业传奇名园).
  const fame = applyParkFameBonus(
    settledFame,
    {
      id: 'preset:top500_completion',
      source: 'milestone',
      title: '全城 500 强育成名企',
      reason: '双核心女主完美育成与全城八大合作据点口碑爆棚，拌面园区正式跻身全城五百强标杆名企',
      day: statData.系统.天数,
      floorId: 0,
      gain: 2353,
    },
    DEFAULT_FAME_SEED,
  ).state;

  const milestones: StoryMilestonesMap = {
    ...createPresetMilestonesForLvqingqing(statData.吕青青.塑形度, statData.系统.天数),
    wtt_join_day7: { unlocked: true, messageId: 0, day: 7 },
  };

  return { statData, archive, fame, milestones };
}

/**
 * Automatically syncs Greeting #2 (Dual-Heroine Wu Tiantian arrival) or Greeting #3 (18-day full test preset)
 * when the user swipes alternate greetings at message 0, and cleanly restores Greeting #1 defaults when swiping back.
 */
export async function syncTestPresetIfNeeded(messageId: number): Promise<void> {
  if (messageId !== 0) return;
  if (typeof getChatMessages !== 'function' || typeof getVariables !== 'function' || typeof updateVariablesWith !== 'function') {
    return;
  }
  const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : 0;
  if (lastId > 0) return;

  const msgs = getChatMessages(0);
  const msg0 = msgs?.[0]?.message ?? '';
  const targetKind: 'dual' | 'test' | 'default' = msg0.includes(DUAL_PRESET_MARKER)
    ? 'dual'
    : msg0.includes(TEST_PRESET_MARKER)
      ? 'test'
      : 'default';

  const chatVars = (getVariables({ type: 'chat' }) as Record<string, unknown> | undefined) ?? {};
  const msgVars = (getVariables({ type: 'message', message_id: 0 }) as Record<string, any> | undefined) ?? {};
  const appliedKind =
    chatVars[GREETING_PRESET_KIND_KEY] === 'dual' || chatVars[GREETING_PRESET_KIND_KEY] === 'test'
      ? (chatVars[GREETING_PRESET_KIND_KEY] as 'dual' | 'test')
      : chatVars[TEST_PRESET_FLAG_KEY] === true
        ? 'test'
        : 'default';
  const currentDay = Number(msgVars?.stat_data?.系统?.天数 ?? 1);
  const currentWttJoined = msgVars?.stat_data?.吴恬恬?.已入园 === true;

  const needsApply =
    (targetKind === 'dual' && (appliedKind !== 'dual' || !currentWttJoined || currentDay === 1)) ||
    (targetKind === 'test' && (appliedKind !== 'test' || !currentWttJoined || currentDay !== 18));

  if (needsApply) {
    const { statData, archive, fame, milestones } =
      targetKind === 'dual' ? createDualHeroinePresetState() : createTestPresetState();
    const presetGallery: CgGalleryMap =
      targetKind === 'dual'
        ? { wtt_day7_porridge: { unlocked: true, messageId: 0, day: 7, source: 'preset' } }
        : {
            lqq_180_bath: { unlocked: true, messageId: 0, day: 14, source: 'preset' },
            wtt_day7_porridge: { unlocked: true, messageId: 0, day: 7, source: 'preset' },
          };
    const presetShop =
      targetKind === 'test'
        ? settleShopStateForDay(createInitialShopState(), statData.系统.天数, archive).state
        : createInitialShopState();
    await updateVariablesWith(
      vars => {
        vars.stat_data = statData;
        return vars;
      },
      { type: 'message', message_id: 0 },
    );
    await updateVariablesWith(
      vars => {
        vars[ARCHIVE_KEY] = archive;
        vars[FAME_KEY] = fame;
        vars[STORY_MILESTONES_KEY] = milestones;
        vars[CG_GALLERY_KEY] = presetGallery;
        vars[SHOP_STATE_KEY] = presetShop;
        vars[GREETING_PRESET_KIND_KEY] = targetKind;
        vars[TEST_PRESET_FLAG_KEY] = true;
        return vars;
      },
      { type: 'chat' },
    );
  } else if (targetKind === 'default' && appliedKind !== 'default') {
    await updateVariablesWith(
      vars => {
        vars.stat_data = Schema.parse({});
        return vars;
      },
      { type: 'message', message_id: 0 },
    );
    await updateVariablesWith(
      vars => {
        vars[ARCHIVE_KEY] = {};
        vars[FAME_KEY] = createInitialParkFame();
        vars[STORY_MILESTONES_KEY] = {};
        vars[CG_GALLERY_KEY] = {};
        vars[SHOP_STATE_KEY] = createInitialShopState();
        vars[GREETING_PRESET_KIND_KEY] = 'default';
        vars[TEST_PRESET_FLAG_KEY] = false;
        return vars;
      },
      { type: 'chat' },
    );
  }
}
