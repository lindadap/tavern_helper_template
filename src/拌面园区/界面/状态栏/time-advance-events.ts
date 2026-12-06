import {
  pickLvqingqingLocation,
  pickNpcLocation,
  pickWutiantianLocation,
  ROSTER_SOFT_CAP,
  type CompanyLocation,
  type NutritionStage,
  type RosterMember,
  type TimeSlot,
} from '../../schema';
import { formatHeteromorphPromptBrief, rollHeteromorphSpec, type RolledHeteromorph } from '../../heteromorph-pool';
import { rollFameReward, type FameRewardRange, type PublicEffectLevel } from '../../park-fame';

export type HeroineStage = '宠物期' | '暧昧期' | '恋爱期' | '妻子期';

export interface AdvanceContext {
  day: number;
  shaping: number;
  stage: HeroineStage;
  wutiantianJoined?: boolean;
  wutiantianStage?: NutritionStage;
  wutiantianNutrition?: number;
  rosterCount?: number;
  roster?: Record<string, RosterMember>;
}

export interface AdvanceHistory {
  exclusiveTriggered: Record<string, boolean>;
  recentCommonIds: string[];
}

export interface CommonEvent {
  id: string;
  category: '关系变好' | '关系变差' | '现代物品惊奇' | '猫娘闯祸' | '温馨日常' | '新人入园';
  title: string;
  outline: string;
  fameReward?: FameRewardRange;
  /** Optional Wu Tiantian nutrition delta guidance applied during this event. */
  wttNutritionDelta?: number;
  wttNutritionReason?: string;
  /** Marks true stomach-relapse drop so backend skips +5/day recovery during the 5-day sick span. */
  wttStomachRelapse?: boolean;
  /** Forces both player and Wu Tiantian into this room at event start/end. */
  forcedLocation?: CompanyLocation;
  /** Forces time slot for night/evening-specific events. */
  forcedTimeSlot?: TimeSlot;
  /** Optional eligibility predicate evaluated against AdvanceContext. */
  isEligible?: (ctx: AdvanceContext) => boolean;
}

export interface AdvanceFameBonus {
  id: string;
  title: string;
  reason: string;
  gain: number;
  publicEffect: PublicEffectLevel;
}

export const REPORTER_EARLY_FAME_REWARD: FameRewardRange = {
  min: 26,
  max: 36,
  publicEffect: 'strong',
  reason: '融媒体记者回访专访发布，园区育成实力口碑大涨',
};

export const REPORTER_LATE_FAME_REWARD: FameRewardRange = {
  min: 30,
  max: 42,
  publicEffect: 'strong',
  reason: '高阶双标专访出圈报道，园区知名度与口碑双双飙升',
};

// Exclusive event weight when the current phase slot is still available (50%).
export const EXCLUSIVE_WEIGHT = 0.5;
const RECENT_COMMON_WINDOW = 6;

