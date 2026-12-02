<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import {
  evaluateRow,
  fmtDate,
  fmtDateTime,
  normalizeTime,
  parseShelf,
  todayParts,
} from '../../core/date/shelf';
import { parseBatch, type BatchResult } from '../../core/date/batch';
import type { EvalOptions, RawRow, YMD } from '../../core/date/types';
import { kv, StorageKeys } from '../../platform/storage/kv';
import { pushRecord } from '../../platform/storage/records';
import iconPaste from '../../assets/icons/clipboard-paste.svg';
import EmptyState from '../../ui/components/empty-state.vue';
import StepField from '../../ui/components/step-field.vue';
import DateField from '../../ui/components/date-field.vue';
import UiButton from '../../ui/components/ui-button.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import UiDialog from '../../ui/components/ui-dialog.vue';
import StatusDot from '../../ui/components/status-dot.vue';
import VoiceInputButton from '../../ui/components/voice-input-button.vue';
import { insertAtCursor, restoreCaret } from '../../ui/voice';
import iconMinus from '../../assets/icons/minus.svg';

interface Item {
  id: string;
  name: string;
  mode: 'prod' | 'exp';
  prod: string;
  /** 小时制生产时间，HH:mm；其他单位不存 */
  prodTime?: string;
  shelf?: string;
  exp?: string;
  createdAt: number;
}

interface Row extends Item {
  status: 'safe' | 'near' | 'due' | 'over';
  remain: number;
  prodText: string;
  expText: string;
}

const items = ref<Item[]>(kv.get<Item[]>(StorageKeys.shelfItems, []));
const threshold = ref<string>(kv.get<string>(StorageKeys.shelfOptions, '').toString());

const form = ref({
  name: '',
  prod: '',
  prodTime: '00:00',
  shelf: '',
  exp: '',
  mode: 'prod' as 'prod' | 'exp',
});
const nameInput = ref<HTMLInputElement | null>(null);

function onNameVoice(text: string) {
  const el = nameInput.value;
  const inserted = insertAtCursor(form.value.name, text, el?.selectionStart, el?.selectionEnd);
  form.value.name = inserted.value;
  void nextTick(() => restoreCaret(el, inserted.caret));
}
/** 保质期拆成「数字 + 单位」，内部仍拼成 “21天” 存，兼容旧数据与批量导入 */
const shelfNum = ref('');
const shelfUnit = ref<'hour' | 'day' | 'week' | 'month' | 'year'>('day');
const unitOpen = ref(false);
function openUnit() {
  unitOpen.value = true;
}
function closeUnit() {
  unitOpen.value = false;
}
watch(shelfUnit, (u) => {
  // 只有小时制需要生产时分；切到其他单位时清掉，避免把时间带到按天记录里
  form.value.prodTime = u === 'hour' ? normalizeTime(form.value.prodTime) : '';
});
const SHELF_UNIT_TEXT: Record<'hour' | 'day' | 'week' | 'month' | 'year', string> = {
  hour: '小时',
  day: '天',
  week: '周',
  month: '个月',
  year: '年',
};
const SHELF_UNITS = Object.keys(SHELF_UNIT_TEXT) as ('hour' | 'day' | 'week' | 'month' | 'year')[];
const error = ref('');
const notice = ref('');

const { t, locale } = useI18n();
const voiceLang = computed(() => (locale.value === 'zh-CN' ? 'zh-CN' : 'en-US'));
const today = ref<YMD>(todayParts());

const options = computed<EvalOptions>(() => ({
  thresholdDays: threshold.value === '' ? null : threshold.value,
  includeFirst: false,
  acceptRule: false,
}));

watch(items, (v) => kv.set(StorageKeys.shelfItems, v), { deep: true });
watch(threshold, (v) => kv.set(StorageKeys.shelfOptions, v));

/* ---------------- 批量粘贴 ---------------- */
const showBatch = ref(false);
const batchText = ref('');
const parsed = ref<BatchResult | null>(null);

