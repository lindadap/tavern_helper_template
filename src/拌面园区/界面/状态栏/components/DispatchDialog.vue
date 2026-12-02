<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ROSTER_SOFT_CAP, type RosterMember } from '../../../schema';
import {
  DISPATCH_JOBS,
  DISPATCH_JOB_BY_ID,
  evaluateJobFit,
  recommendBestJob,
  type DispatchFitTier,
  type DispatchJobId,
} from '../../../dispatch-jobs';
import { resolveImpressionColorHex } from '../../../heteromorph-pool';
import type { ArchivedRosterMember, RosterArchiveMap } from '../roster-archive';
import type { DispatchAssignment } from '../dispatch';

const props = defineProps<{
  roster: Record<string, RosterMember>;
  archive: RosterArchiveMap;
  day: number;
  busy: boolean;
  canEdit: boolean;
}>();

const emit = defineEmits<{
  'dispatch-out': [payload: { assignments: DispatchAssignment[]; note: string }];
  'dispatch-recall': [payload: { names: string[]; note: string }];
}>();

const dialogEl = ref<HTMLDialogElement>();
const mode = ref<'out' | 'recall'>('out');
const selectedOutNames = ref<string[]>([]);
const selectedRecallNames = ref<string[]>([]);
const jobSelections = reactive<Record<string, DispatchJobId>>({});
const actionNote = ref('');

const rosterEntries = computed(() => Object.entries(props.roster));
const archiveEntries = computed<[string, ArchivedRosterMember][]>(() => Object.entries(props.archive));
const remainingSlots = computed(() => Math.max(0, ROSTER_SOFT_CAP - rosterEntries.value.length));

function ensureJobChoice(name: string, member: RosterMember) {
  if (!jobSelections[name]) {
    jobSelections[name] = recommendBestJob(member);
  }
}

watch(
  () => props.roster,
  next => {
    for (const [name, member] of Object.entries(next)) {
      ensureJobChoice(name, member);
    }
    selectedOutNames.value = selectedOutNames.value.filter(name => Boolean(next[name]));
  },
  { immediate: true, deep: true },
);

watch(
  () => props.archive,
  next => {
    selectedRecallNames.value = selectedRecallNames.value.filter(name => Boolean(next[name]));
  },
  { deep: true },
);

function open(initialMode: 'out' | 'recall' = 'out') {
  if (props.busy || !props.canEdit) return;
  mode.value = initialMode;
  selectedOutNames.value = [];
  selectedRecallNames.value = [];
  actionNote.value = '';
  for (const [name, member] of rosterEntries.value) {
    jobSelections[name] = recommendBestJob(member);
  }
  dialogEl.value?.showModal();
}

function close() {
  dialogEl.value?.close();
}

function switchMode(next: 'out' | 'recall') {
  mode.value = next;
  actionNote.value = '';
}

function isTrainingMember(member: RosterMember): boolean {
  return member.位置 === '调教室';
}

function toggleOutSelection(name: string, member: RosterMember) {
  if (isTrainingMember(member)) return;
  const idx = selectedOutNames.value.indexOf(name);
  if (idx >= 0) {
    selectedOutNames.value.splice(idx, 1);
  } else {
    ensureJobChoice(name, member);
    selectedOutNames.value.push(name);
  }
}

function toggleRecallSelection(name: string) {
  const idx = selectedRecallNames.value.indexOf(name);
  if (idx >= 0) {
    selectedRecallNames.value.splice(idx, 1);
    return;
  }
  if (selectedRecallNames.value.length >= remainingSlots.value) return;
  selectedRecallNames.value.push(name);
}

function isRecallDisabled(name: string) {
  if (selectedRecallNames.value.includes(name)) return false;
  return selectedRecallNames.value.length >= remainingSlots.value;
}

function fitInfoOf(name: string, member: RosterMember) {
  const jobId = jobSelections[name] ?? recommendBestJob(member);
  const job = DISPATCH_JOB_BY_ID[jobId];
  const fit = evaluateJobFit(member, jobId);
  return { job, fit };
}

function tierClass(tier: DispatchFitTier): string {
  if (tier === '如鱼得水') return 'tier-great';
  if (tier === '充实工作') return 'tier-good';
  return 'tier-slack';
}

function colorDotStyle(colorName: string) {
  return { background: resolveImpressionColorHex(colorName) };
}

