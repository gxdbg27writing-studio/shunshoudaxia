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
