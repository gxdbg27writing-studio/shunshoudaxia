/**
 * 移动端底部导航（双 tab）。
 * 图标取自 asset-library/icons/nav/mobile-bottom：未选中用灰版，选中切换主题色版。
 */
<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import navHome from '../../assets/nav/nav-home.png';
import navHomeAccent from '../../assets/nav/nav-home-accent.png';
import navSettings from '../../assets/nav/nav-settings.png';
import navSettingsAccent from '../../assets/nav/nav-settings-accent.png';

defineProps<{ active: 'home' | 'settings' }>();

const emit = defineEmits<{ nav: [id: 'home' | 'settings'] }>();

const { t } = useI18n();

const ITEMS = [
  { id: 'home', key: 'nav.home', off: navHome, on: navHomeAccent },
  { id: 'settings', key: 'nav.settings', off: navSettings, on: navSettingsAccent },
] as const;
</script>

<template>
  <nav class="mtab" :aria-label="t('nav.menu')">
    <button
      v-for="item in ITEMS"
      :key="item.id"
      type="button"
      class="mtab-item"
      :class="{ on: active === item.id }"
      :aria-current="active === item.id ? 'page' : undefined"
      @click="emit('nav', item.id)"
    >
      <span class="mtab-icon">
        <img :src="active === item.id ? item.on : item.off" alt="" />
      </span>
      <span class="mtab-label">{{ t(item.key) }}</span>
    </button>
  </nav>
</template>

<style scoped>
.mtab {
  /* 不做 fixed：作为 .shell 的最后一员占位，内容区自己滚动 */
  position: relative;
  z-index: 20;
  flex: 0 0 auto;
  display: flex;
  padding: 0.3rem 0 calc(0.3rem + env(safe-area-inset-bottom, 0px));
  background: var(--c-surface);
  border-top: 1px solid var(--c-line);
  box-shadow: 0 -2px 12px rgba(42, 46, 51, 0.05);
}

.mtab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.14rem;
  padding: 0.2rem 0 0.15rem;
  border: 0;
  background: none;
  color: var(--c-ink-faint);
  cursor: pointer;
  transition: color 140ms ease;
}

.mtab-icon {
  width: 1.95rem;
  height: 1.95rem;
  display: grid;
  place-items: center;
}
.mtab-icon img {
  height: 1.42rem;
  width: auto;
  display: block;
}

.mtab-label {
  font-size: 0.74rem;
  letter-spacing: 0.04em;
  line-height: 1.2;
}

.mtab-item.on {
  color: var(--c-accent);
}
.mtab-item.on .mtab-label {
  font-weight: 500;
}
</style>

