<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  DEFAULT_LOCATION,
  isAwayLocation,
  isCityLocation,
  isCompanyLocation,
  isMeowLocation,
  ROSTER_SOFT_CAP,
  type CompanyLocation,
  type MapLocation,
  type RosterMember,
} from '../../../schema';
import {
  COMPANY_FLOORS,
  COMPANY_ROOM_MAP,
  type HeroineMapEntry,
  type MapOccupant,
  type RoomIconKey,
} from '../map-data';
import { createOpponentPreview, type ArenaOpponentPreview } from '../arena-battle';
import { resolveImpressionColorHex, type RolledHeteromorph } from '../../../heteromorph-pool';
import type { RosterArchiveMap } from '../roster-archive';
import type { DispatchAssignment } from '../dispatch';
import type { OutfitHeroineId, ResolvedShopView } from '../../../shop-catalog';
import DispatchDialog from './DispatchDialog.vue';
import ShopDialog from './ShopDialog.vue';
import CityMapView from './CityMapView.vue';
import MeowMapView from './MeowMapView.vue';
import { getHeroineChibi } from '../heroine-chibi-art';

const props = defineProps<{
  day: number;
  playerLocation: MapLocation;
  heroineLocation: MapLocation;
  heroineEntries?: HeroineMapEntry[];
  occupants: MapOccupant[];
  roster: Record<string, RosterMember>;
  archive: RosterArchiveMap;
  shopView: ResolvedShopView;
  wutiantianJoined: boolean;
  tansangsangJoined?: boolean;
  busy: boolean;
  notice: string;
  canEdit: boolean;
}>();

