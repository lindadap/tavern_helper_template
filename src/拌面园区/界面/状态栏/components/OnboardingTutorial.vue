<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { CHIBI_GUIDE_DATA_URL } from '../tutorial-guide-art';

const STORAGE_KEY = 'banmian_onboarding_seen_v2';

export type TourStepId =
  | 'park-map'
  | 'travel-modal'
  | 'time-advance'
  | 'room-arena'
  | 'battle-modal'
  | 'room-workarea'
  | 'shop-modal'
  | 'roster-dispatch'
  | 'city-map-tab'
  | 'city-map-canvas'
  | 'fame-panel';

interface TourStepDef {
  id: TourStepId;
  badge: string;
  /** Primary CSS selector inside the status bar root, with ordered fallbacks. */
  selectors: readonly string[];
  preferPlacement: 'above' | 'below';
  /** Speech text; `{heart}` renders an inline rose-pink SVG heart (zero Emoji). */
  speech: string;
  /** Optional extra interactive demo action inside the bubble (e.g. reroll opponent). */
  demoActionLabel?: string;
}

const STEPS: readonly TourStepDef[] = [
  {
    id: 'park-map',
    badge: '园区平面图',
    selectors: ['[data-tour="park-map"]'],
    preferPlacement: 'above',
    speech: '看这里！园区平面图上每个房间都可以直接点哦，点哪个房间就能看里面有谁、能干什么！',
  },
  {
    id: 'travel-modal',
    badge: '单独带人前往',
    selectors: ['[data-tour="travel-modal"]', '[data-tour="park-map"]'],
    preferPlacement: 'above',
    speech:
      '虽然直接聊天框输入就可以带人过去，但是点进来后可以选择把某个小可爱单独带走……（比如把谁偷偷拖进调教室狠狠调教！）',
  },
  {
    id: 'time-advance',
    badge: '时间推进',
    selectors: ['[data-tour="time-advance"]'],
    preferPlacement: 'below',
    speech:
      '点击这里就会推进 5 天！不知道剧情在哪里中断或者没活了你就点！内置了数不清的小事件，而且天数到了还会亮灯触发特殊事件和特殊 CG 哦？（想早点见到恬恬的话，就要多睡觉过日子{heart}！）',
  },
  {
    id: 'room-arena',
    badge: 'B1 斗兽场',
    selectors: ['[data-tour="room-arena"]', '[data-tour="park-map"]'],
    preferPlacement: 'above',
    speech: '看这里——地下一层的训练场与斗兽场！',
  },
  {
    id: 'battle-modal',
    badge: '安排战斗',
    selectors: ['[data-tour="battle-modal"]', '[data-tour="room-arena"]'],
    preferPlacement: 'above',
    speech:
      '这里可以安排战斗，你可以刷刷刷找到自己心仪的异种娘！然后拉进来，让咱们园区里的可爱猫娘狠狠肘击她们！之后我们可爱的青青会把人家拖进调教室，到时候想做什么，还不是主人大人您说了算嘛{heart}！',
    demoActionLabel: '刷一位对手试试',
  },
  {
    id: 'room-workarea',
    badge: '1F 办公区',
    selectors: ['[data-tour="room-workarea"]', '[data-tour="park-map"]'],
    preferPlacement: 'above',
    speech: '再看这里——一楼办公区！点进来打开「乌托邦网购」，就能用信用点买各种各样的好东西啦！',
  },
  {
    id: 'shop-modal',
    badge: '乌托邦网购',
    selectors: ['[data-tour="shop-modal"]', '[data-tour="room-workarea"]'],
    preferPlacement: 'above',
    speech:
      '这里能买各种好宝贝：战斗服、撩人情趣服装与私服（买完立出专属换装特殊 CG 插图，还会混进立绘随机换穿哦{heart}）、斗兽场机关、调教玩具、特供减肥/增肥甜点，下单当场秒送！特殊 CG 随时点右上角图库回看{heart}',
    demoActionLabel: '换个分类瞅瞅',
  },
  {
    id: 'roster-dispatch',
    badge: '名册与外派',
    selectors: [
      '[data-tour="roster-dispatch-btn"]',
      '[data-tour="roster-dispatch-manage"]',
      '[data-tour="roster-panel"]',
    ],
    preferPlacement: 'above',
    speech:
      '这里是异种娘名册，每个被揍服的异种娘都在这里！你可以选择外派，外派能把园区名册空出来（0 Token 消耗！），她们会真的去大地图工作变成社会名流……可谁知道她们早就被你用「逗猫棒」狠狠调教过了呢？随时可以带回来，也可以随时去她们的工位上，让变成社会名流的乖乖小宠物伺候你……',
  },
  {
    id: 'city-map-tab',
    badge: '城市大地图',
    selectors: ['[data-tour="city-map-tab"]'],
    preferPlacement: 'above',
    speech: '再往这边看——这里还有超精美城市大地图！',
  },
  {
    id: 'city-map-canvas',
    badge: '全城制服外派',
    selectors: ['[data-tour="city-map-canvas"]', '[data-tour="city-map-tab"]'],
    preferPlacement: 'above',
    speech:
      '那些可爱的小宠物会被送到各种地方工作（全由你选择！），等主人把她们召回之后，她们会真的穿对应制服回来！出去修炼一番后，性感警花、禁欲修女、小偶像的亮闪闪小裙子、黑丝记者，都是你调教好的小母猫哦！（当然过去之后把人家就地正法也是你的自由啦！{heart}）',
  },
  {
    id: 'fame-panel',
    badge: '园区名气榜',
    selectors: ['[data-tour="fame-panel"]'],
    preferPlacement: 'above',
    speech:
      '出去工作的异种娘不仅会每天帮你赚信用点去办公区买买买，还会提供名气让园区排名一路上升，请尽力成为世界上最强大的异种娘驯服公司吧{heart}！',
  },
];

