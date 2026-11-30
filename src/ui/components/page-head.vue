<script setup lang="ts">
/**
 * 页面头部：只保留语义标题，不再显示副标题。
 * 顶栏已经给出页名，功能页第一行不再放描述，避免功能越多文案越长；
 * h2 用屏幕阅读器可读的隐藏样式保留结构。
 */
defineProps<{ title: string }>();
</script>

<template>
  <header class="page-head">
    <h2 class="sr-only">{{ title }}</h2>
  </header>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
