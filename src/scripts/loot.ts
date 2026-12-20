const HITS = 3;

document.querySelectorAll<HTMLElement>('[data-loot]').forEach((loot) => {
  const button = loot.querySelector('button')!;
  const text = loot.querySelector<HTMLElement>('[data-loot-text]')!;
  let hits = 0;
  button.addEventListener('click', () => {
    hits++;
    if (hits < HITS) {
      button.dataset.hits = String(hits);
      const left = HITS - hits;
      button.setAttribute('aria-label', `Break the gold block, ${left} ${left === 1 ? 'hit' : 'hits'} left`);
      return;
    }
    text.textContent = loot.dataset.loot!;
    text.hidden = false;
    text.focus({ preventScroll: true }); // the button is about to go, so move focus to what it revealed
    button.remove();
  });
});
