<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import LvqingqingPanel from './components/lvqingqing/LvqingqingPanel.vue';
import { useDataStore, resolvePreviewData } from './store';
import { requestTimeAdvance } from './time-advance';
import { requestArenaBattle } from './arena-battle';
import {
  applyDispatchOut,
  applyDispatchRecall,
  buildDispatchOutPrompt,
  buildDispatchRecallPrompt,
  sendDispatchPrompt,
  type DispatchAssignment,
} from './dispatch';
import { applyMapTravelState, buildMapTravelPrompt, sendMapTravelPrompt } from './map-travel';
import { isMeowLocation, Schema, type MapLocation } from '../../schema';
import { resolveImpressionColorHex, type RolledHeteromorph } from '../../heteromorph-pool';
import {
  DEFAULT_FAME_SEED,
  generateRandomFameSeed,
  readParkFame,
  settleParkFameForDay,
  writeParkFame,
  type ParkFameState,
} from '../../park-fame';
import {
  getHeroineLockState,
  getPendingDayJoinMilestones,
  getPendingMeowFirstVisitMilestone,
  getPendingWutiantianStories,
  resolveLvqingqingStage,
  resolveTansangsangStage,
  sortPendingMilestones,
  type StoryMilestoneMeta,
  type StoryMilestonesMap,
} from '../../story-milestones';
import { executeStoryMilestone, readChatStoryMilestones } from './story-scripts';
import {
  resolveCgGalleryItems,
  type CgGalleryMap,
  type ResolvedCgItem,
} from '../../cg-catalog';
import {
  readChatCgGallery,
  scanTavernFloorsForCgGallery,
  syncGlobalCgIds,
  writeChatCgGallery,
} from './cg-gallery';
import {
  applyShopOrder,
  resolveShopView,
  setHeroineEquippedOutfit,
  settleShopStateForDay,
  type OutfitHeroineId,
  type ParkShopState,
  type ResolvedShopView,
} from '../../shop-catalog';
import {
  buildShopOrderPrompt,
  readShopState,
  sendShopOrderPrompt,
  writeShopState,
} from './shop';
import type { HeroineMapEntry, MapOccupant } from './map-data';
import { readRosterArchive, writeRosterArchive, type RosterArchiveMap } from './roster-archive';

const props = defineProps<{ source: 'tavern' | 'preview' }>();
const store = props.source === 'tavern' ? useDataStore() : undefined;
const preview = props.source === 'preview' ? ref<Schema>(resolvePreviewData()) : undefined;
const data = computed(() => store?.data ?? preview!.value);

function readCurrentFloorId(): number {
  if (props.source !== 'tavern') return 0;
  if (typeof getCurrentMessageId !== 'function') return 0;
  const id = Number(getCurrentMessageId());
  return Number.isFinite(id) && id >= 0 ? id : 0;
}

function checkIsLatestFloor() {
  if (props.source === 'preview') return true;
  if (typeof getCurrentMessageId !== 'function' || typeof getLastMessageId !== 'function') return true;
  return getCurrentMessageId() === getLastMessageId();
}

function readLatestFloorId(): number | undefined {
  if (props.source !== 'tavern') return undefined;
  if (typeof getLastMessageId !== 'function') return undefined;
  const id = Number(getLastMessageId());
  return Number.isFinite(id) && id >= 0 ? id : undefined;
}

const floorId = readCurrentFloorId();
const latestFloorId = ref<number | undefined>(readLatestFloorId());
const canEditMap = ref(checkIsLatestFloor());
const archive = ref<RosterArchiveMap>(readRosterArchive(props.source));
const milestones = ref<StoryMilestonesMap>(readChatStoryMilestones(props.source));
const chatCgGallery = ref<CgGalleryMap>(readChatCgGallery(props.source));
const globalCgIds = ref<Set<string>>(syncGlobalCgIds([]));
const initialShopLoaded = readShopState(props.source);
const rawShopState = ref<ParkShopState>(
  initialShopLoaded.exists
    ? initialShopLoaded.state
    : settleShopStateForDay(undefined, data.value.系统.天数, archive.value).state,
);
const initialFameLoaded = readParkFame(props.source);
const initialFameSeed =
  props.source === 'tavern'
    ? (initialFameLoaded.exists
        ? initialFameLoaded.state.seed
        : canEditMap.value
          ? generateRandomFameSeed()
          : DEFAULT_FAME_SEED)
    : DEFAULT_FAME_SEED;
