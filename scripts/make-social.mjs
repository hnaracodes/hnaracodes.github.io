// Takes the link-preview image from the real page. Run `npm run build` first, then `npm run social`.
import { preview } from 'astro';
import { chromium } from 'playwright';

const server = await preview({ logLevel: 'error', server: { port: 4397 } });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`http://localhost:${server.port}`, { waitUntil: 'networkidle' });
await page.waitForSelector('.digging');
await page.addStyleTag({
  content: `.hotbar, .hero .actions { display: none }
    .sky { min-height: 560px } .hero { padding-top: 90px }
    .layer-head { visibility: hidden }`,
});
await page.evaluate(async () => { for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame); });
await page.screenshot({ path: 'public/social.png' });
await browser.close();
await server.stop();
console.log('Saved public/social.png');
