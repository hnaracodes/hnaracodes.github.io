// Day or night follows the visitor's clock. The switch overrides it until the tab closes,
// and the inline script in Base.astro has already set the first sky before paint.
import { skyAt, type Sky } from '../lib/sky';

const KEY = 'sky';
const root = document.documentElement;
const toggles = [...document.querySelectorAll<HTMLButtonElement>('[data-sky-toggle]')];
const themeColor = document.querySelector('meta[name="theme-color"]');

function chosen(): Sky | null {
  try {
    const v = sessionStorage.getItem(KEY);
    return v === 'day' || v === 'night' ? v : null;
  } catch {
    return null;
  }
}

function show(sky: Sky) {
  root.dataset.sky = sky;
  const next = sky === 'day' ? 'night' : 'day';
  for (const t of toggles) {
    t.setAttribute('aria-label', `Switch to ${next} sky`);
    t.querySelector('img')!.src = `/art/icon-${next}.png`;
    const label = t.querySelector('span');
    if (label) label.textContent = next === 'night' ? 'Night' : 'Day';
  }
  themeColor?.setAttribute('content', sky === 'day' ? '#2f78bf' : '#0b1030');
}

for (const t of toggles) {
  t.addEventListener('click', () => {
    const sky: Sky = root.dataset.sky === 'night' ? 'day' : 'night';
    try { sessionStorage.setItem(KEY, sky); } catch { /* still switches for this page */ }
    show(sky);
  });
}

show(chosen() ?? skyAt(new Date()));
setInterval(() => { if (!chosen()) show(skyAt(new Date())); }, 60_000); // catch sunset with the page open
