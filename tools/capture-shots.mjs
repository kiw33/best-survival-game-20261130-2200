// Captures the game's own ?shot= frames in headless Chromium and writes them to
// screenshots/. Waits for window.__shotReady (the game paints the staged frame
// twice, then freezes) and records window.__simHash so a second run can prove
// the same shot URL always paints the same frame. Fails loudly on console
// errors. Run from this repo root: `node tools/capture-shots.mjs [base-url]`.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
const base = process.argv[2] ?? 'http://127.0.0.1:8080';
const outDir = join(repo, 'screenshots');
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('pageerror', (err) => errors.push(String(err)));

for (const shot of shots) {
  const url = `${base}/${shot.query}`;
  console.log(`capture ${shot.name} <- ${url}`);
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
  const simHash = await page.evaluate(() => window.__simHash);
  console.log(`  simHash ${simHash}`);
  const buffer = await page.screenshot({ type: 'jpeg', quality: 82 });
  writeFileSync(join(outDir, shot.name), buffer);
  console.log(`  wrote ${shot.name} (${buffer.length} bytes)`);
}

if (errors.length > 0) {
  console.log(`console errors seen: ${errors.join(' | ')}`);
  process.exitCode = 1;
}
await browser.close();
console.log('done');
