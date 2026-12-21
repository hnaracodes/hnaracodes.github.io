import AxeBuilder from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContextOptions } from 'playwright';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
afterAll(() => browser.close());

async function open(options: BrowserContextOptions) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(process.env.SITE_URL!, { waitUntil: 'networkidle' });
  return { page, errors, close: () => context.close() };
}

const sizes = { desktop: { width: 1280, height: 800 }, phone: { width: 360, height: 740 } };

for (const [name, viewport] of Object.entries(sizes)) {
  for (const javaScriptEnabled of [true, false]) {
    describe(`${name}, JavaScript ${javaScriptEnabled ? 'on' : 'off'}`, () => {
      test('shows every section without sideways scrolling or errors', async () => {
        const { page, errors, close } = await open({ viewport, javaScriptEnabled });
        for (const text of ['Hruday Nara', 'Llama-Emotion', 'SynCode', 'GuideGlass', 'TPU kernels', 'heart model', 'Carnegie Mellon Racing', 'LG Hacks', 'PyTorch', 'Predicting chaotic systems', 'Llama-Emotion', 'Xu Lab']) {
          expect(await page.getByText(text).first().isVisible(), text).toBe(true);
        }
        for (const id of ['projects', 'experience', 'research', 'contact']) {
          expect(await page.locator(`section#${id}`).count(), id).toBe(1);
        }
        const bodyWidth = (await page.locator('body').boundingBox())!.width;
        expect(bodyWidth).toBeLessThanOrEqual(viewport.width);
        for (const box of await page.locator('.panel').all()) {
          const b = (await box.boundingBox())!;
          expect(b.x + b.width).toBeLessThanOrEqual(viewport.width);
          expect(b.x).toBeGreaterThanOrEqual(0);
        }
        for (const label of await page.locator('.slot > span').all()) {
          if (!(await label.isVisible())) continue; // the sky switch leaves the hotbar on phones and without JavaScript
          const fits = await label.evaluate((el) => el.getBoundingClientRect().width <= el.closest('.slot')!.clientWidth - 4);
          expect(fits, `${await label.textContent()} fits its slot`).toBe(true);
        }
        expect(errors).toEqual([]);
        await close();
      });
    });
  }
}

test('marks the resume as missing until the PDF is added', async () => {
  const { page, close } = await open({ viewport: sizes.desktop });
  const { existsSync } = await import('node:fs');
  const link = page.locator('a[href="/resume.pdf"]');
  if (existsSync('public/resume.pdf')) expect(await link.count()).toBeGreaterThan(0);
  else {
    expect(await link.count()).toBe(0);
    expect(await page.getByText('Resume coming soon').first().isVisible()).toBe(true);
  }
  await close();
});

test('the SynCode card plays the real recording, with a poster', async () => {
  const { page, close } = await open({ viewport: sizes.desktop });
  const video = page.locator('video');
  expect(await video.count()).toBe(1);
  expect(await video.getAttribute('poster')).toBe('/media/syncode-poster.jpg');
  expect(await page.locator('video source').getAttribute('src')).toBe('/media/syncode.mp4');
  expect(await page.getByText('Recording coming soon').count()).toBe(0);
  for (const path of ['/media/syncode.mp4', '/media/syncode-poster.jpg']) {
    const r = await page.request.get(new URL(path, process.env.SITE_URL!).href);
    expect(r.status(), path).toBe(200);
  }
  await video.scrollIntoViewIfNeeded();
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 8000 }).toBeGreaterThan(0.5);
  expect(await video.evaluate((v: HTMLVideoElement) => [v.videoWidth, v.videoHeight])).toEqual([1600, 900]);
  await close();
});

for (const [name, viewport] of Object.entries(sizes)) {
  test(`meets WCAG A and AA checks on ${name}`, async () => {
    const { page, close } = await open({ viewport, reducedMotion: 'reduce' });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    await close();
  });
}

test('the skip link stays hidden while scrolling and appears on Tab', async () => {
  const { page, close } = await open({ viewport: sizes.phone, reducedMotion: 'reduce' });
  const skip = page.getByRole('link', { name: 'Skip to projects' });
  const onScreen = () => skip.evaluate((el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.bottom > 0 && r.top < innerHeight; });
  for (const y of [0, 1500, 3000, 6000]) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    expect(await onScreen(), `at ${y}`).toBe(false);
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.keyboard.press('Tab');
  expect(await onScreen()).toBe(true);
  await close();
});