const props = defineProps<{
  /** Only allow automatic one-time popup on the live latest floor. */
  autoOpenAllowed: boolean;
  /** Root panel DOM element used as coordinate container for spotlight & tooltip. */
  rootEl: HTMLElement | null;
}>();

const emit = defineEmits<{
  'apply-step': [stepId: TourStepId];
  'demo-action': [stepId: TourStepId];
  'tour-open': [];
  'tour-close': [];
}>();

const isOpen = ref(false);
const stepIndex = ref(0);
const cardRef = ref<HTMLElement | null>(null);

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const spotRect = ref<RectBox>({ top: 120, left: 16, width: 320, height: 140 });
const bubblePlacement = ref<'above' | 'below'>('above');
const bubbleTop = ref(16);
const arrowLeft = ref(160);
const hasTarget = ref(false);

const currentStep = computed(() => STEPS[stepIndex.value] ?? STEPS[0]);
const isFirst = computed(() => stepIndex.value === 0);
const isLast = computed(() => stepIndex.value === STEPS.length - 1);
const speechParts = computed(() => currentStep.value.speech.split('{heart}'));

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
    // Sandboxed environments without localStorage fall back to per-instance state.
  }
}

function findTargetElement(root: HTMLElement, selectors: readonly string[]): HTMLElement | null {
  for (const sel of selectors) {
    const found = root.querySelector<HTMLElement>(sel);
    if (found && found.getBoundingClientRect().width > 0 && found.getBoundingClientRect().height > 0) {
      return found;
    }
  }
  return null;
}

let resizeObserver: ResizeObserver | null = null;
let rafToken = 0;

