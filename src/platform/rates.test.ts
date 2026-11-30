import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENCY_CODES, FALLBACK_RATES } from '../core/convert';
import { readCachedRates, readRates, refreshRates } from './rates';
import { kv, StorageKeys } from './storage/kv';

function okResponse(rates: Record<string, number>, baseCode = 'CNY') {
  return {
    ok: true,
    json: async () => ({ result: 'success', base_code: baseCode, rates }),
  } as Response;
}

describe('汇率：联网、缓存、离线的边界', () => {
  beforeEach(() => {
    kv.remove(StorageKeys.rates);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    kv.remove(StorageKeys.rates);
  });

  it('联网成功：归一化 24 种货币并写入缓存', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse({ USD: 0.15, TWD: 4.94, SEK: 1.53 })));
    const set = await refreshRates();
    expect(set.source).toBe('online');
    expect(set.rates.USD).toBe(0.15);
    expect(set.rates.TWD).toBe(4.94);
    expect(set.rates.CNY).toBe(1);
    expect(Object.keys(set.rates)).toHaveLength(CURRENCY_CODES.length);

    const cached = readRates();
    expect(cached.source).toBe('online');
    expect(cached.rates.USD).toBe(0.15);

    kv.set(StorageKeys.rates, {
      rates: { ...FALLBACK_RATES, USD: 0.15 },
      at: Date.now() - 13 * 60 * 60 * 1000,
      fetchedOnline: true,
    });
    expect(readRates().source).toBe('cache');
  });

  it('联网失败：有缓存就保留缓存，没有就回退内置值', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const first = await refreshRates();
    expect(first.source).toBe('fallback');
    expect(first.rates).toEqual(FALLBACK_RATES);

    kv.set(StorageKeys.rates, { rates: { ...FALLBACK_RATES, USD: 0.2 }, at: 123456 });
    const cached = await refreshRates();
    expect(cached.source).toBe('cache');
    expect(cached.at).toBe(123456);
    expect(cached.rates.USD).toBe(0.2);
    expect(readCachedRates()?.rates.USD).toBe(0.2);
  });

  it('HTTP 失败或基准币种不对，都不写入缓存', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false } as Response));
    expect((await refreshRates()).source).toBe('fallback');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse({ USD: 0.15 }, 'USD')));
    expect((await refreshRates()).source).toBe('fallback');
    expect(readCachedRates()).toBeNull();
  });
});
