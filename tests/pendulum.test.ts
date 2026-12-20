import { describe, expect, test } from 'vitest';
import { advance, energy, grab, layout, pull, rk4, START, type State } from '../src/lib/pendulum';

const DT = 1 / 240;
const run = (s: State, seconds: number) => {
  for (let i = 0; i < seconds / DT; i++) s = rk4(s, DT);
  return s;
};

describe('double pendulum', () => {
  test('hanging at rest stays at rest', () => {
    for (const v of run([0, 0, 0, 0], 5)) expect(v).toBeCloseTo(0, 12);
  });

  test('keeps its energy to within 0.1% over 10 seconds', () => {
    const start: State = [2, 2, 0, 0];
    expect(Math.abs(energy(run(start, 10)) / energy(start) - 1)).toBeLessThan(0.001);
  });

  test('two nearly identical drops end up far apart', () => {
    let a: State = [2, 2, 0, 0];
    let b: State = [2.001, 2, 0, 0];
    let widest = 0;
    for (let i = 0; i < 20 / DT; i++) {
      a = rk4(a, DT);
      b = rk4(b, DT);
      widest = Math.max(widest, Math.abs(a[1] - b[1]));
    }
    expect(widest).toBeGreaterThan(0.5);
  });

  test('coming back to a hidden tab does not make it jump', () => {
    const s: State = [2, 2, 1, -1];
    expect(advance(s, 600_000)).toEqual(advance(s, 50));
  });

  test('negative or zero elapsed time changes nothing', () => {
    const s: State = [2, 2, 1, -1];
    expect(advance(s, 0)).toEqual(s);
    expect(advance(s, -5)).toEqual(s);
  });
});

describe('dragging', () => {
  const size = 340;
  const apart: State[] = [[0.4, -1.2, 0, 0], [2.3, 2.75 + 4 * Math.PI, 0, 0]]; // the second has spun around twice

  test('any of the four balls can be grabbed', () => {
    apart.forEach((pose, which) => {
      const { mid, tip } = layout(pose, size);
      expect(grab(mid, size, apart)).toMatchObject({ which, part: 'mid' });
      expect(grab(tip, size, apart)).toMatchObject({ which, part: 'tip' });
    });
  });

  test('empty space cannot be grabbed', () => {
    expect(grab({ x: 2, y: 2 }, size, apart)).toBeNull();
  });

  test('picking up a ball off-center does not move it', () => {
    for (const pose of [...apart, START]) {
      for (const part of ['mid', 'tip'] as const) {
        const ball = layout(pose, size)[part];
        const press = { x: ball.x + 7, y: ball.y - 5 };
        const held = grab(press, size, [pose])!;
        const after = layout(pull(held, press, size, pose), size);
        for (const p of ['mid', 'tip'] as const) {
          expect(after[p].x).toBeCloseTo(layout(pose, size)[p].x, 6);
          expect(after[p].y).toBeCloseTo(layout(pose, size)[p].y, 6);
        }
      }
    }
  });
});
