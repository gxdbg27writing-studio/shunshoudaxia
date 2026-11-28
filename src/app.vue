<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { kv, StorageKeys } from './platform/storage/kv';
import { toggleLocale } from './i18n';
import UpdateHint from './ui/components/update-hint.vue';

type Scale = 'small' | 'medium' | 'large';
const SCALES: { key: Scale; value: number }[] = [
  { key: 'small', value: 0.92 },
  { key: 'medium', value: 1 },
  { key: 'large', value: 1.14 },
];

const NAV = [
  { id: 'home', name: 'home', glyph: '首', key: 'nav.home' },
  { id: 'settings', name: 'settings', glyph: '设', key: 'nav.settings' },
] as const;

const router = useRouter();
const route = useRoute();
const { t } = useI18n();

const scale = ref<Scale>(kv.get<Scale>(StorageKeys.uiScale, 'medium'));
const year = computed(() => new Date().getFullYear());

/** 设置归设置，其余（含各工具页）都算首页那一支 */
const active = computed(() => (route.path.startsWith('/settings') ? 'settings' : 'home'));

const title = computed(() => {
  if (route.name === 'settings') return t('settings.title');
  if (route.name === 'home') return t('nav.home');
  return t('shelf.title');
});

function applyScale(key: Scale) {
  const found = SCALES.find((s) => s.key === key) ?? SCALES[1];
  document.documentElement.style.setProperty('--fs-scale', String(found.value));
}

function setScale(key: Scale) {
  scale.value = key;
  applyScale(key);
  kv.set(StorageKeys.uiScale, key);
}

onMounted(() => applyScale(scale.value));

function go(name: string) {
  router.push({ name });
}

function onLang() {
  toggleLocale();
}
</script>

<template>
  <div class="app">
    <!-- 桌面：左侧菜单栏 -->
    <aside class="side">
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
          <span class="side-glyph">{{ item.glyph }}</span>
          <span class="side-label">{{ t(item.key) }}</span>
        </button>
      </nav>

      <p class="side-foot">0.1.0<br />GPL-3.0</p>
    </aside>

    <div class="shell">
      <header class="bar">
        <button class="bar-brand" type="button" @click="go('home')">
          <span class="seal">匣</span>
          <span class="bar-name">{{ t('app.name') }}</span>
        </button>
        <h1 class="bar-title">{{ title }}</h1>

        <div class="tools">
          <div class="scale" role="group" :aria-label="t('settings.scale')">
            <button
              v-for="s in SCALES"
              :key="s.key"
              type="button"
              :class="{ on: scale === s.key }"
              @click="setScale(s.key)"
            >
              {{ t('settings.' + s.key) }}
            </button>
          </div>
          <button class="lang" type="button" @click="onLang">{{ t('settings.lang') }}</button>
        </div>
      </header>

      <UpdateHint />

      <main class="main">
        <router-view />
      </main>

      <footer class="foot">
        <span>GPL-3.0 · {{ year }} 顺手大匣</span>
        <span class="local">数据只在本机</span>
      </footer>
    </div>

    <!-- 手机：底部导航 -->
    <nav class="tabbar" :aria-label="t('nav.menu')">
      <button
        v-for="item in NAV"
        :key="item.id"
        type="button"
        class="tab"
        :class="{ on: active === item.id }"
        @click="go(item.name)"
      >
        <span class="tab-glyph">{{ item.glyph }}</span>
        <span class="tab-label">{{ t(item.key) }}</span>
      </button>
    </nav>
  </div>
</template>

<style scoped>
.app {
  /* 100dvh 跟随移动端地址栏收放，避免底部被裁 */
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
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
  position: sticky; top: 0;
  height: 100vh; height: 100dvh;
}

.side-brand {
  display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
  background: none; border: 0; padding: 0; cursor: pointer;
}

.seal {
  width: 2.4rem; height: 2.4rem; display: grid; place-items: center;
  border: 1px solid var(--c-line-strong); border-radius: var(--radius-s);
  background: var(--c-surface); color: var(--c-accent);
  font-family: var(--font-body); font-size: 1.2rem; line-height: 1;
}

/* 侧栏在深色底上，印章换成浅色描边 */
.side-brand .seal {
  border-color: rgba(247, 244, 236, 0.28);
  background: rgba(247, 244, 236, 0.06);
  color: #f7f4ec;
}

.side-name {
  font-family: var(--font-body); font-size: 0.66rem; letter-spacing: 0.06em;
  color: rgba(247, 244, 236, 0.62);
}

.side-nav { display: flex; flex-direction: column; gap: var(--space-2); width: 100%; padding: 0 0.4rem; }

