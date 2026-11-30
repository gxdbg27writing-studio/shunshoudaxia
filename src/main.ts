import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { initStorage } from './platform/storage/kv';
import { registerServiceWorker } from './platform/pwa';
import './ui/theme/tokens.css';

// 网页形态下注册 Service Worker；桌面 Tauri 里这个函数是空操作
registerServiceWorker();

/**
 * 先把本地数据（桌面来自 SQLite、网页来自 localStorage）读进内存，
 * 再动态加载依赖存储的模块，避免 i18n / 页面在数据到位前读到默认值。
 */
async function boot() {
  await initStorage();

  const [{ applyTheme, readTheme }, { default: App }, { router }, { i18n }] = await Promise.all([
    import('./ui/theme/theme'),
    import('./app.vue'),
    import('./ui/router'),
    import('./i18n'),
  ]);

  // 先落主题再挂载，避免首屏从标准主题闪一下
  applyTheme(readTheme());

  createApp(App).use(createPinia()).use(router).use(i18n).mount('#app');
}

boot();
