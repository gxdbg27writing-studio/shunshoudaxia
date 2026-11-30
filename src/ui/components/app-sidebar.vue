<script setup lang="ts">
/**
 * 桌面侧栏（v3）：顶部 logo + 名称横排，下面直接排「首页 + 各功能」。
 * 不再分组标题（导航/功能），设置只留顶栏那颗齿轮，菜单里不重复。
 */
import { useI18n } from 'vue-i18n';
import { APP_MENU, FEATURE_MENU } from '../menu';
import UiIcon from './ui-icon.vue';
import BrandMark from './brand-mark.vue';

defineProps<{ active: string }>();
const emit = defineEmits<{ nav: [name: string] }>();

const { t } = useI18n();

const main = APP_MENU;
const tools = FEATURE_MENU;
</script>

<template>
  <aside class="side">
    <button class="brand" type="button" @click="emit('nav', 'home')">
      <BrandMark class="logo" size="2.15rem" />
      <span class="name">{{ t('app.name') }}</span>
    </button>

    <nav class="menu" :aria-label="t('nav.menu')">
      <button
        v-for="item in main"
        :key="item.name"
        type="button"
        class="item"
        :class="{ on: active === item.name }"
        @click="emit('nav', item.name)"
      >
        <UiIcon :name="item.icon" size="1.1rem" />
        <span>{{ t(item.key) }}</span>
      </button>

      <span class="sep" aria-hidden="true" />

      <button
        v-for="item in tools"
        :key="item.name"
        type="button"
        class="item"
        :class="{ on: active === item.name }"
        @click="emit('nav', item.name)"
      >
        <UiIcon :name="item.icon" size="1.1rem" />
        <span>{{ t(item.key) }}</span>
      </button>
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

/* 尺寸与颜色都由 BrandMark 自己给（内联 size + 强调色），这里只管占位 */
.logo {
  flex: 0 0 auto;
  display: block;
}

.name {
  font-family: var(--font-brand);
  font-size: 1.28rem;
  letter-spacing: 0.08em;
  color: var(--c-accent);
  white-space: nowrap;
}
.menu {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

/* 首页与功能之间只留一条细线，不再写「导航 / 功能」这种小标签 */
.sep {
  height: 1px;
  margin: var(--space-2) var(--space-3);
  background: var(--c-line);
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
