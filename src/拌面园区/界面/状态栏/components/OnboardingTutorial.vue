<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { CHIBI_GUIDE_DATA_URL } from '../tutorial-guide-art';

const STORAGE_KEY = 'banmian_onboarding_seen_v1';

const props = defineProps<{
  /** Only allow automatic one-time popup on the live latest floor. */
  autoOpenAllowed: boolean;
}>();

const dialogRef = ref<HTMLDialogElement>();
const isOpen = ref(false);
const step = ref(0);

interface TutorialCardItem {
  tag?: string;
  title: string;
  desc: string;
}

interface TutorialStep {
  badge: string;
  title: string;
  speech: string;
  items: TutorialCardItem[];
  compactGrid?: boolean;
}

const STEPS: readonly TutorialStep[] = [
  {
    badge: '1 / 6 · 入园迎新',
    title: '欢迎来到拌面园区',
    speech: '老板好呀！第一次来园区，先别急着忙前忙后嘛，让我花一分钟带你把每个板块和房间认一遍，以后操作起来就顺手多啦。',
    items: [
      {
        title: '你的身份',
        desc: '你是这家异种娘收容与育成园区的老板，负责照料园区成员、收服新来的异种娘、安排城市外派工作，让小园区一步步名扬全城。',
      },
      {
        title: '五大板块一览',
        desc: '状态栏从上到下依次是：女主状态看板、时间推进按钮、园区与城市双地图、园区名册档案，以及每 5 天结算一次的园区名气榜。',
      },
      {
        title: '只弹这一次',
        desc: '这份新手引导只会在第一次进入园区时自动出现一次；以后如果想再翻看房间说明，点最顶上的小问号按钮就能随时叫我出来。',
      },
    ],
  },
  {
    badge: '2 / 6 · 核心女主',
    title: '顶部女主状态看板',
    speech: '最上面这块发光的看板是核心女主们的专属位置哦，有好几个容易漏掉的小细节，老板可要记牢啦！',
    items: [
      {
        title: '轻点立绘可切图',
        desc: '同一种情绪往往准备了好几张不同立绘。系统每次会自动轮换，你也可以直接点击立绘画面手动切换欣赏。',
      },
      {
        title: '情绪与心声',
        desc: '立绘下方会显示她此刻最主要的心情，以及藏在心底没说出口的那一句真心话。',
      },
      {
        title: '阶段进度与关口',
        desc: '例如吕青青的「塑形度」，走到 90、180、270 三处整点关口会暂时停下，等你开启阶段专属剧情后才会正式跨入下一阶段（270 关口需先确认彼此爱恋）。',
      },
      {
        title: '多女主快捷切换',
        desc: '随着故事推进，当园区里同时有不止一位核心女主在场时，顶部会自动出现切换标签，一点就能来回查看她们各自的状态。',
      },
    ],
  },
  {
    badge: '3 / 6 · 节奏推进',
    title: '时间推进与专属剧情',
    speech: '平时想跳过平淡的日子或者触发新故事，看准女主看板下面那颗大按钮就行啦！',
    items: [
      {
        title: '常态：时间推进',
        desc: '点击「时间推进」会把园区日期往后推进 5 天，随机触发日常趣事、访客拜访或媒体采访，并顺带推进园区名气结算。',
      },
      {
        title: '亮起金光：专属剧情就绪',
        desc: '当有核心女主的阶段突破剧情、或特殊新角色登场契机达到条件时，按钮会泛起金色流光提醒你。',
      },
      {
        title: '自由安排顺序',
        desc: '点开金光按钮可以直接进入专属剧情，也可以先选择「先推进 5 天」按自己的节奏来，不会强行打断你手头正在聊的日常。',
      },
    ],
  },
  {
    badge: '4 / 6 · 园区地图',
    title: '园区八大房间全览',
    speech: '这是咱们的四层园区平面图！点任意房间都能自己走过去，或者勾上想带的人一起单独前往，每个房间的用处我都帮你记好啦：',
    compactGrid: true,
    items: [
      {
        tag: '3F',
        title: '老板办公室',
        desc: '管理中枢。点进这里可打开「城市外派 / 召回」面板，把训好的异种娘派去城里上班或随时接回。',
      },
      {
        tag: '2F',
        title: '老板卧室',
        desc: '你的私人起居间。普通异种娘不会擅自进来，只有核心女主或你亲自带来的人才会在此陪伴。',
      },
      {
        tag: '2F',
        title: '异种娘宿舍',
        desc: '大家的日常起居室，已经驯服毕业的异种娘平时最常在这里休息聊天。',
      },
      {
        tag: '1F',
        title: '园区办公区',
        desc: '前台与公共接待大厅，日常点名、访客接待，以及外派成员召回园区后的报到都在这里。',
      },
      {
        tag: '1F',
        title: '餐厅',
        desc: '全园开饭与投喂点心的地方，中午和黄昏最热闹，想给谁加餐补补身子就带她来这儿。',
      },
      {
        tag: '1F',
        title: '医疗室',
        desc: '体检、疗伤与照料休养的地方，身体虚弱或刚受过伤的成员会先被安顿在这里。',
      },
      {
        tag: 'B1 左',
        title: '训练场 / 斗兽场',
        desc: '点开可直接接引新异种娘并安排切磋或收服战；战后新成员会自动登记入册等待引导。',
      },
      {
        tag: 'B1 右',
        title: '调教室',
        desc: '新收服的异种娘会先暂留这里接受一对一安抚与引导；服从度达标并准许毕业后，就会搬入宿舍开放外派。',
      },
    ],
  },
  {
    badge: '5 / 6 · 城市地图',
    title: '城市大地图与外派打工',
    speech: '把地图切换到「城市地图」就能看到全城八处合作地标啦！既能派姑娘们去打工赚口碑，也能带女主出门约会探班哦。',
    items: [
      {
        title: '八大合作地标',
        desc: '包含甜心女仆咖啡厅、街角甜品烘焙屋、市立静谧图书馆、仁心社区诊所、圣洁静谧教堂、霓虹星光舞台、都市融媒报社与中心治安警署。',
      },
      {
        title: '外派赚名气、不占名额',
        desc: '在老板办公室打开外派面板，系统会按性格与种族标出最合拍的岗位。外派成员会换上专属制服、持续替园区涨名气，且不占在园人数名额。',
      },
      {
        title: '约会探班与随时召回',
        desc: '点任意城市地标都能带核心女主或同伴出城逛逛，顺路探望在岗的外派成员；随时可以一键把人召回园区，她们的新职业和制服都会好好留着。',
      },
    ],
  },
  {
    badge: '6 / 6 · 档案与名气',
    title: '名册档案与园区名气榜',
    speech: '最后两个小板块平时都会乖乖收起不占地方，老板想查账或看排名的时候点开就行，祝老板把拌面园区越办越好呀！',
    items: [
      {
        title: '园区名册档案',
        desc: '记录普通异种娘的种族、性格、穿衣风格、好感度与服从度。在园软上限 8 人，外派出去的成员会妥善归档在城里，不占在园上限。',
      },
      {
        title: '园区名气排行榜',
        desc: '园区从最底层起步，每 5 天依据在园风貌和外派岗位表现自动结算一次口碑与排名。',
      },
      {
        title: '公开事件额外冲榜',
        desc: '遇到记者专访、公开约会或重要剧情时，系统还会按社会关注度额外大幅提升园区排名，让你一路冲向行业传奇名园。',
      },
    ],
  },
];

