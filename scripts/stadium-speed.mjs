// What the stadiums cost, measured with the real view and a real match in a browser without a window. The results are in docs/career-performance.md.
//
//   node scripts/stadium-speed.mjs worst [ids]      draw calls and triangles in the heaviest moments, every size, full stands. About 10 minutes for all
//   node scripts/stadium-speed.mjs frames [ids]     time to build, time to the first frame, time of a frame. Only numbers to compare: there is no graphics card. Nothing else may run
//   node scripts/stadium-speed.mjs memory [n]       what stays after n changes of the stadium
//   --pages <n>                                     so many pages at the same time (worst)
//   --json <file>                                   writes the numbers into a file
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { CLUBS } from '../src/shared/clubs.js';
import { EUROPE } from '../src/view/cities/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const pages = Number(take('--pages') || 1), json = take('--json'), [what, ...rest] = args, LIMIT = [110, 250000];
if (!['worst', 'frames', 'memory'].includes(what)) { console.log('worst | frames | memory, see the first lines of this file'); process.exit(1); }
const ids = what !== 'memory' && rest.length ? rest : [...CLUBS.map((c) => c.id), ...EUROPE, 'own'], sizesOf = (id) => (EUROPE.includes(id) ? [3] : [1, 2, 3]);
const code = (await build({ entryPoints: [join(root, 'dev/view/speed.js')], bundle: true, minify: true, write: false, format: 'iife' })).outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } }); page.on('pageerror', (e) => console.error('ERROR', e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) console.error(m.text()); });
  await page.setContent('<style>body{margin:0}canvas{display:block;width:844px;height:390px}</style><canvas id="c"></canvas>'); await page.addScriptTag({ content: code }); return page;
};
const out = [];
try {
  if (what === 'worst') {
    const jobs = ids.flatMap((id) => sizesOf(id).map((size) => ({ id, size })));
    await Promise.all(Array.from({ length: pages }, async () => { const page = await open(); for (let job; (job = jobs.shift());) { const r = await page.evaluate((s) => speed.worst(s), job); out.push({ ...job, ...r }); } }));
    for (const r of out) { const { id, size, ms, frames, ...moments } = r; r.over = Object.values(moments).some((m) => m.some((v, i) => v > LIMIT[i])); console.log(`${id} ${size}`.padEnd(18), Object.entries(moments).map(([k, [c, t]]) => `${k} ${c} / ${Math.round(t / 1000)}k`).join('   '), r.over ? 'OVER THE LIMIT' : ''); }
    for (const k of ['flight', 'entrance', 'menu', 'play', 'goal', 'shootout']) for (const i of [0, 1]) { const r = out.reduce((a, b) => (b[k][i] > a[k][i] ? b : a)); console.log(`most ${i ? 'triangles' : 'calls'} ${k}: ${r[k][i]} (${r.id} ${r.size})`); }
  } else if (what === 'frames') {
    const page = await open(), halls = ['germany', 'usa', 'france'].map((hall) => ({ id: hall, hall })), jobs = [...halls, ...ids.flatMap((id) => sizesOf(id).map((size) => ({ id, size }))), ...halls];
    await page.evaluate((s) => { speed.start(); speed.frames(s); speed.frames({ hall: 'germany' }); }, { id: 'kassel', size: 3 }); // the first one also compiles the shaders
    for (const job of jobs) { const r = { ...job, ...await page.evaluate((s) => speed.frames(s), job) }; out.push(r); console.log(`${r.id} ${r.size || 'world trip'}`.padEnd(24), `build ${r.ms.toFixed(0)} ms, first frame ${r.first.toFixed(0)} ms, frame ${r.frame.toFixed(0)} ms`); }
  } else {
    const page = await open(), n = Number(rest[0] || 80), heap = () => page.evaluate(async () => { for (let i = 0; i < 3; i++) { gc(); await new Promise((r) => setTimeout(r, 50)); } return performance.memory.usedJSHeapSize / 1048576; });
    const cdp = await browser.newBrowserCDPSession(), { processInfo } = await cdp.send('SystemInfo.getProcessInfo'), pids = processInfo.filter((p) => ['renderer', 'GPU'].includes(p.type)).map((p) => p.id);
    const whole = () => pids.reduce((sum, id) => { try { return sum + Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${id}/status`, 'utf8'))[1]) / 1024; } catch { return sum; } }, 0); // only on Linux
    await page.evaluate(() => speed.start()); const home = { id: 'kassel', size: 3 };
    for (let i = 0; i <= n; i++) { // after every ten changes back to Kassel, so that the numbers can be compared
      if (i % 10 === 0) { const r = { i, ...await page.evaluate((s) => speed.visit(s), home), heap: await heap(), whole: whole() }; out.push(r); console.log(`after ${i} changes: ${r.shapes} shapes, ${r.pictures} pictures, ${r.shaders} shaders, heap ${r.heap.toFixed(1)} MB, page and graphics ${r.whole.toFixed(0)} MB`); }
      const id = ids[(i * 7) % ids.length]; await page.evaluate((s) => speed.visit(s), i % 8 === 7 ? { hall: ['usa', 'france', 'kenya', 'japan'][(i >> 3) % 4] } : { id, size: sizesOf(id).at(-1 - i % sizesOf(id).length), fill: (i % 11) / 10 });
    }
  }
} finally { await browser.close(); }
if (json) writeFileSync(json, JSON.stringify(out));
process.exit(out.some((r) => r.over) ? 1 : 0);
