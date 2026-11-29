<script setup lang="ts">
/**
 * 标签（组件库第一批 · 基础原子）
 * 只做一行小标记：口味、分类、待办计数之类。不用它承载状态（状态用 StatusDot）。
 */
withDefaults(defineProps<{ tone?: 'accent' | 'plain' }>(), { tone: 'accent' });
</script>

<template>
  <span class="tag" :class="`is-${tone}`"><slot /></span>
</template>

<style scoped>
.tag {
  display: inline-flex;
  align-items: center;
  height: 1.6rem;
  padding: 0 0.55rem;
  border-radius: var(--radius-s);
  font-size: 0.76rem;
  line-height: 1;
  white-space: nowrap;
}

.is-accent {
  background: var(--c-accent-soft);
  color: var(--c-accent);
}

.is-plain {
  background: var(--c-surface-2);
  color: var(--c-ink-soft);
}
</style>
