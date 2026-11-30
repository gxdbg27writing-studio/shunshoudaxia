import { describe, expect, it } from 'vitest';
import {
  CURRENCY_CODES,
  convert,
  convertAll,
  currencyUnits,
  FALLBACK_RATES,
  fmt,
  parseNumber,
  stepOf,
  UNITS,
} from './index';

describe('单位换算：与国标/市制口径一致', () => {
  it('重量：斤两钱克制', () => {
    expect(convert(1, 'weight', 'jin', 'g')).toBe(500);
    expect(convert(1, 'weight', 'jin', 'liang')).toBe(10);
    expect(convert(1, 'weight', 'liang', 'qian')).toBe(10);
    expect(convert(1, 'weight', 'qian', 'g')).toBe(5);
    expect(convert(1, 'weight', 'kg', 'jin')).toBe(2);
    expect(convert(2, 'weight', 'kg', 'g')).toBe(2000);
    expect(convert(500, 'weight', 'g', 'jin')).toBe(1);
    expect(convert(0.5, 'weight', 'kg', 'liang')).toBe(10);
  });

  it('长度：尺寸米厘', () => {
    expect(convert(3, 'length', 'chi', 'm')).toBeCloseTo(1, 12);
    expect(convert(1, 'length', 'm', 'chi')).toBeCloseTo(3, 12);
    expect(convert(1, 'length', 'cun', 'cm')).toBeCloseTo(10 / 3, 10);
    expect(convert(30, 'length', 'cun', 'chi')).toBeCloseTo(3, 12);
    expect(convert(1, 'length', 'm', 'cm')).toBe(100);
    expect(convert(1, 'length', 'li', 'm')).toBe(500);
    expect(convert(100, 'length', 'cm', 'm')).toBe(1);
  });

  it('面积：亩分公顷与英亩、平方英尺', () => {
    expect(convert(1, 'area', 'mu', 'sqm')).toBeCloseTo(666.6666667, 6);
    expect(convert(1, 'area', 'ha', 'mu')).toBeCloseTo(15, 10);
    expect(convert(1, 'area', 'mu', 'fen')).toBeCloseTo(10, 10);
    expect(convert(1, 'area', 'ha', 'sqm')).toBe(10000);
    expect(convert(100, 'area', 'sqm', 'mu')).toBeCloseTo(0.15, 10);
    expect(convert(1, 'area', 'acre', 'sqft')).toBeCloseTo(43560, 8);
    expect(convert(1, 'area', 'sqmi', 'acre')).toBeCloseTo(640, 10);
    expect(convert(1, 'area', 'ha', 'are')).toBe(100);
    expect(convert(1, 'area', 'sqm', 'sqcm')).toBeCloseTo(10000, 10);
  });

  it('单价：元每斤与元每公斤', () => {
    expect(convert(5, 'price', 'jin', 'kg')).toBe(10);
    expect(convert(10, 'price', 'kg', 'jin')).toBe(5);
    expect(convert(1, 'price', 'jin', 'g')).toBeCloseTo(0.002, 12);
    expect(convert(1, 'price', 'g', 'kg')).toBe(1000);
  });

  it('单价：按两、按 100 克、按半斤报价也能换', () => {
    // 10 元一两（一斤十两）→ 100 元一斤、200 元一公斤、20 元一百克
    expect(convert(10, 'price', 'liang', 'jin')).toBe(100);
    expect(convert(10, 'price', 'liang', 'kg')).toBe(200);
    expect(convert(10, 'price', 'liang', 'g100')).toBe(20);
    // 10 元一百克 → 50 元一斤、100 元一公斤
    expect(convert(10, 'price', 'g100', 'jin')).toBe(50);
    expect(convert(10, 'price', 'g100', 'kg')).toBe(100);
    // 半斤价与斤价是 2 倍关系
    expect(convert(8, 'price', 'banjin', 'jin')).toBe(16);
    expect(convert(16, 'price', 'jin', 'banjin')).toBe(8);
    // 按克报价换算成一两要乘 50
    expect(convert(2, 'price', 'g', 'liang')).toBe(100);
  });

  it('非法输入不抛错', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(convert(Number.NaN, 'weight', 'jin', 'g')).toBeNull();
    expect(convert(1, 'weight', 'jin', '不存在的单位')).toBeNull();
    expect(convertAll(1, 'weight', 'xx')).toBeNull();
  });

  it('体积、时间、英制与货币', () => {
    // 体积先统一到毫升：1 升 = 1000 毫升，1 加仑 = 3.785411784 升
    expect(convert(1, 'volume', 'l', 'ml')).toBe(1000);
    expect(convert(1, 'volume', 'gal', 'l')).toBeCloseTo(3.785411784, 9);
    expect(convert(1, 'volume', 'm3', 'l')).toBe(1000);
    // 时间先统一到秒
    expect(convert(1, 'time', 'hour', 'min')).toBe(60);
    expect(convert(1, 'time', 'day', 'hour')).toBe(24);
    expect(convert(1, 'time', 'week', 'day')).toBe(7);
    // 英制长度/重量
    expect(convert(1, 'length', 'foot', 'inch')).toBeCloseTo(12, 10);
    expect(convert(1, 'length', 'mile', 'm')).toBeCloseTo(1609.344, 9);
    expect(convert(1, 'length', 'inch', 'cm')).toBeCloseTo(2.54, 12);
    expect(convert(1, 'weight', 'lb', 'g')).toBeCloseTo(453.59237, 9);
    expect(convert(1, 'weight', 'lb', 'oz')).toBeCloseTo(16, 10);
    expect(convert(1, 'weight', 't', 'kg')).toBe(1000);
    expect(convert(1, 'weight', 'st', 'lb')).toBeCloseTo(14, 10);
    expect(convert(1, 'weight', 'ton_us', 'kg')).toBeCloseTo(907.18474, 8);
    expect(convert(1, 'length', 'km', 'm')).toBe(1000);
    expect(convert(1, 'length', 'nmi', 'm')).toBe(1852);
    expect(convert(1, 'length', 'cm', 'mm')).toBe(10);
    expect(convert(1, 'volume', 'gal', 'qt')).toBeCloseTo(4, 10);
    expect(convert(1, 'volume', 'tbsp', 'tsp')).toBeCloseTo(3, 10);
    expect(convert(1, 'volume', 'tsp', 'ml')).toBeCloseTo(4.92892159375, 10);
    expect(convert(1, 'volume', 'cup', 'tbsp')).toBeCloseTo(16, 10);
    expect(convert(1, 'volume', 'cup', 'floz')).toBeCloseTo(8, 10);
    expect(convert(1, 'volume', 'cup', 'tsp')).toBeCloseTo(48, 10);
    expect(convert(1, 'volume', 'pt', 'cup')).toBeCloseTo(2, 10);
    expect(convert(1, 'volume', 'qt', 'cup')).toBeCloseTo(4, 10);
    expect(convert(1, 'volume', 'gal', 'cup')).toBeCloseTo(16, 10);
    expect(convert(1, 'volume', 'gal', 'tbsp')).toBeCloseTo(256, 10);
    expect(convert(1, 'volume', 'gal', 'tsp')).toBeCloseTo(768, 10);
    expect(convert(1, 'volume', 'bbl', 'l')).toBeCloseTo(158.987294928, 8);
    expect(convert(1, 'time', 'year', 'day')).toBe(365);
    expect(convert(1, 'time', 'sec', 'ms')).toBe(1000);
    expect(convert(1, 'price', 'lb', 'g')).toBeCloseTo(1 / 453.59237, 12);
    // 货币：1 美元 ≈ 1/0.1402 人民币，反向再算回 1
    expect(convert(1, 'currency', 'USD', 'CNY')).toBeCloseTo(1 / FALLBACK_RATES.USD, 9);
    expect(convert(convert(1, 'currency', 'USD', 'CNY')!, 'currency', 'CNY', 'USD')).toBeCloseTo(1, 9);
    expect(convert(100, 'currency', 'CNY', 'CNY')).toBe(100);
    // 自定义汇率优先于内置值
    const rates = { ...FALLBACK_RATES, USD: 0.2 };
    expect(convert(10, 'currency', 'USD', 'CNY', rates)).toBeCloseTo(50, 9);
    expect(convertAll(1, 'currency', 'CNY')!).toHaveLength(CURRENCY_CODES.length);
    expect(convertAll(1, 'currency', 'CNY')![0].key).toBe('CNY');
  });

  it('一表全出：单位数量与结果自洽', () => {
    expect(UNITS.weight).toHaveLength(12);
    expect(UNITS.length).toHaveLength(12);
    expect(UNITS.area).toHaveLength(13);
    expect(UNITS.volume).toHaveLength(12);
    expect(UNITS.time).toHaveLength(7);
    expect(UNITS.price).toHaveLength(9);

    const rows = convertAll(1, 'weight', 'jin')!;
    expect(rows.find((r) => r.key === 'g')!.value).toBe(500);
    expect(rows.find((r) => r.key === 'liang')!.value).toBe(10);
  });

  it('所有单位两两往返换算都能回到原值', () => {
    const categories = ['weight', 'length', 'area', 'volume', 'time', 'price', 'currency'] as const;
    for (const category of categories) {
      const list = category === 'currency' ? currencyUnits(FALLBACK_RATES) : UNITS[category];
      for (const a of list) {
        for (const b of list) {
          const once = convert(1, category, a.key, b.key, FALLBACK_RATES);
          expect(once).not.toBeNull();
          const back = convert(once as number, category, b.key, a.key, FALLBACK_RATES);
          expect(back).not.toBeNull();
          expect(back as number).toBeCloseTo(1, 8);
        }
      }
    }
  });

  it('加减步长跟着单位量级走', () => {
    expect(stepOf('weight', 'jin')).toBe(0.5);
    expect(stepOf('weight', 'kg')).toBe(0.5);
    expect(stepOf('weight', 'liang')).toBe(1);
    expect(stepOf('weight', 'g')).toBe(50);
    expect(stepOf('length', 'cm')).toBe(1);
    expect(stepOf('length', 'chi')).toBe(0.1);
    expect(stepOf('area', 'mu')).toBe(0.1);
    expect(stepOf('price', 'g')).toBe(0.1);
    expect(stepOf('price', 'jin')).toBe(0.5);
    // 单位不认识时退回 1，不抛错
    expect(stepOf('weight', 'xx')).toBe(1);
  });

  it('数字格式化不出现浮点长尾', () => {
    expect(fmt(2.0000000001)).toBe('2');
    expect(fmt(0)).toBe('0');
    expect(fmt(1 / 3)).toBe('0.333333');
    expect(fmt(-666.6666666666)).toBe('-666.667');
    expect(fmt(Number.NaN)).toBe('—');
  });
});
