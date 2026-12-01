import { describe, expect, it } from 'vitest';
import { isTabletDevice, shouldUsePhoneLayout } from './layout';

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

describe('isTabletDevice', () => {
  const tablet = {
    userAgent:
      'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    screenWidth: 768,
    screenHeight: 1024,
    viewportWidth: 768,
    viewportHeight: 1024,
    maxTouchPoints: 5,
  };

  it('iPad uses the tablet shell', () => {
    expect(isTabletDevice(tablet)).toBe(true);
  });

  it('Android tablet without Mobile uses the tablet shell', () => {
    expect(
      isTabletDevice({
        userAgent:
          'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        screenWidth: 800,
        screenHeight: 1280,
        viewportWidth: 800,
        viewportHeight: 1280,
        maxTouchPoints: 10,
      }),
    ).toBe(true);
  });

  it('iPadOS desktop-class Safari uses the tablet shell', () => {
    expect(
      isTabletDevice({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
        screenWidth: 820,
        screenHeight: 1180,
        viewportWidth: 820,
        viewportHeight: 1180,
        maxTouchPoints: 5,
      }),
    ).toBe(true);
  });

  it('Android phone and desktop are not tablets', () => {
    expect(
      isTabletDevice({
        userAgent:
          'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
        screenWidth: 412,
        screenHeight: 915,
        viewportWidth: 412,
        viewportHeight: 915,
        maxTouchPoints: 5,
      }),
    ).toBe(false);
    expect(
      isTabletDevice({
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        screenWidth: 1920,
        screenHeight: 1080,
        viewportWidth: 1280,
        viewportHeight: 800,
        maxTouchPoints: 0,
      }),
    ).toBe(false);
  });
});
