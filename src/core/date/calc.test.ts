import { describe, expect, it } from 'vitest';
import { addDate, calendarBreakdown, dateDiff, parseYmd, weekdayOf, workdaysBetween } from './calc';

describe('日期换算', () => {
  it('日期间隔：天数、周余天、自然年月日', () => {
    const diff = dateDiff({ y: 2026, m: 1, d: 1 }, { y: 2026, m: 1, d: 31 });
    expect(diff.totalDays).toBe(30);
    expect(diff.weeks).toBe(4);
    expect(diff.restDays).toBe(2);
    expect(diff.reversed).toBe(false);

    const long = dateDiff({ y: 2024, m: 11, d: 20 }, { y: 2026, m: 3, d: 5 });
    expect(long.years).toBe(1);
    expect(long.months).toBe(3);
    expect(long.days).toBe(13);
  });

  it('自然月月末对齐：1 月 31 日往后 1 个月是 2 月末', () => {
    expect(calendarBreakdown({ y: 2026, m: 1, d: 31 }, { y: 2026, m: 3, d: 1 })).toEqual({
      years: 0,
      months: 1,
      days: 1,
    });
  });

  it('反向日期不出现负数，标记 reversed', () => {
    const diff = dateDiff({ y: 2026, m: 12, d: 1 }, { y: 2026, m: 11, d: 30 });
    expect(diff.totalDays).toBe(1);
    expect(diff.reversed).toBe(true);
    expect(diff.weeks).toBe(0);
    expect(diff.restDays).toBe(1);
  });

  it('工作日排除周末', () => {
    // 2026-11-30 是周一，12-04 是周五，含周一不含周五 = 4 天
    expect(workdaysBetween({ y: 2026, m: 11, d: 30 }, { y: 2026, m: 12, d: 4 })).toBe(4);
    expect(workdaysBetween({ y: 2026, m: 12, d: 5 }, { y: 2026, m: 12, d: 7 })).toBe(0);
  });

  it('日期加减：天/周/月/年', () => {
    expect(addDate({ y: 2026, m: 11, d: 30 }, 7, 'day')).toEqual({ y: 2026, m: 12, d: 7 });
    expect(addDate({ y: 2026, m: 11, d: 30 }, 1, 'week')).toEqual({ y: 2026, m: 12, d: 7 });
    expect(addDate({ y: 2026, m: 1, d: 31 }, 1, 'month')).toEqual({ y: 2026, m: 2, d: 28 });
    expect(addDate({ y: 2024, m: 2, d: 29 }, 1, 'year')).toEqual({ y: 2025, m: 2, d: 28 });
    expect(addDate({ y: 2026, m: 11, d: 30 }, 1.5, 'day')).toBeNull();
  });

  it('解析与星期', () => {
    expect(parseYmd('2026-11-20')).toEqual({ y: 2026, m: 11, d: 20 });
    expect(parseYmd('2026/2/30')).toBeNull();
    expect(weekdayOf({ y: 2026, m: 11, d: 30 })).toBe(1);
  });
});