// Common event pool shared across advances (all grounded inside the park).
export const COMMON_EVENT_POOL: CommonEvent[] = [
  // --- 1. 异种娘之间关系变好（主角不参与过程，末尾登场看结果） ---
  {
    id: 'bond_sunbath_pile',
    category: '关系变好',
    title: '猫娘叠在一起晒太阳',
    fameReward: {
      min: 3,
      max: 7,
      publicEffect: 'mild',
      reason: '园内猫娘和谐共处，温和口碑在街坊间悄悄传开',
    },
    outline:
      '【视角要求】先聚焦园区1F办公区阳光落地窗前的猫娘们，{{user}}暂不介入，直到故事末尾推门回来才撞见结果。' +
      '午后阳光斜斜铺在地毯上，暖洋洋得让人犯困。原本各占山头、平时还有点互相戒备的猫娘们不知不觉往最暖和的那块阳光里挪，' +
      '先是一只小猫娘迷迷糊糊靠过来，连平日里冷着脸的吕青青也没把人推开，最后几只猫娘竟毛茸茸地叠成一团晒太阳，耳朵贴着耳朵、尾巴松松搭在一起发出轻轻呼噜声。' +
      '{{user}}办完事推门回来时正好撞见这副超可爱的“猫猫叠叠乐”，吕青青惊醒后还嘴硬不承认刚才靠得很舒服。',
  },
  {
    id: 'bond_snack_truce',
    category: '关系变好',
    title: '半包小鱼干的休战协议',
    fameReward: {
      min: 3,
      max: 7,
      publicEffect: 'mild',
      reason: '园内氛围融洽，异种娘社会化适应口碑小幅提升',
    },
    outline:
      '【视角要求】先写园区餐厅里吕青青与另一只平时有点怕她的猫娘（或园区其他异种娘）之间的互动，{{user}}暂不介入。' +
      '起因是那只猫娘在厨房够不到高处的零食罐，吕青青路过时冷着脸顺手替她拿下来，对方受宠若惊分了她半包鱼干。' +
      '两只猫居然靠在窗台边安静地一块儿啃完了，气氛莫名融洽起来。{{user}}在故事末尾路过时，正好看见平日里一见面就炸毛的两只猫难得挨着晒太阳的结果。',
  },
  {
    id: 'bond_grooming_nap',
    category: '关系变好',
    title: '午后大厅的意外合群',
    fameReward: {
      min: 3,
      max: 7,
      publicEffect: 'mild',
      reason: '园区日常安稳和睦，照护口碑小幅上升',
    },
    outline:
      '【视角要求】全程先聚焦园区1F办公区休息处的异种娘们，{{user}}在末尾才推门回来看到结果。' +
      '午后空调检修短暂停了一会儿，几只异种娘热得无精打采，吕青青嘴上嫌吵却默默把最凉快的瓷砖地和风扇位让出一半，还顺手帮旁边打瞌睡的小猫娘挡住刺眼阳光。' +
      '等{{user}}办完事回来时，看见原本各占山头的几只猫娘竟凑成一团打盹，关系明显热络了许多。',
  },

  // --- 2. 异种娘之间关系变差 / 吵架（需要 {{user}} 出面协调） ---
  {
    id: 'conflict_territory',
    category: '关系变差',
    title: '沙发黄金位的领地风波',
    outline:
      '园区里一只新来的/好胜的猫娘趁吕青青不在，霸占了1F办公区离{{user}}常坐位置最近的抱枕并留了气味。' +
      '吕青青回来后当场压平耳朵、尾巴炸开，双方互相哈气对峙、火药味十足，眼看就要动手把休息区掀翻。' +
      '其余猫娘不敢劝架，局面僵持不下，结尾留出明确口子等待{{user}}出面协调偏心或定规矩。',
  },
  {
    id: 'conflict_laundry',
    category: '关系变差',
    title: '外套上的陌生猫毛',
    outline:
      '有只猫娘不小心把{{user}}搭在椅背上的外套碰掉，手忙脚乱拍灰时蹭了一身别的猫毛，恰好被路过的吕青青撞见。' +
      '吕青青误以为对方故意抢主人的气味，冷脸质问把对方吓得委屈炸毛，两只猫闹得不可开交、互不理睬，连晚饭都分开吃。' +
      '需要{{user}}弄清误会并出面安抚调停。',
  },

  // --- 3. 面对现代物品产生的惊奇/困惑 ---
  {
    id: 'modern_robot_vacuum',
    category: '现代物品惊奇',
    title: '会自己跑的圆盘怪物',
    outline:
      '园区新添了一台扫地机器人，启动后嗡嗡转着圈满地跑。吕青青和几只猫娘如临大敌，把这台会自己避障的圆盘当成入侵领地的铁壳精怪，' +
      '排成一排蹲在沙发上紧盯它的走位，吕青青甚至做好了随时冲上去一肘拍扁它的架势。' +
      '描写她们对现代家电一本正经的离谱猜测与猫科本能反应，{{user}}在末尾登场收拾残局或科普。',
  },
  {
    id: 'modern_vending_machine',
    category: '现代物品惊奇',
    title: '自动售货机的奇迹',
    outline:
      '园区1F休息走廊新装了一台冷饮自动售货机。{{user}}带着吕青青试用这台“拍下卡就会咚一声吐出冰饮料的铁箱子”——' +
      '按键亮灯、机械臂挪动、罐子滚落出来的声响每一步都让她冰蓝的眼睛微微发亮，甚至一本正经怀疑铁箱里面是不是蹲着只负责递东西的小精怪，还差点对机器点点头道谢。' +
      '轻松温馨的小品，写出她面对现代造物时的反差萌与{{user}}的自然互动。',
  },
  {
    id: 'modern_first_message',
    category: '现代物品惊奇',
    title: '第一条手机消息',
    outline:
      '{{user}}给吕青青配了手机并教她用聊天软件。当晚她躲在房间里对着输入框纠结了半天，手指戳屏幕又重又笨拙，删了又写、错字连篇还乱点了个离谱表情包，' +
      '终于鼓起勇气给{{user}}发出了人生第一条消息。写出消息原文、{{user}}看到手机震动后的反应，以及她躲在门后竖着猫耳偷听动静的可爱模样。',
  },
  {
    id: 'modern_supply_unboxing',
    category: '现代物品惊奇',
    title: '补给车的大采购开箱',
    fameReward: {
      min: 4,
      max: 8,
      publicEffect: 'mild',
      reason: '园区舍得采购丰盛生鲜物资的好名声顺着配送圈传开',
    },
    outline:
      '园区每周一次的无人补给车送来几大箱生活与生鲜采购物资，摆满了1F餐厅长桌。琳琅满目的冷冻鲜鱼、果冻甜品和零食罐对吕青青来说全是新大陆——' +
      '她盯着生鲜箱挪不动步、尾巴不受控地轻轻甩动，还偷偷往自己怀里多塞了两包小鱼干。' +
      '写出{{user}}的纵容互动，以及她把长长的物资清单当成战利品收进口袋的小细节。',
  },
  {
    id: 'modern_phone_video',
    category: '现代物品惊奇',
    title: '方块里传来的猫叫声',
    outline:
      '办公区平板或手机不小心外放了一段猫咪叫声的短视频。几只猫娘围着发光的薄玻璃板团团转，甚至绕到屏幕背面找“藏在里面的猫”，' +
      '吕青青冷着脸戳了戳屏幕，发现摸不到毛又气又困惑，怀疑人类发明了什么装魂法器。' +
      '自然写出猫娘们被现代科技唬住的反差萌，留给{{user}}结尾互动。',
  },
  {
    id: 'modern_microwave',
    category: '现代物品惊奇',
    title: '叮一声变热的魔法铁箱',
    outline:
      '一只猫娘在餐厅看着冷饭放进微波炉转几圈、“叮”一声就冒出热气，惊奇得眼睛发亮，拉着吕青青凑在玻璃门前研究里面的盘子为什么自己转。' +
      '她们正嘀咕能不能把冻硬的小鱼干或者湿毛巾也塞进去“施法”，差点把带锡纸的包装一起放进去，正好被刚进餐厅的{{user}}撞见。',
  },

  // --- 4. 猫娘闯祸（打碎东西/手忙脚乱善后） ---
  {
    id: 'trouble_broken_mug',
    category: '猫娘闯祸',
    title: '碎掉的青花茶杯',
    outline:
      '一只猫娘（或吕青青追逗猫棒/伸懒腰没收住力气）不小心把桌上{{user}}常用的茶杯扫到地上摔得粉碎。' +
      '闯祸后猫耳啪地压成飞机耳，生怕挨骂或被讨厌，手忙脚乱想把瓷片藏起来又笨手笨脚差点划到手，旁边别的猫娘帮忙打掩护反而越帮越忙。' +
      '等{{user}}听到动静走过来时，现场一片欲盖弥彰的尴尬，等待{{user}}处理。',
  },
  {
    id: 'trouble_spilled_noodles',
    category: '猫娘闯祸',
    title: '失手打翻的拌面酱罐',
    outline:
      '猫娘们嘴馋提前溜进餐厅偷看晚饭准备的拌面酱，结果爪子一滑把酱料罐碰翻，浓郁的酱汁泼了一桌还沾到了猫爪和裙角上。' +
      '为了销毁证据，闯祸的猫娘一边偷舔爪子上的酱一边拿抹布越擦越花，彻底暴露了作案现场。{{user}}推门而入时正撞上这副惨状。',
  },

  // --- 5. 温馨日常 ---
  {
    id: 'daily_night_guard',
    category: '温馨日常',
    title: '深夜门口的守望',
    outline:
      '凌晨{{user}}在2F老板卧室起夜推开门，发现吕青青正抱膝靠在房门口的地板上打盹，猫耳却还警觉地立着——不知道守了多久。' +
      '被发现后她嘴硬找借口（“顺手路过”“门口地板凉快”），死活不承认是放心不下主人，等着{{user}}戳破她的小心思并把她拎回屋里。',
  },
  {
    id: 'daily_rain_umbrella',
    category: '温馨日常',
    title: '园区雨廊共伞',
    outline:
      '园区突降暴雨，{{user}}和吕青青穿过露天中庭往主楼走，手里只有一把伞，两个人挤在伞下并肩前行。' +
      '写出猫娘讨厌淋雨的细节（耳朵沾到水珠抖一抖、轻轻甩水、怕淋湿悄悄往{{user}}身边挤、手指攥住衣角），结尾回到暖和的室内擦头发喝热饮。',
  },

  // --- 6. 新异种娘押送入园（调用通用哺乳动物抽卡池） ---
  {
    id: 'intake_new_heteromorph',
    category: '新人入园',
    title: '政府押送新异种娘入园',
    fameReward: {
      min: 12,
      max: 20,
      publicEffect: 'moderate',
      reason: '政府部门再度委派接收难驯异种娘，园区业内背书明显增强',
    },
    outline:
      '政府武装押送队突然送来一名新移交的危险/难驯异种娘，五花大绑带进了园区大厅或地下训练场交接。' +
      '请先写出交接时的紧张与反差气氛，让这位新异种娘鲜活亮相，并在结尾留出空间让{{user}}决定是立刻派人上斗兽场按服还是直接送进B1调教室观察。',
  },
];

