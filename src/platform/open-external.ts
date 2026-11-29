/**
 * 打开站外链接：App 内走 Capacitor Browser（系统浏览器里打开，不接管 WebView），
 * 网页端退回 window.open。两者都失败时返回 false，由调用方给出「复制链接」的退路。
 */
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export async function openExternal(url: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url, presentationStyle: 'popover' });
      return true;
    } catch {
      // 插件不可用时继续往下试
    }
  }
  try {
    const w = window.open(url, '_blank', 'noopener,noreferrer');
    return !!w;
  } catch {
    return false;
  }
}
