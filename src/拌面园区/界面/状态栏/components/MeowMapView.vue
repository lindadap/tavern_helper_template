<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  isAwayLocation,
  isMeowLocation,
  ROSTER_SOFT_CAP,
  type CompanyLocation,
  type MapLocation,
  type RosterMember,
} from '../../../schema';
import {
  MEOW_MAP_BG_URL,
  MEOW_ZONES,
  type MeowIconKey,
  type MeowLocation,
  type MeowZoneSpec,
} from '../../../meow-planet';
import { resolveImpressionColorHex } from '../../../heteromorph-pool';
import type { CompanionOption } from '../map-travel';
import type { HeroineMapEntry } from '../map-data';
import { getHeroineChibi } from '../heroine-chibi-art';

const RETURN_ROOMS: readonly { id: CompanyLocation; label: string }[] = [
  { id: '办公区', label: '1F 办公区' },
  { id: '医疗室', label: '1F 医疗室' },
  { id: '异种娘宿舍', label: '2F 宿舍' },
  { id: '调教室', label: 'B1 调教室' },
  { id: '老板卧室', label: '2F 主卧' },
  { id: '老板办公室', label: '3F 办公室' },
];

const props = defineProps<{
  playerLocation: MapLocation;
  heroineLocation: MapLocation;
  heroineEntries?: HeroineMapEntry[];
  roster: Record<string, RosterMember>;
  tansangsangJoined?: boolean;
  busy: boolean;
  canEdit: boolean;
  notice: string;
}>();

const emit = defineEmits<{
  'map-travel': [
    payload: {
      destination: MapLocation;
      companionIds: string[];
      reasonInput: string;
      captureNewHeteromorph?: boolean;
    },
  ];
  'return-park-tab': [];
}>();

const portalDialog = ref<HTMLDialogElement>();
const returnDialog = ref<HTMLDialogElement>();

const activeZone = ref<MeowZoneSpec | null>(null);
const selectedCompanions = ref<string[]>([]);
const expeditionReason = ref('');

const returnRoom = ref<CompanyLocation>('办公区');
const captureNewHeteromorph = ref(true);
const returnReason = ref('');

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

