<script setup lang="ts">
import { computed, ref } from 'vue';
import { isCityLocation, type MapLocation, type RosterMember } from '../../../schema';
import {
  CITY_MAP_BG_URL,
  DISPATCH_JOBS,
  PARK_HUB_NODE,
  type CityIconKey,
  type CityLocation,
  type DispatchFitTier,
  type DispatchJobSpec,
} from '../../../dispatch-jobs';
import { resolveImpressionColorHex } from '../../../heteromorph-pool';
import type { ArchivedRosterMember, RosterArchiveMap } from '../roster-archive';
import type { CompanionOption } from '../map-travel';

const props = defineProps<{
  playerLocation: MapLocation;
  heroineLocation: MapLocation;
  roster: Record<string, RosterMember>;
  archive: RosterArchiveMap;
  busy: boolean;
  canEdit: boolean;
  notice: string;
}>();

const emit = defineEmits<{
  'map-travel': [payload: { destination: MapLocation; companionIds: string[]; reasonInput: string }];
  'return-park-tab': [];
}>();

type SelectedTarget =
  | { kind: 'city'; job: DispatchJobSpec }
  | { kind: 'park' };

const travelDialog = ref<HTMLDialogElement>();
const activeTarget = ref<SelectedTarget | null>(null);
const selectedCompanions = ref<string[]>([]);
const travelReason = ref('');

const stationedByLocation = computed(() => {
  const map: Record<string, Array<{ name: string; member: ArchivedRosterMember; colorHex: string }>> = {};
  for (const [name, member] of Object.entries(props.archive)) {
    const loc = member.工作地点;
    if (!map[loc]) map[loc] = [];
    map[loc].push({
      name,
      member,
      colorHex: resolveImpressionColorHex(member.印象颜色),
    });
  }
  return map;
});

// Extensible companion list: add future heroines right alongside Lvqingqing here.
const companionOptions = computed<CompanionOption[]>(() => {
  const list: CompanionOption[] = [
    {
      id: 'heroine:吕青青',
      name: '吕青青',
      kind: 'heroine',
      roleLabel: '核心主角',
      location: props.heroineLocation,
      colorHex: '#6393df',
    },
  ];
  for (const [name, member] of Object.entries(props.roster)) {
    list.push({
      id: `roster:${name}`,
      name,
      kind: 'roster',
      roleLabel: `${member.种族} · ${member.$驯服阶段}`,
      location: member.位置,
      colorHex: resolveImpressionColorHex(member.印象颜色),
    });
  }
  return list;
});

// Everyone currently accompanying the player outside the park — MUST always return together.
const currentCityParty = computed(() =>
  companionOptions.value.filter(opt => isCityLocation(opt.location)),
);

const isPlayerInPark = computed(() => !isCityLocation(props.playerLocation));

const activeDestination = computed<MapLocation | null>(() => {
  if (!activeTarget.value) return null;
  return activeTarget.value.kind === 'city' ? activeTarget.value.job.location : PARK_HUB_NODE.returnRoom;
});

const activeStationed = computed(() => {
  if (!activeTarget.value || activeTarget.value.kind !== 'city') return [];
  return stationedByLocation.value[activeTarget.value.job.location] ?? [];
});

const isReturningToPark = computed(() => activeTarget.value?.kind === 'park' && !isPlayerInPark.value);

const isAlreadyAtDestination = computed(() => {
  if (!activeDestination.value) return false;
  if (activeTarget.value?.kind === 'park') {
    return isPlayerInPark.value;
  }
  return props.playerLocation === activeDestination.value;
});

const parkReturnRoomOccupants = computed(() => {
  const names: string[] = [];
  if (props.heroineLocation === PARK_HUB_NODE.returnRoom) names.push('吕青青');
  for (const [name, m] of Object.entries(props.roster)) {
    if (m.位置 === PARK_HUB_NODE.returnRoom) names.push(name);
  }
  return names;
});

const totalDispatchedCount = computed(() => Object.keys(props.archive).length);

function stationedAt(loc: CityLocation) {
  return stationedByLocation.value[loc] ?? [];
}

function isPlayerAtCity(loc: CityLocation) {
  return props.playerLocation === loc;
}

