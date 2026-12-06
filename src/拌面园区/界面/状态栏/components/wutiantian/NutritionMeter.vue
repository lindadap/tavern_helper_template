<script setup lang="ts">
import { computed } from 'vue';
import {
  nextDayNutritionPreview,
  NUTRITION_STAGES,
  type NutritionStage,
} from '../../../../schema';

const props = defineProps<{
  value: number;
  settledStage: NutritionStage;
}>();

const MAX = 200;
const THRESHOLDS = [40, 90, 140, 190] as const;

const clampedValue = computed(() => Math.max(0, Math.min(MAX, Math.round(props.value))));
const fillWidth = computed(() => `${(clampedValue.value / MAX) * 100}%`);
const settleInfo = computed(() => nextDayNutritionPreview(clampedValue.value, props.settledStage));
</script>

<template>
  <section class="card nutrition-card">
    <div class="meter-head">
      <div class="head-left">
        <span class="card-label">养分值</span>
        <span class="stage-chip">{{ settledStage }}</span>
      </div>
      <span class="meter-value">{{ clampedValue }} <i>/ {{ MAX }}</i></span>
    </div>

    <div class="bar-container">
      <div class="bar-fill" :style="{ width: fillWidth }">
        <span class="bar-shimmer"></span>
      </div>
      <span
        v-for="t in THRESHOLDS"
        :key="t"
        class="bar-tick"
        :class="{ passed: clampedValue >= t }"
        :style="{ left: `${(t / MAX) * 100}%` }"
      ></span>
    </div>

    <div class="scale">
      <span>0</span>
      <span>40</span>
      <span>90</span>
      <span>140</span>
      <span>190</span>
    </div>

    <div class="bar-marks">
      <span
        v-for="stage in NUTRITION_STAGES"
        :key="stage"
        :class="{ active: settledStage === stage }"
      >
        {{ stage }}
      </span>
    </div>

    <div class="settle-row">
      <span class="settle-hint">隔日自动结算</span>
      <span class="settle-chip">{{ settleInfo.label }}</span>
    </div>
  </section>
</template>

<style scoped>
.nutrition-card {
  width: 100%;
}

.meter-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.head-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.head-left .card-label {
  margin-bottom: 0;
}

.stage-chip {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.6px;
  padding: 2px 9px;
  border-radius: 999px;
  color: #fbcfe8;
  background: rgba(244, 114, 182, 0.2);
  border: 1px solid rgba(249, 168, 212, 0.45);
}

.meter-value {
  font-size: 19px;
  font-weight: 700;
  color: var(--c-text-primary);
  font-variant-numeric: tabular-nums;
}

.meter-value i {
  font-style: normal;
  font-size: 12px;
  color: var(--c-text-muted);
  font-weight: 400;
}

.bar-container {
  position: relative;
  height: 12px;
  border-radius: 999px;
  background: var(--c-bar-track);
  overflow: hidden;
  margin: 10px 0 8px;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45);
}

.bar-fill {
  position: relative;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #fff1f7 0%, #fbcfe8 38%, #f472b6 100%);
  box-shadow: 0 0 12px rgba(244, 114, 182, 0.55);
  transition: width 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  overflow: hidden;
}

.bar-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
  animation: shimmer 2.8s ease-in-out infinite;
}

.bar-tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1.5px;
  background: rgba(255, 220, 236, 0.28);
  transition: background 0.3s ease;
}

.bar-tick.passed {
  background: rgba(255, 255, 255, 0.85);
}

.scale {
  position: relative;
  height: 16px;
  font-size: 10px;
  color: var(--c-text-muted);
  margin-bottom: 6px;
}

.scale span {
  position: absolute;
  transform: translateX(-50%);
}

.scale span:nth-child(1) { left: 0; transform: none; }
.scale span:nth-child(2) { left: 20%; }
.scale span:nth-child(3) { left: 45%; }
.scale span:nth-child(4) { left: 70%; }
.scale span:last-child { right: 0; transform: none; }

.bar-marks {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  text-align: center;
  font-size: 11px;
  color: var(--c-text-muted);
}

.bar-marks .active {
  color: #fbcfe8;
  font-weight: 700;
  text-shadow: 0 0 8px rgba(249, 168, 212, 0.45);
}

.settle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px dashed rgba(249, 168, 212, 0.28);
  font-size: 11.5px;
}

.settle-hint {
  color: var(--c-text-muted);
  letter-spacing: 0.4px;
}

.settle-chip {
  padding: 2px 9px;
  border-radius: 999px;
  font-weight: 600;
  color: #fce7f3;
  background: rgba(244, 114, 182, 0.16);
  border: 1px solid rgba(249, 168, 212, 0.38);
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}
</style>