const existingRows = computed<RawRow[]>(() =>
  items.value.map((i) => ({ name: i.name, mode: i.mode, prod: i.prod, shelf: i.shelf, exp: i.exp })),
);

const batchPreview = computed(() => {
  if (!parsed.value) return null;
  const out: (Row & { line: number })[] = [];
  const bad: { line: number; raw: string; reason: string }[] = parsed.value.issues.map((i) => ({
    line: i.line,
    raw: i.raw,
    reason: t('batch.reason.' + i.reason),
  }));
  for (const r of parsed.value.rows) {
    const check = evaluateRow(r.row, options.value, today.value);
    if (!check.ok) {
      bad.push({
        line: r.line,
        raw: r.raw,
        reason: t('batch.reason.' + (check.reason === 'exp' ? 'exp' : 'shelf')),
      });
      continue;
    }
    out.push({
      id: 'line' + r.line,
      name: r.row.name?.trim() || t('shelf.untitled'),
      mode: r.row.mode,
      prod: r.row.prod,
      shelf: r.row.shelf,
      exp: r.row.exp,
      createdAt: 0,
      status: check.status,
      remain: check.remain,
      prodText: fmtDate(check.prod),
      expText: fmtDate(check.exp),
      line: r.line,
    });
  }
  return { rows: out, bad: bad.sort((a, b) => a.line - b.line) };
});

function toggleBatch() {
  showBatch.value = !showBatch.value;
  if (!showBatch.value) parsed.value = null;
}

function runParse() {
  parsed.value = parseBatch(batchText.value, existingRows.value);
}

function clearBatch() {
  batchText.value = '';
  parsed.value = null;
}

function addBatch() {
  const list = batchPreview.value;
  if (!list || list.rows.length === 0) return;
  const now = Date.now();
  const added: Item[] = list.rows.map((r, i) => ({
    id: String(now + i) + Math.random().toString(16).slice(2, 6),
    name: r.name,
    mode: r.mode,
    prod: r.prod,
    prodTime: r.shelf && parseShelf(r.shelf)?.unit === 'hour' ? '00:00' : undefined,
    shelf: r.shelf,
    exp: r.exp,
    createdAt: now,
  }));
  items.value = [...items.value, ...added];
  pushRecord(t('batch.added', { n: added.length }), 'shelf');
  notice.value = t('batch.added', { n: added.length });
  batchText.value = '';
  parsed.value = null;
  showBatch.value = false;
}

const rows = computed<Row[]>(() => {
  const out: Row[] = [];
  for (const item of items.value) {
    const r = evaluateRow(item, options.value, today.value);
    if (!r.ok) continue;
    out.push({
      ...item,
      status: r.status,
      remain: r.remain,
      prodText: fmtDateTime(r.prod, item.prodTime),
      expText: fmtDate(r.exp),
    });
  }
  return out.sort((a, b) => a.remain - b.remain);
});

const summary = computed(() => {
  const over = rows.value.filter((r) => r.status === 'over').length;
  const due = rows.value.filter((r) => r.status === 'due').length;
  const near = rows.value.filter((r) => r.status === 'near').length;
  return { total: rows.value.length, over, due, near, safe: rows.value.length - over - due - near };
});

function toggleMode() {
  form.value.mode = form.value.mode === 'prod' ? 'exp' : 'prod';
  error.value = '';
}

