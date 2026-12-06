<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  buildLeaderboardView,
  fameTierOf,
  FIT_TIER_RANK_GAIN,
  getNextSettlementInfo,
  TOTAL_PARKS,
  type ParkFameState,
} from '../../../park-fame';
import type { RosterArchiveMap } from '../roster-archive';

const props = defineProps<{
  day: number;
  fame: ParkFameState;
  archive: RosterArchiveMap;
}>();

const expanded = ref(false);

function toggleExpand() {
  expanded.value = !expanded.value;
}

function formatNumber(n: number): string {
  return Math.max(0, Math.round(n)).toLocaleString('en-US');
}

const tierSpec = computed(() => fameTierOf(props.fame.fame));
const nextInfo = computed(() => getNextSettlementInfo(props.day, props.archive));
const leaderboard = computed(() => buildLeaderboardView(props.fame));

const tierProgressPercent = computed(() => {
  const spec = tierSpec.value;
  if (spec.nextThreshold === null) return 100;
  const span = Math.max(1, spec.nextThreshold - spec.minFame);
  const offset = Math.max(0, props.fame.fame - spec.minFame);
  return Math.max(0, Math.min(100, Math.round((offset / span) * 100)));
});

const remainingToNextTier = computed(() => {
  const spec = tierSpec.value;
  if (spec.nextThreshold === null) return 0;
  return Math.max(0, spec.nextThreshold - props.fame.fame);
});

const recentBonuses = computed(() => [...(props.fame.bonuses ?? [])].slice(-5).reverse());
</script>

