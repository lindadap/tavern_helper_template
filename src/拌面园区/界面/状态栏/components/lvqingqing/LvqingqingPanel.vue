<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { MapLocation, NutritionStage, RosterMember, Schema, TimeSlot } from '../../../../schema';
import HeaderBar from '../HeaderBar.vue';
import EmotionCard from '../EmotionCard.vue';
import PortraitStage from '../PortraitStage.vue';
import VoiceCard from '../VoiceCard.vue';
import SpecialButton from '../SpecialButton.vue';
import CompanyMapPanel from '../CompanyMapPanel.vue';
import RosterPanel from '../RosterPanel.vue';
import FamePanel from '../FamePanel.vue';
import CgGalleryPanel from '../CgGalleryPanel.vue';
import OnboardingTutorial, { type TourStepId } from '../OnboardingTutorial.vue';
import ShapingMeter from './ShapingMeter.vue';
import NutritionMeter from '../wutiantian/NutritionMeter.vue';
import type { RolledHeteromorph } from '../../../../heteromorph-pool';
import type { ParkFameState } from '../../../../park-fame';
import type { ResolvedCgItem } from '../../../../cg-catalog';
import {
  getUnlockedOutfitEmotionBonus,
  resolveOutfitImages,
  SHOP_ITEM_BY_ID,
  type OutfitHeroineId,
  type ResolvedShopView,
  type ShopItemSpec,
} from '../../../../shop-catalog';
import type { HeroineMapEntry, MapOccupant } from '../../map-data';
import type { RosterArchiveMap } from '../../roster-archive';
import type { DispatchAssignment } from '../../dispatch';
import type { HeroineLockState, StoryMilestoneMeta } from '../../../../story-milestones';
import {
  LVQINGQING_PORTRAITS,
  makeWutiantianPortraitKey,
  TANSANGSANG_PORTRAITS,
  WUTIANTIAN_PORTRAIT_POOL,
} from '../../portraits';

type HeroineId = '吕青青' | '吴恬恬' | '谭丧丧';

const props = defineProps<{
  playerName: string;
  day: number;
  timeSlot: TimeSlot;
  inBattle?: boolean;
  heroine: Schema['吕青青'];
  wutiantian: Schema['吴恬恬'];
  tansangsang: Schema['谭丧丧'];
  effectiveStage?: Schema['吕青青']['$阶段'];
  effectiveTssStage?: Schema['谭丧丧']['$阶段'];
  heroineLockState?: HeroineLockState;
  tansangsangLockState?: HeroineLockState;
  pendingMilestones?: StoryMilestoneMeta[];
  actionBusy?: boolean;
  playerLocation: MapLocation;
  occupants: MapOccupant[];
  heroineEntries: HeroineMapEntry[];
  roster: Record<string, RosterMember>;
  archive: RosterArchiveMap;
  fame: ParkFameState;
  shopView: ResolvedShopView;
  cgItems: readonly ResolvedCgItem[];
  floorId?: number;
  mapBusy: boolean;
  mapNotice: string;
  rosterNotice: string;
  canEditMap: boolean;
  autoTutorialAllowed?: boolean;
}>();

defineEmits<{
  'special-event': [];
  'trigger-milestone': [milestoneId: string];
  'start-battle': [payload: { fighterInput: string; opponent: RolledHeteromorph }];
  'dispatch-out': [payload: { assignments: DispatchAssignment[]; note: string }];
  'dispatch-recall': [payload: { names: string[]; note: string }];
  'map-travel': [
    payload: {
      destination: MapLocation;
      companionIds: string[];
      reasonInput: string;
      captureNewHeteromorph?: boolean;
    },
  ];
  'shop-order': [payload: { itemIds: string[]; reasonInput: string }];
  'equip-outfit': [payload: { heroine: OutfitHeroineId; outfitId: string | null }];
}>();

const rootElRef = ref<HTMLElement | null>(null);
const mapPanelRef = ref<InstanceType<typeof CompanyMapPanel>>();
const rosterPanelRef = ref<InstanceType<typeof RosterPanel>>();
const cgGalleryRef = ref<InstanceType<typeof CgGalleryPanel>>();
const tutorialRef = ref<InstanceType<typeof OnboardingTutorial>>();

let savedTourMapView: 'park' | 'city' | 'meow' = 'park';
let savedTourRosterExpanded = false;

function handleOpenDispatch(mode: 'out' | 'recall') {
  mapPanelRef.value?.openDispatchDialog(mode);
}
function handleOpenTutorial() {
  tutorialRef.value?.openManual();
}
function handleOpenGallery() {
  cgGalleryRef.value?.openAndFocus();
}

function handleTourOpen() {
  savedTourMapView = mapPanelRef.value?.getMapView() ?? 'park';
  savedTourRosterExpanded = rosterPanelRef.value?.isExpanded() ?? false;
}

function handleTourApplyStep(stepId: TourStepId) {
  switch (stepId) {
    case 'park-map':
      mapPanelRef.value?.closeTourPreviews();
      mapPanelRef.value?.setMapView('park');
      rosterPanelRef.value?.setExpanded(false);
      break;
    case 'travel-modal':
      rosterPanelRef.value?.setExpanded(false);
      mapPanelRef.value?.openTourParkMove('调教室');
      break;
    case 'time-advance':
      mapPanelRef.value?.closeTourPreviews();
      rosterPanelRef.value?.setExpanded(false);
      break;
    case 'room-arena':
      mapPanelRef.value?.closeTourPreviews();
      mapPanelRef.value?.setMapView('park');
      mapPanelRef.value?.selectRoom('训练场/斗兽场');
      rosterPanelRef.value?.setExpanded(false);
      break;
    case 'battle-modal':
      rosterPanelRef.value?.setExpanded(false);
      mapPanelRef.value?.openTourBattle();
      break;
    case 'room-workarea':
      mapPanelRef.value?.closeTourPreviews();
      mapPanelRef.value?.setMapView('park');
      mapPanelRef.value?.selectRoom('办公区');
      rosterPanelRef.value?.setExpanded(false);
      break;
    case 'shop-modal':
      rosterPanelRef.value?.setExpanded(false);
      mapPanelRef.value?.openTourShop();
      break;
    case 'roster-dispatch':
      mapPanelRef.value?.closeTourPreviews();
      mapPanelRef.value?.setMapView('park');
      rosterPanelRef.value?.setExpanded(true);
      break;
    case 'city-map-tab':
      mapPanelRef.value?.closeTourPreviews();
      rosterPanelRef.value?.setExpanded(false);
      mapPanelRef.value?.setMapView('park');
      break;
    case 'city-map-canvas':
      mapPanelRef.value?.closeTourPreviews();
      rosterPanelRef.value?.setExpanded(false);
      mapPanelRef.value?.setMapView('city');
      break;
    case 'fame-panel':
      mapPanelRef.value?.closeTourPreviews();
      rosterPanelRef.value?.setExpanded(false);
      mapPanelRef.value?.setMapView('park');
      break;
  }
}

