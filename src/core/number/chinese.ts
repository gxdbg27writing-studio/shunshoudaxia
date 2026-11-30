/**
 * 数量级中文读法：整数最多 15 位，按「个十百千万亿」分组读。
 * 只做纯整数；小数、负数由调用方先处理。
 */

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const SMALL_UNITS = ['千', '百', '十', ''];

/** 读 1–9999 的一组；最高组 10–19 读作「十…」，非最高组保留「一十…」 */
function readGroup(n: number, highestGroup: boolean): string {
  if (n === 0) return '';
  if (n >= 10 && n < 20) {
    const ten = n === 10 ? '十' : '十' + DIGITS[n % 10];
    return highestGroup ? ten : '一' + ten;
  }
  let out = '';
  let zeroPending = false;
  for (const [i, unit] of SMALL_UNITS.entries()) {
    const digit = Math.floor(n / 10 ** (3 - i)) % 10;
    if (digit === 0) {
      if (out) zeroPending = true;
      continue;
    }
    if (zeroPending && out) out += '零';
    zeroPending = false;
    out += DIGITS[digit] + unit;
  }
  return out;
}

const GROUP_UNITS = ['', '万', '亿', '万亿'];

/** 把非负整数读成中文；0 返回「零」 */
export function chineseInteger(value: bigint | number): string {
  let n = typeof value === 'bigint' ? value : BigInt(Math.trunc(value));
  if (n === 0n) return '零';
  const negative = n < 0n;
  if (negative) n = -n;

  const groups: number[] = [];
  while (n > 0n) {
    groups.push(Number(n % 10000n));
    n /= 10000n;
  }
  groups.reverse();

  let out = '';
  let zeroPending = false;
  for (const [i, group] of groups.entries()) {
    if (group === 0) {
      if (out) zeroPending = true;
      continue;
    }
    if (out && (zeroPending || group < 1000)) out += '零';
    zeroPending = false;
    out += readGroup(group, i === 0) + GROUP_UNITS[groups.length - 1 - i];
  }
  return (negative ? '负' : '') + out;
}

/** 1 位数到 15 位数的最高位名称；索引是 10 的指数 */
const PLACES = [
  '个位',
  '十位',
  '百位',
  '千位',
  '万位',
  '十万位',
  '百万位',
  '千万位',
  '亿位',
  '十亿位',
  '百亿位',
  '千亿位',
  '万亿位',
  '十万亿位',
  '百万亿位',
  '千万亿位',
];

export interface NumberReading {
  /** 去掉前导零后的位数；0 记 1 位 */
  digits: number;
  /** 例如「十亿位」 */
  highest: string;
  /** 中文读法 */
  reading: string;
  /** 原始整数，用于换算 */
  value: bigint;
}

/** 只接受纯整数（可带千分位、首尾空格）；小数/非法输入返回 null */
export function describeInteger(raw: string): NumberReading | null {
  const text = String(raw).trim().replace(/,/g, '').replace(/\s+/g, '');
  if (!/^\d+$/.test(text)) return null;
  const normalized = text.replace(/^0+/, '') || '0';
  if (normalized.length > 15) return null;

  const value = BigInt(normalized);
  const digits = normalized.length;
  return {
    digits,
    highest: PLACES[digits - 1] ?? '千万亿位',
    reading: chineseInteger(value),
    value,
  };
}
