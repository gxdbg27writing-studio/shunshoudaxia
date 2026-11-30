import { describe, expect, it } from 'vitest';
import { i18n } from './index';
import { CURRENCY_CODES, UNITS } from '../core/convert';

type Dict = Record<string, unknown>;

function flatten(value: unknown, prefix = '', out: Dict = {}): Dict {
  if (!value || typeof value !== 'object') {
    out[prefix] = value;
    return out;
  }
  for (const [key, child] of Object.entries(value as Dict)) {
    flatten(child, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

const zh = flatten(i18n.global.getLocaleMessage('zh-CN') as unknown);
const en = flatten(i18n.global.getLocaleMessage('en') as unknown);

describe('i18n 覆盖', () => {
  it('中英文键完全一致', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  });

  it('没有值等于自己的键（裸文案键会在这里暴露）', () => {
    for (const [key, value] of Object.entries(zh)) {
      if (typeof value === 'string') expect(value).not.toBe(key);
    }
    for (const [key, value] of Object.entries(en)) {
      if (typeof value === 'string') expect(value).not.toBe(key);
    }
  });

  it('单位分类的每个单位都有中文名和符号来源', () => {
    const expected = [
      ...Object.values(UNITS).flatMap((list) => list.map((u) => `convert.unit.${u.key}`)),
      ...CURRENCY_CODES.map((code) => `convert.unit.${code}`),
    ];
    for (const key of expected) {
      expect(zh[key], `missing zh: ${key}`).toBeTruthy();
      expect(en[key], `missing en: ${key}`).toBeTruthy();
      expect(zh[key]).not.toBe(key);
      expect(en[key]).not.toBe(key);
    }
    expect(zh['convert.unit.km']).toBe('公里');
  });
});
