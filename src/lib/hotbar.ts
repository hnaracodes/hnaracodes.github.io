export interface KeyPress { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; inField: boolean }

/** Hotbar slot for a key press, or null if the key belongs to the browser or a field. */
export function slotForKey(e: KeyPress): 0 | 1 | 2 | 3 | 4 | null {
  if (e.metaKey || e.ctrlKey || e.altKey || e.inField) return null;
  return /^[1-5]$/.test(e.key) ? ((Number(e.key) - 1) as 0 | 1 | 2 | 3 | 4) : null;
}
