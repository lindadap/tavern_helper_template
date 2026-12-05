<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CompanyLocation, MapLocation, RosterMember, Schema, TimeSlot } from '../../../../schema';
import HeaderBar from '../HeaderBar.vue';
import EmotionCard from '../EmotionCard.vue';
import PortraitStage from '../PortraitStage.vue';
import VoiceCard from '../VoiceCard.vue';
import SpecialButton from '../SpecialButton.vue';
import CompanyMapPanel from '../CompanyMapPanel.vue';
import RosterPanel from '../RosterPanel.vue';
import FamePanel from '../FamePanel.vue';
import ShapingMeter from './ShapingMeter.vue';
import type { RolledHeteromorph } from '../../../../heteromorph-pool';
import type { ParkFameState } from '../../../../park-fame';
import type { MapOccupant } from '../../map-data';
import type { RosterArchiveMap } from '../../roster-archive';
import type { DispatchAssignment } from '../../dispatch';
import type { HeroineLockState, StoryMilestoneMeta } from '../../../../story-milestones';

const props = defineProps<{
  playerName: string;
  day: number;
  timeSlot: TimeSlot;
  heroine: Schema['吕青青'];
  effectiveStage?: Schema['吕青青']['$阶段'];
  heroineLockState?: HeroineLockState;
  pendingMilestones?: StoryMilestoneMeta[];
  actionBusy?: boolean;
  playerLocation: MapLocation;
  occupants: MapOccupant[];
  roster: Record<string, RosterMember>;
  archive: RosterArchiveMap;
  fame: ParkFameState;
  floorId?: number;
  mapBusy: boolean;
  mapNotice: string;
  rosterNotice: string;
  canEditMap: boolean;
}>();

defineEmits<{
  'special-event': [];
  'trigger-milestone': [milestoneId: string];
  'start-battle': [payload: { fighterInput: string; opponent: RolledHeteromorph }];
  'dispatch-out': [payload: { assignments: DispatchAssignment[]; note: string }];
  'dispatch-recall': [payload: { names: string[]; note: string }];
  'map-travel': [payload: { destination: MapLocation; companionIds: string[]; reasonInput: string }];
}>();

const mapPanelRef = ref<InstanceType<typeof CompanyMapPanel>>();
function handleOpenDispatch(mode: 'out' | 'recall') {
  mapPanelRef.value?.openDispatchDialog(mode);
}

import { PORTRAITS } from '../../portraits';

// Extensible active-heroine check: only render heroine status block when at least one heroine is on-stage.
const hasActiveHeroine = computed(() => props.heroine.在场 === true);
const shownStage = computed(() => props.effectiveStage ?? props.heroine.$阶段);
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

const stageLine = computed(() => ({
  宠物期: '青青是主人的宠物，理所当然要被宠爱的宠物',
  暧昧期: '青青。。不知道自己是不是宠物。',
  恋爱期: '青青想要成为心爱之人的心爱之人',
  妻子期: '青青是老公的老婆，理所当然要被宠爱的老婆。',
})[shownStage.value]);
</script>

<template>
  <section
    class="lq-root"
    :class="{ 'is-compact': !hasActiveHeroine }"
    :data-emotion="hasActiveHeroine ? heroine.情绪 : '平静'"
    :data-stage="hasActiveHeroine ? shownStage : '宠物期'"
  >
    <div class="aurora a1" aria-hidden="true"></div>
    <div class="aurora a2" aria-hidden="true"></div>
    <div class="aurora a3" aria-hidden="true"></div>
    <div class="particles" aria-hidden="true"><i v-for="n in 8" :key="n"></i></div>

    <HeaderBar
      :player-name="playerName"
      :day="day"
      :time-slot="timeSlot"
      :stage="shownStage"
      :present="hasActiveHeroine"
      heroine-name="吕青青"
    />

    <main v-if="hasActiveHeroine" class="stack">
      <div class="portrait-zone">
        <span class="halo" aria-hidden="true"></span>
        <span class="halo halo-2" aria-hidden="true"></span>
        <PortraitStage
          :emotion="heroine.情绪"
          :portraits="PORTRAITS"
          heroine-name="吕青青"
          :floor-id="floorId ?? 0"
          :chat-seed="fame.seed"
        />
      </div>

      <ShapingMeter
        :value="heroine.塑形度"
        :stage="shownStage"
        :pending-threshold="lvqingqingPendingThreshold"
        :lock-status="lvqingqingLockStatus"
        :lock-label="lvqingqingLockLabel"
      />

      <div class="info-row">
        <EmotionCard :emotion="heroine.情绪" />
        <VoiceCard :voice="heroine.心声" />
      </div>

      <p class="card stage-line">{{ stageLine }}</p>
    </main>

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
      :occupants="occupants"
      :roster="roster"
      :archive="archive"
      :busy="mapBusy"
      :notice="mapNotice"
      :can-edit="canEditMap"
      @start-battle="$emit('start-battle', $event)"
      @dispatch-out="$emit('dispatch-out', $event)"
      @dispatch-recall="$emit('dispatch-recall', $event)"
      @map-travel="$emit('map-travel', $event)"
    />

    <RosterPanel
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
  </section>
</template>

<style scoped>
.stage-line { width:100%; margin:0; color:var(--c-text-primary); font-size:13.5px; line-height:1.8; overflow-wrap:anywhere; }
.info-row { grid-template-columns:minmax(0, 0.85fr) minmax(0, 1.15fr); align-items:stretch; }
.lq-root {
  /* Fixed deep starry-indigo aurora theme across all stages (no late-stage whitening). */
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

/* Aurora glow layers */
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

/* Floating starlight particles */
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

/* Portrait stage & conic halo */
.portrait-zone {
  --pws: min(82vw, 330px);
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

@keyframes halo-rotate {
  from { transform: translate(-50%, -50%) rotate(0deg); }
  to { transform: translate(-50%, -50%) rotate(360deg); }
}
</style>
