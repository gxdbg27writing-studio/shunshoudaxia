import { describe, expect, it } from 'vitest';
import { normalizeNumber, stepValue } from './step';

describe('stepValue', () => {
  it('空值从 0 起算', () => {
    expect(stepValue('', 1)).toBe('1');
    expect(stepValue('', -1)).toBe('-1');
    expect(stepValue('', 5, { min: 0 })).toBe('5');
  });

  it('按步长加减', () => {
    expect(stepValue('10', 1)).toBe('11');
    expect(stepValue('10', -1)).toBe('9');
    expect(stepValue('1', 0.5)).toBe('1.5');
  });

  it('夹在上下限之间', () => {
    expect(stepValue('0', -1, { min: 0 })).toBe('0');
    expect(stepValue('365', 1, { max: 365 })).toBe('365');
  });

  it('不产生浮点尾巴', () => {
    expect(stepValue('0.1', 0.2)).toBe('0.3');
    expect(stepValue('1.005', 0.001)).toBe('1.006');
  });

  it('非数字按 0 处理', () => {
    expect(stepValue('abc', 1)).toBe('1');
  });
});

describe('normalizeNumber', () => {
  it('挡掉单位字与多余小数点', () => {
    expect(normalizeNumber('1斤')).toBe('1');
    expect(normalizeNumber('1.2.3')).toBe('1.2');
    expect(normalizeNumber('')).toBe('');
    expect(normalizeNumber('.5')).toBe('.5');
  });
});
