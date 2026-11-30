/**
 * 单位换算内核：重量 / 长度 / 面积 / 体积 / 时间 / 单价 / 货币。
 * 只做纯数学，不碰界面；其余类别用「1 单位 = 多少基准单位」定义（克、米、平方米、毫升、秒、CNY）。
 */

export type Category = 'weight' | 'length' | 'area' | 'volume' | 'time' | 'price' | 'currency';

export interface Unit {
  /** 与 i18n 的键对应：convert.unit.<key> */
  key: string;
  /** 1 个该单位等于多少基准单位（单价类表示多少克；货币类表示多少人民币） */
  factor: number;
  /** 加减按钮的默认步长，按单位量级给：公斤 0.5、斤 0.5、两 1、克 50… */
  step: number;
}

/** 市制按国务院 1959 年统一口径：1 斤 = 500 克，1 两 = 50 克，1 钱 = 5 克 */
export const WEIGHT_UNITS: Unit[] = [
  { key: 't', factor: 1_000_000, step: 0.1 },
  { key: 'ton_us', factor: 907_184.74, step: 0.1 },
  { key: 'st', factor: 6350.29318, step: 0.5 },
  { key: 'kg', factor: 1000, step: 0.5 },
  { key: 'jin', factor: 500, step: 0.5 },
  { key: 'lb', factor: 453.59237, step: 0.5 },
  { key: 'liang', factor: 50, step: 1 },
  { key: 'oz', factor: 28.349523125, step: 1 },
  { key: 'qian', factor: 5, step: 1 },
  { key: 'g', factor: 1, step: 50 },
  { key: 'ct', factor: 0.2, step: 1 },
  { key: 'mg', factor: 0.001, step: 500 },
];

/** 市制长度：1 尺 = 1/3 米，1 寸 = 1/30 米；1 里 = 500 米；英制 1 英寸 = 0.0254 米 */
export const LENGTH_UNITS: Unit[] = [
  { key: 'mile', factor: 1609.344, step: 0.1 },
  { key: 'nmi', factor: 1852, step: 0.1 },
  { key: 'km', factor: 1000, step: 0.1 },
  { key: 'li', factor: 500, step: 1 },
  { key: 'yard', factor: 0.9144, step: 1 },
  { key: 'm', factor: 1, step: 0.1 },
  { key: 'foot', factor: 0.3048, step: 0.5 },
  { key: 'chi', factor: 1 / 3, step: 0.1 },
  { key: 'inch', factor: 0.0254, step: 1 },
  { key: 'cun', factor: 1 / 30, step: 1 },
  { key: 'cm', factor: 0.01, step: 1 },
  { key: 'mm', factor: 0.001, step: 10 },
];

/** 1 亩 = 10000/15 平方米 ≈ 666.67；1 分 = 1/10 亩；1 公顷 = 15 亩 */
export const AREA_UNITS: Unit[] = [
  { key: 'sqmi', factor: 2_589_988.110336, step: 0.1 },
  { key: 'sqkm', factor: 1_000_000, step: 0.1 },
  { key: 'ha', factor: 10_000, step: 0.1 },
  { key: 'acre', factor: 4046.8564224, step: 0.5 },
  { key: 'mu', factor: 10_000 / 15, step: 0.1 },
  { key: 'are', factor: 100, step: 1 },
  { key: 'fen', factor: 1000 / 15, step: 1 },
  { key: 'sqm', factor: 1, step: 1 },
  { key: 'sqyd', factor: 0.83612736, step: 1 },
  { key: 'sqft', factor: 0.09290304, step: 10 },
  { key: 'sqin', factor: 0.00064516, step: 10 },
  { key: 'sqcm', factor: 0.0001, step: 100 },
  { key: 'sqmm', factor: 0.000001, step: 100 },
];

/** 体积：基准毫升；美制加仑 3.785411784 L，杯/汤匙/茶匙统一按美制，保证 1 杯 = 8 盎司 = 16 汤匙 */
export const VOLUME_UNITS: Unit[] = [
  { key: 'm3', factor: 1_000_000, step: 0.1 },
  { key: 'bbl', factor: 158_987.294928, step: 0.1 },
  { key: 'gal_uk', factor: 4546.09, step: 0.1 },
  { key: 'gal', factor: 3785.411784, step: 0.1 },
  { key: 'l', factor: 1000, step: 0.1 },
  { key: 'qt', factor: 946.352946, step: 0.5 },
  { key: 'pt', factor: 473.176473, step: 1 },
  { key: 'cup', factor: 236.5882365, step: 1 },
  { key: 'floz', factor: 29.5735295625, step: 5 },
  { key: 'tbsp', factor: 14.78676478125, step: 1 },
  { key: 'tsp', factor: 4.92892159375, step: 1 },
  { key: 'ml', factor: 1, step: 50 },
];

/** 时间：基准秒；年按 365 天，不含闰年修正，只用于量级换算 */
export const TIME_UNITS: Unit[] = [
  { key: 'year', factor: 31_536_000, step: 0.5 },
  { key: 'week', factor: 604_800, step: 0.5 },
  { key: 'day', factor: 86_400, step: 1 },
  { key: 'hour', factor: 3600, step: 0.5 },
  { key: 'min', factor: 60, step: 1 },
  { key: 'sec', factor: 1, step: 10 },
  { key: 'ms', factor: 0.001, step: 500 },
];