function add() {
  error.value = '';
  const name = form.value.name.trim() || (locale.value === 'zh-CN' ? '未命名' : 'Untitled');
  form.value.shelf = String(shelfNum.value).trim()
    ? String(shelfNum.value).trim() + SHELF_UNIT_TEXT[shelfUnit.value]
    : '';
  const hourMode = form.value.mode === 'prod' && shelfUnit.value === 'hour';
  const prodTime = hourMode ? normalizeTime(form.value.prodTime) : undefined;
  const draft: Item = {
    id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
    name,
    mode: form.value.mode,
    prod: form.value.prod,
    prodTime,
    shelf: form.value.shelf,
    exp: form.value.exp,
    createdAt: Date.now(),
  };

  const check = evaluateRow(draft, options.value, today.value);
  if (!check.ok) {
    error.value = t('shelf.invalid');
    return;
  }

  // 存进去的日期统一成 YYYY-MM-DD，列表与导出都好看
  draft.prod = fmtDate(check.prod);
  if (check.exp) draft.exp = fmtDate(check.exp);

  items.value = [...items.value, draft];
  form.value.name = '';
  form.value.shelf = '';
  shelfNum.value = '';
  form.value.exp = '';
  form.value.prodTime = shelfUnit.value === 'hour' ? '00:00' : '';

  pushRecord(`${name} · ${fmtDate(check.exp)}`, 'shelf');
}

/* 删除入口：手机右滑露出，桌面悬停露出（需求 -26） */
const openId = ref<string | null>(null);
let touchX = 0;
let touchY = 0;

function onTouchStart(e: TouchEvent) {
  const t = e.touches[0];
  if (!t) return;
  touchX = t.clientX;
  touchY = t.clientY;
}

function onTouchMove(e: TouchEvent, id: string) {
  const t = e.touches[0];
  if (!t) return;
  const dx = t.clientX - touchX;
  const dy = t.clientY - touchY;
  // 横向意图明确才响应，避免和上下滚动抢手势
  if (Math.abs(dx) < 28 || Math.abs(dx) < Math.abs(dy) + 6) return;
  openId.value = dx < 0 ? id : null;
}

/** 点行身只负责收起，误触不会直接删 */
function closeRow(id: string) {
  if (openId.value === id) openId.value = null;
}

function remove(id: string) {
  items.value = items.value.filter((i) => i.id !== id);
}

const pendingRemove = ref<Row | null>(null);

/** 点删除先弹确认，确认后才真删；手机右滑误触也能退回来 */
function askRemove(row: Row) {
  openId.value = null;
  pendingRemove.value = row;
}

function confirmRemove() {
  if (pendingRemove.value) remove(pendingRemove.value.id);
  pendingRemove.value = null;
}