function handleTourDemoAction(stepId: TourStepId) {
  if (stepId === 'battle-modal') {
    mapPanelRef.value?.rerollTourOpponent();
  } else if (stepId === 'shop-modal') {
    mapPanelRef.value?.cycleTourShopCategory();
  }
}

function handleTourClose() {
  mapPanelRef.value?.closeTourPreviews();
  mapPanelRef.value?.setMapView(savedTourMapView);
  rosterPanelRef.value?.setExpanded(savedTourRosterExpanded);
}

const lqqPresent = computed(() => props.heroine.在场 === true);
const wttPresent = computed(() => props.wutiantian.已入园 === true && props.wutiantian.在场 === true);
const tssPresent = computed(() => props.tansangsang.已入园 === true && props.tansangsang.在场 === true);

const activeHeroines = computed<HeroineId[]>(() => {
  const list: HeroineId[] = [];
  if (lqqPresent.value) list.push('吕青青');
  if (wttPresent.value) list.push('吴恬恬');
  if (tssPresent.value) list.push('谭丧丧');
  return list;
});

const hasActiveHeroine = computed(() => activeHeroines.value.length > 0);
const selectedHeroine = ref<HeroineId>('吕青青');

watch(
  activeHeroines,
  list => {
    if (list.length > 0 && !list.includes(selectedHeroine.value)) {
      selectedHeroine.value = list[0];
    }
  },
  { immediate: true },
);

const shownHeroineId = computed<HeroineId>(() => {
  if (activeHeroines.value.includes(selectedHeroine.value)) {
    return selectedHeroine.value;
  }
  return activeHeroines.value[0] ?? '吕青青';
});

const isWttShown = computed(() => hasActiveHeroine.value && shownHeroineId.value === '吴恬恬');
const isTssShown = computed(() => hasActiveHeroine.value && shownHeroineId.value === '谭丧丧');

const lqqShownStage = computed(() => props.effectiveStage ?? props.heroine.$阶段);
const wttShownStage = computed<NutritionStage>(() => props.wutiantian.已结算阶段);
const tssShownStage = computed(() => props.effectiveTssStage ?? props.tansangsang.$阶段);

const wardrobeOpenFor = ref<OutfitHeroineId | null>(null);

function ownedOutfitsOf(heroine: OutfitHeroineId): ShopItemSpec[] {
  return props.shopView.ownedOutfitsByHeroine[heroine] ?? [];
}

function activeOutfitInfo(heroine: OutfitHeroineId): {
  spec: ShopItemSpec | null;
  images: readonly string[];
  battleAuto: boolean;
} {
  const battleArmor = props.inBattle ? props.shopView.battleArmorByHeroine[heroine] : undefined;
  if (battleArmor) {
    return {
      spec: battleArmor,
      images: resolveOutfitImages(battleArmor, wttShownStage.value, props.wutiantian.养分值),
      battleAuto: true,
    };
  }
  const equippedId = props.shopView.equippedOutfits[heroine];
  const equippedSpec = equippedId ? SHOP_ITEM_BY_ID[equippedId] : undefined;
  if (equippedSpec && equippedSpec.outfit?.heroine === heroine) {
    return {
      spec: equippedSpec,
      images: resolveOutfitImages(equippedSpec, wttShownStage.value, props.wutiantian.养分值),
      battleAuto: false,
    };
  }
  return { spec: null, images: [], battleAuto: false };
}

const lqqActiveOutfit = computed(() => activeOutfitInfo('吕青青'));
const wttActiveOutfit = computed(() => activeOutfitInfo('吴恬恬'));
const lqqOwnedOutfits = computed(() => ownedOutfitsOf('吕青青'));
const wttOwnedOutfits = computed(() => ownedOutfitsOf('吴恬恬'));
const lqqEmotionExtraImages = computed(() =>
  getUnlockedOutfitEmotionBonus('吕青青', props.heroine.情绪, lqqOwnedOutfits.value),
);
const wttEmotionExtraImages = computed(() =>
  getUnlockedOutfitEmotionBonus('吴恬恬', props.wutiantian.情绪, wttOwnedOutfits.value, wttShownStage.value),
);

function toggleWardrobe(heroine: OutfitHeroineId) {
  wardrobeOpenFor.value = wardrobeOpenFor.value === heroine ? null : heroine;
}

const activeStageLabel = computed(() =>
  isWttShown.value ? wttShownStage.value : isTssShown.value ? tssShownStage.value : lqqShownStage.value,
);
const activeEmotion = computed(() =>
  isWttShown.value ? props.wutiantian.情绪 : isTssShown.value ? props.tansangsang.情绪 : props.heroine.情绪,
);

const lvqingqingPendingThreshold = computed(
  () =>
    props.heroineLockState?.milestone?.threshold ??
    (props.pendingMilestones ?? []).find(m => m.heroineId === '吕青青')?.threshold ??
    null,
);
const lvqingqingLockStatus = computed<'none' | 'waiting_prereq' | 'ready'>(
  () => props.heroineLockState?.status ?? (lvqingqingPendingThreshold.value != null ? 'ready' : 'none'),
);
const lvqingqingLockLabel = computed(() => {
  if (lvqingqingLockStatus.value === 'waiting_prereq') {
    return props.heroineLockState?.milestone?.prerequisiteHint ?? '待确认爱恋';
  }
  return '待突破';
});

const lqqStageLine = computed(() => ({
  宠物期: '青青是主人的宠物，理所当然要被宠爱的宠物',
  暧昧期: '青青。。不知道自己是不是宠物。',
  恋爱期: '青青想要成为心爱之人的心爱之人',
  妻子期: '青青是老公的老婆，理所当然要被宠爱的老婆。',
})[lqqShownStage.value]);

