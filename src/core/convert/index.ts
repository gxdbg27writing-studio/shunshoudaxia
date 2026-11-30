/**
 * 单位换算内核：重量 / 长度 / 面积 / 体积容量 / 日期时间 / 速度 / 电量 / 单价 / 数字 / 货币。
 * 只做纯数学，不碰界面；物理单位用「1 单位 = 多少基准单位」定义。
 *
 * 基准：克、米、平方米、毫升、秒、米/秒、千瓦时、克（单价）、1（数字）、人民币。
 * 所有单位都带 symbol，界面统一显示「中文名 (symbol)」；市制/厨房单位的中文名本身
 * 就是符号时，显示层会去重，不会出现「斤 (斤)」。
 */

export type Category =
  | 'weight'
  | 'length'
  | 'area'
  | 'volume'
  | 'datetime'
  | 'speed'
  | 'electricity'
  | 'price'
  | 'number'
  | 'currency';

export interface Unit {
  /** 与 i18n 的键对应：convert.unit.<key> */
  key: string;
  /** 单位符号：kg / cm / L / km/h / kWh；无拉丁符号时用中文本身或空 */
  symbol: string;
  /** 1 个该单位等于多少基准单位（单价类表示多少克；货币类表示多少人民币） */
  factor: number;
  /** 加减按钮的默认步长，按单位量级给 */
  step: number;
}

/** 市制按国务院 1959 年统一口径：1 斤 = 500 克，1 两 = 50 克，1 钱 = 5 克；1 担 = 100 斤 = 50 千克 */
export const WEIGHT_UNITS: Unit[] = [
  { key: 't', symbol: 't', factor: 1_000_000, step: 0.1 },
  { key: 'kg', symbol: 'kg', factor: 1000, step: 0.5 },
  { key: 'dan', symbol: '担', factor: 50_000, step: 0.1 },
  { key: 'jin', symbol: '斤', factor: 500, step: 0.5 },
  { key: 'liang', symbol: '两', factor: 50, step: 1 },
  { key: 'qian', symbol: '钱', factor: 5, step: 1 },
  { key: 'g', symbol: 'g', factor: 1, step: 50 },
  { key: 'mg', symbol: 'mg', factor: 0.001, step: 500 },
];

/** 市制长度：1 尺 = 1/3 米，1 寸 = 1/30 米；1 里 = 500 米 */
export const LENGTH_UNITS: Unit[] = [
  { key: 'km', symbol: 'km', factor: 1000, step: 0.1 },
  { key: 'li', symbol: '里', factor: 500, step: 1 },
  { key: 'm', symbol: 'm', factor: 1, step: 0.1 },
  { key: 'dm', symbol: 'dm', factor: 0.1, step: 0.5 },
  { key: 'chi', symbol: '尺', factor: 1 / 3, step: 0.1 },
  { key: 'cun', symbol: '寸', factor: 1 / 30, step: 1 },
  { key: 'cm', symbol: 'cm', factor: 0.01, step: 1 },
  { key: 'mm', symbol: 'mm', factor: 0.001, step: 10 },
];

/** 1 亩 = 10000/15 平方米 ≈ 666.67；1 分 = 1/10 亩；1 公顷 = 15 亩 */
export const AREA_UNITS: Unit[] = [
  { key: 'sqkm', symbol: 'km²', factor: 1_000_000, step: 0.1 },
  { key: 'ha', symbol: 'ha', factor: 10_000, step: 0.1 },
  { key: 'mu', symbol: '亩', factor: 10_000 / 15, step: 0.1 },
  { key: 'fen', symbol: '分', factor: 1000 / 15, step: 1 },
  { key: 'sqm', symbol: 'm²', factor: 1, step: 1 },
  { key: 'sqdm', symbol: 'dm²', factor: 0.01, step: 10 },
  { key: 'sqcm', symbol: 'cm²', factor: 0.0001, step: 100 },
];

