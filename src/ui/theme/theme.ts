/**
 * 主题：护眼 / 深色 / 随系统 / 浅色（白底黑字）。
 *
 * - 存的是用户偏好：eye / dark / system / light
 * - 页面实际落的是解析后的主题：eye / dark / light
 * - system 用 prefers-color-scheme 解析，并监听设备深浅变化
 * - 旧版 normal 迁移到 eye，旧版 colorblind 迁移到 light，不允许未知值白屏
 */
import { reactive } from 'vue';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { kv, StorageKeys } from '../../platform/storage/kv';

export type ThemeMode = 'eye' | 'dark' | 'system' | 'light';
export type ResolvedTheme = 'eye' | 'dark' | 'light';

const KEY = StorageKeys.uiTheme;
const DEFAULT_THEME: ThemeMode = 'eye';

export interface ThemeOption {
  key: ThemeMode;
  labelKey: string;
  hintKey: string;
  /** 主题卡上的三枚预览色 */
  swatches: string[];
}

export const themes: ThemeOption[] = [
  {
    key: 'eye',
    labelKey: 'settings.themeEye',
    hintKey: 'settings.themeEyeHint',
    swatches: ['#faf3e6', '#9f4c19', '#322a22'],
  },
  {
    key: 'dark',
    labelKey: 'settings.themeDark',
    hintKey: 'settings.themeDarkHint',
    swatches: ['#141210', '#e0a46c', '#f4ede3'],
  },
  {
    key: 'system',
    labelKey: 'settings.themeSystem',
    hintKey: 'settings.themeSystemHint',
    swatches: ['#ffffff', '#315b7d', '#141210'],
  },
  {
    key: 'light',
    labelKey: 'settings.themeLight',
    hintKey: 'settings.themeLightHint',
    swatches: ['#ffffff', '#111111', '#6b6b6b'],
  },
];

/** 旧值兼容：normal → eye，colorblind → light，其余未知值回护眼 */
export function normalizeTheme(raw: unknown): ThemeMode {
  if (raw === 'normal' || raw === 'eye') return 'eye';
  if (raw === 'dark') return 'dark';
  if (raw === 'system') return 'system';
  if (raw === 'light' || raw === 'colorblind') return 'light';
  return DEFAULT_THEME;
}

/** 纯函数，便于单测；system 的深浅由调用方传入 */
export function resolveTheme(mode: ThemeMode, systemDark: boolean): ResolvedTheme {
  if (mode === 'system') return systemDark ? 'dark' : 'light';
  return mode;
}

function systemPrefersDark(): boolean {
  // 原生端以 Android uiMode 为准；WebView 的 prefers-color-scheme 在部分华为机型不跟随系统
  if (nativeSystemDark !== null) return nativeSystemDark;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readStoredTheme(): ThemeMode {
  const raw = kv.get<unknown>(KEY, DEFAULT_THEME);
  const next = normalizeTheme(raw);
  // 旧值只迁移一次，之后 localStorage / SQLite 里就是新值
  if (raw !== next) kv.set(KEY, next);
  return next;
}

export const theme = reactive({ mode: readStoredTheme() });

export function readTheme(): ThemeMode {
  return theme.mode;
}

let systemListenerBound = false;
let nativeSystemDark: boolean | null = null;

interface SystemBarsPlugin {
  setNavigationBar(options: { color: string; light: boolean }): Promise<void>;
  isSystemDark(): Promise<{ dark: boolean }>;
  addListener(eventName: 'systemThemeChanged', listener: (info: { dark: boolean }) => void): Promise<unknown>;
}

// 原生桥必须在模块加载时就注册好；动态 import 在华为 WebView 会被预加载链路卡住
const SystemBars = registerPlugin<SystemBarsPlugin>('SystemBars');

/** 原生端读系统深浅；Web/Tauri 直接跳过 */
export async function initSystemTheme(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  // SystemBars 是本项目 Android 侧的原生插件；iOS 没有注册同名插件，
  // 直接走 matchMedia，避免白等 800ms 超时。
  if (Capacitor.getPlatform() !== 'android') return;
  try {
    // 插件桥最慢给 800ms；超时就按浅色走，绝不卡住首屏
    const info = await Promise.race([
      SystemBars.isSystemDark(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 800)),
    ]);
    if (!info) return;
    nativeSystemDark = Boolean(info.dark);
    // 监听不要 await：注册失败只影响实时跟随，不影响启动
    void SystemBars.addListener('systemThemeChanged', (next) => {
      nativeSystemDark = Boolean(next?.dark);
      if (theme.mode === 'system') applyTheme('system');
    }).catch(() => undefined);
  } catch (err) {
    // WebView 原生桥不可用时回退 matchMedia
    console.warn('[theme] 系统深浅读取失败', err);
  }
}

function syncNativeStatusBar(resolved: ResolvedTheme): void {
  // 只在 Capacitor 原生端执行；网页/Tauri 没有状态栏插件，静默跳过
  void (async () => {
    try {
      if (!Capacitor.isNativePlatform()) return;
      const { StatusBar, Style } = await import('@capacitor/status-bar');
      const bg = resolved === 'dark' ? '#141210' : resolved === 'eye' ? '#faf3e6' : '#ffffff';
      // Capacitor 的 Style 指文字颜色：Dark = 深底浅字，Light = 浅底深字
      await StatusBar.setStyle({ style: resolved === 'dark' ? Style.Dark : Style.Light });
      if (Capacitor.getPlatform() === 'android') {
        await StatusBar.setBackgroundColor({ color: bg });
        // 系统导航栏没有官方 Capacitor 插件，走本机小插件，深色主题底部不再留纸色
        await SystemBars.setNavigationBar({ color: bg, light: resolved !== 'dark' });
      }
    } catch (err) {
      // 主题本身不能因为原生状态栏失败而回退
      console.warn('[theme] 状态栏同步失败', err);
    }
  })();
}

function bindSystemListener(): void {
  if (systemListenerBound) return;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  systemListenerBound = true;
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (theme.mode === 'system') applyTheme('system');
  });
}

/** 把主题落到 html 上；main.ts 在挂载前调用，避免首屏闪主题 */
export function applyTheme(mode: ThemeMode): void {
  const next = normalizeTheme(mode);
  theme.mode = next;
  const resolved = resolveTheme(next, systemPrefersDark());

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePreference = next;
    document.documentElement.style.colorScheme = resolved === 'dark' ? 'dark' : 'light';
  }

  bindSystemListener();
  syncNativeStatusBar(resolved);
}

/** 切换并记住；重开应用沿用 */
export function setTheme(mode: ThemeMode): void {
  applyTheme(mode);
  kv.set(KEY, theme.mode);
}