function openCityTarget(job: DispatchJobSpec) {
  activeTarget.value = { kind: 'city', job };
  // If already out in the city, preserve current outing companions by default so moving across city spots doesn't drop them.
  selectedCompanions.value = !isPlayerInPark.value
    ? currentCityParty.value.map(c => c.id)
    : [];
  travelReason.value = '';
  travelDialog.value?.showModal();
}

function openParkTarget() {
  activeTarget.value = { kind: 'park' };
  selectedCompanions.value = currentCityParty.value.map(c => c.id);
  travelReason.value = '';
  travelDialog.value?.showModal();
}

function closeTravelDialog() {
  travelDialog.value?.close();
}

function toggleCompanion(id: string) {
  const idx = selectedCompanions.value.indexOf(id);
  if (idx >= 0) {
    selectedCompanions.value.splice(idx, 1);
  } else {
    selectedCompanions.value.push(id);
  }
}

function clearCompanions() {
  selectedCompanions.value = [];
}

function submitTravel() {
  if (!activeDestination.value || props.busy || !props.canEdit) return;
  const destination = activeDestination.value;
  // When returning from city to park, always force all current city companions back together (never strand anyone).
  const companionIds = isReturningToPark.value
    ? currentCityParty.value.map(c => c.id)
    : [...selectedCompanions.value];
  const reasonInput = travelReason.value.trim();
  closeTravelDialog();
  emit('map-travel', { destination, companionIds, reasonInput });
}

function tierClass(tier: DispatchFitTier): string {
  if (tier === '如鱼得水') return 'tier-great';
  if (tier === '充实工作') return 'tier-good';
  return 'tier-slack';
}