function remainText(r: Row): string {
  if (r.remain === 0) return t('shelf.daysLeft', { n: 0 });
  if (r.remain < 0) return t('shelf.daysOver', { n: Math.abs(r.remain) });
  return t('shelf.daysLeft', { n: r.remain });
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('shelf.title')" />

    <div class="threshold">
      <label>
        <span>{{ t('shelf.threshold') }}</span>
        <StepField v-model="threshold" :min="0" :max="365" :step="1" :aria-label="t('shelf.threshold')" />
        <span>{{ t('shelf.thresholdUnit') }}</span>
      </label>
      <small>{{ t('shelf.thresholdHint') }}</small>
    </div>

    <div class="form">
      <div class="name-row">
        <input
          ref="nameInput"
          v-model="form.name"
          type="text"
          :placeholder="t('shelf.namePlaceholder')"
          :aria-label="t('shelf.name')"
        />
        <VoiceInputButton :lang="voiceLang" @result="onNameVoice" @keyboard="nameInput?.focus()" />
      </div>
      <DateField
        v-model="form.prod"
        :placeholder="t('shelf.prod') + ' 2026-11-20'"
        :aria-label="t('shelf.prod')"
        :with-time="form.mode === 'prod' && shelfUnit === 'hour'"
        :time-value="form.prodTime"
        :time-aria-label="t('shelf.prodTime')"
        @update:time="form.prodTime = $event"
      />
      <div v-if="form.mode === 'prod'" class="shelf-life">
        <input
          v-model="shelfNum"
          type="number"
          inputmode="decimal"
          min="0"
          step="any"
          :placeholder="t('shelf.shelfLifePlaceholder')"
          :aria-label="t('shelf.shelfLife')"
        />
        <div class="unit-select" :class="{ 'is-open': unitOpen }" :data-open="unitOpen">
          <select
            v-model="shelfUnit"
            :aria-label="t('shelf.shelfUnit')"
            @pointerdown="openUnit"
            @focus="openUnit"
            @blur="closeUnit"
            @change="closeUnit"
          >
            <option v-for="u in SHELF_UNITS" :key="u" :value="u">{{ t(`shelf.shelfUnits.${u}`) }}</option>
          </select>
          <UiIcon
            class="unit-select__icon"
            :name="unitOpen ? 'chevron-up' : 'chevron-down'"
            size="1rem"
            aria-hidden="true"
          />
        </div>
      </div>
      <DateField
        v-else
        v-model="form.exp"
        :placeholder="t('shelf.expiry') + ' 2026-12-11'"
        :aria-label="t('shelf.expiry')"
      />
      <div class="actions">
        <UiButton @click="toggleMode">
          {{ form.mode === 'prod' ? t('shelf.modeExpiry') : t('shelf.modeProd') }}
        </UiButton>
        <UiButton variant="primary" @click="add">{{ t('shelf.add') }}</UiButton>
      </div>
      <p v-if="error" class="error">{{ error }}</p>
    </div>

    <div class="batch">
      <button class="batch-toggle" type="button" :aria-expanded="showBatch" @click="toggleBatch">
        <img class="bicon" :src="showBatch ? iconMinus : iconPaste" alt="" />
        {{ t('batch.toggle') }}
      </button>

      <div v-if="showBatch" class="batch-body">
        <textarea
          v-model="batchText"
          rows="4"
          :placeholder="t('batch.hint')"
          :aria-label="t('batch.toggle')"
        />
        <div class="batch-ops">
          <button class="rx batch-clear" type="button" @click="clearBatch">
            <UiIcon name="x" size="0.9rem" />{{ t('batch.clear') }}
          </button>
          <button class="rx primary" type="button" :disabled="!batchText.trim()" @click="runParse">
            {{ t('batch.parse') }}
          </button>
        </div>

        <template v-if="batchPreview">
          <p class="batch-count">
            {{ t('batch.count', { n: batchPreview.rows.length }) }}
            <em v-if="batchPreview.bad.length"
              >· {{ t('batch.badCount', { n: batchPreview.bad.length }) }}</em
            >
          </p>

          <ul v-if="batchPreview.rows.length" class="batch-list">
            <li v-for="r in batchPreview.rows" :key="r.id" :class="r.status">
              <span class="bname">{{ r.name }}</span>
              <span class="bmeta">{{ r.expText }} · {{ remainText(r) }}</span>
            </li>
          </ul>

          <ul v-if="batchPreview.bad.length" class="batch-bad">
            <li v-for="b in batchPreview.bad" :key="b.line">
              <span class="bline">{{ t('batch.line', { n: b.line }) }}</span>
              <span class="bwhy">{{ b.reason }}</span>
              <code>{{ b.raw }}</code>
            </li>
          </ul>

          <UiButton
            class="wide"
            variant="primary"
            :disabled="batchPreview.rows.length === 0"
            @click="addBatch"
          >
            {{ t('batch.add', { n: batchPreview.rows.length }) }}
          </UiButton>
        </template>
      </div>
    </div>

    <p v-if="notice" class="notice">{{ notice }}</p>

    <div v-if="rows.length" class="summary" role="status">
      <span class="sum-total">{{ t('shelf.summaryTotal', { n: summary.total }) }}</span>
      <span class="sum-part safe"
        ><i aria-hidden="true" />{{ t('shelf.status.safe') }} <b>{{ summary.safe }}</b></span
      >
      <span v-if="threshold !== ''" class="sum-part near"
        ><i aria-hidden="true" />{{ t('shelf.status.near') }} <b>{{ summary.near }}</b></span
      >
      <span class="sum-part due"
        ><i aria-hidden="true" />{{ t('shelf.status.due') }} <b>{{ summary.due }}</b></span
      >
      <span class="sum-part over"
        ><i aria-hidden="true" />{{ t('shelf.status.over') }} <b>{{ summary.over }}</b></span
      >
    </div>
    <p v-if="rows.length && threshold === ''" class="summary-note">{{ t('shelf.summaryNoThreshold') }}</p>

    <div v-if="rows.length" class="table">
      <div class="thead" aria-hidden="true">
        <span class="col-name">{{ t('shelf.name') }}</span>
        <span class="col-prod">{{ t('shelf.prod') }}</span>
        <span class="col-exp">{{ t('shelf.expireAt') }}</span>
        <span class="col-remain">{{ t('shelf.remain') }}</span>
        <span class="col-badge">{{ t('shelf.statusLabel') }}</span>
      </div>
      <div
        v-for="r in rows"
        :key="r.id"
        class="tr"
        :class="[r.status, { 'is-open': openId === r.id }]"
        @touchstart.passive="onTouchStart"
        @touchmove.passive="onTouchMove($event, r.id)"
        @click="closeRow(r.id)"
      >
        <span class="col-name name">
          <span class="name-main">{{ r.name }}</span>
        </span>
        <span class="col-prod exp">{{ r.prodText }}</span>
        <span class="col-exp exp">{{ r.expText }}</span>
        <span class="col-remain remain">{{ remainText(r) }}</span>
        <span class="col-badge badge">
          <StatusDot :status="r.status" :label="t('shelf.status.' + r.status)" />
        </span>
        <span class="prod-mobile">{{ t('shelf.prod') }} {{ r.prodText }}</span>
        <button class="del" type="button" :aria-label="t('common.remove')" @click.stop="askRemove(r)">
          <UiIcon name="trash" size="1rem" />
        </button>
      </div>
    </div>

    <EmptyState v-else :text="t('shelf.empty')" />

    <UiDialog
      :open="Boolean(pendingRemove)"
      :title="t('shelf.deleteTitle')"
      :ok-label="t('common.remove')"
      :cancel-label="t('common.cancel')"
      danger
      @ok="confirmRemove"
      @cancel="pendingRemove = null"
      @close="pendingRemove = null"
    >
      <p class="del-note">{{ t('shelf.deleteHint', { name: pendingRemove?.name ?? '' }) }}</p>
    </UiDialog>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.threshold {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface-2);
}
.threshold label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: 0.9rem;
}

