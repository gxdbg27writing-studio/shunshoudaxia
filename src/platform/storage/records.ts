/**
 * 操作记录：只留最近 100 条，最新的在最上面。
 * 每条记住「做了什么」和「对应的功能页」，点一下就能回到那个功能。
 */
import { kv, StorageKeys } from './kv';

export type RecordRoute = 'shelf' | 'convert' | 'notes';

export interface ActionRecord {
  id: string;
  at: number;
  text: string;
  route: RecordRoute;
}

export const RECORD_LIMIT = 100;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** 供列表展示：11-29 17:05 */
export function fmtRecordTime(at: number): string {
  const d = new Date(at);
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function loadRecords(): ActionRecord[] {
  const raw = kv.get<ActionRecord[]>(StorageKeys.records, []);
  return Array.isArray(raw) ? raw : [];
}

export function pushRecord(text: string, route: RecordRoute): void {
  const at = Date.now();
  const list = loadRecords().filter((r) => r && typeof r.at === 'number');
  list.unshift({
    id: `${at}-${Math.random().toString(16).slice(2, 6)}`,
    at,
    text,
    route,
  });
  kv.set(StorageKeys.records, list.slice(0, RECORD_LIMIT));
  // 顺带给首页留一条「上次操作」
  kv.set(StorageKeys.lastAction, { text, at: fmtRecordTime(at) });
}

export function clearRecords(): void {
  kv.set(StorageKeys.records, []);
  kv.set(StorageKeys.lastAction, null);
}
