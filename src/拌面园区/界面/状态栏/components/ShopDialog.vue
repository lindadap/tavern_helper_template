<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  SHOP_CATALOG,
  SHOP_CATEGORIES,
  SHOP_ITEM_BY_ID,
  type OutfitHeroineId,
  type ResolvedShopView,
  type ShopCategory,
  type ShopItemSpec,
} from '../../../shop-catalog';

const props = defineProps<{
  shopView: ResolvedShopView;
  wutiantianJoined: boolean;
  busy: boolean;
  canEdit: boolean;
}>();

const emit = defineEmits<{
  'place-order': [payload: { itemIds: string[]; reasonInput: string }];
  'equip-outfit': [payload: { heroine: OutfitHeroineId; outfitId: string | null }];
}>();

const dialogEl = ref<HTMLDialogElement>();
const tab = ref<'shop' | 'warehouse'>('shop');
const activeCategory = ref<'全部' | ShopCategory>('全部');
const selectedIds = ref<string[]>([]);
const reasonInput = ref('');
const previewItem = ref<ShopItemSpec | null>(null);
const failedImages = ref<Record<string, boolean>>({});
const tourInline = ref(false);

const filteredCatalog = computed(() =>
  activeCategory.value === '全部'
    ? SHOP_CATALOG
    : SHOP_CATALOG.filter(item => item.category === activeCategory.value),
);

const selectedSpecs = computed(() =>
  selectedIds.value
    .map(id => SHOP_ITEM_BY_ID[id])
    .filter((item): item is ShopItemSpec => Boolean(item)),
);

const totalSelectedCost = computed(() =>
  selectedSpecs.value.reduce((sum, item) => sum + item.price, 0),
);

const remainingAfterOrder = computed(() => props.shopView.credits - totalSelectedCost.value);
const hasEnoughCredits = computed(() => remainingAfterOrder.value >= 0);

function ownedCountOf(itemId: string): number {
  return props.shopView.inventoryCounts[itemId] ?? 0;
}

function isOwnedPermanent(item: ShopItemSpec): boolean {
  return !item.repeatable && ownedCountOf(item.id) > 0;
}

function cooldownDaysOf(item: ShopItemSpec): number {
  return item.weeklyLimit ? (props.shopView.weeklyCooldownByItem[item.id] ?? 0) : 0;
}

function isLockedForWtt(item: ShopItemSpec): boolean {
  return Boolean(item.requiresWttJoined && !props.wutiantianJoined);
}

function isItemDisabled(item: ShopItemSpec): boolean {
  return isOwnedPermanent(item) || cooldownDaysOf(item) > 0 || isLockedForWtt(item);
}

function isSelected(itemId: string): boolean {
  return selectedIds.value.includes(itemId);
}

function toggleSelect(item: ShopItemSpec) {
  if (!props.canEdit || props.busy || isItemDisabled(item)) return;
  const idx = selectedIds.value.indexOf(item.id);
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1);
  } else {
    selectedIds.value.push(item.id);
  }
}

function isOutfitEquipped(item: ShopItemSpec): boolean {
  if (!item.outfit) return false;
  return props.shopView.equippedOutfits[item.outfit.heroine] === item.id;
}

function toggleEquipFromWarehouse(item: ShopItemSpec, evt: MouseEvent) {
  evt.stopPropagation();
  if (!item.outfit) return;
  const currentlyOn = isOutfitEquipped(item);
  emit('equip-outfit', {
    heroine: item.outfit.heroine,
    outfitId: currentlyOn ? null : item.id,
  });
}

function open(initialTab: 'shop' | 'warehouse' = 'shop') {
  tourInline.value = false;
  tab.value = initialTab;
  activeCategory.value = '全部';
  selectedIds.value = [];
  reasonInput.value = '';
  previewItem.value = null;
  if (dialogEl.value?.open) dialogEl.value.close();
  dialogEl.value?.showModal();
}

