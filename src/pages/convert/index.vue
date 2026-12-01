<script setup lang="ts">
/**
 * 单位换算：重量 / 长度 / 面积 / 体积容量 / 日期与时间 / 速度 / 电量 / 单价 / 数字 / 货币。
 * 输入即出结果，不写库；日期与时间分类里可切「时长换算」和「日期计算」。
 * 货币只读本地缓存/内置参考值，不在这里联网；更新统一去设置页。
 */
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import PageHead from '../../ui/components/page-head.vue';
import StepField from '../../ui/components/step-field.vue';
import UiCard from '../../ui/components/ui-card.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import DateCalculator from '../../ui/components/date-calculator.vue';
import {
  CURRENCY_CODES,
  convertAll,
  fmt,
  fmtNumber,
  parseNumber,
  stepOf,
  unitSymbol,
  unitsFor,
  type Category,
} from '../../core/convert';
import { checkRange } from '../../core/convert/range';
import { describeInteger } from '../../core/number/chinese';
import { fmtRateTime, ratesFresh, readRates, type RateSet } from '../../platform/rates';
import { pushRecord } from '../../platform/storage/records';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const CATS: Category[] = [
  'weight',
  'length',
  'area',
  'volume',
  'datetime',
  'speed',
  'electricity',
  'price',
  'number',
  'currency',
];

function isCategory(value: string): value is Category {
  return (CATS as string[]).includes(value);
}

function initialCat(): Category {
  const q = String(route.query.cat ?? '');
  return isCategory(q) ? q : 'weight';
}

const cat = ref<Category>(initialCat());
const dateMode = ref<'duration' | 'date'>('duration');
const raw = ref('1');
const confirmed = ref(false);
const dismissed = ref(false);
const from = ref<Record<Category, string>>({
  weight: 'jin',
  length: 'chi',
  area: 'mu',
  volume: 'l',
  datetime: 'hour',
  speed: 'kmh',
  electricity: 'kwh',
  price: 'jin',
  number: 'n_ge',
  currency: 'CNY',
});

/** 只读本地值：不在这里发起网络请求 */
const rates = ref<RateSet>(readRates());
const rateMap = computed(() => rates.value.rates);

const hasInput = computed(() => raw.value.trim() !== '');
const numberInfo = computed(() => (cat.value === 'number' ? describeInteger(raw.value) : null));
const value = computed(() => {
  if (cat.value === 'number') {
    const info = numberInfo.value;
    return info ? Number(info.value) : null;
  }
  return parseNumber(raw.value);
});

const units = computed(() => (cat.value === 'currency' ? [] : unitsFor(cat.value, rateMap.value)));
const fromKey = computed(() => from.value[cat.value]);
const step = computed(() => stepOf(cat.value, fromKey.value, rateMap.value));

const range = computed(() => {
  if (value.value === null) return null;
  return checkRange(cat.value, value.value, fromKey.value, rateMap.value);
});
const warn = computed(() => range.value?.level === 'warn' && !confirmed.value && !dismissed.value);
const blocked = computed(() => range.value?.level === 'blocked');
const numberInvalid = computed(() => cat.value === 'number' && hasInput.value && numberInfo.value === null);

const rows = computed(() => {
  if (cat.value === 'datetime' && dateMode.value === 'date') return null;
  if (value.value === null || warn.value || blocked.value || dismissed.value) return null;
  return convertAll(value.value, cat.value, fromKey.value, rateMap.value);
});

const showError = computed(
  () => hasInput.value && !warn.value && !blocked.value && !dismissed.value && value.value === null,
);

function pickCat(c: Category) {
  if (c === cat.value) return;
  cat.value = c;
  dateMode.value = 'duration';
  confirmed.value = false;
  dismissed.value = false;
  void router.replace({ name: 'convert', query: { cat: c } });
}

function pickUnit(key: string) {
  from.value = { ...from.value, [cat.value]: key };
  confirmed.value = false;
  dismissed.value = false;
}

function pickDateMode(mode: 'duration' | 'date') {
  dateMode.value = mode;
  confirmed.value = false;
  dismissed.value = false;
}

function confirmRange() {
  confirmed.value = true;
}

function cancelRange() {
  dismissed.value = true;
}

