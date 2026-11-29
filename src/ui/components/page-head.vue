<script setup lang="ts">
/**
 * 页面头部（组件库第三批 · 逐页收口）
 * 手机：顶栏已经显示页名，这里只留一行副标题；
 * 桌面：显示页标题 + 副标题。
 * 标题只出现一次，字号走 1.15rem，颜色与间距全部用令牌。
 */
withDefaults(defineProps<{ title: string; subtitle?: string }>(), { subtitle: '' });
</script>

<template>
  <header class="page-head">
    <h2>{{ title }}</h2>
    <p v-if="subtitle">{{ subtitle }}</p>
  </header>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

/* 桌面顶栏已显示页名，页面内 h2 只作语义标题，视觉隐藏 */
.page-head h2 {
  display: none;
  margin: 0;
  font-family: var(--font-body);
  font-size: 1.15rem;
  font-weight: 400;
  letter-spacing: 0.08em;
  color: var(--c-ink);
}

.page-head p {
  margin: 0;
  font-size: 0.8rem;
  color: var(--c-ink-faint);
  line-height: 1.5;
}

@media (min-width: 44rem) {
  .page-head p {
    font-size: 0.82rem;
  }
}
</style>
