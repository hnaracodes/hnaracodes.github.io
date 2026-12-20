import { slotForKey } from '../lib/hotbar';

const slots = [...document.querySelectorAll<HTMLAnchorElement>('[data-hotbar] [data-slot]')];
const slot = (i: number | null) => slots.find((s) => s.dataset.slot === String(i));

// Single-key shortcuts get in the way of some speech and switch users, so they can be turned off.
const SETTING = 'number-keys';
const toggle = document.querySelector<HTMLButtonElement>('[data-keys]')!;
let keysOn = true;
try { keysOn = localStorage.getItem(SETTING) !== 'off'; } catch { /* storage blocked: keep the default */ }

function showKeys() {
  toggle.textContent = keysOn ? 'Turn off number keys' : 'Turn on number keys';
  for (const s of slots) {
    if (keysOn) s.setAttribute('aria-keyshortcuts', String(Number(s.dataset.slot) + 1));
    else s.removeAttribute('aria-keyshortcuts');
  }
  document.documentElement.classList.toggle('no-keys', !keysOn);
}
toggle.addEventListener('click', () => {
  keysOn = !keysOn;
  try { localStorage.setItem(SETTING, keysOn ? 'on' : 'off'); } catch { /* still applies for this visit */ }
  showKeys();
});
showKeys();

addEventListener('keydown', (e) => {
  if (e.repeat || !keysOn) return;
  const inField = e.target instanceof Element && Boolean(e.target.closest('input, textarea, select, [contenteditable]'));
  slot(slotForKey({ key: e.key, metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, inField }))?.click();
});

// Whatever crosses the middle of the screen is the current section.
// The footer still counts as Contact.
const places: [selector: string, slot: number | null][] = [
  ['#top', null], ['#projects', 0], ['#experience', 1], ['#research', 2], ['#contact', 3], ['.bedrock', 3],
];
const watcher = new IntersectionObserver(
  (entries) => {
    const now = entries.find((e) => e.isIntersecting);
    if (!now) return;
    slots.forEach((s) => s.removeAttribute('aria-current'));
    const place = places.find(([selector]) => now.target.matches(selector))!;
    if (place[1] !== null) slot(place[1])?.setAttribute('aria-current', 'true');
  },
  { rootMargin: '-50% 0px -50% 0px' },
);
places.forEach(([selector]) => watcher.observe(document.querySelector(selector)!));