const milestoneViewCtx = computed(() => ({
  currentFloorId: props.source === 'tavern' ? floorId : undefined,
  latestFloorId: latestFloorId.value,
}));
const rawFame = ref<ParkFameState>(
  initialFameLoaded.exists
    ? initialFameLoaded.state
    : settleParkFameForDay(
        undefined,
        data.value.系统.天数,
        archive.value,
        initialFameSeed,
        milestoneViewCtx.value,
      ).state,
);
const fame = computed<ParkFameState>(
  () =>
    settleParkFameForDay(
      rawFame.value,
      data.value.系统.天数,
      archive.value,
      rawFame.value.seed,
      milestoneViewCtx.value,
    ).state,
);
const settledShopState = computed<ParkShopState>(
  () =>
    settleShopStateForDay(
      rawShopState.value,
      data.value.系统.天数,
      archive.value,
      milestoneViewCtx.value,
    ).state,
);
const shopView = computed<ResolvedShopView>(() =>
  resolveShopView(settledShopState.value, archive.value, milestoneViewCtx.value, data.value.系统.天数),
);
const effectiveLvqingqingStage = computed(() =>
  resolveLvqingqingStage(
    data.value.吕青青.塑形度,
    data.value.吕青青.爱恋确认,
    milestones.value,
    milestoneViewCtx.value,
  ),
);
const effectiveTansangsangStage = computed(() =>
  resolveTansangsangStage(
    data.value.谭丧丧.融化度,
    data.value.谭丧丧.爱恋确认,
    milestones.value,
    milestoneViewCtx.value,
  ),
);
const cgItems = computed<ResolvedCgItem[]>(() =>
  resolveCgGalleryItems(
    data.value,
    effectiveLvqingqingStage.value,
    milestones.value,
    chatCgGallery.value,
    globalCgIds.value,
    milestoneViewCtx.value,
  ),
);
const lvqingqingLockState = computed(() =>
  getHeroineLockState(
    '吕青青',
    data.value.吕青青.塑形度,
    data.value.吕青青.爱恋确认,
    milestones.value,
    milestoneViewCtx.value,
  ),
);
const tansangsangLockState = computed(() =>
  data.value.谭丧丧.已入园
    ? getHeroineLockState(
        '谭丧丧',
        data.value.谭丧丧.融化度,
        data.value.谭丧丧.爱恋确认,
        milestones.value,
        milestoneViewCtx.value,
      )
    : { status: 'none' as const, milestone: null },
);
const pendingMilestones = computed<StoryMilestoneMeta[]>(() => {
  const list: StoryMilestoneMeta[] = [];
  if (lvqingqingLockState.value.status === 'ready' && lvqingqingLockState.value.milestone) {
    list.push(lvqingqingLockState.value.milestone);
  }
  if (tansangsangLockState.value.status === 'ready' && tansangsangLockState.value.milestone) {
    list.push(tansangsangLockState.value.milestone);
  }
  const dayJoins = getPendingDayJoinMilestones(
    data.value.系统.天数,
    data.value.吴恬恬.已入园,
    milestones.value,
    milestoneViewCtx.value,
    data.value.谭丧丧.已入园,
  );
  const wttStories = getPendingWutiantianStories(
    data.value.系统.天数,
    data.value.吴恬恬.已入园,
    data.value.吴恬恬.已结算阶段,
    milestones.value,
    milestoneViewCtx.value,
  );
  list.push(...dayJoins, ...wttStories);
  return sortPendingMilestones(list);
});
const message = ref('');
const pending = ref(false);
const mapBusy = ref(false);
const mapNotice = ref('');
const rosterNotice = ref('');
let floorTimer: ReturnType<typeof setInterval> | undefined;

async function ensureFamePersistedOnLatestFloor() {
  if (props.source !== 'tavern' || !canEditMap.value) return;
  const loaded = readParkFame('tavern');
  const seed = loaded.exists ? loaded.state.seed : rawFame.value.seed;
  const res = settleParkFameForDay(
    loaded.exists ? loaded.state : undefined,
    data.value.系统.天数,
    archive.value,
    seed,
    { latestFloorId: latestFloorId.value },
  );
  rawFame.value = res.state;
  if (!loaded.exists || res.changed) {
    await writeParkFame('tavern', res.state);
  }
}