const currentStep = computed(() => STEPS[step.value] ?? STEPS[0]);
const isFirst = computed(() => step.value === 0);
const isLast = computed(() => step.value === STEPS.length - 1);

function readSeenFlag(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSeenFlag(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Sandboxed environments without storage gracefully fall back to per-instance state.
  }
}

let autoAttempted = false;

function openDialog(resetToFirst = true) {
  if (resetToFirst) step.value = 0;
  isOpen.value = true;
  if (dialogRef.value && !dialogRef.value.open) {
    dialogRef.value.showModal();
  }
}

function closeDialog() {
  writeSeenFlag();
  if (dialogRef.value?.open) {
    dialogRef.value.close();
  }
  isOpen.value = false;
}

function prevStep() {
  if (step.value > 0) step.value -= 1;
}

function nextStep() {
  if (step.value < STEPS.length - 1) {
    step.value += 1;
  } else {
    closeDialog();
  }
}

function maybeAutoOpen() {
  if (autoAttempted || !props.autoOpenAllowed) return;
  autoAttempted = true;
  if (readSeenFlag()) return;
  // Mark seen immediately upon opening so reloading or new floors never re-trigger automatically.
  writeSeenFlag();
  openDialog(true);
}

onMounted(() => {
  maybeAutoOpen();
});

