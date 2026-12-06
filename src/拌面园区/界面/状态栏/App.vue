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
import { Schema, type MapLocation } from '../../schema';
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
  getPendingWutiantianStories,
  resolveLvqingqingStage,
  sortPendingMilestones,
  type StoryMilestoneMeta,
  type StoryMilestonesMap,
} from '../../story-milestones';
import { executeStoryMilestone, readChatStoryMilestones } from './story-scripts';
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
const effectiveLvqingqingStage = computed(() =>
  resolveLvqingqingStage(
    data.value.吕青青.塑形度,
    data.value.吕青青.爱恋确认,
    milestones.value,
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
const pendingMilestones = computed<StoryMilestoneMeta[]>(() => {
  const list: StoryMilestoneMeta[] = [];
  if (lvqingqingLockState.value.status === 'ready' && lvqingqingLockState.value.milestone) {
    list.push(lvqingqingLockState.value.milestone);
  }
  const dayJoins = getPendingDayJoinMilestones(
    data.value.系统.天数,
    data.value.吴恬恬.已入园,
    milestones.value,
    milestoneViewCtx.value,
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

onMounted(() => {
  if (props.source === 'tavern') {
    void ensureFamePersistedOnLatestFloor();
    floorTimer = setInterval(() => {
      latestFloorId.value = readLatestFloorId();
      canEditMap.value = checkIsLatestFloor();
      archive.value = readRosterArchive(props.source);
      milestones.value = readChatStoryMilestones(props.source);
      const loadedFame = readParkFame(props.source);
      if (loadedFame.exists) {
        rawFame.value = loadedFame.state;
      } else if (canEditMap.value) {
        void ensureFamePersistedOnLatestFloor();
      }
    }, 2000);
  } else {
    rawFame.value = settleParkFameForDay(
      undefined,
      data.value.系统.天数,
      archive.value,
      DEFAULT_FAME_SEED,
    ).state;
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
    const plan = applyMapTravelState(
      data.value,
      archive.value,
      payload.destination,
      payload.companionIds,
    );
    await writeLatestStatData(plan.nextData);

    const prompt = buildMapTravelPrompt(payload.reasonInput, plan);
    await sendMapTravelPrompt(props.source, prompt);

    if (plan.mode === 'park_private_move' && plan.companionNames.length > 0) {
      mapNotice.value = `已单独带 ${plan.companionNames.join('、')} 前往 ${plan.to}`;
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
    :heroine="data.吕青青"
    :wutiantian="data.吴恬恬"
    :effective-stage="effectiveLvqingqingStage"
    :heroine-lock-state="lvqingqingLockState"
    :pending-milestones="pendingMilestones"
    :action-busy="pending || mapBusy"
    :player-location="data.系统.玩家位置"
    :heroine-entries="heroineEntries"
    :occupants="occupants"
    :roster="data.名册"
    :archive="archive"
    :fame="fame"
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
