<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  normalizePortraitList,
  pickStablePortraitIndex,
  type PortraitPool,
} from '../portraits';

const props = defineProps<{
  emotion: string;
  portraits: PortraitPool;
  heroineName: string;
  /** Optional portrait key override; defaults to emotion */
  portraitKey?: string;
  /** Optional custom outfit image pool (when wearing a manually locked outfit or battle armor) */
  overrideImages?: readonly string[];
  /** Extra unlocked outfit images matching current emotion (blended naturally into normal emotion pool) */
  extraImages?: readonly string[];
  /** Unique key identifying the active outfit pool for stable rotation & reset */
  overrideKey?: string;
  /** Display label for the currently worn outfit (replaces emotion in caption when active) */
  outfitLabel?: string;
  /** True when battle armor was auto-equipped by active arena combat */
  battleAutoTag?: boolean;
  /** Current message floor id for stable per-floor rotation */
  floorId?: number;
  /** Chat-level seed so each new playthrough gets its own shuffled order */
  chatSeed?: number;
}>();

const hasOverride = computed(() => Array.isArray(props.overrideImages) && props.overrideImages.length > 0);
const resolvedKey = computed(() =>
  hasOverride.value ? (props.overrideKey || props.outfitLabel || 'outfit') : (props.portraitKey ?? props.emotion),
);
const portraitList = computed(() => {
  if (hasOverride.value) return [...(props.overrideImages ?? [])];
  const base = normalizePortraitList(props.portraits[resolvedKey.value]);
  const extras = props.extraImages ?? [];
  if (extras.length === 0) return base;
  const seen = new Set(base);
  const merged = [...base];
  for (const url of extras) {
    if (url && !seen.has(url)) {
      seen.add(url);
      merged.push(url);
    }
  }
  return merged;
});
const poolSize = computed(() => portraitList.value.length);

const baseIndex = computed(() =>
  pickStablePortraitIndex(
    poolSize.value,
    props.floorId ?? 0,
    props.heroineName,
    resolvedKey.value,
    props.chatSeed ?? 0,
  ),
);

const manualOffset = ref(0);
const failedUrls = ref<string[]>([]);

watch([resolvedKey, () => props.heroineName], () => {
  manualOffset.value = 0;
  failedUrls.value = [];
});

const activeIndex = computed(() => {
  const total = poolSize.value;
  if (total === 0) return -1;
  const preferred = (baseIndex.value + manualOffset.value) % total;
  if (failedUrls.value.length === 0) return preferred;
  for (let step = 0; step < total; step++) {
    const candidate = (preferred + step) % total;
    if (!failedUrls.value.includes(portraitList.value[candidate])) {
      return candidate;
    }
  }
  return -1;
});

const portraitSrc = computed(() =>
  activeIndex.value >= 0 ? portraitList.value[activeIndex.value] : '',
);
const allFailed = computed(() => poolSize.value > 0 && activeIndex.value < 0);
const canSwitch = computed(() => {
  if (poolSize.value <= 1) return false;
  const availableCount = portraitList.value.filter(url => !failedUrls.value.includes(url)).length;
  return availableCount > 1;
});

function cyclePortrait() {
  if (!canSwitch.value) return;
  const total = poolSize.value;
  const current = activeIndex.value >= 0 ? activeIndex.value : baseIndex.value;
  for (let step = 1; step < total; step++) {
    const nextIdx = (current + step) % total;
    if (!failedUrls.value.includes(portraitList.value[nextIdx])) {
      manualOffset.value = (nextIdx - baseIndex.value + total) % total;
      return;
    }
  }
}

function onPortraitError() {
  const badUrl = portraitSrc.value;
  if (!badUrl) return;
  console.warn('[banmian] 立绘加载失败:', badUrl);
  if (!failedUrls.value.includes(badUrl)) {
    failedUrls.value = [...failedUrls.value, badUrl];
  }
}
</script>

