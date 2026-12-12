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

defineEmits<{
  'open-tutorial': [];
  'open-gallery': [];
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
    <div class="header-right">
      <span class="day-chip">第 {{ day }} 天 · {{ timeSlot }}</span>
      <button
        type="button"
        class="help-btn gallery-btn"
        aria-label="打开 CG 回忆图库"
        title="CG 回忆图库"
        @click="$emit('open-gallery')"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="2.8" width="12" height="10.4" rx="2" />
          <circle cx="5.7" cy="6.2" r="1" />
          <path d="M14 10.6l-3.1-3.1a1 1 0 0 0-1.4 0L4.8 12.2" />
        </svg>
      </button>
      <button
        type="button"
        class="help-btn"
        aria-label="查看园区引导"
        title="查看园区引导"
        @click="$emit('open-tutorial')"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6.1 6.2a2 2 0 1 1 3.1 1.7c-.8.5-1.2 1-1.2 1.8" />
          <circle cx="8" cy="12.2" r="0.7" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 6px 8px;
}
.who { display: flex; align-items: center; gap: 7px; min-width: 0; flex-shrink: 0; }

.name-pill {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.8px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--c-stage) 50%, transparent);
  background: linear-gradient(120deg, color-mix(in srgb, var(--c-stage) 22%, transparent), transparent);
  color: var(--c-text-primary);
  white-space: nowrap;
  flex-shrink: 0;
}

.park-pill {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 1.5px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid var(--c-border-glass);
  background: var(--c-surface-strong);
  color: var(--c-text-primary);
  white-space: nowrap;
}

.header-right {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  margin-left: auto;
}

.day-chip {
  font-size: 11.5px;
  color: var(--c-text-muted);
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px dashed var(--c-border-glass);
  white-space: nowrap;
}

.help-btn {
  width: 23px;
  height: 23px;
  border-radius: 999px;
  border: 1px solid var(--c-border-glass);
  background: rgba(255, 255, 255, 0.06);
  color: var(--c-text-muted);
  display: grid;
  place-items: center;
  padding: 0;
  cursor: pointer;
  flex-shrink: 0;
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}

.help-btn:hover {
  color: #fbcfe8;
  border-color: rgba(249, 168, 212, 0.55);
  background: rgba(244, 114, 182, 0.16);
}

.help-btn svg {
  width: 13px;
  height: 13px;
}

.stage-badge {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1.2px;
  color: var(--c-stage);
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--c-stage) 55%, transparent);
  background: color-mix(in srgb, var(--c-stage) 14%, transparent);
  box-shadow: 0 0 16px color-mix(in srgb, var(--c-stage) 30%, transparent);
  white-space: nowrap;
  flex-shrink: 0;
}
</style>