async function syncCgGalleryState() {
  if (props.source === 'tavern') {
    const stored = readChatCgGallery('tavern');
    const scanMaxFloor = canEditMap.value ? latestFloorId.value : floorId;
    const scanned = scanTavernFloorsForCgGallery(stored, data.value.系统.天数, scanMaxFloor);
    chatCgGallery.value = scanned.next;
    if (canEditMap.value && scanned.changed) {
      await writeChatCgGallery('tavern', scanned.next);
    }
  }
  const unlockedNow = cgItems.value.filter(i => i.unlockedInChat).map(i => i.entry.id);
  if (unlockedNow.length > 0) {
    globalCgIds.value = syncGlobalCgIds(unlockedNow);
  }
}

async function ensureShopPersistedOnLatestFloor() {
  if (props.source !== 'tavern' || !canEditMap.value) return;
  const loaded = readShopState('tavern');
  const res = settleShopStateForDay(
    loaded.exists ? loaded.state : undefined,
    data.value.系统.天数,
    archive.value,
    { latestFloorId: latestFloorId.value },
  );
  rawShopState.value = res.state;
  if (!loaded.exists || res.changed) {
    await writeShopState('tavern', res.state);
  }
}

onMounted(() => {
  if (props.source === 'tavern') {
    void ensureFamePersistedOnLatestFloor();
    void ensureShopPersistedOnLatestFloor();
    void syncCgGalleryState();
    floorTimer = setInterval(() => {
      latestFloorId.value = readLatestFloorId();
      canEditMap.value = checkIsLatestFloor();
      archive.value = readRosterArchive(props.source);
      milestones.value = readChatStoryMilestones(props.source);
      void syncCgGalleryState();
      const loadedFame = readParkFame(props.source);
      if (loadedFame.exists) {
        rawFame.value = loadedFame.state;
      } else if (canEditMap.value) {
        void ensureFamePersistedOnLatestFloor();
      }
      const loadedShop = readShopState(props.source);
      if (loadedShop.exists) {
        rawShopState.value = loadedShop.state;
      } else if (canEditMap.value) {
        void ensureShopPersistedOnLatestFloor();
      }
    }, 2000);
  } else {
    rawFame.value = settleParkFameForDay(
      undefined,
      data.value.系统.天数,
      archive.value,
      DEFAULT_FAME_SEED,
    ).state;
    rawShopState.value = settleShopStateForDay(
      rawShopState.value,
      data.value.系统.天数,
      archive.value,
    ).state;
    void syncCgGalleryState();
  }
});

onBeforeUnmount(() => {
  if (floorTimer !== undefined) clearInterval(floorTimer);
});

const heroineEntries = computed<HeroineMapEntry[]>(() => {
  const list: HeroineMapEntry[] = [
    {
      id: '吕青青',
      name: '吕青青',
      location: data.value.吕青青.位置,
      colorHex: '#6393df',
      stageLabel: effectiveLvqingqingStage.value,
    },
  ];
  if (data.value.吴恬恬.已入园) {
    list.push({
      id: '吴恬恬',
      name: '吴恬恬',
      location: data.value.吴恬恬.位置,
      colorHex: '#f48fb1',
      stageLabel: data.value.吴恬恬.已结算阶段,
    });
  }
  if (data.value.谭丧丧.已入园) {
    list.push({
      id: '谭丧丧',
      name: '谭丧丧',
      location: data.value.谭丧丧.位置,
      colorHex: '#6ee7b7',
      stageLabel: effectiveTansangsangStage.value,
    });
  }
  return list;
});

const occupants = computed<MapOccupant[]>(() => {
  const list: MapOccupant[] = [
    { id: 'player', name: '你', kind: 'player', location: data.value.系统.玩家位置 },
    { id: 'lvqingqing', name: '吕青青', kind: 'heroine', location: data.value.吕青青.位置, color: '#6393df' },
  ];
  if (data.value.吴恬恬.已入园) {
    list.push({
      id: 'wutiantian',
      name: '吴恬恬',
      kind: 'heroine',
      location: data.value.吴恬恬.位置,
      color: '#f48fb1',
    });
  }
  if (data.value.谭丧丧.已入园) {
    list.push({
      id: 'tansangsang',
      name: '谭丧丧',
      kind: 'heroine',
      location: data.value.谭丧丧.位置,
      color: '#6ee7b7',
    });
  }
  for (const [name, member] of Object.entries(data.value.名册)) {
    list.push({
      id: `roster:${name}`,
      name,
      kind: 'npc',
      location: member.位置,
      color: resolveImpressionColorHex(member.印象颜色),
    });
  }
  return list;
});