const wttStageLine = computed(() => ({
  初始: '只要你不把恬恬丢掉，恬恬每天都会乖乖把药和热饭吃完的……',
  纤细: '吃饱了胃里暖洋洋的，恬恬想钻进王子殿下怀里蹭一会儿。',
  匀称: '裙子腰口好像有点紧了呢……现在的恬恬给王子殿下当抱枕刚刚好！',
  丰满: '这身软乎乎的肉肉都是王子殿下一口一口喂出来的，今晚也要抱恬恬睡哦。',
  超重: '脸变得圆鼓鼓的了……王子殿下别嫌恬恬变成小肥猫，摸摸恬恬好不好？',
})[wttShownStage.value]);

const TSS_STAGE_LABELS = ['傲傲傲娇', '傲傲娇娇', '傲娇娇', '傲娇娇娇'] as const;
const TSS_METER_GRADIENT = 'linear-gradient(90deg, #6ee7b7 0%, #2dd4bf 38%, #f9a8d4 72%, #fb7185 100%)';

const tssStageLine = computed(() => ({
  傲傲傲娇: '嘶——哈！别以为抓到本小姐就赢了……喂，摸耳朵就摸耳朵，手掌那么热干嘛啦！',
  傲傲娇娇: '喵星那间漏风的破石屋才不稀罕回去呢，哼……你手空着的话，可以借本小姐靠一会儿。',
  傲娇娇: '手指放松点，我帮你把虎口揉开嘛——顺便声明，你的卧室以后也归本小姐管了哦。',
  傲娇娇娇: '笨蛋老公，今天本小姐心情好，一整晚都只准抱着我睡，一步也不准跑听见没有呀！',
})[tssShownStage.value]);

const tssPendingThreshold = computed(() =>
  props.tansangsang.融化度 >= 270 && !props.tansangsang.爱恋确认
    ? 270
    : props.tansangsangLockState?.milestone?.threshold ?? null,
);
const tssLockStatus = computed<'none' | 'waiting_prereq' | 'ready'>(() => {
  if (props.tansangsang.融化度 >= 270 && !props.tansangsang.爱恋确认) return 'waiting_prereq';
  return props.tansangsangLockState?.status ?? 'none';
});
const tssLockLabel = computed(() =>
  tssLockStatus.value === 'waiting_prereq' ? '待确认爱恋' : '待突破',
);

const CANDY_STARS = [
  { left: '8%', size: 9, dur: '10.5s', delay: '-1.4s', tint: 'mint' },
  { left: '19%', size: 6, dur: '13.2s', delay: '-4.8s', tint: 'pink' },
  { left: '31%', size: 10, dur: '11.4s', delay: '-2.6s', tint: 'mint' },
  { left: '44%', size: 7, dur: '14.6s', delay: '-6.2s', tint: 'mint' },
  { left: '57%', size: 8, dur: '12.0s', delay: '-3.1s', tint: 'pink' },
  { left: '69%', size: 10, dur: '11.8s', delay: '-5.5s', tint: 'mint' },
  { left: '81%', size: 7, dur: '13.8s', delay: '-1.9s', tint: 'pink' },
  { left: '91%', size: 9, dur: '10.9s', delay: '-7.1s', tint: 'mint' },
] as const;

// 14 deterministic falling sakura petals confined strictly inside Wu Tiantian's stage frame.
const PETALS = [
  { left: '5%', w: 10, h: 7, dur: '8.2s', delay: '-1.2s', drift: '22px', spin: '210deg', sway: '2.7s', soft: true },
  { left: '12%', w: 12, h: 8, dur: '9.8s', delay: '-5.4s', drift: '-24px', spin: '-240deg', sway: '3.2s', soft: false },
  { left: '19%', w: 9, h: 6, dur: '7.6s', delay: '-3.1s', drift: '18px', spin: '190deg', sway: '2.5s', soft: true },
  { left: '27%', w: 13, h: 9, dur: '11.2s', delay: '-7.6s', drift: '-28px', spin: '-280deg', sway: '3.6s', soft: false },
  { left: '34%', w: 10, h: 7, dur: '8.9s', delay: '-2.0s', drift: '26px', spin: '230deg', sway: '2.9s', soft: true },
  { left: '42%', w: 11, h: 8, dur: '10.4s', delay: '-6.3s', drift: '-20px', spin: '-210deg', sway: '3.1s', soft: false },
  { left: '50%', w: 9, h: 6, dur: '8.4s', delay: '-4.2s', drift: '24px', spin: '260deg', sway: '2.6s', soft: true },
  { left: '58%', w: 13, h: 9, dur: '11.8s', delay: '-8.5s', drift: '-26px', spin: '-250deg', sway: '3.8s', soft: false },
  { left: '65%', w: 10, h: 7, dur: '9.1s', delay: '-1.8s', drift: '20px', spin: '200deg', sway: '2.8s', soft: true },
  { left: '72%', w: 12, h: 8, dur: '10.6s', delay: '-5.9s', drift: '-22px', spin: '-230deg', sway: '3.4s', soft: false },
  { left: '79%', w: 9, h: 6, dur: '7.9s', delay: '-3.7s', drift: '16px', spin: '180deg', sway: '2.4s', soft: true },
  { left: '86%', w: 12, h: 8, dur: '10.1s', delay: '-6.8s', drift: '-28px', spin: '-270deg', sway: '3.3s', soft: false },
  { left: '91%', w: 10, h: 7, dur: '8.7s', delay: '-2.6s', drift: '-18px', spin: '220deg', sway: '2.9s', soft: true },
  { left: '95%', w: 11, h: 8, dur: '9.5s', delay: '-4.9s', drift: '-24px', spin: '-200deg', sway: '3.0s', soft: false },
] as const;
</script>