const emit = defineEmits<{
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

function resolveInitialSelected(loc: string): CompanyLocation {
  return isCompanyLocation(loc) ? loc : DEFAULT_LOCATION;
}

const mapView = ref<'park' | 'city' | 'meow'>(
  isMeowLocation(props.playerLocation)
    ? 'meow'
    : isCityLocation(props.playerLocation)
      ? 'city'
      : 'park',
);
const selectedId = ref<CompanyLocation>(resolveInitialSelected(props.playerLocation));

watch(
  () => props.playerLocation,
  next => {
    if (isCompanyLocation(next)) {
      selectedId.value = next;
    } else if (isMeowLocation(next)) {
      mapView.value = 'meow';
    } else if (isCityLocation(next)) {
      mapView.value = 'city';
    }
  },
);

const occupantsByRoom = computed(() => {
  const map: Record<string, MapOccupant[]> = {};
  for (const occ of props.occupants) {
    if (!isCompanyLocation(occ.location)) continue;
    const key = occ.location;
    if (!map[key]) map[key] = [];
    map[key].push(occ);
  }
  return map;
});

const selectedRoom = computed(() => COMPANY_ROOM_MAP[selectedId.value]);
const selectedOccupants = computed(() => occupantsByRoom.value[selectedId.value] ?? []);
const playerAtSelected = computed(() => props.playerLocation === selectedId.value);
const playerInCity = computed(() => isCityLocation(props.playerLocation));
const playerInMeow = computed(() => isMeowLocation(props.playerLocation));
const playerAway = computed(() => isAwayLocation(props.playerLocation));
const rosterCount = computed(() => Object.keys(props.roster).length);
const rosterSlotsLeft = computed(() => Math.max(0, ROSTER_SOFT_CAP - rosterCount.value));
const isArenaSelected = computed(() => selectedId.value === '训练场/斗兽场');
const isOfficeSelected = computed(() => selectedId.value === '老板办公室');
const isWorkAreaSelected = computed(() => selectedId.value === '办公区');
const dispatchedCount = computed(() => Object.keys(props.archive).length);

const resolvedHeroines = computed<HeroineMapEntry[]>(() =>
  props.heroineEntries && props.heroineEntries.length > 0
    ? props.heroineEntries
    : [
        {
          id: '吕青青',
          name: '吕青青',
          location: props.heroineLocation,
          colorHex: '#6393df',
          stageLabel: '核心主角',
        },
      ],
);

// All characters currently outside the park (city or Meow Planet) with the player (forced to return together on return-to-park).
const awayOutingParty = computed(() => {
  const list: Array<{ id: string; name: string; colorHex: string }> = [];
  for (const h of resolvedHeroines.value) {
    if (isAwayLocation(h.location)) {
      list.push({ id: `heroine:${h.id}`, name: h.name, colorHex: h.colorHex });
    }
  }
  for (const [name, member] of Object.entries(props.roster)) {
    if (isAwayLocation(member.位置)) {
      list.push({ id: `roster:${name}`, name, colorHex: resolveImpressionColorHex(member.印象颜色) });
    }
  }
  return list;
});

// Selectable characters for park-internal private bring-along dialog.
const parkBringOptions = computed(() => {
  const list: Array<{
    id: string;
    name: string;
    kind: 'heroine' | 'roster';
    location: MapLocation;
    colorHex: string;
    alreadyAtTarget: boolean;
  }> = resolvedHeroines.value.map(h => ({
    id: `heroine:${h.id}`,
    name: h.name,
    kind: 'heroine',
    location: h.location,
    colorHex: h.colorHex,
    alreadyAtTarget: h.location === selectedId.value,
  }));
  for (const [name, member] of Object.entries(props.roster)) {
    list.push({
      id: `roster:${name}`,
      name,
      kind: 'roster',
      location: member.位置,
      colorHex: resolveImpressionColorHex(member.印象颜色),
      alreadyAtTarget: member.位置 === selectedId.value,
    });
  }
  return list;
});

const selectedRoomExistingNpcs = computed(() =>
  selectedOccupants.value.filter(occ => occ.kind !== 'player').map(occ => occ.name),
);

const battleDialog = ref<HTMLDialogElement>();
const dispatchDialogRef = ref<InstanceType<typeof DispatchDialog>>();
const shopDialogRef = ref<InstanceType<typeof ShopDialog>>();
const parkMoveDialog = ref<HTMLDialogElement>();
const tourInlineMode = ref<'none' | 'park-move' | 'battle'>('none');

const fighterInput = ref('');
const opponentPreview = ref<ArenaOpponentPreview>(createOpponentPreview());
const fighterCandidates = computed(() => [
  ...resolvedHeroines.value.map(h => h.name),
  ...Object.keys(props.roster),
]);

const parkSelectedCompanions = ref<string[]>([]);
const parkMoveActionInput = ref('');
const parkReturnCaptureMeow = ref(true);

function openBattleDialog() {
  if (props.busy || !props.canEdit) return;
  tourInlineMode.value = 'none';
  opponentPreview.value = createOpponentPreview();
  fighterInput.value = '';
  if (battleDialog.value?.open) battleDialog.value.close();
  battleDialog.value?.showModal();
}

function openDispatchDialog(initialMode: 'out' | 'recall' = 'out') {
  if (props.busy || !props.canEdit) return;
  dispatchDialogRef.value?.open(initialMode);
}

function openShopDialog(initialTab: 'shop' | 'warehouse' = 'shop') {
  if (props.busy) return;
  shopDialogRef.value?.open(initialTab);
}

function openParkMoveDialog() {
  if (props.busy || !props.canEdit || playerAtSelected.value) return;
  tourInlineMode.value = 'none';
  parkSelectedCompanions.value = [];
  parkMoveActionInput.value = '';
  parkReturnCaptureMeow.value = rosterSlotsLeft.value > 0;
  if (parkMoveDialog.value?.open) parkMoveDialog.value.close();
  parkMoveDialog.value?.showModal();
}

function closeParkMoveDialog() {
  if (tourInlineMode.value === 'park-move') tourInlineMode.value = 'none';
  if (parkMoveDialog.value?.open) parkMoveDialog.value.close();
}

function toggleParkCompanion(id: string) {
  const idx = parkSelectedCompanions.value.indexOf(id);
  if (idx >= 0) {
    parkSelectedCompanions.value.splice(idx, 1);
  } else {
    parkSelectedCompanions.value.push(id);
  }
}

function submitParkMove() {
  if (tourInlineMode.value !== 'none') return;
  if (props.busy || !props.canEdit) return;
  const destination = selectedId.value;
  // Returning from city or Meow Planet always brings all away companions home together (zero uncheck).
  const companionIds = playerAway.value
    ? awayOutingParty.value.map(c => c.id)
    : [...parkSelectedCompanions.value];
  const reasonInput = parkMoveActionInput.value.trim();
  const captureFlag = playerInMeow.value ? rosterSlotsLeft.value > 0 && parkReturnCaptureMeow.value : undefined;
  closeParkMoveDialog();
  emit('map-travel', {
    destination,
    companionIds,
    reasonInput,
    captureNewHeteromorph: captureFlag,
  });
}

function closeTourPreviews() {
  tourInlineMode.value = 'none';
  if (parkMoveDialog.value?.open) parkMoveDialog.value.close();
  if (battleDialog.value?.open) battleDialog.value.close();
  shopDialogRef.value?.close();
}

function openTourParkMove(preferredRoom: CompanyLocation = '调教室') {
  closeTourPreviews();
  mapView.value = 'park';
  const targetRoom: CompanyLocation =
    props.playerLocation === preferredRoom ? '老板卧室' : preferredRoom;
  selectedId.value = targetRoom;
  parkSelectedCompanions.value = [];
  parkMoveActionInput.value = '';
  tourInlineMode.value = 'park-move';
  parkMoveDialog.value?.show();
}

function openTourBattle() {
  closeTourPreviews();
  mapView.value = 'park';
  selectedId.value = '训练场/斗兽场';
  opponentPreview.value = createOpponentPreview();
  fighterInput.value = '';
  tourInlineMode.value = 'battle';
  battleDialog.value?.show();
}

function rerollTourOpponent() {
  rerollOpponent();
}

function openTourShop() {
  closeTourPreviews();
  mapView.value = 'park';
  selectedId.value = '办公区';
  shopDialogRef.value?.openTourPreview('专属换装');
}

function cycleTourShopCategory() {
  shopDialogRef.value?.cycleTourCategory();
}

defineExpose({
  openDispatchDialog,
  openShopDialog,
  getMapView: () => mapView.value,
  setMapView: (view: 'park' | 'city' | 'meow') => {
    mapView.value = view;
  },
  selectRoom,
  openTourParkMove,
  openTourBattle,
  rerollTourOpponent,
  openTourShop,
  cycleTourShopCategory,
  closeTourPreviews,
});

function rerollOpponent() {
  opponentPreview.value = createOpponentPreview();
}

function appendFighter(name: string) {
  const current = fighterInput.value;
  if (!current.trim()) {
    fighterInput.value = name;
    return;
  }
  if (current.includes(name)) return;
  fighterInput.value = `${current}${/[，。！？、\s]$/.test(current) ? '' : ' '}${name}`;
}

function closeBattleDialog() {
  if (tourInlineMode.value === 'battle') tourInlineMode.value = 'none';
  if (battleDialog.value?.open) battleDialog.value.close();
}

function submitBattle() {
  if (tourInlineMode.value !== 'none') return;
  const text = fighterInput.value.trim();
  const opponent = opponentPreview.value.spec;
  closeBattleDialog();
  emit('start-battle', { fighterInput: text, opponent });
}

function occupantsIn(roomId: CompanyLocation) {
  return occupantsByRoom.value[roomId] ?? [];
}

function chibiOccupantsIn(roomId: CompanyLocation) {
  return occupantsIn(roomId).filter(occ => occ.kind === 'heroine' && Boolean(getHeroineChibi(occ.name)));
}

function pillOccupantsIn(roomId: CompanyLocation) {
  return occupantsIn(roomId).filter(occ => !(occ.kind === 'heroine' && Boolean(getHeroineChibi(occ.name))));
}

function hasPlayer(roomId: CompanyLocation) {
  return props.playerLocation === roomId;
}

function hasNpc(roomId: CompanyLocation) {
  return occupantsIn(roomId).some(occ => occ.kind !== 'player');
}

function occClass(occ: MapOccupant) {
  if (occ.kind === 'player') return 'occ-player';
  if (occ.kind === 'heroine') return 'occ-npc';
  return 'occ-roster';
}

function occStyle(occ: MapOccupant) {
  if (occ.kind !== 'player' && occ.color) {
    return { '--occ-color': occ.color };
  }
  return undefined;
}

function selectRoom(roomId: CompanyLocation) {
  selectedId.value = roomId;
}

function iconPaths(icon: RoomIconKey): string[] {
  switch (icon) {
    case 'office':
      return ['M4 19h16', 'M6 19V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12', 'M9 10h6', 'M9 14h4'];
    case 'bedroom':
      return ['M3 18v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5', 'M3 15h18', 'M7 11V9a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2'];
    case 'dorm':
      return ['M4 11l8-6 8 6', 'M6 10v9h12v-9', 'M10 19v-5h4v5'];
    case 'desk':
      return ['M3 10h18', 'M5 10v9', 'M19 10v9', 'M8 6h8v4H8z'];
    case 'dining':
      return ['M6 4v7a2 2 0 0 0 2 2v7', 'M9 4v4', 'M16 4v16', 'M16 4c2.2 0 3 2 3 4.5S18.2 13 16 13'];
    case 'medical':
      return ['M12 6v12', 'M6 12h12', 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z'];
    case 'arena':
      return ['M12 3l8 4v6c0 4.5-3.2 7.2-8 8-4.8-.8-8-3.5-8-8V7l8-4z', 'M9 12l2 2 4-4'];
    case 'training':
      return ['M12 4a4 4 0 0 1 4 4v2H8V8a4 4 0 0 1 4-4z', 'M6 10h12v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-9z', 'M12 14v2'];
  }
}
</script>

<template>
  <section class="map-section" aria-label="园区与城市地图">
    <div class="map-header">
      <div class="map-title-group">
        <svg class="title-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
          <path d="M9 4v14" />
          <path d="M15 6v14" />
        </svg>
        <span class="map-title">
          {{ mapView === 'park' ? '园区平面图' : mapView === 'city' ? '城市大地图' : '喵星地图' }}
        </span>
      </div>

      <div class="view-switch" role="tablist" aria-label="地图视图切换">
        <button
          type="button"
          role="tab"
          class="view-tab"
          :class="{ 'is-active': mapView === 'park' }"
          :aria-selected="mapView === 'park'"
          @click="mapView = 'park'"
        >
          园区室内
        </button>
        <button
          type="button"
          role="tab"
          class="view-tab"
          :class="{ 'is-active': mapView === 'city' }"
          :aria-selected="mapView === 'city'"
          data-tour="city-map-tab"
          @click="mapView = 'city'"
        >
          城市大地图
          <span v-if="dispatchedCount > 0" class="tab-badge">{{ dispatchedCount }}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="view-tab view-tab-meow"
          :class="{ 'is-active': mapView === 'meow' }"
          :aria-selected="mapView === 'meow'"
          data-tour="meow-map-tab"
          @click="mapView = 'meow'"
        >
          喵星地图
        </button>
      </div>
    </div>

    <template v-if="mapView === 'park'">
      <div v-if="playerAway" class="away-banner" :class="{ 'is-meow-away': playerInMeow }">
        <span>
          {{
            playerInMeow
              ? `当前位于${playerLocation}（点击房间可开传送门带全员返园）`
              : `当前位于城外 · ${playerLocation}（点击房间可带全员返回园区）`
          }}
        </span>
        <button type="button" class="away-jump-btn" @click="mapView = playerInMeow ? 'meow' : 'city'">
          {{ playerInMeow ? '回喵星地图' : '回大地图' }}
        </button>
      </div>

      <div class="floor-stack" data-tour="park-map">
        <div v-for="floor in COMPANY_FLOORS" :key="floor.code" class="floor-row">
          <div class="floor-rail" :class="{ 'is-basement': floor.code === 'B1', 'is-top': floor.code === '3F' }">
            <span class="floor-code">{{ floor.code }}</span>
          </div>

          <div class="room-grid" :class="`cols-${floor.columns}`">
            <button
              v-for="room in floor.rooms"
              :key="room.id"
              type="button"
              class="room-tile"
              :data-tour="room.id === '训练场/斗兽场' ? 'room-arena' : room.id === '办公区' ? 'room-workarea' : undefined"
              :class="{
                'is-selected': selectedId === room.id,
                'is-player': hasPlayer(room.id),
                'is-together': hasPlayer(room.id) && hasNpc(room.id),
                'has-image': Boolean(room.imageUrl),
                'has-chibi-1': chibiOccupantsIn(room.id).length === 1,
                'has-chibi-2': chibiOccupantsIn(room.id).length === 2,
                'has-chibi-3': chibiOccupantsIn(room.id).length >= 3,
                'is-arena-room': room.id === '训练场/斗兽场',
                'is-training-room': room.id === '调教室',
              }"
              :style="room.imageUrl ? { backgroundImage: `url(${room.imageUrl})` } : undefined"
              @click="selectRoom(room.id)"
            >
              <span v-if="room.imageUrl" class="tile-scrim" aria-hidden="true"></span>
              <div class="tile-top">
                <svg class="room-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path v-for="(d, idx) in iconPaths(room.icon)" :key="idx" :d="d" />
                </svg>
                <span class="room-name">{{ room.shortTitle }}</span>
              </div>

              <div class="tile-occupants">
                <span
                  v-for="occ in pillOccupantsIn(room.id)"
                  :key="occ.id"
                  class="occ-pill"
                  :class="occClass(occ)"
                  :style="occStyle(occ)"
                >
                  <i class="pill-dot" aria-hidden="true"></i>
                  {{ occ.name }}
                </span>
              </div>

              <div
                v-if="chibiOccupantsIn(room.id).length > 0"
                class="tile-chibi-stage"
                :aria-label="chibiOccupantsIn(room.id).map(c => c.name).join('、') + '在此'"
              >
                <span
                  v-for="chibi in chibiOccupantsIn(room.id)"
                  :key="chibi.id"
                  class="chibi-token"
                  :class="chibi.name === '吴恬恬' ? 'is-wtt' : chibi.name === '谭丧丧' ? 'is-tss' : 'is-lqq'"
                  :title="chibi.name"
                >
                  <img
                    class="chibi-sprite"
                    :src="getHeroineChibi(chibi.name)"
                    :alt="chibi.name"
                    draggable="false"
                  />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="room-detail card">
        <div
          v-if="selectedRoom.imageUrl"
          class="detail-banner"
          :style="{ backgroundImage: `url(${selectedRoom.imageUrl})` }"
        ></div>

        <div class="detail-head">
          <div class="detail-title-wrap">
            <span class="detail-floor">{{ selectedRoom.floor }}</span>
            <strong class="detail-name">{{ selectedRoom.shortTitle }}</strong>
          </div>
          <div class="detail-who">
            <template v-if="selectedOccupants.length > 0">
              <span
                v-for="occ in selectedOccupants"
                :key="occ.id"
                class="occ-pill"
                :class="[occClass(occ), { 'has-chibi-mini': occ.kind === 'heroine' && Boolean(getHeroineChibi(occ.name)) }]"
                :style="occStyle(occ)"
              >
                <img
                  v-if="occ.kind === 'heroine' && getHeroineChibi(occ.name)"
                  class="pill-chibi-mini"
                  :src="getHeroineChibi(occ.name)"
                  :alt="occ.name"
                  draggable="false"
                />
                <i v-else class="pill-dot" aria-hidden="true"></i>
                {{ occ.name }}
              </span>
            </template>
            <span v-else class="detail-empty">暂无人员</span>
          </div>
        </div>

        <p class="detail-desc">{{ selectedRoom.description }}</p>

        <div v-if="isWorkAreaSelected" class="shop-mini-bar">
          <span class="shop-mini-credits">信用点：<strong>{{ shopView.credits.toLocaleString('en-US') }}</strong></span>
          <span class="shop-mini-sep" aria-hidden="true">·</span>
          <button type="button" class="shop-mini-link" @click="openShopDialog('warehouse')">
            仓库已拥有 {{ shopView.ownedUniqueCount }} 件
          </button>
        </div>

        <div class="detail-footer">
          <span class="detail-notice" role="status">
            {{ notice || (!canEdit ? '历史楼层仅供查看' : '') }}
          </span>
          <div class="detail-actions">
            <template v-if="isOfficeSelected">
              <button
                v-if="!playerAtSelected"
                type="button"
                class="move-btn btn-secondary"
                :disabled="busy || !canEdit"
                @click="openParkMoveDialog"
              >
                {{ playerAway ? '返回此室' : '前往' }}
              </button>
              <button
                type="button"
                class="move-btn"
                :disabled="busy || !canEdit"
                @click="openDispatchDialog('out')"
              >
                异种娘指派
              </button>
            </template>

            <template v-else-if="isWorkAreaSelected">
              <button
                v-if="!playerAtSelected"
                type="button"
                class="move-btn btn-secondary"
                :disabled="busy || !canEdit"
                @click="openParkMoveDialog"
              >
                {{ playerAway ? '返回此室' : '前往' }}
              </button>
              <button
                type="button"
                class="move-btn shop-btn"
                :disabled="busy"
                @click="openShopDialog('shop')"
              >
                乌托邦网购
              </button>
            </template>

            <button
              v-else-if="isArenaSelected"
              type="button"
              class="move-btn arena-btn"
              :disabled="busy || !canEdit"
              @click="openBattleDialog"
            >
              {{ busy ? '开启中…' : '安排战斗' }}
            </button>

            <button
              v-else
              type="button"
              class="move-btn"
              :class="{ 'is-here': playerAtSelected }"
              :disabled="busy || !canEdit || playerAtSelected"
              @click="openParkMoveDialog"
            >
              {{
                playerAtSelected
                  ? '当前在此'
                  : busy
                    ? '移动中…'
                    : playerAway
                      ? '返回此室'
                      : '前往此处'
              }}
            </button>
          </div>
        </div>
      </div>
    </template>

    <CityMapView
      v-else-if="mapView === 'city'"
      :player-location="playerLocation"
      :heroine-location="heroineLocation"
      :heroine-entries="resolvedHeroines"
      :roster="roster"
      :archive="archive"
      :busy="busy"
      :can-edit="canEdit"
      :notice="notice"
      @map-travel="$emit('map-travel', $event)"
      @return-park-tab="mapView = 'park'"
    />

    <MeowMapView
      v-else
      :player-location="playerLocation"
      :heroine-location="heroineLocation"
      :heroine-entries="resolvedHeroines"
      :roster="roster"
      :tansangsang-joined="tansangsangJoined"
      :busy="busy"
      :can-edit="canEdit"
      :notice="notice"
      @map-travel="$emit('map-travel', $event)"
      @return-park-tab="mapView = 'park'"
    />

    <DispatchDialog
      ref="dispatchDialogRef"
      :roster="roster"
      :archive="archive"
      :day="day"
      :busy="busy"
      :can-edit="canEdit"
      @dispatch-out="$emit('dispatch-out', $event)"
      @dispatch-recall="$emit('dispatch-recall', $event)"
    />

    <ShopDialog
      ref="shopDialogRef"
      :shop-view="shopView"
      :wutiantian-joined="wutiantianJoined"
      :busy="busy"
      :can-edit="canEdit"
      @place-order="$emit('shop-order', $event)"
      @equip-outfit="$emit('equip-outfit', $event)"
    />

    <!-- Park room travel dialog: either mandatory full-party return from city, or private bring-along inside park -->
    <dialog
      ref="parkMoveDialog"
      class="battle-dialog park-move-dialog"
      :class="{ 'is-tour-inline': tourInlineMode === 'park-move' }"
      data-tour="travel-modal"
      aria-labelledby="park-move-title"
    >
      <form method="dialog" @submit.prevent="submitParkMove">
        <h3 id="park-move-title">
          {{
            playerInMeow
              ? `传送门返回园区 · ${selectedRoom.shortTitle}`
              : playerInCity
                ? `返回园区 · ${selectedRoom.shortTitle}`
                : `前往 ${selectedRoom.shortTitle}`
          }}
        </h3>

        <div class="opponent-box">
          <div class="opponent-head">
            <span class="opponent-tag">
              {{
                playerInMeow
                  ? `离开「${playerLocation}」返回园区`
                  : playerInCity
                    ? `从城外「${playerLocation}」返回`
                    : `目的地 · ${selectedRoom.floor} ${selectedRoom.shortTitle}`
              }}
            </span>
          </div>
          <p class="opponent-line">
            目的地当前有：{{ selectedRoomExistingNpcs.length > 0 ? selectedRoomExistingNpcs.join('、') : '暂无他人' }}
          </p>
        </div>

        <!-- Returning from city or Meow Planet: mandatory full-party bring-home (never leaves anyone stranded outside) -->
        <div v-if="playerAway" class="park-return-box">
          <span class="fighter-label">随行返园人员（默认全员一起回园）</span>
          <div v-if="awayOutingParty.length > 0" class="quick-fighters">
            <span v-for="member in awayOutingParty" :key="member.id" class="locked-party-pill">
              <i class="comp-dot" :style="{ background: member.colorHex }" aria-hidden="true"></i>
              {{ member.name }}
            </span>
          </div>
          <p v-else class="park-move-hint">
            {{ playerInMeow ? `本次为独自前往喵星，将经传送门直接返回 ${selectedRoom.shortTitle}。` : `本次为独自出城，将直接返回 ${selectedRoom.shortTitle}。` }}
          </p>

          <div v-if="playerInMeow" class="meow-capture-strip">
            <label v-if="rosterSlotsLeft > 0" class="meow-capture-label">
              <input v-model="parkReturnCaptureMeow" type="checkbox" />
              <span>将本次在喵星带回的新异种娘写入园区名册（名册 {{ rosterCount }}/{{ ROSTER_SOFT_CAP }}）</span>
            </label>
            <p v-else class="park-move-hint">
              园区名册已满（{{ ROSTER_SOFT_CAP }}/{{ ROSTER_SOFT_CAP }}），返园后可先在 3F 外派空出名额。
            </p>
          </div>
        </div>

        <!-- Park-internal private bring-along picker -->
        <div v-else class="park-bring-box">
          <span class="fighter-label">你只想和谁一起去？（不选则独自前往）</span>
          <div class="quick-fighters">
            <button
              v-for="opt in parkBringOptions"
              :key="opt.id"
              type="button"
              class="fighter-chip"
              :class="{
                'is-selected': parkSelectedCompanions.includes(opt.id),
                'is-already': opt.alreadyAtTarget,
              }"
              :disabled="opt.alreadyAtTarget"
              @click="toggleParkCompanion(opt.id)"
            >
              <i class="comp-dot" :style="{ background: opt.colorHex }" aria-hidden="true"></i>
              {{ opt.name }}
              <small v-if="opt.alreadyAtTarget">已在此室</small>
            </button>
          </div>
          <p class="park-move-hint">
            {{
              parkSelectedCompanions.length > 0
                ? `将单独把「${parkBringOptions.filter(o => parkSelectedCompanions.includes(o.id)).map(o => o.name).join('、')}」带去 ${selectedRoom.shortTitle}，其余角色留在原处。`
                : `将独自前往 ${selectedRoom.shortTitle}（日常想喊大家一起走，直接聊天框说话即可）。`
            }}
          </p>
        </div>

        <label class="fighter-label" for="park-move-input">
          {{ playerAway ? '返回园区前因与路上行动' : '把你想做的自由行动填进去' }}
        </label>
        <textarea
          id="park-move-input"
          v-model="parkMoveActionInput"
          rows="3"
          class="fighter-input"
          :placeholder="
            playerInMeow
              ? '写下把刚喂饱变乖的新猫娘和同伴一起带回园区的前因与互动。'
              : playerInCity
                ? '写下结束外出回到园区的前因与互动，比如“拎着点心盒和大家一起回园区休息”。'
                : '写下你单独带选中的角色过去想做什么，你会和选中的角色一起前往该处。'
          "
        ></textarea>

        <div class="dialog-choices">
          <button type="button" class="dialog-btn dialog-cancel" @click="closeParkMoveDialog">取消</button>
          <button type="submit" class="dialog-btn dialog-confirm">
            {{ playerInMeow ? '开传送门返园' : playerInCity ? '确认返回园区' : '确认前往' }}
          </button>
        </div>
      </form>
    </dialog>

    <dialog
      ref="battleDialog"
      class="battle-dialog"
      :class="{ 'is-tour-inline': tourInlineMode === 'battle' }"
      data-tour="battle-modal"
      aria-labelledby="arena-battle-title"
    >
      <form method="dialog" @submit.prevent="submitBattle">
        <h3 id="arena-battle-title">地下斗兽场 · 安排战斗</h3>

        <div class="opponent-box">
          <div class="opponent-head">
            <span class="opponent-tag">待驯服对手档案</span>
            <button type="button" class="reroll-btn" @click="rerollOpponent">换一位对手</button>
          </div>
          <p class="opponent-line">{{ opponentPreview.summaryLine }}</p>
          <p class="opponent-sub">
            {{ opponentPreview.spec.bust }} · 印象色 {{ opponentPreview.spec.impressionColor }} · {{ opponentPreview.spec.clothingStyle }}
          </p>
        </div>

        <label class="fighter-label" for="arena-fighter-input">赛前行动与出战安排</label>

        <div class="quick-fighters">
          <button
            v-for="name in fighterCandidates"
            :key="name"
            type="button"
            class="fighter-chip"
            @click="appendFighter(name)"
          >
            + {{ name }}
          </button>
        </div>

        <textarea
          id="arena-fighter-input"
          v-model="fighterInput"
          rows="4"
          class="fighter-input"
          placeholder="在这里写下你的行动以及安排谁去战斗，比如哄猫娘说“打完有奖励”或赛前小动作。"
        ></textarea>

        <div class="dialog-choices">
          <button type="button" class="dialog-btn dialog-cancel" @click="closeBattleDialog">取消</button>
          <button type="submit" class="dialog-btn dialog-confirm">确认开战</button>
        </div>
      </form>
    </dialog>
  </section>