/** 体积基准毫升；碗/杯/勺是家用近似值，页面会提示不同器具有差异 */
export const VOLUME_UNITS: Unit[] = [
  { key: 'm3', symbol: 'm³', factor: 1_000_000, step: 0.1 },
  { key: 'water_t', symbol: 't', factor: 1_000_000, step: 0.1 },
  { key: 'dou', symbol: '斗', factor: 10_000, step: 0.1 },
  { key: 'l', symbol: 'L', factor: 1000, step: 0.1 },
  { key: 'dl', symbol: 'dL', factor: 100, step: 0.5 },
  { key: 'bowl', symbol: '约250mL', factor: 250, step: 0.5 },
  { key: 'cup', symbol: '约240mL', factor: 240, step: 0.5 },
  { key: 'tbsp', symbol: '约15mL', factor: 15, step: 1 },
  { key: 'tsp', symbol: '约5mL', factor: 5, step: 1 },
  { key: 'ml', symbol: 'mL', factor: 1, step: 50 },
];

/** 日期与时间的时长口径：1 年 = 365 天，1 月 = 30 天；日期计算仍按自然月，见 core/date */
export const DATETIME_UNITS: Unit[] = [
  { key: 'year', symbol: '年', factor: 31_536_000, step: 0.5 },
  { key: 'month', symbol: '月', factor: 2_592_000, step: 0.5 },
  { key: 'week', symbol: '周', factor: 604_800, step: 0.5 },
  { key: 'day', symbol: '天', factor: 86_400, step: 1 },
  { key: 'hour', symbol: 'h', factor: 3600, step: 0.5 },
  { key: 'min', symbol: 'min', factor: 60, step: 1 },
  { key: 'sec', symbol: 's', factor: 1, step: 10 },
  { key: 'ms', symbol: 'ms', factor: 0.001, step: 500 },
];

/** 速度基准米/秒；日常用 km/h 与 m/s，另补按分钟的两个常用量级 */
export const SPEED_UNITS: Unit[] = [
  { key: 'kmh', symbol: 'km/h', factor: 1 / 3.6, step: 1 },
  { key: 'kmmin', symbol: 'km/min', factor: 1000 / 60, step: 0.1 },
  { key: 'mps', symbol: 'm/s', factor: 1, step: 0.1 },
  { key: 'mmin', symbol: 'm/min', factor: 1 / 60, step: 1 },
];

/** 电量基准千瓦时；1 度 = 1 kWh */
export const ELECTRICITY_UNITS: Unit[] = [
  { key: 'kwh', symbol: 'kWh', factor: 1, step: 0.1 },
  { key: 'mwh', symbol: 'MWh', factor: 1000, step: 0.1 },
  { key: 'wh', symbol: 'Wh', factor: 0.001, step: 100 },
];

/** 单价类：元/斤、元/两、元/克…factor 记的是「一份对应多少克」。 */
export const PRICE_UNITS: Unit[] = [
  { key: 'kg', symbol: 'kg', factor: 1000, step: 1 },
  { key: 'jin', symbol: '斤', factor: 500, step: 0.5 },
  { key: 'banjin', symbol: '半斤', factor: 250, step: 0.5 },
  { key: 'liang', symbol: '两', factor: 50, step: 1 },
  { key: 'g', symbol: 'g', factor: 1, step: 0.1 },
];