<template>
  <section
    ref="rootElRef"
    class="lq-root"
    :class="{ 'is-compact': !hasActiveHeroine }"
    :data-emotion="hasActiveHeroine ? activeEmotion : '平静'"
    :data-stage="hasActiveHeroine ? activeStageLabel : '宠物期'"
  >
    <HeaderBar
      :player-name="playerName"
      :day="day"
      :time-slot="timeSlot"
      :stage="activeStageLabel"
      :present="hasActiveHeroine"
      :heroine-name="shownHeroineId"
      @open-tutorial="handleOpenTutorial"
      @open-gallery="handleOpenGallery"
    />

    <OnboardingTutorial
      ref="tutorialRef"
      :auto-open-allowed="autoTutorialAllowed === true"
      :root-el="rootElRef"
      @tour-open="handleTourOpen"
      @apply-step="handleTourApplyStep"
      @demo-action="handleTourDemoAction"
      @tour-close="handleTourClose"
    />

    <!-- Compact multi-heroine switcher shown when 2+ heroines are simultaneously on-stage -->
    <div
      v-if="activeHeroines.length > 1"
      class="heroine-tabs"
      :class="{ 'is-triple': activeHeroines.length >= 3 }"
      role="tablist"
      aria-label="切换在场女主"
    >
      <button
        v-if="lqqPresent"
        type="button"
        class="heroine-tab"
        :class="{ 'is-active-lqq': shownHeroineId === '吕青青' }"
        role="tab"
        :aria-selected="shownHeroineId === '吕青青'"
        @click="selectedHeroine = '吕青青'"
      >
        <span class="tab-main">
          <span class="tab-dot tab-dot-lqq" aria-hidden="true"></span>
          <span>吕青青</span>
          <span
            v-if="lvqingqingLockStatus === 'ready'"
            class="tab-pulse-gold"
            aria-label="有待突破剧情"
          ></span>
        </span>
        <span class="tab-stage">{{ lqqShownStage }}</span>
      </button>

      <button
        v-if="wttPresent"
        type="button"
        class="heroine-tab"
        :class="{ 'is-active-wtt': shownHeroineId === '吴恬恬' }"
        role="tab"
        :aria-selected="shownHeroineId === '吴恬恬'"
        @click="selectedHeroine = '吴恬恬'"
      >
        <span class="tab-main">
          <span class="tab-dot tab-dot-wtt" aria-hidden="true"></span>
          <span>吴恬恬</span>
        </span>
        <span class="tab-stage">{{ wttShownStage }}</span>
      </button>

      <button
        v-if="tssPresent"
        type="button"
        class="heroine-tab"
        :class="{ 'is-active-tss': shownHeroineId === '谭丧丧' }"
        role="tab"
        :aria-selected="shownHeroineId === '谭丧丧'"
        @click="selectedHeroine = '谭丧丧'"
      >
        <span class="tab-main">
          <span class="tab-dot tab-dot-tss" aria-hidden="true"></span>
          <span>谭丧丧</span>
        </span>
        <span class="tab-stage">{{ tssShownStage }}</span>
      </button>
    </div>

    <!-- Isolated heroine stage frame: starry indigo (Lvqingqing) vs night sakura moonlight (Wu Tiantian) vs mint star-candy (Tan Sangsang) -->
    <div
      v-if="hasActiveHeroine"
      class="heroine-stage"
      :class="isWttShown ? 'stage-wtt' : isTssShown ? 'stage-tss' : 'stage-lqq'"
      :data-emotion="activeEmotion"
      :data-stage="activeStageLabel"
    >
      <template v-if="!isWttShown && !isTssShown">
        <div class="aurora a1" aria-hidden="true"></div>
        <div class="aurora a2" aria-hidden="true"></div>
        <div class="aurora a3" aria-hidden="true"></div>
        <div class="particles" aria-hidden="true"><i v-for="n in 8" :key="n"></i></div>

        <main class="stack stage-stack">
          <div class="portrait-zone">
            <span class="halo" aria-hidden="true"></span>
            <span class="halo halo-2" aria-hidden="true"></span>
            <PortraitStage
              :emotion="heroine.情绪"
              :portraits="LVQINGQING_PORTRAITS"
              :extra-images="lqqEmotionExtraImages"
              :override-images="lqqActiveOutfit.images"
              :override-key="lqqActiveOutfit.spec ? `outfit:${lqqActiveOutfit.spec.id}` : undefined"
              :outfit-label="lqqActiveOutfit.spec?.outfit?.shortLabel"
              :battle-auto-tag="lqqActiveOutfit.battleAuto"
              heroine-name="吕青青"
              :floor-id="floorId ?? 0"
              :chat-seed="fame.seed"
            />
          </div>

          <div v-if="lqqOwnedOutfits.length > 0" class="wardrobe-bar">
            <button
              type="button"
              class="wardrobe-pill"
              :class="{ 'is-custom': Boolean(lqqActiveOutfit.spec), 'is-battle': lqqActiveOutfit.battleAuto }"
              :aria-expanded="wardrobeOpenFor === '吕青青'"
              @click="toggleWardrobe('吕青青')"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4a2 2 0 1 1 2 2l5.5 3.6a1.4 1.4 0 0 1-.8 2.6H5.3a1.4 1.4 0 0 1-.8-2.6L10 6" />
                <path d="M5 17h14" />
              </svg>
              <span>
                {{
                  lqqActiveOutfit.battleAuto
                    ? `备战：${lqqActiveOutfit.spec?.outfit?.shortLabel}`
                    : lqqActiveOutfit.spec
                      ? `穿搭：${lqqActiveOutfit.spec.outfit?.shortLabel}`
                      : '穿搭：日常（随情绪）'
                }}
              </span>
              <svg class="wardrobe-chev" :class="{ 'is-open': wardrobeOpenFor === '吕青青' }" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4.5 6.5L8 10l3.5-3.5" />
              </svg>
            </button>

            <div v-if="wardrobeOpenFor === '吕青青'" class="wardrobe-drawer">
              <button
                type="button"
                class="wardrobe-opt"
                :class="{ 'is-active': !shopView.equippedOutfits['吕青青'] }"
                @click="$emit('equip-outfit', { heroine: '吕青青', outfitId: null }); wardrobeOpenFor = null"
              >
                日常（随情绪）
              </button>
              <button
                v-for="o in lqqOwnedOutfits"
                :key="o.id"
                type="button"
                class="wardrobe-opt"
                :class="{ 'is-active': shopView.equippedOutfits['吕青青'] === o.id }"
                @click="$emit('equip-outfit', { heroine: '吕青青', outfitId: o.id }); wardrobeOpenFor = null"
              >
                {{ o.outfit?.shortLabel || o.name }}
              </button>
            </div>
          </div>

          <ShapingMeter
            :value="heroine.塑形度"
            :stage="lqqShownStage"
            :pending-threshold="lvqingqingPendingThreshold"
            :lock-status="lvqingqingLockStatus"
            :lock-label="lvqingqingLockLabel"
          />

          <div class="info-row">
            <EmotionCard :emotion="heroine.情绪" />
            <VoiceCard :voice="heroine.心声" />
          </div>

          <p class="card stage-line">{{ lqqStageLine }}</p>
        </main>
      </template>

      <template v-else-if="isWttShown">
        <div class="blush-glow b1" aria-hidden="true"></div>
        <div class="blush-glow b2" aria-hidden="true"></div>
        <div class="petals" aria-hidden="true">
          <span
            v-for="(p, idx) in PETALS"
            :key="idx"
            class="petal"
            :class="{ soft: p.soft }"
            :style="{
              left: p.left,
              width: `${p.w}px`,
              height: `${p.h}px`,
              animationDuration: p.dur,
              animationDelay: p.delay,
              '--drift-x': p.drift,
              '--spin': p.spin,
            }"
          >
            <i :style="{ animationDuration: p.sway }"></i>
          </span>
        </div>

        <main class="stack stage-stack">
          <div class="portrait-zone">
            <span class="halo halo-wtt" aria-hidden="true"></span>
            <PortraitStage
              :emotion="wutiantian.情绪"
              :portrait-key="makeWutiantianPortraitKey(wttShownStage, wutiantian.情绪)"
              :portraits="WUTIANTIAN_PORTRAIT_POOL"
              :extra-images="wttEmotionExtraImages"
              :override-images="wttActiveOutfit.images"
              :override-key="wttActiveOutfit.spec ? `outfit:${wttActiveOutfit.spec.id}:${wttShownStage}` : undefined"
              :outfit-label="wttActiveOutfit.spec?.outfit?.shortLabel"
              :battle-auto-tag="wttActiveOutfit.battleAuto"
              heroine-name="吴恬恬"
              :floor-id="floorId ?? 0"
              :chat-seed="fame.seed"
            />
          </div>

          <div v-if="wttOwnedOutfits.length > 0" class="wardrobe-bar">
            <button
              type="button"
              class="wardrobe-pill is-wtt"
              :class="{ 'is-custom': Boolean(wttActiveOutfit.spec), 'is-battle': wttActiveOutfit.battleAuto }"
              :aria-expanded="wardrobeOpenFor === '吴恬恬'"
              @click="toggleWardrobe('吴恬恬')"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4a2 2 0 1 1 2 2l5.5 3.6a1.4 1.4 0 0 1-.8 2.6H5.3a1.4 1.4 0 0 1-.8-2.6L10 6" />
                <path d="M5 17h14" />
              </svg>
              <span>
                {{
                  wttActiveOutfit.battleAuto
                    ? `备战：${wttActiveOutfit.spec?.outfit?.shortLabel}`
                    : wttActiveOutfit.spec
                      ? `穿搭：${wttActiveOutfit.spec.outfit?.shortLabel}`
                      : '穿搭：日常（随情绪）'
                }}
              </span>
              <svg class="wardrobe-chev" :class="{ 'is-open': wardrobeOpenFor === '吴恬恬' }" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4.5 6.5L8 10l3.5-3.5" />
              </svg>
            </button>

            <div v-if="wardrobeOpenFor === '吴恬恬'" class="wardrobe-drawer">
              <button
                type="button"
                class="wardrobe-opt"
                :class="{ 'is-active': !shopView.equippedOutfits['吴恬恬'] }"
                @click="$emit('equip-outfit', { heroine: '吴恬恬', outfitId: null }); wardrobeOpenFor = null"
              >
                日常（随情绪）
              </button>
              <button
                v-for="o in wttOwnedOutfits"
                :key="o.id"
                type="button"
                class="wardrobe-opt"
                :class="{ 'is-active': shopView.equippedOutfits['吴恬恬'] === o.id }"
                @click="$emit('equip-outfit', { heroine: '吴恬恬', outfitId: o.id }); wardrobeOpenFor = null"
              >
                {{ o.outfit?.shortLabel || o.name }}
              </button>
            </div>
          </div>

          <NutritionMeter
            :value="wutiantian.养分值"
            :settled-stage="wttShownStage"
          />

          <div class="info-row">
            <EmotionCard :emotion="wutiantian.情绪" />
            <VoiceCard :voice="wutiantian.心声" />
          </div>

          <p class="card stage-line">{{ wttStageLine }}</p>
        </main>
      </template>

      <template v-else>
        <div class="mint-glow m1" aria-hidden="true"></div>
        <div class="mint-glow m2" aria-hidden="true"></div>
        <div class="candy-stars" aria-hidden="true">
          <span
            v-for="(s, idx) in CANDY_STARS"
            :key="idx"
            class="candy-star"
            :class="`is-${s.tint}`"
            :style="{
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDuration: s.dur,
              animationDelay: s.delay,
            }"
          ></span>
        </div>

        <main class="stack stage-stack">
          <div class="portrait-zone">
            <span class="halo halo-tss" aria-hidden="true"></span>
            <PortraitStage
              :emotion="tansangsang.情绪"
              :portraits="TANSANGSANG_PORTRAITS"
              heroine-name="谭丧丧"
              :floor-id="floorId ?? 0"
              :chat-seed="fame.seed"
            />
          </div>

          <ShapingMeter
            label="融化度"
            :hint-badge="tansangsang.爱恋确认 ? '每日冷却 -30' : undefined"
            :stage-labels="TSS_STAGE_LABELS"
            :fill-gradient="TSS_METER_GRADIENT"
            :value="tansangsang.融化度"
            :stage="tssShownStage"
            :pending-threshold="tssPendingThreshold"
            :lock-status="tssLockStatus"
            :lock-label="tssLockLabel"
          />

          <div class="info-row">
            <EmotionCard :emotion="tansangsang.情绪" />
            <VoiceCard :voice="tansangsang.心声" />
          </div>

          <p class="card stage-line">{{ tssStageLine }}</p>
        </main>
      </template>
    </div>

    <SpecialButton
      :pending-milestones="pendingMilestones"
      :busy="actionBusy"
      @trigger="$emit('special-event')"
      @trigger-milestone="$emit('trigger-milestone', $event)"
    />

    <CompanyMapPanel
      ref="mapPanelRef"
      :day="day"
      :player-location="playerLocation"
      :heroine-location="heroine.位置"
      :heroine-entries="heroineEntries"
      :occupants="occupants"
      :roster="roster"
      :archive="archive"
      :shop-view="shopView"
      :wutiantian-joined="wutiantian.已入园 === true"
      :tansangsang-joined="tansangsang.已入园 === true"
      :busy="mapBusy"
      :notice="mapNotice"
      :can-edit="canEditMap"
      @start-battle="$emit('start-battle', $event)"
      @dispatch-out="$emit('dispatch-out', $event)"
      @dispatch-recall="$emit('dispatch-recall', $event)"
      @map-travel="$emit('map-travel', $event)"
      @shop-order="$emit('shop-order', $event)"
      @equip-outfit="$emit('equip-outfit', $event)"
    />

    <RosterPanel
      ref="rosterPanelRef"
      :roster="roster"
      :archive="archive"
      :busy="mapBusy"
      :can-edit="canEditMap"
      :notice="rosterNotice"
      @open-dispatch="handleOpenDispatch"
    />

    <FamePanel
      :day="day"
      :fame="fame"
      :archive="archive"
    />

    <CgGalleryPanel
      ref="cgGalleryRef"
      :items="cgItems"
    />
  </section>