</template>

<style scoped>
.map-section {
  position: relative;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--c-border-glass);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.map-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.map-title-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.title-icon,
.room-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

.title-icon {
  width: 15px;
  height: 15px;
  color: var(--c-stage);
}

.map-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 1.5px;
  color: var(--c-text-primary);
}

.view-switch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--c-border-glass);
  background: color-mix(in srgb, var(--c-surface) 88%, transparent);
}

.view-tab {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--c-text-muted);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.view-tab.is-active {
  background: linear-gradient(100deg, var(--c-primary), var(--c-stage));
  color: #ffffff;
}

.view-tab-meow.is-active {
  background: linear-gradient(100deg, #7c3aed, #a855f7);
  color: #ffffff;
}

.away-banner.is-meow-away {
  border-color: rgba(192, 132, 252, 0.52);
  background: rgba(124, 58, 237, 0.18);
}

.meow-capture-strip {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed rgba(192, 132, 252, 0.34);
}

.meow-capture-label {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 11.5px;
  line-height: 1.45;
  color: #f3e8ff;
  cursor: pointer;
}

.meow-capture-label input {
  margin-top: 2px;
  accent-color: #a855f7;
}

@media (max-width: 390px) {
  .view-tab {
    padding: 4px 7px;
    font-size: 10.5px;
  }
}

.tab-badge {
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.24);
  color: inherit;
}