.threshold small {
  font-size: 0.72rem;
  color: var(--c-ink-faint);
}

.form {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  /* 单列：minmax(0,1fr) 让列宽跟着容器走，不被输入框的固有宽度撑开 */
  grid-template-columns: minmax(0, 1fr);
}
.form input {
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  font-size: 0.95rem;
}
.name-row {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
}
.name-row input {
  flex: 1 1 auto;
}
/* 保质期：数字输入 + 单位下拉，两个控件拼成一行 */
.shelf-life {
  display: grid;
  grid-template-columns: minmax(5.5rem, 1fr) minmax(6.5rem, 7.5rem);
  gap: var(--space-2);
  min-width: 0;
}
/* 单位下拉：去掉系统贴边箭头，右侧留 12px 给自定义 chevron */
.unit-select {
  position: relative;
  display: flex;
  min-width: 0;
}
.shelf-life select {
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0 2.25rem 0 var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink);
  font-size: 0.95rem;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}
.unit-select__icon {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  z-index: 1;
  transform: translateY(-50%);
  color: var(--c-ink-soft);
  pointer-events: none;
  transition: color 140ms ease;
}
.unit-select.is-open .unit-select__icon {
  color: var(--c-accent);
}
.actions {
  display: flex;
  gap: var(--space-2);
  min-width: 0;
}
/* 两个按钮等分一行，交给组件只管外观 */
.actions :deep(.ui-button) {
  flex: 1;
  min-width: 0;
  height: 2.75rem;
}
.error {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-danger);
}

