/** How far down the viewport the miner works. */
const FOCUS = 0.6;

export interface DigView { scrollY: number; viewportH: number; shaftTop: number; shaftH: number }

/** Depth dug so far in pixels. Worked out from scroll position alone, so it can't drift. */
export function minerY({ scrollY, viewportH, shaftTop, shaftH }: DigView): number {
  return Math.max(0, Math.min(shaftH, scrollY + viewportH * FOCUS - shaftTop));
}

/** 0 is whole, 1 and 2 are cracked, 3 is broken. */
export function crackStage(rowTop: number, depth: number, rowH: number): 0 | 1 | 2 | 3 {
  return Math.max(0, Math.min(3, Math.floor(((depth - rowTop) / rowH) * 3))) as 0 | 1 | 2 | 3;
}

export type Mode = 'dig' | 'build';

/** Scrolling down digs, scrolling up builds, and standing still keeps whatever the miner was doing. */
export function modeFor(prev: Mode, from: number, to: number): Mode {
  if (to === from || Number.isNaN(from)) return prev;
  return to > from ? 'dig' : 'build';
}

/** Broken blocks are gone either way. On the way back up, blocks go back in whole. */
export function blockLook(stage: 0 | 1 | 2 | 3, mode: Mode): { shown: boolean; cracks: 0 | 1 | 2 } {
  if (stage === 3) return { shown: false, cracks: 0 };
  return { shown: true, cracks: mode === 'build' ? 0 : stage };
}

/** Seconds a placed block takes to grow to full size. */
export const PLACE_TIME = 0.12;

/** A placed block pops in from half size, easing out so it lands softly. */
export function placeScale(age: number): number {
  const t = Math.max(0, Math.min(1, age / PLACE_TIME));
  return 0.5 + 0.5 * (1 - (1 - t) ** 3);
}