.away-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--c-primary) 48%, var(--c-border-glass));
  background: color-mix(in srgb, var(--c-primary) 14%, var(--c-surface-strong));
  font-size: 11.5px;
  color: var(--c-text-primary);
}

.away-jump-btn {
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--c-primary) 55%, transparent);
  background: color-mix(in srgb, var(--c-primary) 24%, transparent);
  color: var(--c-text-primary);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.floor-stack {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.floor-row {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 7px;
  align-items: stretch;
}

.floor-rail {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  border: 1px solid var(--c-border-glass);
  background: color-mix(in srgb, var(--c-surface) 88%, transparent);
  color: var(--c-text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  user-select: none;
}

.floor-rail.is-top {
  color: var(--c-primary);
  border-color: color-mix(in srgb, var(--c-primary) 42%, var(--c-border-glass));
}

.floor-rail.is-basement {
  color: var(--c-accent);
  border-color: color-mix(in srgb, var(--c-accent) 42%, var(--c-border-glass));
}

.room-grid {
  display: grid;
  gap: 7px;
  min-width: 0;
}

.room-grid.cols-1 {
  grid-template-columns: minmax(0, 1fr);
}

.room-grid.cols-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.room-grid.cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.room-grid.cols-b1-split {
  grid-template-columns: minmax(0, 1.85fr) minmax(0, 1fr);
}

.room-tile {
  position: relative;
  overflow: hidden;
  min-width: 0;
  min-height: 58px;
  padding: 8px 9px;
  border-radius: 12px;
  border: 1px solid var(--c-border-glass);
  background: linear-gradient(155deg, var(--c-surface-strong), var(--c-surface));
  background-size: cover;
  background-position: center;
  color: var(--c-text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  transition: border-color 0.2s ease, transform 0.16s ease, box-shadow 0.2s ease;
}

.room-tile:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--c-accent) 60%, var(--c-border-glass));
}