const companionOptions = computed<CompanionOption[]>(() => {
  const list: CompanionOption[] = resolvedHeroines.value.map(h => ({
    id: `heroine:${h.id}`,
    name: h.name,
    kind: 'heroine',
    roleLabel: `核心主角 · ${h.stageLabel}`,
    location: h.location,
    colorHex: h.colorHex,
  }));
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

const currentAwayParty = computed(() =>
  companionOptions.value.filter(opt => isAwayLocation(opt.location)),
);

const isPlayerInMeow = computed(() => isMeowLocation(props.playerLocation));
const isPlayerAway = computed(() => isAwayLocation(props.playerLocation));
const isFirstMeowEncounter = computed(() => props.tansangsangJoined === false && !isPlayerInMeow.value);
const rosterCount = computed(() => Object.keys(props.roster).length);
const rosterSlotsLeft = computed(() => Math.max(0, ROSTER_SOFT_CAP - rosterCount.value));

const isAlreadyAtZone = computed(() => {
  if (!activeZone.value) return false;
  return props.playerLocation === activeZone.value.location;
});

function isPlayerAtZone(loc: MeowLocation) {
  return props.playerLocation === loc;
}

function heroinesAtZone(loc: MeowLocation): HeroineMapEntry[] {
  return resolvedHeroines.value.filter(h => h.location === loc && Boolean(getHeroineChibi(h.name)));
}

function openZonePortal(zone: MeowZoneSpec) {
  activeZone.value = zone;
  selectedCompanions.value = isPlayerAway.value
    ? currentAwayParty.value.map(c => c.id)
    : [];
  expeditionReason.value = '';
  portalDialog.value?.showModal();
}

function closePortalDialog() {
  if (portalDialog.value?.open) portalDialog.value.close();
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

function submitPortalTravel() {
  if (!activeZone.value || props.busy || !props.canEdit) return;
  const destination = activeZone.value.location;
  const companionIds = [...selectedCompanions.value];
  const reasonInput = expeditionReason.value.trim();
  closePortalDialog();
  emit('map-travel', { destination, companionIds, reasonInput });
}

function openReturnDialog() {
  if (props.busy || !props.canEdit || !isPlayerInMeow.value) return;
  returnRoom.value = '办公区';
  captureNewHeteromorph.value = rosterSlotsLeft.value > 0;
  returnReason.value = '';
  returnDialog.value?.showModal();
}

function closeReturnDialog() {
  if (returnDialog.value?.open) returnDialog.value.close();
}

function submitReturnToPark() {
  if (props.busy || !props.canEdit || !isPlayerInMeow.value) return;
  const destination = returnRoom.value;
  const companionIds = currentAwayParty.value.map(c => c.id);
  const reasonInput = returnReason.value.trim();
  const captureFlag = rosterSlotsLeft.value > 0 && captureNewHeteromorph.value;
  closeReturnDialog();
  emit('map-travel', {
    destination,
    companionIds,
    reasonInput,
    captureNewHeteromorph: captureFlag,
  });
}

function iconPaths(icon: MeowIconKey): string[] {
  switch (icon) {
    case 'castle':
      return [
        'M4 20h16',
        'M6 20V10l2-2V5h2v2h4V5h2v3l2 2v10',
        'M10 20v-5a2 2 0 0 1 4 0v5',
        'M9 11h1M14 11h1',
      ];
  }
}
</script>

<template>
  <div class="meow-map-wrap">
    <div class="canvas-topbar-ext">
      <span class="canvas-chip chip-meow">跨星际传送门 · 喵星</span>
      <span class="canvas-chip">
        {{ isPlayerInMeow ? '当前身处喵星' : `园区名册 ${rosterCount}/${ROSTER_SOFT_CAP}` }}
      </span>
    </div>

    <div
      class="meow-canvas"
      :class="{ 'has-bg-image': Boolean(MEOW_MAP_BG_URL) }"
      :style="MEOW_MAP_BG_URL ? { backgroundImage: `url(${MEOW_MAP_BG_URL})` } : undefined"
      aria-label="喵星跨界探索地图"
    >
      <svg
        v-if="!MEOW_MAP_BG_URL"
        class="meow-star-svg"
        viewBox="0 0 600 380"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="mw-moon-glow" cx="76%" cy="22%" r="36%">
            <stop offset="0%" stop-color="#e9d5ff" stop-opacity="0.34" />
            <stop offset="55%" stop-color="#a855f7" stop-opacity="0.1" />
            <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="mw-portal-glow" cx="50%" cy="52%" r="32%">
            <stop offset="0%" stop-color="#c084fc" stop-opacity="0.24" />
            <stop offset="60%" stop-color="#6366f1" stop-opacity="0.08" />
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
          </radialGradient>
        </defs>

        <rect width="600" height="380" fill="url(#mw-moon-glow)" />
        <rect width="600" height="380" fill="url(#mw-portal-glow)" />

        <!-- Subtle starlight constellation arcs & magic astrolabe rings -->
        <circle cx="300" cy="194" r="118" fill="none" stroke="#c4b5fd" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="4 6" />
        <circle cx="300" cy="194" r="76" fill="none" stroke="#f0abfc" stroke-opacity="0.16" stroke-width="1" />
        <ellipse cx="300" cy="194" rx="188" ry="62" fill="none" stroke="#93c5fd" stroke-opacity="0.12" stroke-width="1" transform="rotate(-12 300 194)" />

        <!-- Distant crescent moon -->
        <circle cx="468" cy="76" r="22" fill="#f3e8ff" fill-opacity="0.18" />
        <circle cx="476" cy="71" r="19" fill="#171336" fill-opacity="0.72" />

        <!-- Starfield speckles -->
        <circle cx="72" cy="54" r="1.4" fill="#f5d0fe" fill-opacity="0.75" />
        <circle cx="148" cy="86" r="1.1" fill="#c7d2fe" fill-opacity="0.65" />
        <circle cx="222" cy="44" r="1.6" fill="#fde68a" fill-opacity="0.68" />
        <circle cx="364" cy="58" r="1.2" fill="#e9d5ff" fill-opacity="0.7" />
        <circle cx="534" cy="120" r="1.5" fill="#c7d2fe" fill-opacity="0.6" />
        <circle cx="96" cy="168" r="1.1" fill="#f5d0fe" fill-opacity="0.55" />
        <circle cx="510" cy="242" r="1.3" fill="#fde68a" fill-opacity="0.52" />

        <!-- Distant medieval mountain ridge & ruined castle silhouette -->
        <path
          d="M 0 302 L 74 260 L 146 286 L 216 244 L 258 262 L 266 226 L 278 226 L 280 236 L 290 236 L 292 216 L 310 216 L 312 238 L 324 238 L 328 222 L 342 222 L 348 258 L 414 236 L 492 276 L 548 252 L 600 282 L 600 380 L 0 380 Z"
          fill="#0d102b"
          fill-opacity="0.66"
        />
        <path
          d="M 0 330 Q 150 296, 300 318 T 600 314 L 600 380 L 0 380 Z"
          fill="#1b1540"
          fill-opacity="0.62"
        />
      </svg>

      <!-- Interactive Meow Planet Zones -->
      <button
        v-for="zone in MEOW_ZONES"
        :key="zone.id"
        type="button"
        class="meow-marker"
        :class="{ 'is-here': isPlayerAtZone(zone.location) }"
        :style="{ left: `${zone.mapX}%`, top: `${zone.mapY}%`, '--pin-accent': zone.accentHex }"
        @click="openZonePortal(zone)"
      >
        <span v-if="heroinesAtZone(zone.location).length > 0" class="meow-chibi-stack" aria-hidden="true">
          <img
            v-for="h in heroinesAtZone(zone.location)"
            :key="h.id"
            class="meow-chibi-sprite"
            :src="getHeroineChibi(h.name)"
            :alt="h.name"
            draggable="false"
          />
        </span>

        <span class="marker-label">
          <svg class="pin-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path v-for="(d, idx) in iconPaths(zone.icon)" :key="idx" :d="d" />
          </svg>
          <span class="pin-title">{{ zone.shortTitle }}</span>
          <span class="danger-chip">{{ zone.dangerBadge }}</span>
          <span v-if="isFirstMeowEncounter" class="encounter-chip">首次邂逅</span>
          <span v-if="isPlayerAtZone(zone.location)" class="here-tag">你</span>
        </span>
        <span class="marker-pin"></span>
      </button>
    </div>

    <div class="meow-footer-bar">
      <span class="meow-status">
        {{
          notice ||
          (!canEdit
            ? '历史楼层仅供查看'
            : isPlayerInMeow
              ? '当前身处喵星 · 返回园区时将结算带回的新异种娘'
              : '点击废墟城堡开启高科技传送门，自选同行伙伴前往喵星寻猫')
        }}
      </span>

      <button
        v-if="isPlayerInMeow"
        type="button"
        class="portal-return-btn"
        :disabled="busy || !canEdit"
        @click="openReturnDialog"
      >
        {{ busy ? '传送中…' : '开传送门返回园区' }}
      </button>
      <button v-else type="button" class="back-park-btn" @click="$emit('return-park-tab')">
        看园区平面图
      </button>
    </div>

    <!-- Outbound Portal Dialog -->
    <dialog ref="portalDialog" class="meow-dialog" aria-labelledby="meow-portal-title">
      <div v-if="activeZone" class="dialog-shell">
        <div class="dialog-head">
          <div class="dialog-title-row">
            <svg class="dialog-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path v-for="(d, idx) in iconPaths(activeZone.icon)" :key="idx" :d="d" />
            </svg>
            <div>
              <h3 id="meow-portal-title">{{ activeZone.location }}</h3>
              <p class="dialog-sub">危险度：{{ activeZone.dangerLevel }}</p>
            </div>
          </div>
          <button type="button" class="close-x" aria-label="关闭" @click="closePortalDialog">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12" />
              <path d="M18 6l-12 12" />
            </svg>
          </button>
        </div>

        <p class="zone-desc">{{ activeZone.shortDesc }}</p>

        <div class="info-box">
          <div class="info-row">
            <span class="info-key">主要生态</span>
            <span class="info-val">{{ activeZone.speciesFocus }}</span>
          </div>
          <p class="info-tip">{{ activeZone.expeditionTip }}</p>
        </div>

        <div class="companion-box">
          <div class="box-title-row">
            <span class="box-title">选择随传送门同行的异种娘（不选则独自前往）</span>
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
                ? '当前安排：独自开启高科技传送门前往（全程保留纳米护体与个人装备）'
                : `当前同行：${companionOptions.filter(o => selectedCompanions.includes(o.id)).map(o => o.name).join('、')}`
            }}
          </p>
        </div>

        <div class="reason-box">
          <label class="box-title" for="meow-expedition-reason">出发前因与想找的异种娘</label>
          <textarea
            id="meow-expedition-reason"
            v-model="expeditionReason"
            rows="3"
            class="reason-input"
            placeholder="可以前往自选异种娘，输入你想找什么类型的异种娘。"
          ></textarea>
        </div>

        <div class="dialog-footer">
          <button type="button" class="foot-btn btn-cancel" @click="closePortalDialog">取消</button>
          <button
            type="button"
            class="foot-btn btn-portal"
            :disabled="busy || !canEdit"
            @click="submitPortalTravel"
          >
            {{
              busy
                ? '传送中…'
                : isAlreadyAtZone
                  ? '留在此处继续探索'
                  : isFirstMeowEncounter
                    ? '首次开启传送门（触发邂逅）'
                    : '开启传送门前往'
            }}
          </button>
        </div>
      </div>
    </dialog>

    <!-- Return from Meow Planet Dialog (with mandatory full-party return & new heteromorph capture check) -->
    <dialog ref="returnDialog" class="meow-dialog" aria-labelledby="meow-return-title">
      <div class="dialog-shell">
        <div class="dialog-head">
          <div class="dialog-title-row">
            <svg class="dialog-icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <path d="M9 12h6M12 9l3 3-3 3" />
            </svg>
            <div>
              <h3 id="meow-return-title">开启传送门 · 返回拌面园区</h3>
              <p class="dialog-sub">当前位于 {{ playerLocation }}</p>
            </div>
          </div>
          <button type="button" class="close-x" aria-label="关闭" @click="closeReturnDialog">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12" />
              <path d="M18 6l-12 12" />
            </svg>
          </button>
        </div>

        <div class="companion-box">
          <span class="box-title">选择返回园区落点房间</span>
          <div class="companion-grid">
            <button
              v-for="rm in RETURN_ROOMS"
              :key="rm.id"
              type="button"
              class="companion-chip"
              :class="{ 'is-selected': returnRoom === rm.id }"
              @click="returnRoom = rm.id"
            >
              <span>{{ rm.label }}</span>
            </button>
          </div>
        </div>

        <div class="companion-box">
          <span class="box-title">随行返园同伴（全员一并带回）</span>
          <div v-if="currentAwayParty.length > 0" class="companion-grid">
            <span v-for="member in currentAwayParty" :key="member.id" class="locked-party-pill">
              <i class="comp-dot" :style="{ background: member.colorHex }" aria-hidden="true"></i>
              {{ member.name }}
            </span>
          </div>
          <p v-else class="companion-hint">本次为独自前往，将直接经传送门回到 {{ returnRoom }}。</p>
        </div>

        <div class="capture-box">
          <div class="box-title-row">
            <span class="box-title">离星新异种娘入册结算</span>
            <span class="slot-badge" :class="{ 'is-full': rosterSlotsLeft === 0 }">
              园区名册 {{ rosterCount }}/{{ ROSTER_SOFT_CAP }}
            </span>
          </div>

          <label v-if="rosterSlotsLeft > 0" class="capture-toggle">
            <input v-model="captureNewHeteromorph" type="checkbox" />
            <span>将本次在喵星哄乖并带回的新异种娘登记入园区名册</span>
          </label>
          <p v-else class="companion-hint">
            当前在园名册已满（{{ ROSTER_SOFT_CAP }}/{{ ROSTER_SOFT_CAP }}），返园后可先去 3F 老板办公室外派空出名额。
          </p>
        </div>

        <div class="reason-box">
          <label class="box-title" for="meow-return-reason">返回园区前因与带回描写</label>
          <textarea
            id="meow-return-reason"
            v-model="returnReason"
            rows="3"
            class="reason-input"
            placeholder="例如：把刚吃饱粘人的小猫娘抱进怀里，带着同伴一起跨过传送门回到园区洗热水澡。"
          ></textarea>
        </div>

        <div class="dialog-footer">
          <button type="button" class="foot-btn btn-cancel" @click="closeReturnDialog">取消</button>
          <button
            type="button"
            class="foot-btn btn-portal"
            :disabled="busy || !canEdit"
            @click="submitReturnToPark"
          >
            {{ busy ? '传送中…' : `返回 ${returnRoom}` }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.meow-map-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.canvas-topbar-ext {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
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

.chip-meow {
  border-color: rgba(192, 132, 252, 0.48);
  color: #e9d5ff;
}

.meow-canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 947 / 621;
  min-height: 224px;
  border-radius: 14px;
  border: 1px solid rgba(192, 132, 252, 0.38);
  background:
    radial-gradient(circle at 78% 20%, rgba(192, 132, 252, 0.22), transparent 46%),
    radial-gradient(circle at 22% 76%, rgba(99, 102, 241, 0.22), transparent 48%),
    linear-gradient(155deg, #161233, #0e132c 62%, #1d1437);
  background-size: cover;
  background-position: center;
  overflow: hidden;
  box-shadow: inset 0 0 22px rgba(7, 6, 24, 0.56);
}

.meow-star-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.meow-marker {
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

.meow-marker:hover,
.meow-marker:focus-visible {
  z-index: 8;
}

.meow-chibi-stack {
  display: inline-flex;
  align-items: flex-end;
  margin-bottom: -3px;
  pointer-events: none;
}

.meow-chibi-sprite {
  height: 36px;
  width: auto;
  object-fit: contain;
  filter: drop-shadow(0 2px 6px rgba(4, 8, 24, 0.88));
}

.meow-chibi-sprite + .meow-chibi-sprite {
  margin-left: -6px;
}

.marker-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(15, 13, 40, 0.86);
  border: 1px solid color-mix(in srgb, var(--pin-accent, #c084fc) 68%, rgba(255, 255, 255, 0.22));
  color: #f8fafc;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(10, 6, 30, 0.62);
  backdrop-filter: blur(6px);
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.meow-marker:hover .marker-label {
  transform: translateY(-2px);
  border-color: #e9d5ff;
}

.meow-marker.is-here .marker-label {
  border-color: #f472b6;
  box-shadow: 0 0 14px rgba(244, 114, 182, 0.36);
}

.pin-icon {
  width: 12px;
  height: 12px;
  fill: none;
  stroke: var(--pin-accent, #c084fc);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

.danger-chip {
  padding: 1px 5px;
  border-radius: 999px;
  background: rgba(52, 211, 153, 0.18);
  border: 1px solid rgba(52, 211, 153, 0.42);
  color: #a7f3d0;
  font-size: 9.5px;
  font-weight: 700;
}

.encounter-chip {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.56);
  color: #fde68a;
  font-size: 9.5px;
  font-weight: 700;
}

.here-tag {
  padding: 1px 5px;
  border-radius: 999px;
  background: var(--c-primary);
  color: #ffffff;
  font-size: 9.5px;
  font-weight: 700;
}

.marker-pin {
  position: relative;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--pin-accent, #c084fc);
  border: 2px solid #ffffff;
  box-shadow: 0 0 12px rgba(192, 132, 252, 0.85);
}

.marker-pin::after {
  content: '';
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 1.5px solid var(--pin-accent, #c084fc);
  opacity: 0.6;
  animation: meow-pin-pulse 2.2s ease-out infinite;
}

@keyframes meow-pin-pulse {
  0% {
    transform: scale(0.85);
    opacity: 0.78;
  }
  100% {
    transform: scale(1.85);
    opacity: 0;
  }
}

.meow-footer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.meow-status {
  font-size: 11px;
  color: var(--c-text-muted);
  line-height: 1.4;
}

.back-park-btn,
.portal-return-btn {
  padding: 5px 11px;
  border-radius: 999px;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

.back-park-btn {
  border: 1px solid var(--c-border-glass);
  background: var(--c-surface-strong);
  color: var(--c-text-primary);
}

.portal-return-btn {
  border: 1px solid rgba(216, 180, 254, 0.6);
  background: linear-gradient(120deg, #7c3aed, #a855f7);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.42);
}

.portal-return-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.meow-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 1px solid rgba(192, 132, 252, 0.48);
  border-radius: 18px;
  padding: 0;
  width: min(404px, calc(100% - 22px));
  max-height: min(86vh, 660px);
  background: linear-gradient(160deg, #1b1640, #10122c);
  color: #f3e8ff;
  box-shadow: 0 22px 54px rgba(6, 5, 24, 0.78);
  overflow: hidden;
}

.meow-dialog::backdrop {
  background: rgba(6, 5, 22, 0.72);
  backdrop-filter: blur(4px);
}

.dialog-shell {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  max-height: min(86vh, 660px);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(192, 132, 252, 0.36) rgba(8, 10, 28, 0.35);
}

.dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.dialog-title-row {
  display: flex;
  align-items: center;
  gap: 9px;
}

.dialog-icon,
.close-x svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.dialog-icon {
  width: 20px;
  height: 20px;
  color: #d8b4fe;
  flex-shrink: 0;
}

.dialog-head h3 {
  margin: 0;
  font-size: 15px;
  color: #faf5ff;
}

.dialog-sub {
  margin: 2px 0 0;
  font-size: 11px;
  color: #d8b4fe;
}

.close-x {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #f3e8ff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.close-x svg {
  width: 14px;
  height: 14px;
}

.zone-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(243, 232, 255, 0.88);
}

.info-box,
.companion-box,
.capture-box,
.reason-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 11px;
  border-radius: 12px;
  border: 1px solid rgba(192, 132, 252, 0.25);
  background: rgba(255, 255, 255, 0.05);
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
}

.info-key {
  color: #d8b4fe;
  font-weight: 700;
}

.info-val {
  color: #f8fafc;
}

.info-tip {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: rgba(226, 232, 255, 0.82);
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
  color: #f3e8ff;
}

.solo-reset-btn {
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(216, 180, 254, 0.36);
  background: rgba(255, 255, 255, 0.08);
  color: #f3e8ff;
  font: inherit;
  font-size: 10.5px;
  cursor: pointer;
}

.companion-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.companion-chip,
.locked-party-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(216, 180, 254, 0.28);
  background: rgba(255, 255, 255, 0.06);
  color: #f3e8ff;
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
}

.companion-chip {
  cursor: pointer;
  transition: all 0.16s ease;
}

.companion-chip small {
  font-size: 10px;
  opacity: 0.72;
}

.companion-chip.is-selected {
  border-color: #c084fc;
  background: rgba(168, 85, 247, 0.3);
  color: #ffffff;
}

.comp-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.companion-hint {
  margin: 0;
  font-size: 11px;
  line-height: 1.45;
  color: rgba(226, 232, 255, 0.76);
}

.slot-badge {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  background: rgba(52, 211, 153, 0.18);
  border: 1px solid rgba(52, 211, 153, 0.42);
  color: #a7f3d0;
}

.slot-badge.is-full {
  background: rgba(248, 113, 113, 0.18);
  border-color: rgba(248, 113, 113, 0.42);
  color: #fecaca;
}

.capture-toggle {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.45;
  color: #f8fafc;
  cursor: pointer;
}

.capture-toggle input {
  margin-top: 2px;
  accent-color: #a855f7;
}

.reason-input {
  width: 100%;
  box-sizing: border-box;
  border-radius: 10px;
  border: 1px solid rgba(216, 180, 254, 0.32);
  background: rgba(8, 10, 28, 0.65);
  color: #f8fafc;
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
  padding: 8px 10px;
  resize: vertical;
}

.reason-input:focus {
  outline: none;
  border-color: #c084fc;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 2px;
}

.foot-btn {
  padding: 7px 14px;
  border-radius: 10px;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.btn-cancel {
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
}

.btn-portal {
  border: none;
  background: linear-gradient(120deg, #7c3aed, #a855f7);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.38);
}

.btn-portal:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}
</style>
