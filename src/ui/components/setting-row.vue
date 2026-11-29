<script setup lang="ts">
/**
 * 设置/入口列表行（组件库第二批 · 业务块）
 * 左图标 + 主文案 + 副文案 + 右箭头，整行可点。
 * 文案由调用方传入（走 i18n），组件不读语言包。
 */
import UiIcon from './ui-icon.vue';

withDefaults(
  defineProps<{
    icon: string;
    label: string;
    hint?: string;
    chevron?: boolean;
  }>(),
  { hint: '', chevron: true },
);
</script>

<template>
  <button class="setting-row" type="button">
    <span class="ico"><UiIcon :name="icon" size="2.05rem" /></span>
    <span class="txt">
      <strong>{{ label }}</strong>
      <em v-if="hint">{{ hint }}</em>
    </span>
    <UiIcon v-if="chevron" name="chevron-right" size="1rem" />
  </button>
</template>

<style scoped>
.setting-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 3.9rem;
  padding: var(--space-2) var(--space-4);
  border: 0;
  background: none;
  color: var(--c-ink);
  text-align: left;
  cursor: pointer;
  transition: background 120ms ease;
}

/* 相邻行之间才画分隔线，第一条不画 */
.setting-row:not(:first-child) {
  border-top: 1px solid var(--c-line);
}

.setting-row:hover {
  background: var(--c-accent-soft);
}

.setting-row:active {
  background: var(--c-surface-2);
}

/* 图标与右侧「标题 + 说明」两行文字等高（v2-2）：字号 2.05rem，盒子 2.45rem 居中 */
.ico {
  flex: 0 0 auto;
  width: 2.45rem;
  height: 2.45rem;
  display: grid;
  place-items: center;
  color: var(--c-accent);
}

.txt {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  flex: 1 1 auto;
  min-width: 0;
}

.txt strong {
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.3;
}

.txt em {
  font-style: normal;
  font-size: 0.76rem;
  line-height: 1.3;
  color: var(--c-ink-faint);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