.room-tile.is-player {
  border-color: color-mix(in srgb, var(--c-primary) 68%, var(--c-border-glass));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-primary) 26%, transparent);
}

.room-tile.is-together {
  border-color: color-mix(in srgb, var(--c-stage) 78%, var(--c-primary));
  box-shadow:
    0 0 14px color-mix(in srgb, var(--c-stage) 24%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--c-stage) 32%, transparent);
}

.room-tile.is-selected {
  outline: 2px solid color-mix(in srgb, var(--c-accent) 85%, transparent);
  outline-offset: 1px;
}

.room-tile.has-image {
  min-height: 70px;
  border-color: rgba(165, 180, 252, 0.3);
}

.room-tile.has-chibi-1,
.room-tile.has-chibi-2 {
  min-height: 78px;
}

.room-tile.has-chibi-1 .tile-occupants {
  padding-right: 40px;
}

.room-tile.has-chibi-2 .tile-occupants {
  padding-right: 70px;
}

.room-tile.has-chibi-3 .tile-occupants {
  padding-right: 92px;
}

.cols-3 .room-tile.has-chibi-1 .tile-occupants {
  padding-right: 32px;
}

.cols-3 .room-tile.has-chibi-2 .tile-occupants {
  padding-right: 52px;
}

.cols-3 .room-tile.has-chibi-3 .tile-occupants {
  padding-right: 68px;
}