/* 批量粘贴：默认折叠，只留一行按钮，不占手机竖屏 */
.batch {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.batch-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  align-self: flex-start;
  min-height: 2.5rem;
  padding: 0 var(--space-3);
  border: 1px dashed var(--c-line-strong);
  border-radius: var(--radius-s);
  background: transparent;
  color: var(--c-ink-soft);
  font-size: 0.85rem;
  cursor: pointer;
}
.batch-toggle span {
  color: var(--c-accent);
  font-weight: 700;
}
.batch-toggle .bicon {
  width: 0.95rem;
  height: 0.95rem;
  display: block;
  opacity: 0.85;
}

.batch-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.batch-body textarea {
  min-height: 7rem;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  font-size: 0.85rem;
  line-height: 1.7;
  resize: vertical;
  font-family: var(--font-ui);
}
.batch-ops {
  display: flex;
  gap: var(--space-2);
  justify-content: flex-end;
}
.batch-clear {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.rx {
  min-height: 2.25rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink);
  font-size: 0.85rem;
  cursor: pointer;
}
.wide {
  width: 100%;
  height: 2.5rem;
}

.batch-count {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ink-soft);
}
.batch-count em {
  font-style: normal;
  color: var(--c-danger);
}

.batch-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  overflow: hidden;
}
.batch-list li {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  align-items: baseline;
  padding: var(--space-2) var(--space-3);
  border-left: 3px solid var(--c-ok);
  font-size: 0.85rem;
}
.batch-list li + li {
  border-top: 1px solid var(--c-line);
}
.batch-list li.near {
  border-left-color: var(--c-warn);
}
.batch-list li.due {
  border-left-color: var(--c-due);
}
.batch-list li.over {
  border-left-color: var(--c-danger);
}
.bname {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bmeta {
  color: var(--c-ink-soft);
  font-size: 0.8rem;
  flex: 0 0 auto;
}

.batch-bad {
  list-style: none;
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--c-danger);
  border-radius: var(--radius-s);
  background: color-mix(in srgb, var(--c-danger) 6%, var(--c-surface));
}
.batch-bad li {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: baseline;
  padding: var(--space-1) 0;
  font-size: 0.78rem;
}
.bline {
  color: var(--c-danger);
  font-weight: 600;
}
.bwhy {
  color: var(--c-danger);
}
.batch-bad code {
  font-family: var(--font-ui);
  color: var(--c-ink-soft);
  word-break: break-all;
}

.notice {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ok);
}

.summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
  margin: 0;
  font-size: 0.78rem;
  color: var(--c-ink-soft);
}
.sum-total {
  margin-right: 0.15rem;
  font-weight: 600;
  color: var(--c-ink);
}
.sum-part {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
  min-height: 1.55rem;
  padding: 0 0.5rem;
  border: 1px solid var(--c-line);
  border-radius: 999px;
  background: var(--c-surface);
  line-height: 1.2;
}
.sum-part i {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: var(--c-ink-faint);
}
.sum-part b {
  font-weight: 600;
  color: var(--c-ink);
  font-variant-numeric: tabular-nums;
}
.sum-part.safe i {
  background: var(--c-ok);
}
.sum-part.near i {
  background: var(--c-warn);
}
.sum-part.due i {
  background: var(--c-due);
}
.sum-part.over i {
  background: var(--c-danger);
}
.summary-note {
  margin: 0;
  font-size: 0.73rem;
  line-height: 1.55;
  color: var(--c-ink-faint);
}
.del-note {
  margin: 0;
}

/* 商品记录表：一行一条，五列（-25）。窄屏隐藏「生产日期」，其余列都保留 */
.table {
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  overflow: hidden;
  background: var(--c-surface);
}

