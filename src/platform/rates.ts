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
}

/** 12 小时内不重复请求；进货币分类时先读缓存，过期再后台刷新 */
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
  const raw = kv.get<{ rates: Record<string, number>; at: number } | null>(StorageKeys.rates, null);
  if (!raw || !raw.rates || typeof raw.at !== 'number') return null;
  return { rates: normalize(raw.rates), at: raw.at, source: 'cache' };
}

export function ratesFresh(set: RateSet | null): boolean {
  return Boolean(set && Date.now() - set.at < TTL);
}

async function fetchOnline(): Promise<RateSet | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(ENDPOINT, { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (data.result !== 'success' || !data.rates) return null;
    const rates = normalize(data.rates);
    const at = Date.now();
    kv.set(StorageKeys.rates, { rates, at });
    return { rates, at, source: 'online' };
  } catch {
    return null;
  }
}

/** 优先缓存；过期时尝试联网；联网失败回退旧缓存或内置值 */
export async function loadRates(force = false): Promise<RateSet> {
  const cached = readCachedRates();
  if (!force && ratesFresh(cached)) return cached as RateSet;

  const online = await fetchOnline();
  if (online) return online;
  if (cached) return cached;
  return { rates: { ...FALLBACK_RATES }, at: Date.now(), source: 'fallback' };
}

export function fmtRateTime(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
