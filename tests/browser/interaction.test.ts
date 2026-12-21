import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright';
import { layout, START } from '../../src/lib/pendulum';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
afterAll(() => browser.close());

async function open(options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  await page.goto(process.env.SITE_URL!, { waitUntil: 'networkidle' });
  return { page, close: () => context.close() };
}

/** Wait until scrolling, digging and the hotbar have all stopped changing. */
async function settle(page: Page) {
  const look = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      return [scrollY, innerWidth, document.querySelector<HTMLCanvasElement>('[data-shaft] canvas')?.toDataURL(), document.querySelector('[aria-current]')?.textContent].join('|');
    });
  let before = await look();
  await expect.poll(async () => {
    const now = await look();
    const same = now === before;
    before = now;
    return same;
  }, { interval: 30, timeout: 8000 }).toBe(true);
}
const jump = (page: Page, y: number) => page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);

/** Opacity down the left edge of the dig canvas, one sample every 8 px of viewport height. */
const blocks = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-shaft] canvas')!;
    const scale = canvas.height / canvas.clientHeight;
    const top = canvas.getBoundingClientRect().top;
    const ctx = canvas.getContext('2d')!;
    const out: { y: number; solid: boolean }[] = [];
    for (let y = 0; y < canvas.clientHeight; y += 8) {
      out.push({ y: top + y, solid: ctx.getImageData(2, Math.floor(y * scale), 1, 1).data[3] > 0 });
    }
    return out;
  });

describe('hotbar', () => {
  test('number keys jump to a section and mark it as current', async () => {
    const { page, close } = await open({ reducedMotion: 'reduce' });
    await page.keyboard.press('3');
    await settle(page);
    const top = await page.locator('#research').evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThan(140);
    expect(await page.locator('[data-slot][aria-current="true"]').getAttribute('data-slot')).toBe('2');
    await close();
  });

  test.each([[1280, 800], [360, 740]])('marks Contact at the very bottom and nothing in the sky at %ix%i', async (width, height) => {
    const { page, close } = await open({ reducedMotion: 'reduce', viewport: { width, height } });
    expect(await page.locator('[data-slot][aria-current]').count()).toBe(0);
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await settle(page);
    expect(await page.locator('[data-slot][aria-current="true"]').getAttribute('data-slot')).toBe('3');
    await close();
  });
});

describe('keyboard', () => {
  test('focus is never hidden behind the phone hotbar', async () => {
    const { page, close } = await open({ reducedMotion: 'reduce', viewport: { width: 360, height: 740 } });
    const seen: string[] = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(async () => {
        for (let k = 0; k < 2; k++) await new Promise(requestAnimationFrame);
        const el = document.activeElement!;
        if (el === document.body) return null;
        const bar = document.querySelector('[data-hotbar]')!;
        return { name: el.textContent!.trim() || el.getAttribute('aria-label')!, hidden: !bar.contains(el) && el.getBoundingClientRect().bottom > bar.getBoundingClientRect().top };
      });
      if (!at) break;
      seen.push(at.name);
      expect(at.hidden, `${at.name} is behind the hotbar`).toBe(false);
    }
    expect(seen).toContain('Back to the surface');
    await close();
  });

  test('number keys can be turned off, and stay off after a reload', async () => {
    const { page, close } = await open({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Turn off number keys' }).click();
    const before = await page.evaluate(() => scrollY);
    await page.keyboard.press('1');
    await settle(page);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await page.reload({ waitUntil: 'networkidle' });
    await jump(page, 0);
    await page.keyboard.press('3');
    await settle(page);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.getByRole('button', { name: 'Turn on number keys' }).click();
    await page.keyboard.press('1');
    await settle(page);
    expect(Math.abs(await page.locator('#projects').evaluate((el) => el.getBoundingClientRect().top))).toBeLessThan(140);
    await close();
  });
});

describe('digging', () => {
  test('the finished shaft shows if the script never loads', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.goto(process.env.SITE_URL!);
    await expect.poll(() => page.locator('.dirt-wall').evaluate((el) => getComputedStyle(el).visibility), { timeout: 8000 }).toBe('visible');
    await context.close();
  });

  test('leaves no blocks above the miner after a jump and a resize', async () => {
    const { page, close } = await open();
    await jump(page, 2500);
    await settle(page);
    for (const size of [{ width: 1280, height: 800 }, { width: 820, height: 900 }, { width: 360, height: 740 }]) {
      await page.setViewportSize(size);
      await settle(page);
      const column = await blocks(page);
      const line = size.height * 0.6;
      expect(column.filter((b) => b.solid && b.y < line - 40), `${size.width} above`).toEqual([]);
      expect(column.filter((b) => !b.solid && b.y > line + 40 && b.y < size.height), `${size.width} below`).toEqual([]);
    }
    await close();
  });

  test('scrolling back up builds the shaft back up, then digging resumes', async () => {
    const { page, close } = await open();
    const mode = () => page.locator('[data-shaft] canvas').getAttribute('data-mode');
    await jump(page, 2500);
    await settle(page);
    expect(await mode()).toBe('dig');
    await jump(page, 2000);
    await settle(page);
    expect(await mode()).toBe('build');
    const column = await blocks(page);
    expect(column.filter((b) => !b.solid && b.y > 800 * 0.6 + 40 && b.y < 800), 'blocks are back below the miner').toEqual([]);
    await jump(page, 2300);
    await settle(page);
    expect(await mode()).toBe('dig');
    await close();
  });

  test('the shaft is clear at the bottom of the page', async () => {
    const { page, close } = await open();
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await settle(page);
    expect((await blocks(page)).filter((b) => b.solid)).toEqual([]);
    await close();
  });

  test.each([[1280, 800], [820, 900], [360, 740]])('the miner lands on the campfire floor at %ix%i', async (width, height) => {
    const { page, close } = await open({ reducedMotion: 'reduce', viewport: { width, height } });
    const bottom = (sel: string) => page.locator(sel).evaluate((el) => el.getBoundingClientRect().bottom);
    expect(Math.abs((await bottom('[data-shaft] .miner')) - (await bottom('[data-chamber]')))).toBeLessThan(2);
    await close();
  });

  test('with reduced motion the shaft is already dug', async () => {
    const { page, close } = await open({ reducedMotion: 'reduce' });
    expect(await page.locator('[data-shaft] canvas').count()).toBe(0);
    expect(await page.locator('[data-shaft] .miner').evaluate((el) => getComputedStyle(el).display)).not.toBe('none');
    await close();
  });
});

