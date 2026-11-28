import type { Backend } from './backend';

const PREFIX = 'ssdx.';

/** 网页 / PWA：沿用 localStorage，键名加 ssdx. 前缀 */
export function createWebBackend(): Backend {
  return {
    async load() {
      const out: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i += 1) {
        const full = localStorage.key(i);
        if (!full || !full.startsWith(PREFIX)) continue;
        const value = localStorage.getItem(full);
        if (value !== null) out[full.slice(PREFIX.length)] = value;
      }
      return out;
    },
    async set(key, value) {
      try {
        localStorage.setItem(PREFIX + key, value);
      } catch {
        /* 空间不足或隐私模式，忽略 */
      }
    },
    async remove(key) {
      localStorage.removeItem(PREFIX + key);
    },
    async clear() {
      for (let i = localStorage.length - 1; i >= 0; i -= 1) {
        const full = localStorage.key(i);
        if (full && full.startsWith(PREFIX)) localStorage.removeItem(full);
      }
    },
  };
}
