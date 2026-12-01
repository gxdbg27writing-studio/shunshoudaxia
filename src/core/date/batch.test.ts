import { describe, expect, it } from 'vitest';
import { normalizeLine, parseBatch, parseLine } from './batch';
import type { RawRow } from './types';

const one = (text: string, existing: RawRow[] = []) => parseLine(text, 1, existing);

describe('normalizeLine', () => {
  it('全角数字转半角', () => {
    expect(normalizeLine('２０２６')).toBe('2026');
  });

  it('中文逗号与制表符都变空格', () => {
    expect(normalizeLine('牛奶，2026-11-20\t21天')).toBe('牛奶 2026-11-20 21天');
  });

  it('各种横线统一成半角减号', () => {
    expect(normalizeLine('2026–11–20')).toBe('2026-11-20');
  });
});

describe('parseLine 基本形态', () => {
  it('名称 + 生产日 + 保质期', () => {
    const r = one('苏打饼干 2026-11-20 90天');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.row.row).toEqual({ name: '苏打饼干', mode: 'prod', prod: '2026-11-20', shelf: '90天' });
    }
  });

  it('名字里带空格不会被切断', () => {
    const r = one('鲜牛奶 950ml 2026/11/20 21天');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.row.name).toBe('鲜牛奶 950ml');
  });

  it('全角数字 + 中文年月日', () => {
    const r = one('酸奶 ２０２６年１１月２０日 ２１天');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.row.row.prod).toBe('2026-11-20');
      expect(r.row.row.shelf).toBe('21天');
    }
  });

  it('点分隔与英文单位', () => {
    const r = one('吐司 2026.11.20 7d');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.row.shelf).toBe('7d');
  });

  it('小时保质期也能批量解析', () => {
    const r = one('鲜奶 2026-11-20 12小时');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.row.shelf).toBe('12小时');
  });

  it('保质期写在日期前面', () => {
    const r = one('90天 苏打饼干 2026-11-20');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.row.name).toBe('苏打饼干');
  });

  it('名称尾部的冒号会被去掉', () => {
    const r = one('牛奶：2026-11-20 21天');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.row.name).toBe('牛奶');
  });

  it('只给名字与日期，名字为空也照收（交给界面兜底）', () => {
    const r = one('2026-11-20 30天');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.row.row.name).toBe('');
  });
});

describe('parseLine 到期模式', () => {
  it('两个日期 + 到期 → 生产日与到期日各就各位', () => {
    const r = one('吐司 2026-11-20 到期 2026-11-27');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.row.row.mode).toBe('exp');
      expect(r.row.row.prod).toBe('2026-11-20');
      expect(r.row.row.exp).toBe('2026-11-27');
    }
  });

  it('只说到期却只有一个日期 → 报 exp', () => {
    const r = one('牛奶 到期 2026-12-11');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue.reason).toBe('exp');
  });
});

describe('parseLine 失败原因', () => {
  it('没有日期 → date', () => {
    const r = one('苏打饼干 90天');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue.reason).toBe('date');
  });

  it('日期不合法 → date', () => {
    const r = one('牛奶 2026-02-30 21天');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue.reason).toBe('date');
  });

  it('没有保质期 → shelf', () => {
    const r = one('牛奶 2026-11-20');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue.reason).toBe('shelf');
  });

  it('保质期为零 → amount', () => {
    const r = one('牛奶 2026-11-20 0天');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue.reason).toBe('amount');
  });

  it('与已有清单重复 → duplicate', () => {
    const exist: RawRow[] = [{ name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' }];
    const r = one('牛奶 2026-11-20 21天', exist);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue.reason).toBe('duplicate');
  });
});

describe('parseBatch', () => {
  it('空行与注释跳过，行号按原文计算', () => {
    const text = ['# 注释不算', '', '苏打饼干 2026-11-20 90天', '牛奶 2026-11-20'].join('\n');
    const r = parseBatch(text);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].line).toBe(3);
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0].line).toBe(4);
    expect(r.issues[0].reason).toBe('shelf');
  });

  it('文本内重复自己也能拦住', () => {
    const text = ['牛奶 2026-11-20 21天', '牛奶 2026-11-20 21天'].join('\n');
    const r = parseBatch(text);
    expect(r.rows).toHaveLength(1);
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0].reason).toBe('duplicate');
    expect(r.issues[0].line).toBe(2);
  });

  it('混排：好行照收，坏行原样带出', () => {
    const text = [
      '苏打饼干 2026-11-20 90天',
      '鲜牛奶 950ml 2026-11-20 21天',
      '火腿肠 2026-11-20，6个月',
    ].join('\n');
    const r = parseBatch(text);
    expect(r.rows).toHaveLength(3);
    expect(r.issues).toHaveLength(0);
    expect(r.rows[2].row.shelf).toBe('6个月');
  });
});
