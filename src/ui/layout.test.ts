import { describe, expect, it } from 'vitest';
import { shouldUsePhoneLayout } from './layout';

const phone = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  screenWidth: 390,
  screenHeight: 844,
  viewportWidth: 390,
  viewportHeight: 844,
};

describe('shouldUsePhoneLayout', () => {
  it('iPhone portrait uses phone layout', () => {
    expect(shouldUsePhoneLayout(phone)).toBe(true);
  });

  it('iPhone with a wide desktop-site viewport still uses phone layout', () => {
    expect(shouldUsePhoneLayout({ ...phone, viewportWidth: 980, viewportHeight: 980 })).toBe(true);
  });

  it('Android phone uses phone layout', () => {
    expect(
      shouldUsePhoneLayout({
        userAgent:
          'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
        screenWidth: 412,
        screenHeight: 915,
        viewportWidth: 980,
        viewportHeight: 980,
      }),
    ).toBe(true);
  });

  it('desktop keeps desktop layout', () => {
    expect(
      shouldUsePhoneLayout({
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        screenWidth: 1920,
        screenHeight: 1080,
        viewportWidth: 1280,
        viewportHeight: 800,
      }),
    ).toBe(false);
  });

  it('iPad does not force phone layout', () => {
    expect(
      shouldUsePhoneLayout({
        userAgent:
          'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        screenWidth: 768,
        screenHeight: 1024,
        viewportWidth: 768,
        viewportHeight: 1024,
      }),
    ).toBe(false);
  });
});