.side-item {
  width: 100%; padding: 0.55rem 0 0.5rem;
  display: flex; flex-direction: column; align-items: center; gap: 0.3rem;
  border: 1px solid transparent; border-radius: var(--radius-s);
  background: transparent; color: rgba(247, 244, 236, 0.78);
  cursor: pointer; transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}
.side-item:hover { background: rgba(247, 244, 236, 0.08); color: #fff; }
.side-item.on {
  background: var(--c-accent);
  border-color: rgba(247, 244, 236, 0.22);
  color: #fff;
  box-shadow: inset 3px 0 0 #f7f4ec;
}

.side-glyph {
  width: 1.9rem; height: 1.9rem; display: grid; place-items: center;
  border-radius: 50%; background: rgba(247, 244, 236, 0.12);
  font-family: var(--font-body); font-size: 0.95rem; line-height: 1;
}
.side-item.on .side-glyph { background: rgba(247, 244, 236, 0.22); }

.side-label { font-size: 0.72rem; letter-spacing: 0.04em; }

.side-foot {
  margin: auto 0 0; font-size: 0.6rem; line-height: 1.5; text-align: center;
  color: rgba(247, 244, 236, 0.38); letter-spacing: 0.04em;
}

/* ---------- 内容区 ---------- */

.shell { flex: 1; min-width: 0; display: flex; flex-direction: column; }

.bar {
  position: sticky; top: 0; z-index: 10;
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
  padding: calc(var(--space-3) + env(safe-area-inset-top, 0px)) var(--space-4) var(--space-3);
  background: color-mix(in srgb, var(--c-bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--c-line);
}

.bar-brand {
  display: flex; align-items: center; gap: var(--space-2);
  background: none; border: 0; padding: 0; cursor: pointer;
}
.bar-name { font-family: var(--font-body); font-size: 1rem; letter-spacing: 0.1em; color: var(--c-ink); }

.bar-title {
  display: none;
  margin: 0; font-family: var(--font-body); font-size: 1.05rem; font-weight: 400;
  letter-spacing: 0.14em; color: var(--c-ink);
}

.tools { display: flex; align-items: center; gap: var(--space-2); }

.scale {
  display: flex; border: 1px solid var(--c-line); border-radius: var(--radius-s);
  overflow: hidden; background: var(--c-surface);
}
.scale button {
  min-width: 2.25rem; min-height: 2.25rem; border: 0; background: transparent;
  color: var(--c-ink-soft); cursor: pointer; font-size: 0.85rem; transition: background 120ms ease;
}
.scale button.on { background: var(--c-accent); color: #fff; }

.lang {
  min-height: 2.25rem; padding: 0 var(--space-3);
  border: 1px solid var(--c-line); border-radius: var(--radius-s);
  background: var(--c-surface); color: var(--c-ink-soft); cursor: pointer; font-size: 0.85rem;
}

.main { flex: 1; width: 100%; max-width: 62rem; margin: 0 auto; padding: var(--space-4); }

.foot {
  display: flex; justify-content: center; gap: var(--space-3);
  padding: var(--space-3) var(--space-4) var(--space-4);
  font-size: 0.75rem; color: var(--c-ink-faint);
}

/* ---------- 手机底部导航 ---------- */

.tabbar {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 20;
  display: flex;
  padding: 0.35rem 0 calc(0.35rem + env(safe-area-inset-bottom, 0px));
  background: var(--c-surface);
  border-top: 1px solid var(--c-line);
}

.tab {
  flex: 1; min-height: 3rem;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.18rem;
  border: 0; background: none; color: var(--c-ink-faint);
  cursor: pointer; transition: color 140ms ease;
}

.tab-glyph {
  width: 1.55rem; height: 1.55rem; display: grid; place-items: center;
  border-radius: 50%; font-family: var(--font-body); font-size: 0.9rem; line-height: 1;
  background: transparent; color: inherit; transition: background 140ms ease, color 140ms ease;
}
.tab.on { color: var(--c-accent); }
.tab.on .tab-glyph { background: var(--c-accent-soft); }
.tab-label { font-size: 0.74rem; letter-spacing: 0.04em; }
.tab.on .tab-label { font-weight: 500; }

@media (max-width: 43.99rem) {
  /* 手机：底部导航占位，避免最后一条内容被遮住 */
  .shell { padding-bottom: calc(3.7rem + env(safe-area-inset-bottom, 0px)); }
  .bar { padding: calc(var(--space-2) + env(safe-area-inset-top, 0px)) var(--space-3) var(--space-2); }
  .main { padding: var(--space-3); }
  .foot { display: none; }
}

@media (min-width: 44rem) {
  .tabbar { display: none; }
  .side { display: flex; }
  .bar-brand { display: none; }
  .bar-title { display: block; }
}
</style>