async function writeLatestStatData(validated: Schema) {
  if (props.source === 'preview') {
    preview!.value = validated;
    return;
  }
  store!.data = validated;
  const messageId = getCurrentMessageId();
  await updateVariablesWith(
    vars => {
      vars.stat_data = validated;
      return vars;
    },
    { type: 'message', message_id: messageId },
  );
}

async function handleDispatchOut(payload: { assignments: DispatchAssignment[]; note: string }) {
  if (pending.value || mapBusy.value) return;
  canEditMap.value = checkIsLatestFloor();
  if (!canEditMap.value) {
    mapNotice.value = '仅最新楼层可进行异种娘指派';
    return;
  }
  pending.value = true;
  mapBusy.value = true;
  try {
    const { nextData, nextArchive, dispatched } = applyDispatchOut(
      data.value,
      archive.value,
      payload.assignments,
    );
    if (dispatched.length === 0) return;

    await writeRosterArchive(props.source, nextArchive);
    archive.value = nextArchive;
    await writeLatestStatData(nextData);

    const prompt = buildDispatchOutPrompt(payload.note, nextData, dispatched);
    await sendDispatchPrompt(props.source, prompt);

    const summary = dispatched.map(d => `${d.name}→${d.jobTitle}`).join('、');
    mapNotice.value = `已完成外派：${summary}`;
    rosterNotice.value = `已将 ${dispatched.map(d => d.name).join('、')} 外派至城市岗位`;
  } catch (error) {
    console.error('[拌面园区]', error);
    mapNotice.value = '外派指派失败，请重试';
  } finally {
    pending.value = false;
    mapBusy.value = false;
  }
}

async function handleDispatchRecall(payload: { names: string[]; note: string }) {
  if (pending.value || mapBusy.value) return;
  canEditMap.value = checkIsLatestFloor();
  if (!canEditMap.value) {
    mapNotice.value = '仅最新楼层可收回外派成员';
    return;
  }
  pending.value = true;
  mapBusy.value = true;
  try {
    const { nextData, nextArchive, recalled, skippedForCap } = applyDispatchRecall(
      data.value,
      archive.value,
      payload.names,
    );
    if (recalled.length === 0) {
      mapNotice.value = skippedForCap.length > 0 ? '在园名册已满，请先外派其他成员' : '未找到可收回的成员';
      return;
    }

    await writeRosterArchive(props.source, nextArchive);
    archive.value = nextArchive;
    await writeLatestStatData(nextData);

    const prompt = buildDispatchRecallPrompt(payload.note, nextData, recalled);
    await sendDispatchPrompt(props.source, prompt);

    const namesText = recalled.map(r => r.name).join('、');
    mapNotice.value = `已收回 ${namesText} 至园区办公区报到`;
    rosterNotice.value = `已将 ${namesText} 召回园区（保留新职业与制服）`;
  } catch (error) {
    console.error('[拌面园区]', error);
    mapNotice.value = '收回外派失败，请重试';
  } finally {
    pending.value = false;
    mapBusy.value = false;
  }
}

