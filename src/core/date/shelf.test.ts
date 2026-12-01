/**
 * 商品日期内核回归测试
 * 与 prototype 阶段 test-core.mjs 的 69 项断言一一对应，迁移时保持语义不变。
 */
import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  diffDays,
  evaluateRow,
  fmtDate,
  fmtDateTime,
  nearThreshold,
  normalizeTime,
  parseDate,
  parseShelf,
  shelfToExpiry,
} from './shelf';
import type { EvalOptions } from './types';

describe('日期解析', () => {
  it('2026-11-20', () => expect(parseDate('2026-11-20')).toEqual({ y: 2026, m: 11, d: 20 }));
  it('2026/11/5', () => expect(parseDate('2026/11/5')).toEqual({ y: 2026, m: 11, d: 5 }));
  it('20261120', () => expect(parseDate('20261120')).toEqual({ y: 2026, m: 11, d: 20 }));
  it('2026年11月20日', () => expect(parseDate('2026年11月20日')).toEqual({ y: 2026, m: 11, d: 20 }));
  it('11-20 走当年', () => expect(parseDate('11-20')).not.toBeNull());
  it('非法 2026-02-30', () => expect(parseDate('2026-02-30')).toBeNull());
  it('空串', () => expect(parseDate('')).toBeNull());
  it('13 月', () => expect(parseDate('2026-13-01')).toBeNull());

  it('多格式（-23）：点分、下划线、中文年月、带时间、全角、不带年', () => {
    expect(parseDate('2026.11.20')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseDate('2026_11_20')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseDate('2026年11月20')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseDate('2026年11月20日 星期五')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseDate('2026-11-20T08:00:00Z')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseDate('２０２６－１１－２０')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseDate('2026/11/5')).toEqual({ y: 2026, m: 11, d: 5 });
    expect(parseDate('11月20日')).toEqual({ y: new Date().getFullYear(), m: 11, d: 20 });
    expect(parseDate('11/20')).toEqual({ y: new Date().getFullYear(), m: 11, d: 20 });
    expect(parseDate('  2026-11-20  ')).toEqual({ y: 2026, m: 11, d: 20 });
    // 仍然拒绝瞎写
    expect(parseDate('昨天')).toBeNull();
    expect(parseDate('2026-11')).toBeNull();
    expect(parseDate('20-11-26')).toBeNull();
  });
});

describe('自然月加法与月末对齐', () => {
  it('2026-01-31 + 1月 = 2-28', () =>
    expect(addMonths({ y: 2026, m: 1, d: 31 }, 1)).toEqual({ y: 2026, m: 2, d: 28 }));
  it('2024-01-31 + 1月 = 2-29（闰年）', () =>
    expect(addMonths({ y: 2024, m: 1, d: 31 }, 1)).toEqual({ y: 2024, m: 2, d: 29 }));
  it('2026-12-31 + 1月 跨年', () =>
    expect(addMonths({ y: 2026, m: 12, d: 31 }, 1)).toEqual({ y: 2027, m: 1, d: 31 }));
  it('2026-08-31 + 6月', () =>
    expect(addMonths({ y: 2026, m: 8, d: 31 }, 6)).toEqual({ y: 2027, m: 2, d: 28 }));
  it('2026-03-01 - 1月', () =>
    expect(addMonths({ y: 2026, m: 3, d: 1 }, -1)).toEqual({ y: 2026, m: 2, d: 1 }));
  it('2026-01-15 + 12月', () =>
    expect(addMonths({ y: 2026, m: 1, d: 15 }, 12)).toEqual({ y: 2027, m: 1, d: 15 }));
});

describe('差值', () => {
  it('跨月 21 天', () => expect(diffDays({ y: 2026, m: 11, d: 20 }, { y: 2026, m: 12, d: 11 })).toBe(21));
  it('跨年 1 天', () => expect(diffDays({ y: 2026, m: 12, d: 31 }, { y: 2027, m: 1, d: 1 })).toBe(1));
  it('闰年 2 月 29 天', () => expect(diffDays({ y: 2024, m: 2, d: 1 }, { y: 2024, m: 3, d: 1 })).toBe(29));
  it('平年 2 月 28 天', () => expect(diffDays({ y: 2026, m: 2, d: 1 }, { y: 2026, m: 3, d: 1 })).toBe(28));
  it('addDays 负数跨月', () =>
    expect(addDays({ y: 2026, m: 12, d: 1 }, -1)).toEqual({ y: 2026, m: 11, d: 30 }));
});