/** 单价类：元/斤、元/两、元/100克…factor 记的是「一份对应多少克」。 */
export const PRICE_UNITS: Unit[] = [
  { key: 't', factor: 1_000_000, step: 0.1 },
  { key: 'kg', factor: 1000, step: 1 },
  { key: 'jin', factor: 500, step: 0.5 },
  { key: 'banjin', factor: 250, step: 0.5 },
  { key: 'g100', factor: 100, step: 0.5 },
  { key: 'lb', factor: 453.59237, step: 0.5 },
  { key: 'liang', factor: 50, step: 1 },
  { key: 'oz', factor: 28.349523125, step: 1 },
  { key: 'g', factor: 1, step: 0.1 },
];

export const CURRENCY_CODES = [
  'CNY',
  'USD',
  'EUR',
  'JPY',
  'KRW',
  'GBP',
  'HKD',
  'TWD',
  'AUD',
  'CAD',
  'SGD',
  'CHF',
  'THB',
  'MYR',
  'IDR',
  'PHP',
  'VND',
  'INR',
  'RUB',
  'AED',
  'NZD',
  'BRL',
  'MXN',
  'ZAR',
] as const;

export type CurrencyCode = (typeof CURRENCY_CODES)[number];

/** 联网失败、又没有缓存时用的保底汇率（1 CNY = X 外币，2026-11-30 参考值，只保证能算） */
export const FALLBACK_RATES: Record<CurrencyCode, number> = {
  CNY: 1,
  USD: 0.1402,
  EUR: 0.1287,
  JPY: 20.6,
  KRW: 190.4,
  GBP: 0.1094,
  HKD: 1.085,
  TWD: 4.42,
  AUD: 0.2097,
  CAD: 0.1928,
  SGD: 0.1836,
  CHF: 0.1255,
  THB: 5.09,
  MYR: 0.6149,
  IDR: 2754.82,
  PHP: 9.56,
  VND: 3875.97,
  INR: 13.88,
  RUB: 12.32,
  AED: 0.5511,
  NZD: 0.2749,
  BRL: 0.8498,
  MXN: 2.9438,
  ZAR: 2.6115,
};

/** 货币单位：1 外币 = 1/rate 人民币 */
export function currencyUnits(rates: Record<CurrencyCode, number> = FALLBACK_RATES): Unit[] {
  return CURRENCY_CODES.map((code) => {
    const rate = rates[code] || FALLBACK_RATES[code] || 1;
    return {
      key: code,
      factor: code === 'CNY' ? 1 : 1 / rate,
      step: code === 'JPY' || code === 'KRW' ? 100 : 1,
    };
  });
}

export const UNITS: Record<Exclude<Category, 'currency'>, Unit[]> = {
  weight: WEIGHT_UNITS,
  length: LENGTH_UNITS,
  area: AREA_UNITS,
  volume: VOLUME_UNITS,
  time: TIME_UNITS,
  price: PRICE_UNITS,
};

function unitsOf(category: Category, rates?: Record<CurrencyCode, number>): Unit[] {
  if (category === 'currency') return currencyUnits(rates);
  return UNITS[category];
}

/** 非法输入（空串、字母、多个小数点）统一返回 null，界面按 null 显示「—」 */
export function parseNumber(raw: string): number | null {
  const text = raw.trim().replace(/,/g, '');
  if (!text) return null;
  if (!/^-?\d*(\.\d*)?$/.test(text)) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function factorOf(category: Category, key: string, rates?: Record<CurrencyCode, number>): number | null {
  const unit = unitsOf(category, rates).find((u) => u.key === key);
  return unit ? unit.factor : null;
}

/**
 * 换算一个值；单位不认识或输入非法时返回 null。
 * 单价方向相反：单价 = 金额/份量，份量越大单价越低，所以是 factor 相除。
 */
export function convert(
  value: number,
  category: Category,
  from: string,
  to: string,
  rates?: Record<CurrencyCode, number>,
): number | null {
  if (!Number.isFinite(value)) return null;
  const a = factorOf(category, from, rates);
  const b = factorOf(category, to, rates);
  if (a === null || b === null) return null;
  if (category === 'price') return (value * b) / a;
  return (value * a) / b;
}

/** 换算到全部单位，按系数从大到小排，界面直接铺一张结果表 */
export function convertAll(
  value: number,
  category: Category,
  from: string,
  rates?: Record<CurrencyCode, number>,
): { key: string; value: number }[] | null {
  if (!Number.isFinite(value)) return null;
  const a = factorOf(category, from, rates);
  if (a === null) return null;
  const list = unitsOf(category, rates);
  // 普通单位按量级从大到小；货币保留常用顺序（人民币在最前），否则会从英镑开始排。
  const ordered = category === 'currency' ? list : [...list].sort((x, y) => y.factor - x.factor);
  return ordered.map((u) => ({
    key: u.key,
    value: category === 'price' ? (value * u.factor) / a : (value * a) / u.factor,
  }));
}

/** 某个单位的加减步长；单位不认识时退回 1 */
export function stepOf(category: Category, key: string, rates?: Record<CurrencyCode, number>): number {
  const unit = unitsOf(category, rates).find((u) => u.key === key);
  return unit ? unit.step : 1;
}

/** 保留有效数字，去掉浮点尾巴：1.9999999 → 2，0.000333333 → 0.000333333 */
export function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs === 0) return '0';
  if (abs >= 1e9 || abs < 1e-6) return n.toExponential(4);
  const digits = Math.max(0, 6 - Math.floor(Math.log10(abs)) - 1);
  const rounded = Number(n.toFixed(Math.min(10, digits)));
  return String(rounded);
}
