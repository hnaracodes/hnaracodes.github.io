import { describe, expect, test } from 'vitest';
import { skyAt } from '../src/lib/sky';

const at = (h: number, m = 0) => new Date(2026, 11, 20, h, m);

describe('skyAt', () => {
  test('is day from 6am up to 7pm', () => {
    for (const [h, m] of [[6, 0], [12, 0], [18, 59]]) expect(skyAt(at(h, m))).toBe('day');
  });
  test('is night from 7pm until 6am', () => {
    for (const [h, m] of [[19, 0], [23, 30], [0, 0], [5, 59]]) expect(skyAt(at(h, m))).toBe('night');
  });
});
