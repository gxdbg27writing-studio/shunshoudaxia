<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { applyScale, readScale } from './ui/theme/scale';
import UpdateHint from './ui/components/update-hint.vue';
import MobileTopNav from './ui/components/mobile-top-nav.vue';
import MobileTabbar from './ui/components/mobile-tabbar.vue';

import navHomeWhite from './assets/nav/nav-home-white.png';
import navSettingsWhite from './assets/nav/nav-settings-white.png';
import iconArrowLeft from './assets/icons/chevron-left.svg';

const NAV = [
  { id: 'home', name: 'home', icon: navHomeWhite, key: 'nav.home' },
  { id: 'settings', name: 'settings', icon: navSettingsWhite, key: 'nav.settings' },
] as const;

const router = useRouter();
const route = useRoute();
const { t } = useI18n();

const year = computed(() => new Date().getFullYear());

/** 设置归设置，其余（含各工具页）都算首页那一支 */
const active = computed(() => (route.path.startsWith('/settings') ? 'settings' : 'home'));

const title = computed(() => {
  const map: Record<string, string> = {
    home: 'app.name',
    settings: 'settings.title',
    shelf: 'shelf.title',
    convert: 'convert.title',
    notes: 'notes.title',
    appearance: 'hub.appearance',
    data: 'data.title',
    guide: 'guide.title',
    records: 'records.title',
    feedback: 'feedback.title',
    about: 'about.title',
    terms: 'legal.termsTitle',
    privacy: 'legal.privacyTitle',
    third: 'legal.thirdTitle',
    welcome: 'consent.title',
    spec: '组件规范对照',
  };
  return t(map[String(route.name)] ?? 'app.name');
});

/** 顶层页只有首页与设置，其余都算工具子页（手机不挂底栏） */
const isTopLevel = computed(() => route.name === 'home' || route.name === 'settings');

/** 首启协议页这类「裸页」：不挂侧栏、顶栏、底栏，占满整屏 */
const bare = computed(() => Boolean(route.meta.bare));

/** 换页时把内容区滚回顶部：滚动容器自己管滚动位置，不依赖浏览器 */
const mainEl = ref<HTMLElement | null>(null);
watch(
  () => route.fullPath,
  () =>
    nextTick(() => {
      if (mainEl.value) mainEl.value.scrollTop = 0;
    }),
);

/** 手机顶栏：工具子页给返回图标，同时保留主页图标 */
const canBack = computed(() => !isTopLevel.value);

function goBack() {
  // 有历史就退一步，直接落到子页（刷新/深链）时回首页兜底
  if (window.history.state?.back) router.back();
  else router.push({ name: 'home' });
}

onMounted(() => {
  applyScale(readScale());
  bindNativeBack();
});

/** 安卓系统返回键：子页回上一页，设置在设置页回首页，首页才真正退出 */
async function bindNativeBack() {
  if (!Capacitor.isNativePlatform()) return;
  await CapApp.addListener('backButton', () => {
    if (!isTopLevel.value) {
      goBack();
      return;
    }
    if (route.name === 'settings') {
      go('home');
      return;
    }
    CapApp.exitApp();
  });
}

function go(name: string) {
  router.push({ name });
}
</script>

<template>
  <div class="app" :class="{ 'is-bare': bare }">
    <!-- 桌面：左侧菜单栏 -->
    <aside v-if="!bare" class="side">
      <button class="side-brand" type="button" @click="go('home')">
        <span class="seal">匣</span>
        <span class="side-name">{{ t('app.name') }}</span>
      </button>

      <nav class="side-nav" :aria-label="t('nav.menu')">
        <button
          v-for="item in NAV"
          :key="item.id"
          type="button"
          class="side-item"
          :class="{ on: active === item.id }"
          @click="go(item.name)"
        >
          <span class="side-glyph"><img :src="item.icon" alt="" /></span>
          <span class="side-label">{{ t(item.key) }}</span>
        </button>
      </nav>

      <p class="side-foot">0.1.0<br />GPL-3.0</p>
    </aside>

    <div class="shell" :class="{ 'shell--sub': !isTopLevel }">
      <header v-if="!bare" class="bar">
        <button class="bar-brand" type="button" @click="go('home')">
          <span class="seal">匣</span>
          <span class="bar-name">{{ t('app.name') }}</span>
        </button>
        <!-- 桌面没有系统返回键，子页在页名左侧给一个返回按钮 -->
        <button v-if="!isTopLevel" class="bar-back" type="button" :aria-label="t('nav.back')" @click="goBack">
          <img class="back-icon" :src="iconArrowLeft" alt="" />{{ t('nav.back') }}
        </button>
        <h1 class="bar-title" :class="{ 'is-brand': title === t('app.name') }">{{ title }}</h1>
      </header>

      <div v-if="!bare" class="only-mobile">
        <MobileTopNav
          :title="title"
          :show-back="canBack"
          :show-home="!isTopLevel"
          @back="goBack"
          @home="go('home')"
        />
      </div>

      <UpdateHint />

      <main ref="mainEl" class="main">
        <div class="main-inner">
          <router-view />
        </div>
      </main>

      <footer v-if="!bare" class="foot">
        <span
          >GPL-3.0 · {{ year }} <span class="brand">{{ t('app.name') }}</span></span
        >
        <span class="local">数据只在本机</span>
      </footer>

      <!-- 手机：底部导航只在首页/设置这两个顶层页出现，工具子页改由顶栏返回 -->
      <div v-if="isTopLevel" class="only-mobile">
        <MobileTabbar :active="active" @nav="go" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.app {
  /* 视口高度固定，整页不滚动；滚动只发生在 .main 里 */
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  /* 顶到系统栏的那条缝由原生主题 android:background 兜底，见 styles.xml */
  display: flex;
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
}