/** 单位显示统一为「中文名 (符号)」；市制单位符号就是中文时自动去重 */
function unitText(key: string): string {
  const name = t('convert.unit.' + key);
  const symbol = unitSymbol(cat.value, key, rateMap.value);
  return symbol && symbol !== name ? `${name} (${symbol})` : name;
}

/** 单价类标签写成「元/斤」，其余类别就是单位本身 */
function labelOf(key: string): string {
  return cat.value === 'price' ? t('convert.perUnit', { unit: unitText(key) }) : unitText(key);
}

function valueText(n: number): string {
  return cat.value === 'number' ? fmtNumber(n) : fmt(n);
}

const rangeLimitText = computed(() => {
  const r = range.value;
  if (!r || r.level !== 'warn') return '';
  return `${t('convert.rangeSoft', {
    value: fmtNumber(r.softInUnit),
    unit: labelOf(fromKey.value),
  })} · ${t('convert.rangeHard', {
    value: fmtNumber(r.hardInUnit),
    unit: labelOf(fromKey.value),
  })}`;
});

/** 换算动一下就往操作记录里留一条，连点加减不会刷屏 */
let recordTimer: number | undefined;
watch([raw, fromKey, cat, dateMode], () => {
  confirmed.value = false;
  dismissed.value = false;
  window.clearTimeout(recordTimer);
  recordTimer = window.setTimeout(() => {
    if (value.value === null || warn.value || blocked.value) return;
    const text = t('records.convertText', { v: raw.value, u: labelOf(fromKey.value) });
    pushRecord(text, 'convert');
  }, 1200);
});

const rateSourceText = computed(() => {
  const r = rates.value;
  // 没有成功更新过时，时间行已经写明“未联网，使用内置参考汇率”，
  // 来源行再写一遍会重复；等有缓存或联网时间后再显示来源。
  if (!r.at) return '';
  if (r.source === 'online') return t('convert.rateOnline');
  if (r.source === 'cache') return ratesFresh(r) ? t('convert.rateCache') : t('convert.rateStale');
  return t('convert.rateFallback');
});

const rateTimeText = computed(() =>
  rates.value.at ? t('convert.rateAt', { time: fmtRateTime(rates.value.at) }) : t('convert.rateFallback'),
);
</script>

