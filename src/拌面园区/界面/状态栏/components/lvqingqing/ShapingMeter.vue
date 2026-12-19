<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  value: number;
  stage: string;
  label?: string;
  stageLabels?: readonly [string, string, string, string];
  fillGradient?: string;
  hintBadge?: string;
  pendingThreshold?: number | null;
  lockStatus?: 'none' | 'waiting_prereq' | 'ready';
  lockLabel?: string;
}>();

const MAX = 300;
const THRESHOLDS = [90, 180, 270];
const DEFAULT_STAGES: readonly [string, string, string, string] = ['宠物期', '暧昧期', '恋爱期', '妻子期'];

const meterLabel = computed(() => props.label || '塑形度');
const marks = computed(() => props.stageLabels ?? DEFAULT_STAGES);
const fill_width = computed(() => `${Math.min(100, (props.value / MAX) * 100)}%`);
const fillStyle = computed(() => ({
  width: fill_width.value,
  ...(props.fillGradient ? { background: props.fillGradient } : {}),
}));
const isWaitingPrereq = computed(() => props.lockStatus === 'waiting_prereq' && props.pendingThreshold != null);
const isReadyLock = computed(() => props.lockStatus !== 'waiting_prereq' && props.pendingThreshold != null);
const shownLockLabel = computed(() => props.lockLabel || (isWaitingPrereq.value ? '待确认爱恋' : '待突破'));
</script>

<template>
  <section
    class="card shaping-card"
    :class="{ 'has-lock': isReadyLock, 'has-prereq': isWaitingPrereq }"
  >
    <div class="meter-head">
      <span class="card-label">{{ meterLabel }}</span>
      <span class="meter-right">
        <span v-if="hintBadge && pendingThreshold == null" class="hint-pill">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M8 2v12M3 5l10 6M13 5L3 11" />
          </svg>
          <span>{{ hintBadge }}</span>
        </span>
        <span
          v-if="pendingThreshold != null"
          class="lock-pill"
          :class="{ 'is-prereq': isWaitingPrereq }"
        >
          <svg
            v-if="isWaitingPrereq"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M8 13.4s-4.6-2.9-4.6-6.2A2.6 2.6 0 0 1 8 5.4a2.6 2.6 0 0 1 4.6 1.8c0 3.3-4.6 6.2-4.6 6.2z" />
          </svg>
          <svg
            v-else
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3.5" y="7.2" width="9" height="6.3" rx="1.6" />
            <path d="M5.5 7.2V5.3a2.5 2.5 0 0 1 5 0v1.9" />
          </svg>
          <span>{{ shownLockLabel }}</span>
        </span>
        <span class="meter-value">{{ value }} <i>/ {{ MAX }}</i></span>
      </span>
    </div>

    <div class="bar-container">
      <div class="bar-fill" :style="fillStyle">
        <span class="bar-shimmer"></span>
      </div>
      <span
        v-for="t in THRESHOLDS"
        :key="t"
        class="bar-tick"
        :class="{
          passed: value >= t && pendingThreshold !== t,
          'is-locked': pendingThreshold === t && isReadyLock,
          'is-prereq': pendingThreshold === t && isWaitingPrereq,
        }"
        :style="{ left: `${(t / MAX) * 100}%` }"
      ></span>
    </div>

    <div class="scale">
      <span>0</span>
      <span :class="{ 'is-locked': pendingThreshold === 90 && isReadyLock, 'is-prereq': pendingThreshold === 90 && isWaitingPrereq }">90</span>
      <span :class="{ 'is-locked': pendingThreshold === 180 && isReadyLock, 'is-prereq': pendingThreshold === 180 && isWaitingPrereq }">180</span>
      <span :class="{ 'is-locked': pendingThreshold === 270 && isReadyLock, 'is-prereq': pendingThreshold === 270 && isWaitingPrereq }">270</span>
      <span>300</span>
    </div>
    <div class="bar-marks">
      <span v-for="mark in marks" :key="mark" :class="{ active: stage === mark }">{{ mark }}</span>
    </div>
  </section>
</template>