.thead,
.tr {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) 5.2rem 3rem 4.5rem;
  gap: var(--space-2);
  padding: 0.45rem var(--space-3);
}

.thead {
  font-size: 0.72rem;
  color: var(--c-ink-faint);
  background: var(--c-surface-2);
  border-bottom: 1px solid var(--c-line);
  white-space: nowrap;
}
.thead .col-prod,
.tr .col-prod {
  display: none;
}

.tr {
  position: relative;
  overflow: hidden;
  border-bottom: 1px solid var(--c-line);
  min-height: 2.6rem;
}
.tr:last-child {
  border-bottom: 0;
}
.tr.near {
  background: color-mix(in srgb, var(--c-warn) 5%, transparent);
}
.tr.due {
  background: color-mix(in srgb, var(--c-due) 7%, transparent);
}
.tr.over {
  background: color-mix(in srgb, var(--c-danger) 6%, transparent);
}

.col-name {
  min-width: 0;
  font-size: 0.92rem;
}
.name-main {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* 手机端把生产日期补在记录下方；桌面端仍用独立列 */
.prod-mobile {
  display: block;
  grid-column: 1 / -1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 0.7rem;
  line-height: 1.35;
  color: var(--c-ink-faint);
  font-variant-numeric: tabular-nums;
}
.col-prod,
.col-exp,
.col-remain {
  font-size: 0.76rem;
  color: var(--c-ink-soft);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.col-remain {
  text-align: right;
}
.col-badge {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.28rem;
  white-space: nowrap;
}

/* 状态圆点已收进 StatusDot 组件，这里只留列宽容器（-25 / 组件第一批） */
.badge {
  font-size: 0.72rem;
  color: var(--c-ink-soft);
}

/* 删除按钮平时藏起来，手机右滑或桌面悬停才滑进来，不占列表宽度（-26） */
.del {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 3.1rem;
  border: 0;
  border-left: 1px solid var(--c-line);
  background: var(--c-danger-soft);
  display: grid;
  place-items: center;
  color: var(--c-danger);
  cursor: pointer;
  padding: 0;
  transform: translateX(100%);
  pointer-events: none;
  visibility: hidden;
  transition:
    transform 180ms ease,
    visibility 0s linear 180ms,
    background 140ms ease,
    color 140ms ease;
  box-shadow: -10px 0 14px -12px rgba(50, 42, 34, 0.45);
}
.del:hover,
.del:focus-visible {
  background: var(--c-danger);
  color: var(--c-on-accent);
}

.tr.is-open .del {
  transform: none;
  pointer-events: auto;
  visibility: visible;
  transition:
    transform 180ms ease,
    visibility 0s;
}

/* 删除层滑进来时把内容整体让出它的宽度，别把「状态」那列压在下面 */
.tr.is-open {
  padding-right: calc(var(--space-3) + 3.1rem);
}

/* 桌面（有精确指针）用悬停；触屏不会命中这条 */
@media (hover: hover) and (pointer: fine) {
  .tr {
    transition: padding-right 180ms ease;
  }
  .tr:hover {
    padding-right: calc(var(--space-3) + 3.1rem);
  }
  .tr:hover .del {
    transform: none;
    pointer-events: auto;
    visibility: visible;
    transition:
      transform 180ms ease,
      visibility 0s;
  }
}

@media (min-width: 44rem) {
  .form {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .form .actions {
    grid-column: span 2;
  }

  .thead,
  .tr {
    grid-template-columns: minmax(0, 1fr) 9rem 6rem 4.6rem 4.2rem;
  }
  .thead .col-prod,
  .tr .col-prod {
    display: inline;
  }
  .prod-mobile {
    display: none;
  }
  .col-prod,
  .col-exp,
  .col-remain,
  .badge {
    font-size: 0.8rem;
  }
}
/* 顶栏（手机）与侧栏头部（桌面）都已显示页名，页内不再重复大标题 */
</style>
