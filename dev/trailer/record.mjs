// Records three seconds of the real game for the phone in the trailer: a pass, aiming, a goal. Needs dist/ (npm run build).
//   node dev/trailer/record.mjs <out dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const out = process.argv[2], page = fileURLToPath(new URL('../../dist/index.html', import.meta.url)), FPS = 30, FRAMES = 100;
const PASS = 18, AIM = 40, SHOT = 62; // pictures of the tap, the first touch of the aim, and the release
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();

async function play(seed, record) {
  const c = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: record ? 2 : 1, hasTouch: true, isMobile: true, locale: 'de-DE' }), p = await c.newPage();
  await p.addInitScript(() => localStorage.setItem('hms-hints-2', JSON.stringify({ move: 9, pass: 9, shoot: 9, defend: 9, save: 9 })));
  await p.goto(`file://${page}?seed=${seed}&half=90&intro=0&replay=0&quality=${record ? 'high' : 'low'}`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const click = (n) => p.evaluate((name) => [...document.querySelectorAll('button')].find((b) => b.textContent.includes(name) && b.offsetParent).click(), n);
  await click('Spielen'); await p.waitForTimeout(300); await click('Anpfiff!'); await p.waitForFunction(() => __game.mode === 'match'); await p.evaluate((draw) => { __game.manual(true); if (!draw) __game.view.render = () => {}; }, record);
  const ready = await p.evaluate(() => { for (let i = 0; i < 400; i++) { const s = __game.state; if (s.phase === 'play' && s.possession === 0 && s.ball.mode === 'held' && s.ball.x > 6.5 && s.passOptions.some((o) => o.open > 0.7)) return true; __game.run(0.05); } return false; });
  const touches = []; let goal = false;
  if (ready) for (let i = 0; i < FRAMES; i++) {
    const r = await p.evaluate(([n, PASS, AIM, SHOT, FPS]) => {
      const g = __game, s = g.state; let touch = null;
      if (n === PASS - 6) window.to = [...s.passOptions].sort((a, b) => b.open - a.open)[0]?.id;
      if (n >= PASS - 6 && n <= PASS + 5 && window.to !== undefined) { const q = s.players[window.to], v = g.view.project(q.x, 0.9, q.z); touch = { x: v.sx, y: v.sy, down: n >= PASS && n < PASS + 4 }; }
      if (n === PASS) g.command({ type: 'pass', to: window.to });
      if (n >= AIM && n < SHOT) { const k = Math.min(1, (n - AIM) / 14), e = k * k * (3 - 2 * k), side = (window.side ||= s.ball.z > 0 ? -1 : 1), z = side * 0.86 * e, h = 0.1 + 0.72 * e; g.command({ type: 'aim', z, h }); window.last = { z, h }; touch = { x: 640 + z * 78, y: 290 - (h - 0.1) * 140, down: true, from: [640, 290] }; }
      if (n === SHOT) g.command({ type: 'shoot', ...window.last });
      g.run(1 / FPS); return { touch, phase: g.state.phase, score: g.state.score[0] };
    }, [i, PASS, AIM, SHOT, FPS]);
    touches.push(r.touch); goal ||= r.phase === 'goal' && r.score > 0;
    if (goal && !record) { await c.close(); return i; }
    if (record) await p.screenshot({ path: `${out}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  if (record) writeFileSync(`${out}/touches.json`, JSON.stringify(touches));
  await c.close(); return null;
}
for (let seed = 8; seed < 40; seed++) {
  const at = await play(seed, false); console.log(seed, at);
  if (at && at < 84) { await play(seed, true); console.log('recorded seed', seed, 'goal at picture', at); break; }
}
await browser.close();
