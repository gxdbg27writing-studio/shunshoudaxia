<script setup lang="ts">
/**
 * 农事提醒页：作物计划、今日/未来 7 天、节点动作、安全间隔、提醒设置。
 * 所有数据都在本机；通知能力由平台层按端降级。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import PageHead from '../../ui/components/page-head.vue';
import DateField from '../../ui/components/date-field.vue';
import UiButton from '../../ui/components/ui-button.vue';
import UiDialog from '../../ui/components/ui-dialog.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import VoiceInputButton from '../../ui/components/voice-input-button.vue';
import { insertAtCursor, restoreCaret } from '../../ui/voice';
import {
  completeNode,
  createPlan,
  collectAgenda,
  collectWindow,
  farmCsv,
  normalizeHm,
  postponeNode,
  recordSafety,
  removeNode,
  reminderTimes,
  safetyState,
  skipNode,
  todayString,
  updateNode,
  changeNodeDate,
  addCustomNode,
  type FarmNode,
  type FarmPlan,
  type FarmSettings,
} from '../../core/farm';
import { addDays, diffDays, fmtDate, parseDate } from '../../core/date/shelf';
import { FARM_TEMPLATES, findTemplate, templateCrop, templateSource } from '../../core/farm/templates';
import { pushRecord } from '../../platform/storage/records';
import {
  loadFarmPlans,
  loadFarmSettings,
  saveFarmPlans,
  saveFarmSettings,
} from '../../platform/storage/farm';
import {
  checkFarmExactAlarm,
  farmPermission,
  openFarmExactAlarmSetting,
  requestFarmPermission,
  sendTestFarmNotification,
  syncFarmNotifications,
  type FarmExactAlarm,
  type FarmPermission,
} from '../../platform/farm-notify';
import { saveTextFile } from '../../platform/fileio';

const { t, locale } = useI18n();
const route = useRoute();

const plans = ref<FarmPlan[]>(loadFarmPlans());
const settings = ref<FarmSettings>(loadFarmSettings());
const today = ref(todayString());
const notice = ref('');
let dailyTimer: number | undefined;
let syncTimer: number | undefined;

const lang = computed(() => (locale.value === 'zh-CN' ? 'zh-CN' : 'en-US'));
const agenda = computed(() => collectAgenda(plans.value, today.value));
const week = computed(() => collectWindow(plans.value, today.value, 7));
const planCount = computed(() => plans.value.length);

function scheduleSync() {
  if (syncTimer !== undefined) window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    void syncFarmNotifications();
  }, 250);
}

watch(
  plans,
  (value) => {
    saveFarmPlans(value);
    scheduleSync();
  },
  { deep: true },
);
watch(
  settings,
  (value) => {
    saveFarmSettings(value);
    scheduleSync();
  },
  { deep: true },
);

function flash(text: string) {
  notice.value = text;
  window.setTimeout(() => {
    if (notice.value === text) notice.value = '';
  }, 2500);
}

/* ---------------- 新建计划 ---------------- */
const showCreator = ref(false);
const form = ref({ templateId: 'rice', crop: '', plot: '', startDate: today.value });
const formError = ref('');
const plotInput = ref<HTMLInputElement | null>(null);

const templateOptions = computed(() =>
  FARM_TEMPLATES.map((template) => ({
    id: template.id,
    label: templateCrop(template, locale.value),
    source: templateSource(template, locale.value),
  })),
);

const activeTemplate = computed(() => findTemplate(form.value.templateId));

function openCreator() {
  form.value = { templateId: 'rice', crop: '', plot: '', startDate: today.value };
  formError.value = '';
  showCreator.value = true;
}

function create() {
  formError.value = '';
  if (!form.value.plot.trim()) {
    formError.value = t('farm.plotRequired');
    return;
  }
  const plan = createPlan({
    templateId: form.value.templateId,
    crop: form.value.crop,
    plot: form.value.plot,
    startDate: form.value.startDate,
    locale: locale.value,
  });
  if (!plan) {
    formError.value = t('farm.invalidDate');
    return;
  }
  plans.value = [plan, ...plans.value];
  openPlanId.value = plan.id;
  showCreator.value = false;
  pushRecord(`${plan.crop} · ${plan.plot}`, 'farm');
  flash(t('farm.created'));
}

function onPlotVoice(text: string) {
  const el = plotInput.value;
  const inserted = insertAtCursor(form.value.plot, text, el?.selectionStart, el?.selectionEnd);
  form.value.plot = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}

/* ---------------- 计划展开与节点 ---------------- */
const openPlanId = ref<string | null>(null);
const highlightedNode = ref<string | null>(null);
const sortedNodes = (plan: FarmPlan) => [...plan.nodes].sort((a, b) => a.date.localeCompare(b.date));

function togglePlan(id: string) {
  openPlanId.value = openPlanId.value === id ? null : id;
}

function progressOf(plan: FarmPlan) {
  const done = plan.nodes.filter((n) => n.done).length;
  const skipped = plan.nodes.filter((n) => n.skipped).length;
  const pending = plan.nodes.length - done - skipped;
  return { done, skipped, pending, total: plan.nodes.length };
}

function mutatePlan(planId: string, fn: (plan: FarmPlan) => FarmPlan) {
  plans.value = plans.value.map((p) => (p.id === planId ? fn(p) : p));
}