// Wu Tiantian event pool (merged at equal weight with COMMON_EVENT_POOL strictly after 吴恬恬.已入园 === true).
export const WUTIANTIAN_EVENT_POOL: CommonEvent[] = [
  // --- 0. 真胃病发作 · 突然清减与讨亲亲（仅在已养出肉感后触发，强制落点异种娘宿舍） ---
  {
    id: 'wtt_daily_stomach_relapse',
    category: '温馨日常',
    title: '被窝里瘦了一圈的小病猫',
    forcedLocation: '异种娘宿舍',
    forcedTimeSlot: '夜晚',
    wttNutritionDelta: -25,
    wttNutritionReason: '换季受凉真胃病发作，连日肠胃虚耗导致体重明显清减',
    wttStomachRelapse: true,
    isEligible: ctx => {
      if (!ctx.wutiantianJoined) return false;
      const stage = ctx.wutiantianStage ?? '初始';
      const nut = ctx.wutiantianNutrition ?? 20;
      return (stage === '纤细' && nut >= 65) || stage === '匀称' || stage === '丰满' || stage === '超重';
    },
    outline:
      '【反差细节】平时装胃疼争宠时吴恬恬会主动往怀里挤，可真正胃病发作时，她反而因为害怕像从前那样被嫌弃「病秧子太麻烦」，一声不吭躲回2F异种娘宿舍自己忍着。' +
      '换季受凉加上连日肠胃虚耗，吴恬恬的老胃病真的犯了，连晚饭都没去餐厅露面。等{{user}}察觉不对劲、推开异种娘宿舍房门找过去时，只见房间里没开大灯，鼓起小小一团的被窝里传来压抑的细碎轻哼。' +
      '{{user}}走近掀开被角将她抱起来时，掌心清晰地触到一阵让人心疼的落差——明明前阵子才好不容易把她喂养得圆润了些，可这几天的胃痛消耗竟让她肉眼可见地瘦了一大圈：宽松的白色睡裙空荡荡地挂在肩头，手腕细得一握就合拢，连原本软乎乎的小脸颊都清减下去，衬得那双泛着水雾的浅蓝圆眼越发大而可怜（正文中严禁出现具体斤数或体重数字，用衣领变松、锁骨与腰肢变薄的手感呈现）。' +
      '被{{user}}抓包后，额角冒着细汗的恬恬委屈得银白猫耳贴在发间，小手攥紧{{user}}的衣襟把微凉的脸蛋贴上来，一边怕被嫌麻烦地小声道歉，一边又脆弱又黏人地仰起泛白的小嘴唇，软绵绵讨要{{user}}亲亲她的额头和嘴角，哑着嗓子撒娇说「药太苦了没用……{{user}}亲亲恬恬、再帮恬恬捂着胃，恬恬才能好起来……」，留出充足空间让{{user}}心疼地哄她、亲吻安抚并贴手暖胃。',
  },

  // --- 1. 关系变好（主角不参与过程，末尾推门撞见结果） ---
  {
    id: 'wtt_bond_tail_tease',
    category: '关系变好',
    title: '被当成逗猫棒的蓬松银尾',
    fameReward: {
      min: 3,
      max: 7,
      publicEffect: 'mild',
      reason: '园内两只招牌猫娘相处融洽的趣闻在熟客间传开',
    },
    outline:
      '【视角要求】先聚焦园区1F办公区软垫旁，{{user}}暂不介入，直到故事末尾推门回来才撞见结果。' +
      '午后吴恬恬吃饱犯困，趴在软垫上一边看童话绘本，身后那条毛发厚实的银白渐变大尾巴无意识地一晃一晃。' +
      '路过的吕青青本想冷着脸巡视领地，视线却死死黏在了那截晃来晃去的蓬松尾尖上，猫科狩猎本能逐渐压过理智，忍不住伸手扑按了一下。' +
      '吴恬恬回头看清是青青，没生气也没躲，只客气轻声说了句「青青姐要是喜欢，轻一点玩也没关系的，别弄乱人家的裙子就好」，随后竟真的慢悠悠晃着尾巴陪这位冷面大姐头玩了半下午。' +
      '等{{user}}忙完推门进来时，正好撞见吕青青蹲在垫子边一脸严肃扑尾巴、两只猫气氛微妙融洽的画面。',
  },
  {
    id: 'wtt_bond_kitchen_soup',
    category: '关系变好',
    title: '深夜小灶的半碗热奶汤',
    fameReward: {
      min: 3,
      max: 7,
      publicEffect: 'mild',
      reason: '园区夜间照护周到，异种娘安心定居的口碑小幅上升',
    },
    wttNutritionDelta: 8,
    wttNutritionReason: '深夜在餐厅小灶喝了温热好消化的养胃奶汤',
    outline:
      '【视角要求】先聚焦夜间1F餐厅小厨房，{{user}}暂不介入，在末尾下楼找水喝时撞见结果。' +
      '园区里一只刚来不久、还不习惯环境的猫娘半夜饿醒溜进厨房，对着冷柜发呆不敢乱翻。恰好下楼温养胃甜汤的吴恬恬遇见了她；' +
      '虽然恬恬嘴上依旧清冷客气地自称「人家」、表示只是顺手多热了一小盅，却默默把温热好消化的奶汤分了对方半碗，毕竟挨过饿的她最看不得别人半夜饿肚子。' +
      '等{{user}}下楼时，正好看见一大一小两只猫娘隔着餐桌安静捧着热碗小口喝汤的温馨一幕。',
  },

  // --- 2. 关系变差（争宠/暗流修罗场，留口子等 {{user}} 出面端水） ---
  {
    id: 'wtt_conflict_greentea_stomach',
    category: '关系变差',
    title: '恰到好处的微风与胃疼',
    outline:
      '{{user}}正在1F办公区夸奖另一只表现不错的异种娘（或吕青青），顺手摸了摸对方的头。' +
      '一直安静坐在不远处的吴恬恬见状放下茶杯走了过来，先顶着一脸无辜的浅蓝圆眼温声向对方道歉：「对不起打扰姐姐了，不用管人家，{{user}}先陪她说完也没关系的……」' +
      '话音未落，她银白猫耳耷拉成八字，小手按住胃口软绵绵往{{user}}怀里一靠，小声说走廊吹了风、胃突然有点发凉站不住，只想借{{user}}的手心捂一下下。' +
      '被硬生生挤开并打断摸头的另一只异种娘看得气鼓鼓却又挑不出她半点错处，而埋在{{user}}胸口装虚弱的恬恬身后银白猫尾正悄悄翘起晃动，急需{{user}}出面端水安抚两边。',
  },
  {
    id: 'wtt_conflict_secret_lesson',
    category: '关系变差',
    title: '茶水间拐角后的低头刺头',
    fameReward: {
      min: 4,
      max: 8,
      publicEffect: 'mild',
      reason: '园区刚入园的刺头迅速服管，外界纷纷称赞园长御下有方',
    },
    wttNutritionDelta: -8,
    wttNutritionReason: '背着主人在走廊拐角私下压制挑衅刺头，消耗了一点体力',
    outline:
      '园区里一只脾气暴躁的新异种娘因不服管教，在走廊当众冲{{user}}龇牙哈气；当时的吴恬恬立刻怕生似的缩进{{user}}怀里小声说害怕。' +
      '可没过多久，恬恬借口去餐厅拿温水让{{user}}先回办公室等她，独自折返。' +
      '等{{user}}觉得时间有点久、寻去茶水间走廊拐角查看时，只见刚才还凶神恶煞的刺头异种娘正脸色发白地贴墙站着、连大气都不敢喘，一看见恬恬的眼神就本能缩脖子；' +
      '而吴恬恬正慢条斯理理好宽松的米色针织袖口，转头看见{{user}}，瞬间收起全部冷意，迈着小碎步扑过来甜甜自称「恬恬」撒娇讨抱，对刚才拐角里发生了什么既不承认也不解释，留给{{user}}追问或观察。',
  },

  // --- 3. 现代物品惊奇（围绕怕冷/贪吃温热美食的专属反差） ---
  {
    id: 'wtt_modern_rice_cooker',
    category: '现代物品惊奇',
    title: '二十四小时不冷的魔法白锅',
    wttNutritionDelta: 8,
    wttNutritionReason: '在餐厅守着保温电饭煲又多盛了一小碗温热山药鱼片粥',
    outline:
      '以前总被迫吃冰冷硬窝窝头的吴恬恬，在1F餐厅第一次发现恒温电饭煲与智能炖盅的「保温功能」——明明早上煮好的山药鱼片粥，到了下午掀开盖子竟然还是冒着热气、软糯滚烫的。' +
      '她蹲在吧台边双手托腮盯了保温指示灯足足半小时，湿漉漉的浅蓝圆眼满是震撼；等{{user}}走进餐厅时，她认真拉住{{user}}的衣袖小声分享自己的猜想，怀疑锅底是不是住着一只不睡觉帮主人看火的火系小精灵，并眼巴巴暗示既然粥还热着能不能再盛一小碗。',
  },
  {
    id: 'wtt_modern_hand_warmer',
    category: '现代物品惊奇',
    title: '掌心里的恒温小暖炉',
    wttNutritionDelta: 5,
    wttNutritionReason: '暖手宝护住娇弱肠胃，减少了受凉带来的养分消耗',
    outline:
      '天气微凉，{{user}}塞给吴恬恬一只充电式毛绒暖手宝让她捂胃。恬恬捧着这个没有火苗也不会变冷、摸起来还软乎乎发热的小东西惊奇不已，先是小心翼翼贴在耳尖试温度，接着塞进宽松开衫里贴住小腹，舒服得银白猫耳轻轻颤动。' +
      '可捂着捂着，她突然停下来仰起脸望着{{user}}，小声带点小茶味地发愁：「虽然这个小团子很暖和……但如果恬恬一直用它，{{user}}是不是以后就不亲手帮恬恬揉胃了呀？」说着便想把暖手宝退回来换主人的手。',
  },

  // --- 4. 猫娘闯祸（贪吃长肉 + 半途讨夸闯祸现场） ---
  {
    id: 'wtt_trouble_midnight_pastry',
    category: '猫娘闯祸',
    title: '鼓囊囊的腮帮与半盒奶油泡芙',
    wttNutritionDelta: 15,
    wttNutritionReason: '深夜溜进餐厅偷吃了半盒热烤奶香奶油泡芙',
    outline:
      '深夜{{user}}路过1F餐厅，听见冰箱门轻轻合上的细响。推门一看，白天在别人面前清冷如高岭银雪的吴恬恬正穿着宽松睡裙蹲在流理台边，偷吃{{user}}留作明天下午茶的热烤奶香泡芙。' +
      '被抓包时她两边脸颊塞得鼓鼓囊囊像只藏食的小仓鼠，嘴角还沾着一抹白奶油；见躲不过去，她非但不跑，反而端着剩下一半的盒子仰头眼巴巴瞅着{{user}}，含糊不清地小声辩解「恬恬看它快凉了才好心帮它保温的……而且恬恬留了一半没吃完，{{user}}不夸夸恬恬忍住了吗？」，等着{{user}}上前擦嘴或处置。',
  },
  {
    id: 'wtt_trouble_plate_praise',
    category: '猫娘闯祸',
    title: '摆盘到一半的转身惨案',
    outline:
      '晚饭前吴恬恬自告奋勇在1F餐厅帮{{user}}摆碗筷，动作笨拙却格外认真。可她刚把三只汤碗排整齐，老毛病就犯了——手里还端着装着温牛奶的杯子，人就迫不及待停下动作扭过头，微垂的浅蓝圆眼亮晶晶盯着{{user}}讨表扬：「{{user}}快看，恬恬摆得整不整齐——」' +
      '结果光顾着回头等夸没看手底下，杯口一歪，温牛奶哗啦洒了一桌还溅湿了她自己的白裙摆。银白猫耳瞬间啪地耷拉成八字，她举着空了一半的杯子站在原地眼眶微红，手足无措地等{{user}}过来救场。',
  },

  // --- 5. 温馨日常（高反差萌点日常） ---
  {
    id: 'wtt_daily_thunder_sleep',
    category: '温馨日常',
    title: '毫无包袱的午睡雷霆睡姿',
    wttNutritionDelta: 8,
    wttNutritionReason: '吃饱喝足钻进主卧大睡了一觉，肠胃暖和吸收顺畅',
    outline:
      '午后{{user}}回2F老板卧室拿文件，推门发现吃饱喝足的吴恬恬不知何时溜上了自己的大床睡着了。' +
      '平时在外人面前端庄清冷得像小公主的她，此刻毫无防备地横斜在被窝中央——脑袋埋在床尾软毯里，两条白丝长腿毫无章法地搭在枕头上，宽松的棉质连衣裙睡得卷到了腰际，露出一截随着呼吸一鼓一瘪、软乎乎的温热小肚皮，嘴角甚至还挂着一点晶莹湿意。' +
      '{{user}}走近床边时她迷迷糊糊半睁开眼，看清是主人后非但没害羞整理衣服，反而软绵绵张开双臂打了个小哈欠，黏糊糊撒娇要{{user}}躺下来陪睡。',
  },
  {
    id: 'wtt_daily_tight_cardigan',
    category: '温馨日常',
    title: '扣不上的第三颗开衫纽扣',
    fameReward: {
      min: 3,
      max: 7,
      publicEffect: 'mild',
      reason: '园区将瘦弱病猫精心养得白白润润的照护水准在邻里圈口口相传',
    },
    isEligible: ctx => ctx.wutiantianJoined === true && (ctx.wutiantianStage ?? '初始') !== '初始',
    outline:
      '傍晚换衣服准备出门散步时，吴恬恬在2F异种娘宿舍镜子前磨蹭了半天没出来。{{user}}敲门进去一看，发现她正低头揪着米色针织开衫和内搭连衣裙的腰身发呆——被{{user}}精心喂养的这段日子里她吸收得太好，原本空荡荡的衣服如今被衬得饱满紧致，连脸颊都养出了软糯好捏的肉感（注意严格结合当前已结算养分阶段描写体态，正文中严禁出现任何具体斤数或体重数字）。' +
      '见{{user}}进来，她耳朵羞得往后贴，既有点怕自己吃太多变圆了被笑话，又悄悄抓起{{user}}的手贴在自己软乎乎的脸颊上小声确认：「{{user}}……恬恬是不是比刚来的时候好抱一点点了？不许嫌恬恬吃得多哦……」',
  },
];