describe('生产时间', () => {
  it('时间默认 00:00', () => expect(normalizeTime('')).toBe('00:00'));
  it('空值默认 00:00', () => expect(normalizeTime(undefined)).toBe('00:00'));
  it('接受 08:30', () => expect(normalizeTime('08:30')).toBe('08:30'));
  it('接受 23:59', () => expect(normalizeTime('23:59')).toBe('23:59'));
  it('拒绝 24:00 / 8:30 / 乱写', () => {
    expect(normalizeTime('24:00')).toBe('00:00');
    expect(normalizeTime('8:30')).toBe('00:00');
    expect(normalizeTime('abc')).toBe('00:00');
  });
  it('日期时间展示到时分', () =>
    expect(fmtDateTime({ y: 2026, m: 11, d: 20 }, '08:30')).toBe('2026-11-20 08:30'));
  it('无时间时只显示日期', () => expect(fmtDateTime({ y: 2026, m: 11, d: 20 })).toBe('2026-11-20'));
});

describe('保质期解析', () => {
  it('21天', () => expect(parseShelf('21天')).toEqual({ n: 21, unit: 'day' }));
  it('6个月', () => expect(parseShelf('6个月')).toEqual({ n: 6, unit: 'month' }));
  it('1年', () => expect(parseShelf('1年')).toEqual({ n: 1, unit: 'year' }));
  it('2周', () => expect(parseShelf('2周')).toEqual({ n: 2, unit: 'week' }));
  it('12小时', () => expect(parseShelf('12小时')).toEqual({ n: 12, unit: 'hour' }));
  it('24h', () => expect(parseShelf('24h')).toEqual({ n: 24, unit: 'hour' }));
  it('7d', () => expect(parseShelf('7d')).toEqual({ n: 7, unit: 'day' }));
  it('21 days', () => expect(parseShelf('21 days')).toEqual({ n: 21, unit: 'day' }));
  it('0天非法', () => expect(parseShelf('0天')).toBeNull());
  it('乱写非法', () => expect(parseShelf('很久')).toBeNull());
});

describe('到期日推导', () => {
  it('11-20 + 21天 = 12-11', () =>
    expect(shelfToExpiry({ y: 2026, m: 11, d: 20 }, { n: 21, unit: 'day' }, false)).toEqual({
      y: 2026,
      m: 12,
      d: 11,
    }));
  it('含生产当天减 1 天', () =>
    expect(shelfToExpiry({ y: 2026, m: 11, d: 20 }, { n: 21, unit: 'day' }, true)).toEqual({
      y: 2026,
      m: 12,
      d: 10,
    }));
  it('小时按 24 小时折 1 天，向上取整', () =>
    expect(shelfToExpiry({ y: 2026, m: 11, d: 20 }, { n: 1, unit: 'hour' }, false)).toEqual({
      y: 2026,
      m: 11,
      d: 21,
    }));
  it('11-01 + 6个月', () =>
    expect(shelfToExpiry({ y: 2026, m: 11, d: 1 }, { n: 6, unit: 'month' }, false)).toEqual({
      y: 2027,
      m: 5,
      d: 1,
    }));
  it('01-31 + 10个月 = 11-30', () =>
    expect(shelfToExpiry({ y: 2026, m: 1, d: 31 }, { n: 10, unit: 'month' }, false)).toEqual({
      y: 2026,
      m: 11,
      d: 30,
    }));
  it('1年 = 12月', () =>
    expect(shelfToExpiry({ y: 2026, m: 11, d: 20 }, { n: 1, unit: 'year' }, false)).toEqual({
      y: 2027,
      m: 11,
      d: 20,
    }));
  it('2周 = 14天', () =>
    expect(shelfToExpiry({ y: 2026, m: 11, d: 20 }, { n: 2, unit: 'week' }, false)).toEqual({
      y: 2026,
      m: 12,
      d: 4,
    }));
});

describe('临期阈值（用户自填，默认空）', () => {
  it('null → null', () => expect(nearThreshold(null)).toBeNull());
  it('空串 → null', () => expect(nearThreshold('')).toBeNull());
  it('undefined → null', () => expect(nearThreshold(undefined)).toBeNull());
  it('0 是合法值', () => expect(nearThreshold(0)).toBe(0));
  it('负数 → null', () => expect(nearThreshold(-1)).toBeNull());
  it('字符串 30 → 30', () => expect(nearThreshold('30')).toBe(30));
});

const today = { y: 2026, m: 11, d: 27 };
const base: EvalOptions = { thresholdDays: null, includeFirst: false, acceptRule: false };