function submitOut() {
  if (selectedOutNames.value.length === 0 || props.busy || !props.canEdit) return;
  const assignments: DispatchAssignment[] = [];
  for (const name of selectedOutNames.value) {
    const member = props.roster[name];
    if (!member) continue;
    const jobId = jobSelections[name] ?? recommendBestJob(member);
    assignments.push({ name, jobId });
  }
  if (assignments.length === 0) return;
  const note = actionNote.value.trim();
  close();
  emit('dispatch-out', { assignments, note });
}

function submitRecall() {
  if (selectedRecallNames.value.length === 0 || props.busy || !props.canEdit) return;
  const names = [...selectedRecallNames.value];
  const note = actionNote.value.trim();
  close();
  emit('dispatch-recall', { names, note });
}

defineExpose({ open, close });
</script>

<template>
  <dialog ref="dialogEl" class="dispatch-dialog" aria-labelledby="dispatch-dialog-title">
    <div class="dialog-shell">
      <div class="dialog-top">
        <div class="title-wrap">
          <svg class="head-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 19h16" />
            <path d="M6 19V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12" />
            <path d="M9 10h6" />
            <path d="M9 14h4" />
          </svg>
          <h3 id="dispatch-dialog-title">老板办公室 · 异种娘指派</h3>
        </div>
        <button type="button" class="close-x" aria-label="关闭" @click="close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12" />
            <path d="M18 6l-12 12" />
          </svg>
        </button>
      </div>

      <p class="rule-banner">
        选定异种娘外派工作后，会从在园名册中移出以空出名额、不占用日常上下文；她的完整资料、新职业与换装制服会妥善保存并出现在城市大地图对应地点，随时可以一键收回园区。
      </p>

      <div class="mode-switch" role="tablist">
        <button
          type="button"
          role="tab"
          class="mode-btn"
          :class="{ 'is-active': mode === 'out' }"
          :aria-selected="mode === 'out'"
          @click="switchMode('out')"
        >
          外派工作 ({{ rosterEntries.length }})
        </button>
        <button
          type="button"
          role="tab"
          class="mode-btn"
          :class="{ 'is-active': mode === 'recall' }"
          :aria-selected="mode === 'recall'"
          @click="switchMode('recall')"
        >
          收回园区 ({{ archiveEntries.length }})
        </button>
      </div>

      <div v-if="mode === 'out'" class="mode-body">
        <p v-if="rosterEntries.length === 0" class="empty-box">
          当前在园名册暂无可外派的异种娘（不含核心主角吕青青）。
        </p>

        <template v-else>
          <p class="step-label">第一步：勾选要外派的异种娘（支持多选，逐人精准配岗）</p>
          <div class="pick-grid">
            <label
              v-for="[name, member] in rosterEntries"
              :key="name"
              class="pick-card"
              :class="{
                'is-checked': selectedOutNames.includes(name),
                'is-disabled': isTrainingMember(member),
              }"
            >
              <input
                type="checkbox"
                class="pick-check"
                :checked="selectedOutNames.includes(name)"
                :disabled="isTrainingMember(member)"
                @change="toggleOutSelection(name, member)"
              />
              <span class="color-dot" :style="colorDotStyle(member.印象颜色)" aria-hidden="true"></span>
              <span class="pick-info">
                <strong class="pick-name">{{ name }}</strong>
                <span class="pick-sub">{{ member.种族 }} · {{ member.性格 }}</span>
              </span>
              <span v-if="isTrainingMember(member)" class="pick-stage stage-training">调教室待训</span>
              <span v-else class="pick-stage">{{ member.$驯服阶段 }}</span>
            </label>
          </div>

          <div v-if="selectedOutNames.length > 0" class="assign-section">
            <p class="step-label">第二步：为每位异种娘单独选定岗位（当场换装并记入档案）</p>
            <div class="assign-list">
              <div
                v-for="name in selectedOutNames"
                :key="name"
                class="assign-row"
              >
                <template v-if="roster[name]">
                  <div class="assign-head">
                    <span class="assign-who">
                      <span class="color-dot" :style="colorDotStyle(roster[name].印象颜色)" aria-hidden="true"></span>
                      <strong>{{ name }}</strong>
                      <span class="who-meta">{{ roster[name].种族 }} · {{ roster[name].性格 }}</span>
                    </span>
                    <span class="fit-badge" :class="tierClass(fitInfoOf(name, roster[name]).fit.tier)">
                      {{ fitInfoOf(name, roster[name]).fit.tier }}
                    </span>
                  </div>

                  <select
                    v-model="jobSelections[name]"
                    class="job-select"
                    :aria-label="`为${name}选择外派岗位`"
                  >
                    <option
                      v-for="job in DISPATCH_JOBS"
                      :key="job.id"
                      :value="job.id"
                    >
                      {{ job.title }}（{{ job.location }} · {{ job.difficulty }}）
                    </option>
                  </select>

                  <div class="assign-meta">
                    <span class="uniform-chip">换装：{{ fitInfoOf(name, roster[name]).job.uniformStyle }}</span>
                    <span class="fit-reason">{{ fitInfoOf(name, roster[name]).fit.reason }}</span>
                  </div>
                </template>
              </div>
            </div>
          </div>

          <label class="note-label" for="dispatch-out-note">外派前因与临行叮嘱（确认后将连同指派卡直接发给 AI）</label>
          <textarea
            id="dispatch-out-note"
            v-model="actionNote"
            rows="3"
            class="note-input"
            placeholder="写下你安排她们外派的原因、临行叮嘱或奖励承诺，比如“去女仆咖啡厅好好干，周末回来给你带小点心”。"
          ></textarea>
        </template>

        <div class="dialog-footer">
          <button type="button" class="foot-btn btn-cancel" @click="close">取消</button>
          <button
            type="button"
            class="foot-btn btn-primary"
            :disabled="selectedOutNames.length === 0 || busy"
            @click="submitOut"
          >
            {{ selectedOutNames.length > 0 ? `确认外派 (${selectedOutNames.length}人)` : '请先勾选异种娘' }}
          </button>
        </div>
      </div>

      <div v-else class="mode-body">
        <p class="slot-tip">
          园区当前在园 {{ rosterEntries.length }}/{{ ROSTER_SOFT_CAP }} 人，还可收回
          <strong>{{ remainingSlots }}</strong> 人（收回后保留新职业经历与换装制服）。
        </p>

        <p v-if="archiveEntries.length === 0" class="empty-box">
          目前暂无外派在外的异种娘。
        </p>

        <template v-else>
          <div class="recall-list">
            <label
              v-for="[name, member] in archiveEntries"
              :key="name"
              class="recall-card"
              :class="{
                'is-checked': selectedRecallNames.includes(name),
                'is-disabled': isRecallDisabled(name),
              }"
            >
              <input
                type="checkbox"
                class="pick-check"
                :checked="selectedRecallNames.includes(name)"
                :disabled="isRecallDisabled(name)"
                @change="toggleRecallSelection(name)"
              />
              <div class="recall-main">
                <div class="recall-top">
                  <span class="color-dot" :style="colorDotStyle(member.印象颜色)" aria-hidden="true"></span>
                  <strong>{{ name }}</strong>
                  <span class="who-meta">{{ member.种族 }}</span>
                  <span class="fit-badge" :class="tierClass(member.岗位适配度)">{{ member.岗位适配度 }}</span>
                </div>
                <p class="recall-job">
                  {{ member.当前职业 }} · {{ member.工作地点 }} · {{ member.服装风格 }}
                </p>
                <p class="recall-stats">
                  驯服 {{ member.$驯服阶段 }}({{ member.服从度 }}) · 信任 {{ member.$信任阶段 }}({{ member.好感度 }}) · 已外派 {{ Math.max(0, day - member.archivedDay) }} 天
                </p>
              </div>
            </label>
          </div>

          <label class="note-label" for="dispatch-recall-note">召回前因与交代（确认后将连同召回卡直接发给 AI）</label>
          <textarea
            id="dispatch-recall-note"
            v-model="actionNote"
            rows="3"
            class="note-input"
            placeholder="写下把她们调回园区的理由或想说的话，比如“太久没见了，发消息把她喊回园区陪我吃晚饭”。"
          ></textarea>
        </template>

        <div class="dialog-footer">
          <button type="button" class="foot-btn btn-cancel" @click="close">取消</button>
          <button
            type="button"
            class="foot-btn btn-primary"
            :disabled="selectedRecallNames.length === 0 || busy || remainingSlots === 0"
            @click="submitRecall"
          >
            {{
              remainingSlots === 0
                ? '园区名册已满'
                : selectedRecallNames.length > 0
                  ? `确认收回 (${selectedRecallNames.length}人)`
                  : '请勾选要收回的成员'
            }}
          </button>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.dispatch-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 1px solid rgba(140, 172, 224, 0.45);
  border-radius: 18px;
  padding: 0;
  width: min(410px, calc(100% - 22px));
  max-height: min(86vh, 660px);
  background: linear-gradient(160deg, #161f42, #0f1630);
  color: #eef2ff;
  box-shadow: 0 22px 54px rgba(4, 10, 28, 0.72);
  overflow: hidden;
}