</template>

<style scoped>
.stage-line { width:100%; margin:0; color:var(--c-text-primary); font-size:13.5px; line-height:1.8; overflow-wrap:anywhere; }
.info-row { grid-template-columns:minmax(0, 0.85fr) minmax(0, 1.15fr); align-items:stretch; }

/* Outer park chassis: locked deep starry-indigo glass across all heroines (zero flash on tab switch) */
.lq-root {
  --c-text-primary: #eef2ff;
  --c-text-muted: rgba(230, 236, 255, 0.65);
  --c-surface: rgba(14, 19, 48, 0.72);
  --c-surface-strong: rgba(20, 26, 58, 0.84);
  --c-border-glass: rgba(255, 255, 255, 0.16);
  --c-bar-track: rgba(0, 0, 0, 0.38);
  --c-primary: #8b7cf6;
  --c-accent: var(--c-accent-raw);
  --c-stage: var(--c-stage-raw);
  --shadow-tint: 0%;

  position: relative;
  overflow: hidden;
  max-width: 470px;
  margin-inline: auto;
  border-radius: 18px;
  border: 1px solid var(--c-border-glass);
  background:
    radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.06), transparent 70%),
    linear-gradient(160deg, #101538 0%, #0a0e27 55%, #150f2e 100%);
  box-shadow:
    0 0 34px rgba(124, 108, 246, 0.26),
    0 14px 40px rgba(0, 0, 0, 0.45);
  padding: 16px 14px 14px;
}