<template>
  <section class="fame-section" aria-label="园区名气榜">
    <button
      type="button"
      class="fame-toggle"
      data-tour="fame-panel"
      :aria-expanded="expanded"
      @click="toggleExpand"
    >
      <span class="toggle-left">
        <svg class="fame-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
        <span class="toggle-title">园区名气榜</span>
        <span class="rank-chip">第 {{ formatNumber(fame.rank) }} 名</span>
        <span class="tier-chip">{{ fame.tier }}</span>
      </span>

      <span class="toggle-right">
        <span class="toggle-hint">{{ expanded ? '收起' : '展开' }}</span>
        <svg class="chevron-icon" :class="{ 'is-open': expanded }" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </span>
    </button>

    <div v-if="expanded" class="fame-body">
      <div class="fame-card summary-card">
        <div class="summary-top">
          <div class="rank-headline">
            <span class="rank-label">全城排名</span>
            <div class="rank-value-row">
              <strong class="rank-number">第 {{ formatNumber(fame.rank) }} 名</strong>
              <span class="rank-total">/ {{ formatNumber(TOTAL_PARKS) }}</span>
            </div>
          </div>

          <div class="tier-box">
            <span class="tier-badge">{{ fame.tier }}</span>
            <span v-if="fame.lastGain > 0" class="gain-badge">
              <svg class="up-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5" />
                <path d="M6 11l6-6 6 6" />
              </svg>
              <span>上次 +{{ fame.lastGain }} 名</span>
            </span>
            <span v-else-if="fame.bonusTotal > 0" class="gain-badge">
              <svg class="up-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5" />
                <path d="M6 11l6-6 6 6" />
              </svg>
              <span>事件加成 +{{ fame.bonusTotal }} 名</span>
            </span>
            <span v-else-if="fame.lastSettledDay > 0" class="gain-muted">上次无变动</span>
            <span v-else class="gain-muted">新园挂牌起步</span>
          </div>
        </div>

        <div class="tier-progress">
          <div class="progress-track" aria-hidden="true">
            <span class="progress-fill" :style="{ width: `${tierProgressPercent}%` }"></span>
          </div>
          <p class="progress-caption">
            <template v-if="tierSpec.nextName">
              累计提升 {{ formatNumber(fame.fame) }} 名 · 距「{{ tierSpec.nextName }}」还差 {{ formatNumber(remainingToNextTier) }} 名
            </template>
            <template v-else>
              累计提升 {{ formatNumber(fame.fame) }} 名 · 已达最高行业口碑
            </template>
          </p>
        </div>

        <div class="countdown-row">
          <span class="countdown-left">
            下次结算：第 {{ nextInfo.nextDay }} 天（还剩 {{ nextInfo.daysRemaining }} 天）
          </span>
          <span class="countdown-right" :class="{ 'has-gain': nextInfo.projected.gain > 0 }">
            预计 +{{ nextInfo.projected.gain }} 名
          </span>
        </div>
      </div>

      <div class="fame-card board-card">
        <div class="card-head">
          <span class="card-title">全城异种园区排行榜</span>
          <span class="card-sub">每 5 天自动更新</span>
        </div>

        <ol class="board-list">
          <li
            v-for="entry in leaderboard.topThree"
            :key="`top-${entry.rank}`"
            class="board-row"
            :class="[
              `is-top-${entry.rank}`,
              { 'is-player': entry.isPlayer },
            ]"
          >
            <span class="row-rank badge-top">{{ entry.rank }}</span>
            <span class="row-name">{{ entry.name }}</span>
            <span v-if="entry.isPlayer" class="self-tag">本园</span>
            <span v-else-if="entry.subtitle" class="row-sub">{{ entry.subtitle }}</span>
          </li>
        </ol>

        <div v-if="leaderboard.showGap" class="board-gap" aria-hidden="true">
          <span></span>
          <em>行业排行</em>
          <span></span>
        </div>

        <ol v-if="leaderboard.surrounding.length > 0" class="board-list">
          <li
            v-for="entry in leaderboard.surrounding"
            :key="`near-${entry.rank}`"
            class="board-row"
            :class="{ 'is-player': entry.isPlayer }"
          >
            <span class="row-rank">#{{ formatNumber(entry.rank) }}</span>
            <span class="row-name">{{ entry.name }}</span>
            <span v-if="entry.isPlayer" class="self-group">
              <span class="self-tag">本园</span>
              <span v-if="fame.lastGain > 0" class="self-delta">+{{ fame.lastGain }}</span>
            </span>
            <span v-else-if="entry.subtitle" class="row-sub">{{ entry.subtitle }}</span>
          </li>
        </ol>
      </div>

      <div class="fame-card contrib-card">
        <div class="card-head">
          <span class="card-title">外派在岗贡献</span>
          <span class="card-sub">在岗 {{ nextInfo.projected.totalStaff }} 人</span>
        </div>

        <div v-if="nextInfo.projected.totalStaff > 0" class="contrib-pills">
          <span class="contrib-pill pill-excellent">
            如鱼得水 {{ nextInfo.projected.excellent }} 人 · +{{ nextInfo.projected.excellent * FIT_TIER_RANK_GAIN.如鱼得水 }}
          </span>
          <span class="contrib-pill pill-solid">
            充实工作 {{ nextInfo.projected.solid }} 人 · +{{ nextInfo.projected.solid * FIT_TIER_RANK_GAIN.充实工作 }}
          </span>
          <span class="contrib-pill pill-slacking">
            摸鱼工作 {{ nextInfo.projected.slacking }} 人 · +{{ nextInfo.projected.slacking * FIT_TIER_RANK_GAIN.摸鱼工作 }}
          </span>
        </div>

        <p v-else class="empty-contrib">
          暂无外派在岗成员，可在 3F 老板办公室外派异种娘提升园区排名。
        </p>
      </div>

      <div v-if="recentBonuses.length > 0" class="fame-card bonus-card">
        <div class="card-head">
          <span class="card-title">事件与剧情口碑加成</span>
          <span class="card-sub bonus-total-chip">累计 +{{ formatNumber(fame.bonusTotal) }} 名</span>
        </div>

        <ul class="bonus-list">
          <li v-for="item in recentBonuses" :key="item.id" class="bonus-row">
            <div class="bonus-main">
              <div class="bonus-title-line">
                <span class="bonus-kind" :class="item.source === 'milestone' ? 'is-story' : 'is-event'">
                  {{ item.source === 'milestone' ? '专属剧情' : '园区事件' }}
                </span>
                <span class="bonus-title">{{ item.title }}</span>
              </div>
              <span v-if="item.reason" class="bonus-reason">{{ item.reason }}</span>
            </div>
            <span class="bonus-gain">+{{ item.gain }} 名</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fame-section {
  position: relative;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--c-border-glass);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fame-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 12px;
  border: 1px solid var(--c-border-glass);
  background: linear-gradient(150deg, var(--c-surface-strong), var(--c-surface));
  color: var(--c-text-primary);
  font: inherit;
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.16s ease;
}

.fame-toggle:hover {
  border-color: color-mix(in srgb, var(--c-stage) 58%, var(--c-border-glass));
  transform: translateY(-1px);
}

.toggle-left,
.toggle-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.toggle-left {
  flex-wrap: wrap;
}

.fame-icon,
.chevron-icon,
.up-icon {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}

.fame-icon {
  width: 15px;
  height: 15px;
  color: #f6c453;
}

