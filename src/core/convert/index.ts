/**
 * 单位换算内核：重量 / 长度 / 面积 / 单价。
 * 只做纯数学，不碰界面；所有系数用「1 单位 = 多少基准单位」定义，基准分别是克、米、平方米、克。
 */

export type Category = 'weight' | 'length' | 'area' | 'price';

export interface Unit {
  /** 与 i18n 的键对应：convert.unit.<key> */
  key: string;
  /** 1 个该单位等于多少基准单位（单价类在这里表示多少克） */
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
];

/** 市制长度：1 尺 = 1/3 米，1 寸 = 1/30 米；1 里 = 500 米 */
export const LENGTH_UNITS: Unit[] = [
  { key: 'm', factor: 1, step: 0.1 },
  { key: 'cm', factor: 0.01, step: 1 },
  { key: 'chi', factor: 1 / 3, step: 0.1 },
  { key: 'cun', factor: 1 / 30, step: 1 },
  { key: 'li', factor: 500, step: 1 },
];

/** 1 亩 = 10000/15 平方米 ≈ 666.67；1 分 = 1/10 亩；1 公顷 = 15 亩 */
export const AREA_UNITS: Unit[] = [
  { key: 'sqm', factor: 1, step: 1 },
  { key: 'mu', factor: 10000 / 15, step: 0.1 },
  { key: 'fen', factor: 1000 / 15, step: 1 },
  { key: 'ha', factor: 10000, step: 0.1 },
];

/** 单价类：元/斤、元/两、元/100克…factor 记的是「一份对应多少克」。
    菜市场、卤味、散装零食常按「一两」「100 克」「半斤」报价，所以单价单位比重量单位多两档。 */
export const PRICE_UNITS: Unit[] = [
  { key: 'kg', factor: 1000, step: 1 },
  { key: 'jin', factor: 500, step: 0.5 },
  { key: 'banjin', factor: 250, step: 0.5 },
  { key: 'g100', factor: 100, step: 0.5 },
  { key: 'liang', factor: 50, step: 1 },
  { key: 'g', factor: 1, step: 0.1 },
];

export const UNITS: Record<Category, Unit[]> = {
  weight: WEIGHT_UNITS,
  length: LENGTH_UNITS,
  area: AREA_UNITS,
  price: PRICE_UNITS,
};

/** 非法输入（空串、字母、多个小数点）统一返回 null，界面按 null 显示「—」 */
export function parseNumber(raw: string): number | null {
  const text = raw.trim().replace(/,/g, '');
  if (!text) return null;
  if (!/^-?\d*(\.\d*)?$/.test(text)) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function factorOf(category: Category, key: string): number | null {
  const unit = UNITS[category].find((u) => u.key === key);
  return unit ? unit.factor : null;
}

/**
 * 换算一个值；单位不认识或输入非法时返回 null。
 * 单价方向相反：单价 = 金额/份量，份量越大单价越低，所以是 factor 相除。
 */
export function convert(value: number, category: Category, from: string, to: string): number | null {
  if (!Number.isFinite(value)) return null;
  const a = factorOf(category, from);
  const b = factorOf(category, to);
  if (a === null || b === null) return null;
  if (category === 'price') return (value * b) / a;
  return (value * a) / b;
}

/** 换算到全部单位，按系数从大到小排，界面直接铺一张结果表 */
export function convertAll(
  value: number,
  category: Category,
  from: string,
): { key: string; value: number }[] | null {
  if (!Number.isFinite(value)) return null;
  const a = factorOf(category, from);
  if (a === null) return null;
  return UNITS[category].map((u) => ({
    key: u.key,
    value: category === 'price' ? (value * u.factor) / a : (value * a) / u.factor,
  }));
}

/** 某个单位的加减步长；单位不认识时退回 1 */
export function stepOf(category: Category, key: string): number {
  const unit = UNITS[category].find((u) => u.key === key);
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


