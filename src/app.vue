<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { applyScale, readScale } from './ui/theme/scale';
import { titleKeyOf } from './ui/menu';
import UpdateHint from './ui/components/update-hint.vue';
import AppSidebar from './ui/components/app-sidebar.vue';
import AppTopbar from './ui/components/app-topbar.vue';
import PageTabs from './ui/components/page-tabs.vue';
import MobileTopNav from './ui/components/mobile-top-nav.vue';
import MobileTabbar from './ui/components/mobile-tabbar.vue';
import RouteActions from './ui/components/route-actions.vue';
import { keyword } from './ui/search';
import { isTabletDevice, shouldUsePhoneLayout } from './ui/layout';

const router = useRouter();
const route = useRoute();
const { t } = useI18n();

const year = computed(() => new Date().getFullYear());

/** 手机 UA / 屏幕短边优先于宽度断点：桌面网站模式、横屏也走手机布局 */
const phoneLayout = shouldUsePhoneLayout({
  userAgent: navigator.userAgent,
  screenWidth: window.screen.width,
  screenHeight: window.screen.height,
  viewportWidth: window.innerWidth,
  viewportHeight: window.innerHeight,
  maxTouchPoints: navigator.maxTouchPoints,
});
/** 平板：桌面壳 + 返回/主页按钮组；不再显示页面标签栏 */
const isTablet = isTabletDevice({
  userAgent: navigator.userAgent,
  screenWidth: window.screen.width,
  screenHeight: window.screen.height,
  viewportWidth: window.innerWidth,
  viewportHeight: window.innerHeight,
  maxTouchPoints: navigator.maxTouchPoints,
});
const isDesktop = ref(false);
const mq = window.matchMedia('(min-width: 44rem)');
isDesktop.value = phoneLayout ? false : isTablet || mq.matches;
mq.addEventListener('change', (e) => {
  if (!phoneLayout) isDesktop.value = isTablet || e.matches;
});

/** 懒加载页面在弱网下可能等待很久；路由一开始就给出可见反馈 */
const navigating = ref(false);
/** 路由超过 300ms 才显示内容区骨架，快速切换不闪 */
const routeSlow = ref(false);
let navTimer: number | undefined;
let slowTimer: number | undefined;
function clearRouteTimers() {
  if (navTimer !== undefined) window.clearTimeout(navTimer);
  if (slowTimer !== undefined) window.clearTimeout(slowTimer);
  navTimer = undefined;
  slowTimer = undefined;
}
function stopNavigating() {
  clearRouteTimers();
  navigating.value = false;
  routeSlow.value = false;
}
router.beforeEach((to, from) => {
  if (to.fullPath === from.fullPath) return;
  navigating.value = true;
  routeSlow.value = false;
  clearRouteTimers();
  navTimer = window.setTimeout(stopNavigating, 12000);
  slowTimer = window.setTimeout(() => {
    if (navigating.value) routeSlow.value = true;
  }, 300);
});
router.afterEach(stopNavigating);
router.onError(stopNavigating);

/** 手机底栏固定两支：设置在设置页，其余（含各工具页）都算首页 */
const active = computed(() => (route.path.startsWith('/settings') ? 'settings' : 'home'));

/** 桌面侧栏按路由 name 高亮，功能页也能准确点在对应菜单上 */
const routeName = computed(() => String(route.name ?? 'home'));

/** 顶栏「找功能」：在别的页输入时先回首页，再按关键字过滤 */
function onSearch(value: string) {
  keyword.value = value;
  if (route.name !== 'home') router.push({ name: 'home' });
}

const title = computed(() => t(titleKeyOf(route.name)));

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

/* ---------- 页面历史标签栏（桌面） ---------- */

interface PageTab {
  path: string;
  title: string;
}

const tabs = ref<PageTab[]>([]);
const MAX_TABS = 8;

/** 路由变了就把当前页记进标签栏；同一路径不重复，超出 8 个丢最早的 */
watch(
  [() => route.path, title],
  () => {
    if (bare.value) return;
    const path = route.path;
    const hit = tabs.value.find((x) => x.path === path);
    if (hit) {
      hit.title = title.value;
      return;
    }
    tabs.value.push({ path, title: title.value });
    if (tabs.value.length > MAX_TABS) tabs.value.shift();
  },
  { immediate: true },
);

function selectTab(path: string) {
  if (path !== route.path) router.push(path);
}

/** 关标签：关掉当前页就退到最近的一枚，退无可退回首页 */
function closeTab(path: string) {
  const i = tabs.value.findIndex((x) => x.path === path);
  if (i < 0) return;
  tabs.value.splice(i, 1);
  if (path !== route.path) return;
  const back = tabs.value[Math.max(0, i - 1)];
  router.push(back ? back.path : '/');
}

