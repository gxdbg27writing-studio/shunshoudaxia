/**
 * 整包备份：导出 / 解析 / 合并。
 * 纯函数，不碰 DOM，方便单测；真正的落盘与选文件在 UI 层。
 */

export const BACKUP_SCHEMA = 'ssdx.backup';
export const BACKUP_VERSION = 1;
export const APP_VERSION = '0.1.0';

export interface BackupPayload {
  schema: string;
  version: number;
  app: string;
  appVersion: string;
  exportedAt: string;
  data: Record<string, unknown>;
}

export type ParseResult =
  | { ok: true; payload: BackupPayload }
  | { ok: false; reason: 'json' | 'schema' | 'version' | 'shape' };

export function createBackup(
  data: Record<string, unknown>,
  appVersion: string = APP_VERSION,
  now: Date = new Date(),
): BackupPayload {
  return {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    app: 'shunshoudaxia',
    appVersion,
    exportedAt: now.toISOString(),
    data,
  };
}

export function stringifyBackup(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'json' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, reason: 'shape' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schema !== BACKUP_SCHEMA) return { ok: false, reason: 'schema' };
  if (typeof obj.version !== 'number' || obj.version < 1) {
    return { ok: false, reason: 'version' };
  }
  if (obj.version > BACKUP_VERSION) return { ok: false, reason: 'version' };
  if (typeof obj.data !== 'object' || obj.data === null || Array.isArray(obj.data)) {
    return { ok: false, reason: 'shape' };
  }
  return { ok: true, payload: obj as unknown as BackupPayload };
}

/** 合并时按 id 去重的列表型数据 */
const MERGE_LIST_KEYS = ['shelf.items'];

function asList(value: unknown): Record<string, unknown>[] | null {
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : null;
}

/**
 * 覆盖式导入：原样替换全部键。
 * 合并式导入：普通键以导入值为准；列表按 id 去重，同 id 以导入值为准，原有多出的保留。
 */
export function importInto(
  current: Record<string, unknown>,
  incoming: Record<string, unknown>,
  mode: 'replace' | 'merge',
): Record<string, unknown> {
  if (mode === 'replace') return { ...incoming };

  const out: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(incoming)) {
    if (MERGE_LIST_KEYS.includes(key)) {
      const a = asList(current[key]) ?? [];
      const b = asList(value) ?? [];
      const byId = new Map<string, Record<string, unknown>>();
      for (const item of a) {
        const id = String(item.id ?? '');
        byId.set(id, item);
      }
      for (const item of b) {
        const id = String(item.id ?? '');
        byId.set(id, item);
      }
      out[key] = [...byId.values()];
      continue;
    }
    out[key] = value;
  }
  return out;
}

function pad(n: number): string {
  return n < 10 ? '0' + n : String(n);
}

/** 顺手大匣-备份-20261128-0130.json */
export function backupFileName(now: Date = new Date()): string {
  return `顺手大匣-备份-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;
}

export function summarize(data: Record<string, unknown>): { items: number; keys: number } {
  const items = asList(data['shelf.items'])?.length ?? 0;
  return { items, keys: Object.keys(data).length };
}