.dispatch-dialog::backdrop {
  background: rgba(5, 10, 24, 0.68);
  backdrop-filter: blur(4px);
}

.dialog-shell {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 16px 15px;
  max-height: min(86vh, 660px);
  overflow-y: auto;
}

.dialog-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.head-icon,
.close-x svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.head-icon {
  width: 16px;
  height: 16px;
  color: #93c5fd;
}

.dialog-top h3 {
  margin: 0;
  font-size: 15px;
  letter-spacing: 0.6px;
  color: #f4f7ff;
}

.close-x {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #dbeafe;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.close-x svg {
  width: 14px;
  height: 14px;
}

.rule-banner {
  margin: 0;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid rgba(147, 197, 253, 0.28);
  background: rgba(59, 130, 246, 0.12);
  font-size: 11.5px;
  line-height: 1.55;
  color: rgba(226, 238, 255, 0.9);
}

.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.mode-btn {
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(160, 186, 232, 0.28);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(219, 231, 255, 0.78);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.mode-btn.is-active {
  background: linear-gradient(120deg, #3b6fd8, #5a82e8);
  border-color: rgba(191, 219, 254, 0.6);
  color: #ffffff;
}

.mode-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.step-label,
.slot-tip,
.note-label {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  color: #dbeafe;
}

.slot-tip {
  font-weight: 400;
  color: rgba(219, 231, 255, 0.85);
}

.empty-box {
  margin: 0;
  padding: 16px 12px;
  border-radius: 12px;
  border: 1px dashed rgba(162, 188, 232, 0.3);
  text-align: center;
  font-size: 12px;
  color: rgba(219, 231, 255, 0.68);
}

.pick-grid,
.assign-list,
.recall-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.pick-card,
.recall-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(162, 188, 232, 0.24);
  background: rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.pick-card.is-checked,
.recall-card.is-checked {
  border-color: rgba(147, 197, 253, 0.72);
  background: rgba(74, 122, 224, 0.22);
}

.pick-card.is-disabled,
.recall-card.is-disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.pick-check {
  width: 15px;
  height: 15px;
  accent-color: #60a5fa;
  flex-shrink: 0;
}

.color-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.35);
}

