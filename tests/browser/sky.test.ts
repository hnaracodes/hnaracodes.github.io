import AxeBuilder from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContextOptions } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
afterAll(() => browser.close());

/** Open the page with the visitor's clock showing `time` (local, HH:MM). */
async function openAt(time: string, options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`2026-12-20T${time}:00`));
  await page.goto(process.env.SITE_URL!, { waitUntil: 'networkidle' });
  return { page, close: () => context.close() };
}
const skyOf = (page: Awaited<ReturnType<typeof openAt>>['page']) => page.evaluate(() => document.documentElement.dataset.sky);

describe('day and night', () => {
  test.each([['05:59', 'night'], ['06:00', 'day'], ['13:15', 'day'], ['18:59', 'day'], ['19:00', 'night'], ['23:30', 'night']])(
    'follows the visitor’s clock at %s', async (time, sky) => {
      const { page, close } = await openAt(time);
      expect(await skyOf(page)).toBe(sky);
      await close();
    },
  );

  test('the switch flips the sky and remembers it on reload', async () => {
    const { page, close } = await openAt('13:15');
    await page.getByRole('button', { name: 'Switch to night sky' }).click();
    expect(await skyOf(page)).toBe('night');
    await page.reload({ waitUntil: 'networkidle' });
    expect(await skyOf(page)).toBe('night');
    await page.getByRole('button', { name: 'Switch to day sky' }).click();
    expect(await skyOf(page)).toBe('day');
    await close();
  });

  test('on phones the switch sits in the sky, not the full hotbar', async () => {
    const { page, close } = await openAt('21:00', { viewport: { width: 360, height: 740 } });
    const toggle = page.getByRole('button', { name: 'Switch to day sky' });
    expect(await toggle.count()).toBe(1);
    expect(await page.locator('[data-hotbar]').getByRole('button').count()).toBe(0);
    await toggle.click();
    expect(await skyOf(page)).toBe('day');
    await close();
  });

  test.each([[1280, 800], [360, 740]])('the night sky meets WCAG A and AA checks at %ix%i', async (width, height) => {
    const { page, close } = await openAt('22:00', { viewport: { width, height }, reducedMotion: 'reduce' });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    await close();
  });

  test('stays day without JavaScript', async () => {
    const { page, close } = await openAt('22:00', { javaScriptEnabled: false });
    const opacity = (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).opacity);
    expect(await opacity('.moon')).toBe('0');
    expect(await opacity('.sun')).toBe('1');
    await close();
  });
});

describe('living sky', () => {
  const moving = (page: Awaited<ReturnType<typeof openAt>>['page']) =>
    page.evaluate(() => document.querySelector('.sky')!.getAnimations({ subtree: true }).length);

  test('clouds, smoke, trees and fliers move by day, and stars and fireflies by night', async () => {
    const { page, close } = await openAt('13:15');
    const names = () => page.evaluate(() => document.querySelector('.sky')!.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName));
    const day = await names();
    for (const name of ['drift', 'smoke', 'sway', 'fly']) expect(day, name).toContain(name);
    await page.getByRole('button', { name: 'Switch to night sky' }).click();
    const night = await names();
    for (const name of ['twinkle', 'firefly']) expect(night, name).toContain(name);
    await close();
  });

  test('holds still with reduced motion', async () => {
    const { page, close } = await openAt('22:00', { reducedMotion: 'reduce' });
    expect(await moving(page)).toBe(0);
    await close();
  });

  test('the miner taps his pickaxe while waiting at the surface', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(process.env.SITE_URL!, { waitUntil: 'networkidle' });
    const picture = () => page.locator('[data-shaft] canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL());
    const first = await picture();
    await expect.poll(picture, { timeout: 5000, interval: 50 }).not.toBe(first);
    await context.close();
  });
});