function complete(plan: FarmPlan, node: FarmNode) {
  mutatePlan(plan.id, (p) => completeNode(p, node.id));
  pushRecord(`${plan.crop}·${plan.plot} · ${node.name}`, 'farm');
  flash(t('farm.nodeDone'));
}

function postpone(plan: FarmPlan, node: FarmNode, days: number) {
  mutatePlan(plan.id, (p) => postponeNode(p, node.id, days, today.value));
  pushRecord(`${plan.crop}·${plan.plot} · ${node.name}`, 'farm');
  flash(t('farm.postponed'));
}

function skip(plan: FarmPlan, node: FarmNode) {
  mutatePlan(plan.id, (p) => skipNode(p, node.id));
  flash(t('farm.nodeSkipped'));
}

function statusOf(node: FarmNode): string {
  if (node.done) return t('farm.nodeDone');
  if (node.skipped) return t('farm.nodeSkipped');
  return t('farm.nodePending');
}

function dueLabel(item: { daysFromToday: number }): string {
  if (item.daysFromToday < 0) return t('farm.overdue', { n: Math.abs(item.daysFromToday) });
  if (item.daysFromToday === 0) return t('farm.todayDue');
  if (item.daysFromToday === 1) return t('farm.tomorrow');
  return t('farm.inDays', { n: item.daysFromToday });
}

function nodeSafetyText(node: FarmNode): string {
  if (node.kind !== 'spray') return '';
  const state = safetyState(node, today.value);
  if (state.status === 'unknown') return t('farm.safetyUnknown');
  if (state.status === 'waiting')
    return t('farm.safetyWaiting', { n: state.daysLeft ?? 0, date: state.safeDate ?? '' });
  return t('farm.safetyReady');
}

function latestSafety(plan: FarmPlan): FarmNode | null {
  const nodes = plan.nodes.filter((n) => n.safety && n.kind === 'spray');
  const sorted = nodes.sort((a, b) => (a.safety?.safeDate ?? '').localeCompare(b.safety?.safeDate ?? ''));
  return sorted[sorted.length - 1] ?? null;
}

function planSafetyStatus(plan: FarmPlan): string {
  const node = latestSafety(plan);
  return node ? safetyState(node, today.value).status : 'unknown';
}

function nodeReminderText(node: FarmNode): string {
  if (!node.reminder) return '';
  if (node.reminder.enabled === false) return t('farm.nodeReminderOff');
  return (node.reminder.times ?? []).join(' / ');
}

/* ---------------- 节点编辑 / 新增 / 删除 ---------------- */
const editOpen = ref(false);
const editForm = ref({
  planId: '',
  nodeId: '',
  name: '',
  date: '',
  note: '',
  reminderMode: 'default' as 'default' | 'off' | 'custom',
  prevTime: '19:00',
  dayTime: '06:00',
});
const editNameInput = ref<HTMLInputElement | null>(null);
const editNoteInput = ref<HTMLTextAreaElement | null>(null);

function openEdit(plan: FarmPlan, node: FarmNode) {
  const times = reminderTimes(settings.value, node);
  editForm.value = {
    planId: plan.id,
    nodeId: node.id,
    name: node.name,
    date: node.date,
    note: node.note ?? '',
    reminderMode: node.reminder ? (node.reminder.enabled ? 'custom' : 'off') : 'default',
    prevTime: times?.[0] ?? '19:00',
    dayTime: times?.[1] ?? '06:00',
  };
  editOpen.value = true;
}

function saveEdit() {
  const f = editForm.value;
  const name = f.name.trim();
  if (!name || !parseDate(f.date)) return;
  let reminder: FarmNode['reminder'];
  if (f.reminderMode === 'default') reminder = undefined;
  else if (f.reminderMode === 'off') reminder = { enabled: false };
  else reminder = { enabled: true, times: [normalizeHm(f.prevTime), normalizeHm(f.dayTime, '06:00')] };
  mutatePlan(f.planId, (plan) => {
    const node = plan.nodes.find((n) => n.id === f.nodeId);
    if (!node) return plan;
    const withName = updateNode(plan, f.nodeId, { name, note: f.note.trim(), reminder });
    const dateChanged = node.date !== f.date;
    return dateChanged ? changeNodeDate(withName, f.nodeId, f.date) : withName;
  });
  editOpen.value = false;
}

function onEditNameVoice(text: string) {
  const el = editNameInput.value;
  const inserted = insertAtCursor(editForm.value.name, text, el?.selectionStart, el?.selectionEnd);
  editForm.value.name = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}
function onEditNoteVoice(text: string) {
  const el = editNoteInput.value;
  const inserted = insertAtCursor(editForm.value.note, text, el?.selectionStart, el?.selectionEnd);
  editForm.value.note = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}

const customOpen = ref(false);
const customForm = ref({ planId: '', name: '', date: today.value });
const customNameInput = ref<HTMLInputElement | null>(null);

function openCustom(plan: FarmPlan) {
  customForm.value = { planId: plan.id, name: '', date: today.value };
  customOpen.value = true;
}
function saveCustom() {
  const f = customForm.value;
  if (!f.name.trim() || !parseDate(f.date)) return;
  mutatePlan(f.planId, (plan) => addCustomNode(plan, { name: f.name.trim(), date: f.date }) ?? plan);
  customOpen.value = false;
}
function onCustomVoice(text: string) {
  const el = customNameInput.value;
  const inserted = insertAtCursor(customForm.value.name, text, el?.selectionStart, el?.selectionEnd);
  customForm.value.name = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}

