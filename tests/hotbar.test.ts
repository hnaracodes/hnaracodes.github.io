import { expect, test } from 'vitest';
import { slotForKey } from '../src/lib/hotbar';

const press = (key: string, extra = {}) =>
  slotForKey({ key, metaKey: false, ctrlKey: false, altKey: false, inField: false, ...extra });

test('keys 1 to 5 pick the five slots', () => {
  expect(['1', '2', '3', '4', '5'].map((k) => press(k))).toEqual([0, 1, 2, 3, 4]);
});

test('other keys do nothing', () => {
  for (const key of ['0', '6', 'a', 'Enter', '', '12']) expect(press(key)).toBeNull();
});

test('browser shortcuts and typing win over the hotbar', () => {
  for (const extra of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }, { inField: true }]) {
    expect(press('1', extra)).toBeNull();
  }
});
