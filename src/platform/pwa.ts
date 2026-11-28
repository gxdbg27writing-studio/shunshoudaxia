import { isCapacitor, isTauri } from './storage/backend';

/** Chrome 系浏览器的安装事件，未在 TS 标准库中声明 */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let deferred: InstallPromptEvent | null = null;
const watchers = new Set<() => void>();

function notify() {
  watchers.forEach((fn) => fn());
}

if (typeof window !== 'undefined' && !isTauri() && !isCapacitor()) {
  window.addEventListener('beforeinstallprompt', (event) => {
    // 拦下来自己决定何时弹，避免浏览器把小横条顶在页面中间
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

/** 订阅安装能力变化（beforeinstallprompt 来得比首屏晚） */
export function onInstallPromptChange(fn: () => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}

export function hasInstallPrompt(): boolean {
  return deferred !== null;
}

export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferred) return 'unavailable';
  const evt = deferred;
  deferred = null;
  notify();
  await evt.prompt();
  const { outcome } = await evt.userChoice;
  return outcome;
}

/** 已经是"装好单独打开"的状态，就不用再提示 */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const ios = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mq || ios;
}

export type Platform = 'wechat' | 'ios' | 'other';

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/MicroMessenger|QQ\/|Weibo/i.test(ua)) return 'wechat';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  // iPadOS 13+ 的 UA 伪装成 Mac，用触点数区分
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'ios';
  return 'other';
}

/**
 * 注册 Service Worker。
 * 只在网页形态下注册：桌面 Tauri 自带资源，不需要也不应该接管。
 * 注意：非 HTTPS 且非 localhost 时浏览器会直接拒绝注册，这是平台限制。
 */
export function registerServiceWorker(): void {
  if (isTauri() || isCapacitor() || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    const url = new URL('sw.js', document.baseURI).href;
    navigator.serviceWorker
      .register(url)
      .then((reg) => {
        // 每半小时问一次有没有新版本，长开着的页面也能收到
        setInterval(() => void reg.update().catch(() => null), 30 * 60 * 1000);
      })
      .catch((err) => {
        console.warn('[pwa] Service Worker 注册失败（非 HTTPS 环境属正常）', err);
      });
  });

  // 页面打开时已经被旧 SW 管着，之后换了新 SW 才算"有新版本"
  const hadController = !!navigator.serviceWorker.controller;
  if (!hadController) return;

  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (done) return;
    done = true;
    updateReady = true;
    updateWatchers.forEach((fn) => fn());
  });
}

/** 新版本已接管，刷新即可用上 */
let updateReady = false;
const updateWatchers = new Set<() => void>();

export function isUpdateReady(): boolean {
  return updateReady;
}

export function onUpdateReadyChange(fn: () => void): () => void {
  updateWatchers.add(fn);
  if (updateReady) fn();
  return () => updateWatchers.delete(fn);
}

export function applyUpdate(): void {
  window.location.reload();
}