<style scoped>
.shaping-card { width: 100%; }
.shaping-card.has-lock {
  border-color: rgba(251, 191, 36, 0.45);
  box-shadow: 0 0 18px rgba(251, 191, 36, 0.14);
}
.shaping-card.has-prereq {
  border-color: rgba(244, 114, 182, 0.44);
  box-shadow: 0 0 16px rgba(244, 114, 182, 0.14);
}
.scale { position:relative; height:16px; font-size:10px; color:var(--c-text-muted); margin-bottom:8px; }
.scale span { position:absolute; transform:translateX(-50%); transition: color 0.3s ease; }
.scale span.is-locked {
  color: #fde68a;
  font-weight: 700;
  text-shadow: 0 0 8px rgba(251, 191, 36, 0.65);
}
.scale span.is-prereq {
  color: #fbcfe8;
  font-weight: 700;
  text-shadow: 0 0 8px rgba(244, 114, 182, 0.65);
}
.scale span:nth-child(1) { left:0; transform:none; }
.scale span:nth-child(2) { left:30%; }
.scale span:nth-child(3) { left:60%; }
.scale span:nth-child(4) { left:89%; }
.scale span:last-child { right:0; transform:none; }

.meter-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.meter-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.lock-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(251, 191, 36, 0.52);
  background: rgba(251, 191, 36, 0.14);
  color: #fde68a;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.4px;
  animation: lock-glow 2.4s ease-in-out infinite;
}
.lock-pill.is-prereq {
  border-color: rgba(244, 114, 182, 0.55);
  background: rgba(244, 114, 182, 0.15);
  color: #fbcfe8;
  animation: prereq-glow 2.6s ease-in-out infinite;
}
.lock-pill svg {
  width: 11px;
  height: 11px;
  flex-shrink: 0;
}
.hint-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid rgba(110, 231, 183, 0.36);
  background: rgba(16, 185, 129, 0.14);
  color: #a7f3d0;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.3px;
  white-space: nowrap;
}
.hint-pill svg {
  width: 11px;
  height: 11px;
  flex-shrink: 0;
}
.meter-value {
  font-size: 17px;
  font-weight: 700;
  color: var(--c-stage);
  text-shadow: 0 0 12px color-mix(in srgb, var(--c-stage) 50%, transparent);
}
.meter-value i { font-style: normal; font-size: 11px; color: var(--c-text-muted); }

.bar-container {
  position: relative;
  height: 18px;
  border-radius: 999px;
  background: var(--c-bar-track, rgba(0, 0, 0, 0.38));
  border: 1px solid var(--c-border-glass);
  overflow: hidden;
  margin: 4px 0 6px;
}

.bar-fill {
  position: relative;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #5eead4 0%, #8b7cf6 45%, #fbbf24 72%, #fb7185 100%);
  box-shadow: 0 0 14px color-mix(in srgb, var(--c-stage) 60%, transparent);
  transition: width 0.9s cubic-bezier(0.22, 1, 0.36, 1);
  overflow: hidden;
}

/* Shimmer */
.bar-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 20%, rgba(255, 255, 255, 0.5) 50%, transparent 80%);
  background-size: 220% 100%;
  animation: shimmer 2.8s linear infinite;
}

.bar-tick {
  position: absolute;
  top: 0;
  width: 2px;
  height: 100%;
  background: rgba(255, 255, 255, 0.35);
  transform: translateX(-1px);
  transition: background 0.4s ease, box-shadow 0.4s ease;
}
.bar-tick.passed { background: rgba(10, 14, 39, 0.75); }
.bar-tick.is-locked {
  width: 3px;
  background: #fde68a;
  box-shadow: 0 0 10px rgba(251, 191, 36, 0.95);
}
.bar-tick.is-prereq {
  width: 3px;
  background: #f9a8d4;
  box-shadow: 0 0 10px rgba(244, 114, 182, 0.95);
}

.bar-marks {
  display: flex;
  justify-content: space-between;
  font-size: 10.5px;
  letter-spacing: 1.5px;
  color: var(--c-text-muted);
}
.bar-marks span { transition: color 0.4s ease, text-shadow 0.4s ease; }
.bar-marks span.active {
  color: var(--c-stage);
  font-weight: 700;
  text-shadow: 0 0 10px color-mix(in srgb, var(--c-stage) 60%, transparent);
}

@keyframes shimmer {
  from { background-position: 130% 0; }
  to { background-position: -130% 0; }
}
@keyframes lock-glow {
  0%, 100% { box-shadow: 0 0 6px rgba(251, 191, 36, 0.25); }
  50% { box-shadow: 0 0 14px rgba(251, 191, 36, 0.55); }
}
@keyframes prereq-glow {
  0%, 100% { box-shadow: 0 0 6px rgba(244, 114, 182, 0.22); }
  50% { box-shadow: 0 0 14px rgba(244, 114, 182, 0.5); }
}
</style>
