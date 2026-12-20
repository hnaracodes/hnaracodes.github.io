import { slotForKey } from '../lib/hotbar';

const slots = [...document.querySelectorAll<HTMLAnchorElement>('[data-hotbar] [data-slot]')];
const slot = (i: number | null) => slots.find((s) => s.dataset.slot === String(i));

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const inField = e.target instanceof Element && Boolean(e.target.closest('input, textarea, select, [contenteditable]'));
  slot(slotForKey({ key: e.key, metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, inField }))?.click();
});

// Whatever crosses the middle of the screen is the current section.
const sections = ['projects', 'experience', 'research', 'contact'];
const watcher = new IntersectionObserver(
  (entries) => {
    const now = entries.find((e) => e.isIntersecting);
    if (!now) return;
    slots.forEach((s) => s.removeAttribute('aria-current'));
    const index = sections.indexOf(now.target.id);
    if (index >= 0) slot(index)?.setAttribute('aria-current', 'true');
  },
  { rootMargin: '-50% 0px -50% 0px' },
);
['top', ...sections].forEach((id) => watcher.observe(document.getElementById(id)!));
