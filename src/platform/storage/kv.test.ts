import { beforeEach, describe, expect, it } from 'vitest';
import type { Backend } from './backend';
import { clearAllData, exportAllData, importData, initStorage, kv } from './kv';

function memoryBackend(seed: Record<string, string> = {}) {
  const store = new Map(Object.entries(seed));
  const calls: string[] = [];
  const backend: Backend = {
    async load() {
      return Object.fromEntries(store);
    },
    async set(key, value) {
      calls.push('set:' + key);
      store.set(key, value);
    },
    async remove(key) {
      calls.push('remove:' + key);
      store.delete(key);
    },
    async clear() {
      calls.push('clear');
      store.clear();
    },
  };
  return { backend, store, calls };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('存储层（内存缓存 + 后端落盘）', () => {
  beforeEach(async () => {
    await initStorage(memoryBackend().backend);
  });

  it('启动时把后端数据读进内存', async () => {
    const { backend } = memoryBackend({ 'ui.locale': JSON.stringify('en') });
    await initStorage(backend);
    expect(kv.get('ui.locale', 'zh-CN')).toBe('en');
  });

  it('读不存在的键返回默认值', () => {
    expect(kv.get('nope', 0)).toBe(0);
  });

  it('写入后内存立刻可读，并同步落后端', async () => {
    const { backend, store } = memoryBackend();
    await initStorage(backend);
    kv.set('shelf.options', '30');
    expect(kv.get('shelf.options', '')).toBe('30');
    await tick();
    expect(store.get('shelf.options')).toBe(JSON.stringify('30'));
  });

  it('删除同时在两端生效', async () => {
    const { backend, store } = memoryBackend({ 'app.lastAction': '{"a":1}' });
    await initStorage(backend);
    kv.remove('app.lastAction');
    expect(kv.get('app.lastAction', null)).toBeNull();
    await tick();
    expect(store.has('app.lastAction')).toBe(false);
  });

  it('导出拿到的是解析后的值', async () => {
    const { backend } = memoryBackend({
      'shelf.items': JSON.stringify([{ id: 'a1', name: '牛奶' }]),
      'ui.scale': JSON.stringify('large'),
    });
    await initStorage(backend);
    const data = exportAllData();
    expect((data['shelf.items'] as unknown[]).length).toBe(1);
    expect(data['ui.scale']).toBe('large');
  });

  it('导入会先清空再写入，且写入完成才返回', async () => {
    const { backend, store, calls } = memoryBackend({ 'ui.scale': JSON.stringify('small') });
    await initStorage(backend);
    await importData({ 'shelf.items': [{ id: 'b1' }], 'ui.locale': 'en' }, 'replace');
    expect(calls[0]).toBe('clear');
    expect(store.has('ui.scale')).toBe(false);
    expect(kv.get('ui.locale', '')).toBe('en');
    expect(store.size).toBe(2);
  });

  it('合并模式保留本地独有数据', async () => {
    const { backend, store } = memoryBackend({
      'shelf.items': JSON.stringify([{ id: 'a1' }, { id: 'a2' }]),
      'ui.scale': JSON.stringify('small'),
    });
    await initStorage(backend);
    await importData({ 'shelf.items': [{ id: 'a1', name: '改名' }] }, 'merge');
    const items = JSON.parse(store.get('shelf.items') ?? '[]') as { id: string; name?: string }[];
    expect(items.length).toBe(2);
    expect(items[0].name).toBe('改名');
    expect(store.get('ui.scale')).toBe(JSON.stringify('small'));
  });

  it('清空后两端都为空', async () => {
    const { backend, store } = memoryBackend({ a: '1', b: '2' });
    await initStorage(backend);
    await clearAllData();
    expect(store.size).toBe(0);
    expect(exportAllData()).toEqual({});
  });
});