watch(
  () => props.autoOpenAllowed,
  allowed => {
    if (allowed) maybeAutoOpen();
  },
);

defineExpose({
  openManual: () => openDialog(true),
});
</script>

<template>
  <dialog
    ref="dialogRef"
    class="tutorial-dialog"
    aria-labelledby="tutorial-title"
    @close="isOpen = false"
    @cancel.prevent="closeDialog"
  >
    <div class="tutorial-shell">
      <div class="tutorial-glow" aria-hidden="true"></div>

      <header class="tutorial-top">
        <span class="step-badge">{{ currentStep.badge }}</span>
        <button
          type="button"
          class="btn-close-x"
          aria-label="跳过并关闭引导"
          @click="closeDialog"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </header>

      <div class="guide-hero">
        <div class="chibi-wrap">
          <span class="chibi-halo" aria-hidden="true"></span>
          <img
            class="chibi-img"
            :src="CHIBI_GUIDE_DATA_URL"
            alt="园区小向导"
            draggable="false"
          />
        </div>

        <div class="speech-box">
          <div class="speech-meta">
            <span class="guide-name">园区小向导</span>
          </div>
          <h3 id="tutorial-title" class="step-title">{{ currentStep.title }}</h3>
          <p class="speech-text">{{ currentStep.speech }}</p>
        </div>
      </div>

      <div class="step-body" :class="{ 'is-room-grid': currentStep.compactGrid }">
        <article
          v-for="(item, idx) in currentStep.items"
          :key="idx"
          class="guide-item"
        >
          <div class="item-head">
            <span v-if="item.tag" class="floor-tag">{{ item.tag }}</span>
            <h4 class="item-title">{{ item.title }}</h4>
          </div>
          <p class="item-desc">{{ item.desc }}</p>
        </article>
      </div>

      <footer class="tutorial-footer">
        <div class="step-dots" role="tablist" aria-label="引导步骤">
          <button
            v-for="(s, idx) in STEPS"
            :key="s.badge"
            type="button"
            class="dot-btn"
            :class="{ active: idx === step }"
            :aria-label="`第 ${idx + 1} 页：${s.title}`"
            :aria-selected="idx === step"
            role="tab"
            @click="step = idx"
          ></button>
        </div>

        <div class="footer-actions">
          <button
            v-if="!isFirst"
            type="button"
            class="btn-secondary"
            @click="prevStep"
          >
            上一步
          </button>
          <button
            v-else
            type="button"
            class="btn-ghost"
            @click="closeDialog"
          >
            先自己逛逛
          </button>

          <button
            type="button"
            class="btn-primary"
            @click="nextStep"
          >
            {{ isLast ? '开始经营园区' : '下一步' }}
          </button>
        </div>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.tutorial-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  padding: 0;
  border: 1px solid rgba(249, 178, 212, 0.4);
  border-radius: 20px;
  width: min(420px, calc(100% - 20px));
  max-height: min(88vh, 680px);
  overflow: hidden;
  background:
    radial-gradient(circle at 18% 8%, rgba(244, 114, 182, 0.2), transparent 46%),
    radial-gradient(circle at 86% 90%, rgba(124, 108, 246, 0.22), transparent 50%),
    linear-gradient(162deg, #251332 0%, #141738 56%, #13112c 100%);
  color: #f8f4ff;
  box-shadow:
    0 20px 52px rgba(4, 6, 20, 0.72),
    0 0 32px rgba(244, 114, 182, 0.2);
}

.tutorial-dialog::backdrop {
  background: rgba(5, 8, 22, 0.72);
  backdrop-filter: blur(4px);
}

.tutorial-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  max-height: min(88vh, 680px);
  padding: 13px 14px 14px;
  gap: 11px;
}

.tutorial-glow {
  position: absolute;
  top: -40px;
  left: -30px;
  width: 180px;
  height: 160px;
  border-radius: 50%;
  background: rgba(249, 168, 212, 0.2);
  filter: blur(42px);
  pointer-events: none;
}

