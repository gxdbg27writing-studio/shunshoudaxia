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
  { key: 'kg', factor: 1000, step: 0.5 },
  { key: 'jin', factor: 500, step: 0.5 },
  { key: 'liang', factor: 50, step: 1 },
  { key: 'qian', factor: 5, step: 1 },
  { key: 'g', factor: 1, step: 50 },
  { key: 'lb', factor: 453.59237, step: 0.5 },
  { key: 'oz', factor: 28.349523125, step: 1 },
  { key: 't', factor: 1_000_000, step: 0.1 },
];

/** 市制长度：1 尺 = 1/3 米，1 寸 = 1/30 米；1 里 = 500 米；英制 1 英寸 = 0.0254 米 */
export const LENGTH_UNITS: Unit[] = [
  { key: 'm', factor: 1, step: 0.1 },
  { key: 'cm', factor: 0.01, step: 1 },
  { key: 'chi', factor: 1 / 3, step: 0.1 },
  { key: 'cun', factor: 1 / 30, step: 1 },
  { key: 'li', factor: 500, step: 1 },
  { key: 'inch', factor: 0.0254, step: 1 },
  { key: 'foot', factor: 0.3048, step: 0.5 },
  { key: 'yard', factor: 0.9144, step: 1 },
  { key: 'mile', factor: 1609.344, step: 0.1 },
];

/** 1 亩 = 10000/15 平方米 ≈ 666.67；1 分 = 1/10 亩；1 公顷 = 15 亩 */
export const AREA_UNITS: Unit[] = [
  { key: 'sqm', factor: 1, step: 1 },
  { key: 'mu', factor: 10000 / 15, step: 0.1 },
  { key: 'fen', factor: 1000 / 15, step: 1 },
  { key: 'ha', factor: 10000, step: 0.1 },
];

/** 体积：基准毫升；美制加仑 3.785411784 L，1 杯按 240 mL */
export const VOLUME_UNITS: Unit[] = [
  { key: 'l', factor: 1000, step: 0.1 },
  { key: 'ml', factor: 1, step: 50 },
  { key: 'm3', factor: 1_000_000, step: 0.1 },
  { key: 'gal', factor: 3785.411784, step: 0.1 },
  { key: 'cup', factor: 240, step: 1 },
];

/** 时间：基准秒 */
export const TIME_UNITS: Unit[] = [
  { key: 'sec', factor: 1, step: 10 },
  { key: 'min', factor: 60, step: 1 },
  { key: 'hour', factor: 3600, step: 0.5 },
  { key: 'day', factor: 86400, step: 1 },
  { key: 'week', factor: 604800, step: 0.5 },
];

/** 单价类：元/斤、元/两、元/100克…factor 记的是「一份对应多少克」。 */
export const PRICE_UNITS: Unit[] = [
  { key: 'kg', factor: 1000, step: 1 },
  { key: 'jin', factor: 500, step: 0.5 },
  { key: 'banjin', factor: 250, step: 0.5 },
  { key: 'g100', factor: 100, step: 0.5 },
  { key: 'liang', factor: 50, step: 1 },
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
] as const;

export type CurrencyCode = (typeof CURRENCY_CODES)[number];

/** 联网失败、又没有缓存时用的保底汇率（1 CNY = X 外币，量级近似，只保证能算） */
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
  return unitsOf(category, rates).map((u) => ({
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
