<script setup lang="ts">
/*
 * 空态占位：列表为空用插画，搜索无结果用搜索图标 + 文案。
 * 各页面只传 kind / text，不再各写一套 img + p。
 */
import UiIcon from './ui-icon.vue';
import imgEmpty from '../../assets/illustrations/empty-box.png';

withDefaults(defineProps<{ kind?: 'empty' | 'search'; text: string }>(), { kind: 'empty' });
</script>

<template>
  <div class="empty">
    <img v-if="kind === 'empty'" :src="imgEmpty" class="art" alt="" />
    <UiIcon v-else name="search-x" size="2.2rem" />
    <p>{{ text }}</p>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-4);
  color: var(--c-ink-faint);
  text-align: center;
}
.empty .art {
  width: 8.5rem;
  max-width: 100%;
  height: auto;
}
.empty p {
  margin: 0;
  font-size: 0.9rem;
}
</style>