.tile-chibi-stage {
  position: absolute;
  right: 4px;
  bottom: 2px;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  pointer-events: none;
}

.chibi-token {
  position: relative;
  display: inline-flex;
  align-items: flex-end;
  transition: transform 0.2s ease;
}

.chibi-token + .chibi-token {
  margin-left: -6px;
}

.chibi-sprite {
  display: block;
  height: 50px;
  width: auto;
  object-fit: contain;
  user-select: none;
  animation: chibi-map-bob 3.2s ease-in-out infinite;
}

.chibi-token.is-lqq .chibi-sprite {
  filter:
    drop-shadow(0 3px 6px rgba(4, 8, 24, 0.85))
    drop-shadow(0 0 6px rgba(129, 140, 248, 0.45));
}

.chibi-token.is-wtt .chibi-sprite {
  animation-duration: 3.7s;
  animation-delay: -1.1s;
  filter:
    drop-shadow(0 3px 6px rgba(18, 6, 26, 0.85))
    drop-shadow(0 0 7px rgba(249, 168, 212, 0.55));
}

.chibi-token.is-tss .chibi-sprite {
  animation-duration: 3.45s;
  animation-delay: -0.55s;
  filter:
    drop-shadow(0 3px 6px rgba(4, 22, 18, 0.85))
    drop-shadow(0 0 7px rgba(110, 231, 183, 0.58));
}

