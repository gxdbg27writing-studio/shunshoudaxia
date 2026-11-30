<script setup lang="ts">
/**
 * 品牌横排：图形标 + 「顺手大匣」在同一行。
 * 侧栏、首启页、关于页、手册封面统一走这里，别再各写一份纵向排列。
 */
import { useI18n } from 'vue-i18n';
import BrandMark from './brand-mark.vue';

withDefaults(defineProps<{ size?: string; textSize?: string }>(), {
  size: '2.15rem',
  textSize: '1.28rem',
});

const { t } = useI18n();
</script>

<template>
  <div class="brand-lockup" aria-hidden="true">
    <BrandMark :size="size" />
    <span class="lockup-name" :style="{ fontSize: textSize }">{{ t('app.name') }}</span>
  </div>
</template>

<style scoped>
.brand-lockup {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 0.6rem;
  min-width: 0;
}

.lockup-name {
  font-family: var(--font-brand);
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.1em;
  color: var(--c-accent);
  white-space: nowrap;
}
</style>
