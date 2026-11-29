<script setup lang="ts">
/**
 * 卡片容器（组件库第二批 · 业务块）
 * md：16 内边距 + 16 圆角，用于页面主卡片；
 * sm：12 内边距 + 10 圆角，用于密一点的操作块。
 * 只给面底、1px 线、圆角，不塞标题和阴影；需要标题由调用方在插槽里排。
 */
withDefaults(defineProps<{ size?: 'md' | 'sm' }>(), { size: 'md' });
</script>

<template>
  <div class="ui-card" :class="`is-${size}`"><slot /></div>
</template>

<style scoped>
.ui-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  border: 1px solid var(--c-line);
  background: var(--c-surface);
}

.is-md {
  padding: var(--space-4);
  border-radius: var(--radius-l);
}

.is-sm {
  padding: var(--space-3);
  border-radius: var(--radius-m);
}
</style>
