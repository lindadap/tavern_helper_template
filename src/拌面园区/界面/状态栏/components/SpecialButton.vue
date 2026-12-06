<script setup lang="ts">
import { computed, ref } from 'vue';
import type { StoryMilestoneMeta } from '../../../story-milestones';

const props = defineProps<{
  pendingMilestones?: StoryMilestoneMeta[];
  busy?: boolean;
}>();

const emit = defineEmits<{
  trigger: [];
  'trigger-milestone': [milestoneId: string];
}>();

const opened = ref(false);
const dialog = ref<HTMLDialogElement>();

const milestones = computed(() => props.pendingMilestones ?? []);
const hasPendingMilestone = computed(() => milestones.value.length > 0);
const buttonLabel = computed(() => {
  if (!hasPendingMilestone.value) return '时间推进';
  if (milestones.value.length > 1) return `${milestones.value.length} 个专属剧情待开启`;
  return milestones.value[0]?.triggerKind === 'day_join' ? '新成员剧情待开启' : '专属剧情待开启';
});

function open() {
  if (props.busy) return;
  opened.value = true;
  dialog.value?.showModal();
}
function close() {
  dialog.value?.close();
  opened.value = false;
}
function confirmAdvance() {
  close();
  emit('trigger');
}
function confirmMilestone(milestoneId: string) {
  close();
  emit('trigger-milestone', milestoneId);
}
</script>

<template>
  <footer class="action-bar">
    <button
      class="special-button"
      :class="{ 'is-milestone': hasPendingMilestone }"
      data-tour="time-advance"
      type="button"
      :disabled="busy"
      @click="open"
    >
      <span v-if="hasPendingMilestone" class="btn-sheen" aria-hidden="true"></span>
      <svg
        v-if="hasPendingMilestone"
        class="btn-star"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M10 1.8l2.15 5.45 5.65 2.15-5.65 2.15L10 17l-2.15-5.45L2.2 9.4l5.65-2.15L10 1.8z" />
      </svg>
      <span class="btn-text">{{ buttonLabel }}</span>
      <span v-if="hasPendingMilestone" class="pulse-dot" aria-hidden="true"></span>
    </button>
  </footer>

  <dialog ref="dialog" aria-labelledby="advance-title" @close="opened = false" @cancel="opened = false">
    <div v-if="hasPendingMilestone" class="milestone-dialog">
      <div class="dialog-head">
        <svg class="head-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 1.8l2.15 5.45 5.65 2.15-5.65 2.15L10 17l-2.15-5.45L2.2 9.4l5.65-2.15L10 1.8z" />
        </svg>
        <h3 id="advance-title">专属剧情</h3>
      </div>

      <div class="milestone-list">
        <article
          v-for="(item, idx) in milestones"
          :key="item.id"
          class="milestone-card"
          :class="{ 'is-wtt-card': item.heroineId === '吴恬恬' }"
        >
          <div class="milestone-meta">
            <span class="heroine-tag" :class="{ 'is-wtt': item.heroineId === '吴恬恬' }">{{ item.heroineName }}</span>
            <span class="stage-tag">{{ item.stageBadgeLabel ?? `${item.fromStage} → ${item.toStage}` }}</span>
            <span v-if="milestones.length > 1 && idx === 0" class="order-tag">建议优先</span>
          </div>
          <h4 class="milestone-title">{{ item.title }}</h4>
          <p class="milestone-teaser">{{ item.teaser }}</p>
          <button
            type="button"
            class="btn-milestone-go"
            :class="{ 'is-wtt-go': item.heroineId === '吴恬恬' }"
            :disabled="busy"
            @click="confirmMilestone(item.id)"
          >
            {{ item.triggerKind === 'day_join' ? '开启入园剧情' : '开启专属剧情' }}
          </button>
        </article>
      </div>

      <div class="milestone-footer">
        <button type="button" class="btn-cancel" @click="close">取消</button>
        <button type="button" class="btn-subtle-advance" :disabled="busy" @click="confirmAdvance">
          先推进 5 天
        </button>
      </div>
    </div>

    <form v-else method="dialog" @submit.prevent="confirmAdvance">
      <h3 id="advance-title">时间推进</h3>
      <p>确认后时间将推进 5 天，并随机触发一件园区事件。</p>
      <div class="choices">
        <button type="button" class="btn-cancel" @click="close">取消</button>
        <button type="submit" class="btn-confirm" :disabled="busy">确认推进</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.action-bar { display:flex; justify-content:flex-end; position:relative; margin-top:12px; }
button { cursor:pointer; border:1px solid var(--c-border-glass); border-radius:20px; padding:9px 20px; background:var(--c-surface-strong); color:var(--c-text-primary); font:inherit; transition:transform 0.16s ease, opacity 0.2s ease, box-shadow 0.25s ease; }
button:hover:not(:disabled) { transform:translateY(-1px); }
button:disabled { opacity: 0.6; cursor: not-allowed; }

.special-button, .btn-confirm {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  overflow: hidden;
  background: linear-gradient(100deg, var(--c-primary), var(--c-stage));
  color: #ffffff;
  border-color: transparent;
  font-weight: 600;
}