.tutorial-top {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.step-badge {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
  padding: 3px 10px;
  border-radius: 999px;
  color: #fbcfe8;
  background: rgba(244, 114, 182, 0.18);
  border: 1px solid rgba(249, 168, 212, 0.42);
}

.btn-close-x {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(238, 242, 255, 0.8);
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
  transition: background 0.2s ease, color 0.2s ease;
}

.btn-close-x:hover {
  background: rgba(249, 168, 212, 0.22);
  color: #ffffff;
}

.btn-close-x svg {
  width: 13px;
  height: 13px;
}

.guide-hero {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 15px;
  background: rgba(25, 16, 44, 0.72);
  border: 1px solid rgba(249, 182, 214, 0.26);
}

.chibi-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 118px;
}

.chibi-halo {
  position: absolute;
  width: 78px;
  height: 78px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 224, 242, 0.34), rgba(244, 114, 182, 0.06) 70%, transparent 100%);
  filter: blur(8px);
  pointer-events: none;
}

.chibi-img {
  position: relative;
  z-index: 1;
  width: 86px;
  height: auto;
  max-height: 124px;
  object-fit: contain;
  filter: drop-shadow(0 5px 12px rgba(8, 4, 18, 0.55));
  user-select: none;
  animation: chibi-bob 3.6s ease-in-out infinite;
}

@keyframes chibi-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

.speech-box {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.speech-meta {
  display: flex;
  align-items: center;
  gap: 6px;
}

.guide-name {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 1px;
  padding: 1px 7px;
  border-radius: 999px;
  color: #fff1f7;
  background: linear-gradient(120deg, rgba(236, 72, 153, 0.45), rgba(168, 85, 247, 0.35));
  border: 1px solid rgba(249, 168, 212, 0.45);
}

.step-title {
  margin: 0;
  font-size: 15.5px;
  font-weight: 700;
  color: #fff6fa;
  letter-spacing: 0.4px;
}

.speech-text {
  margin: 0;
  font-size: 12.2px;
  line-height: 1.62;
  color: rgba(252, 232, 242, 0.88);
}

.step-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  padding-right: 2px;
  max-height: min(44vh, 330px);
}

.step-body.is-room-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.guide-item {
  padding: 9px 11px;
  border-radius: 12px;
  background: rgba(15, 20, 48, 0.78);
  border: 1px solid rgba(196, 181, 253, 0.2);
}

.is-room-grid .guide-item {
  padding: 8px 9px;
}

.item-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.floor-tag {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 6px;
  color: #fde68a;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(251, 191, 36, 0.38);
  white-space: nowrap;
  flex-shrink: 0;
}

.item-title {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  color: #eef2ff;
}

.is-room-grid .item-title {
  font-size: 12.3px;
}

.item-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.58;
  color: rgba(226, 232, 255, 0.78);
}

.is-room-grid .item-desc {
  font-size: 11.3px;
  line-height: 1.5;
}

.tutorial-footer {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(249, 182, 214, 0.2);
}

.step-dots {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.dot-btn {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  border: none;
  padding: 0;
  background: rgba(255, 255, 255, 0.24);
  cursor: pointer;
  transition: width 0.22s ease, background 0.22s ease;
}

.dot-btn.active {
  width: 22px;
  background: linear-gradient(90deg, #fbcfe8, #f472b6);
  box-shadow: 0 0 8px rgba(244, 114, 182, 0.6);
}

.footer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.footer-actions button {
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  border-radius: 12px;
  padding: 8px 16px;
  cursor: pointer;
  transition: transform 0.16s ease, opacity 0.2s ease, background 0.2s ease;
}

.footer-actions button:hover {
  transform: translateY(-1px);
}

.btn-ghost {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: rgba(226, 232, 255, 0.76);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #eef2ff;
}

.btn-primary {
  flex: 1;
  max-width: 180px;
  background: linear-gradient(105deg, #db2777 0%, #ec4899 52%, #8b5cf6 100%);
  border: 1px solid rgba(251, 207, 232, 0.55);
  color: #ffffff;
  box-shadow: 0 6px 16px rgba(236, 72, 153, 0.3);
}

@media (max-width: 390px) {
  .guide-hero {
    grid-template-columns: 78px minmax(0, 1fr);
    gap: 8px;
  }
  .chibi-img {
    width: 74px;
  }
  .step-body.is-room-grid {
    grid-template-columns: 1fr;
  }
}
</style>
