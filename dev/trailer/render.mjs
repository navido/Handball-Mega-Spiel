// Draws the pictures of the film.   node dev/trailer/render.mjs <film.html> <game dir> <out dir> <cut:from-to,...|all> [scale] [moments] [every]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
const [, , page, game, out, which = 'all', scale = '1', want = '3', every = '1'] = process.argv;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const tab = await browser.newPage(); tab.setDefaultTimeout(0);
tab.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 900)); }); tab.on('pageerror', (e) => console.log(String(e.stack).slice(0, 900)));
await tab.goto(`file://${resolve(page)}`); await tab.waitForFunction(() => window.film);
const cuts = await tab.evaluate(() => film.cuts); let first = 0; for (const c of cuts) { c.first = first; first += c.frames; }
const jobs = which === 'all' ? cuts.map((c) => c.name) : which.split(',');
for (const job of jobs) {
  const [name, range] = job.split(':'), c = cuts.find((x) => x.name === name), [a, b] = range ? range.split('-').map(Number) : [0, c.frames];
  if (name === 'game') { const list = readdirSync(game).filter((f) => f.endsWith('.jpg')).sort().map((f) => `data:image/jpeg;base64,${readFileSync(`${game}/${f}`).toString('base64')}`); await tab.evaluate(([l, t]) => film.load(l, t), [list, JSON.parse(readFileSync(`${game}/touches.json`))]); }
  let open = false;
  for (let i = a; i < b; i += Number(every)) {
    const file = `${out}/${String(c.first + i).padStart(4, '0')}.jpg`; if (existsSync(file)) continue;
    if (!open) { await tab.evaluate(([n, s]) => film.open(n, s), [name, Number(scale)]); open = true; }
    writeFileSync(file, Buffer.from((await tab.evaluate(([n, s, w]) => film.frame(n, s, w), [i, Number(scale), Number(want)])).split(',')[1], 'base64'));
  }
  console.log(job, 'done');
}
await browser.close();
