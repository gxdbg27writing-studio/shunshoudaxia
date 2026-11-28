/** 存储后端：桌面走 SQLite，网页走 localStorage，接口一致 */
export interface Backend {
  load(): Promise<Record<string, string>>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
}

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** 装成 APK 后的形态（Capacitor 原生壳），WebView 里跑同一份前端 */
export function isCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return !!cap?.isNativePlatform?.();
}

/** 任一原生壳（桌面 Tauri / 安卓 APK）：都不需要 PWA 的安装与更新提示 */
export function isNativeShell(): boolean {
  return isTauri() || isCapacitor();
}
