/**
 * 汇率：可选联网，拉不到就用缓存，再不行用内置保底值。
 * 只请求一个公开免 key 的接口（open.er-api.com），不传任何本地数据。
 */
import { kv, StorageKeys } from './storage/kv';
import { CURRENCY_CODES, FALLBACK_RATES, type CurrencyCode } from '../core/convert';

export interface RateSet {
  rates: Record<CurrencyCode, number>;
  at: number;
  source: 'online' | 'cache' | 'fallback';
  /** 缓存里的值是否来自一次成功的联网请求；只在 12 小时有效期内沿用 */
  fetchedOnline?: boolean;
}

/** 12 小时后视为过期；只用于提示，不自动联网 */
const TTL = 12 * 60 * 60 * 1000;
const ENDPOINT = 'https://open.er-api.com/v6/latest/CNY';

function normalize(input: Record<string, unknown>): Record<CurrencyCode, number> {
  const out = { ...FALLBACK_RATES };
  for (const code of CURRENCY_CODES) {
    const v = Number(input[code]);
    if (Number.isFinite(v) && v > 0) out[code] = v;
  }
  out.CNY = 1;
  return out;
}

export function readCachedRates(): RateSet | null {
  const raw = kv.get<{
    rates: Record<string, number>;
    at: number;
    fetchedOnline?: boolean;
  } | null>(StorageKeys.rates, null);
  if (!raw || !raw.rates || typeof raw.at !== 'number') return null;
  return {
    rates: normalize(raw.rates),
    at: raw.at,
    source: 'cache',
    fetchedOnline: raw.fetchedOnline === true,
  };
}

export function ratesFresh(set: RateSet | null): boolean {
  return Boolean(set && Date.now() - set.at < TTL);
}

async function fetchOnline(): Promise<RateSet | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(ENDPOINT, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      result?: string;
      base_code?: string;
      rates?: Record<string, number>;
    };
    if (data.result !== 'success' || !data.rates) return null;
    // 防止代理或接口异常时把别的基准币种当成人民币
    if (data.base_code && data.base_code !== 'CNY') return null;
    const rates = normalize(data.rates);
    const at = Date.now();
    kv.set(StorageKeys.rates, { rates, at, fetchedOnline: true });
    return { rates, at, source: 'online', fetchedOnline: true };
  } catch {
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** 只读：有缓存用缓存，没有缓存用内置参考值；不联网 */
export function readRates(): RateSet {
  const cached = readCachedRates();
  if (cached) {
    // 12 小时内保留「联网获取」的来源，别让用户刚更新完就看到「本地缓存」而误以为没成功
    if (cached.fetchedOnline && ratesFresh(cached)) return { ...cached, source: 'online' };
    return cached;
  }
  return { rates: { ...FALLBACK_RATES }, at: 0, source: 'fallback' };
}

/** 只在设置页「更新全部联网数据」里调用：明确联网，失败回退缓存或内置值 */
export async function refreshRates(): Promise<RateSet> {
  const cached = readCachedRates();
  const online = await fetchOnline();
  if (online) return online;
  if (cached) return cached;
  return { rates: { ...FALLBACK_RATES }, at: 0, source: 'fallback' };
}

export function fmtRateTime(at: number): string {
  if (!at) return '';
  const d = new Date(at);
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