function iconPaths(icon: CityIconKey): string[] {
  switch (icon) {
    case 'cafe':
      return ['M5 9h10v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z', 'M15 10h2a2 2 0 0 1 0 4h-2', 'M4 19h14'];
    case 'bakery':
      return ['M4 13c0-3.5 3.6-6 8-6s8 2.5 8 6v4H4v-4z', 'M9 7v4', 'M15 7v4'];
    case 'library':
      return ['M4 19V6a2 2 0 0 1 2-2h5v15H6a2 2 0 0 0-2 2z', 'M20 19V6a2 2 0 0 0-2-2h-5v15h5a2 2 0 0 1 2 2z'];
    case 'clinic':
      return ['M12 6v12', 'M6 12h12', 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z'];
    case 'idol':
      return ['M12 3l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9L12 3z'];
    case 'press':
      return ['M4 5h13v14H6a2 2 0 0 1-2-2V5z', 'M17 8h3v9a2 2 0 0 1-2 2h-1', 'M8 9h5', 'M8 13h5'];
    case 'police':
      return ['M12 3l7 3v5c0 4.6-3 7.6-7 10-4-2.4-7-5.4-7-10V6l7-3z', 'M9.5 12l2 2 3.5-3.5'];
    case 'park':
      return ['M3 11l9-7 9 7', 'M5 10v9h14v-9', 'M10 19v-5h4v5'];
  }
}
</script>

<template>
  <div class="city-map-wrap">
    <div
      class="city-canvas"
      :class="{ 'has-bg-image': Boolean(CITY_MAP_BG_URL) }"
      :style="CITY_MAP_BG_URL ? { backgroundImage: `url(${CITY_MAP_BG_URL})` } : undefined"
      aria-label="城市 2D 合作大地图"
    >
      <svg v-if="!CITY_MAP_BG_URL" class="blueprint-svg" viewBox="0 0 600 380" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="bm-grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="currentColor" stroke-opacity="0.09" stroke-width="1" />
          </pattern>
        </defs>
        <rect width="600" height="380" fill="url(#bm-grid)" />
        <path
          d="M 0 130 C 110 105, 190 195, 315 170 C 425 148, 490 95, 600 118 L 600 154 C 490 134, 425 186, 315 206 C 190 230, 110 142, 0 164 Z"
          fill="currentColor"
          fill-opacity="0.11"
        />
        <path d="M 96 288 Q 185 235, 258 122 T 438 92" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="5 5" />
        <path d="M 96 288 Q 210 265, 336 250 T 498 190" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="5 5" />
        <path d="M 150 84 Q 250 112, 336 250 T 468 300" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.6" />
        <path d="M 180 205 Q 315 185, 498 190" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.6" />
        <rect x="38" y="246" width="112" height="82" rx="12" fill="currentColor" fill-opacity="0.07" stroke="currentColor" stroke-opacity="0.18" />
        <circle cx="438" cy="92" r="46" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.16" />
        <rect x="442" y="156" width="116" height="68" rx="10" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.14" />
      </svg>

      <div class="canvas-topbar">
        <span class="canvas-chip">都市外派网络</span>
        <span class="canvas-chip">在岗 {{ totalDispatchedCount }} 人</span>
      </div>

      <button
        type="button"
        class="map-marker is-park-hub"
        :class="{ 'is-here': isPlayerInPark }"
        :style="{ left: `${PARK_HUB_NODE.mapX}%`, top: `${PARK_HUB_NODE.mapY}%`, '--pin-accent': PARK_HUB_NODE.accentHex }"
        @click="openParkTarget"
      >
        <span class="marker-label">
          <svg class="pin-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path v-for="(d, idx) in iconPaths(PARK_HUB_NODE.icon)" :key="idx" :d="d" />
          </svg>
          <span>{{ PARK_HUB_NODE.title }}</span>
          <span v-if="isPlayerInPark" class="here-tag">你</span>
        </span>
        <span class="marker-pin"></span>
      </button>

      <button
        v-for="job in DISPATCH_JOBS"
        :key="job.id"
        type="button"
        class="map-marker"
        :class="{
          'has-staff': stationedAt(job.location).length > 0,
          'is-here': isPlayerAtCity(job.location),
        }"
        :style="{ left: `${job.mapX}%`, top: `${job.mapY}%`, '--pin-accent': job.accentHex }"
        @click="openCityTarget(job)"
      >
        <span class="marker-label">
          <svg class="pin-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path v-for="(d, idx) in iconPaths(job.icon)" :key="idx" :d="d" />
          </svg>
          <span class="pin-title">{{ job.location }}</span>
          <span v-if="isPlayerAtCity(job.location)" class="here-tag">你</span>
          <span v-if="stationedAt(job.location).length > 0" class="staff-dots">
            <i
              v-for="st in stationedAt(job.location).slice(0, 3)"
              :key="st.name"
              class="staff-dot"
              :style="{ background: st.colorHex }"
            ></i>
            <em class="staff-num">{{ stationedAt(job.location).length }}</em>
          </span>
        </span>
        <span class="marker-pin"></span>
      </button>
    </div>

    <div class="city-footer-bar">
      <span class="city-status">
        {{ notice || (!canEdit ? '历史楼层仅供查看' : '点击任意地点查看在岗异种娘并输入行程前因') }}
      </span>
      <button type="button" class="back-park-btn" @click="$emit('return-park-tab')">
        看园区平面图
      </button>
    </div>

    <dialog ref="travelDialog" class="travel-dialog" aria-labelledby="city-travel-title">
      <div v-if="activeTarget" class="travel-shell">
        <div
          v-if="activeTarget.kind === 'city' && activeTarget.job.imageUrl"
          class="travel-bg"
          :style="{ backgroundImage: `url(${activeTarget.job.imageUrl})` }"
          aria-hidden="true"
        ></div>

        <div class="travel-head">
          <div class="travel-title-row">
            <svg class="travel-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                v-for="(d, idx) in iconPaths(activeTarget.kind === 'city' ? activeTarget.job.icon : PARK_HUB_NODE.icon)"
                :key="idx"
                :d="d"
              />
            </svg>
            <div>
              <h3 id="city-travel-title">
                {{ activeTarget.kind === 'city' ? activeTarget.job.location : PARK_HUB_NODE.title }}
              </h3>
              <p class="travel-sub">
                {{
                  activeTarget.kind === 'city'
                    ? `对应岗位：${activeTarget.job.title}`
                    : `${PARK_HUB_NODE.subtitle} · 返回 1F 办公区`
                }}
              </p>
            </div>
          </div>
          <button type="button" class="close-x" aria-label="关闭" @click="closeTravelDialog">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12" />
              <path d="M18 6l-12 12" />
            </svg>
          </button>
        </div>

        <p class="travel-desc">
          {{ activeTarget.kind === 'city' ? activeTarget.job.shortDesc : PARK_HUB_NODE.shortDesc }}
        </p>

        <!-- Dispatched girls stationed at this city location -->
        <div v-if="activeTarget.kind === 'city'" class="stationed-box">
          <div class="box-title-row">
            <span class="box-title">当前在岗异种娘 ({{ activeStationed.length }})</span>
          </div>

          <p v-if="activeStationed.length === 0" class="stationed-empty">
            此处目前还没有园区外派的异种娘，仍可前往逛街、踩点或开启日常剧情。
          </p>

          <div v-else class="stationed-list">
            <div v-for="item in activeStationed" :key="item.name" class="stationed-card">
              <div class="st-head">
                <span class="st-dot" :style="{ background: item.colorHex }"></span>
                <strong>{{ item.name }}</strong>
                <span class="st-meta">{{ item.member.种族 }} · {{ item.member.服装风格 }}</span>
                <span class="fit-badge" :class="tierClass(item.member.岗位适配度)">
                  {{ item.member.岗位适配度 }}
                </span>
              </div>
              <p class="st-stats">
                性格：{{ item.member.性格 }} ｜ 驯服 {{ item.member.$驯服阶段 }}({{ item.member.服从度 }}) · 信任 {{ item.member.$信任阶段 }}({{ item.member.好感度 }})
              </p>
              <p class="st-brief">{{ item.member.简介 }}</p>
            </div>
          </div>
        </div>

        <!-- Returning from city to park: mandatory full-party return, zero uncheck option -->
        <div v-if="isReturningToPark" class="companion-box is-locked">
          <span class="box-title">本次返园随行人员（默认全员一起回家）</span>
          <div v-if="currentCityParty.length > 0" class="locked-party-row">
            <span v-for="member in currentCityParty" :key="member.id" class="locked-chip">
              <i class="comp-dot" :style="{ background: member.colorHex }" aria-hidden="true"></i>
              {{ member.name }}
            </span>
          </div>
          <p v-else class="companion-hint">本次为独自出城，将直接返回园区 1F 办公区。</p>
          <p class="companion-hint">
            目标地点 1F 办公区目前在场：{{ parkReturnRoomOccupants.length > 0 ? parkReturnRoomOccupants.join('、') : '暂无他人' }}
          </p>
        </div>

        <!-- Outbound city travel: extensible companion picker -->
        <div v-else-if="activeTarget.kind === 'city'" class="companion-box">
          <div class="box-title-row">
            <span class="box-title">选择同行伙伴（不选则独自前往）</span>
            <button
              v-if="selectedCompanions.length > 0"
              type="button"
              class="solo-reset-btn"
              @click="clearCompanions"
            >
              改为独自前往
            </button>
          </div>
          <div class="companion-grid">
            <button
              v-for="opt in companionOptions"
              :key="opt.id"
              type="button"
              class="companion-chip"
              :class="{ 'is-selected': selectedCompanions.includes(opt.id) }"
              @click="toggleCompanion(opt.id)"
            >
              <i class="comp-dot" :style="{ background: opt.colorHex }" aria-hidden="true"></i>
              <span>{{ opt.name }}</span>
              <small>{{ opt.kind === 'heroine' ? '主角' : '在园' }}</small>
            </button>
          </div>
          <p class="companion-hint">
            {{
              selectedCompanions.length === 0
                ? '当前安排：独自前往（未带吕青青同行，到达后可享受独处剧情）'
                : `当前同行：${companionOptions.filter(o => selectedCompanions.includes(o.id)).map(o => o.name).join('、')}`
            }}
          </p>
        </div>

        <div class="reason-box">
          <label class="box-title" for="city-travel-reason">
            {{ isReturningToPark ? '返回园区前因与路上行动' : '出行前因与你的行动' }}
          </label>
          <textarea
            id="city-travel-reason"
            v-model="travelReason"
            rows="3"
            class="reason-input"
            :placeholder="
              isReturningToPark
                ? '写下结束外出返回园区的理由或路上的互动，比如“拎着买好的点心，和大家一起坐车回园区吃晚饭”。'
                : '写下你前往此地的理由、想找谁或路上的小动作，比如“趁中午悄悄来看穿着新制服的她，顺便带了盒小点心”。'
            "
          ></textarea>
        </div>

        <div class="travel-footer">
          <button type="button" class="foot-btn btn-cancel" @click="closeTravelDialog">取消</button>
          <button
            v-if="activeTarget.kind === 'park' && isPlayerInPark"
            type="button"
            class="foot-btn btn-go"
            @click="closeTravelDialog(); $emit('return-park-tab')"
          >
            切回园区平面图
          </button>
          <button
            v-else
            type="button"
            class="foot-btn btn-go"
            :disabled="busy || !canEdit"
            @click="submitTravel"
          >
            {{
              busy
                ? '出发中…'
                : isReturningToPark
                  ? '确认返回园区'
                  : isAlreadyAtDestination
                    ? '留在此处开启行动'
                    : '确认前往此处'
            }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.city-map-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.city-canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10.6;
  min-height: 238px;
  border-radius: 14px;
  border: 1px solid var(--c-border-glass);
  background:
    radial-gradient(circle at 75% 24%, color-mix(in srgb, var(--c-stage) 16%, transparent), transparent 46%),
    radial-gradient(circle at 22% 76%, color-mix(in srgb, var(--c-primary) 16%, transparent), transparent 44%),
    linear-gradient(155deg, var(--c-surface-strong), var(--c-surface));
  background-size: cover;
  background-position: center;
  overflow: hidden;
  color: var(--c-stage);
}

