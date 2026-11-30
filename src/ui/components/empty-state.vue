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
  /* 插画原本偏冷灰蓝，压到暖墨色系，和纸面底色一致 */
  filter: sepia(0.55) hue-rotate(-18deg) saturate(0.75) brightness(0.96);
  opacity: 0.85;
}
.empty p {
  margin: 0;
  font-size: 0.9rem;
}
</style>
