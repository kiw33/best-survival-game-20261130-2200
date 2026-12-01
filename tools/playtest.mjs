// Live play-test probe for Embervale: opens the game with no ?shot=, starts it,
// walks and swings for a few seconds, and reports console errors plus whether
// the canvas actually painted. Run from this repo root.
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8080';
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', (err) => errors.push(String(err)));

await page.goto(base, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(500);
// Start the game.
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
// Walk right and up, swinging.
await page.keyboard.down('d');
await page.waitForTimeout(1200);
await page.keyboard.up('d');
await page.keyboard.down('w');
await page.keyboard.press(' ');
await page.waitForTimeout(1200);
await page.keyboard.up('w');
await page.keyboard.press(' ');
await page.waitForTimeout(800);
// Try crafting with insufficient resources (must not throw).
await page.keyboard.press('1');
await page.waitForTimeout(500);

const painted = await page.evaluate(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let distinct = new Set();
  for (let i = 0; i < data.length; i += 401) distinct.add(data[i] + ',' + data[i + 1] + ',' + data[i + 2]);
  return { distinctColors: distinct.size, title: document.title };
});
console.log('painted:', JSON.stringify(painted));
console.log('console errors:', errors.length ? errors.join(' | ') : 'none');
await page.screenshot({ path: '/tmp/embervale-playtest.jpg', type: 'jpeg', quality: 80 });
await browser.close();
if (errors.length > 0) process.exitCode = 1;
console.log('play-test OK');
