<script setup lang="ts">
/**
 * 页面模板（复制到 src/pages/<名称>/index.vue 后改名使用）
 *
 * 约定：
 * 1. 一个页面只做一件事；标题只出现一次，用 <h2>，字号走 1.15rem。
 * 2. 页面上不写死色值、字号、圆角，全部用 tokens.css 的变量。
 * 3. 文案一律走 i18n（t('xxx.yyy')），页内不出现裸中文字符串。
 * 4. 数据读写走 src/core 或 src/platform/storage，不在页面里直接碰 localStorage。
 * 5. 表单提交前做归一化（日期、数字），失败提示写在表单下方一行红字，不弹 alert。
 */
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

/** 列表状态：null = 还没读，[] = 读完了是空的 */
const items = ref<Item[] | null>(null);

interface Item {
  id: string;
  name: string;
}

const isEmpty = computed(() => items.value !== null && items.value.length === 0);

onMounted(async () => {
  items.value = [];
});

function onSubmit() {
  // TODO: 归一化 → 校验 → 落库 → 刷新列表
}
</script>

<template>
  <section class="page">
    <header class="head">
      <h2>{{ t('app.name') }}</h2>
      <p>{{ t('app.tagline') }}</p>
    </header>

    <form class="card" @submit.prevent="onSubmit">
      <label class="field">
        <span class="label">{{ t('common.name') }}</span>
        <input v-model="items" type="text" :placeholder="t('common.placeholder')" />
      </label>

      <p v-if="!isEmpty" class="hint">{{ t('common.hint') }}</p>

      <button class="btn btn--primary" type="submit">{{ t('common.save') }}</button>
    </form>

    <p v-if="isEmpty" class="empty">{{ t('common.empty') }}</p>
  </section>
</template>

<style scoped>
/* 只写布局，不写颜色与字号以外的视觉常量 */
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.head h2 {
  margin: 0 0 var(--space-1);
  font-size: 1.15rem;
  font-weight: 400;
  letter-spacing: 0.06em;
}

.head p {
  margin: 0;
  color: var(--c-ink-faint);
  font-size: 0.82rem;
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-l);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.label {
  font-size: 0.82rem;
  color: var(--c-ink-soft);
}

.field input {
  height: 2.75rem;
  padding: 0 0.85rem;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  font-size: 0.95rem;
}

.field input:focus {
  outline: none;
  border-color: var(--c-accent);
  box-shadow: 0 0 0 3px var(--c-accent-soft);
}

.btn {
  height: 2.5rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  font-size: 0.95rem;
  cursor: pointer;
}

.btn--primary {
  background: var(--c-accent);
  border-color: var(--c-accent);
  color: #fffdf6;
}

.hint {
  margin: 0;
  color: var(--c-danger);
  font-size: 0.82rem;
}

.empty {
  margin: 0;
  padding: var(--space-6) 0;
  text-align: center;
  color: var(--c-ink-faint);
  font-size: 0.85rem;
}
</style>