describe('pendulum', () => {
  const picture = (page: Page) => page.locator('[data-pendulum] canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL());

  test('waits for a press, runs, pauses off screen, and resets', async () => {
    const { page, close } = await open();
    const box = page.locator('[data-pendulum]');
    await box.scrollIntoViewIfNeeded();
    await settle(page);
    const still = await picture(page);
    await page.waitForTimeout(300);
    expect(await picture(page)).toBe(still);

    await box.getByRole('button', { name: 'Drop them' }).press('Enter');
    await expect.poll(() => picture(page)).not.toBe(still);

    await jump(page, 0);
    await settle(page);
    const hidden = await picture(page);
    await page.waitForTimeout(400);
    expect(await picture(page)).toBe(hidden);

    await box.scrollIntoViewIfNeeded();
    await box.getByRole('button', { name: 'Reset' }).click();
    await settle(page);
    expect(await picture(page)).toBe(still);
    await close();
  });

  test('can be dragged and released', async () => {
    const { page, close } = await open();
    const canvas = page.locator('[data-pendulum] canvas');
    await canvas.scrollIntoViewIfNeeded();
    await settle(page);
    const still = await picture(page);
    const b = (await canvas.boundingBox())!;
    const { tip } = layout(START, b.width);
    await page.mouse.move(b.x + tip.x, b.y + tip.y);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.6, { steps: 5 });
    const held = await picture(page);
    expect(held).not.toBe(still);
    await page.mouse.up();
    await expect.poll(() => picture(page)).not.toBe(held);
    await close();
  });
});

describe('caves', () => {
  const visibleCaves = (page: Page, scope: string) =>
    page.locator(`${scope} .cave`).evaluateAll((els, width) =>
      Promise.all(
        els
          .filter((el) => getComputedStyle(el).display !== 'none')
          .map(async (el) => {
            const img = el as HTMLImageElement;
            img.loading = 'eager';
            await img.decode();
            const box = img.getBoundingClientRect();
            return { src: img.getAttribute('src')!, loaded: img.naturalWidth > 0, onScreen: box.right > 0 && box.left < width };
          }),
      ), page.viewportSize()!.width);

  test.each([[1280, 800], [1920, 1080], [360, 740]])('every underground layer has its own caves at %ix%i', async (width, height) => {
    const { page, close } = await open({ viewport: { width, height } });
    for (const layer of ['dirt', 'stone', 'cavern']) {
      const caves = await visibleCaves(page, `.layer.${layer}`);
      expect(caves.length, `${layer} cave count`).toBeGreaterThanOrEqual(width < 600 ? 1 : 2);
      for (const cave of caves) {
        expect(cave.src).toContain(`cave-${layer}`);
        expect(cave.loaded, cave.src).toBe(true);
        expect(cave.onScreen, cave.src).toBe(true);
      }
    }
    const lava = await visibleCaves(page, '.bedrock');
    expect(lava.map((c) => c.src)).toEqual(['/art/cave-ember-a.png']);
    await close();
  });

  test('there are no hidden secrets left to find', async () => {
    const { page, close } = await open();
    expect(await page.locator('[data-loot]').count()).toBe(0);
    expect(await page.locator('body').innerText()).not.toMatch(/secret/i);
    await close();
  });
});

describe('pendulum without JavaScript', () => {
  test('is hidden', async () => {
    const { page, close } = await open({ javaScriptEnabled: false });
    expect(await page.locator('[data-pendulum]').isVisible()).toBe(false);
    await close();
  });
});