function openTourPreview(initialCategory: '全部' | ShopCategory = '专属换装') {
  tourInline.value = true;
  tab.value = 'shop';
  activeCategory.value = initialCategory;
  selectedIds.value = [];
  reasonInput.value = '';
  previewItem.value = null;
  if (dialogEl.value?.open) dialogEl.value.close();
  dialogEl.value?.show();
}

function cycleTourCategory() {
  const idx = SHOP_CATEGORIES.indexOf(activeCategory.value as ShopCategory);
  activeCategory.value = SHOP_CATEGORIES[(idx + 1) % SHOP_CATEGORIES.length];
}

function close() {
  tourInline.value = false;
  previewItem.value = null;
  if (dialogEl.value?.open) dialogEl.value.close();
}

function submitOrder() {
  if (tourInline.value || !props.canEdit || props.busy) return;
  if (selectedIds.value.length === 0 || !hasEnoughCredits.value) return;
  const payload = {
    itemIds: [...selectedIds.value],
    reasonInput: reasonInput.value.trim(),
  };
  close();
  emit('place-order', payload);
}

function openImagePreview(item: ShopItemSpec, evt: MouseEvent) {
  if (!item.imageUrl || failedImages.value[item.id]) return;
  evt.stopPropagation();
  previewItem.value = item;
}

function onImageError(id: string) {
  failedImages.value = { ...failedImages.value, [id]: true };
}

function categoryBadgeClass(cat: ShopCategory): string {
  switch (cat) {
    case '专属换装':
      return 'cat-outfit';
    case '个人装备':
      return 'cat-personal';
    case '斗兽场机关':
      return 'cat-arena';
    case '专属防护':
      return 'cat-gear';
    case '调教互动':
      return 'cat-toy';
    case '美食照护':
      return 'cat-food';
  }
}

function formatNum(n: number): string {
  return Math.max(0, Math.round(n)).toLocaleString('en-US');
}

defineExpose({ open, openTourPreview, cycleTourCategory, close });
</script>

