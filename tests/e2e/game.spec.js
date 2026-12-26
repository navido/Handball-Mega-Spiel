import { test as base, expect } from '@playwright/test';

// Every test fails on an uncaught error or a request to another host.
const test = base.extend({
  page: async ({ page }, use) => {
    const problems = [];
    page.on('pageerror', e => problems.push(e.stack || e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('request', r => { if (!/^(http:\/\/localhost:8099|data:|blob:)/.test(r.url())) problems.push('request: ' + r.url()); });
    await use(page);
    expect(problems).toEqual([]);
  },
});

const PLAY = /spielen|anpfiff|los|play/i;

async function open(page, query = '?seed=5&half=20') {
  await page.goto('/' + query);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
}
async function start(page) {
  await page.getByRole('button', { name: PLAY }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
  await page.evaluate(() => __game.manual(true));
}
/** Runs the game until the condition holds. The condition sees the match state as s. */
async function until(page, condition, seconds = 60) {
  const ok = await page.evaluate(([c, max]) => {
    const f = new Function('s', 'return ' + c);
    for (let i = 0; i < max * 10; i++) { if (f(__game.state)) return true; __game.run(0.1); }
    return false;
  }, [condition, seconds]);
  expect(ok, condition).toBe(true);
}
/** A real one-finger swipe through the browser's touch input. */
async function swipe(page, x0, y0, x1, y1) {
  const cdp = await page.context().newCDPSession(page);
  const at = (x, y) => [{ x: Math.round(x), y: Math.round(y) }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x0, y0) });
  for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const attack = "s.phase==='play' && s.possession===0 && s.ball.mode==='held' && s.ball.x>8 && s.passOptions.length>0";

test('the menu shows the game and starts a match', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => __game.mode)).toBe('menu');
  await start(page);
  expect(await page.evaluate(() => __game.state.players.length)).toBe(14);
});

test('a tap on a team-mate passes the ball', async ({ page }) => {
  await open(page);
  await start(page);
  await until(page, attack);
  const mate = await page.evaluate(() => {
    const s = __game.state;
    for (let i = 0; i < 40; i++) __game.view.render(s, 0.05); // let the camera arrive
    const best = [...s.passOptions].sort((a, b) => b.open - a.open)[0];
    const p = s.players[best.id];
    return { from: s.ball.owner, ...__game.view.project(p.x, 1, p.z) };
  });
  await page.touchscreen.tap(mate.sx, mate.sy);
  await until(page, `s.ball.mode==='pass' || s.ball.owner!==${mate.from}`, 1);
});

test('a swipe to the goal shoots', async ({ page }) => {
  await open(page);
  await start(page);
  await until(page, attack);
  const p = await page.evaluate(() => {
    const s = __game.state;
    for (let i = 0; i < 40; i++) __game.view.render(s, 0.05);
    const c = s.players[s.ball.owner];
    return { a: __game.view.project(c.x, 1, c.z), b: __game.view.project(20, 1, 0.8), shots: s.stats[0].shots };
  });
  await swipe(page, p.a.sx, p.a.sy, p.b.sx, p.b.sy);
  await until(page, `s.stats[0].shots>${p.shots} || s.ball.mode==='shot'`, 3);
});

test('a swipe during an opponent shot saves', async ({ page }) => {
  await open(page, '?seed=5&half=90');
  await start(page);
  await until(page, "s.shot && s.shot.team===1 && s.phase==='play'", 90);
  const dir = await page.evaluate(() => Math.sign(__game.state.shot.z) || 1);
  await swipe(page, 422, 300, 422 + dir * 120, 240);
  await until(page, "s.players[0].anim==='save'", 2);
});

test('the defence hint does not cover the own goal', async ({ page }) => {
  await open(page, '?seed=5&half=90');
  await start(page);
  await until(page, "s.shot && s.shot.team===1 && s.phase==='play'", 90);
  const bar = await page.evaluate(() => { __game.run(0.05); return __game.view.project(-20, 2, 0).sy; });
  const hint = await page.locator('.hms-hint p').boundingBox();
  expect(hint.y + hint.height).toBeLessThan(bar);
});

test('a whole match runs through half-time to a second match', async ({ page }) => {
  await open(page);
  await start(page);
  await page.evaluate(() => { for (let i = 0; i < 600 && __game.mode === 'match'; i++) __game.run(0.5); });
  expect(await page.evaluate(() => __game.mode)).toBe('halftime');
  await page.getByRole('button', { name: /weiter|halbzeit/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
  await page.evaluate(() => { for (let i = 0; i < 600 && __game.mode === 'match'; i++) __game.run(0.5); });
  expect(await page.evaluate(() => __game.mode)).toBe('end');
  await page.getByRole('button', { name: /nochmal/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
  expect(await page.evaluate(() => __game.state.score)).toEqual([0, 0]);
});

test('pause stops the match', async ({ page }) => {
  await open(page);
  await start(page);
  await page.getByRole('button', { name: /pause/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('pause');
  await page.getByRole('button', { name: /weiter/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
});

test.describe('offline', () => {
  base.use({ serviceWorkers: 'allow' });
  base('the game opens without a network after the first visit', async ({ page, context }) => {
    await open(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  });
});
