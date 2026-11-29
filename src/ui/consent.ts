/**
 * 首启协议同意状态。
 * 只在同意后写入，值带版本号：协议内容大改时把 VERSION 升一位，
 * 老用户会重新看到一次同意页（这是合规要求，不是 bug）。
 */
import { kv, StorageKeys } from '../platform/storage/kv';

export const CONSENT_VERSION = '1';

export function hasConsented(): boolean {
  return kv.get<string>(StorageKeys.uiConsent, '') === CONSENT_VERSION;
}

export function acceptConsent(): void {
  kv.set(StorageKeys.uiConsent, CONSENT_VERSION);
}
