<script setup lang="ts">
import type { TimeSlot } from '../../../schema';

defineProps<{
  playerName: string;
  day: number;
  timeSlot: TimeSlot;
  stage: string;
  present?: boolean;
  heroineName?: string;
}>();
</script>

<template>
  <header class="header">
    <div v-if="present !== false" class="who">
      <span class="name-pill">{{ heroineName || '吕青青' }}</span>
      <span class="stage-badge">{{ stage }}</span>
    </div>
    <div v-else class="who">
      <span class="park-pill">拌面园区</span>
    </div>
    <span class="day-chip">第 {{ day }} 天 · {{ timeSlot }}</span>
  </header>
</template>

<style scoped>
.header {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.who { display: flex; align-items: center; gap: 10px; min-width: 0; }

.name-pill {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--c-stage) 50%, transparent);
  background: linear-gradient(120deg, color-mix(in srgb, var(--c-stage) 22%, transparent), transparent);
  color: var(--c-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.park-pill {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 1.5px;
  padding: 5px 13px;
  border-radius: 999px;
  border: 1px solid var(--c-border-glass);
  background: var(--c-surface-strong);
  color: var(--c-text-primary);
  white-space: nowrap;
}

.day-chip {
  font-size: 12px;
  color: var(--c-text-muted);
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px dashed var(--c-border-glass);
  white-space: nowrap;
}

.stage-badge {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 2px;
  color: var(--c-stage);
  padding: 5px 16px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--c-stage) 55%, transparent);
  background: color-mix(in srgb, var(--c-stage) 14%, transparent);
  box-shadow: 0 0 16px color-mix(in srgb, var(--c-stage) 30%, transparent);
  white-space: nowrap;
}
</style>
