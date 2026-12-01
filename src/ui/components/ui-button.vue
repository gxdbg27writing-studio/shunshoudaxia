<script setup lang="ts">
/**
 * 按钮（组件库第一批 · 基础原子）
 * 三种外观：primary 主、plain 描边（默认）、ghost 纯文字。
 * 尺寸两档：md 2.5rem / sm 2rem。颜色与圆角全部取自 tokens。
 * 不写业务文案，不读 i18n。
 */
withDefaults(
  defineProps<{
    variant?: 'primary' | 'plain' | 'ghost';
    size?: 'md' | 'sm';
    disabled?: boolean;
    type?: 'button' | 'submit';
  }>(),
  { variant: 'plain', size: 'md', disabled: false, type: 'button' },
);
</script>

<template>
  <button class="ui-button" :class="[`is-${variant}`, `is-${size}`]" :type="type" :disabled="disabled">
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  height: 2.5rem;
  padding: 0 1.15rem;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  color: var(--c-ink);
  font-size: 0.95rem;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 140ms ease,
    color 140ms ease,
    background 140ms ease;
}

.ui-button:hover:not(:disabled) {
  border-color: var(--c-accent);
  color: var(--c-accent);
}

.ui-button:active:not(:disabled) {
  background: var(--c-surface-2);
}

.ui-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* 主按钮：唯一强调位，悬停只提亮，不位移 */
.is-primary {
  background: var(--c-accent);
  border-color: var(--c-accent);
  color: var(--c-on-accent);
}

.is-primary:hover:not(:disabled) {
  color: var(--c-on-accent);
  filter: brightness(1.06);
}

.is-primary:active:not(:disabled) {
  background: var(--c-accent);
  filter: brightness(0.96);
}

.is-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--c-accent);
}

.is-ghost:hover:not(:disabled) {
  background: var(--c-accent-soft);
}

.is-sm {
  height: 2rem;
  padding: 0 0.8rem;
  font-size: 0.82rem;
}
</style>