.cols-3 .chibi-sprite {
  height: 42px;
}

.cols-3 .room-tile.has-chibi-3 .chibi-sprite {
  height: 36px;
}

.cols-3 .chibi-token + .chibi-token {
  margin-left: -8px;
}

.cols-3 .room-tile.has-chibi-3 .chibi-token + .chibi-token {
  margin-left: -10px;
}

.room-tile:hover .chibi-token {
  transform: translateY(-2px) scale(1.06);
}

.occ-pill.has-chibi-mini {
  padding: 1px 7px 1px 3px;
  gap: 4px;
}

.pill-chibi-mini {
  width: 17px;
  height: 17px;
  object-fit: contain;
  object-position: top center;
  border-radius: 50%;
  background: rgba(12, 18, 46, 0.72);
  flex-shrink: 0;
}

@keyframes chibi-map-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2.5px); }
}

.room-tile.is-arena-room {
  border-color: rgba(94, 234, 212, 0.45);
  box-shadow: inset 0 0 12px rgba(45, 212, 191, 0.14);
}

.room-tile.is-training-room {
  border-color: rgba(167, 139, 250, 0.46);
  box-shadow: inset 0 0 12px rgba(139, 92, 246, 0.16);
}

.tile-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(6, 10, 26, 0.28) 0%,
    rgba(6, 10, 26, 0.02) 48%,
    rgba(6, 10, 26, 0.3) 100%
  );
  pointer-events: none;
}

.room-tile.has-image .room-name,
.room-tile.has-image .room-icon {
  color: #ffffff;
  text-shadow: 0 1px 5px rgba(3, 7, 22, 0.96);
}

.tile-top,
.tile-occupants {
  position: relative;
  z-index: 1;
}

.tile-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.room-icon {
  width: 13px;
  height: 13px;
  color: var(--c-text-muted);
}