// Exclusive event for Lvqingqing: reporter interview ear-petting contrast.
function buildLvqingqingReporterOutline(stage: HeroineStage): string {
  const commonLead =
    '【角色专属事件：记者回访采访】一位年轻随和的地方/融媒体记者慕名来园区采访，' +
    '听说曾经凶名在外、抓伤过前主人的黑猫娘吕青青如今在{{user}}照料下变得安稳乖巧，亲眼见到后惊叹不已，真心称赞{{user}}有本事。' +
    '聊到兴起时，记者像现实中见到超级可爱的猫咪一样，非常自然地微笑着伸手想轻轻摸一下吕青青的猫耳。' +
    '【硬性基调】全程自然、生活化、无任何情色暗示，重点写出记者单纯被猫娘真实反应狠狠萌到/震撼到的生动细节。\n';

  if (stage === '宠物期') {
    return (
      commonLead +
      '【当前阶段反应（低塑形度·宠物期：给摸）】吕青青怕闯祸给{{user}}惹麻烦，木着一张冷冰冰的冰蓝眼凶脸站着不动，任由记者轻轻摸了摸头和耳朵；' +
      '她的耳朵绝不主动竖起，反而微微压平忍耐，但毛茸茸的手感和“外表凶巴巴却超乖任撸”的反差把记者萌得心都要化了，忍不住连连夸赞她好乖。' +
      '记者一收手转身记录笔记，青青立刻委屈巴巴蹭回{{user}}身边，急切地把刚才被碰过的那侧耳朵往{{user}}掌心里塞，小声讨摸要把外人的味道盖掉。'
    );
  }
  if (stage === '暧昧期') {
    return (
      commonLead +
      '【当前阶段反应（低塑形度·暧昧期：勉强给摸）】记者伸手轻抚她猫耳时，青青还没学会直接翻脸，但浑身绷得像块硬木头，' +
      '一边下意识微微往后缩，一边拿湿漉漉的冰蓝眼睛可怜巴巴地往{{user}}那边偷瞄求助；' +
      '记者被她这副“虽然忍着给摸但满眼都在找主人”的大号粘人猫反应萌得不行，笑叹她眼里真的只有{{user}}。' +
      '一脱身，青青就飞快跑回{{user}}面前把口袋里的小零食塞过来，低头拿脑袋顶上{{user}}掌心，要{{user}}用力摸回来把外人味道全擦掉。'
    );
  }
  if (stage === '恋爱期') {
    return (
      commonLead +
      '【当前阶段反应（高塑形度·恋爱期：绝不给摸）】与从前截然不同，记者的手刚伸过来，吕青青连半秒都不忍，干脆利落地后退半步、猫耳压平，指尖冷冷弹出一截寒光，' +
      '护主又护食地冷声拒绝，明确表示自己的耳朵和身子只属于{{user}}一个人，外人别碰。' +
      '记者被这股冷冽凌厉的气场吓得一愣，可下一秒就看见青青转头凑回{{user}}身边，冰蓝眼眸瞬间软下来、主动把黑猫耳塞进{{user}}手心底下蹭着讨摸，' +
      '强烈的双标对比让记者又惊又叹，彻底体会到这只凶猛猫娘如今只认{{user}}一个人的专属感，给{{user}}带来满满的成就与优越感。'
    );
  }
  return (
    commonLead +
    '【当前阶段反应（高塑形度·妻子期：绝不给摸）】记者自然伸手想摸耳时，吕青青连眼神都懒得给外人，从容而干脆地侧身避开，' +
    '语气平静却不容置疑地亮明身份——自己是有老公的人，除了{{user}}谁也别想碰她一根头发。' +
    '说完她当着记者的面自然挽住{{user}}的胳膊，把猫耳贴着{{user}}肩膀亲昵蹭了蹭、尾巴悄悄卷住{{user}}手指，宣示主权的同时又软糯得像只只对老公撒娇的大猫。' +
    '记者先是被冷面猫老大的威压镇住，随即又被她对{{user}}的极致双标甜到说不出话，对{{user}}佩服得五体投地，让{{user}}切实感受到“我的猫娘彻底只属于我一人”的满足与优越感。'
  );
}

