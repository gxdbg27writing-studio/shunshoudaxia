import { describe, expect, it } from 'vitest';
import { greetingKey } from './greeting';

const at = (h: number, m = 0) => new Date(2026, 10, 28, h, m);

describe('问候语时段', () => {
  it('九段边界都落在正确档位', () => {
    expect(greetingKey(at(0))).toBe('night');
    expect(greetingKey(at(4, 59))).toBe('night');

    expect(greetingKey(at(5))).toBe('dawn');
    expect(greetingKey(at(6, 59))).toBe('dawn');

    expect(greetingKey(at(7))).toBe('breakfast');
    expect(greetingKey(at(8, 59))).toBe('breakfast');

    expect(greetingKey(at(9))).toBe('forenoon');
    expect(greetingKey(at(10, 59))).toBe('forenoon');

    expect(greetingKey(at(11))).toBe('lunch');
    expect(greetingKey(at(13, 29))).toBe('lunch');

    expect(greetingKey(at(13, 30))).toBe('afternoon');
    expect(greetingKey(at(16, 59))).toBe('afternoon');

    expect(greetingKey(at(17))).toBe('supper');
    expect(greetingKey(at(19, 29))).toBe('supper');

    expect(greetingKey(at(19, 30))).toBe('evening');
    expect(greetingKey(at(21, 29))).toBe('evening');

    expect(greetingKey(at(21, 30))).toBe('rest');
    expect(greetingKey(at(22, 59))).toBe('rest');

    expect(greetingKey(at(23))).toBe('night');
    expect(greetingKey(at(23, 59))).toBe('night');
  });
});
