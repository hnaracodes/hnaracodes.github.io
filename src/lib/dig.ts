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