.toggle-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.rank-chip,
.tier-chip {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.rank-chip {
  background: color-mix(in srgb, #f6c453 16%, transparent);
  border: 1px solid color-mix(in srgb, #f6c453 45%, transparent);
  color: var(--c-text-primary);
}

.tier-chip {
  background: color-mix(in srgb, var(--c-surface) 80%, transparent);
  border: 1px solid var(--c-border-glass);
  color: var(--c-text-muted);
}

.toggle-hint {
  font-size: 11.5px;
  color: var(--c-text-muted);
  white-space: nowrap;
}

.chevron-icon {
  width: 14px;
  height: 14px;
  color: var(--c-text-muted);
  transition: transform 0.2s ease;
}

.chevron-icon.is-open {
  transform: rotate(90deg);
}

.fame-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fame-card {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--c-border-glass);
  background: linear-gradient(155deg, var(--c-surface-strong), var(--c-surface));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.rank-headline {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rank-label {
  font-size: 10.5px;
  color: var(--c-text-muted);
}

.rank-value-row {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}

.rank-number {
  font-size: 18px;
  line-height: 1.2;
  color: #fde68a;
  letter-spacing: 0.3px;
}

.rank-total {
  font-size: 11px;
  color: var(--c-text-muted);
}

.tier-box {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.tier-badge {
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: var(--c-text-primary);
  background: color-mix(in srgb, var(--c-primary) 24%, var(--c-surface-strong));
  border: 1px solid color-mix(in srgb, var(--c-primary) 52%, transparent);
  white-space: nowrap;
}

.gain-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  font-weight: 600;
  color: #5eead4;
  font-variant-numeric: tabular-nums;
}

.up-icon {
  width: 12px;
  height: 12px;
}

.gain-muted {
  font-size: 10.5px;
  color: var(--c-text-muted);
}

.tier-progress {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.progress-track {
  height: 5px;
  border-radius: 999px;
  background: var(--c-bar-track);
  overflow: hidden;
}

.progress-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--c-primary), #f6c453);
  transition: width 0.3s ease;
}

.progress-caption {
  margin: 0;
  font-size: 11px;
  color: var(--c-text-muted);
  font-variant-numeric: tabular-nums;
}

.countdown-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 6px;
  border-top: 1px dashed var(--c-border-glass);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.countdown-left {
  color: var(--c-text-muted);
}

.countdown-right {
  font-weight: 600;
  color: var(--c-text-muted);
}

.countdown-right.has-gain {
  color: #5eead4;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.card-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--c-text-primary);
}

.card-sub {
  font-size: 10.5px;
  color: var(--c-text-muted);
}

.board-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.board-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(10, 14, 38, 0.45);
  font-size: 12px;
  color: var(--c-text-primary);
}

.board-row.is-player {
  border-color: color-mix(in srgb, #f6c453 68%, var(--c-primary));
  background: linear-gradient(
    105deg,
    rgba(139, 124, 246, 0.24),
    rgba(246, 196, 83, 0.14)
  );
  box-shadow: 0 0 14px rgba(139, 124, 246, 0.18);
}

.row-rank {
  min-width: 48px;
  font-size: 11px;
  font-weight: 700;
  color: var(--c-text-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.row-rank.badge-top {
  min-width: 22px;
  height: 22px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #101538;
}

.is-top-1 .badge-top {
  background: linear-gradient(135deg, #fde68a, #f59e0b);
}

.is-top-2 .badge-top {
  background: linear-gradient(135deg, #e2e8f0, #94a3b8);
}

.is-top-3 .badge-top {
  background: linear-gradient(135deg, #fdba74, #c27848);
}

.row-name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.row-sub {
  font-size: 10px;
  color: var(--c-text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.self-group {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.self-tag {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  background: linear-gradient(100deg, var(--c-primary), #f59e0b);
  color: #ffffff;
  white-space: nowrap;
}

.self-delta {
  font-size: 10.5px;
  font-weight: 700;
  color: #5eead4;
  font-variant-numeric: tabular-nums;
}

.board-gap {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 1px 4px;
  color: var(--c-text-muted);
  font-size: 10px;
}

.board-gap span {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--c-border-glass), transparent);
}

.board-gap em {
  font-style: normal;
  letter-spacing: 1px;
}

.contrib-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.contrib-pill {
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.pill-excellent {
  background: rgba(45, 212, 191, 0.14);
  border: 1px solid rgba(45, 212, 191, 0.42);
  color: #99f6e4;
}

.pill-solid {
  background: color-mix(in srgb, var(--c-primary) 18%, var(--c-surface-strong));
  border: 1px solid color-mix(in srgb, var(--c-primary) 46%, transparent);
  color: var(--c-text-primary);
}

.pill-slacking {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--c-border-glass);
  color: var(--c-text-muted);
}

.empty-contrib {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--c-text-muted);
}

.bonus-total-chip {
  color: #fde68a;
  font-weight: 700;
}

.bonus-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bonus-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.bonus-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bonus-title-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.bonus-kind {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  white-space: nowrap;
}

.bonus-kind.is-story {
  background: rgba(251, 191, 36, 0.18);
  border: 1px solid rgba(251, 191, 36, 0.45);
  color: #fde68a;
}

.bonus-kind.is-event {
  background: rgba(56, 189, 248, 0.16);
  border: 1px solid rgba(56, 189, 248, 0.4);
  color: #bae6fd;
}

.bonus-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--c-text-primary);
}

.bonus-reason {
  font-size: 11px;
  line-height: 1.45;
  color: var(--c-text-muted);
}

.bonus-gain {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #5eead4;
  white-space: nowrap;
}

@media (max-width: 390px) {
  .fame-card {
    padding: 9px 10px;
  }

  .rank-number {
    font-size: 16px;
  }

  .row-rank {
    min-width: 42px;
  }
}
</style>