/** 手机顶栏：工具子页给返回图标，同时保留主页图标（桌面已改由标签栏切页） */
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
  <div class="app" :class="{ 'is-bare': bare, 'is-phone': !isDesktop, 'is-tablet': isTablet }">
    <!-- 桌面：左侧菜单栏（logo + 名称横排，菜单也横排） -->
    <AppSidebar v-if="!bare && isDesktop" :active="routeName" @nav="go" />

    <div class="shell" :class="{ 'shell--sub': !isTopLevel }">
      <!-- 桌面：顶部栏（找功能 + 问候语 + 设置）+ 页面历史标签栏 -->
      <div v-if="!bare && isDesktop" class="desk-head">
        <AppTopbar :keyword="keyword" @update:keyword="onSearch" @settings="go('settings')" />
        <PageTabs
          v-if="!isTablet"
          :tabs="tabs"
          :active-path="route.path"
          @select="selectTab"
          @close="closeTab"
        />
      </div>

      <!-- 平板：桌面壳不要标签栏，改用手机同款的返回 / 主页胶囊 -->
      <div v-if="!bare && isTablet && !isTopLevel" class="tablet-routebar">
        <RouteActions :show-back="canBack" :show-home="!isTopLevel" @back="goBack" @home="go('home')" />
      </div>

      <div v-if="!bare" class="only-mobile">
        <MobileTopNav
          :title="title"
          :show-back="canBack"
          :show-home="!isTopLevel"
          :show-search="route.name === 'home'"
          :keyword="keyword"
          @back="goBack"
          @home="go('home')"
          @update:keyword="onSearch"
        />
      </div>

      <UpdateHint />

      <main ref="mainEl" class="main" :aria-busy="navigating">
        <div class="main-inner">
          <div v-if="navigating" class="route-loading" role="status" aria-live="polite">
            <span class="route-loading__dot" aria-hidden="true"></span>
            {{ t('common.loading') }}
          </div>
          <div
            v-if="routeSlow"
            class="route-skeleton"
            role="status"
            aria-live="polite"
            :aria-label="t('common.loading')"
          >
            <div v-for="n in 3" :key="n" class="route-skeleton__card" aria-hidden="true">
              <span class="route-skeleton__bar route-skeleton__bar--title"></span>
              <span class="route-skeleton__bar route-skeleton__bar--line"></span>
              <span class="route-skeleton__bar route-skeleton__bar--short"></span>
            </div>
          </div>
          <router-view />
        </div>
      </main>

      <!-- 桌面：底部固定版权条，只放版权与许可，不加其他文案 -->
      <footer v-if="!bare && isDesktop" class="copyright">
        <span>© {{ year }}&nbsp;</span>
        <span class="brand copy-brand">{{ t('app.name') }}</span>
        <span class="copy-lic">· GPL-3.0-or-later</span>
      </footer>

      <!-- 手机：底栏只有首页/设置两支；桌面没有这一条，设置走顶栏齿轮 -->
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

/* ---------- 内容区 ---------- */

.shell {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.desk-head {
  flex: 0 0 auto;
}

/* 平板：桌面顶栏下只留返回 / 主页，不显示页面标签栏 */
.tablet-routebar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  padding: var(--space-2) var(--space-4) 0;
  border-bottom: 1px solid var(--c-line);
  background: var(--c-bg);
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
  position: relative;
  max-width: 62rem;
  margin: 0 auto;
  padding: var(--space-4);
  min-width: 0;
}

/* 慢路由骨架：覆盖内容列，不改变正文布局；300ms 内完成的切换不会出现 */
.route-skeleton {
  position: absolute;
  inset: 0;
  z-index: 55;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  overflow: hidden;
  background: var(--c-bg);
}
.route-skeleton__card {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: var(--space-4);
  border: 1px solid var(--c-line);
  border-radius: var(--radius-m);
  background: var(--c-surface);
}
.route-skeleton__bar {
  display: block;
  height: 0.72rem;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--c-surface-2) 25%, var(--c-line) 37%, var(--c-surface-2) 63%);
  background-size: 400% 100%;
  animation: skeleton-shimmer 1.2s ease-in-out infinite;
}
.route-skeleton__bar--title {
  width: 38%;
  height: 0.9rem;
}
.route-skeleton__bar--line {
  width: 92%;
}
.route-skeleton__bar--short {
  width: 62%;
}
@keyframes skeleton-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

.route-loading {
  position: fixed;
  z-index: 60;
  top: calc(4.25rem + env(safe-area-inset-top, 0px));
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.38rem 0.78rem;
  border: 1px solid var(--c-line);
  border-radius: 999px;
  background: var(--c-surface);
  box-shadow: 0 4px 14px rgba(50, 42, 34, 0.12);
  color: var(--c-ink-soft);
  font-size: 0.78rem;
  pointer-events: none;
}
.route-loading__dot {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 50%;
  background: var(--c-accent);
  animation: route-pulse 0.9s ease-in-out infinite;
}
@keyframes route-pulse {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}

/* 版权条：作为 .shell 的最后一员常驻底部，内容区自己滚，不会盖住正文 */
.copyright {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 2.25rem;
  padding: 0 var(--space-4);
  border-top: 1px solid var(--c-line);
  background: var(--c-surface);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  color: var(--c-ink-faint);
}

/* 版权条里的品牌名保持墨色，不走赭石；字形仍是行书 */
.copy-brand {
  color: var(--c-ink);
  font-size: 0.82rem;
  letter-spacing: 0.06em;
}
.copy-lic {
  margin-left: 0.3rem;
}

/* ---------- 手机 / 桌面切换 ---------- */

.only-mobile {
  display: none;
}

@media (max-width: 43.99rem) {
  .only-mobile {
    display: block;
  }
  .main-inner {
    padding: var(--space-3);
  }
  .route-skeleton {
    padding: var(--space-3);
  }
}

@media (min-width: 44rem) {
  .main-inner {
    padding: var(--space-4) var(--space-5) var(--space-5);
  }
}

/* 设备判定优先于宽度断点：手机开桌面网站、横屏时仍隐藏桌面壳 */
.app.is-phone .only-mobile {
  display: block;
}
.app.is-phone .main-inner {
  padding: var(--space-3);
}
.app.is-phone .route-skeleton {
  padding: var(--space-3);
}

/* 平板强制桌面边距，不因宽度小于 44rem 退回手机紧凑边距 */
.app.is-tablet .main-inner {
  padding: var(--space-4) var(--space-5) var(--space-5);
}

@media (prefers-reduced-motion: reduce) {
  .route-skeleton__bar {
    animation: none;
    background: var(--c-surface-2);
  }
}
</style>
