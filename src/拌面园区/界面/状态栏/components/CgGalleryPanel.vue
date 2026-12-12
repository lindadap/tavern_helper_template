<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import {
  getCgUrls,
  type CgCategory,
  type CgHeroineGroup,
  type ResolvedCgItem,
} from '../../../cg-catalog';

const props = defineProps<{
  items: readonly ResolvedCgItem[];
}>();

const sectionRef = ref<HTMLElement | null>(null);
const lightboxRef = ref<HTMLElement | null>(null);
const expanded = ref(false);
const scope = ref<'chat' | 'global'>('chat');
const selectedHeroine = ref<'全部' | CgHeroineGroup>('全部');
const selectedCategory = ref<'全部' | CgCategory>('全部');
const maskNsfw = ref(true);
const activeLightboxId = ref<string | null>(null);
const activeVariantIdx = ref(0);
const failedThumbs = ref<Record<string, boolean>>({});
const lightboxLoading = ref(false);
const lightboxError = ref(false);
const lightboxRetryNonce = ref(0);

function isItemUnlocked(item: ResolvedCgItem): boolean {
  return scope.value === 'global' ? item.unlockedGlobally : item.unlockedInChat;
}

const totalCount = computed(() => props.items.length);
const chatUnlockedCount = computed(() => props.items.filter(i => i.unlockedInChat).length);
const globalUnlockedCount = computed(() => props.items.filter(i => i.unlockedGlobally).length);
const shownUnlockedCount = computed(() =>
  scope.value === 'global' ? globalUnlockedCount.value : chatUnlockedCount.value,
);

const hasAnyNsfw = computed(() => props.items.some(i => i.entry.isNsfw === true));

const heroineOptions = computed<('全部' | CgHeroineGroup)[]>(() => {
  const seen = new Set<CgHeroineGroup>();
  const list: ('全部' | CgHeroineGroup)[] = ['全部'];
  for (const item of props.items) {
    if (!seen.has(item.entry.heroine)) {
      seen.add(item.entry.heroine);
      list.push(item.entry.heroine);
    }
  }
  return list;
});

const categoryOptions = computed<('全部' | CgCategory)[]>(() => {
  const seen = new Set<CgCategory>();
  for (const item of props.items) {
    seen.add(item.entry.category);
  }
  if (seen.size <= 1) return [];
  return ['全部', ...Array.from(seen)];
});

const filteredItems = computed(() =>
  props.items.filter(item => {
    if (selectedHeroine.value !== '全部' && item.entry.heroine !== selectedHeroine.value) return false;
    if (selectedCategory.value !== '全部' && item.entry.category !== selectedCategory.value) return false;
    return true;
  }),
);

const unlockedFilteredItems = computed(() => filteredItems.value.filter(isItemUnlocked));

const activeLightboxItem = computed(() => {
  if (!activeLightboxId.value) return null;
  const hit = unlockedFilteredItems.value.find(i => i.entry.id === activeLightboxId.value);
  if (hit) return hit;
  return props.items.find(i => i.entry.id === activeLightboxId.value && isItemUnlocked(i)) ?? null;
});

const activeLightboxIndex = computed(() => {
  if (!activeLightboxItem.value) return -1;
  return unlockedFilteredItems.value.findIndex(i => i.entry.id === activeLightboxItem.value!.entry.id);
});

const activeLightboxVariants = computed<readonly string[]>(() => {
  const item = activeLightboxItem.value;
  if (!item) return [];
  return getCgUrls(item.entry);
});

