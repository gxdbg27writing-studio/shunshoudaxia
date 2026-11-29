/** * 单位换算页：重量 / 长度 / 面积 / 单价。 * 输入即出结果，不写库；切单位表与切换语言都不影响输入值。 * *
需求口径： * - 结果行「数量在左、单位在右」，例如 0.5 公斤 / 1 斤 / 500 克 / 10 两； * -
加减按钮的步长跟着单位走（斤 0.5、两 1、克 50…），不再一律 ±1； * -
单价类按「每单位多少钱」显示，单位前带「元/」，避免把 0.002 元/克 误读成重量。 */
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import StepField from '../../ui/components/step-field.vue';
import { convertAll, fmt, parseNumber, stepOf, UNITS, type Category } from '../../core/convert';

const { t } = useI18n();

const CATS: Category[] = ['weight', 'length', 'area', 'price'];

const cat = ref<Category>('weight');
const raw = ref('1');
const from = ref<Record<Category, string>>({
  weight: 'jin',
  length: 'chi',
  area: 'mu',
  price: 'jin',
});

const value = computed(() => parseNumber(raw.value));
const units = computed(() => UNITS[cat.value]);
const fromKey = computed(() => from.value[cat.value]);
const step = computed(() => stepOf(cat.value, fromKey.value));

const rows = computed(() => {
  if (value.value === null) return null;
  return convertAll(value.value, cat.value, fromKey.value);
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
</script>

<template>
  <section class="page">
    <header class="head">
      <h2>{{ t('convert.title') }}</h2>
      <p>{{ t('convert.subtitle') }}</p>
    </header>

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

    <div class="panel">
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

      <div class="units" role="group" :aria-label="t('convert.from')">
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
      <p class="step-hint">{{ t('convert.stepHint', { step: fmt(step) }) }}</p>
    </div>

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
.head h2 {
  display: none;
}
.head {
  gap: 0;
}

/* 四个分类：手机两列两行，桌面一行 */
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

.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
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

.step-hint {
  margin: 0;
  font-size: 0.72rem;
  color: var(--c-ink-faint);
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
    grid-template-columns: repeat(4, 1fr);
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