<template>
  <section class="page">
    <PageHead :title="t('convert.title')" />

    <div class="tabs" role="tablist">
      <button
        v-for="c in CATS"
        :key="c"
        type="button"
        role="tab"
        :aria-selected="cat === c"
        :class="{ on: cat === c }"
        @click="pickCat(c)"
      >
        {{ t('convert.categories.' + c) }}
      </button>
    </div>

    <div v-if="cat === 'datetime'" class="mode-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        :aria-selected="dateMode === 'duration'"
        :class="{ on: dateMode === 'duration' }"
        @click="pickDateMode('duration')"
      >
        {{ t('convert.datetimeDuration') }}
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="dateMode === 'date'"
        :class="{ on: dateMode === 'date' }"
        @click="pickDateMode('date')"
      >
        {{ t('convert.datetimeDate') }}
      </button>
    </div>

    <DateCalculator v-if="cat === 'datetime' && dateMode === 'date'" />

    <template v-else>
      <div v-if="cat === 'number' && numberInfo" class="number-banner">
        <strong>{{ t('convert.numberDigits', { n: numberInfo.digits }) }}</strong>
        <span>{{ t('convert.numberHighest', { place: numberInfo.highest }) }}</span>
        <span>{{ t('convert.numberReading', { text: numberInfo.reading }) }}</span>
      </div>

      <UiCard class="panel" size="sm">
        <div class="amount">
          <span class="lbl">{{ t('convert.amount') }}</span>
          <StepField
            v-model="raw"
            class="amount-step"
            :step="step"
            :min="0"
            :aria-label="t('convert.amount')"
            :placeholder="t('convert.amountHint')"
          />
          <em>{{ labelOf(fromKey) }}</em>
        </div>

        <div v-if="cat !== 'currency'" class="units" role="group" :aria-label="t('convert.from')">
          <button
            v-for="u in units"
            :key="u.key"
            type="button"
            :class="{ on: fromKey === u.key }"
            @click="pickUnit(u.key)"
          >
            {{ labelOf(u.key) }}
          </button>
        </div>
        <div v-else class="currency-pick">
          <label>
            <span>{{ t('convert.from') }}</span>
            <select
              :value="fromKey"
              :aria-label="t('convert.from')"
              @change="pickUnit(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="code in CURRENCY_CODES" :key="code" :value="code">
                {{ unitText(code) }}
              </option>
            </select>
          </label>
        </div>

        <p class="step-hint">{{ t('convert.stepHint', { step: fmt(step) }) }}</p>
        <p v-if="cat === 'datetime'" class="step-hint">{{ t('convert.durationHint') }}</p>

        <div v-if="cat === 'currency'" class="rate-bar">
          <div class="rate-time">
            <UiIcon name="globe" size="0.9rem" />
            <div class="rate-copy">
              <span class="rate-date">{{ rateTimeText }}</span>
              <em v-if="rateSourceText">{{ rateSourceText }}</em>
            </div>
          </div>
          <button class="rate-refresh" type="button" @click="router.push({ name: 'network' })">
            {{ t('convert.rateManage') }}
          </button>
        </div>
      </UiCard>

      <div v-if="warn" class="range-box" role="alert">
        <p>{{ t('convert.rangeWarn') }}</p>
        <p class="range-limit">{{ rangeLimitText }}</p>
        <div class="range-actions">
          <button class="range-ok" type="button" @click="confirmRange">
            {{ t('convert.rangeContinue') }}
          </button>
          <button type="button" @click="cancelRange">{{ t('convert.rangeBack') }}</button>
        </div>
      </div>
      <p v-else-if="blocked" class="range-box blocked" role="alert">{{ t('convert.rangeBlocked') }}</p>

      <div v-if="rows" class="result-box">
        <p class="result-head">
          <span class="lead">{{ t('convert.asFollows') }}</span>
          <span class="seed">{{ raw }} {{ labelOf(fromKey) }}</span>
        </p>
        <div class="result">
          <div v-for="r in rows" :key="r.key" class="rline" :class="{ src: r.key === fromKey }">
            <strong>{{ valueText(r.value) }}</strong>
            <span class="rname">{{ labelOf(r.key) }}</span>
          </div>
        </div>
        <p v-if="cat === 'price'" class="price-note">{{ t('convert.priceNote') }}</p>
        <p v-if="cat === 'currency'" class="price-note">{{ t('convert.rateNote') }}</p>
      </div>
      <p v-else-if="showError || numberInvalid" class="empty">
        {{ numberInvalid ? t('convert.numberInvalid') : t('convert.invalid') }}
      </p>
      <p v-else-if="dismissed" class="empty">{{ t('convert.rangeEdit') }}</p>
    </template>

    <p class="disclaimer">{{ t('convert.disclaimer') }}</p>
    <p class="hint">{{ t('convert.hint') }}</p>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* 分类：手机两列，桌面按可用宽度自动铺开；10 类刚好两列五行 */
.tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-2);
}
.tabs button {
  min-height: 2.5rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink-soft);
  font-size: 0.9rem;
  cursor: pointer;
}
.tabs button.on {
  border-color: var(--c-accent);
  background: var(--c-accent);
  color: var(--c-on-accent);
}
/* 分类数为奇数时最后一张撑满一行，不留半格 */
.tabs button:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.mode-tabs {
  display: flex;
  gap: var(--space-2);
}
.mode-tabs button {
  flex: 1 1 0;
  min-height: 2.4rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface-2);
  color: var(--c-ink-soft);
  font-size: 0.85rem;
  cursor: pointer;
}
.mode-tabs button.on {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
  color: var(--c-accent);
}

/* 外框交给 UiCard，这里只管内部排版 */
.panel {
  gap: var(--space-3);
}