.lq-root.is-compact {
  --c-stage: #60a5fa;
  --c-accent: #6ec3e8;
}

/* Multi-heroine compact pill switcher (auto-adapts 2-col or 3-col) */
.heroine-tabs {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  margin-top: 11px;
  padding: 5px;
  border-radius: 14px;
  background: rgba(11, 15, 38, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.13);
}

.heroine-tabs.is-triple {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}

.heroine-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  padding: 6px 6px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(230, 236, 255, 0.7);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.2px;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.22s ease, border-color 0.22s ease, color 0.22s ease, box-shadow 0.22s ease;
}

.heroine-tabs.is-triple .heroine-tab {
  flex-direction: column;
  gap: 3px;
  padding: 5px 4px;
  font-size: 12px;
}

.tab-main {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
}

@media (max-width: 390px) {
  .heroine-tab {
    gap: 4px;
    padding: 6px 4px;
    font-size: 11.5px;
  }
  .heroine-tabs.is-triple .heroine-tab {
    padding: 5px 2px;
    font-size: 11px;
  }
  .tab-stage {
    font-size: 9.5px;
    padding: 1px 5px;
  }
}

.heroine-tab:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.07);
}

.heroine-tab.is-active-lqq {
  color: #eef2ff;
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.42), rgba(56, 189, 248, 0.24));
  border-color: rgba(165, 180, 252, 0.56);
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.28);
}

.heroine-tab.is-active-wtt {
  color: #fff1f7;
  background: linear-gradient(135deg, rgba(219, 85, 146, 0.44), rgba(244, 168, 204, 0.24));
  border-color: rgba(249, 168, 212, 0.62);
  box-shadow: 0 4px 14px rgba(236, 72, 153, 0.3);
}

.heroine-tab.is-active-tss {
  color: #ecfdf5;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.42), rgba(244, 114, 182, 0.22));
  border-color: rgba(110, 231, 183, 0.6);
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.28);
}

.tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.tab-dot-lqq { background: #818cf8; box-shadow: 0 0 7px #818cf8; }
.tab-dot-wtt { background: #f9a8d4; box-shadow: 0 0 8px #f472b6; }
.tab-dot-tss { background: #6ee7b7; box-shadow: 0 0 8px #34d399; }

.tab-stage {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(226, 232, 255, 0.72);
  white-space: nowrap;
}
.is-active-lqq .tab-stage {
  background: rgba(15, 23, 66, 0.52);
  color: #c7d2fe;
}
.is-active-wtt .tab-stage {
  background: rgba(54, 18, 44, 0.56);
  color: #fbcfe8;
}
.is-active-tss .tab-stage {
  background: rgba(8, 46, 42, 0.62);
  color: #a7f3d0;
}

.tab-pulse-gold {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #fbbf24;
  flex-shrink: 0;
  animation: tab-gold-pulse 1.8s infinite;
}
@keyframes tab-gold-pulse {
  0% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.72); }
  70% { box-shadow: 0 0 0 6px rgba(251, 191, 36, 0); }
  100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0); }
}

/* Isolated Heroine Stage Frame */
.heroine-stage {
  position: relative;
  overflow: hidden;
  margin-top: 12px;
  border-radius: 16px;
  padding: 12px 11px 12px;
  transition: background 0.32s ease, border-color 0.32s ease, box-shadow 0.32s ease;
}

.stage-stack {
  margin-top: 0;
  z-index: 3;
}