.blueprint-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.canvas-topbar {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  pointer-events: none;
}

.canvas-chip {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.4px;
  background: color-mix(in srgb, var(--c-surface-strong) 92%, transparent);
  border: 1px solid var(--c-border-glass);
  color: var(--c-text-primary);
}

.map-marker {
  position: absolute;
  transform: translate(-50%, -50%);
  z-index: 3;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.map-marker:hover,
.map-marker:focus-visible {
  z-index: 8;
}

.marker-pin {
  position: relative;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--pin-accent, var(--c-stage));
  border: 2px solid #ffffff;
  box-shadow: 0 0 10px color-mix(in srgb, var(--pin-accent, var(--c-stage)) 75%, transparent);
  transition: transform 0.2s ease;
}

.marker-pin::after {
  content: '';
  position: absolute;
  inset: -5px;
  border-radius: 50%;
  border: 1.5px solid var(--pin-accent, var(--c-stage));
  opacity: 0.55;
  animation: city-pin-pulse 2.2s ease-out infinite;
}

.map-marker.has-staff .marker-pin {
  width: 13px;
  height: 13px;
}

.map-marker.is-here .marker-pin {
  background: var(--c-primary);
  box-shadow: 0 0 14px color-mix(in srgb, var(--c-primary) 90%, transparent);
}

