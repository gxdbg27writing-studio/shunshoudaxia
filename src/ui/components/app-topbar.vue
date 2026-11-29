<script setup lang="ts">
/**
 * 桌面顶部栏（v2-4-4）：左侧当前页标题，右侧问候语 + 设置图标按钮。
 * 桌面不再放返回按钮，切页交给历史标签栏。
 */
import { useI18n } from 'vue-i18n';
import GreetingLine from './greeting-line.vue';
import UiIcon from './ui-icon.vue';

defineProps<{ title: string }>();
const emit = defineEmits<{ settings: [] }>();

const { t } = useI18n();
</script>

<template>
  <header class="top">
    <h1 class="title">{{ title }}</h1>
    <div class="right">
      <GreetingLine align="right" />
      <button
        class="gear"
        type="button"
        :aria-label="t('nav.settings')"
        :title="t('nav.settings')"
        @click="emit('settings')"
      >
        <UiIcon name="settings" size="1.15rem" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.top {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  height: 3.5rem;
  padding: 0 var(--space-5);
  background: var(--c-surface);
  border-bottom: 1px solid var(--c-line);
}

.title {
  margin: 0;
  min-width: 0;
  font-family: var(--font-body);
  font-size: 1.02rem;
  font-weight: 400;
  letter-spacing: 0.1em;
  color: var(--c-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.right {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: 0 1 auto;
  min-width: 0;
}

.gear {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 2.1rem;
  height: 2.1rem;
  border: 1px solid var(--c-line);
  border-radius: var(--radius-s);
  background: var(--c-bg);
  color: var(--c-ink-soft);
  cursor: pointer;
  transition:
    border-color 140ms ease,
    color 140ms ease,
    background 140ms ease;
}
.gear:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
  background: var(--c-accent-soft);
}
</style>