.amount {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.amount .lbl {
  font-size: 0.9rem;
  color: var(--c-ink-soft);
  flex: 0 0 auto;
}
.amount-step {
  flex: 1 1 auto;
  min-width: 0;
}
.amount-step :deep(input) {
  font-size: 1.05rem;
  font-variant-numeric: tabular-nums;
}
.amount em {
  font-style: normal;
  font-size: 0.85rem;
  color: var(--c-accent);
  flex: 0 0 auto;
  min-width: 2.5rem;
  max-width: 9rem;
  white-space: nowrap;
  text-align: right;
}

.units {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.units button {
  min-height: 2.25rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: 999px;
  background: var(--c-surface-2);
  color: var(--c-ink-soft);
  font-size: 0.82rem;
  cursor: pointer;
}
.units button.on {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
  color: var(--c-accent);
}

/* 货币币种多，用下拉比一排 chip 更省纵向空间，也更容易键盘操作 */
.currency-pick label {
  display: flex;
  align-items: center;
  width: 100%;
  gap: var(--space-2);
  font-size: 0.9rem;
  color: var(--c-ink-soft);
}
.currency-pick select {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 2.5rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink);
  font-size: 0.9rem;
}

.step-hint {
  margin: 0;
  font-size: 0.72rem;
  color: var(--c-ink-faint);
}

.number-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.8rem;
  padding: var(--space-3);
  border: 1px solid var(--c-accent);
  border-radius: var(--radius-s);
  background: var(--c-accent-soft);
  font-size: 0.82rem;
  color: var(--c-ink-soft);
}
.number-banner strong {
  color: var(--c-accent);
  font-size: 0.9rem;
}

.range-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--c-warn);
  border-radius: var(--radius-s);
  background: var(--c-warn-soft);
  font-size: 0.82rem;
  line-height: 1.7;
  color: var(--c-ink-soft);
}
.range-box p {
  margin: 0;
}
.range-box.blocked {
  border-color: var(--c-danger);
  background: var(--c-surface-2);
  color: var(--c-danger);
}
.range-limit {
  font-size: 0.74rem;
  color: var(--c-ink-faint);
}
.range-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.range-actions button {
  min-height: 2.35rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-ink);
  font-size: 0.82rem;
  cursor: pointer;
}
.range-actions .range-ok {
  border-color: var(--c-accent);
  background: var(--c-accent);
  color: var(--c-on-accent);
}

.rate-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px dashed var(--c-line);
}
.rate-time {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.72rem;
  color: var(--c-ink-faint);
}
.rate-copy {
  display: flex;
  flex-direction: column;
  gap: 0.08rem;
  min-width: 0;
}
.rate-date {
  white-space: nowrap;
}
.rate-time em {
  font-style: normal;
  line-height: 1.35;
  color: var(--c-ink-soft);
}
.rate-refresh {
  flex: 0 0 auto;
  padding: 0.28rem 0.6rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-accent);
  font-size: 0.72rem;
  cursor: pointer;
}
.rate-refresh:disabled {
  color: var(--c-ink-faint);
  cursor: default;
}

.result-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.result-head {
  margin: 0;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
  flex-wrap: wrap;
}
.result-head .lead {
  font-size: 0.78rem;
  color: var(--c-ink-faint);
}
.result-head .seed {
  font-size: 0.9rem;
  color: var(--c-accent);
  font-variant-numeric: tabular-nums;
}

.result {
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  overflow: hidden;
}
.rline {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  padding: 0.5rem var(--space-4);
}
.rline + .rline {
  border-top: 1px solid var(--c-line);
}
.rline.src {
  background: var(--c-accent-soft);
}
.rline strong {
  font-size: 1rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
  text-align: left;
}
.rname {
  font-size: 0.82rem;
  color: var(--c-ink-soft);
}

.price-note {
  margin: 0;
  font-size: 0.74rem;
  line-height: 1.7;
  color: var(--c-ink-faint);
}

.empty {
  margin: var(--space-4) 0;
  text-align: center;
  font-size: 0.85rem;
  color: var(--c-danger);
}
.disclaimer {
  margin: 0;
  padding: var(--space-3);
  border: 1px dashed var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface-2);
  font-size: 0.74rem;
  line-height: 1.7;
  color: var(--c-ink-soft);
}
.hint {
  margin: 0;
  font-size: 0.75rem;
  color: var(--c-ink-faint);
}

@media (min-width: 44rem) {
  .tabs {
    grid-template-columns: repeat(auto-fit, minmax(5.2rem, 1fr));
  }
  .tabs button:last-child:nth-child(odd) {
    grid-column: auto;
  }
  .result {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
  }
  .rline + .rline {
    border-top: 0;
  }
  .rline:nth-child(n + 2) {
    border-top: 1px solid var(--c-line);
  }
  .rline:nth-child(even) {
    border-left: 1px solid var(--c-line);
  }
}
</style>
