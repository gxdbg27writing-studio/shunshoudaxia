import { describe, expect, it } from 'vitest';
import { greetingKey } from './greeting';

const at = (h: number, m = 0) => new Date(2026, 10, 28, h, m);

describe('问候语时段', () => {
  it('五个时段边界都落在正确档位', () => {
    expect(greetingKey(at(0))).toBe('night');
    expect(greetingKey(at(4, 59))).toBe('night');
    expect(greetingKey(at(5))).toBe('morning');
    expect(greetingKey(at(10, 59))).toBe('morning');
    expect(greetingKey(at(11))).toBe('noon');
    expect(greetingKey(at(12, 59))).toBe('noon');
    expect(greetingKey(at(13))).toBe('afternoon');
    expect(greetingKey(at(17, 59))).toBe('afternoon');
    expect(greetingKey(at(18))).toBe('evening');
    expect(greetingKey(at(23, 59))).toBe('evening');
  });
});