async function handleMapTravel(payload: {
  destination: MapLocation;
  companionIds: string[];
  reasonInput: string;
  captureNewHeteromorph?: boolean;
}) {
  if (pending.value || mapBusy.value) return;
  canEditMap.value = checkIsLatestFloor();
  if (!canEditMap.value) {
    mapNotice.value = '仅最新楼层可出发移动';
    return;
  }
  pending.value = true;
  mapBusy.value = true;
  try {
    // First-ever portal departure to Meow Planet automatically triggers Tan Sangsang's arrival story!
    if (isMeowLocation(payload.destination)) {
      const firstMeowStory = getPendingMeowFirstVisitMilestone(
        data.value.谭丧丧.已入园,
        milestones.value,
        milestoneViewCtx.value,
      );
      if (firstMeowStory) {
        const res = await executeStoryMilestone(
          props.source,
          firstMeowStory.id,
          data.value,
          milestones.value,
          archive.value,
        );
        milestones.value = res.nextMilestones;
        if (res.nextFame) {
          rawFame.value = res.nextFame;
        }
        if (props.source === 'preview') {
          preview!.value = res.nextData;
        } else {
          latestFloorId.value = readLatestFloorId();
          canEditMap.value = checkIsLatestFloor();
        }
        void syncCgGalleryState();
        mapNotice.value = res.notice || '首次前往喵星触发邂逅剧情，谭丧丧已正式入园！';
        return;
      }
    }

    const plan = applyMapTravelState(
      data.value,
      archive.value,
      payload.destination,
      payload.companionIds,
      { captureNewHeteromorph: payload.captureNewHeteromorph },
    );
    await writeLatestStatData(plan.nextData);

    const prompt = buildMapTravelPrompt(payload.reasonInput, plan);
    await sendMapTravelPrompt(props.source, prompt);

    if (plan.mode === 'park_private_move' && plan.companionNames.length > 0) {
      mapNotice.value = `已单独带 ${plan.companionNames.join('、')} 前往 ${plan.to}`;
    } else if (plan.mode === 'meow_outbound') {
      mapNotice.value = plan.moved
        ? `已开启传送门前往 ${plan.to}`
        : `停留在 ${plan.to} 继续探索`;
    } else if (plan.mode === 'return_to_park') {
      mapNotice.value =
        plan.companionNames.length > 0
          ? `已携 ${plan.companionNames.join('、')} 返回园区 ${plan.to}`
          : `已返回园区 ${plan.to}`;
    } else {
      mapNotice.value = plan.moved
        ? `已从 ${plan.from} 前往 ${plan.to}`
        : `停留在 ${plan.to} 开启行动`;
    }
  } catch (error) {
    console.error('[拌面园区]', error);
    mapNotice.value = '行程发送失败，请重试';
  } finally {
    pending.value = false;
    mapBusy.value = false;
  }
}

async function handleEquipOutfit(payload: { heroine: OutfitHeroineId; outfitId: string | null }) {
  const nextState = setHeroineEquippedOutfit(settledShopState.value, payload.heroine, payload.outfitId);
  rawShopState.value = nextState;
  await writeShopState(props.source, nextState);
}

async function handleShopOrder(payload: { itemIds: string[]; reasonInput: string }) {
  if (pending.value || mapBusy.value) return;
  canEditMap.value = checkIsLatestFloor();
  if (!canEditMap.value) {
    mapNotice.value = '仅最新楼层可网购下单';
    return;
  }
  pending.value = true;
  mapBusy.value = true;
  try {
    const orderFloorId = props.source === 'tavern' ? (latestFloorId.value ?? floorId) + 1 : 0;
    const baseState = settledShopState.value;
    const result = applyShopOrder(
      baseState,
      archive.value,
      payload.itemIds,
      data.value.系统.天数,
      orderFloorId,
      { wutiantianJoined: data.value.吴恬恬.已入园 === true },
    );
    if (!result.ok) {
      mapNotice.value = result.error;
      return;
    }

    let effectiveStat = data.value;
    let wttNutritionApplied:
      | { delta: number; before: number; after: number; settledStage: Schema['吴恬恬']['已结算阶段'] }
      | undefined;

    // Unconditional immediate ±50 nutrition update for weekly-limited diet capsule / high-calorie dessert
    // (preserves settledStage so body-type transition follows next-day settlement rules).
    if (result.wttNutritionDelta !== 0 && data.value.吴恬恬.已入园) {
      const before = data.value.吴恬恬.养分值;
      const after = Math.max(0, Math.min(200, Math.round(before + result.wttNutritionDelta)));
      effectiveStat = Schema.parse({
        ...data.value,
        吴恬恬: {
          ...data.value.吴恬恬,
          养分值: after,
        },
      });
      await writeLatestStatData(effectiveStat);
      wttNutritionApplied = {
        delta: result.wttNutritionDelta,
        before,
        after,
        settledStage: effectiveStat.吴恬恬.已结算阶段,
      };
    }

    await writeShopState(props.source, result.nextState);
    rawShopState.value = result.nextState;

    const nextView = resolveShopView(result.nextState, archive.value, {}, effectiveStat.系统.天数);
    const prompt = buildShopOrderPrompt(
      payload.reasonInput,
      effectiveStat,
      result.purchased,
      result.totalCost,
      nextView.credits,
      wttNutritionApplied,
    );
    await sendShopOrderPrompt(props.source, prompt);

    const names = result.purchased.map(it => it.name).join('、');
    const nutHint = wttNutritionApplied
      ? `（吴恬恬养分 ${wttNutritionApplied.before}→${wttNutritionApplied.after}）`
      : '';
    mapNotice.value = `已下单 ${names}（-${result.totalCost} 点 · 秒达）${nutHint}`;
  } catch (error) {
    console.error('[拌面园区]', error);
    mapNotice.value = '网购下单失败，请重试';
  } finally {
    pending.value = false;
    mapBusy.value = false;
  }
}