/** 数字量级：从小到大排，结果表按这个顺序展示，先看到原数再看到更大的量级 */
export const NUMBER_UNITS: Unit[] = [
  { key: 'n_ge', symbol: '', factor: 1, step: 1 },
  { key: 'n_shi', symbol: '', factor: 10, step: 1 },
  { key: 'n_bai', symbol: '', factor: 100, step: 1 },
  { key: 'n_qian', symbol: '', factor: 1000, step: 1 },
  { key: 'n_wan', symbol: '', factor: 10_000, step: 1 },
  { key: 'n_shiw', symbol: '', factor: 100_000, step: 1 },
  { key: 'n_baiw', symbol: '', factor: 1_000_000, step: 1 },
  { key: 'n_qianw', symbol: '', factor: 10_000_000, step: 1 },
  { key: 'n_yi', symbol: '', factor: 100_000_000, step: 1 },
  { key: 'n_shiyi', symbol: '', factor: 1_000_000_000, step: 1 },
  { key: 'n_baiyi', symbol: '', factor: 10_000_000_000, step: 1 },
  { key: 'n_qianyi', symbol: '', factor: 100_000_000_000, step: 1 },
  { key: 'n_wanyi', symbol: '', factor: 1_000_000_000_000, step: 1 },
  { key: 'n_shiwanyi', symbol: '', factor: 10_000_000_000_000, step: 1 },
  { key: 'n_baiwanyi', symbol: '', factor: 100_000_000_000_000, step: 1 },
  { key: 'n_qianwanyi', symbol: '', factor: 1_000_000_000_000_000, step: 1 },
];

export const CURRENCY_CODES = [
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
] as const;

export type CurrencyCode = (typeof CURRENCY_CODES)[number];

/** 联网失败、又没有缓存时用的保底汇率（1 CNY = X 外币，2026-11-30 参考值，只保证能算） */
export const FALLBACK_RATES: Record<CurrencyCode, number> = {
  CNY: 1,
  USD: 0.150062,
  HKD: 1.174942,
  MOP: 1.210187,
  TWD: 4.943154,
  EUR: 0.137218,
  GBP: 0.114593,
  JPY: 23.946998,
  KRW: 201.409869,
  THB: 5.090565,
  SGD: 0.193717,
  MYR: 0.614855,
  VND: 3875.968992,
  AUD: 0.225948,
  CAD: 0.213838,
  CHF: 0.125526,
};

/** 货币单位：1 外币 = 1/rate 人民币；symbol 直接用 ISO 代码，界面显示「人民币 (CNY)」 */
export function currencyUnits(rates: Record<CurrencyCode, number> = FALLBACK_RATES): Unit[] {
  return CURRENCY_CODES.map((code) => {
    const rate = rates[code] || FALLBACK_RATES[code] || 1;
    return {
      key: code,
      symbol: code,
      factor: code === 'CNY' ? 1 : 1 / rate,
      step: code === 'JPY' || code === 'KRW' || code === 'VND' ? 100 : 1,
    };
  });
}

export const UNITS: Record<Exclude<Category, 'currency'>, Unit[]> = {
  weight: WEIGHT_UNITS,
  length: LENGTH_UNITS,
  area: AREA_UNITS,
  volume: VOLUME_UNITS,
  datetime: DATETIME_UNITS,
  speed: SPEED_UNITS,
  electricity: ELECTRICITY_UNITS,
  price: PRICE_UNITS,
  number: NUMBER_UNITS,
};

function unitsOf(category: Category, rates?: Record<CurrencyCode, number>): Unit[] {
  if (category === 'currency') return currencyUnits(rates);
  return UNITS[category];
}

/** 提供给界面：当前分类的全部单位 */
export function unitsFor(category: Category, rates?: Record<CurrencyCode, number>): Unit[] {
  return unitsOf(category, rates);
}

/** 某个单位的符号；找不到返回空串 */
export function unitSymbol(category: Category, key: string, rates?: Record<CurrencyCode, number>): string {
  return unitsOf(category, rates).find((u) => u.key === key)?.symbol ?? '';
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

/** 提供给范围策略：单位换成基准单位的系数 */
export function factorOfUnit(
  category: Category,
  key: string,
  rates?: Record<CurrencyCode, number>,
): number | null {
  return factorOf(category, key, rates);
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

/** 换算到全部单位；普通单位按量级从大到小，数字类按个→万亿，货币保留常用顺序 */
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
  const ordered =
    category === 'currency' || category === 'number' ? list : [...list].sort((x, y) => y.factor - x.factor);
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

/** 数字量级类专用：带千分位、最多 6 位小数，10 位数不会被缩成 1.2346e+9 */
export function fmtNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 6 }).format(n);
}
