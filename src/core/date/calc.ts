/**
 * 日期换算内核：两个日期相差多少天/周/自然年月，以及按天/周/月/年加减。
 * 全部用 UTC 日期计算，避免夏令时和本地时区把天数算歪。
 */
import { addDays, addMonths, diffDays, validDate } from './shelf';
import type { YMD } from './types';

export type AddUnit = 'day' | 'week' | 'month' | 'year';

export interface DateDiff {
  /** 绝对值天数 */
  totalDays: number;
  /** 相差整周 + 余天 */
  weeks: number;
  restDays: number;
  /** 自然年/月/日拆解（按起始日逐月推进，避免 31 日跨月歧义） */
  years: number;
  months: number;
  days: number;
  /** 周一至周五的天数，含起始日、不含结束日；反向自动交换 */
  workdays: number;
  /** 结束日早于起始日 */
  reversed: boolean;
}

const DAY = 86_400_000;

function serial(d: YMD): number {
  return Date.UTC(d.y, d.m - 1, d.d) / DAY;
}

/** 比较两个日期：a<b 返回 -1，a=b 返回 0，a>b 返回 1 */
export function compareYmd(a: YMD, b: YMD): number {
  const x = serial(a);
  const y = serial(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** 按自然年、自然月推进后，余下的天数 */
export function calendarBreakdown(start: YMD, end: YMD): { years: number; months: number; days: number } {
  let years = 0;
  let months = 0;
  let cursor = start;

  while (compareYmd(addMonths(cursor, 12), end) <= 0) {
    years += 1;
    cursor = addMonths(cursor, 12);
  }
  while (compareYmd(addMonths(cursor, 1), end) <= 0) {
    months += 1;
    cursor = addMonths(cursor, 1);
  }
  return { years, months, days: diffDays(cursor, end) };
}

/** 起止日之间的工作日：周一至周五，含起始日、不含结束日；反向自动交换 */
export function workdaysBetween(start: YMD, end: YMD): number {
  const a = compareYmd(start, end) <= 0 ? start : end;
  const b = compareYmd(start, end) <= 0 ? end : start;
  if (compareYmd(a, b) === 0) return 0;

  const from = serial(a);
  const to = serial(b);
  if (to - from > 36_600) return 0; // 超过 100 年不逐日遍历，避免卡死

  let count = 0;
  for (let i = from; i < to; i++) {
    const day = new Date(i * DAY).getUTCDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return count;
}

export function dateDiff(from: YMD, to: YMD): DateDiff {
  const reversed = compareYmd(from, to) > 0;
  const start = reversed ? to : from;
  const end = reversed ? from : to;
  const totalDays = Math.abs(diffDays(from, to));
  const breakdown = calendarBreakdown(start, end);
  return {
    totalDays,
    weeks: Math.floor(totalDays / 7),
    restDays: totalDays % 7,
    ...breakdown,
    workdays: workdaysBetween(from, to),
    reversed,
  };
}

/** 按天/周/月/年加减；month/year 走自然月，月末自动对齐 */
export function addDate(base: YMD, amount: number, unit: AddUnit): YMD | null {
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) return null;
  if (unit === 'day') return addDays(base, amount);
  if (unit === 'week') return addDays(base, amount * 7);
  if (unit === 'month') return addMonths(base, amount);
  return addMonths(base, amount * 12);
}

/** 把 "2026-11-20" 这类字符串解析成日期；非法返回 null */
export function parseYmd(raw: string): YMD | null {
  const m = String(raw)
    .trim()
    .match(/^(\d{4})[-_/.](\d{1,2})[-_/.](\d{1,2})$/);
  if (!m) return null;
  return validDate(+m[1], +m[2], +m[3]);
}

/** 0=周日 … 6=周六 */
export function weekdayOf(d: YMD): number {
  return new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay();
}