const deleteNodeTarget = ref<{ planId: string; node: FarmNode } | null>(null);
function askDeleteNode(plan: FarmPlan, node: FarmNode) {
  deleteNodeTarget.value = { planId: plan.id, node };
}
function confirmDeleteNode() {
  const target = deleteNodeTarget.value;
  if (target) mutatePlan(target.planId, (plan) => removeNode(plan, target.node.id));
  deleteNodeTarget.value = null;
}

/* ---------------- 安全间隔 ---------------- */
const safetyOpen = ref(false);
const safetyForm = ref({
  planId: '',
  nodeId: '',
  pesticide: '',
  intervalDays: '',
  appliedDate: today.value,
});
const pesticideInput = ref<HTMLInputElement | null>(null);

function openSafety(plan: FarmPlan, node: FarmNode) {
  safetyForm.value = {
    planId: plan.id,
    nodeId: node.id,
    pesticide: node.safety?.pesticide ?? '',
    intervalDays: node.safety ? String(node.safety.intervalDays) : '',
    appliedDate: node.safety?.appliedDate ?? today.value,
  };
  safetyOpen.value = true;
}

const safePreview = computed(() => {
  const applied = parseDate(safetyForm.value.appliedDate);
  const days = Number(safetyForm.value.intervalDays);
  if (!applied || !Number.isFinite(days) || days < 1) return '';
  return fmtDate(addDays(applied, Math.round(days)));
});

function saveSafety() {
  const f = safetyForm.value;
  const days = Number(f.intervalDays);
  if (!Number.isFinite(days) || days < 1) return;
  mutatePlan(
    f.planId,
    (plan) =>
      recordSafety(plan, f.nodeId, {
        pesticide: f.pesticide,
        intervalDays: days,
        appliedDate: f.appliedDate,
      }) ?? plan,
  );
  safetyOpen.value = false;
  flash(t('farm.safetySaved'));
}

function onPesticideVoice(text: string) {
  const el = pesticideInput.value;
  const inserted = insertAtCursor(safetyForm.value.pesticide, text, el?.selectionStart, el?.selectionEnd);
  safetyForm.value.pesticide = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}

/* ---------------- 复制 / 删除计划 / 导出 ---------------- */
const deletePlanTarget = ref<FarmPlan | null>(null);