<template>
  <dialog
    ref="dialogEl"
    class="shop-dialog"
    :class="{ 'is-tour-inline': tourInline }"
    data-tour="shop-modal"
    @cancel.prevent="close"
  >
    <div class="dialog-shell">
      <div class="dialog-top">
        <div class="top-title-wrap">
          <svg class="top-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 7h12l-1 13H7L6 7Z" />
            <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
          </svg>
          <strong>乌托邦极速网购</strong>
        </div>
        <button type="button" class="close-btn" aria-label="关闭网购终端" @click="close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="wallet-strip">
        <div class="wallet-balance">
          <span class="wallet-label">当前信用点</span>
          <strong class="wallet-value">{{ formatNum(shopView.credits) }}</strong>
        </div>
        <div class="wallet-income">
          <span v-if="shopView.dailyProjectedIncome > 0" class="income-pill">
            外派日入 +{{ formatNum(shopView.dailyProjectedIncome) }} 点（{{ shopView.workingStaffCount }} 人在岗）
          </span>
          <span v-else class="income-muted">
            外派异种娘即可每日赚取信用点（如鱼得水 100/天）
          </span>
        </div>
      </div>

      <div class="mode-tabs" role="tablist" aria-label="网购与仓库切换">
        <button
          type="button"
          class="mode-tab"
          :class="{ 'is-active': tab === 'shop' }"
          role="tab"
          :aria-selected="tab === 'shop'"
          @click="tab = 'shop'"
        >
          极速商城（{{ SHOP_CATALOG.length }}）
        </button>
        <button
          type="button"
          class="mode-tab"
          :class="{ 'is-active': tab === 'warehouse' }"
          role="tab"
          :aria-selected="tab === 'warehouse'"
          @click="tab = 'warehouse'"
        >
          园区仓库（{{ shopView.ownedUniqueCount }}）
        </button>
      </div>

      <!-- Optional full image preview when a product has a real imageUrl -->
      <div v-if="previewItem && previewItem.imageUrl" class="item-lightbox">
        <div class="item-lightbox-head">
          <strong>{{ previewItem.name }}</strong>
          <button type="button" class="close-btn is-sm" aria-label="关闭预览" @click="previewItem = null">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <img :src="previewItem.imageUrl" :alt="previewItem.name" class="item-lightbox-img" />
        <p class="item-lightbox-desc">{{ previewItem.summary }}</p>
      </div>

      <!-- TAB 1: Instant Shopping -->
      <div v-if="tab === 'shop'" class="mode-body">
        <div class="cat-row" role="tablist" aria-label="商品分类">
          <button
            type="button"
            class="cat-pill"
            :class="{ 'is-active': activeCategory === '全部' }"
            role="tab"
            :aria-selected="activeCategory === '全部'"
            @click="activeCategory = '全部'"
          >
            全部
          </button>
          <button
            v-for="cat in SHOP_CATEGORIES"
            :key="cat"
            type="button"
            class="cat-pill"
            :class="{ 'is-active': activeCategory === cat }"
            role="tab"
            :aria-selected="activeCategory === cat"
            @click="activeCategory = cat"
          >
            {{ cat }}
          </button>
        </div>

        <div class="item-list">
          <div
            v-for="item in filteredCatalog"
            :key="item.id"
            class="item-card"
            :class="{
              'is-selected': isSelected(item.id),
              'is-owned': isOwnedPermanent(item),
              'is-locked-item': isLockedForWtt(item) || cooldownDaysOf(item) > 0,
              'is-readonly': !canEdit,
            }"
            role="button"
            :tabindex="isItemDisabled(item) || !canEdit ? -1 : 0"
            @click="toggleSelect(item)"
            @keydown.enter.prevent="toggleSelect(item)"
            @keydown.space.prevent="toggleSelect(item)"
          >
            <div
              class="item-thumb"
              :class="[categoryBadgeClass(item.category), { 'has-img': Boolean(item.imageUrl && !failedImages[item.id]) }]"
              @click="openImagePreview(item, $event)"
            >
              <img
                v-if="item.imageUrl && !failedImages[item.id]"
                :src="item.imageUrl"
                :alt="item.name"
                loading="lazy"
                class="item-thumb-img"
                @error="onImageError(item.id)"
              />
              <svg v-else-if="item.category === '专属换装'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4a2 2 0 1 1 2 2l5.5 3.6a1.4 1.4 0 0 1-.8 2.6H5.3a1.4 1.4 0 0 1-.8-2.6L10 6" />
                <path d="M5 17h14" />
              </svg>
              <svg v-else-if="item.category === '个人装备'" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="7" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              </svg>
              <svg v-else-if="item.category === '斗兽场机关'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8Z" />
              </svg>
              <svg v-else-if="item.category === '专属防护'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l7 3.5v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6.5L12 3Z" />
                <path d="M9.2 12.2l2 2 3.8-4" />
              </svg>
              <svg v-else-if="item.category === '调教互动'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20s-7-4.4-7-9.6A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7 3.2C19 15.6 12 20 12 20Z" />
              </svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-3Z" />
                <path d="M8 7c0-1.5 1-2.5 1-3.5M12 7c0-1.5 1-2.5 1-3.5M16 7c0-1.5 1-2.5 1-3.5" />
              </svg>
            </div>

            <div class="item-info">
              <div class="item-head">
                <strong class="item-name">{{ item.name }}</strong>
                <span v-if="isOwnedPermanent(item)" class="owned-badge">已拥有</span>
                <span v-else-if="isLockedForWtt(item)" class="lock-badge">吴恬恬入园后开放</span>
                <span v-else-if="cooldownDaysOf(item) > 0" class="cooldown-badge">还剩 {{ cooldownDaysOf(item) }} 天</span>
                <span v-else-if="ownedCountOf(item.id) > 0" class="repeat-badge">{{ item.price }} 点 · 已购 ×{{ ownedCountOf(item.id) }}</span>
                <span v-else class="price-pill">{{ item.price }} 点</span>
              </div>

              <div class="item-sub-row">
                <span class="cat-tag" :class="categoryBadgeClass(item.category)">{{ item.category }}</span>
                <span v-if="item.pairHint" class="pair-tag">{{ item.pairHint }}</span>
                <span v-if="item.repeatable && !item.weeklyLimit" class="repeat-tag">可再购</span>
              </div>

              <p class="item-summary">{{ item.summary }}</p>
            </div>

            <div class="item-pick" aria-hidden="true">
              <span v-if="isOwnedPermanent(item)" class="pick-done">
                <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
              </span>
              <span v-else-if="isLockedForWtt(item) || cooldownDaysOf(item) > 0" class="pick-locked">
                <svg viewBox="0 0 16 16"><rect x="4" y="7.5" width="8" height="6" rx="1.4" /><path d="M6 7.5V5.6a2 2 0 1 1 4 0v1.9" /></svg>
              </span>
              <span v-else class="pick-box" :class="{ 'is-checked': isSelected(item.id) }">
                <svg v-if="isSelected(item.id)" viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
              </span>
            </div>
          </div>
        </div>

        <div class="checkout-box">
          <div class="checkout-summary">
            <span>已选 <strong>{{ selectedSpecs.length }}</strong> 件 · 合计 <strong>{{ formatNum(totalSelectedCost) }}</strong> 点</span>
            <span v-if="selectedSpecs.length > 0" :class="hasEnoughCredits ? 'rem-ok' : 'rem-short'">
              {{ hasEnoughCredits ? `购后余 ${formatNum(remainingAfterOrder)} 点` : '信用点不足' }}
            </span>
          </div>

          <label class="note-label" for="shop-order-note">下单前因与开箱安排（选填，确认后随物流卡发给 AI）</label>
          <textarea
            id="shop-order-note"
            v-model="reasonInput"
            rows="2"
            class="note-input"
            :disabled="!canEdit || busy"
            placeholder="例如：在办公区全息屏上挑了几件新装备，趁物流秒速送达，喊青青和恬恬一起过来开箱试试。"
          ></textarea>

          <div class="dialog-footer">
            <button type="button" class="foot-btn btn-cancel" @click="close">关闭</button>
            <button
              type="button"
              class="foot-btn btn-primary"
              :disabled="!canEdit || busy || selectedSpecs.length === 0 || !hasEnoughCredits"
              @click="submitOrder"
            >
              {{
                !canEdit
                  ? '历史楼层仅供查看'
                  : !hasEnoughCredits
                    ? '信用点不足'
                    : selectedSpecs.length > 0
                      ? `立即下单（-${formatNum(totalSelectedCost)} 点 · 秒达）`
                      : '请先勾选商品'
              }}
            </button>
          </div>
        </div>
      </div>

      <!-- TAB 2: Park Warehouse -->
      <div v-else class="mode-body">
        <p v-if="shopView.ownedItemSpecs.length === 0" class="empty-box">
          园区仓库里暂时还没有已购道具；去「极速商城」挑几件斗兽场机关、防护装备或互动道具，下单后将由乌托邦物流当场秒达。
        </p>

        <div v-else class="item-list">
          <div
            v-for="entry in shopView.ownedItemSpecs"
            :key="entry.spec.id"
            class="item-card is-warehouse-card"
          >
            <div
              class="item-thumb"
              :class="[categoryBadgeClass(entry.spec.category), { 'has-img': Boolean(entry.spec.imageUrl && !failedImages[entry.spec.id]) }]"
              @click="openImagePreview(entry.spec, $event)"
            >
              <img
                v-if="entry.spec.imageUrl && !failedImages[entry.spec.id]"
                :src="entry.spec.imageUrl"
                :alt="entry.spec.name"
                loading="lazy"
                class="item-thumb-img"
                @error="onImageError(entry.spec.id)"
              />
              <svg v-else-if="entry.spec.category === '专属换装'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4a2 2 0 1 1 2 2l5.5 3.6a1.4 1.4 0 0 1-.8 2.6H5.3a1.4 1.4 0 0 1-.8-2.6L10 6" />
                <path d="M5 17h14" />
              </svg>
              <svg v-else-if="entry.spec.category === '个人装备'" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="7" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              </svg>
              <svg v-else-if="entry.spec.category === '斗兽场机关'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8Z" />
              </svg>
              <svg v-else-if="entry.spec.category === '专属防护'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l7 3.5v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6.5L12 3Z" />
                <path d="M9.2 12.2l2 2 3.8-4" />
              </svg>
              <svg v-else-if="entry.spec.category === '调教互动'" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20s-7-4.4-7-9.6A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7 3.2C19 15.6 12 20 12 20Z" />
              </svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-3Z" />
                <path d="M8 7c0-1.5 1-2.5 1-3.5M12 7c0-1.5 1-2.5 1-3.5M16 7c0-1.5 1-2.5 1-3.5" />
              </svg>
            </div>

            <div class="item-info">
              <div class="item-head">
                <strong class="item-name">{{ entry.spec.name }}</strong>
                <span class="owned-badge">
                  {{ entry.spec.repeatable ? `已购 ×${entry.count}` : '已拥有' }}
                </span>
              </div>
              <div class="item-sub-row">
                <span class="cat-tag" :class="categoryBadgeClass(entry.spec.category)">{{ entry.spec.category }}</span>
                <span v-if="entry.spec.pairHint" class="pair-tag">{{ entry.spec.pairHint }}</span>
              </div>
              <p class="item-summary">{{ entry.spec.summary }}</p>
              <div v-if="entry.spec.outfit" class="warehouse-actions">
                <button
                  type="button"
                  class="equip-btn"
                  :class="{ 'is-on': isOutfitEquipped(entry.spec) }"
                  @click="toggleEquipFromWarehouse(entry.spec, $event)"
                >
                  {{ isOutfitEquipped(entry.spec) ? '当前穿着（切回日常）' : '在状态栏换上此装' }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="dialog-footer">
          <button type="button" class="foot-btn btn-cancel" @click="close">关闭</button>
          <button type="button" class="foot-btn btn-primary" @click="tab = 'shop'">继续逛商城</button>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.shop-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 1px solid rgba(125, 211, 252, 0.42);
  border-radius: 18px;
  padding: 0;
  width: min(430px, calc(100% - 18px));
  max-height: min(88vh, 690px);
  background: linear-gradient(160deg, #121c3e 0%, #0d132c 60%, #171232 100%);
  color: #eef2ff;
  box-shadow: 0 22px 54px rgba(4, 10, 28, 0.76);
  overflow: hidden;
}

.shop-dialog::backdrop {
  background: rgba(5, 10, 24, 0.7);
  backdrop-filter: blur(4px);
}

.shop-dialog.is-tour-inline {
  position: relative;
  inset: auto;
  display: block;
  width: 100%;
  margin: 12px 0 0;
  max-height: 360px;
  z-index: 2;
  box-shadow: 0 12px 30px rgba(4, 10, 28, 0.56);
}

.shop-dialog.is-tour-inline .dialog-shell {
  height: auto;
  max-height: 360px;
  overflow-y: auto;
}

.shop-dialog.is-tour-inline .mode-body {
  flex: 0 0 auto;
  overflow: visible;
}

.shop-dialog.is-tour-inline .item-list {
  flex: 0 0 auto;
  max-height: 210px;
}

.dialog-shell {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 14px 13px;
  height: min(88vh, 690px);
  max-height: min(88vh, 690px);
  overflow: hidden;
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.36) rgba(15, 23, 42, 0.38);
}

