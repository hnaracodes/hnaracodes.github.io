import { describe, expect, test } from 'vitest';
import { blockLook, crackStage, minerY, modeFor, placeScale } from '../src/lib/dig';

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

describe('modeFor', () => {
  test('scrolling down digs and scrolling up builds', () => {
    expect(modeFor('build', 100, 140)).toBe('dig');
    expect(modeFor('dig', 140, 100)).toBe('build');
  });
  test('keeps the last mode while standing still or before the first frame', () => {
    expect(modeFor('build', 100, 100)).toBe('build');
    expect(modeFor('dig', NaN, 100)).toBe('dig');
  });
});

describe('blockLook', () => {
  test('digging shows the cracks', () => {
    expect([0, 1, 2].map((s) => blockLook(s as 0 | 1 | 2, 'dig'))).toEqual([
      { shown: true, cracks: 0 }, { shown: true, cracks: 1 }, { shown: true, cracks: 2 },
    ]);
  });
  test('building puts back whole blocks, never cracked ones', () => {
    for (const s of [0, 1, 2] as const) expect(blockLook(s, 'build')).toEqual({ shown: true, cracks: 0 });
  });
  test('a broken block is gone either way', () => {
    expect(blockLook(3, 'dig').shown).toBe(false);
    expect(blockLook(3, 'build').shown).toBe(false);
  });
});

describe('placeScale', () => {
  test('a placed block pops in from half size and settles at full size', () => {
    expect(placeScale(0)).toBe(0.5);
    expect(placeScale(0.05)).toBeGreaterThan(0.5);
    expect(placeScale(0.05)).toBeLessThan(1);
    expect(placeScale(1)).toBe(1);
  });
  test('grows without shrinking back', () => {
    let last = 0;
    for (let t = 0; t <= 0.3; t += 0.01) {
      expect(placeScale(t)).toBeGreaterThanOrEqual(last);
      last = placeScale(t);
    }
  });
});