function computeLayout(shouldScroll = false) {
  if (!isOpen.value || !props.rootEl) return;
  const root = props.rootEl;
  const rootRect = root.getBoundingClientRect();
  if (rootRect.width <= 0 || rootRect.height <= 0) return;

  const target = findTargetElement(root, currentStep.value.selectors);
  if (!target) {
    hasTarget.value = false;
    bubbleTop.value = 18;
    bubblePlacement.value = 'below';
    arrowLeft.value = Math.round(rootRect.width / 2);
    return;
  }

  hasTarget.value = true;
  const tRect = target.getBoundingClientRect();
  const pad = 5;
  const rawTop = tRect.top - rootRect.top - pad;
  const rawLeft = tRect.left - rootRect.left - pad;
  const top = Math.max(4, rawTop);
  const left = Math.max(4, rawLeft);
  const width = Math.min(rootRect.width - left - 4, tRect.width + pad * 2);
  const height = Math.min(rootRect.height - top - 4, tRect.height + pad * 2);
  spotRect.value = { top, left, width, height };

  const cardHeight = cardRef.value?.offsetHeight || 176;
  const arrowGap = 20;
  const spaceAbove = top - 8;
  const spaceBelow = rootRect.height - (top + height) - 8;

  let placement: 'above' | 'below' = currentStep.value.preferPlacement;
  if (placement === 'above' && spaceAbove < cardHeight + arrowGap && spaceBelow >= spaceAbove) {
    placement = 'below';
  } else if (placement === 'below' && spaceBelow < cardHeight + arrowGap && spaceAbove >= spaceBelow) {
    placement = 'above';
  }
  bubblePlacement.value = placement;

  let desiredTop =
    placement === 'above' ? top - cardHeight - arrowGap : top + height + arrowGap;
  desiredTop = Math.max(10, Math.min(Math.max(10, rootRect.height - cardHeight - 10), desiredTop));
  bubbleTop.value = Math.round(desiredTop);

  // Align the pointing arrow straight at the horizontal center of the highlighted element.
  const cardInsetX = 10;
  const cardWidth = Math.max(200, rootRect.width - cardInsetX * 2);
  const targetCenterInCard = left + width / 2 - cardInsetX;
  arrowLeft.value = Math.round(Math.max(26, Math.min(cardWidth - 26, targetCenterInCard)));

  if (shouldScroll) {
    try {
      const anchorEl = placement === 'above' && cardRef.value ? cardRef.value : target;
      anchorEl.scrollIntoView({
        behavior: 'smooth',
        block: placement === 'above' ? 'start' : 'center',
      });
    } catch {
      // Ignore scroll errors inside constrained sandbox frames.
    }
  }
}

function scheduleLayout(shouldScroll = false) {
  if (rafToken) cancelAnimationFrame(rafToken);
  rafToken = requestAnimationFrame(() => {
    rafToken = requestAnimationFrame(() => {
      computeLayout(shouldScroll);
    });
  });
}

async function activateStep(idx: number, shouldScroll = true) {
  stepIndex.value = Math.max(0, Math.min(STEPS.length - 1, idx));
  emit('apply-step', currentStep.value.id);
  await nextTick();
  scheduleLayout(shouldScroll);
}

function attachObservers() {
  detachObservers();
  if (typeof ResizeObserver !== 'undefined' && props.rootEl) {
    resizeObserver = new ResizeObserver(() => {
      if (isOpen.value) computeLayout(false);
    });
    resizeObserver.observe(props.rootEl);
    if (cardRef.value) resizeObserver.observe(cardRef.value);
  }
  window.addEventListener('resize', handleWindowResize);
}