/* 裸页（首启协议）：没有侧栏、顶栏、底栏，内容独占整屏 */
.app.is-bare {
  display: block;
}
.app.is-bare .shell {
  height: 100vh;
  height: 100dvh;
}

/* ---------- 桌面侧栏 ---------- */

.side {
  display: none;
  flex: 0 0 5.25rem;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) 0 var(--space-4);
  background: var(--c-ink);
  color: #f7f4ec;
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
}

.side-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}

.seal {
  width: 2.4rem;
  height: 2.4rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--c-line-strong);
  border-radius: var(--radius-s);
  background: var(--c-surface);
  color: var(--c-accent);
  font-family: var(--font-brand);
  font-size: 1.35rem;
  line-height: 1;
}

/* 侧栏在深色底上，印章换成浅色描边 */
.side-brand .seal {
  border-color: rgba(247, 244, 236, 0.28);
  background: rgba(247, 244, 236, 0.06);
  color: #f7f4ec;
}

.side-name {
  font-family: var(--font-brand);
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  color: rgba(247, 244, 236, 0.72);
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
  padding: 0 0.4rem;
}

.side-item {
  position: relative;
  width: 100%;
  padding: 0.55rem 0 0.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  border: 1px solid transparent;
  border-radius: var(--radius-s);
  background: transparent;
  color: rgba(247, 244, 236, 0.78);
  cursor: pointer;
  transition:
    background 140ms ease,
    color 140ms ease,
    border-color 140ms ease;
}
.side-item:hover {
  color: #fff;
}
.side-item.on {
  border-color: transparent;
  background: transparent;
  color: #fff;
}
.side-item.on::before {
  content: '';
  position: absolute;
  left: 0.1rem;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 1.45rem;
  border-radius: 2px;
  background: #f7f4ec;
}
.side-item.on .side-label {
  font-weight: 600;
}

.side-glyph {
  width: 1.9rem;
  height: 1.9rem;
  display: grid;
  place-items: center;
}
.side-glyph img {
  height: 1.15rem;
  width: auto;
  display: block;
  opacity: 0.82;
}
.side-item.on .side-glyph img {
  opacity: 1;
}

.side-label {
  font-size: 0.72rem;
  letter-spacing: 0.04em;
}

.side-foot {
  margin: auto 0 0;
  font-size: 0.6rem;
  line-height: 1.5;
  text-align: center;
  color: rgba(247, 244, 236, 0.38);
  letter-spacing: 0.04em;
}

/* ---------- 内容区 ---------- */

.shell {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.bar {
  position: relative;
  z-index: 10;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: calc(var(--space-3) + env(safe-area-inset-top, 0px)) var(--space-4) var(--space-3);
  background: color-mix(in srgb, var(--c-bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--c-line);
}

.bar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}
.bar-name {
  font-family: var(--font-brand);
  font-size: 1.16rem;
  letter-spacing: 0.1em;
  color: var(--c-ink);
}

.bar-title {
  display: none;
  margin: 0;
  font-family: var(--font-body);
  font-size: 1.1rem;
  font-weight: 400;
  letter-spacing: 0.08em;
  color: var(--c-ink);
}
.bar-title.is-brand {
  font-family: var(--font-brand);
  font-size: 1.55rem;
  letter-spacing: 0.1em;
}

/* 桌面返回：胶囊小按钮，绝对定位在左侧，页名保持真居中 */
.bar-back {
  display: none;
  position: absolute;
  left: var(--space-4);
  top: 50%;
  transform: translateY(-50%);
  align-items: center;
  gap: 0.3rem;
  height: 2.2rem;
  padding: 0 0.9rem 0 0.7rem;
  border: 1px solid var(--c-line-strong);
  border-radius: 999px;
  background: var(--c-surface);
  color: var(--c-ink-soft);
  font-size: 0.85rem;
  cursor: pointer;
  transition:
    border-color 140ms ease,
    color 140ms ease;
}
.bar-back:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
}
.bar-back .back-icon {
  width: 1rem;
  height: 1rem;
  display: block;
}

.main {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}
.main-inner {
  max-width: 62rem;
  margin: 0 auto;
  padding: var(--space-4);
  min-width: 0;
}

.foot {
  flex: 0 0 auto;
  display: flex;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4) var(--space-4);
  font-size: 0.75rem;
  color: var(--c-ink-faint);
}

/* ---------- 手机导航：顶部自定义栏 + 底部图标 tab ---------- */

/* 桌面只留侧栏 + 吸顶标题，手机只留深墨顶栏 + 底部 tab */
.only-mobile {
  display: none;
}

@media (max-width: 43.99rem) {
  /* 底栏是 .shell 的固定一员，不再需要给内容留占位 */
  .main-inner {
    padding-bottom: var(--space-4);
  }
  .bar {
    display: none;
  }
  .only-mobile {
    display: block;
  }
  .main-inner {
    padding: var(--space-3);
  }
  .foot {
    display: none;
  }
}

@media (min-width: 44rem) {
  .side {
    display: flex;
  }
  .bar {
    justify-content: center;
  }
  .bar-brand {
    display: none;
  }
  .bar-title {
    display: block;
  }
  .bar-back {
    display: inline-flex;
  }
}
</style>
