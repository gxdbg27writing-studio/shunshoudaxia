<script setup lang="ts">
/**
 * 列表容器（组件库第二批 · 业务块）
 * 只负责外壳：面底、1px 线、10px 圆角、裁掉溢出。
 * 行与行之间的分隔线由行组件自己按 :first-child 处理，容器不猜子元素。
 */
</script>

<template>
  <div class="ui-list"><slot /></div>
</template>

<style scoped>
.ui-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
  overflow: hidden;
}
</style>
