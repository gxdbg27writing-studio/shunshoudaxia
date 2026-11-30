import { describe, expect, it } from 'vitest';
import { checkRange } from './range';

describe('checkRange', () => {
  it('普通值不提示', () => {
    expect(checkRange('length', 1000, 'm')?.level).toBe('ok');
    expect(checkRange('number', 1234567890, 'n_ge')?.level).toBe('ok');
  });

  it('数字软上限提示、硬上限拒绝', () => {
    expect(checkRange('number', 1e13, 'n_ge')?.level).toBe('warn');
    expect(checkRange('number', 1e16, 'n_ge')?.level).toBe('blocked');
  });

  it('按所选单位换算后再判断', () => {
    // 1e9 公斤 = 1e12 克，正好到硬上限，只警告不拒绝
    expect(checkRange('weight', 1e9, 'kg')?.level).toBe('warn');
    // 1e10 公斤 = 1e13 克，超过硬上限
    expect(checkRange('weight', 1e10, 'kg')?.level).toBe('blocked');
    // 1e6 吨 = 1e12 克，正好到硬上限，只警告不拒绝
    expect(checkRange('weight', 1e6, 't')?.level).toBe('warn');
    // 1e7 吨 = 1e13 克，超过硬上限
    expect(checkRange('weight', 1e7, 't')?.level).toBe('blocked');
  });

  it('时长按秒判断，单价按输入值判断', () => {
    expect(checkRange('datetime', 100, 'year')?.level).toBe('ok');
    expect(checkRange('datetime', 1000, 'year')?.level).toBe('warn');
    expect(checkRange('datetime', 2000, 'year')?.level).toBe('blocked');
    expect(checkRange('price', 1e7, 'jin')?.level).toBe('warn');
    expect(checkRange('price', 1e10, 'jin')?.level).toBe('blocked');
  });

  it('未知单位返回 null', () => {
    expect(checkRange('length', 1, 'nope')).toBeNull();
  });
});