async function startArenaBattle(payload: { fighterInput: string; opponent: RolledHeteromorph }) {
  if (pending.value || mapBusy.value) return;
  canEditMap.value = checkIsLatestFloor();
  if (!canEditMap.value) {
    mapNotice.value = '仅最新楼层可开启战斗';
    return;
  }
  pending.value = true;
  mapBusy.value = true;
  try {
    const notice = await requestArenaBattle(props.source, payload.fighterInput, data.value, payload.opponent);
    if (notice) mapNotice.value = notice;
  } catch (error) {
    console.error('[拌面园区]', error);
    mapNotice.value = '战斗指令发送失败，请重试';
  } finally {
    pending.value = false;
    mapBusy.value = false;
  }
}

async function advance() {
  if (pending.value) return;
  pending.value = true;
  try {
    message.value = await requestTimeAdvance(props.source, data.value, effectiveLvqingqingStage.value);
  } catch (error) {
    console.error(error);
    message.value = '发送失败，请检查聊天记录后重试。';
  } finally {
    pending.value = false;
  }
}

async function handleTriggerMilestone(milestoneId: string) {
  if (pending.value || mapBusy.value) return;
  canEditMap.value = checkIsLatestFloor();
  if (!canEditMap.value) {
    message.value = '仅最新楼层可开启专属剧情。';
    return;
  }
  pending.value = true;
  mapBusy.value = true;
  try {
    const res = await executeStoryMilestone(
      props.source,
      milestoneId,
      data.value,
      milestones.value,
      archive.value,
    );
    milestones.value = res.nextMilestones;
    if (res.nextFame) {
      rawFame.value = res.nextFame;
    }
    if (props.source === 'preview') {
      preview!.value = res.nextData;
    } else {
      latestFloorId.value = readLatestFloorId();
      canEditMap.value = checkIsLatestFloor();
    }
    void syncCgGalleryState();
    message.value = res.notice;
  } catch (error) {
    console.error('[拌面园区]', error);
    message.value = '专属剧情开启失败，请重试。';
  } finally {
    pending.value = false;
    mapBusy.value = false;
  }
}
</script>

<template>
  <LvqingqingPanel
    player-name="你"
    :day="data.系统.天数"
    :time-slot="data.系统.时段"
    :in-battle="data.系统.战斗中"
    :heroine="data.吕青青"
    :wutiantian="data.吴恬恬"
    :tansangsang="data.谭丧丧"
    :effective-stage="effectiveLvqingqingStage"
    :effective-tss-stage="effectiveTansangsangStage"
    :heroine-lock-state="lvqingqingLockState"
    :tansangsang-lock-state="tansangsangLockState"
    :pending-milestones="pendingMilestones"
    :action-busy="pending || mapBusy"
    :player-location="data.系统.玩家位置"
    :heroine-entries="heroineEntries"
    :occupants="occupants"
    :roster="data.名册"
    :archive="archive"
    :fame="fame"
    :shop-view="shopView"
    :cg-items="cgItems"
    :floor-id="floorId"
    :map-busy="mapBusy"
    :map-notice="mapNotice"
    :roster-notice="rosterNotice"
    :can-edit-map="canEditMap"
    :auto-tutorial-allowed="source === 'tavern' && canEditMap && floorId === 0"
    @special-event="advance"
    @trigger-milestone="handleTriggerMilestone"
    @start-battle="startArenaBattle"
    @dispatch-out="handleDispatchOut"
    @dispatch-recall="handleDispatchRecall"
    @map-travel="handleMapTravel"
    @shop-order="handleShopOrder"
    @equip-outfit="handleEquipOutfit"
  />
  <p v-if="message" class="notice" role="status">{{ message }}</p>
</template>

<style scoped>
.notice {
  max-width: 470px;
  margin: 10px auto;
  font-size: 13px;
  color: #a6a6b7;
  text-align: right;
}
</style>
