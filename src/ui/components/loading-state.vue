<script setup lang="ts">
/**
 * 统一加载状态（组件库 · 反馈原子）
 * 不确定时长用旋转环 + 文案；不写业务文案，label 由调用方传入。
 * role=status / aria-live=polite，读屏能听到当前状态；减少动态时保留静态环。
 */
withDefaults(
  defineProps<{
    label: string;
    compact?: boolean;
  }>(),
  { compact: false },
);
</script>

<template>
  <div class="loading-state" :class="{ 'is-compact': compact }" role="status" aria-live="polite">
    <span class="loading-ring" aria-hidden="true"></span>
    <span class="loading-label">{{ label }}</span>
  </div>
</template>

<style scoped>
.loading-state {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 2rem;
  color: var(--c-ink-soft);
  font-size: 0.82rem;
  line-height: 1.4;
}

.loading-ring {
  width: 1rem;
  height: 1rem;
  flex: none;
  border: 2px solid var(--c-line);
  border-top-color: var(--c-accent);
  border-radius: 50%;
  animation: loading-spin 0.8s linear infinite;
}

.loading-label {
  word-break: break-word;
}

.is-compact {
  gap: 0.4rem;
  min-height: 1.5rem;
  font-size: 0.76rem;
}

.is-compact .loading-ring {
  width: 0.8rem;
  height: 0.8rem;
  border-width: 1.5px;
}

@keyframes loading-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .loading-ring {
    animation: none;
  }
}
</style>
