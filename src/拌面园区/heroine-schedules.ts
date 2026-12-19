import type { CompanyLocation, TimeSlot } from './schema';

export type ScheduledHeroineId = '吕青青' | '吴恬恬' | '谭丧丧';

export interface HeroineScheduleActivity {
  id: string;
  title: string;
  targetRoom: CompanyLocation;
  weight: number;
  summary: string;
}

export type HeroineTimeScheduleMap = Record<TimeSlot, readonly HeroineScheduleActivity[]>;

/**
 * Weighted autonomous life schedules for all 3 core heroines across 4 time slots
 * (上午 / 中午 / 黄昏 / 夜晚).
 *
 * Each activity represents a vivid personal plan ("cats have their own lives too"):
 * gym training, reading, sunbathing, catgirl tea parties, cakes, hanging out, etc.
 * They NEVER silently walk out on their own — they naturally ask {{user}} if they can go,
 * and {{user}} can freely let them go enjoy themselves or insist they stay.
 */
export const HEROINE_SCHEDULES: Record<ScheduledHeroineId, HeroineTimeScheduleMap> = {
  吕青青: {
    上午: [
      {
        id: 'lqq_am_gym',
        title: '去健身训练区晨练沙袋与体能',
        targetRoom: '训练场/斗兽场',
        weight: 35,
        summary: '换上轻便背心去地下训练场热身出拳、练体能保持最佳状态',
      },
      {
        id: 'lqq_am_patrol',
        title: '巡视园区走廊顺便督促新人练功',
        targetRoom: '办公区',
        weight: 25,
        summary: '像往常一样去各层转一圈，顺手盯一下园区里其他异种娘老不老实',
      },
      {
        id: 'lqq_am_sunbathe',
        title: '在落地窗边晒清晨太阳擦军靴',
        targetRoom: '办公区',
        weight: 20,
        summary: '趁上午阳光正好，窝去一楼大落地窗软垫上晒暖毛发、擦亮靴子',
      },
      {
        id: 'lqq_am_read',
        title: '去休闲区翻两本现代格斗与猫咪画报',
        targetRoom: '办公区',
        weight: 20,
        summary: '找了个安静角落想看看地球的现代格斗图鉴和奇怪的新奇杂志',
      },
    ],
    中午: [
      {
        id: 'lqq_noon_noodles',
        title: '去餐厅抢刚出炉的招牌拌面和烤肉',
        targetRoom: '餐厅',
        weight: 35,
        summary: '饭点肚子饿得咕咕叫，想去餐厅把午饭吃个痛快顺便尝尝今日新菜',
      },
      {
        id: 'lqq_noon_nap',
        title: '和园区熟络的猫娘一起晒太阳午休',
        targetRoom: '办公区',
        weight: 25,
        summary: '吃完饭犯困，想找块晒得暖烘烘的软垫舒展尾巴眯一会儿',
      },
      {
        id: 'lqq_noon_spar',
        title: '去训练场带几只异种娘切磋防身步法',
        targetRoom: '训练场/斗兽场',
        weight: 20,
        summary: '之前答应过园区里几只好胜的小姑娘，中午有空去指点她们两招',
      },
      {
        id: 'lqq_noon_dessert',
        title: '溜去餐厅偷尝限量冰镇布丁与小蛋糕',
        targetRoom: '餐厅',
        weight: 20,
        summary: '听说厨房中午刚做好一批限量的奶油布丁，想顺路去抢一份垫肚子',
      },
    ],
    黄昏: [
      {
        id: 'lqq_dusk_gym',
        title: '去健身器材角做傍晚收尾拉伸训练',
        targetRoom: '训练场/斗兽场',
        weight: 30,
        summary: '趁晚饭前再去训练场练一组高强度踢腿与压腿拉伸，活动开筋骨',
      },
      {
        id: 'lqq_dusk_teaparty',
        title: '赴园区猫娘们的黄昏茶会顺便吃小蛋糕',
        targetRoom: '办公区',
        weight: 25,
        summary: '园区里几只熟络的猫娘约她一起喝下午茶、分食刚烤好的蜂蜜小蛋糕',
      },
      {
        id: 'lqq_dusk_shower',
        title: '回宿舍冲个热水澡吹干毛发换宽松居家服',
        targetRoom: '异种娘宿舍',
        weight: 25,
        summary: '折腾了一天有点黏糊糊的，想先回去冲个舒舒服服的温水澡换身衣服',
      },
      {
        id: 'lqq_dusk_kitchen',
        title: '去餐厅盯着备菜机器人顺便看晚饭菜单',
        targetRoom: '餐厅',
        weight: 20,
        summary: '嘴馋晚饭的红烧肉，想去餐厅厨房边转悠两圈顺便提前讨一口尝鲜',
      },
    ],
    夜晚: [
      {
        id: 'lqq_night_relax',
        title: '回房间窝着看会儿地球动作片放松放空',
        targetRoom: '异种娘宿舍',
        weight: 30,
        summary: '洗漱完想独自蜷在软毯上安静看会儿电影、给自己充充电',
      },
      {
        id: 'lqq_night_milk',
        title: '去餐厅热一小杯温牛奶和小鱼干当宵夜',
        targetRoom: '餐厅',
        weight: 25,
        summary: '夜里有点嘴馋，想去餐厅热杯甜甜的温牛奶配几根烤小鱼干',
      },
      {
        id: 'lqq_night_chat',
        title: '找园区姐妹聊会儿白天的趣事吹吹夜风',
        targetRoom: '办公区',
        weight: 25,
        summary: '和园区里聊得来的异种娘约好在窗边露台吹晚风闲聊一会儿',
      },
      {
        id: 'lqq_night_read',
        title: '在台灯下安静翻会儿书整理护具',
        targetRoom: '异种娘宿舍',
        weight: 20,
        summary: '想回屋把训练手套和日常装备收拾规整，顺手翻两页没看完的画册',
      },
    ],
  },

  吴恬恬: {
    上午: [
      {
        id: 'wtt_am_sunbook',
        title: '去落地窗软垫晒太阳翻童话绘本',
        targetRoom: '办公区',
        weight: 30,
        summary: '上午太阳最暖和，想捧着新借来的童话绘本去落地窗大软垫上晒得暖洋洋的',
      },
      {
        id: 'wtt_am_teaparty',
        title: '和园区温顺猫娘们约了早茶会拼小饼干',
        targetRoom: '办公区',
        weight: 25,
        summary: '昨天就和几只软萌的小猫娘约好，上午一起泡温热红茶、分吃黄油小饼干',
      },
      {
        id: 'wtt_am_medical',
        title: '去医疗室例行测胃部恢复顺便领温胃茶',
        targetRoom: '医疗室',
        weight: 25,
        summary: '该去做今天的轻度暖胃理疗了，顺便领一杯温温热热的甘草养胃茶喝',
      },
      {
        id: 'wtt_am_porridge',
        title: '去餐厅盯厨房慢熬的鲜鱼鸡茸粥',
        targetRoom: '餐厅',
        weight: 20,
        summary: '闻见楼下隐约飘来的米汤香味，忍不住想去餐厅看看早午加餐熬烂了没',
      },
    ],
    中午: [
      {
        id: 'wtt_noon_cake',
        title: '去餐厅吃热乎鱼茸粥和草莓奶油小蛋糕',
        targetRoom: '餐厅',
        weight: 35,
        summary: '中午小灶烤了软绵绵的草莓奶油小蛋糕，趁热去吃才不凉胃',
      },
      {
        id: 'wtt_noon_nap',
        title: '窝进阳光飘窗打个暖呼呼的午觉',
        targetRoom: '异种娘宿舍',
        weight: 30,
        summary: '吃饱了眼皮直打架，想抱着软枕头回太阳晒得到的床铺上小睡半个钟头',
      },
      {
        id: 'wtt_noon_dressup',
        title: '和园区姐妹聚在一起试戴新发卡和小裙子',
        targetRoom: '异种娘宿舍',
        weight: 20,
        summary: '约了小倩和几只爱美的小猫娘凑在宿舍镜子前互相编头发、挑蝴蝶结发饰',
      },
      {
        id: 'wtt_noon_read',
        title: '去休闲书角挑本美食绘本慢慢看',
        targetRoom: '办公区',
        weight: 15,
        summary: '想安静待一会儿，窝在沙发里翻地球的甜品图鉴挑明天想吃的点心',
      },
    ],
    黄昏: [
      {
        id: 'wtt_dusk_teaparty',
        title: '赴猫娘们的下午茶会吃抹茶小蛋糕',
        targetRoom: '办公区',
        weight: 35,
        summary: '和园区里相熟的猫娘约好了黄昏茶会，摆了一桌抹茶小蛋糕、泡芙和热甜奶',
      },
      {
        id: 'wtt_dusk_knit',
        title: '在夕阳大毛绒窝里慢悠悠织毛线球',
        targetRoom: '办公区',
        weight: 25,
        summary: '想趁夕阳柔暖躲进懒人毛绒大窝里，一边听轻音乐一边织小围巾玩',
      },
      {
        id: 'wtt_dusk_soup',
        title: '去餐厅提前热一盅养胃甜南瓜汤',
        targetRoom: '餐厅',
        weight: 25,
        summary: '傍晚起风有点凉，想去餐厅让厨房先热一盅绵软香甜的南瓜奶油汤暖身子',
      },
      {
        id: 'wtt_dusk_bath',
        title: '去泡个温热香氛泡泡浴暖暖手脚',
        targetRoom: '异种娘宿舍',
        weight: 15,
        summary: '手脚又有点发凉了，想回宿舍泡个香香软软的热水澡再把长发吹蓬松',
      },
    ],
    夜晚: [
      {
        id: 'wtt_night_story',
        title: '回宿舍抱紧小暖炉窝被窝看睡前童话书',
        targetRoom: '异种娘宿舍',
        weight: 35,
        summary: '夜里凉意重，想钻进捂热的被窝抱紧暖手宝看两章温柔童话准备睡觉',
      },
      {
        id: 'wtt_night_milk',
        title: '去餐厅小厨房温半杯蜂蜜热牛奶',
        targetRoom: '餐厅',
        weight: 25,
        summary: '睡前喝一小杯温热的蜂蜜甜奶最舒服，想去厨房自己慢慢温热喝掉',
      },
      {
        id: 'wtt_night_anime',
        title: '跟隔壁小猫娘凑一块看会儿轻松动画片',
        targetRoom: '异种娘宿舍',
        weight: 20,
        summary: '隔壁宿舍的小猫娘拉她一起看新更新的治愈番，打算看一集就回来睡',
      },
      {
        id: 'wtt_night_tea',
        title: '去医疗室顺手拿包助眠养胃花草茶',
        targetRoom: '医疗室',
        weight: 20,
        summary: '想去医疗室领一小包暖呼呼的洋甘菊助眠茶，晚上睡得更香',
      },
    ],
  },

  谭丧丧: {
    上午: [
      {
        id: 'tss_am_candy',
        title: '去办公区零食架淘新口味草莓棒棒糖顺便晒太阳',
        targetRoom: '办公区',
        weight: 30,
        summary: '听说上午零食架新补了限定草莓酸奶味棒棒糖，想抢先挑几根窝窗边滚两圈晒太阳',
      },
      {
        id: 'tss_am_brag',
        title: '找园区几只脾气好的小猫娘吹牛聊趣事',
        targetRoom: '办公区',
        weight: 25,
        summary: '约了几只爱听故事的软萌小猫娘蹲在软垫角，准备绘声绘色炫耀自己在喵星的“威风事迹”',
      },
      {
        id: 'tss_am_gym',
        title: '偷偷去健身训练区练两下踢腿拉伸',
        targetRoom: '训练场/斗兽场',
        weight: 25,
        summary: '心里还不服气青青那一脚飞踢，想趁上午人少偷偷去健身角压压腿、练两套花架子',
      },
      {
        id: 'tss_am_manga',
        title: '窝去图书角看地球的热血漫画与甜品杂志',
        targetRoom: '办公区',
        weight: 20,
        summary: '昨天翻到一半的地球漫画正到精彩处，心里痒痒想趁上午把下卷看完',
      },
    ],
    中午: [
      {
        id: 'tss_noon_pudding',
        title: '冲去餐厅抢刚出炉的牛奶炖蛋和焦糖小蛋糕',
        targetRoom: '餐厅',
        weight: 35,
        summary: '中午餐厅小窗口限量出炉热牛奶炖蛋和焦糖小蛋糕，去晚了就要被抢光啦',
      },
      {
        id: 'tss_noon_games',
        title: '和园区猫娘们约好一起玩地球桌游捉迷藏',
        targetRoom: '办公区',
        weight: 25,
        summary: '和小倩可可还有几只猫娘约好中午凑一桌玩翻翻乐和扑克，说好要赢光她们的小鱼干',
      },
      {
        id: 'tss_noon_sunnap',
        title: '吃饱窝进阳光最好的落地窗懒人窝晒肚皮',
        targetRoom: '办公区',
        weight: 25,
        summary: '太阳晒得地毯热乎乎的，想含着糖球翻个身舒舒服服打个大懒猫午觉',
      },
      {
        id: 'tss_noon_bandaid',
        title: '溜去医疗室挑两枚可爱图案的新创可贴备用',
        targetRoom: '医疗室',
        weight: 15,
        summary: '腿上的旧创可贴快翘边了，想去医疗室换一枚新图案的顺便蹭颗维生素水果糖',
      },
    ],
    黄昏: [
      {
        id: 'tss_dusk_teaparty',
        title: '赴猫娘们的傍晚茶会分食奶油小蛋糕',
        targetRoom: '办公区',
        weight: 35,
        summary: '园区猫娘们攒了场傍晚小茶会，摆满了草莓千层小蛋糕和热可可，大家都在等她去讲段子',
      },
      {
        id: 'tss_dusk_sunset',
        title: '含着棒棒糖趴在落地窗边看晚霞发呆',
        targetRoom: '办公区',
        weight: 25,
        summary: '傍晚的橘红色夕阳特别好看，想嘴里叼着糖趴在软垫上甩尾巴放空一会儿',
      },
      {
        id: 'tss_dusk_gym',
        title: '去训练场边假装认真练体能顺便围观切磋',
        targetRoom: '训练场/斗兽场',
        weight: 20,
        summary: '嘴上说要去健身保持高手身段，其实主要是去场边晃悠看热闹、顺便蹭两下舒展筋骨',
      },
      {
        id: 'tss_dusk_pillow',
        title: '回宿舍整理自己的零食小金库和抱枕窝',
        targetRoom: '异种娘宿舍',
        weight: 20,
        summary: '领地意识又犯了，想回屋把新收集的贴纸、棒棒糖和毛绒抱枕摆成自己最满意的阵型',
      },
    ],
    夜晚: [
      {
        id: 'tss_night_manga',
        title: '回房间钻进被窝补漫画吃私藏草莓糖',
        targetRoom: '异种娘宿舍',
        weight: 35,
        summary: '晚上想回自己暖呼呼的小窝里拆开泡泡麻花辫，一边翻地球漫画一边偷偷含两颗糖',
      },
      {
        id: 'tss_night_snack',
        title: '溜去餐厅偷挖两勺冰柜里的布丁当宵夜',
        targetRoom: '餐厅',
        weight: 30,
        summary: '夜里肚子有点馋甜口，想去餐厅看看甜品柜里还有没有剩下的布丁或小蛋糕',
      },
      {
        id: 'tss_night_slumber',
        title: '去隔壁宿舍和熟络小猫娘凑堆聊怪谈玩闹',
        targetRoom: '异种娘宿舍',
        weight: 20,
        summary: '隔壁几只猫娘喊她晚上凑一屋聊八卦讲奇闻，约好聊完就各自回来睡觉',
      },
      {
        id: 'tss_night_groom',
        title: '坐在窗边听夜风慢慢梳理薄荷长发和猫尾',
        targetRoom: '异种娘宿舍',
        weight: 15,
        summary: '跑了一整天尾巴毛有点炸，想静静回房把猫尾梳得蓬松顺滑再美美躺下',
      },
    ],
  },
};

export function pickWeightedSchedule(
  heroine: ScheduledHeroineId,
  slot: TimeSlot,
  seedNumber: number,
): HeroineScheduleActivity {
  const pool = HEROINE_SCHEDULES[heroine][slot];
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  // Deterministic Knuth multiplicative hash for smooth weighted distribution
  const rawHash = Math.imul((Math.floor(seedNumber) ^ 0x9e3779b1) >>> 0, 2654435761) >>> 0;
  let cursor = rawHash % total;
  for (const item of pool) {
    if (cursor < item.weight) return item;
    cursor -= item.weight;
  }
  return pool[0];
}
