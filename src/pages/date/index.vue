<script setup lang="ts">
/**
 * 日期换算：两个日期差多少天/周/自然年月/工作日，以及按天/周/月/年加减。
 * 全部本地计算，不联网、不写记录；和商品日期共用同一套日期内核。
 */
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHead from '../../ui/components/page-head.vue';
import UiCard from '../../ui/components/ui-card.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import DateField from '../../ui/components/date-field.vue';
import { addDate, dateDiff, weekdayOf, type AddUnit } from '../../core/date/calc';
import { fmtDate, parseDate, todayParts } from '../../core/date/shelf';

const { t } = useI18n();

const today = fmtDate(todayParts());
const start = ref(today);
const end = ref(today);
const base = ref(today);
const amount = ref('30');
const unit = ref<AddUnit>('day');

const UNITS: AddUnit[] = ['day', 'week', 'month', 'year'];

const diff = computed(() => {
  const a = parseDate(start.value);
  const b = parseDate(end.value);
  if (!a || !b) return null;
  return dateDiff(a, b);
});

const added = computed(() => {
  const b = parseDate(base.value);
  const n = Number(amount.value);
  if (!b || !Number.isFinite(n)) return null;
  return addDate(b, n, unit.value);
});

const addedWeek = computed(() => {
  if (!added.value) return '';
  return t(`date.weekday${weekdayOf(added.value)}`);
});

const swapped = computed(() => {
  if (!diff.value) return false;
  const a = parseDate(start.value);
  const b = parseDate(end.value);
  return !!a && !!b && diff.value.reversed;
});

function swap() {
  const tmp = start.value;
  start.value = end.value;
  end.value = tmp;
}
</script>

<template>
  <section class="page">
    <PageHead :title="t('date.title')" :subtitle="t('date.subtitle')" />

    <UiCard>
      <h2 class="card-title">{{ t('date.diffTitle') }}</h2>
      <div class="date-row">
        <label>
          <span>{{ t('date.start') }}</span>
          <DateField v-model="start" :aria-label="t('date.start')" />
        </label>
        <button class="swap" type="button" :aria-label="t('date.swap')" @click="swap">
          <UiIcon name="arrow-left-right" size="1rem" />
        </button>
        <label>
          <span>{{ t('date.end') }}</span>
          <DateField v-model="end" :aria-label="t('date.end')" />
        </label>
      </div>

      <div v-if="diff" class="diff-result">
        <div class="big">
          <strong>{{ diff.totalDays }}</strong>
          <span>{{ t('date.days') }}</span>
        </div>
        <p v-if="swapped" class="note">{{ t('date.reversed') }}</p>
        <p v-else class="note">{{ t('date.equalHint') }}</p>
        <dl class="rows">
          <div>
            <dt>{{ t('date.weekBreak') }}</dt>
            <dd>{{ t('date.weekValue', { w: diff.weeks, d: diff.restDays }) }}</dd>
          </div>
          <div>
            <dt>{{ t('date.calendarBreak') }}</dt>
            <dd>{{ t('date.calendarValue', { y: diff.years, m: diff.months, d: diff.days }) }}</dd>
          </div>
          <div>
            <dt>{{ t('date.workdays') }}</dt>
            <dd>{{ t('date.workdaysValue', { n: diff.workdays }) }}</dd>
          </div>
        </dl>
        <p class="hint">{{ t('date.workdaysHint') }}</p>
      </div>
      <p v-else class="error">{{ t('date.invalid') }}</p>
    </UiCard>

    <UiCard>
      <h2 class="card-title">{{ t('date.addTitle') }}</h2>
      <div class="add-grid">
        <label>
          <span>{{ t('date.base') }}</span>
          <DateField v-model="base" :aria-label="t('date.base')" />
        </label>
        <label>
          <span>{{ t('date.amount') }}</span>
          <input v-model="amount" type="number" inputmode="numeric" step="1" />
        </label>
        <label>
          <span>{{ t('date.unit') }}</span>
          <select v-model="unit">
            <option v-for="u in UNITS" :key="u" :value="u">{{ t(`date.units.${u}`) }}</option>
          </select>
        </label>
      </div>

      <div v-if="added" class="add-result">
        <span class="muted">{{ t('date.result') }}</span>
        <strong>{{ fmtDate(added) }}</strong>
        <em v-if="addedWeek">{{ addedWeek }}</em>
      </div>
      <p v-else class="error">{{ t('date.invalid') }}</p>
      <p class="hint">{{ t('date.monthHint') }}</p>
    </UiCard>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
}
.card-title {
  margin: 0 0 var(--space-3);
  font-size: 1rem;
  color: var(--c-ink);
}
.date-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: end;
  gap: var(--space-2);
}
.date-row label,
.add-grid label {
  display: grid;
  gap: 0.3rem;
  min-width: 0;
  font-size: 0.82rem;
  color: var(--c-ink-soft);
}
.date-row input,
.add-grid input,
.add-grid select {
  width: 100%;
  min-width: 0;
  min-height: 2.5rem;
  padding: 0 var(--space-2);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink);
  font-size: 0.9rem;
}
.swap {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  margin-bottom: 0;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
}
.swap:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
}
.diff-result {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-3);
}
.big {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  color: var(--c-accent);
}
.big strong {
  font-size: 2.2rem;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.big span {
  font-size: 0.95rem;
}
.note {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ink-soft);
}
.rows {
  display: grid;
  gap: 0.45rem;
  margin: 0;
  padding-top: var(--space-3);
  border-top: 1px dashed var(--c-line);
}
.rows div {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: 0.86rem;
}
.rows dt {
  color: var(--c-ink-soft);
}
.rows dd {
  margin: 0;
  text-align: right;
  color: var(--c-ink);
  font-variant-numeric: tabular-nums;
}
.add-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr 1fr;
  gap: var(--space-2);
}
.add-result {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin-top: var(--space-4);
  padding: var(--space-3);
  border-radius: var(--radius-s);
  background: var(--c-surface-2);
}
.add-result strong {
  font-size: 1.25rem;
  color: var(--c-accent);
  font-variant-numeric: tabular-nums;
}
.add-result em {
  font-style: normal;
  font-size: 0.85rem;
  color: var(--c-ink-soft);
}
.hint,
.error {
  margin: var(--space-2) 0 0;
  font-size: 0.78rem;
  line-height: 1.6;
  color: var(--c-ink-soft);
}
.error {
  color: var(--c-danger);
}
.muted {
  color: var(--c-ink-soft);
  font-size: 0.82rem;
}
@media (max-width: 30rem) {
  .date-row {
    grid-template-columns: 1fr;
  }
  .swap {
    justify-self: center;
  }
  .add-grid {
    grid-template-columns: 1fr 1fr;
  }
  .add-grid label:first-child {
    grid-column: 1 / -1;
  }
}
</style>
