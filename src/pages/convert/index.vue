/** * 单位换算页：重量 / 长度 / 面积 / 体积 / 时间 / 单价 / 货币。 *
输入即出结果，不写库；切单位表与切换语言都不影响输入值。 *
货币只读本地缓存/内置参考值，不在这里联网；更新统一去设置页。 */
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import PageHead from '../../ui/components/page-head.vue';
import StepField from '../../ui/components/step-field.vue';
import UiCard from '../../ui/components/ui-card.vue';
import UiIcon from '../../ui/components/ui-icon.vue';
import {
  convertAll,
  CURRENCY_CODES,
  fmt,
  parseNumber,
  stepOf,
  UNITS,
  type Category,
} from '../../core/convert';
import { fmtRateTime, ratesFresh, readRates, type RateSet } from '../../platform/rates';
import { pushRecord } from '../../platform/storage/records';

const { t } = useI18n();
const router = useRouter();

const CATS: Category[] = ['weight', 'length', 'area', 'volume', 'time', 'price', 'currency'];

const cat = ref<Category>('weight');
const raw = ref('1');
const from = ref<Record<Category, string>>({
  weight: 'jin',
  length: 'chi',
  area: 'mu',
  volume: 'l',
  time: 'hour',
  price: 'jin',
  currency: 'CNY',
});

/** 只读本地值：不在这里发起网络请求 */
const rates = ref<RateSet>(readRates());

const value = computed(() => parseNumber(raw.value));
const units = computed(() => (cat.value === 'currency' ? [] : UNITS[cat.value]));
const fromKey = computed(() => from.value[cat.value]);
const rateMap = computed(() => (cat.value === 'currency' ? rates.value.rates : undefined));
const step = computed(() => stepOf(cat.value, fromKey.value, rateMap.value));

const rows = computed(() => {
  if (value.value === null) return null;
  return convertAll(value.value, cat.value, fromKey.value, rateMap.value);
});

function pickCat(c: Category) {
  cat.value = c;
}

function pickUnit(key: string) {
  from.value = { ...from.value, [cat.value]: key };
}

const unitLabel = (key: string) => t('convert.unit.' + key);

/** 单价类标签写成「元/斤」，其余类别就是单位本身 */
function labelOf(key: string) {
  return cat.value === 'price' ? t('convert.perUnit', { unit: unitLabel(key) }) : unitLabel(key);
}

/** 换算动一下就往操作记录里留一条，连点加减不会刷屏 */
let recordTimer: number | undefined;
watch([raw, fromKey, cat], () => {
  window.clearTimeout(recordTimer);
  recordTimer = window.setTimeout(() => {
    if (value.value === null) return;
    const text = t('records.convertText', { v: raw.value, u: labelOf(fromKey.value) });
    pushRecord(text, 'convert');
  }, 1200);
});

const rateSourceText = computed(() => {
  const r = rates.value;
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
    <PageHead :title="t('convert.title')" :subtitle="t('convert.subtitle')" />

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
          {{ unitLabel(u.key) }}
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
              {{ unitLabel(code) }}
            </option>
          </select>
        </label>
      </div>

      <p class="step-hint">{{ t('convert.stepHint', { step: fmt(step) }) }}</p>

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

    <div v-if="rows" class="result-box">
      <p class="result-head">
        <span class="lead">{{ t('convert.asFollows') }}</span>
        <span class="seed">{{ raw }} {{ labelOf(fromKey) }}</span>
      </p>
      <div class="result">
        <div v-for="r in rows" :key="r.key" class="rline" :class="{ src: r.key === fromKey }">
          <strong>{{ fmt(r.value) }}</strong>
          <span class="rname">{{ labelOf(r.key) }}</span>
        </div>
      </div>
      <p v-if="cat === 'price'" class="price-note">{{ t('convert.priceNote') }}</p>
      <p v-if="cat === 'currency'" class="price-note">{{ t('convert.rateNote') }}</p>
    </div>
    <p v-else class="empty">{{ t('convert.invalid') }}</p>

    <p class="hint">{{ t('convert.hint') }}</p>
  </section>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* 分类：手机两列，桌面按可用宽度自动铺开，七个也不会挤成一团 */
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
  color: #fff;
}
/* 七个分类两列排会落单，最后一张撑满一行，不留半格 */
.tabs button:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

/* 外框交给 UiCard，这里只管内部排版 */
.panel {
  gap: var(--space-3);
}

.amount {
  display: flex;
  align-items: center;
  gap: var(--space-2);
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
  font-size: 1.12rem;
  font-variant-numeric: tabular-nums;
}
.amount em {
  font-style: normal;
  font-size: 0.9rem;
  color: var(--c-accent);
  flex: 0 0 auto;
  min-width: 3rem;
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
  font-size: 0.85rem;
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
.hint {
  margin: 0;
  font-size: 0.75rem;
  color: var(--c-ink-faint);
}

@media (min-width: 44rem) {
  .tabs {
    grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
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
