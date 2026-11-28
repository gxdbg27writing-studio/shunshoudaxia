import { invoke } from '@tauri-apps/api/core';
import type { Backend } from './backend';

/** 桌面：SQLite（app.db，kv 表），值仍是 JSON 字符串 */
export function createTauriBackend(): Backend {
  return {
    async load() {
      const rows = await invoke<Record<string, string>>('kv_all');
      return rows ?? {};
    },
    async set(key, value) {
      await invoke('kv_set', { key, value });
    },
    async remove(key) {
      await invoke('kv_remove', { key });
    },
    async clear() {
      await invoke('kv_clear');
    },
  };
}
