<script setup lang="ts">
/**
 * 状态点 + 文字（组件库第一批 · 基础原子）
 * 四档与需求 -25 一致：正常 / 临期 / 今日到期 / 已过期。
 * 颜色圆点与文字同时出现，不靠颜色单独表意。文案由调用方传入（走 i18n）。
 */
import { computed } from 'vue';
import type { RowStatus } from '../../core/date/types';

const props = defineProps<{
  status: RowStatus;
  label: string;
}>();

const color = computed(
  () =>
    ({
      safe: 'var(--c-ok)',
      near: 'var(--c-warn)',
      due: 'var(--c-due)',
      over: 'var(--c-danger)',
    })[props.status],
);
</script>

<template>
  <span class="status" :class="`is-${status}`">
    <i class="dot" :style="{ background: color }" />
    <span class="text">{{ label }}</span>
  </span>
</template>

<style scoped>
.status {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.82rem;
  white-space: nowrap;
}

.dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  flex: 0 0 auto;
}

.text {
  color: var(--c-ink);
}

.is-over .text {
  color: var(--c-danger);
}

/* 临期与今日到期除圆点外，文字也加深，色觉差异用户仍能读出来 */
.is-near .text {
  color: var(--c-warn-deep);
}

.is-due .text {
  color: var(--c-due);
  font-weight: 600;
}
</style>
