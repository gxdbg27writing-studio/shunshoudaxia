<script setup lang="ts">
/**
 * 确定进度条（组件库 · 反馈原子）
 * 只用于有真实进度的任务；没有进度数据时用 LoadingState，不伪造百分比。
 * value 会被夹到 0–100；label 同时作为读屏名称。
 */
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    value: number;
    label: string;
    showValue?: boolean;
    compact?: boolean;
  }>(),
  { showValue: true, compact: false },
);

const clamped = computed(() => {
  if (!Number.isFinite(props.value)) return 0;
  return Math.min(100, Math.max(0, Math.round(props.value)));
});
</script>

<template>
  <div class="progress-bar" :class="{ 'is-compact': compact }">
    <div class="progress-head">
      <span class="progress-label">{{ label }}</span>
      <span v-if="showValue" class="progress-value">{{ clamped }}%</span>
    </div>
    <div
      class="progress-track"
      role="progressbar"
      :aria-label="label"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="clamped"
      :aria-valuetext="`${label} ${clamped}%`"
    >
      <span class="progress-fill" :style="{ width: `${clamped}%` }"></span>
    </div>
  </div>
</template>

<style scoped>
.progress-bar {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}

.progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--c-ink-soft);
}

.progress-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.progress-value {
  flex: none;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--c-ink-faint);
}

.progress-track {
  height: 0.4rem;
  overflow: hidden;
  border: 1px solid var(--c-line);
  border-radius: 999px;
  background: var(--c-surface-2);
}

.progress-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--c-accent);
  transition: width 160ms ease;
}

.is-compact .progress-head {
  font-size: 0.76rem;
}

.is-compact .progress-track {
  height: 0.3rem;
}

@media (prefers-reduced-motion: reduce) {
  .progress-fill {
    transition: none;
  }
}
</style>