function copyPlan(plan: FarmPlan) {
  const start = parseDate(plan.startDate);
  if (!start) return;
  const nextStart = addDays(start, 365);
  const shift = diffDays(start, nextStart);
  const newId = `plan-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const copied: FarmPlan = {
    ...plan,
    id: newId,
    startDate: fmtDate(nextStart),
    createdAt: Date.now(),
    nodes: plan.nodes.map((node, index) => {
      const d = parseDate(node.date);
      return {
        ...node,
        id: `${newId}-${index}-${node.sourceKey ?? 'copy'}`,
        date: d ? fmtDate(addDays(d, shift)) : node.date,
        done: false,
        skipped: false,
        doneAt: undefined,
        safety: undefined,
      };
    }),
  };
  plans.value = [copied, ...plans.value];
  openPlanId.value = copied.id;
  flash(t('farm.copied'));
}

function confirmDeletePlan() {
  const target = deletePlanTarget.value;
  if (target) plans.value = plans.value.filter((p) => p.id !== target.id);
  deletePlanTarget.value = null;
}

async function exportCsv() {
  try {
    const name = `顺手大匣-农事-${today.value.replace(/-/g, '')}.csv`;
    await saveTextFile(
      name,
      '\uFEFF' + farmCsv(plans.value, locale.value),
      'text/csv',
      '顺手大匣 · 农事记录',
    );
    flash(t('farm.exported'));
  } catch (err) {
    console.error('[farm] export failed', err);
    flash(t('farm.exportFailed'));
  }
}

/* ---------------- 提醒设置 ---------------- */
const permission = ref<FarmPermission>('prompt');
const exactAlarm = ref<FarmExactAlarm>('unsupported');
const permissionText = computed(() => {
  const map: Record<FarmPermission, string> = {
    granted: t('farm.permissionGranted'),
    denied: t('farm.permissionDenied'),
    prompt: t('farm.permissionPrompt'),
    unsupported: t('farm.permissionUnsupported'),
  };
  return map[permission.value];
});

async function refreshPermission() {
  permission.value = await farmPermission();
  exactAlarm.value = await checkFarmExactAlarm();
}

async function fixExactAlarm() {
  exactAlarm.value = await openFarmExactAlarmSetting();
}

async function enableNotifications() {
  permission.value = await requestFarmPermission();
  await syncFarmNotifications();
  if (permission.value === 'granted') flash(t('farm.permissionGranted'));
}

async function testNotification() {
  const ok = await sendTestFarmNotification();
  flash(ok ? t('farm.notificationTest') : permissionText.value);
}

const presets: Array<{ id: FarmSettings['preset']; key: string }> = [
  { id: 'standard', key: 'farm.presetStandard' },
  { id: 'summer', key: 'farm.presetSummer' },
  { id: 'winter', key: 'farm.presetWinter' },
  { id: 'custom', key: 'farm.presetCustom' },
];

function setPreset(id: FarmSettings['preset']) {
  settings.value = { ...settings.value, preset: id };
}

function reloadFromStorage() {
  plans.value = loadFarmPlans();
  settings.value = loadFarmSettings();
}

function onPageVisible() {
  if (!document.hidden) void refreshPermission();
}

onMounted(() => {
  void refreshPermission();
  window.addEventListener('ssdx:farm-changed', reloadFromStorage);
  document.addEventListener('visibilitychange', onPageVisible);
  dailyTimer = window.setInterval(() => {
    today.value = todayString();
  }, 60_000);
  const nodeId = String(route.query.node ?? '');
  if (nodeId) {
    const plan = plans.value.find((p) => p.nodes.some((n) => n.id === nodeId));
    if (plan) {
      openPlanId.value = plan.id;
      highlightedNode.value = nodeId;
    }
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('ssdx:farm-changed', reloadFromStorage);
  document.removeEventListener('visibilitychange', onPageVisible);
  if (dailyTimer !== undefined) window.clearInterval(dailyTimer);
  if (syncTimer !== undefined) window.clearTimeout(syncTimer);
});
</script>

<template>
  <section class="page">
    <PageHead :title="t('farm.title')" />
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>

    <section class="today-card">
      <div class="section-head">
        <h2 class="section-title"><span class="tick"></span>{{ t('farm.today') }}</h2>
        <span v-if="agenda.length" class="count">{{ agenda.length }}</span>
      </div>
      <p v-if="!agenda.length" class="empty-line">{{ t('farm.todayEmpty') }}</p>
      <ul v-else class="agenda-list">
        <li v-for="item in agenda" :key="item.plan.id + item.node.id" class="agenda-item">
          <div class="agenda-text">
            <span class="when" :class="{ overdue: item.overdue }">{{ dueLabel(item) }}</span>
            <strong>{{ item.node.name }}</strong>
            <span class="meta">{{ item.plan.crop }} · {{ item.plan.plot }}</span>
          </div>
          <div class="agenda-actions">
            <UiButton size="sm" variant="primary" @click="complete(item.plan, item.node)">
              {{ t('farm.complete') }}
            </UiButton>
            <UiButton size="sm" @click="postpone(item.plan, item.node, 1)">
              {{ t('farm.postpone1') }}
            </UiButton>
            <UiButton size="sm" variant="ghost" @click="skip(item.plan, item.node)">
              {{ t('farm.skip') }}
            </UiButton>
          </div>
        </li>
      </ul>
    </section>

    <section class="week-card">
      <div class="section-head">
        <h2 class="section-title"><span class="tick"></span>{{ t('farm.upcoming') }}</h2>
        <span v-if="week.length" class="count">{{ week.length }}</span>
      </div>
      <p v-if="!week.length" class="empty-line">{{ t('farm.upcomingEmpty') }}</p>
      <ul v-else class="week-list">
        <li v-for="item in week" :key="item.plan.id + item.node.id" class="week-item">
          <span class="week-when">{{ dueLabel(item) }}</span>
          <strong>{{ item.node.name }}</strong>
          <span class="meta">{{ item.plan.crop }} · {{ item.plan.plot }}</span>
        </li>
      </ul>
    </section>

    <section class="plans-head">
      <h2 class="section-title"><span class="tick"></span>{{ t('farm.plans') }}</h2>
      <div class="head-ops">
        <button class="text-op" type="button" :disabled="!plans.length" @click="exportCsv">
          <UiIcon name="download" size="1rem" />{{ t('farm.export') }}
        </button>
        <UiButton size="sm" variant="primary" @click="openCreator">{{ t('farm.newPlan') }}</UiButton>
      </div>
    </section>

    <form v-if="showCreator" class="creator" @submit.prevent="create">
      <p class="creator-hint">{{ t('farm.createHint') }}</p>
      <div class="template-list">
        <button
          v-for="option in templateOptions"
          :key="option.id"
          class="template-chip"
          :class="{ active: form.templateId === option.id }"
          type="button"
          @click="form.templateId = option.id"
        >
          {{ option.label }}
        </button>
      </div>
      <p v-if="activeTemplate" class="template-source">
        {{ t('farm.source') }}：{{ templateSource(activeTemplate, locale) }}
      </p>
      <div class="two-col">
        <label class="field">
          <span>{{ t('farm.plot') }}</span>
          <span class="input-with-voice">
            <input
              ref="plotInput"
              v-model="form.plot"
              type="text"
              :placeholder="t('farm.plotPlaceholder')"
              :aria-label="t('farm.plot')"
            />
            <VoiceInputButton :lang="lang" @result="onPlotVoice" @keyboard="plotInput?.focus()" />
          </span>
        </label>
        <label class="field">
          <span>{{ t('farm.startDate') }}</span>
          <DateField v-model="form.startDate" :aria-label="t('farm.startDate')" />
        </label>
      </div>
      <p v-if="formError" class="error">{{ formError }}</p>
      <div class="creator-actions">
        <UiButton @click="showCreator = false">{{ t('common.cancel') }}</UiButton>
        <UiButton variant="primary" type="submit">{{ t('farm.create') }}</UiButton>
      </div>
    </form>

    <p v-if="!planCount" class="empty-line plans-empty">{{ t('farm.plansEmpty') }}</p>

    <div v-for="plan in plans" :key="plan.id" class="plan-card">
      <button
        class="plan-head"
        type="button"
        :aria-expanded="openPlanId === plan.id"
        @click="togglePlan(plan.id)"
      >
        <span class="plan-title">
          <strong>{{ plan.crop }} · {{ plan.plot }}</strong>
          <span class="plan-meta">{{ plan.startDate }} · {{ t('farm.progress', progressOf(plan)) }}</span>
        </span>
        <span class="plan-right">
          <span v-if="progressOf(plan).pending === 0" class="plan-done">{{ t('farm.allDone') }}</span>
          <span v-if="latestSafety(plan)" class="safety-chip" :class="planSafetyStatus(plan)">
            {{ latestSafety(plan)?.safety?.safeDate }}
          </span>
          <UiIcon :name="openPlanId === plan.id ? 'chevron-up' : 'chevron-down'" size="1rem" />
        </span>
      </button>

      <div v-if="openPlanId === plan.id" class="plan-body">
        <div class="plan-ops">
          <button class="text-op" type="button" @click="copyPlan(plan)">
            <UiIcon name="refresh" size="0.9rem" />{{ t('farm.copyPlan') }}
          </button>
          <button class="text-op danger" type="button" @click="deletePlanTarget = plan">
            <UiIcon name="trash" size="0.9rem" />{{ t('farm.deletePlan') }}
          </button>
        </div>

        <ol class="node-list">
          <li
            v-for="node in sortedNodes(plan)"
            :key="node.id"
            class="node"
            :class="{ done: node.done, skipped: node.skipped, highlight: highlightedNode === node.id }"
          >
            <div class="node-main">
              <div class="node-title">
                <span class="node-date">{{ node.date }}</span>
                <strong>{{ node.name }}</strong>
                <span class="node-status">{{ statusOf(node) }}</span>
                <span v-if="nodeReminderText(node)" class="reminder-tag">{{ nodeReminderText(node) }}</span>
              </div>
              <div class="node-actions">
                <template v-if="!node.done && !node.skipped">
                  <button class="mini primary" type="button" @click="complete(plan, node)">
                    {{ t('farm.complete') }}
                  </button>
                  <button class="mini" type="button" @click="postpone(plan, node, 1)">
                    {{ t('farm.postpone1') }}
                  </button>
                  <button class="mini" type="button" @click="postpone(plan, node, 3)">
                    {{ t('farm.postpone3') }}
                  </button>
                  <button class="mini" type="button" @click="skip(plan, node)">{{ t('farm.skip') }}</button>
                </template>
                <button
                  class="icon-op"
                  type="button"
                  :aria-label="t('farm.editNode')"
                  @click="openEdit(plan, node)"
                >
                  <UiIcon name="pencil" size="0.9rem" />
                </button>
                <button
                  class="icon-op danger"
                  type="button"
                  :aria-label="t('farm.deleteNode')"
                  @click="askDeleteNode(plan, node)"
                >
                  <UiIcon name="trash" size="0.9rem" />
                </button>
              </div>
            </div>

            <p v-if="node.note" class="node-note">{{ node.note }}</p>
            <div v-if="node.kind === 'spray'" class="safety-block">
              <span class="safety-label">{{ t('farm.safety') }}</span>
              <span class="safety-text" :class="safetyState(node, today).status">{{
                nodeSafetyText(node)
              }}</span>
              <button class="mini" type="button" @click="openSafety(plan, node)">
                {{ node.safety ? t('farm.safetyEdit') : t('farm.safetyRecord') }}
              </button>
            </div>
            <p v-else-if="node.kind === 'harvest' && latestSafety(plan)" class="safety-block harvest-safety">
              <span class="safety-label">{{ t('farm.safety') }}</span>
              <span class="safety-text"
                >{{ t('farm.safeDate') }}：{{ latestSafety(plan)?.safety?.safeDate }}</span
              >
            </p>
          </li>
        </ol>

        <button class="add-node" type="button" @click="openCustom(plan)">
          <UiIcon name="plus" size="0.9rem" />{{ t('farm.addNode') }}
        </button>
      </div>
    </div>

    <section class="settings-card">
      <div class="section-head">
        <h2 class="section-title"><span class="tick"></span>{{ t('farm.reminder') }}</h2>
      </div>
      <p class="settings-hint">{{ t('farm.settingsHint') }}</p>

      <div class="preset-list">
        <button
          v-for="preset in presets"
          :key="preset.id"
          class="preset"
          :class="{ active: settings.preset === preset.id }"
          type="button"
          @click="setPreset(preset.id)"
        >
          {{ t(preset.key) }}
        </button>
      </div>

      <div v-if="settings.preset === 'custom'" class="two-col custom-times">
        <label class="field">
          <span>{{ t('farm.prevTime') }}</span>
          <input v-model="settings.customTimes[0]" type="time" step="60" />
        </label>
        <label class="field">
          <span>{{ t('farm.dayTime') }}</span>
          <input v-model="settings.customTimes[1]" type="time" step="60" />
        </label>
      </div>

      <div class="quiet-row">
        <span>{{ t('farm.quiet') }}</span>
        <input v-model="settings.quietStart" type="time" step="60" :aria-label="t('farm.quiet')" />
        <span>—</span>
        <input v-model="settings.quietEnd" type="time" step="60" :aria-label="t('farm.quiet')" />
      </div>
      <p class="settings-hint">{{ t('farm.quietHint') }}</p>

      <div class="notify-row">
        <label class="check">
          <input v-model="settings.notify" type="checkbox" />
          <span>{{ t('farm.notify') }}</span>
        </label>
        <span class="perm" :class="permission">{{ permissionText }}</span>
      </div>
      <div class="notify-actions">
        <UiButton v-if="permission !== 'granted'" size="sm" @click="enableNotifications">
          {{ t('farm.enableNotify') }}
        </UiButton>
        <UiButton size="sm" variant="ghost" @click="testNotification">{{
          t('farm.notificationTest')
        }}</UiButton>
      </div>
      <div v-if="exactAlarm === 'denied'" class="exact-alarm">
        <span>{{ t('farm.exactAlarmHint') }}</span>
        <button class="mini" type="button" @click="fixExactAlarm">{{ t('farm.exactAlarmAction') }}</button>
      </div>
      <p class="settings-hint">{{ t('farm.notifyHint') }}</p>
    </section>

    <!-- 编辑节点 -->
    <UiDialog
      :open="editOpen"
      :title="t('farm.editNode')"
      :ok-label="t('farm.save')"
      :cancel-label="t('common.cancel')"
      @ok="saveEdit"
      @cancel="editOpen = false"
      @close="editOpen = false"
    >
      <div class="dialog-form">
        <label class="field">
          <span>{{ t('farm.nodeName') }}</span>
          <span class="input-with-voice">
            <input ref="editNameInput" v-model="editForm.name" type="text" />
            <VoiceInputButton :lang="lang" @result="onEditNameVoice" @keyboard="editNameInput?.focus()" />
          </span>
        </label>
        <label class="field">
          <span>{{ t('farm.nodeDate') }}</span>
          <DateField v-model="editForm.date" :aria-label="t('farm.nodeDate')" />
        </label>
        <label class="field">
          <span>{{ t('farm.nodeReminder') }}</span>
          <select v-model="editForm.reminderMode">
            <option value="default">{{ t('farm.nodeReminderDefault') }}</option>
            <option value="off">{{ t('farm.nodeReminderOff') }}</option>
            <option value="custom">{{ t('farm.nodeReminderCustom') }}</option>
          </select>
        </label>
        <div v-if="editForm.reminderMode === 'custom'" class="two-col">
          <label class="field">
            <span>{{ t('farm.prevTime') }}</span>
            <input v-model="editForm.prevTime" type="time" step="60" />
          </label>
          <label class="field">
            <span>{{ t('farm.dayTime') }}</span>
            <input v-model="editForm.dayTime" type="time" step="60" />
          </label>
        </div>
        <label class="field">
          <span>{{ t('farm.note') }}</span>
          <span class="textarea-with-voice">
            <textarea
              ref="editNoteInput"
              v-model="editForm.note"
              rows="3"
              :placeholder="t('farm.notePlaceholder')"
            />
            <VoiceInputButton :lang="lang" @result="onEditNoteVoice" @keyboard="editNoteInput?.focus()" />
          </span>
        </label>
      </div>
    </UiDialog>

    <!-- 安全间隔 -->
    <UiDialog
      :open="safetyOpen"
      :title="t('farm.safety')"
      :ok-label="t('farm.save')"
      :cancel-label="t('common.cancel')"
      @ok="saveSafety"
      @cancel="safetyOpen = false"
      @close="safetyOpen = false"
    >
      <div class="dialog-form">
        <label class="field">
          <span>{{ t('farm.pesticide') }}</span>
          <span class="input-with-voice">
            <input
              ref="pesticideInput"
              v-model="safetyForm.pesticide"
              type="text"
              :placeholder="t('farm.pesticidePlaceholder')"
            />
            <VoiceInputButton :lang="lang" @result="onPesticideVoice" @keyboard="pesticideInput?.focus()" />
          </span>
        </label>
        <div class="two-col">
          <label class="field">
            <span>{{ t('farm.appliedDate') }}</span>
            <DateField v-model="safetyForm.appliedDate" :aria-label="t('farm.appliedDate')" />
          </label>
          <label class="field">
            <span>{{ t('farm.intervalDays') }}</span>
            <input
              v-model="safetyForm.intervalDays"
              type="number"
              min="1"
              max="365"
              :placeholder="t('farm.intervalPlaceholder')"
            />
          </label>
        </div>
        <p v-if="safePreview" class="safe-preview">{{ t('farm.safeDate') }}：{{ safePreview }}</p>
        <p class="settings-hint">{{ t('farm.safetyNote') }}</p>
      </div>
    </UiDialog>

    <!-- 自定义节点 -->
    <UiDialog
      :open="customOpen"
      :title="t('farm.addNode')"
      :ok-label="t('farm.save')"
      :cancel-label="t('common.cancel')"
      @ok="saveCustom"
      @cancel="customOpen = false"
      @close="customOpen = false"
    >
      <div class="dialog-form">
        <label class="field">
          <span>{{ t('farm.nodeName') }}</span>
          <span class="input-with-voice">
            <input ref="customNameInput" v-model="customForm.name" type="text" />
            <VoiceInputButton :lang="lang" @result="onCustomVoice" @keyboard="customNameInput?.focus()" />
          </span>
        </label>
        <label class="field">
          <span>{{ t('farm.nodeDate') }}</span>
          <DateField v-model="customForm.date" :aria-label="t('farm.nodeDate')" />
        </label>
      </div>
    </UiDialog>

    <!-- 删除节点 -->
    <UiDialog
      :open="Boolean(deleteNodeTarget)"
      :title="t('farm.deleteNodeTitle')"
      :ok-label="t('common.remove')"
      :cancel-label="t('common.cancel')"
      danger
      @ok="confirmDeleteNode"
      @cancel="deleteNodeTarget = null"
      @close="deleteNodeTarget = null"
    >
      <p class="dialog-note">{{ t('farm.deleteNodeHint') }}</p>
    </UiDialog>

    <!-- 删除计划 -->
    <UiDialog
      :open="Boolean(deletePlanTarget)"
      :title="t('farm.deletePlanTitle')"
      :ok-label="t('common.remove')"
      :cancel-label="t('common.cancel')"
      danger
      @ok="confirmDeletePlan"
      @cancel="deletePlanTarget = null"
      @close="deletePlanTarget = null"
    >
      <p class="dialog-note">{{ t('farm.deletePlanHint') }}</p>
    </UiDialog>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.notice {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-accent-soft);
  color: var(--c-accent);
  font-size: 0.8rem;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.section-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--c-ink);
}
.tick {
  width: 3px;
  height: 0.95rem;
  border-radius: 1px;
  background: var(--c-accent);
}
.count {
  min-width: 1.5rem;
  padding: 0 0.4rem;
  border-radius: 999px;
  background: var(--c-accent);
  color: var(--c-on-accent);
  font-size: 0.7rem;
  text-align: center;
  line-height: 1.5rem;
}

.today-card,
.week-card,
.settings-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.today-card {
  border-left: 3px solid var(--c-accent);
}
.empty-line {
  margin: 0;
  padding: var(--space-2) 0;
  color: var(--c-ink-faint);
  font-size: 0.82rem;
}
.plans-empty {
  padding: 0;
}

.agenda-list,
.week-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.agenda-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-2);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
}
.agenda-text {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  gap: 0.2rem 0.5rem;
  min-width: 0;
}
.agenda-text strong {
  font-size: 0.95rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.when {
  grid-row: 1 / span 2;
  align-self: center;
  min-width: 4.1rem;
  padding: 0.15rem 0.4rem;
  border-radius: 0.35rem;
  background: var(--c-accent-soft);
  color: var(--c-accent);
  font-size: 0.7rem;
  text-align: center;
  white-space: nowrap;
}
.when.overdue {
  background: var(--c-danger-soft);
  color: var(--c-danger);
}
.meta {
  grid-column: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--c-ink-faint);
  font-size: 0.72rem;
}
.agenda-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  justify-content: flex-end;
}

.week-item {
  display: grid;
  grid-template-columns: 4.3rem minmax(0, 1fr) auto;
  align-items: baseline;
  gap: var(--space-2);
  padding: 0.3rem 0;
  border-bottom: 1px dashed var(--c-line);
  font-size: 0.86rem;
}
.week-item:last-child {
  border-bottom: 0;
}
.week-when {
  color: var(--c-accent);
  font-size: 0.72rem;
  white-space: nowrap;
}
.week-item strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.plans-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.head-ops {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.text-op {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border: 0;
  background: none;
  color: var(--c-ink-soft);
  font-size: 0.76rem;
  cursor: pointer;
  padding: 0.2rem;
  min-height: 1.9rem;
}
.text-op:hover {
  color: var(--c-accent);
}
.text-op:disabled {
  opacity: 0.45;
  cursor: default;
}
.text-op.danger {
  color: var(--c-danger);
}

.creator {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-accent);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.creator-hint {
  margin: 0;
  color: var(--c-ink-soft);
  font-size: 0.78rem;
  line-height: 1.6;
}
.template-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.template-chip {
  min-height: 2.2rem;
  padding: 0 0.75rem;
  border: 1px solid var(--c-line);
  border-radius: 999px;
  background: var(--c-bg);
  color: var(--c-ink);
  font-size: 0.85rem;
  cursor: pointer;
}
.template-chip.active {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.template-source {
  margin: 0;
  color: var(--c-ink-faint);
  font-size: 0.72rem;
  line-height: 1.5;
}
.two-col {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
}
.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
  color: var(--c-ink-soft);
  font-size: 0.78rem;
}
.field input,
.field select,
.field textarea {
  width: 100%;
  min-width: 0;
  min-height: 2.6rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink);
  font-family: var(--font-body);
  font-size: 0.9rem;
}
.field textarea {
  padding: var(--space-2) var(--space-3);
  line-height: 1.6;
  resize: vertical;
}
.field select {
  cursor: pointer;
}
.input-with-voice {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
}
.input-with-voice input {
  flex: 1 1 auto;
}
.textarea-with-voice {
  position: relative;
  display: block;
}
.textarea-with-voice textarea {
  padding-right: 2.7rem;
}
.textarea-with-voice :deep(.voice-btn) {
  position: absolute;
  top: 0.35rem;
  right: 0.35rem;
}
.error {
  margin: 0;
  color: var(--c-danger);
  font-size: 0.78rem;
}
.creator-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

.plan-card {
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  overflow: hidden;
}
.plan-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-3);
  border: 0;
  background: transparent;
  color: var(--c-ink);
  text-align: left;
  cursor: pointer;
}
.plan-head:hover {
  background: var(--c-accent-soft);
}
.plan-title {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}
.plan-title strong {
  font-size: 0.95rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.plan-meta {
  color: var(--c-ink-faint);
  font-size: 0.72rem;
}
.plan-right {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex: 0 0 auto;
}
.plan-done {
  color: var(--c-ok);
  font-size: 0.7rem;
}
.safety-chip {
  padding: 0.1rem 0.4rem;
  border-radius: 0.35rem;
  background: var(--c-surface-2);
  color: var(--c-ink-soft);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
}
.safety-chip.waiting {
  background: var(--c-warn);
  color: var(--c-ink);
}
.safety-chip.ready {
  background: var(--c-ok);
  color: var(--c-on-accent);
}
.plan-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0 var(--space-3) var(--space-3);
}
.plan-ops {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  border-top: 1px solid var(--c-line);
  padding-top: var(--space-2);
}
.node-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.node {
  padding: var(--space-2);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
}
.node.done,
.node.skipped {
  opacity: 0.62;
}
.node.highlight {
  border-color: var(--c-accent);
  box-shadow: 0 0 0 2px var(--c-accent-soft);
}
.node-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.node-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.3rem 0.45rem;
  min-width: 0;
}
.node-date {
  color: var(--c-ink-faint);
  font-size: 0.7rem;
  font-variant-numeric: tabular-nums;
}
.node-title strong {
  font-size: 0.92rem;
  font-weight: 600;
}
.node-status,
.reminder-tag {
  padding: 0.08rem 0.35rem;
  border-radius: 0.3rem;
  background: var(--c-surface-2);
  color: var(--c-ink-faint);
  font-size: 0.66rem;
}
.node-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem;
  justify-content: flex-end;
}
.mini {
  min-height: 1.9rem;
  padding: 0 0.55rem;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
  font-size: 0.72rem;
  cursor: pointer;
}
.mini.primary {
  border-color: var(--c-accent);
  background: var(--c-accent);
  color: var(--c-on-accent);
}
.icon-op {
  width: 1.9rem;
  height: 1.9rem;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
  cursor: pointer;
}
.icon-op.danger {
  color: var(--c-danger);
}
.node-note {
  margin: var(--space-2) 0 0;
  color: var(--c-ink-soft);
  font-size: 0.78rem;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.safety-block {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-top: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px dashed var(--c-line);
  font-size: 0.75rem;
}
.harvest-safety {
  color: var(--c-ink-soft);
}
.safety-label {
  color: var(--c-ink-faint);
}
.safety-text {
  color: var(--c-ink-soft);
  line-height: 1.5;
}
.safety-text.waiting {
  color: var(--c-warn);
}
.safety-text.ready {
  color: var(--c-ok);
}
.add-node {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  align-self: flex-start;
  min-height: 2.1rem;
  padding: 0 var(--space-2);
  border: 1px dashed var(--c-line-strong);
  border-radius: var(--radius-s);
  background: transparent;
  color: var(--c-accent);
  font-size: 0.78rem;
  cursor: pointer;
}

.settings-card {
  gap: var(--space-2);
}
.settings-hint {
  margin: 0;
  color: var(--c-ink-faint);
  font-size: 0.72rem;
  line-height: 1.6;
}
.preset-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.preset {
  min-height: 2.1rem;
  padding: 0 0.6rem;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink-soft);
  font-size: 0.76rem;
  cursor: pointer;
}
.preset.active {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
  color: var(--c-accent);
}
.custom-times {
  max-width: 28rem;
}
.quiet-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  color: var(--c-ink-soft);
  font-size: 0.78rem;
}
.quiet-row input {
  min-height: 2.2rem;
  padding: 0 var(--space-2);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink);
}
.notify-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: var(--space-1);
  border-top: 1px solid var(--c-line);
}
.check {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.84rem;
  color: var(--c-ink);
}
.perm {
  color: var(--c-ink-faint);
  font-size: 0.72rem;
}
.perm.granted {
  color: var(--c-ok);
}
.perm.denied {
  color: var(--c-danger);
}
.notify-actions {
  display: flex;
  gap: var(--space-2);
}
.exact-alarm {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  padding: var(--space-2);
  border: 1px solid var(--c-warn);
  border-radius: var(--radius-s);
  background: var(--c-warn-soft);
  color: var(--c-ink-soft);
  font-size: 0.75rem;
  line-height: 1.5;
}

.dialog-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.dialog-note {
  margin: 0;
}
.safe-preview {
  margin: 0;
  color: var(--c-accent);
  font-size: 0.82rem;
}

@media (min-width: 32rem) {
  .two-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 44rem) {
  .agenda-item {
    padding: var(--space-2) var(--space-3);
  }
  .settings-card,
  .today-card,
  .week-card {
    padding: var(--space-4);
  }
}
@media (max-width: 32rem) {
  .agenda-item {
    align-items: flex-start;
    flex-direction: column;
  }
  .agenda-actions {
    justify-content: flex-start;
  }
  .plan-head {
    align-items: flex-start;
  }
  .plan-right {
    flex-direction: column;
    align-items: flex-end;
    gap: 0.2rem;
  }
  .node-main {
    align-items: flex-start;
    flex-direction: column;
  }
  .node-actions {
    justify-content: flex-start;
  }
  .week-item {
    grid-template-columns: 3.8rem minmax(0, 1fr);
  }
  .week-item .meta {
    display: none;
  }
}
</style>