function detachObservers() {
  if (rafToken) {
    cancelAnimationFrame(rafToken);
    rafToken = 0;
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
  window.removeEventListener('resize', handleWindowResize);
}

function handleWindowResize() {
  if (isOpen.value) computeLayout(false);
}

async function openTour(resetToFirst = true) {
  if (!isOpen.value) {
    emit('tour-open');
  }
  isOpen.value = true;
  await nextTick();
  attachObservers();
  await activateStep(resetToFirst ? 0 : stepIndex.value, true);
}

function closeTour() {
  if (!isOpen.value) return;
  writeSeenFlag();
  isOpen.value = false;
  detachObservers();
  emit('tour-close');
}

function prevStep() {
  if (stepIndex.value > 0) {
    void activateStep(stepIndex.value - 1, true);
  }
}

function nextStep() {
  if (stepIndex.value < STEPS.length - 1) {
    void activateStep(stepIndex.value + 1, true);
  } else {
    closeTour();
  }
}

async function handleDemoAction() {
  emit('demo-action', currentStep.value.id);
  await nextTick();
  scheduleLayout(false);
}

let autoAttempted = false;

function maybeAutoOpen() {
  if (autoAttempted || !props.autoOpenAllowed || !props.rootEl) return;
  autoAttempted = true;
  if (readSeenFlag()) return;
  // Persist seen flag only on Skip / Finish so swiping straight from Greeting #1 to Greeting #2 still opens the tour.
  void openTour(true);
}

onMounted(() => {
  maybeAutoOpen();
});

watch(
  [() => props.autoOpenAllowed, () => props.rootEl],
  ([allowed, el]) => {
    if (allowed && el) maybeAutoOpen();
  },
);

onBeforeUnmount(() => {
  detachObservers();
});

defineExpose({
  openManual: () => void openTour(true),
  closeTour,
});
</script>

<template>
  <div
    v-if="isOpen"
    class="tour-layer"
    role="dialog"
    aria-modal="false"
    aria-label="吴恬恬互动引导"
  >
    <!-- Protective click shield so stray clicks never trigger underlying controls during the tour -->
    <div class="tour-shield" aria-hidden="true"></div>

    <!-- Glowing spotlight frame with surrounding dark dim mask -->
    <div
      v-if="hasTarget"
      class="tour-spotlight"
      :style="{
        top: `${spotRect.top}px`,
        left: `${spotRect.left}px`,
        width: `${spotRect.width}px`,
        height: `${spotRect.height}px`,
      }"
      aria-hidden="true"
    ></div>

    <!-- Floating Wu Tiantian Chibi + Pointing Arrow + Night-Sakura Speech Card -->
    <div
      ref="cardRef"
      class="tour-popover"
      :class="bubblePlacement === 'above' ? 'is-above' : 'is-below'"
      :style="{ top: `${bubbleTop}px` }"
    >
      <!-- Animated pointing arrow aligned horizontally to target center -->
      <div
        v-if="hasTarget"
        class="tour-pointer"
        :class="bubblePlacement === 'above' ? 'point-down' : 'point-up'"
        :style="{ left: `${arrowLeft}px` }"
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 22" fill="none">
          <path
            v-if="bubblePlacement === 'above'"
            d="M14 20L4 8.5h6.2V2h7.6v6.5H24L14 20z"
            fill="currentColor"
            stroke="rgba(255,245,250,0.9)"
            stroke-width="1.3"
            stroke-linejoin="round"
          />
          <path
            v-else
            d="M14 2L24 13.5h-6.2V20h-7.6v-6.5H4L14 2z"
            fill="currentColor"
            stroke="rgba(255,245,250,0.9)"
            stroke-width="1.3"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <div class="tour-card">
        <div class="tour-chibi-col">
          <img
            class="tour-chibi"
            :src="CHIBI_GUIDE_DATA_URL"
            alt="吴恬恬引导"
            draggable="false"
          />
        </div>

        <div class="tour-content">
          <div class="tour-head">
            <span class="tour-badge">{{ stepIndex + 1 }} / {{ STEPS.length }} · {{ currentStep.badge }}</span>
            <button type="button" class="tour-skip" @click="closeTour">跳过</button>
          </div>

          <p class="tour-speech">
            <template v-for="(part, idx) in speechParts" :key="idx">
              {{ part }}
              <svg
                v-if="idx < speechParts.length - 1"
                class="inline-heart"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M10 17.4s-6.3-4.2-8-8C.7 6.3 2.6 3.2 5.8 3.2c1.8 0 3.3 1 4.2 2.4.9-1.4 2.4-2.4 4.2-2.4 3.2 0 5.1 3.1 3.8 6.2-1.7 3.8-8 8-8 8z"
                />
              </svg>
            </template>
          </p>

          <div class="tour-actions">
            <button
              v-if="currentStep.demoActionLabel"
              type="button"
              class="tour-btn tour-btn-demo"
              @click="handleDemoAction"
            >
              {{ currentStep.demoActionLabel }}
            </button>

            <div class="tour-nav">
              <button
                v-if="!isFirst"
                type="button"
                class="tour-btn tour-btn-ghost"
                @click="prevStep"
              >
                上一步
              </button>
              <button
                type="button"
                class="tour-btn tour-btn-primary"
                @click="nextStep"
              >
                {{ isLast ? '开始经营园区' : '下一步' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tour-layer {
  position: absolute;
  inset: 0;
  z-index: 120;
  pointer-events: none;
}

.tour-shield {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: auto;
  background: transparent;
}

.tour-spotlight {
  position: absolute;
  z-index: 2;
  border-radius: 14px;
  pointer-events: none;
  box-shadow:
    0 0 0 4000px rgba(7, 9, 20, 0.74),
    0 0 0 2.5px rgba(255, 174, 214, 0.96),
    0 0 24px rgba(244, 114, 182, 0.52);
  transition:
    top 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    left 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.tour-popover {
  position: absolute;
  left: 10px;
  right: 10px;
  z-index: 5;
  pointer-events: auto;
  scroll-margin-top: 12px;
  transition: top 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.tour-pointer {
  position: absolute;
  width: 26px;
  height: 20px;
  margin-left: -13px;
  color: #f472b6;
  filter: drop-shadow(0 0 8px rgba(244, 114, 182, 0.72));
  pointer-events: none;
  z-index: 6;
  transition: left 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.tour-pointer.point-down {
  bottom: -18px;
  animation: arrow-bob-down 1.15s ease-in-out infinite;
}

.tour-pointer.point-up {
  top: -18px;
  animation: arrow-bob-up 1.15s ease-in-out infinite;
}

.tour-pointer svg {
  display: block;
  width: 100%;
  height: 100%;
}

.tour-card {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 11px 12px 10px 8px;
  border-radius: 16px;
  border: 1.5px solid rgba(255, 178, 214, 0.62);
  background:
    radial-gradient(circle at 12% 0%, rgba(255, 176, 212, 0.22), transparent 55%),
    linear-gradient(155deg, rgba(39, 20, 48, 0.97) 0%, rgba(22, 13, 34, 0.98) 100%);
  box-shadow:
    0 14px 34px rgba(5, 3, 14, 0.76),
    0 0 22px rgba(244, 114, 182, 0.24),
    inset 0 1px 0 rgba(255, 224, 240, 0.24);
  color: #fff3f8;
}

.tour-chibi-col {
  flex: 0 0 auto;
  width: 72px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  margin-top: -18px;
}

.tour-chibi {
  width: 72px;
  height: auto;
  display: block;
  object-fit: contain;
  user-select: none;
  filter: drop-shadow(0 6px 12px rgba(244, 114, 182, 0.34));
  animation: chibi-bob 2.4s ease-in-out infinite;
}

.tour-content {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.tour-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tour-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(244, 114, 182, 0.22);
  border: 1px solid rgba(255, 190, 220, 0.44);
  color: #ffd7ea;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.3px;
  white-space: nowrap;
}

.tour-skip {
  padding: 2px 6px;
  border: none;
  background: transparent;
  color: rgba(255, 212, 232, 0.72);
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.tour-skip:hover {
  color: #fff5fa;
}

.tour-speech {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: #fff4f9;
  overflow-wrap: anywhere;
}

.inline-heart {
  display: inline-block;
  width: 13px;
  height: 13px;
  vertical-align: -2px;
  margin: 0 1px;
  color: #ff7ab8;
  filter: drop-shadow(0 0 4px rgba(255, 122, 184, 0.65));
}

.tour-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  padding-top: 2px;
}

.tour-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.tour-btn {
  padding: 5px 11px;
  border-radius: 999px;
  font: inherit;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.3px;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.16s ease, background 0.16s ease;
}

.tour-btn:hover {
  transform: translateY(-1px);
}

.tour-btn-ghost {
  border: 1px solid rgba(255, 200, 226, 0.32);
  background: rgba(255, 255, 255, 0.08);
  color: #ffe3f0;
}

.tour-btn-demo {
  border: 1px solid rgba(147, 197, 253, 0.48);
  background: rgba(59, 130, 246, 0.24);
  color: #e0f2fe;
}

.tour-btn-primary {
  border: 1px solid rgba(255, 214, 234, 0.56);
  background: linear-gradient(135deg, #f472b6 0%, #db2777 100%);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(219, 39, 119, 0.38);
}

.tour-btn-primary:hover {
  filter: brightness(1.08);
}

@keyframes chibi-bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

@keyframes arrow-bob-down {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(4px);
  }
}

@keyframes arrow-bob-up {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

@media (max-width: 370px) {
  .tour-popover {
    left: 6px;
    right: 6px;
  }

  .tour-card {
    padding: 9px 10px 9px 6px;
    gap: 6px;
  }

  .tour-chibi-col {
    width: 56px;
    margin-top: -12px;
  }

  .tour-chibi {
    width: 56px;
  }

  .tour-speech {
    font-size: 12px;
    line-height: 1.54;
  }

  .tour-btn {
    padding: 4px 9px;
    font-size: 11px;
  }
}
</style>
