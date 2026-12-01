<script setup lang="ts">
/**
 * 页面历史标签栏（v2-4-3）：去过哪些页留几枚标签，点标签切页、点 × 关掉。
 * 只做展示与事件，历史栈由 app.vue 维护。
 */
import UiIcon from './ui-icon.vue';

interface PageTab {
  path: string;
  title: string;
}

defineProps<{
  tabs: PageTab[];
  activePath: string;
}>();
const emit = defineEmits<{ select: [path: string]; close: [path: string] }>();
</script>

<template>
  <nav class="tabs" aria-label="已打开页面">
    <div class="track">
      <div v-for="tab in tabs" :key="tab.path" class="tab" :class="{ on: tab.path === activePath }">
        <button class="tab-label" type="button" @click="emit('select', tab.path)">{{ tab.title }}</button>
        <button class="tab-close" type="button" aria-label="关闭标签" @click="emit('close', tab.path)">
          <UiIcon name="x" size="0.75rem" />
        </button>
      </div>
      <span v-if="!tabs.length" class="empty">打开页面后会在这里留一枚标签</span>
    </div>
  </nav>
</template>

<style scoped>
.tabs {
  flex: 0 0 auto;
  background: var(--c-bg);
  border-bottom: 1px solid var(--c-line);
}

.track {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.5rem;
  padding: var(--space-2) var(--space-3) 0;
  overflow-x: auto;
  /* 标签栏不需要滚动条显形，横向拖动足够 */
  scrollbar-width: none;
}
.track::-webkit-scrollbar {
  display: none;
}

.tab {
  position: relative;
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  height: 2.75rem;
  padding: 0 0.25rem 0 0.75rem;
  gap: 0.2rem;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: var(--radius-s) var(--radius-s) 0 0;
  color: var(--c-ink-soft);
  transition:
    color 140ms ease,
    background 140ms ease;
}
.tab:hover {
  color: var(--c-ink);
  background: var(--c-surface-2);
}
.tab.on {
  background: var(--c-surface);
  border-color: var(--c-line);
  color: var(--c-accent);
}
.tab.on::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: var(--c-surface);
}

.tab-label {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-size: 0.82rem;
  letter-spacing: 0.04em;
  color: inherit;
  cursor: pointer;
  white-space: nowrap;
  max-width: 11rem;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tab.on .tab-label {
  font-weight: 600;
}

.tab-close {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0.3rem;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--c-ink-faint);
  cursor: pointer;
  transition:
    background 120ms ease,
    color 120ms ease;
}
.tab-close:hover {
  background: var(--c-accent-soft);
  color: var(--c-accent);
}

.empty {
  padding-left: 0.5rem;
  font-size: 0.78rem;
  color: var(--c-ink-faint);
}
</style>