.pick-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.pick-name {
  font-size: 13px;
  color: #f8fafc;
}

.pick-sub,
.who-meta {
  font-size: 11px;
  color: rgba(219, 231, 255, 0.72);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pick-stage {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  background: rgba(255, 255, 255, 0.08);
  color: #cfe0ff;
  white-space: nowrap;
}

.stage-training {
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.45);
  color: #fde68a;
}

.assign-section {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.assign-row {
  padding: 10px 11px;
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.34);
  background: rgba(12, 18, 42, 0.72);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.assign-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.assign-who {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
}

.job-select {
  width: 100%;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid rgba(147, 197, 253, 0.42);
  background: #172147;
  color: #f4f7ff;
  font: inherit;
  font-size: 12px;
}

.assign-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11px;
}

.uniform-chip {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(167, 139, 250, 0.22);
  border: 1px solid rgba(196, 181, 253, 0.4);
  color: #e9d5ff;
  font-weight: 600;
}

.fit-reason {
  color: rgba(219, 231, 255, 0.78);
  line-height: 1.4;
}

.fit-badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}

.tier-great {
  background: rgba(34, 197, 94, 0.22);
  border: 1px solid rgba(74, 222, 128, 0.52);
  color: #bbf7d0;
}

.tier-good {
  background: rgba(59, 130, 246, 0.22);
  border: 1px solid rgba(147, 197, 253, 0.5);
  color: #dbeafe;
}

.tier-slack {
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid rgba(251, 191, 36, 0.5);
  color: #fde68a;
}

.recall-card {
  align-items: flex-start;
}

.recall-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.recall-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
}

.recall-job,
.recall-stats {
  margin: 0;
  font-size: 11px;
  line-height: 1.45;
  color: rgba(219, 231, 255, 0.78);
}

.note-input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(162, 188, 232, 0.35);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
}

.note-input::placeholder {
  color: rgba(203, 213, 225, 0.55);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.foot-btn {
  padding: 8px 15px;
  border-radius: 999px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancel {
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #dbeafe;
}

.btn-primary {
  border: 1px solid rgba(191, 219, 254, 0.45);
  background: linear-gradient(120deg, #3b6fd8, #638bf0);
  color: #ffffff;
}

.btn-primary:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
</style>