.special-button.is-milestone {
  background: linear-gradient(105deg, #d97706 0%, #f59e0b 48%, #a855f7 100%);
  border: 1px solid rgba(254, 240, 138, 0.72);
  color: #fffdf5;
  box-shadow:
    0 0 18px rgba(245, 158, 11, 0.5),
    0 0 32px rgba(168, 85, 247, 0.34);
  animation: milestone-btn-pulse 2.2s ease-in-out infinite;
}

.btn-sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 22%, rgba(255, 255, 255, 0.42) 50%, transparent 78%);
  background-size: 230% 100%;
  animation: milestone-sheen 2.6s linear infinite;
  pointer-events: none;
}

.btn-star {
  position: relative;
  z-index: 1;
  width: 14px;
  height: 14px;
  color: #fef9c3;
  flex-shrink: 0;
}

.btn-text {
  position: relative;
  z-index: 1;
}

.pulse-dot {
  position: relative;
  z-index: 1;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #fef9c3;
  box-shadow: 0 0 8px #fef08a;
  animation: dot-blink 1.4s ease-in-out infinite;
}

dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 1px solid color-mix(in srgb, var(--c-stage) 45%, #7b8fb8);
  border-radius: 18px;
  padding: 22px 20px 18px;
  width: min(370px, calc(100% - 28px));
  background: linear-gradient(160deg, #161d3f, #111633);
  color: #eef2ff;
  box-shadow: 0 18px 46px rgba(5, 10, 28, 0.62);
  text-align: center;
}
dialog::backdrop { background: rgba(6, 10, 24, 0.65); backdrop-filter: blur(3px); }
h3 { margin: 0 0 8px; font-size: 17px; letter-spacing: 1px; color: #f4f7ff; }
p { margin: 0 0 18px; line-height: 1.75; font-size: 13.5px; color: rgba(230, 236, 255, 0.82); }

.choices { display: flex; justify-content: center; align-items: center; gap: 12px; }
.choices button { min-width: 102px; padding: 8px 18px; font-size: 13.5px; }
.btn-cancel { background: rgba(255, 255, 255, 0.1); border-color: rgba(255, 255, 255, 0.22); color: #dce4ff; }

.milestone-dialog {
  text-align: left;
}
.dialog-head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-bottom: 14px;
}
.dialog-head h3 {
  margin: 0;
  color: #fef3c7;
}
.head-icon {
  width: 16px;
  height: 16px;
  color: #fbbf24;
  flex-shrink: 0;
}

.milestone-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.milestone-card {
  padding: 13px 14px;
  border-radius: 14px;
  border: 1px solid rgba(251, 191, 36, 0.34);
  background: linear-gradient(155deg, rgba(251, 191, 36, 0.1), rgba(124, 108, 246, 0.12));
}
.milestone-card.is-wtt-card {
  border-color: rgba(249, 168, 212, 0.44);
  background: linear-gradient(155deg, rgba(236, 72, 153, 0.14), rgba(43, 20, 48, 0.56));
}
.milestone-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.heroine-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(139, 124, 246, 0.28);
  border: 1px solid rgba(167, 139, 250, 0.45);
  color: #ede9fe;
  font-size: 11px;
  font-weight: 600;
}
.heroine-tag.is-wtt {
  background: rgba(236, 72, 153, 0.24);
  border-color: rgba(249, 168, 212, 0.52);
  color: #fce7f3;
}
.stage-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.16);
  border: 1px solid rgba(251, 191, 36, 0.42);
  color: #fde68a;
  font-size: 11px;
  font-weight: 600;
}
.order-tag {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.16);
  border: 1px solid rgba(125, 211, 252, 0.4);
  color: #bae6fd;
  font-size: 10.5px;
  font-weight: 600;
}
.milestone-title {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 700;
  color: #fffbeb;
  letter-spacing: 0.4px;
}
.milestone-teaser {
  margin: 0 0 12px;
  font-size: 12.5px;
  line-height: 1.65;
  color: rgba(238, 242, 255, 0.8);
}
.btn-milestone-go {
  width: 100%;
  padding: 9px 16px;
  border-radius: 12px;
  border: 1px solid rgba(254, 240, 138, 0.55);
  background: linear-gradient(100deg, #d97706, #f59e0b 55%, #a855f7);
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.6px;
  box-shadow: 0 6px 18px rgba(245, 158, 11, 0.28);
}
.btn-milestone-go.is-wtt-go {
  border-color: rgba(251, 207, 232, 0.6);
  background: linear-gradient(100deg, #db2777, #ec4899 55%, #8b5cf6);
  box-shadow: 0 6px 18px rgba(236, 72, 153, 0.3);
}

.milestone-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.milestone-footer button {
  padding: 7px 14px;
  font-size: 12.5px;
}
.btn-subtle-advance {
  background: rgba(139, 124, 246, 0.16);
  border-color: rgba(139, 124, 246, 0.36);
  color: #ddd6fe;
}

@keyframes milestone-btn-pulse {
  0%, 100% {
    box-shadow: 0 0 14px rgba(245, 158, 11, 0.42), 0 0 24px rgba(168, 85, 247, 0.24);
  }
  50% {
    box-shadow: 0 0 24px rgba(251, 191, 36, 0.78), 0 0 40px rgba(168, 85, 247, 0.46);
  }
}
@keyframes milestone-sheen {
  from { background-position: 130% 0; }
  to { background-position: -130% 0; }
}
@keyframes dot-blink {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.8); }
}
</style>
