import { importInto } from '../../core/data/backup';
import type { Backend } from './backend';
import { isTauri } from './backend';
import type { KV } from './types';

/**
 * 统一存储入口：
 * - 桌面（Tauri）：SQLite app.db 的 kv 表
 * - 网页 / PWA：localStorage
 *
 * 内存里保存一份原始 JSON 串，读写同步；落盘异步，不阻塞界面。
 * 启动时先 initStorage() 把数据从后端灌进内存，再挂载页面。
 */
let cache = new Map<string, string>();
let backend: Backend | null = null;

export async function initStorage(override?: Backend): Promise<void> {
  if (override) {
    backend = override;
  } else if (isTauri()) {
    const { createTauriBackend } = await import('./tauri');
    backend = createTauriBackend();
  } else {
    const { createWebBackend } = await import('./web');
    backend = createWebBackend();
  }
  try {
    const loaded = await backend.load();
    cache = new Map(Object.entries(loaded));
  } catch (err) {
    console.error('[storage] 读取后端数据失败，先以空数据启动', err);
  }

  // 一次性迁移：桌面版首次切到 SQLite 时，把旧版留在 localStorage 的数据搬过来
  if (!override && isTauri() && cache.size === 0) {
    const { createWebBackend } = await import('./web');
    const legacy = await createWebBackend().load();
    if (Object.keys(legacy).length > 0) {
      cache = new Map(Object.entries(legacy));
      for (const [key, raw] of cache) {
        await backend.set(key, raw);
      }
      console.info('[storage] 已将旧版本地数据迁移到 SQLite，共', cache.size, '项');
    }
  }
}

export const kv: KV = {
  get<T>(key: string, fallback: T): T {
    const raw = cache.get(key);
    if (raw === undefined) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    const raw = JSON.stringify(value);
    cache.set(key, raw);
    void backend?.set(key, raw).catch((err) => {
      console.error('[storage] 写入失败', key, err);
    });
  },
  remove(key: string): void {
    cache.delete(key);
    void backend?.remove(key).catch((err) => {
      console.error('[storage] 删除失败', key, err);
    });
  },
};

export const StorageKeys = {
  shelfItems: 'shelf.items',
  shelfOptions: 'shelf.options',
  lastAction: 'app.lastAction',
  uiScale: 'ui.scale',
  uiTheme: 'ui.theme',
  locale: 'ui.locale',
  uiInstallHint: 'ui.installHint',
  uiConsent: 'ui.consent',
  records: 'app.records',
  rates: 'app.rates',
  farmPlans: 'farm.plans',
  farmSettings: 'farm.settings',
} as const;

/** 导出全部本地数据（键名不带前缀） */
export function exportAllData(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, raw] of cache) {
    try {
      out[key] = JSON.parse(raw);
    } catch {
      out[key] = raw;
    }
  }
  return out;
}

/** 整体替换（先清后端，再逐条写入，写完才返回） */
async function replaceAllData(data: Record<string, unknown>): Promise<void> {
  cache = new Map(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)]));
  if (!backend) return;
  await backend.clear();
  for (const [key, raw] of cache) {
    await backend.set(key, raw);
  }
}

export async function importData(data: Record<string, unknown>, mode: 'replace' | 'merge'): Promise<void> {
  await replaceAllData(importInto(exportAllData(), data, mode));
}

export async function clearAllData(): Promise<void> {
  await replaceAllData({});
}