describe('整行计算（今天固定 2026-11-27，默认不设阈值）', () => {
  it('牛奶 21 天：到期 12-11、剩 14、安全', () => {
    const r = evaluateRow({ name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' }, base, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(fmtDate(r.exp)).toBe('2026-12-11');
    expect(r.remain).toBe(14);
    expect(r.status).toBe('safe');
  });

  it('面包 7 天：已过期', () => {
    const r = evaluateRow({ name: '面包', mode: 'prod', prod: '2026-11-18', shelf: '7天' }, base, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(fmtDate(r.exp)).toBe('2026-11-25');
    expect(r.remain).toBe(-2);
    expect(r.status).toBe('over');
  });

  it('火腿肠 90 天：到期跨年、安全', () => {
    const r = evaluateRow({ name: '火腿肠', mode: 'prod', prod: '2026-10-30', shelf: '90天' }, base, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(fmtDate(r.exp)).toBe('2027-01-28');
    expect(r.status).toBe('safe');
  });

  it('酸奶 6 个月：threshold 为 null', () => {
    const r = evaluateRow({ name: '酸奶', mode: 'prod', prod: '2026-11-01', shelf: '6个月' }, base, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(fmtDate(r.exp)).toBe('2027-05-01');
    expect(r.threshold).toBeNull();
  });

  it('饼干 1-31+10月：今天剩 3 天，未设阈值算安全', () => {
    const r = evaluateRow({ name: '饼干', mode: 'prod', prod: '2026-01-31', shelf: '10个月' }, base, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(fmtDate(r.exp)).toBe('2026-11-30');
    expect(r.remain).toBe(3);
    expect(r.status).toBe('safe');
  });

  it('到期日模式：今天到期单独成档、总天数 7', () => {
    const r = evaluateRow(
      { name: '直接到期', mode: 'exp', prod: '2026-11-20', exp: '2026-11-27' },
      base,
      today,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.remain).toBe(0);
    expect(r.status).toBe('due');
    expect(r.totalDays).toBe(7);
  });
});

describe('用户填入阈值后启用临期', () => {
  const t30: EvalOptions = { ...base, thresholdDays: 30 };

  it('剩 14 天 → 临期', () => {
    const r = evaluateRow({ name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' }, t30, today);
    expect(r.ok && r.status).toBe('near');
  });
  it('剩 62 天 → 安全', () => {
    const r = evaluateRow({ name: '火腿肠', mode: 'prod', prod: '2026-10-30', shelf: '90天' }, t30, today);
    expect(r.ok && r.status).toBe('safe');
  });
  it('剩 3 天 → 临期', () => {
    const r = evaluateRow({ name: '饼干', mode: 'prod', prod: '2026-01-31', shelf: '10个月' }, t30, today);
    expect(r.ok && r.status).toBe('near');
  });
  it('等于阈值算临期', () => {
    const r = evaluateRow(
      { name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' },
      { ...base, thresholdDays: 14 },
      today,
    );
    expect(r.ok && r.status).toBe('near');
  });
  it('低于阈值一天算安全', () => {
    const r = evaluateRow(
      { name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' },
      { ...base, thresholdDays: 13 },
      today,
    );
    expect(r.ok && r.status).toBe('safe');
  });
  it('阈值 0：今天到期归入 due，不再和临期混在一起', () => {
    const r = evaluateRow(
      { name: '直接到期', mode: 'exp', prod: '2026-11-20', exp: '2026-11-27' },
      { ...base, thresholdDays: 0 },
      today,
    );
    expect(r.ok && r.status).toBe('due');
  });
  it('阈值 0：剩 14 天算安全', () => {
    const r = evaluateRow(
      { name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' },
      { ...base, thresholdDays: 0 },
      today,
    );
    expect(r.ok && r.status).toBe('safe');
  });
  it('已过期永远 over，与阈值无关', () => {
    const r = evaluateRow(
      { name: '面包', mode: 'prod', prod: '2026-11-18', shelf: '7天' },
      { ...base, thresholdDays: 45 },
      today,
    );
    expect(r.ok && r.status).toBe('over');
  });
  it('清空阈值回退为不判临期', () => {
    const r = evaluateRow(
      { name: '牛奶', mode: 'prod', prod: '2026-11-20', shelf: '21天' },
      { ...base, thresholdDays: '' },
      today,
    );
    expect(r.ok && r.status).toBe('safe');
  });
  it('2/3 验收规则给出明确结论', () => {
    const r = evaluateRow(
      { name: '今天+2/3', mode: 'prod', prod: '2026-11-01', shelf: '30天' },
      { ...base, acceptRule: true },
      today,
    );
    expect(r.ok && (r.accept === 'yes' || r.accept === 'no')).toBe(true);
  });
});

describe('非法输入不抛异常', () => {
  it('空生产日', () => {
    expect(evaluateRow({ mode: 'prod', prod: '', shelf: '21天' }, base, today).ok).toBe(false);
  });
  it('保质期乱写', () => {
    expect(evaluateRow({ mode: 'prod', prod: '2026-11-20', shelf: 'abc' }, base, today).ok).toBe(false);
  });
  it('到期日早于生产日', () => {
    expect(evaluateRow({ mode: 'exp', prod: '2026-11-20', exp: '2026-11-01' }, base, today).ok).toBe(false);
  });
});