.map-marker:hover .marker-pin {
  transform: scale(1.22);
}

@keyframes city-pin-pulse {
  0% {
    transform: scale(0.85);
    opacity: 0.72;
  }
  100% {
    transform: scale(1.75);
    opacity: 0;
  }
}

.marker-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c-surface-strong) 94%, transparent);
  border: 1px solid color-mix(in srgb, var(--pin-accent, var(--c-border-glass)) 52%, var(--c-border-glass));
  color: var(--c-text-primary);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  box-shadow: 0 3px 10px rgba(8, 16, 38, 0.24);
  backdrop-filter: blur(6px);
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.map-marker:hover .marker-label {
  transform: translateY(-2px);
  border-color: var(--pin-accent, var(--c-accent));
}

.map-marker.is-here .marker-label {
  border-color: var(--c-primary);
  box-shadow: 0 0 12px color-mix(in srgb, var(--c-primary) 34%, transparent);
}

.pin-icon {
  width: 11px;
  height: 11px;
  fill: none;
  stroke: var(--pin-accent, currentColor);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

.here-tag {
  padding: 1px 4px;
  border-radius: 999px;
  background: var(--c-primary);
  color: #ffffff;
  font-size: 9px;
  font-weight: 700;
}

.staff-dots {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding-left: 3px;
  border-left: 1px solid var(--c-border-glass);
}

.staff-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

.staff-num {
  font-style: normal;
  font-size: 9.5px;
  font-weight: 700;
  color: var(--c-text-muted);
}

.city-footer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.city-status {
  font-size: 11px;
  color: var(--c-text-muted);
  line-height: 1.4;
}

.back-park-btn {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--c-border-glass);
  background: var(--c-surface-strong);
  color: var(--c-text-primary);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.travel-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 1px solid rgba(147, 197, 253, 0.44);
  border-radius: 18px;
  padding: 0;
  width: min(404px, calc(100% - 22px));
  max-height: min(86vh, 660px);
  background: linear-gradient(160deg, #141d3f, #0d142d);
  color: #eef2ff;
  box-shadow: 0 22px 54px rgba(4, 10, 28, 0.72);
  overflow: hidden;
}

.travel-dialog::backdrop {
  background: rgba(5, 10, 24, 0.68);
  backdrop-filter: blur(4px);
}

.travel-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  max-height: min(86vh, 660px);
  overflow-y: auto;
}

