/**
 * 商品日期内核（保质期 / 临期）
 * 语义与首版原型（已归档删除）的 @core 段完全一致，改动前先跑 shelf.test.ts。
 */
import type { EvalOptions, EvalResult, RawRow, ShelfLife, ShelfUnit, YMD } from './types';

export function todayParts(): YMD {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function validDate(y: number, m: number, d: number): YMD | null {
  if (!Number.isInteger(y) || y < 1901 || y > 2100) return null;
  if (m < 1 || m > 12 || d < 1) return null;
  if (d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

/**
 * 日期解析（需求 -23：多种写法都要能吃下）
 * 支持写法：
 * - 2026-11-20 / 2026/11/20 / 2026.11.20 / 2026_11_20
 * - 2026年11月20日 / 2026年11月20 / 2026 年 11 月 20 日
 * - 20261120
 * - 11-20 / 11/20 / 11.20 / 11月20日 / 11月20（当年）
 * - 2026-11-20T08:00:00Z 这类带时间的，取日期部分
 * - 全角数字 ２０２６－１１－２０
 * 解析不出来返回 null，由调用方决定怎么提示。
 */
export function parseDate(input: unknown): YMD | null {
  if (input === null || input === undefined) return null;
  let s = String(input).trim();
  if (!s) return null;

  // 全角转半角，统一连接符，去掉时间尾巴与星期
  s = s.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
  s = s
    .replace(/[／／]/g, '/')
    .replace(/[．。]/g, '.')
    .replace(/[－—–]/g, '-');
  s = s.replace(/[Tt]\s*\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/, '');
  s = s.replace(/\s*[（(]?\s*(?:星期|周)\s*[一二三四五六日天]\s*[）)]?\s*$/, '').trim();
  s = s.replace(/\s+/g, '');

  let m: RegExpMatchArray | null;

  // 带年：2026-11-20 / 2026年11月20日 / 2026.11.20
  m = s.match(/^(\d{4})[-_/.年](\d{1,2})[-_/.月](\d{1,2})日?$/);
  if (m) return validDate(+m[1], +m[2], +m[3]);

  // 纯 8 位：20261120
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return validDate(+m[1], +m[2], +m[3]);

  // 不带年：11-20 / 11月20日（按今年）
  m = s.match(/^(\d{1,2})[-_/.月](\d{1,2})日?$/);
  if (m) return validDate(todayParts().y, +m[1], +m[2]);

  return null;
}

/** 自然月加法，月末自动对齐（1月31日 + 1个月 = 2月28/29日） */
export function addMonths(base: YMD, months: number): YMD {
  const total = base.m - 1 + months;
  const y = base.y + Math.floor(total / 12);
  const m = (((total % 12) + 12) % 12) + 1;
  const dim = daysInMonth(y, m);
  return { y, m, d: Math.min(base.d, dim) };
}

export function addDays(base: YMD, n: number): YMD {
  const dt = new Date(Date.UTC(base.y, base.m - 1, base.d) + n * 86400000);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

export function diffDays(a: YMD, b: YMD): number {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}

/** "21天" / "6个月" / "1年" / "2周" / "12小时" / "21 days" / "7d" */
export function parseShelf(input: unknown): ShelfLife | null {
  if (!input) return null;
  const s = String(input).trim().toLowerCase().replace(/\s+/g, ' ');
  const m = s.match(
    /^(\d+(?:\.\d+)?)\s*(个小时|小时|个月|月|天|日|年|周|星期|hours?|days?|months?|years?|weeks?|h|d|w)$/,
  );
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!isFinite(n) || n <= 0) return null;

  const u = m[2];
  let unit: ShelfUnit = 'day';
  if (/^(小时|个小时|hours?|h)$/.test(u)) unit = 'hour';
  else if (/^(个月|月|months?)$/.test(u)) unit = 'month';
  else if (/^(年|years?)$/.test(u)) unit = 'year';
  else if (/^(周|星期|weeks?|w)$/.test(u)) unit = 'week';
  return { n, unit };
}

/** 由生产日 + 保质期推到期日；includeFirst=true 表示把生产当天算进去 */
export function shelfToExpiry(prod: YMD, shelf: ShelfLife, includeFirst: boolean): YMD {
  let exp: YMD;
  // 本应用按“日期”展示到期，小时数向上取整到天；24 小时 = 1 天。
  if (shelf.unit === 'hour') exp = addDays(prod, Math.max(1, Math.ceil(shelf.n / 24)));
  else if (shelf.unit === 'day') exp = addDays(prod, Math.round(shelf.n));
  else if (shelf.unit === 'week') exp = addDays(prod, Math.round(shelf.n * 7));
  else if (shelf.unit === 'year') exp = addMonths(prod, Math.round(shelf.n * 12));
  else exp = addMonths(prod, Math.round(shelf.n));

  if (includeFirst) exp = addDays(exp, -1);
  return exp;
}

/**
 * 临期阈值：完全由用户填写。
 * 返回 null 表示"未设置"，此时不做临期判定。
 */
export function nearThreshold(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!isFinite(n) || n < 0) return null;
  return Math.round(n);
}

/**
 * 计算一行。
 * 状态优先级：已过期 > 临期（仅在用户设置阈值后）> 安全。
 */
export function evaluateRow(row: RawRow, opts: EvalOptions, today: YMD): EvalResult {
  const prod = parseDate(row.prod);
  if (!prod) return { ok: false, reason: 'date' };

  let exp: YMD;
  let shelf: ShelfLife | null = null;

  if (row.mode === 'exp') {
    const parsed = parseDate(row.exp);
    if (!parsed) return { ok: false, reason: 'exp' };
    exp = parsed;
  } else {
    shelf = parseShelf(row.shelf);
    if (!shelf) return { ok: false, reason: 'shelf' };
    exp = shelfToExpiry(prod, shelf, opts.includeFirst);
  }

  const totalDays = diffDays(prod, exp);
  if (totalDays <= 0) {
    return { ok: false, reason: row.mode === 'exp' ? 'exp' : 'shelf' };
  }

  const remain = diffDays(today, exp);
  const threshold = nearThreshold(opts.thresholdDays);

  // 四档：已过期（红）→ 今日到期（橙）→ 临期（黄，需用户设阈值）→ 正常（绿）
  const status =
    remain < 0 ? 'over' : remain === 0 ? 'due' : threshold !== null && remain <= threshold ? 'near' : 'safe';
  const accept = opts.acceptRule ? (remain * 3 >= totalDays * 2 ? 'yes' : 'no') : 'na';

  return {
    ok: true,
    prod,
    exp,
    shelf,
    totalDays,
    remain,
    threshold,
    status,
    dueToday: remain === 0,
    accept,
  };
}

export function fmtDate(p: YMD): string {
  const pad = (n: number) => (n < 10 ? '0' + n : String(n));
  return p.y + '-' + pad(p.m) + '-' + pad(p.d);
}

/** 生产时间归一化：只接受 24 小时制 HH:mm，缺省/非法值回 00:00 */
export function normalizeTime(input: unknown): string {
  const s = String(input ?? '').trim();
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : '00:00';
}

/** 商品记录展示：有时间到时分，无时间只到日 */
export function fmtDateTime(p: YMD, time?: string): string {
  const date = fmtDate(p);
  return time ? date + ' ' + normalizeTime(time) : date;
}
