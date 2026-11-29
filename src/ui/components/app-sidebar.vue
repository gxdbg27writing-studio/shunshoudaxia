<script setup lang="ts">
/**
 * 桌面侧栏（组件库第四批 · 布局块）
 * 顶部 logo + 名称横排，菜单也横排（图标 + 名称），整栏 13rem。
 * 分「导航」「功能」两组，功能组由 FEATURE_MENU 遍历，只列已开放的功能。
 */
import { useI18n } from 'vue-i18n';
import { APP_MENU, FEATURE_MENU } from '../menu';
import UiIcon from './ui-icon.vue';
import logo from '../../assets/brand/logo-mark.png';

defineProps<{ active: string }>();
const emit = defineEmits<{ nav: [name: string] }>();

const { t } = useI18n();

const groups = [
  { label: 'nav.groupMain', items: APP_MENU },
  { label: 'nav.groupTools', items: FEATURE_MENU },
];
</script>

<template>
  <aside class="side">
    <button class="brand" type="button" @click="emit('nav', 'home')">
      <img class="logo" :src="logo" alt="" width="24" height="24" />
      <span class="name">{{ t('app.name') }}</span>
    </button>

    <nav class="menu" :aria-label="t('nav.menu')">
      <section v-for="g in groups" :key="g.label" class="group">
        <h2 class="group-label">{{ t(g.label) }}</h2>
        <button
          v-for="item in g.items"
          :key="item.name"
          type="button"
          class="item"
          :class="{ on: active === item.name }"
          @click="emit('nav', item.name)"
        >
          <UiIcon :name="item.icon" size="1.1rem" />
          <span>{{ t(item.key) }}</span>
        </button>
      </section>
    </nav>
  </aside>
</template>

<style scoped>
.side {
  flex: 0 0 13rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-4) var(--space-3);
  background: var(--c-surface);
  border-right: 1px solid var(--c-line);
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  cursor: pointer;
  text-align: left;
  transition: background 140ms ease;
}
.brand:hover {
  background: var(--c-accent-soft);
}

.logo {
  flex: 0 0 auto;
  width: 1.9rem;
  height: 1.9rem;
  display: block;
  color: var(--c-ink);
}

.name {
  font-family: var(--font-brand);
  font-size: 1.28rem;
  letter-spacing: 0.08em;
  color: var(--c-ink);
  white-space: nowrap;
}

.menu {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.group-label {
  margin: 0 0 0.1rem;
  padding: 0 var(--space-3);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  color: var(--c-ink-faint);
}

.item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  height: 2.6rem;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-s);
  background: transparent;
  color: var(--c-ink-soft);
  font-size: 0.92rem;
  text-align: left;
  cursor: pointer;
  transition:
    background 140ms ease,
    color 140ms ease;
}
.item:hover {
  background: var(--c-surface-2);
  color: var(--c-ink);
}
.item.on {
  background: var(--c-accent-soft);
  color: var(--c-accent);
  font-weight: 600;
}
.item.on::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 1.4rem;
  border-radius: 2px;
  background: var(--c-accent);
}
</style>