.dialog-shell::-webkit-scrollbar {
  width: 6px;
}

.dialog-shell::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.42);
  border-radius: 999px;
}

.dialog-shell::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.38);
  border-radius: 999px;
}

.dialog-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.top-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 14.5px;
  color: #f8fafc;
}

.top-icon {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: #7dd3fc;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.close-btn {
  width: 27px;
  height: 27px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  display: grid;
  place-items: center;
  padding: 0;
  cursor: pointer;
}

.close-btn.is-sm {
  width: 24px;
  height: 24px;
}

.close-btn svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.wallet-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  padding: 9px 11px;
  border-radius: 12px;
  border: 1px solid rgba(125, 211, 252, 0.28);
  background: linear-gradient(135deg, rgba(14, 116, 144, 0.24), rgba(49, 46, 129, 0.26));
}

.wallet-balance {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
}

.wallet-label {
  font-size: 11px;
  color: rgba(224, 242, 254, 0.78);
}

.wallet-value {
  font-size: 18px;
  font-weight: 800;
  color: #bae6fd;
  letter-spacing: 0.4px;
}

.income-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.18);
  border: 1px solid rgba(52, 211, 153, 0.36);
  color: #a7f3d0;
}

.income-muted {
  font-size: 11px;
  color: rgba(203, 213, 245, 0.72);
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 4px;
  border-radius: 11px;
  background: rgba(8, 12, 30, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.mode-tab {
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 6px 8px;
  background: transparent;
  color: rgba(226, 232, 255, 0.7);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.mode-tab.is-active {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.28), rgba(129, 140, 248, 0.32));
  border-color: rgba(125, 211, 252, 0.48);
  color: #ffffff;
}

.mode-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cat-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cat-pill {
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(226, 232, 255, 0.74);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.cat-pill.is-active {
  border-color: rgba(125, 211, 252, 0.56);
  background: rgba(56, 189, 248, 0.2);
  color: #f0f9ff;
}

.item-lightbox {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px;
  border-radius: 12px;
  border: 1px solid rgba(125, 211, 252, 0.36);
  background: rgba(9, 13, 32, 0.92);
}

.item-lightbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
}

.item-lightbox-img {
  width: 100%;
  max-height: 280px;
  object-fit: contain;
  border-radius: 9px;
  background: rgba(5, 8, 20, 0.8);
}

.item-lightbox-desc {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: rgba(226, 232, 255, 0.78);
}

.item-list {
  flex: 1 1 auto;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-width: thin;
  scrollbar-color: rgba(125, 211, 252, 0.34) rgba(8, 12, 30, 0.35);
}

.item-list::-webkit-scrollbar {
  width: 6px;
}
.item-list::-webkit-scrollbar-track {
  background: rgba(8, 12, 30, 0.35);
  border-radius: 999px;
}
.item-list::-webkit-scrollbar-thumb {
  background: rgba(125, 211, 252, 0.34);
  border-radius: 999px;
}

.item-card {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 9px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(15, 22, 50, 0.72);
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;
}

.item-card:hover:not(.is-owned):not(.is-readonly):not(.is-warehouse-card) {
  border-color: rgba(125, 211, 252, 0.44);
  background: rgba(22, 32, 68, 0.82);
}

.item-card.is-selected {
  border-color: rgba(56, 189, 248, 0.76);
  background: linear-gradient(145deg, rgba(14, 116, 144, 0.22), rgba(30, 41, 92, 0.84));
}

.item-card.is-owned,
.item-card.is-warehouse-card {
  cursor: default;
  border-color: rgba(52, 211, 153, 0.26);
  background: rgba(12, 26, 44, 0.64);
}

.item-card.is-locked-item {
  cursor: not-allowed;
  opacity: 0.62;
  border-style: dashed;
}

.item-thumb {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.item-thumb.has-img {
  cursor: zoom-in;
}

.item-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 15%;
  display: block;
}

.item-thumb svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.item-info {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.item-name {
  font-size: 12.5px;
  color: #f8fafc;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.price-pill {
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.18);
  border: 1px solid rgba(125, 211, 252, 0.42);
  color: #bae6fd;
  white-space: nowrap;
  flex-shrink: 0;
}

.owned-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.2);
  border: 1px solid rgba(52, 211, 153, 0.45);
  color: #a7f3d0;
  white-space: nowrap;
  flex-shrink: 0;
}