/* ===== Lvqingqing Stage: Starry Indigo Aurora ===== */
.stage-lqq {
  border: 1px solid rgba(165, 180, 252, 0.22);
  background:
    radial-gradient(circle at 50% 0%, rgba(165, 180, 252, 0.1), transparent 68%),
    linear-gradient(165deg, #141a46 0%, #0c1130 58%, #1a1238 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.aurora {
  position: absolute;
  width: 55%;
  height: 60%;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.4;
  pointer-events: none;
  mix-blend-mode: screen;
}
.aurora.a1 { top: -22%; left: -12%; background: #7c6cf6; animation: aurora-drift-1 22s ease-in-out infinite alternate; }
.aurora.a2 { bottom: -28%; right: -10%; background: #2dd4bf; animation: aurora-drift-2 26s ease-in-out infinite alternate; }
.aurora.a3 { top: 30%; left: 38%; width: 34%; height: 40%; background: #f472b6; opacity: 0.26; animation: aurora-drift-3 30s ease-in-out infinite alternate; }

@keyframes aurora-drift-1 { from { transform: translate(0, 0) scale(1); } to { transform: translate(26%, 18%) scale(1.15); } }
@keyframes aurora-drift-2 { from { transform: translate(0, 0) scale(1.1); } to { transform: translate(-22%, -14%) scale(0.95); } }
@keyframes aurora-drift-3 { from { transform: translate(-10%, 6%) scale(1); } to { transform: translate(14%, -12%) scale(1.2); } }

.particles { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.particles i {
  position: absolute;
  bottom: -12px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.9), color-mix(in srgb, var(--c-accent) 70%, transparent) 60%, transparent 75%);
  opacity: 0;
  animation: particle-rise linear infinite;
}
.particles i:nth-child(1) { left: 6%;  width: 5px; height: 5px; animation-duration: 11s; animation-delay: 0s; }
.particles i:nth-child(2) { left: 17%; width: 3px; height: 3px; animation-duration: 14s; animation-delay: 2.5s; }
.particles i:nth-child(3) { left: 31%; width: 6px; height: 6px; animation-duration: 12s; animation-delay: 5s; }
.particles i:nth-child(4) { left: 46%; width: 4px; height: 4px; animation-duration: 16s; animation-delay: 1.2s; }
.particles i:nth-child(5) { left: 58%; width: 5px; height: 5px; animation-duration: 13s; animation-delay: 4s; }
.particles i:nth-child(6) { left: 69%; width: 3px; height: 3px; animation-duration: 15s; animation-delay: 6.5s; }
.particles i:nth-child(7) { left: 81%; width: 6px; height: 6px; animation-duration: 11s; animation-delay: 3s; }
.particles i:nth-child(8) { left: 92%; width: 4px; height: 4px; animation-duration: 14s; animation-delay: 7.5s; }

@keyframes particle-rise {
  0%   { transform: translateY(0) translateX(0); opacity: 0; }
  12%  { opacity: 0.85; }
  80%  { opacity: 0.5; }
  100% { transform: translateY(-560px) translateX(18px); opacity: 0; }
}

/* ===== Wu Tiantian Stage: Night Sakura Moonlight (Deep Rose-Plum Velvet + Silver-Pink Petals) ===== */
.stage-wtt {
  --c-text-primary: #fff3f8;
  --c-text-muted: rgba(252, 224, 238, 0.72);
  --c-surface: rgba(31, 15, 38, 0.74);
  --c-surface-strong: rgba(46, 22, 49, 0.84);
  --c-border-glass: rgba(249, 182, 214, 0.28);
  --c-bar-track: rgba(10, 4, 16, 0.46);
  --c-primary: #f472b6;
  --c-accent: var(--c-accent-raw);
  --shadow-tint: 0%;

  border: 1px solid rgba(249, 178, 212, 0.38);
  background:
    radial-gradient(circle at 50% -6%, rgba(255, 228, 242, 0.2), transparent 56%),
    radial-gradient(circle at 14% 22%, rgba(236, 72, 153, 0.2), transparent 46%),
    radial-gradient(circle at 88% 82%, rgba(244, 180, 216, 0.18), transparent 48%),
    linear-gradient(165deg, #2b1430 0%, #1c0e25 52%, #29122e 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 226, 240, 0.22),
    0 0 26px rgba(236, 108, 169, 0.2);
  color: var(--c-text-primary);
}

.stage-wtt :deep(.card) {
  box-shadow: 0 6px 18px rgba(10, 4, 18, 0.34);
}

.stage-wtt :deep(.portrait-frame) {
  border-color: color-mix(in srgb, var(--c-accent) 42%, rgba(249, 168, 212, 0.56));
  background: radial-gradient(circle at 50% 22%, rgba(255, 224, 240, 0.22), rgba(32, 14, 38, 0.86) 76%);
  box-shadow:
    0 10px 28px rgba(10, 4, 18, 0.52),
    0 0 26px rgba(244, 114, 182, 0.28);
}

.blush-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(56px);
  pointer-events: none;
}
.blush-glow.b1 {
  top: -20%;
  left: -10%;
  width: 58%;
  height: 52%;
  background: rgba(244, 114, 182, 0.34);
  animation: blush-drift 16s ease-in-out infinite alternate;
}
.blush-glow.b2 {
  bottom: -22%;
  right: -12%;
  width: 56%;
  height: 52%;
  background: rgba(255, 224, 240, 0.22);
  animation: blush-drift 20s ease-in-out infinite alternate-reverse;
}
@keyframes blush-drift {
  from { transform: translate(0, 0) scale(1); }
  to { transform: translate(16%, 10%) scale(1.1); }
}

.petals {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 2;
}

.petal {
  position: absolute;
  top: -22px;
  opacity: 0;
  animation: petal-fall linear infinite;
  will-change: transform, opacity;
}

.petal i {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 85% 15% 75% 25% / 75% 25% 85% 15%;
  background: linear-gradient(135deg, #ffffff 0%, #ffe0f0 48%, #f9a8d4 100%);
  box-shadow: 0 0 8px rgba(255, 210, 232, 0.55);
  animation: petal-sway ease-in-out infinite alternate;
}

.petal.soft i {
  background: linear-gradient(135deg, #ffffff 0%, #fff0f7 60%, #fbcfe8 100%);
}

@keyframes petal-fall {
  0%   { transform: translate3d(0, -18px, 0) rotate(0deg); opacity: 0; }
  10%  { opacity: 0.9; }
  78%  { opacity: 0.78; }
  100% { transform: translate3d(var(--drift-x, 24px), 780px, 0) rotate(var(--spin, 240deg)); opacity: 0; }
}

@keyframes petal-sway {
  0%   { transform: translateX(-7px) rotateX(0deg) rotateY(0deg); }
  50%  { transform: translateX(7px) rotateX(34deg) rotateY(40deg); }
  100% { transform: translateX(-5px) rotateX(-24deg) rotateY(72deg); }
}

/* ===== Tan Sangsang Stage: Mint Star-Candy Night (Deep Mint-Jade + Strawberry Sugar Sparkles) ===== */
.stage-tss {
  --c-text-primary: #effdf8;
  --c-text-muted: rgba(209, 250, 236, 0.72);
  --c-surface: rgba(12, 34, 38, 0.76);
  --c-surface-strong: rgba(17, 46, 48, 0.86);
  --c-border-glass: rgba(110, 231, 183, 0.28);
  --c-bar-track: rgba(6, 18, 20, 0.48);
  --c-primary: #34d399;
  --c-accent: var(--c-accent-raw);
  --shadow-tint: 0%;

  border: 1px solid rgba(110, 231, 183, 0.38);
  background:
    radial-gradient(circle at 50% -6%, rgba(167, 243, 208, 0.18), transparent 56%),
    radial-gradient(circle at 14% 24%, rgba(16, 185, 129, 0.22), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(251, 113, 133, 0.18), transparent 48%),
    linear-gradient(165deg, #102a2c 0%, #0b1b24 52%, #191830 100%);
  box-shadow:
    inset 0 1px 0 rgba(167, 243, 208, 0.22),
    0 0 26px rgba(52, 211, 153, 0.18);
  color: var(--c-text-primary);
}

.stage-tss :deep(.card) {
  box-shadow: 0 6px 18px rgba(4, 16, 18, 0.36);
}

.stage-tss :deep(.portrait-frame) {
  border-color: color-mix(in srgb, var(--c-accent) 42%, rgba(110, 231, 183, 0.56));
  background: radial-gradient(circle at 50% 22%, rgba(167, 243, 208, 0.2), rgba(11, 29, 34, 0.88) 76%);
  box-shadow:
    0 10px 28px rgba(4, 16, 18, 0.52),
    0 0 24px rgba(52, 211, 153, 0.24);
}

.mint-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(56px);
  pointer-events: none;
}
.mint-glow.m1 {
  top: -18%;
  left: -10%;
  width: 56%;
  height: 50%;
  background: rgba(52, 211, 153, 0.3);
  animation: blush-drift 17s ease-in-out infinite alternate;
}
.mint-glow.m2 {
  bottom: -20%;
  right: -12%;
  width: 52%;
  height: 48%;
  background: rgba(251, 113, 133, 0.22);
  animation: blush-drift 21s ease-in-out infinite alternate-reverse;
}

.candy-stars {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 2;
}

.candy-star {
  position: absolute;
  bottom: -14px;
  clip-path: polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%);
  opacity: 0;
  animation: candy-star-rise linear infinite;
}
.candy-star.is-mint {
  background: #a7f3d0;
  box-shadow: 0 0 8px rgba(110, 231, 183, 0.72);
}
.candy-star.is-pink {
  background: #fda4af;
  box-shadow: 0 0 8px rgba(251, 113, 133, 0.7);
}
@keyframes candy-star-rise {
  0%   { transform: translateY(0) rotate(0deg) scale(0.8); opacity: 0; }
  14%  { opacity: 0.85; }
  80%  { opacity: 0.55; }
  100% { transform: translateY(-560px) rotate(140deg) scale(1.1); opacity: 0; }
}

.halo-tss {
  opacity: 0.55;
  filter: blur(20px);
}

/* Portrait stage & conic halo */
.portrait-zone {
  --pws: min(76vw, 310px);
  --pwh: calc(var(--pws) * 1216 / 832);
  position: relative;
  width: 100%;
  display: flex;
  justify-content: center;
}

.halo {
  position: absolute;
  top: calc(14px + var(--pwh) / 2);
  left: 50%;
  width: calc(var(--pws) * 1.24);
  aspect-ratio: 1;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    color-mix(in srgb, var(--c-accent) 65%, transparent) 70deg,
    transparent 150deg,
    color-mix(in srgb, var(--c-stage) 55%, transparent) 250deg,
    transparent 330deg
  );
  filter: blur(15px);
  opacity: 0.75;
  animation: halo-rotate 11s linear infinite;
  pointer-events: none;
}
.halo-2 {
  width: calc(var(--pws) * 1.06);
  filter: blur(26px);
  opacity: 0.4;
  animation-duration: 17s;
  animation-direction: reverse;
}
.halo-wtt {
  opacity: 0.56;
  filter: blur(20px);
}

@keyframes halo-rotate {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}

.wardrobe-bar {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: -4px;
}

.wardrobe-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(165, 180, 252, 0.32);
  background: rgba(15, 22, 54, 0.72);
  color: rgba(230, 236, 255, 0.88);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.18s ease, background 0.18s ease;
}

.wardrobe-pill.is-wtt {
  border-color: rgba(249, 168, 212, 0.38);
  background: rgba(46, 20, 48, 0.74);
  color: #fce7f3;
}

.wardrobe-pill.is-custom {
  border-color: rgba(125, 211, 252, 0.6);
  background: rgba(14, 116, 144, 0.28);
  color: #f0f9ff;
}

.wardrobe-pill.is-battle {
  border-color: rgba(252, 165, 165, 0.68);
  background: rgba(153, 27, 27, 0.42);
  color: #fff1f2;
}

.wardrobe-pill svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

.wardrobe-chev {
  transition: transform 0.2s ease;
}

.wardrobe-chev.is-open {
  transform: rotate(180deg);
}

.wardrobe-drawer {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
  padding: 7px 8px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(10, 14, 34, 0.82);
}

.wardrobe-opt {
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(226, 232, 255, 0.78);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.wardrobe-opt.is-active {
  border-color: rgba(249, 168, 212, 0.68);
  background: rgba(244, 114, 182, 0.24);
  color: #ffffff;
}
</style>
