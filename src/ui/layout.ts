/**
 * 设备布局判定：手机优先于纯宽度断点。
 *
 * 为什么不能只看 width：
 * - 手机浏览器开「桌面网站」时，布局视口会变成 980px，但 screen 短边仍是手机尺寸；
 * - 手机横屏时宽度可能超过 704px；
 * - 微信等内置浏览器通常强制手机视口，所以只有微信看起来正常。
 *
 * 因此：手机 UA 或屏幕短边 ≤ 520px 时强制手机布局；桌面和平板保留宽度断点。
 */
export interface LayoutProbe {
  userAgent: string;
  screenWidth: number;
  screenHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  /** iPadOS 13+ 会伪装成 Macintosh，用触点数把平板捞回来 */
  maxTouchPoints?: number;
}

const PHONE_UA = /iPhone|iPod|Android.+Mobile|Windows Phone|HarmonyOS/i;

export function shouldUsePhoneLayout(probe: LayoutProbe): boolean {
  if (PHONE_UA.test(probe.userAgent)) return true;

  const shortSide = Math.min(
    probe.screenWidth || probe.viewportWidth,
    probe.screenHeight || probe.viewportHeight,
  );
  return shortSide > 0 && shortSide <= 520;
}

/**
 * 平板：桌面壳 + 路由按钮组，不走手机底栏，也不显示页面标签栏。
 * 只按设备特征判断，避免把 1280 桌面或手机横屏误判成平板。
 */
export function isTabletDevice(probe: LayoutProbe): boolean {
  if (/iPad/i.test(probe.userAgent)) return true;
  if (/Macintosh/.test(probe.userAgent) && (probe.maxTouchPoints ?? 0) > 1) return true;
  if (/Android/i.test(probe.userAgent) && !/Mobile/i.test(probe.userAgent)) return true;
  return false;
}