.room-name {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--c-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tile-occupants {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-height: 18px;
  align-items: center;
}

.occ-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.pill-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.occ-player {
  background: color-mix(in srgb, var(--c-primary) 22%, var(--c-surface-strong));
  border: 1px solid color-mix(in srgb, var(--c-primary) 58%, transparent);
  color: var(--c-text-primary);
}

.occ-npc {
  background: color-mix(in srgb, var(--c-stage) 18%, var(--c-surface-strong));
  border: 1px solid color-mix(in srgb, var(--c-stage) 58%, transparent);
  color: var(--c-text-primary);
}

.occ-roster {
  background: color-mix(in srgb, var(--occ-color, #6d94c5) 20%, var(--c-surface-strong));
  border: 1px solid color-mix(in srgb, var(--occ-color, #6d94c5) 62%, transparent);
  color: var(--c-text-primary);
}

.occ-roster .pill-dot {
  background: var(--occ-color, #6d94c5);
}

.room-detail {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.detail-banner {
  height: 94px;
  border-radius: 10px;
  background-size: cover;
  background-position: center;
  border: 1px solid rgba(165, 180, 252, 0.34);
  box-shadow: inset 0 0 18px rgba(8, 12, 30, 0.35);
}

.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.detail-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.detail-floor {
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 700;
  background: color-mix(in srgb, var(--c-stage) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--c-stage) 42%, transparent);
  color: var(--c-stage);
}

.detail-name {
  font-size: 13px;
  color: var(--c-text-primary);
}

.detail-who {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.detail-empty {
  font-size: 11px;
  color: var(--c-text-muted);
}

.detail-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: var(--c-text-muted);
}

.detail-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.detail-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.detail-notice {
  font-size: 11.5px;
  color: var(--c-text-muted);
  min-height: 16px;
}

.move-btn {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--c-primary) 50%, var(--c-border-glass));
  background: linear-gradient(100deg, var(--c-primary), var(--c-stage));
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 0.2s ease, transform 0.15s ease;
}

.move-btn.btn-secondary {
  padding: 6px 11px;
  background: var(--c-surface-strong);
  border-color: var(--c-border-glass);
  color: var(--c-text-primary);
}

.move-btn.shop-btn {
  border-color: rgba(125, 211, 252, 0.52);
  background: linear-gradient(100deg, #0284c7, #4f46e5);
}

.shop-mini-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 5px 9px;
  border-radius: 9px;
  border: 1px solid rgba(125, 211, 252, 0.24);
  background: rgba(14, 116, 144, 0.14);
  font-size: 11.5px;
  color: rgba(224, 242, 254, 0.88);
}

.shop-mini-credits strong {
  color: #bae6fd;
}

.shop-mini-sep {
  opacity: 0.5;
}

.shop-mini-link {
  border: none;
  background: transparent;
  padding: 0;
  color: #93c5fd;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.move-btn:hover:not(:disabled) {
  transform: translateY(-1px);
}

.move-btn.is-here,
.move-btn:disabled {
  background: var(--c-surface-strong);
  border-color: var(--c-border-glass);
  color: var(--c-text-muted);
  cursor: not-allowed;
  transform: none;
}

.battle-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 1px solid color-mix(in srgb, var(--c-stage) 48%, #7b8fb8);
  border-radius: 18px;
  padding: 20px 18px 18px;
  width: min(378px, calc(100% - 26px));
  background: linear-gradient(160deg, #161d3f, #101530);
  color: #eef2ff;
  box-shadow: 0 20px 50px rgba(5, 10, 28, 0.64);
  text-align: left;
}

.battle-dialog::backdrop {
  background: rgba(6, 10, 24, 0.64);
  backdrop-filter: blur(3px);
}

.battle-dialog.is-tour-inline {
  position: relative;
  inset: auto;
  display: block;
  width: 100%;
  margin: 12px 0 0;
  z-index: 2;
  box-shadow: 0 12px 30px rgba(5, 10, 28, 0.56);
}

.battle-dialog h3 {
  margin: 0 0 12px;
  font-size: 16px;
  letter-spacing: 0.8px;
  text-align: center;
  color: #f4f7ff;
}

.opponent-box {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(162, 188, 232, 0.28);
  background: rgba(255, 255, 255, 0.06);
  margin-bottom: 12px;
}

.opponent-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
}

.opponent-tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
  color: #93c5fd;
}

.reroll-btn {
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.08);
  color: #dbeafe;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.reroll-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.opponent-line {
  margin: 0 0 4px;
  font-size: 12.5px;
  line-height: 1.5;
  color: #f1f5ff;
}

.opponent-sub {
  margin: 0;
  font-size: 11px;
  line-height: 1.45;
  color: rgba(219, 231, 255, 0.72);
}

.park-return-box,
.park-bring-box {
  padding: 10px 11px;
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.28);
  background: rgba(59, 130, 246, 0.09);
  margin-bottom: 12px;
}

.park-move-hint {
  margin: 4px 0 0;
  font-size: 11px;
  line-height: 1.45;
  color: rgba(191, 219, 254, 0.85);
}

.fighter-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: #eef2ff;
  margin-bottom: 7px;
}

.quick-fighters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}

.comp-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.locked-party-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(147, 197, 253, 0.62);
  background: rgba(59, 111, 216, 0.36);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
}

.fighter-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(147, 197, 253, 0.42);
  background: rgba(99, 134, 214, 0.2);
  color: #e2eeff;
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}

.fighter-chip small {
  font-size: 10px;
  opacity: 0.72;
}

.fighter-chip:hover:not(:disabled) {
  background: rgba(99, 134, 214, 0.36);
}

.fighter-chip.is-selected {
  border-color: rgba(191, 219, 254, 0.88);
  background: linear-gradient(120deg, rgba(59, 111, 216, 0.65), rgba(99, 139, 240, 0.58));
  color: #ffffff;
}

.fighter-chip.is-already {
  opacity: 0.48;
  cursor: not-allowed;
}

.fighter-input {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid rgba(162, 188, 232, 0.35);
  background: rgba(9, 13, 30, 0.72);
  color: #f4f7ff;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.55;
  resize: vertical;
  margin-bottom: 14px;
}

.fighter-input:focus {
  outline: 2px solid color-mix(in srgb, var(--c-stage) 75%, #60a5fa);
  outline-offset: 1px;
}

.dialog-choices {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

.dialog-btn {
  min-width: 104px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.dialog-cancel {
  background: rgba(255, 255, 255, 0.1);
  color: #dce4ff;
}

.dialog-confirm {
  background: linear-gradient(100deg, var(--c-primary), var(--c-stage));
  border-color: transparent;
  color: #ffffff;
  font-weight: 600;
}

@media (max-width: 390px) {
  .floor-row {
    grid-template-columns: 26px minmax(0, 1fr);
    gap: 5px;
  }

  .room-grid {
    gap: 5px;
  }

  .room-tile {
    padding: 7px 6px;
    min-height: 54px;
  }

  .room-name {
    font-size: 11px;
  }

  .occ-pill {
    padding: 1px 5px;
    font-size: 10px;
  }
}
</style>
