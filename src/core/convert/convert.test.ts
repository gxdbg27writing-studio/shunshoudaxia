import { describe, expect, it } from 'vitest';
import {
  CURRENCY_CODES,
  FALLBACK_RATES,
  NUMBER_UNITS,
  UNITS,
  convert,
  convertAll,
  currencyUnits,
  fmtNumber,
  parseNumber,
  stepOf,
  unitSymbol,
  unitsFor,
} from './index';

describe('单位表', () => {
  it('重量：市制与生活单位齐全', () => {
    const keys = UNITS.weight.map((u) => u.key);
    expect(keys).toEqual(['t', 'kg', 'dan', 'jin', 'liang', 'qian', 'g', 'mg']);
    expect(convert(1, 'weight', 'dan', 'jin')).toBe(100);
    expect(convert(1, 'weight', 'jin', 'g')).toBe(500);
    expect(convert(1, 'weight', 'liang', 'g')).toBe(50);
    expect(convert(1, 'weight', 'qian', 'g')).toBe(5);
  });

  it('长度：公里不再裸键，市制齐全', () => {
    const list = UNITS.length;
    expect(list.map((u) => u.key)).toEqual(['km', 'li', 'm', 'dm', 'chi', 'cun', 'cm', 'mm']);
    expect(unitSymbol('length', 'km')).toBe('km');
    expect(convert(1, 'length', 'km', 'm')).toBe(1000);
    expect(convert(1, 'length', 'li', 'm')).toBe(500);
    expect(convert(1, 'length', 'chi', 'm')).toBeCloseTo(1 / 3, 12);
  });

  it('面积：亩/分/公顷关系正确', () => {
    expect(convert(1, 'area', 'mu', 'sqm')).toBeCloseTo(666.6666667, 6);
    expect(convert(1, 'area', 'ha', 'mu')).toBe(15);
    expect(convert(1, 'area', 'mu', 'fen')).toBeCloseTo(10, 12);
    expect(convert(1, 'area', 'sqkm', 'ha')).toBe(100);
  });

  it('体积容量：厨房近似单位与斗/吨水', () => {
    expect(convert(1, 'volume', 'bowl', 'ml')).toBe(250);
    expect(convert(1, 'volume', 'cup', 'ml')).toBe(240);
    expect(convert(1, 'volume', 'tbsp', 'ml')).toBe(15);
    expect(convert(1, 'volume', 'tsp', 'ml')).toBe(5);
    expect(convert(1, 'volume', 'dou', 'l')).toBe(10);
    expect(convert(1, 'volume', 'water_t', 'm3')).toBe(1);
  });

  it('日期与时间：时长口径明确', () => {
    expect(convert(1, 'datetime', 'year', 'day')).toBe(365);
    expect(convert(1, 'datetime', 'month', 'day')).toBe(30);
    expect(convert(1, 'datetime', 'week', 'day')).toBe(7);
    expect(convert(1, 'datetime', 'day', 'hour')).toBe(24);
    expect(convert(1, 'datetime', 'hour', 'min')).toBe(60);
    expect(convert(1, 'datetime', 'sec', 'ms')).toBe(1000);
  });

  it('速度：km/h 与 m/s 双向一致', () => {
    expect(convert(1, 'speed', 'mps', 'kmh')).toBeCloseTo(3.6, 12);
    expect(convert(36, 'speed', 'kmh', 'mps')).toBeCloseTo(10, 12);
    expect(convert(60, 'speed', 'kmh', 'kmmin')).toBeCloseTo(1, 12);
    expect(convert(1, 'speed', 'mps', 'mmin')).toBe(60);
  });

  it('电量：度、瓦时、兆瓦时', () => {
    expect(convert(1, 'electricity', 'kwh', 'wh')).toBe(1000);
    expect(convert(1, 'electricity', 'mwh', 'kwh')).toBe(1000);
    expect(convert(1, 'electricity', 'kwh', 'mwh')).toBe(0.001);
  });

  it('单价：份量越大单价越低', () => {
    expect(convert(10, 'price', 'jin', 'kg')).toBe(20);
    expect(convert(1, 'price', 'jin', 'g')).toBe(0.002);
    expect(convert(20, 'price', 'kg', 'jin')).toBe(10);
  });

  it('数字量级：个到千万亿', () => {
    expect(NUMBER_UNITS.map((u) => u.key)).toContain('n_wanyi');
    expect(convert(1, 'number', 'n_yi', 'n_ge')).toBe(100_000_000);
    expect(convert(1, 'number', 'n_shiyi', 'n_yi')).toBe(10);
    expect(convert(1, 'number', 'n_wanyi', 'n_yi')).toBe(10_000);
  });

  it('货币：16 个常用币种，人民币为基准', () => {
    const units = currencyUnits(FALLBACK_RATES);
    expect(units).toHaveLength(16);
    expect(CURRENCY_CODES).toEqual([
      'CNY',
      'USD',
      'HKD',
      'MOP',
      'TWD',
      'EUR',
      'GBP',
      'JPY',
      'KRW',
      'THB',
      'SGD',
      'MYR',
      'VND',
      'AUD',
      'CAD',
      'CHF',
    ]);
    expect(convert(1, 'currency', 'USD', 'CNY')).toBeCloseTo(1 / FALLBACK_RATES.USD, 9);
    expect(convert(1, 'currency', 'CNY', 'CNY')).toBe(1);
  });

  it('所有分类都有结果且按合理顺序排列', () => {
    for (const category of Object.keys(UNITS) as (keyof typeof UNITS)[]) {
      const list = unitsFor(category);
      expect(list.length).toBeGreaterThan(1);
      const result = convertAll(1, category, list[0].key);
      expect(result).not.toBeNull();
      expect(result!.length).toBe(list.length);
    }
    expect(convertAll(1, 'currency', 'CNY')).toHaveLength(CURRENCY_CODES.length);
    const numberKeys = convertAll(1, 'number', 'n_ge')!.map((r) => r.key);
    expect(numberKeys[0]).toBe('n_ge');
    expect(numberKeys[numberKeys.length - 1]).toBe('n_qianwanyi');
  });

  it('未知单位返回 null，不抛异常', () => {
    expect(convert(1, 'length', 'nope', 'm')).toBeNull();
    expect(convertAll(1, 'length', 'nope')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(parseNumber('1,234')).toBe(1234);
    expect(stepOf('length', 'nope')).toBe(1);
  });

  it('格式化：数字量级不缩成科学计数法', () => {
    expect(fmtNumber(1_234_567_890)).toBe('1,234,567,890');
    expect(fmtNumber(0.00123456789)).toBe('0.001235');
  });

  it('全单位往返误差在浮点容差内', () => {
    for (const category of Object.keys(UNITS) as (keyof typeof UNITS)[]) {
      const list = unitsFor(category);
      for (const a of list) {
        for (const b of list) {
          const once = convert(3.5, category, a.key, b.key);
          expect(once).not.toBeNull();
          const back = convert(once as number, category, b.key, a.key);
          expect(back as number).toBeCloseTo(3.5, 9);
        }
      }
    }
  });
});
