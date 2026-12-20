/** Two angles from straight down, then their speeds. Arms and masses are all 1. */
export type State = [a1: number, a2: number, w1: number, w2: number];

const G = 9.81;
const STEP = 1 / 240;
const MAX_GAP_MS = 50;

export const START: State = [2.3, 2.75, 0, 0];

function slope([a1, a2, w1, w2]: State): State {
  const d = a1 - a2;
  const den = 3 - Math.cos(2 * d);
  return [
    w1,
    w2,
    (-3 * G * Math.sin(a1) - G * Math.sin(a1 - 2 * a2) - 2 * Math.sin(d) * (w2 * w2 + w1 * w1 * Math.cos(d))) / den,
    (2 * Math.sin(d) * (2 * w1 * w1 + 2 * G * Math.cos(a1) + w2 * w2 * Math.cos(d))) / den,
  ];
}

const along = (s: State, k: State, h: number) => s.map((v, i) => v + k[i] * h) as State;

/** One classic fourth-order Runge-Kutta step. */
export function rk4(s: State, dt: number): State {
  const k1 = slope(s);
  const k2 = slope(along(s, k1, dt / 2));
  const k3 = slope(along(s, k2, dt / 2));
  const k4 = slope(along(s, k3, dt));
  return s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as State;
}

export function energy([a1, a2, w1, w2]: State): number {
  return w1 * w1 + 0.5 * w2 * w2 + w1 * w2 * Math.cos(a1 - a2) - G * (2 * Math.cos(a1) + Math.cos(a2));
}

/** Move forward in fixed steps. Long gaps, like a hidden tab, are cut to 50 ms. */
export function advance(s: State, elapsedMs: number): State {
  const steps = Math.floor(Math.max(0, Math.min(elapsedMs, MAX_GAP_MS)) / 1000 / STEP + 1e-9);
  for (let i = 0; i < steps; i++) s = rk4(s, STEP);
  return s;
}

export interface Point { x: number; y: number }

/** Where the pivot and both balls sit in a square of the given size. */
export function layout([a1, a2]: State, size: number): { pivot: Point; mid: Point; tip: Point; arm: number } {
  const arm = size * 0.235;
  const pivot = { x: size / 2, y: size / 2 };
  const mid = { x: pivot.x + Math.sin(a1) * arm, y: pivot.y + Math.cos(a1) * arm };
  return { pivot, mid, tip: { x: mid.x + Math.sin(a2) * arm, y: mid.y + Math.cos(a2) * arm }, arm };
}

/** Pose that puts the lower ball at a point, or as near as the arms reach. */
export function reach(target: Point, size: number, current: State): State {
  const { pivot, arm } = layout(current, size);
  const x = target.x - pivot.x;
  const y = target.y - pivot.y;
  const bend = Math.acos(Math.min(Math.hypot(x, y) / arm, 2) / 2);
  const aim = Math.atan2(x, y);
  const side = Math.sin(current[1] - current[0]) >= 0 ? 1 : -1; // keep the elbow bent the same way, even after spins
  return [aim - side * bend, aim + side * bend, 0, 0];
}

const GRIP = 34;

export interface Grip { which: number; part: 'mid' | 'tip'; dx: number; dy: number }

/** The ball nearest a press, from any of the poses, with where on the ball it was pressed. */
export function grab(press: Point, size: number, poses: State[]): Grip | null {
  let best: (Grip & { d: number }) | null = null;
  poses.forEach((pose, which) => {
    const balls = layout(pose, size);
    for (const part of ['tip', 'mid'] as const) {
      const ball = balls[part];
      const d = Math.hypot(press.x - ball.x, press.y - ball.y);
      if (d < GRIP && (!best || d < best.d)) best = { which, part, dx: press.x - ball.x, dy: press.y - ball.y, d };
    }
  });
  if (!best) return null;
  const { which, part, dx, dy } = best;
  return { which, part, dx, dy };
}

/** Pose with the grabbed ball under the pointer, at rest. */
export function pull(grip: Grip, pointer: Point, size: number, pose: State): State {
  const target = { x: pointer.x - grip.dx, y: pointer.y - grip.dy };
  if (grip.part === 'tip') return reach(target, size, pose);
  const { pivot } = layout(pose, size);
  return [Math.atan2(target.x - pivot.x, target.y - pivot.y), pose[1], 0, 0];
}