.travel-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  opacity: 0.16;
  pointer-events: none;
}

.travel-head,
.travel-desc,
.stationed-box,
.companion-box,
.reason-box,
.travel-footer {
  position: relative;
  z-index: 1;
}

.travel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.travel-title-row {
  display: flex;
  align-items: center;
  gap: 9px;
}

.travel-icon,
.close-x svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.travel-icon {
  width: 20px;
  height: 20px;
  color: #93c5fd;
  flex-shrink: 0;
}

.travel-head h3 {
  margin: 0;
  font-size: 15.5px;
  color: #f8fafc;
}

.travel-sub {
  margin: 2px 0 0;
  font-size: 11px;
  color: #93c5fd;
}

.close-x {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #dbeafe;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.close-x svg {
  width: 14px;
  height: 14px;
}

.travel-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(226, 238, 255, 0.86);
}

.stationed-box,
.companion-box,
.reason-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 11px;
  border-radius: 12px;
  border: 1px solid rgba(162, 188, 232, 0.24);
  background: rgba(255, 255, 255, 0.05);
}

.companion-box.is-locked {
  border-color: rgba(147, 197, 253, 0.42);
  background: rgba(59, 130, 246, 0.12);
}

.box-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.box-title {
  font-size: 12px;
  font-weight: 700;
  color: #dbeafe;
}

.locked-party-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.locked-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(147, 197, 253, 0.6);
  background: rgba(59, 111, 216, 0.35);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
}

.solo-reset-btn {
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(147, 197, 253, 0.36);
  background: rgba(255, 255, 255, 0.08);
  color: #dbeafe;
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;
}

.stationed-empty {
  margin: 0;
  font-size: 11.5px;
  color: rgba(203, 213, 225, 0.72);
}

.stationed-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.stationed-card {
  padding: 8px 9px;
  border-radius: 10px;
  border: 1px solid rgba(147, 197, 253, 0.28);
  background: rgba(10, 16, 38, 0.65);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.st-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12.5px;
}

.st-dot,
.comp-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.st-meta {
  font-size: 11px;
  color: rgba(219, 231, 255, 0.78);
}

.st-stats,
.st-brief {
  margin: 0;
  font-size: 11px;
  line-height: 1.45;
  color: rgba(219, 231, 255, 0.78);
}

.st-brief {
  color: rgba(241, 245, 255, 0.9);
}

.fit-badge {
  margin-left: auto;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}

.tier-great {
  background: rgba(34, 197, 94, 0.22);
  border: 1px solid rgba(74, 222, 128, 0.52);
  color: #bbf7d0;
}

.tier-good {
  background: rgba(59, 130, 246, 0.22);
  border: 1px solid rgba(147, 197, 253, 0.5);
  color: #dbeafe;
}

.tier-slack {
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.5);
  color: #fde68a;
}

.companion-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.companion-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid rgba(162, 188, 232, 0.34);
  background: rgba(255, 255, 255, 0.06);
  color: #e2eeff;
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}

.companion-chip small {
  font-size: 10px;
  opacity: 0.72;
}

.companion-chip.is-selected {
  border-color: rgba(147, 197, 253, 0.82);
  background: linear-gradient(120deg, rgba(59, 111, 216, 0.55), rgba(99, 139, 240, 0.48));
  color: #ffffff;
}

.companion-hint {
  margin: 0;
  font-size: 11px;
  color: rgba(191, 219, 254, 0.85);
  line-height: 1.45;
}

.reason-input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(162, 188, 232, 0.35);
  background: rgba(10, 16, 38, 0.6);
  color: #f8fafc;
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
}

.reason-input::placeholder {
  color: rgba(203, 213, 225, 0.54);
}

.travel-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.foot-btn {
  padding: 8px 15px;
  border-radius: 999px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel {
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #dbeafe;
}

.btn-go {
  border: 1px solid rgba(191, 219, 254, 0.45);
  background: linear-gradient(120deg, #3b6fd8, #638bf0);
  color: #ffffff;
}

.btn-go:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

@media (max-width: 390px) {
  .city-canvas {
    min-height: 224px;
  }

  .marker-label {
    padding: 2px 5px;
    font-size: 9.5px;
  }
}
</style>
