import { describe, expect, it } from 'vitest';
import { normalizeTheme, resolveTheme } from './theme';

describe('主题模型', () => {
  it('旧 normal 迁移到护眼', () => {
    expect(normalizeTheme('normal')).toBe('eye');
  });

  it('旧 colorblind 迁移到浅色，不再保留色盲主题', () => {
    expect(normalizeTheme('colorblind')).toBe('light');
  });

  it('未知值兜底到护眼，不白屏', () => {
    expect(normalizeTheme('something-else')).toBe('eye');
    expect(normalizeTheme(null)).toBe('eye');
  });

  it('四套主题都按原值保留', () => {
    expect(normalizeTheme('eye')).toBe('eye');
    expect(normalizeTheme('dark')).toBe('dark');
    expect(normalizeTheme('system')).toBe('system');
    expect(normalizeTheme('light')).toBe('light');
  });

  it('随系统按设备深浅解析，其余主题不跟随', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('eye', true)).toBe('eye');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
  });
});
