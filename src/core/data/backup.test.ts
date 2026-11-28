import { describe, expect, it } from 'vitest';
import {
  backupFileName,
  createBackup,
  importInto,
  parseBackup,
  stringifyBackup,
  summarize,
} from './backup';

const sample = {
  'shelf.items': [
    { id: 'a1', name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' },
    { id: 'a2', name: '面包', mode: 'prod', prod: '2026-11-18', shelf: '7天' },
  ],
  'shelf.options': '30',
  'ui.scale': 'medium',
  'ui.locale': 'zh-CN',
};

describe('备份文件结构', () => {
  it('生成后可原样解析回来', () => {
    const payload = createBackup(sample, '0.1.0', new Date('2026-11-28T01:30:00Z'));
    const parsed = parseBackup(stringifyBackup(payload));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.payload.data).toEqual(sample);
    expect(parsed.payload.version).toBe(1);
  });

  it('拒绝非法 JSON', () => {
    expect(parseBackup('not json').ok).toBe(false);
  });

  it('拒绝不认识的文件', () => {
    const r = parseBackup(JSON.stringify({ hello: 'world' }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe('schema');
  });

  it('拒绝未来版本，避免旧程序读坏新备份', () => {
    const r = parseBackup(
      JSON.stringify({ schema: 'ssdx.backup', version: 9, data: {} }),
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe('version');
  });

  it('空 data 拒绝', () => {
    const r = parseBackup(
      JSON.stringify({ schema: 'ssdx.backup', version: 1, data: [] }),
    );
    expect(r.ok).toBe(false);
  });
});

describe('导入模式', () => {
  const incoming = {
    'shelf.items': [
      { id: 'a1', name: '牛奶（新）', mode: 'prod', prod: '2026-11-21', shelf: '21天' },
      { id: 'a3', name: '饼干', mode: 'prod', prod: '2026-01-31', shelf: '10个月' },
    ],
    'shelf.options': '15',
  };

  it('覆盖：只剩导入的数据', () => {
    const out = importInto(sample, incoming, 'replace');
    expect(out['ui.locale']).toBeUndefined();
    expect((out['shelf.items'] as unknown[]).length).toBe(2);
  });

  it('合并：同 id 以导入为准，原有未涉及的数据保留', () => {
    const out = importInto(sample, incoming, 'merge');
    const items = out['shelf.items'] as { id: string; name: string }[];
    expect(items.length).toBe(3);
    expect(items.find((i) => i.id === 'a1')?.name).toBe('牛奶（新）');
    expect(items.find((i) => i.id === 'a2')?.name).toBe('面包');
    expect(out['ui.locale']).toBe('zh-CN');
    expect(out['shelf.options']).toBe('15');
  });

  it('数得清条数', () => {
    expect(summarize(sample).items).toBe(2);
  });

  it('文件名带日期', () => {
    expect(backupFileName(new Date(2026, 10, 28, 1, 30))).toBe(
      '顺手大匣-备份-20261128-0130.json',
    );
  });
});