const activeLightboxUrl = computed(() => {
  const urls = activeLightboxVariants.value;
  if (urls.length === 0) return '';
  const safeIdx = Math.max(0, Math.min(urls.length - 1, activeVariantIdx.value));
  const baseUrl = urls[safeIdx];
  if (lightboxRetryNonce.value === 0) return baseUrl;
  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}retry=${lightboxRetryNonce.value}`;
});

watch(activeLightboxId, next => {
  activeVariantIdx.value = 0;
  if (!next) {
    lightboxLoading.value = false;
    lightboxError.value = false;
    lightboxRetryNonce.value = 0;
    return;
  }
  lightboxLoading.value = true;
  lightboxError.value = false;
  lightboxRetryNonce.value = 0;
});

watch(activeVariantIdx, () => {
  if (!activeLightboxId.value) return;
  lightboxLoading.value = true;
  lightboxError.value = false;
  lightboxRetryNonce.value = 0;
});

function toggleExpand() {
  expanded.value = !expanded.value;
  if (!expanded.value) {
    activeLightboxId.value = null;
  }
}

function openAndFocus() {
  expanded.value = true;
  void nextTick(() => {
    sectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function openLightbox(item: ResolvedCgItem) {
  if (!isItemUnlocked(item)) return;
  activeLightboxId.value = item.entry.id;
  void nextTick(() => {
    lightboxRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function closeLightbox() {
  activeLightboxId.value = null;
}

function stepLightbox(delta: number) {
  const list = unlockedFilteredItems.value;
  if (list.length <= 1 || activeLightboxIndex.value < 0) return;
  const nextIdx = (activeLightboxIndex.value + delta + list.length) % list.length;
  activeLightboxId.value = list[nextIdx].entry.id;
}

function stepVariant(delta: number) {
  const len = activeLightboxVariants.value.length;
  if (len <= 1) return;
  activeVariantIdx.value = (activeVariantIdx.value + delta + len) % len;
}

function selectVariant(idx: number) {
  const len = activeLightboxVariants.value.length;
  if (idx < 0 || idx >= len) return;
  activeVariantIdx.value = idx;
}

function variantCountOf(item: ResolvedCgItem): number {
  return getCgUrls(item.entry).length;
}

function retryLightboxImage() {
  lightboxError.value = false;
  lightboxLoading.value = true;
  lightboxRetryNonce.value += 1;
}

function onThumbError(id: string) {
  failedThumbs.value = { ...failedThumbs.value, [id]: true };
}

function heroineBadgeClass(heroine: CgHeroineGroup): string {
  if (heroine === '吕青青') return 'badge-lqq';
  if (heroine === '吴恬恬') return 'badge-wtt';
  if (heroine === '双人') return 'badge-dual';
  return 'badge-common';
}

defineExpose({
  openAndFocus,
  setExpanded(next: boolean) {
    expanded.value = next;
    if (!next) activeLightboxId.value = null;
  },
  isExpanded: () => expanded.value,
});
</script>

<template>
  <section ref="sectionRef" class="cg-section" aria-label="CG 回忆图库">
    <button
      type="button"
      class="cg-toggle"
      :aria-expanded="expanded"
      @click="toggleExpand"
    >
      <span class="toggle-left">
        <svg class="cg-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="M21 15.5l-4.8-4.8a1.4 1.4 0 0 0-2 0L6.5 18.5" />
        </svg>
        <span class="toggle-title">CG 回忆图库</span>
        <span class="count-chip">{{ shownUnlockedCount }} / {{ totalCount }}</span>
      </span>

      <span class="toggle-right">
        <span class="toggle-hint">{{ expanded ? '收起' : '展开' }}</span>
        <svg class="chevron-icon" :class="{ 'is-open': expanded }" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </span>
    </button>

    <div v-if="expanded" class="cg-body">
      <div class="cg-toolbar">
        <div class="scope-switch" role="tablist" aria-label="图库范围">
          <button
            type="button"
            class="scope-btn"
            :class="{ 'is-active': scope === 'chat' }"
            role="tab"
            :aria-selected="scope === 'chat'"
            @click="scope = 'chat'"
          >
            本局 {{ chatUnlockedCount }}
          </button>
          <button
            type="button"
            class="scope-btn"
            :class="{ 'is-active': scope === 'global' }"
            role="tab"
            :aria-selected="scope === 'global'"
            @click="scope = 'global'"
          >
            全档 {{ globalUnlockedCount }}
          </button>
        </div>

        <button
          v-if="hasAnyNsfw"
          type="button"
          class="mask-btn"
          :class="{ 'is-on': maskNsfw }"
          :aria-pressed="maskNsfw"
          @click="maskNsfw = !maskNsfw"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="maskNsfw" d="M3 3l18 18" />
            <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
            <circle cx="12" cy="12" r="2.6" />
          </svg>
          <span>{{ maskNsfw ? '遮罩已开' : '遮罩已关' }}</span>
        </button>
      </div>

      <div v-if="heroineOptions.length > 2" class="filter-row" role="tablist" aria-label="按角色筛选">
        <button
          v-for="opt in heroineOptions"
          :key="opt"
          type="button"
          class="filter-pill"
          :class="{ 'is-active': selectedHeroine === opt }"
          role="tab"
          :aria-selected="selectedHeroine === opt"
          @click="selectedHeroine = opt"
        >
          {{ opt }}
        </button>
      </div>

      <div v-if="categoryOptions.length > 0" class="filter-row filter-row-sub" role="tablist" aria-label="按分类筛选">
        <button
          v-for="cat in categoryOptions"
          :key="cat"
          type="button"
          class="filter-pill is-sub"
          :class="{ 'is-active': selectedCategory === cat }"
          role="tab"
          :aria-selected="selectedCategory === cat"
          @click="selectedCategory = cat"
        >
          {{ cat }}
        </button>
      </div>

      <!-- In-flow high-res Lightbox (avoids SillyTavern iframe vh clipping) -->
      <div v-if="activeLightboxItem" ref="lightboxRef" class="lightbox-card">
        <div class="lightbox-head">
          <div class="lightbox-title-wrap">
            <span class="heroine-badge" :class="heroineBadgeClass(activeLightboxItem.entry.heroine)">
              {{ activeLightboxItem.entry.heroine }}
            </span>
            <strong class="lightbox-title">{{ activeLightboxItem.entry.title }}</strong>
          </div>
          <button type="button" class="lightbox-close" aria-label="关闭大图" @click="closeLightbox">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="lightbox-stage">
          <div v-if="lightboxLoading && !lightboxError" class="lightbox-loading">正在加载高清原图…</div>
          <div v-if="lightboxError" class="lightbox-error">
            <span>图片加载失败，请检查网络连接</span>
            <button type="button" class="retry-btn" @click="retryLightboxImage">重新加载</button>
          </div>
          <img
            v-show="!lightboxError"
            :src="activeLightboxUrl"
            :alt="activeLightboxItem.entry.title"
            class="lightbox-img"
            :class="{ 'is-clickable': activeLightboxVariants.length > 1 }"
            @click="activeLightboxVariants.length > 1 ? stepVariant(1) : undefined"
            @load="lightboxLoading = false"
            @error="lightboxLoading = false; lightboxError = true"
          />
        </div>

        <div v-if="activeLightboxVariants.length > 1" class="variant-bar" aria-label="切换本组差分">
          <span class="variant-label">差分 {{ activeVariantIdx + 1 }} / {{ activeLightboxVariants.length }}</span>
          <div class="variant-dots">
            <button
              v-for="(_, vIdx) in activeLightboxVariants"
              :key="vIdx"
              type="button"
              class="variant-dot"
              :class="{ 'is-active': activeVariantIdx === vIdx }"
              @click="selectVariant(vIdx)"
            >
              {{ vIdx + 1 }}
            </button>
          </div>
          <div class="variant-arrows">
            <button type="button" class="mini-step-btn" aria-label="上一张差分" @click="stepVariant(-1)">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5" /></svg>
            </button>
            <button type="button" class="mini-step-btn" aria-label="下一张差分" @click="stepVariant(1)">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" /></svg>
            </button>
          </div>
        </div>

        <div class="lightbox-foot">
          <div class="lightbox-meta">
            <span>{{ activeLightboxItem.entry.category }}</span>
            <span v-if="activeLightboxItem.unlockedDay">· 第 {{ activeLightboxItem.unlockedDay }} 天解锁</span>
            <span v-if="activeLightboxIndex >= 0 && unlockedFilteredItems.length > 1">
              · 第 {{ activeLightboxIndex + 1 }} / {{ unlockedFilteredItems.length }} 组
            </span>
          </div>
          <div class="lightbox-nav">
            <button
              type="button"
              class="nav-btn"
              :disabled="unlockedFilteredItems.length <= 1"
              @click="stepLightbox(-1)"
            >
              上一组
            </button>
            <button
              type="button"
              class="nav-btn"
              :disabled="unlockedFilteredItems.length <= 1"
              @click="stepLightbox(1)"
            >
              下一组
            </button>
          </div>
        </div>
      </div>

      <p v-if="filteredItems.length === 0" class="empty-tip">当前筛选条件下暂无已收录的 CG。</p>

      <div v-else class="cg-grid">
        <button
          v-for="item in filteredItems"
          :key="item.entry.id"
          type="button"
          class="cg-card"
          :class="{
            'is-unlocked': isItemUnlocked(item),
            'is-locked': !isItemUnlocked(item),
            'is-selected': activeLightboxItem?.entry.id === item.entry.id,
          }"
          :disabled="!isItemUnlocked(item)"
          @click="openLightbox(item)"
        >
          <template v-if="isItemUnlocked(item)">
            <div class="thumb-wrap">
              <img
                v-if="!failedThumbs[item.entry.id]"
                :src="item.entry.url"
                :alt="item.entry.title"
                loading="lazy"
                class="thumb-img"
                :class="{ 'is-blurred': item.entry.isNsfw && maskNsfw }"
                @error="onThumbError(item.entry.id)"
              />
              <div v-else class="thumb-fallback">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <path d="M3 16l5-5 4 4 3-3 6 6" />
                </svg>
                <span>预览加载失败</span>
              </div>
              <span v-if="item.entry.isNsfw && maskNsfw" class="nsfw-pill">轻触查看</span>
              <span class="heroine-badge card-badge" :class="heroineBadgeClass(item.entry.heroine)">
                {{ item.entry.heroine }}
              </span>
              <span v-if="variantCountOf(item) > 1" class="variant-count-pill">
                {{ variantCountOf(item) }}P
              </span>
            </div>
            <div class="card-caption">
              <span class="card-title">{{ item.entry.title }}</span>
            </div>
          </template>

          <template v-else>
            <div class="locked-box">
              <span class="heroine-badge card-badge" :class="heroineBadgeClass(item.entry.heroine)">
                {{ item.entry.heroine }}
              </span>
              <span v-if="variantCountOf(item) > 1" class="variant-count-pill is-locked-pill">
                {{ variantCountOf(item) }}P
              </span>
              <svg class="lock-icon" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="5" y="11" width="14" height="10" rx="2.5" />
                <path d="M8 11V7.8a4 4 0 1 1 8 0V11" />
              </svg>
              <strong class="locked-title">{{ item.entry.title }}</strong>
              <p class="locked-hint">{{ item.entry.condText }}</p>
            </div>
          </template>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cg-section {
  position: relative;
  z-index: 2;
  margin-top: 10px;
  border-radius: 14px;
  border: 1px solid rgba(244, 168, 204, 0.24);
  background: linear-gradient(155deg, rgba(20, 22, 54, 0.84), rgba(24, 15, 42, 0.88));
  overflow: hidden;
}

.cg-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: none;
  background: transparent;
  color: #eef2ff;
  cursor: pointer;
  text-align: left;
  transition: background 0.2s ease;
}

.cg-toggle:hover {
  background: rgba(244, 114, 182, 0.08);
}

.toggle-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1 1 auto;
}

.cg-icon {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: #f9a8d4;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

.toggle-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: #f8f5ff;
  white-space: nowrap;
}

.count-chip {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(244, 114, 182, 0.18);
  border: 1px solid rgba(249, 168, 212, 0.42);
  color: #fbcfe8;
  white-space: nowrap;
}

.toggle-right {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: rgba(226, 232, 255, 0.72);
  font-size: 11.5px;
  white-space: nowrap;
  flex-shrink: 0;
}

.chevron-icon {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.22s ease;
}

.chevron-icon.is-open {
  transform: rotate(90deg);
}

.cg-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 2px 12px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.cg-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  flex-wrap: wrap;
}

.scope-switch {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: rgba(10, 13, 34, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.12);
  gap: 3px;
}

.scope-btn {
  border: none;
  border-radius: 7px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 600;
  background: transparent;
  color: rgba(226, 232, 255, 0.68);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s ease, color 0.18s ease;
}

.scope-btn.is-active {
  background: linear-gradient(135deg, rgba(129, 140, 248, 0.4), rgba(244, 114, 182, 0.34));
  color: #ffffff;
}

.mask-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(230, 236, 255, 0.76);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.mask-btn.is-on {
  border-color: rgba(249, 168, 212, 0.45);
  background: rgba(244, 114, 182, 0.16);
  color: #fbcfe8;
}

.mask-btn svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-pill {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(226, 232, 255, 0.74);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
}

.filter-pill.is-sub {
  font-size: 11px;
  padding: 3px 9px;
}

.filter-pill.is-active {
  border-color: rgba(249, 168, 212, 0.6);
  background: rgba(244, 114, 182, 0.22);
  color: #fff1f7;
}

.lightbox-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: 13px;
  border: 1px solid rgba(249, 168, 212, 0.36);
  background: linear-gradient(160deg, rgba(16, 18, 46, 0.94), rgba(30, 14, 42, 0.94));
  box-shadow: 0 12px 28px rgba(4, 6, 20, 0.54);
}

.lightbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lightbox-title-wrap {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.lightbox-title {
  font-size: 13px;
  color: #ffffff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lightbox-close {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #eef2ff;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
}

.lightbox-close svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.lightbox-stage {
  position: relative;
  min-height: 180px;
  border-radius: 10px;
  background: rgba(7, 9, 22, 0.74);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.lightbox-img {
  display: block;
  width: 100%;
  max-height: 520px;
  object-fit: contain;
  border-radius: 10px;
}

.lightbox-img.is-clickable {
  cursor: pointer;
}

.variant-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  padding: 5px 8px;
  border-radius: 9px;
  background: rgba(11, 14, 34, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.variant-label {
  font-size: 11px;
  font-weight: 700;
  color: #fbcfe8;
  white-space: nowrap;
}

.variant-dots {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  flex: 1 1 auto;
  justify-content: center;
}

.variant-dot {
  min-width: 22px;
  height: 22px;
  padding: 0 5px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(226, 232, 255, 0.72);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.variant-dot.is-active {
  border-color: rgba(249, 168, 212, 0.75);
  background: rgba(244, 114, 182, 0.28);
  color: #ffffff;
}

.variant-arrows {
  display: inline-flex;
  gap: 4px;
  flex-shrink: 0;
}

.mini-step-btn {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  color: #eef2ff;
  display: grid;
  place-items: center;
  padding: 0;
  cursor: pointer;
}

.mini-step-btn svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.lightbox-loading,
.lightbox-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 14px;
  font-size: 12px;
  color: rgba(226, 232, 255, 0.72);
  text-align: center;
}

.retry-btn {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid rgba(249, 168, 212, 0.5);
  background: rgba(244, 114, 182, 0.2);
  color: #fff1f7;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.lightbox-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.lightbox-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(226, 232, 255, 0.68);
}

.lightbox-nav {
  display: inline-flex;
  gap: 6px;
}

.nav-btn {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  color: #eef2ff;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.nav-btn:disabled {
  opacity: 0.36;
  cursor: not-allowed;
}

.cg-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.cg-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 0;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(12, 16, 40, 0.78);
  color: #eef2ff;
  overflow: hidden;
  text-align: left;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}

.cg-card.is-unlocked {
  cursor: pointer;
}

.cg-card.is-unlocked:hover {
  transform: translateY(-1px);
  border-color: rgba(249, 168, 212, 0.56);
  box-shadow: 0 8px 18px rgba(10, 12, 34, 0.45);
}

.cg-card.is-selected {
  border-color: rgba(249, 168, 212, 0.84);
  box-shadow: 0 0 0 1px rgba(249, 168, 212, 0.42), 0 8px 18px rgba(244, 114, 182, 0.24);
}

.cg-card.is-locked {
  cursor: default;
  border-style: dashed;
  border-color: rgba(165, 180, 252, 0.22);
  background: rgba(10, 13, 34, 0.56);
}

.thumb-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  background: rgba(8, 10, 26, 0.9);
  overflow: hidden;
}

.thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 18%;
  display: block;
  transition: transform 0.24s ease, filter 0.24s ease;
}

.cg-card.is-unlocked:hover .thumb-img {
  transform: scale(1.03);
}

.thumb-img.is-blurred {
  filter: blur(14px) brightness(0.76);
  transform: scale(1.1);
}

.thumb-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-size: 11px;
  color: rgba(226, 232, 255, 0.6);
}

.thumb-fallback svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}

.nsfw-pill {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(15, 12, 30, 0.8);
  border: 1px solid rgba(249, 168, 212, 0.5);
  color: #fce7f3;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.heroine-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
}

.card-badge {
  position: absolute;
  top: 6px;
  left: 6px;
  backdrop-filter: blur(6px);
}

.badge-lqq {
  background: rgba(30, 44, 112, 0.84);
  border: 1px solid rgba(165, 180, 252, 0.5);
  color: #e0e7ff;
}

.badge-wtt {
  background: rgba(78, 24, 58, 0.84);
  border: 1px solid rgba(249, 168, 212, 0.52);
  color: #fce7f3;
}

.badge-dual {
  background: linear-gradient(135deg, rgba(49, 46, 129, 0.88), rgba(131, 24, 67, 0.86));
  border: 1px solid rgba(244, 168, 212, 0.56);
  color: #fff1f7;
}

.badge-common {
  background: rgba(68, 48, 20, 0.84);
  border: 1px solid rgba(251, 191, 36, 0.45);
  color: #fef3c7;
}

.variant-count-pill {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(11, 15, 38, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #f8fafc;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.25;
  backdrop-filter: blur(6px);
}

.variant-count-pill.is-locked-pill {
  background: rgba(16, 20, 48, 0.72);
  border-color: rgba(165, 180, 252, 0.28);
  color: rgba(203, 213, 245, 0.76);
}

.card-caption {
  padding: 7px 8px 8px;
}

.card-title {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: #f8fafc;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.locked-box {
  position: relative;
  min-height: 136px;
  padding: 28px 9px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  text-align: center;
}

.lock-icon {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: rgba(196, 181, 253, 0.66);
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.locked-title {
  font-size: 12px;
  color: rgba(238, 242, 255, 0.84);
  line-height: 1.3;
}

.locked-hint {
  margin: 0;
  font-size: 10.5px;
  line-height: 1.45;
  color: rgba(203, 213, 245, 0.62);
  overflow-wrap: anywhere;
}

.empty-tip {
  margin: 8px 0 4px;
  text-align: center;
  font-size: 12px;
  color: rgba(226, 232, 255, 0.64);
}
</style>
