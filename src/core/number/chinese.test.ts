import { describe, expect, it } from 'vitest';
import { chineseInteger, describeInteger } from './chinese';

describe('chineseInteger', () => {
  it('个位与十位', () => {
    expect(chineseInteger(0)).toBe('零');
    expect(chineseInteger(7)).toBe('七');
    expect(chineseInteger(10)).toBe('十');
    expect(chineseInteger(12)).toBe('十二');
    expect(chineseInteger(20)).toBe('二十');
    expect(chineseInteger(99)).toBe('九十九');
  });

  it('百、千与零的处理', () => {
    expect(chineseInteger(100)).toBe('一百');
    expect(chineseInteger(101)).toBe('一百零一');
    expect(chineseInteger(110)).toBe('一百一十');
    expect(chineseInteger(1001)).toBe('一千零一');
    expect(chineseInteger(1010)).toBe('一千零一十');
    expect(chineseInteger(9999)).toBe('九千九百九十九');
  });

  it('万、亿分组', () => {
    expect(chineseInteger(10_000)).toBe('一万');
    expect(chineseInteger(10_001)).toBe('一万零一');
    expect(chineseInteger(10_010)).toBe('一万零一十');
    expect(chineseInteger(100_000_001)).toBe('一亿零一');
    expect(chineseInteger(100_010_000)).toBe('一亿零一万');
  });

  it('10 位数读法', () => {
    expect(chineseInteger(1_234_567_890)).toBe('十二亿三千四百五十六万七千八百九十');
  });

  it('15 位数仍能读，不丢高位', () => {
    expect(chineseInteger(999_999_999_999_999n)).toBe(
      '九百九十九万亿九千九百九十九亿九千九百九十九万九千九百九十九',
    );
  });
});

describe('describeInteger', () => {
  it('位数与最高位', () => {
    expect(describeInteger('1234567890')).toMatchObject({
      digits: 10,
      highest: '十亿位',
      reading: '十二亿三千四百五十六万七千八百九十',
    });
    expect(describeInteger('0')?.digits).toBe(1);
    expect(describeInteger('000123')?.digits).toBe(3);
    expect(describeInteger('999999999999999')?.digits).toBe(15);
  });

  it('非法与超长返回 null', () => {
    expect(describeInteger('')).toBeNull();
    expect(describeInteger('12.3')).toBeNull();
    expect(describeInteger('-5')).toBeNull();
    expect(describeInteger('1000000000000000')).toBeNull();
  });
});
