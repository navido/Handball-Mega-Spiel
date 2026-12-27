// Takes pictures of the shots.   node dev/trailer/shoot.mjs <studio.html> <out dir> <shot,shot|all> <look,look> [scale] [blur steps]

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const { chromium } = await import('@playwright/test');
const [, , page, out, which = 'all', looks = 'day', scale = '1', steps = '1'] = process.argv;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
tab.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); }); tab.on('pageerror', (e) => console.log(String(e.stack).slice(0, 900)));
await tab.goto(`file://${resolve(page)}`); await tab.waitForFunction(() => window.studio);
const names = which === 'all' ? await tab.evaluate(() => studio.names) : which.split(',');
for (const look of looks.split(',')) for (const n of names) {
  const t = Date.now(), url = await tab.evaluate(([a, b, c, d]) => studio.take(a, b, c, d), [n, look, Number(scale), Number(steps)]);
  writeFileSync(`${out}/${n}-${look}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(n, look, `${((Date.now() - t) / 1000).toFixed(1)} s`);
}
await browser.close();