.repeat-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.18);
  border: 1px solid rgba(251, 191, 36, 0.42);
  color: #fde68a;
  white-space: nowrap;
  flex-shrink: 0;
}

.lock-badge,
.cooldown-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}

.lock-badge {
  background: rgba(148, 163, 184, 0.16);
  border: 1px solid rgba(148, 163, 184, 0.34);
  color: #cbd5e1;
}

.cooldown-badge {
  background: rgba(244, 114, 182, 0.18);
  border: 1px solid rgba(249, 168, 212, 0.42);
  color: #fbcfe8;
}

.item-sub-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.cat-tag,
.pair-tag,
.repeat-tag {
  font-size: 10px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.cat-outfit { background: rgba(190, 24, 93, 0.28); color: #fce7f3; border-color: rgba(244, 114, 182, 0.46); }
.cat-personal { background: rgba(79, 70, 229, 0.3); color: #e0e7ff; border-color: rgba(165, 180, 252, 0.48); }
.cat-arena { background: rgba(185, 28, 28, 0.26); color: #fecaca; border-color: rgba(248, 113, 113, 0.4); }
.cat-gear { background: rgba(14, 116, 144, 0.28); color: #bae6fd; border-color: rgba(56, 189, 248, 0.4); }
.cat-toy { background: rgba(157, 23, 77, 0.28); color: #fbcfe8; border-color: rgba(244, 114, 182, 0.4); }
.cat-food { background: rgba(161, 98, 7, 0.28); color: #fde68a; border-color: rgba(251, 191, 36, 0.4); }

.pair-tag {
  background: rgba(99, 102, 241, 0.22);
  color: #c7d2fe;
}

.repeat-tag {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(226, 232, 255, 0.74);
}

.item-summary {
  margin: 0;
  font-size: 11px;
  line-height: 1.48;
  color: rgba(218, 226, 250, 0.78);
  overflow-wrap: anywhere;
}

.item-pick {
  padding-top: 2px;
  flex-shrink: 0;
}

.pick-box,
.pick-done {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  display: grid;
  place-items: center;
}

.pick-box {
  border: 1.5px solid rgba(148, 163, 184, 0.52);
  background: rgba(9, 13, 30, 0.65);
}

.pick-box.is-checked {
  border-color: #38bdf8;
  background: #0284c7;
  color: #ffffff;
}

.pick-done {
  border: 1px solid rgba(52, 211, 153, 0.48);
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.pick-locked {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(148, 163, 184, 0.32);
  background: rgba(15, 23, 42, 0.62);
  color: #94a3b8;
}

.pick-box svg,
.pick-done svg,
.pick-locked svg {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.warehouse-actions {
  margin-top: 4px;
}

.equip-btn {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(249, 168, 212, 0.45);
  background: rgba(244, 114, 182, 0.16);
  color: #fce7f3;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.equip-btn.is-on {
  border-color: rgba(125, 211, 252, 0.55);
  background: rgba(56, 189, 248, 0.22);
  color: #e0f2fe;
}

.checkout-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px dashed rgba(255, 255, 255, 0.14);
}

.checkout-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: rgba(226, 232, 255, 0.86);
}

.rem-ok { color: #a7f3d0; font-weight: 600; }
.rem-short { color: #fda4af; font-weight: 700; }

.note-label {
  font-size: 11px;
  color: rgba(203, 213, 245, 0.78);
}

.note-input {
  width: 100%;
  resize: vertical;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(8, 12, 30, 0.78);
  color: #f8fafc;
  padding: 7px 9px;
  font-size: 12px;
  line-height: 1.45;
  font-family: inherit;
}

.note-input:focus {
  outline: none;
  border-color: rgba(125, 211, 252, 0.68);
}

.empty-box {
  margin: 10px 0;
  padding: 16px 12px;
  border-radius: 12px;
  border: 1px dashed rgba(148, 163, 184, 0.28);
  background: rgba(10, 14, 34, 0.56);
  font-size: 12px;
  line-height: 1.6;
  color: rgba(203, 213, 245, 0.76);
  text-align: center;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 2px;
}

.foot-btn {
  padding: 7px 13px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.btn-cancel {
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
}

.btn-primary {
  border: 1px solid rgba(125, 211, 252, 0.55);
  background: linear-gradient(135deg, #0284c7, #4f46e5);
  color: #ffffff;
}

.btn-primary:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
</style>