<template>
  <figure class="portrait-stage">
    <div
      class="portrait-frame"
      :class="{ failed: allFailed, 'is-interactive': canSwitch }"
      :role="canSwitch ? 'button' : undefined"
      :tabindex="canSwitch ? 0 : undefined"
      :aria-label="canSwitch ? `切换${heroineName}${emotion}立绘（${activeIndex + 1}/${poolSize}）` : undefined"
      @click="cyclePortrait"
      @keydown.enter.prevent="cyclePortrait"
      @keydown.space.prevent="cyclePortrait"
    >
      <img
        v-if="portraitSrc && !allFailed"
        :key="portraitSrc"
        :src="portraitSrc"
        :alt="`${heroineName}·${emotion}`"
        @error="onPortraitError"
      />
      <div v-else class="portrait-placeholder">
        <svg
          v-if="!allFailed"
          class="placeholder-emblem"
          viewBox="0 0 88 88"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M24 38 L20 18 L37 29" />
          <path d="M64 38 L68 18 L51 29" />
          <circle cx="44" cy="48" r="22" />
          <path d="M36 46 Q39 43 42 46" />
          <path d="M46 46 Q49 43 52 46" />
          <path d="M40 55 Q44 58 48 55" />
        </svg>
        <span class="placeholder-text">{{ allFailed ? '立绘加载失败' : `${heroineName} · 待添加立绘` }}</span>
      </div>
      <span class="frame-gloss" aria-hidden="true"></span>
      <span v-if="battleAutoTag" class="battle-armor-badge">备战着装</span>
      <span v-if="canSwitch && activeIndex >= 0" class="portrait-switch-badge" aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12.5 5.5H4.2l2.2-2.2" />
          <path d="M3.5 10.5h8.3l-2.2 2.2" />
        </svg>
        <span>{{ activeIndex + 1 }}/{{ poolSize }}</span>
      </span>
    </div>

    <figcaption class="portrait-caption">
      {{ hasOverride && outfitLabel ? `${outfitLabel} · ${heroineName}` : `${emotion} · ${heroineName}` }}
    </figcaption>
  </figure>
</template>

<style scoped>
.portrait-stage {
  --pw: min(82vw, 330px);
  position: relative;
  margin: 14px 0 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.portrait-frame {
  position: relative;
  width: var(--pw);
  aspect-ratio: 832 / 1216;
  border-radius: 18px 18px 44% 44% / 18px 18px 26% 26%;
  overflow: hidden;
  border: 1.5px solid color-mix(in srgb, var(--c-accent) 55%, var(--c-border-glass));
  background:
    radial-gradient(circle at 50% 118%, color-mix(in srgb, var(--c-stage) 30%, transparent), transparent 62%),
    linear-gradient(165deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.02));
  box-shadow:
    0 10px 30px color-mix(in srgb, rgba(0, 0, 0, 0.5), rgba(70, 100, 170, 0.28) var(--shadow-tint, 0%)),
    0 0 22px color-mix(in srgb, var(--c-accent) 30%, transparent);
  animation: portrait-breathe 5.5s ease-in-out infinite;
  transition: border-color 0.6s ease, transform 0.16s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.portrait-frame.is-interactive {
  cursor: pointer;
}

.portrait-frame.is-interactive:hover {
  border-color: color-mix(in srgb, var(--c-accent) 82%, #ffffff);
}

.portrait-frame.is-interactive:active {
  transform: scale(0.99);
}

.portrait-frame.is-interactive:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--c-accent) 85%, #ffffff);
  outline-offset: 2px;
}

.portrait-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
  animation: portrait-fade-in 0.22s ease-out;
}

.portrait-switch-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(10, 14, 39, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(6px);
  color: rgba(238, 242, 255, 0.88);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.4px;
  pointer-events: none;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.portrait-frame.is-interactive:hover .portrait-switch-badge {
  background: rgba(16, 22, 56, 0.78);
  border-color: color-mix(in srgb, var(--c-accent) 70%, rgba(255, 255, 255, 0.3));
}

.portrait-switch-badge svg {
  width: 11px;
  height: 11px;
  flex-shrink: 0;
}

.battle-armor-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;
  padding: 3px 9px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(185, 28, 28, 0.86), rgba(127, 29, 29, 0.88));
  border: 1px solid rgba(252, 165, 165, 0.56);
  color: #fff1f2;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.6px;
  backdrop-filter: blur(6px);
  pointer-events: none;
}

/* Glass gloss sweep */
.frame-gloss {
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.16) 46%, transparent 60%);
  background-size: 250% 100%;
  animation: gloss-sweep 6s ease-in-out infinite;
  pointer-events: none;
}

.portrait-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--c-text-muted);
}
.placeholder-emblem {
  width: 64px;
  height: 64px;
  opacity: 0.62;
  color: var(--c-accent);
}
.placeholder-text { font-size: 12px; letter-spacing: 1.5px; }

.portrait-caption {
  font-size: 12px;
  letter-spacing: 3px;
  color: var(--c-text-muted);
  text-shadow: 0 1px 4px color-mix(in srgb, rgba(0, 0, 0, 0.3), rgba(255, 255, 255, 0.55) var(--shadow-tint, 0%));
}

@keyframes portrait-fade-in {
  from { opacity: 0.55; }
  to { opacity: 1; }
}

@keyframes portrait-breathe {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-4px) scale(1.012); }
}
@keyframes gloss-sweep {
  0%, 55% { background-position: 130% 0; }
  100% { background-position: -130% 0; }
}
</style>
