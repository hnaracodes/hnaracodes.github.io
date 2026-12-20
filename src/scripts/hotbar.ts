import { slotForKey } from '../lib/hotbar';

const slots = [...document.querySelectorAll<HTMLAnchorElement>('[data-hotbar] [data-slot]')];
const slot = (i: number | null) => slots.find((s) => s.dataset.slot === String(i));

addEventListener('keydown', (e) => {
  if (e.repeat) return;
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