export function pickAdvanceEvent(
  ctx: AdvanceContext,
  history: AdvanceHistory,
  rng: () => number = Math.random,
) {
  const nextDay = ctx.day + 5;
  const nextSlot: TimeSlot = rng() < 0.5 ? '中午' : '黄昏';
  const rosterObj = ctx.roster ?? {};
  const rosterCount = ctx.rosterCount ?? Object.keys(rosterObj).length;
  const isEarly = ctx.shaping < 180;
  const slotKey = isEarly ? 'lqq_reporter_early' : 'lqq_reporter_late';
  const canTriggerExclusive = !history.exclusiveTriggered[slotKey];

  const nextHistory: AdvanceHistory = {
    exclusiveTriggered: { ...history.exclusiveTriggered },
    recentCommonIds: [...history.recentCommonIds],
  };

  let eventId = '';
  let eventTitle = '';
  let eventType = '';
  let eventOutline = '';
  let isExclusive = false;
  let rolledNewcomer: RolledHeteromorph | undefined;
  let rewardRange: FameRewardRange | undefined;
  let pickedCommon: CommonEvent | undefined;

  if (canTriggerExclusive && rng() < EXCLUSIVE_WEIGHT) {
    isExclusive = true;
    eventId = slotKey;
    nextHistory.exclusiveTriggered[slotKey] = true;
    eventTitle = isEarly ? '记者回访采访（前期）' : '记者回访采访（后期）';
    eventType = '吕青青专属事件';
    eventOutline = buildLvqingqingReporterOutline(ctx.stage);
    rewardRange = isEarly ? REPORTER_EARLY_FAME_REWARD : REPORTER_LATE_FAME_REWARD;
  } else {
    const canIntake = rosterCount < ROSTER_SOFT_CAP;
    const baseEligible = canIntake
      ? COMMON_EVENT_POOL
      : COMMON_EVENT_POOL.filter(e => e.id !== 'intake_new_heteromorph');
    const wttEligible = ctx.wutiantianJoined
      ? WUTIANTIAN_EVENT_POOL.filter(e => (e.isEligible ? e.isEligible(ctx) : true))
      : [];
    const eligible = [...baseEligible, ...wttEligible];
    const candidates = eligible.filter(e => !history.recentCommonIds.includes(e.id));
    const pool = candidates.length > 0 ? candidates : eligible;
    const picked = pool[Math.floor(rng() * pool.length)];
    pickedCommon = picked;

    eventId = picked.id;
    nextHistory.recentCommonIds = [...nextHistory.recentCommonIds, picked.id].slice(-RECENT_COMMON_WINDOW);
    eventTitle = picked.title;
    eventType = picked.id.startsWith('wtt_')
      ? `吴恬恬日常事件·${picked.category}`
      : `公共事件·${picked.category}`;
    eventOutline = picked.outline;
    rewardRange = picked.fameReward;

    if (picked.id === 'intake_new_heteromorph') {
      rolledNewcomer = rollHeteromorphSpec(rng);
      eventOutline = `${picked.outline}\n${formatHeteromorphPromptBrief(rolledNewcomer)}`;
    }
  }

  const finalSlot: TimeSlot = pickedCommon?.forcedTimeSlot ?? nextSlot;
  const forcedLocation = pickedCommon?.forcedLocation;
  const wttNutritionDelta = pickedCommon?.wttNutritionDelta;
  const wttStomachRelapse = pickedCommon?.wttStomachRelapse === true;

  let fameBonus: AdvanceFameBonus | undefined;
  if (rewardRange) {
    const rolledGain = rollFameReward(rewardRange, rng);
    if (rolledGain > 0) {
      fameBonus = {
        id: `event:${eventId}:d${nextDay}`,
        title: eventTitle,
        reason: rewardRange.reason,
        gain: rolledGain,
        publicEffect: rewardRange.publicEffect,
      };
    }
  }

  const rolledLocation: CompanyLocation = pickLvqingqingLocation(ctx.stage, finalSlot, rng);
  const rolledWttLocation: CompanyLocation | undefined = ctx.wutiantianJoined
    ? (forcedLocation ?? pickWutiantianLocation(finalSlot, rng))
    : undefined;
  const rolledNpcLocations: Record<string, CompanyLocation> = {};
  const npcMoveNotes: string[] = [];
  for (const [name, member] of Object.entries(rosterObj)) {
    if (member.位置 === '调教室') {
      rolledNpcLocations[name] = '调教室';
      npcMoveNotes.push(`${name}仍在「调教室」（待调教）`);
    } else {
      const nextNpcLoc = pickNpcLocation(finalSlot, rng);
      rolledNpcLocations[name] = nextNpcLoc;
      npcMoveNotes.push(`${name}→「${nextNpcLoc}」`);
    }
  }
  const wttScheduleSummary = rolledWttLocation
    ? `；吴恬恬本轮日常活动于「${rolledWttLocation}」（当前已结算阶段：${ctx.wutiantianStage ?? '初始'}）`
    : '';
  const npcScheduleSummary =
    npcMoveNotes.length > 0 ? `；园区其他名册异种娘动向参考：${npcMoveNotes.join('、')}` : '';

  const forcedLocationLine = forcedLocation
    ? `【强制落点】本事件固定发生于「${forcedLocation}」，请务必在本回合变量更新中将「吴恬恬.位置」与「系统.玩家位置」均更新为「${forcedLocation}」、「吴恬恬.在场」更新为 true${wttStomachRelapse ? '、「吴恬恬.情绪」更新为「委屈」' : ''}。`
    : '';

  const nutritionLine =
    ctx.wutiantianJoined && typeof wttNutritionDelta === 'number' && wttNutritionDelta !== 0
      ? wttStomachRelapse
        ? `【胃病发作消耗】本事件因真胃病虚耗，请在本回合变量更新中对「吴恬恬.养分值」执行 delta ${wttNutritionDelta}（原因：${pickedCommon?.wttNutritionReason ?? '胃病虚耗'}）；后台将按病期清减自动重算体态阶段，正文中严禁出现具体体重或斤数数字。`
        : `【吴恬恬养分变动】本事件请在本回合变量更新中对「吴恬恬.养分值」执行 delta ${wttNutritionDelta > 0 ? `+${wttNutritionDelta}` : wttNutritionDelta}（原因：${pickedCommon?.wttNutritionReason ?? '日常饮食或体力变动'}）。`
      : '';

  const fameEchoLine = fameBonus
    ? `【社会反响参考】本事件带来额外园区口碑加成（排名提升 +${fameBonus.gain} 名：${fameBonus.reason}），可在剧情末尾自然带出一两句外界好评或反响（勿直接念出数字）。`
    : '';

  const wttPersonaSummary = ctx.wutiantianJoined
    ? `；吴恬恬当前已结算阶段为${ctx.wutiantianStage ?? '初始'}（养分值${ctx.wutiantianNutrition ?? 20}/200，正文中严禁直接报出具体体重数字）`
    : '';

  const prompt = [
    '<TimeAdvanceEvent>',
    `[时间推进] 距上次互动已过去5天，当前时间来到第${nextDay}天·${finalSlot}（请务必将变量「系统.天数」更新为${nextDay}、「系统.时段」更新为「${finalSlot}」）。`,
    `请先用2-3句话自然过渡这5天的园区日常，再严格围绕以下随机事件大纲展开剧情：`,
    `【${eventType}｜${eventTitle}】`,
    eventOutline,
    `【园区动向刷新】经过这5天，吕青青本轮按阶段日常倾向自然活动于「${rolledLocation}」${wttScheduleSummary}${npcScheduleSummary}（若上方事件本身明确发生在其他具体地点，以事件实际落点为准）；请务必在本回合变量更新中，按正文结束时的实际场景同步更新「吕青青.位置」、「吕青青.在场」${rolledWttLocation ? '、「吴恬恬.位置」、「吴恬恬.在场」' : ''}、「系统.玩家位置」及对应名册成员位置。`,
    ...(forcedLocationLine ? [forcedLocationLine] : []),
    ...(nutritionLine ? [nutritionLine] : []),
    ...(fameEchoLine ? [fameEchoLine] : []),
    `要求：紧扣人物当前阶段人设（吕青青当前为${ctx.stage}，塑形度${ctx.shaping}${wttPersonaSummary}），结尾自然留出给{{user}}介入或回应的空间。`,
    '</TimeAdvanceEvent>',
  ].join('\n');

  const involvesLvqingqing = isExclusive || eventOutline.includes('吕青青');
  const involvesWutiantian = eventId.startsWith('wtt_') || eventOutline.includes('吴恬恬');

  return {
    prompt,
    nextHistory,
    eventId,
    eventTitle,
    isExclusive,
    involvesLvqingqing,
    involvesWutiantian,
    nextDay,
    nextSlot: finalSlot,
    rolledLocation,
    rolledWttLocation,
    rolledNpcLocations,
    rolledNewcomer,
    fameBonus,
    wttNutritionDelta,
    forcedLocation,
  };
}
