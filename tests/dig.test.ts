import { describe, expect, test } from 'vitest';
import { crackStage, minerY } from '../src/lib/dig';

const page = { viewportH: 800, shaftTop: 700, shaftH: 5000 };

describe('minerY', () => {
  test('stays on the surface until the ground reaches the miner', () => {
    expect(minerY({ ...page, scrollY: 0 })).toBe(0);
  });
  test('stops at the bottom of the shaft', () => {
    expect(minerY({ ...page, scrollY: 99_999 })).toBe(5000);
  });
  test('never moves up while scrolling down', () => {
    let last = -1;
    for (let scrollY = 0; scrollY < 7000; scrollY += 37) {
      const y = minerY({ ...page, scrollY });
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });
  test('depends only on where the page is, not how it got there', () => {
    const before = minerY({ ...page, scrollY: 2000 });
    minerY({ ...page, scrollY: 6000 });
    expect(minerY({ ...page, scrollY: 2000 })).toBe(before);
  });
});

describe('crackStage', () => {
  test('every row fully above the miner is broken', () => {
    for (let y = 0; y < 2000; y += 13) {
      for (let row = 0; (row + 1) * 32 <= y; row++) expect(crackStage(row * 32, y, 32)).toBe(3);
    }
  });
  test('a row cracks in order as the miner works through it', () => {
    expect([0, 12, 24, 32].map((y) => crackStage(0, y, 32))).toEqual([0, 1, 2, 3]);
  });
  test('rows below the miner are untouched', () => {
    expect(crackStage(320, 200, 32)).toBe(0);
  });
});
