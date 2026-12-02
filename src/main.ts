import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { initStorage } from './platform/storage/kv';
import { registerServiceWorker } from './platform/pwa';
import { bindFarmNotificationActions, syncFarmNotifications } from './platform/farm-notify';
import './ui/theme/tokens.css';

// 网页形态下注册 Service Worker；桌面 Tauri 里这个函数是空操作
registerServiceWorker();

/** 首屏品牌占位：交给启动动画脚本收尾；脚本不存在时保留旧版淡出兜底 */
function dismissBootSplash() {
  const splash = document.getElementById('boot-splash');
  if (!splash) return;
  const api = (window as unknown as { __ssdxBootSplash?: { ready?: () => void } }).__ssdxBootSplash;
  if (api?.ready) {
    api.ready();
    return;
  }
  splash.classList.add('is-out');
  window.setTimeout(() => splash.remove(), 260);
}

/**
 * 先把本地数据（桌面来自 SQLite、网页来自 localStorage）读进内存，
 * 再动态加载依赖存储的模块，避免 i18n / 页面在数据到位前读到默认值。
 */
async function boot() {
  await initStorage();
  // 通知动作可能从冷启动直接进来，先挂监听；读取失败也不阻塞主界面。
  void bindFarmNotificationActions().catch((err) => console.warn('[boot] 通知动作监听失败', err));

  const [{ applyTheme, initSystemTheme, readTheme }, { default: App }, { router }, { i18n }] =
    await Promise.all([
      import('./ui/theme/theme'),
      import('./app.vue'),
      import('./ui/router'),
      import('./i18n'),
    ]);

  // 先用已保存主题上屏，绝不等待原生桥；随后在后台校正「随系统」
  applyTheme(readTheme());
  createApp(App).use(createPinia()).use(router).use(i18n).mount('#app');
  requestAnimationFrame(dismissBootSplash);

  // 权限已有时重排未来 30 天；没权限不主动弹窗，等用户在农事页点开启。
  void syncFarmNotifications().catch((err) => console.warn('[boot] 农事提醒重排失败', err));

  void initSystemTheme().then(() => {
    if (readTheme() === 'system') applyTheme('system');
  });
}

boot().catch((err) => {
  console.error('[boot] 启动失败', err);
  const line = document.querySelector('.boot-splash__line');
  if (line) line.textContent = '打开失败，请刷新重试';
});
