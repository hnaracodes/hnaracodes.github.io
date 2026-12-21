export type Sky = 'day' | 'night';

/** Local hours when the sun is up. The inline script in Base.astro repeats these two numbers. */
export const SUNRISE = 6;
export const SUNSET = 19;

export function skyAt(date: Date): Sky {
  const h = date.getHours();
  return h >= SUNRISE && h < SUNSET ? 'day' : 'night';
}
