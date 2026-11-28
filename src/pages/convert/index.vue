/**
 * 单位换算页：重量 / 长度 / 面积 / 单价。
 * 输入即出结果，不写库；切单位表与切换语言都不影响输入值。
 */
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { convertAll, fmt, parseNumber, UNITS, type Category } from '../../core/convert';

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
      <label class="amount">
        <span>{{ t('convert.amount') }}</span>
        <input v-model="raw" type="text" inputmode="decimal" :placeholder="t('convert.amountHint')" />
        <em>{{ unitLabel(fromKey) }}</em>
      </label>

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
    </div>

    <div v-if="rows" class="result">
      <div v-for="r in rows" :key="r.key" class="rline" :class="{ src: r.key === fromKey }">
        <span class="rname">{{ unitLabel(r.key) }}</span>
        <strong>{{ fmt(r.value) }}</strong>
      </div>
    </div>
    <p v-else class="empty">{{ t('convert.invalid') }}</p>

    <p class="hint">{{ t('convert.hint') }}</p>
  </section>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: var(--space-3); }
.head h2 { display: none; }
.head { gap: 0; }

/* 四个分类：手机两列两行，桌面一行 */
.tabs { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-2); }
.tabs button {
  min-height: 2.5rem; border: 1px solid var(--c-line-strong); border-radius: var(--radius-s);
  background: var(--c-surface); color: var(--c-ink-soft); font-size: 0.9rem; cursor: pointer;
}
.tabs button.on { border-color: var(--c-accent); background: var(--c-accent); color: #fff; }

.panel {
  display: flex; flex-direction: column; gap: var(--space-3);
  padding: var(--space-3); border: 1px solid var(--c-line);
  border-radius: var(--radius-m); background: var(--c-surface);
}

.amount { display: flex; align-items: center; gap: var(--space-2); }
.amount span { font-size: 0.9rem; color: var(--c-ink-soft); flex: 0 0 auto; }
.amount input {
  flex: 1; min-width: 0; min-height: 3rem; padding: 0 var(--space-3);
  border: 1px solid var(--c-line-strong); border-radius: var(--radius-s);
  background: var(--c-bg); font-size: 1.25rem; text-align: right;
}
.amount em { font-style: normal; font-size: 0.9rem; color: var(--c-accent); flex: 0 0 auto; min-width: 2.5rem; }

.units { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.units button {
  min-height: 2.25rem; padding: 0 var(--space-3);
  border: 1px solid var(--c-line); border-radius: 999px;
  background: var(--c-surface-2); color: var(--c-ink-soft); font-size: 0.85rem; cursor: pointer;
}
.units button.on { border-color: var(--c-accent); background: var(--c-accent-soft); color: var(--c-accent); }

.result { border: 1px solid var(--c-line); border-radius: var(--radius-m); background: var(--c-surface); overflow: hidden; }
.rline {
  display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-2);
  padding: 0.5rem var(--space-4);
}
.rline + .rline { border-top: 1px solid var(--c-line); }
.rline.src { background: var(--c-accent-soft); }
.rname { font-size: 0.85rem; color: var(--c-ink-soft); }
.rline strong { font-size: 1rem; font-variant-numeric: tabular-nums; word-break: break-all; text-align: right; }

.empty { margin: var(--space-4) 0; text-align: center; font-size: 0.85rem; color: var(--c-danger); }
.hint { margin: 0; font-size: 0.75rem; color: var(--c-ink-faint); }

@media (min-width: 44rem) {
  .tabs { grid-template-columns: repeat(4, 1fr); }
  .amount input { text-align: left; }
  .result { display: grid; grid-template-columns: repeat(2, 1fr); }
  .rline + .rline { border-top: 0; }
  .rline:nth-child(n + 2) { border-top: 1px solid var(--c-line); }
  .rline:nth-child(even) { border-left: 1px solid var(--c-line); }
}
</style>
