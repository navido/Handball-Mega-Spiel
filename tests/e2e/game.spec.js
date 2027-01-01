import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';

// Every test fails on an uncaught error or a request to another host.
const test = base.extend({
  page: async ({ page }, use) => {
    waitBeforeTaps(page);
    const problems = [];
    page.on('pageerror', e => problems.push(e.stack || e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('request', r => { if (!/^(http:\/\/localhost:\d+|data:|blob:)/.test(r.url())) problems.push('request: ' + r.url()); });
    await use(page);
    expect(problems).toEqual([]);
  },
});


// Most tests need neither the intro nor the full picture, which is slow without a GPU.
async function open(page, query = '?seed=5&half=20', extra = '&intro=0&quality=low&replay=0') {
  await page.goto('/' + query + extra + (query.includes('welcome') ? '' : '&welcome=0'));
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
}
async function openWorld(page) {
  await page.getByRole('button', { name: 'Spielen' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('world');
}
async function start(page) {
  await openWorld(page);
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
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

test('a tap right after a new screen is ignored, a later one counts even if the device is slow', async ({ page }) => {
  // The device is busy, so no timer runs between the new screen and the tap.
  const tapAfter = (ms) => page.evaluate((wait) => {
    document.querySelector('[data-screen=menu] [data-act=world]').click();
    const from = performance.now();
    while (performance.now() - from < wait);
    document.querySelector('[data-screen=world] [data-act=play]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    return __game.mode;
  }, ms);
  await open(page);
  expect(await tapAfter(20)).toBe('world');
  await page.evaluate(() => document.querySelector('[data-screen=world] [data-act=quit]').click());
  expect(await tapAfter(400)).toBe('match');
});

test('the menu shows the version from package.json', async ({ page }) => {
  await open(page);
  const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  await expect(page.locator('.hms-version')).toBeVisible();
  await expect(page.locator('.hms-version')).toHaveText('v' + version.replace(/\.0$/, ''));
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
    return { shots: s.stats[0].shots };
  });
  await swipe(page, 620, 280, 690, 190);
  await until(page, `s.stats[0].shots>${p.shots} || s.ball.mode==='shot'`, 3);
});

/** Fingers that stay on the glass. fingers: [[x, y], …], the index is the finger. */
async function hand(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, fingers) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: fingers.map(([x, y], id) => ({ x, y, id })) });
  return { down: (f) => send('touchStart', f), move: (f) => send('touchMove', f), up: (f = []) => send('touchEnd', f) };
}
const look = (page) => page.evaluate(() => {
  const s = __game.state, p = s.players[s.ball.owner];
  return { aim: s.aim, owner: s.ball.owner, mode: s.ball.mode, shots: s.stats[0].shots, anim: p?.anim, speed: p?.speed, z: p?.z, phase: s.phase, slowmo: s.slowmo };
});

test('dragging shows the aim marker, lifting the finger throws there', async ({ page }) => {
  await open(page);
  await start(page);
  await until(page, attack);
  const h = await hand(page);
  await h.down([[620, 280]]);
  await h.move([[650, 250]]);
  await h.move([[690, 190]]);
  const right = (await look(page)).aim;
  expect(right.z).toBeGreaterThan(0.8);
  await h.move([[550, 270]]);
  const left = (await look(page)).aim;
  expect(left.z).toBeLessThan(-0.8);
  expect(left.y).toBeLessThan(right.y);
  await page.waitForTimeout(300); // a resting finger does not throw
  await page.evaluate(() => __game.run(0.05));
  expect(await look(page)).toMatchObject({ mode: 'held', shots: 0, phase: 'play' });
  expect((await look(page)).slowmo).toBeLessThan(1);
  await expect(page.locator('.hms-hint')).toBeHidden(); // free view while aiming
  await h.up();
  expect((await look(page)).aim).toBe(null);
  await until(page, "s.stats[0].shots===1 || s.phase==='seven'", 1);
});

test('pulling the finger down cancels the shot', async ({ page }) => {
  await open(page);
  await start(page);
  await until(page, attack);
  const h = await hand(page), before = await look(page);
  await h.down([[620, 200]]);
  await h.move([[660, 150]]);
  expect((await look(page)).aim).not.toBe(null);
  await h.move([[625, 290]]);
  expect((await look(page)).aim).toBe(null);
  await h.up();
  expect(await look(page)).toMatchObject({ owner: before.owner, mode: 'held', shots: 0 });
  await page.evaluate(() => __game.run(0.4));
  expect((await look(page)).shots).toBe(0);
});

test('the left thumb steers the ball carrier, a second finger aims', async ({ page }) => {
  await open(page);
  await start(page);
  await until(page, "s.phase==='play' && s.possession===0 && s.ball.mode==='held' && s.ball.owner>0 && s.players[s.ball.owner].x<6");
  const h = await hand(page), before = await look(page);
  const dir = before.z > 0 ? -1 : 1; // towards the free side
  await h.down([[150, 280]]);
  await h.move([[150 + dir * 25, 280]]);
  await h.move([[150 + dir * 60, 280]]);
  await page.evaluate(() => __game.run(0.5));
  const ran = await look(page);
  expect(ran.owner).toBe(before.owner);
  expect((ran.z - before.z) * dir).toBeGreaterThan(1);
  await page.evaluate(() => { for (let i = 0; i < 100 && __game.state.players[__game.state.ball.owner]?.x < 9; i++) __game.run(0.05); });
  // first finger towards the goal, second finger aims
  const thumb = [150, 200];
  await h.move([thumb]);
  await until(page, 's.ball.owner!==null && s.possession===0 && s.players[s.ball.owner].x>8', 6);
  await h.down([thumb, [640, 280]]);
  await h.move([thumb, [670, 240]]);
  await h.move([[152, 198], [710, 210]]);
  expect((await look(page)).aim.z).toBeGreaterThan(0.8);
  expect((await look(page)).shots).toBe(0);
  await h.up([]);
  await until(page, "s.stats[0].shots===1 || s.phase==='seven'", 1);
});

test('letting go of the stick stops the steering', async ({ page }) => {
  await open(page);
  await start(page);
  await until(page, "s.phase==='play' && s.possession===0 && s.ball.mode==='held' && s.ball.owner>0 && s.players[s.ball.owner].x<6");
  const h = await hand(page);
  const x = () => page.evaluate(() => __game.state.players[__game.state.ball.owner].x);
  const x0 = await x();
  await h.down([[150, 200]]);
  await h.move([[150, 225]]);
  await h.move([[150, 262]]); // back towards the own goal
  await page.evaluate(() => __game.run(0.7));
  const x1 = await x();
  expect(x1).toBeLessThan(x0 - 1);
  await h.up();
  await page.evaluate(() => __game.run(1.5)); // brakes, then the player runs to the goal alone again
  expect(await x()).toBeGreaterThan(x1);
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

for (const [team, before, name] of [[0, [6, 6], '7:6'], [1, [6, 6], '6:7']]) {
  test(`at ${name} the scorer fills the picture and the camera comes back`, async ({ page }, info) => {
    await open(page, '?seed=5&half=90');
    await start(page);
    const [id, text] = await page.evaluate(([side, score]) => {
      const g = __game;
      for (let i = 0; i < 3000; i++) {
        const s = g.state;
        if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click();
        if (s.phase !== 'goal') s.score.splice(0, 2, ...score);
        if (side === 0 && s.phase === 'play' && s.possession === 0 && s.ball.x > 10) g.command({ type: 'shoot', z: 0.9, h: 0.9 });
        g.run(0.1); // draws one frame, so larger steps are much faster
        const star = s.players.find((p) => p.anim === 'sixseven');
        if (star && star.team === side) return [star.id, document.querySelector('.hms-msg b').textContent];
      }
      return [-1, ''];
    }, [team, before]);
    expect(Math.floor(id / 7)).toBe(team);
    expect(text).toBe('SIX SEVEN!');
    const box = await page.evaluate((i) => {
      // run() draws 1/60 s per call: a second frame gives the camera the same 1.5 s as the game
      for (let k = 0; k < 45; k++) { __game.run(1 / 30); __game.view.render(__game.state, 1 / 60); }
      const p = __game.state.players[i];
      return { head: __game.view.project(p.x, 1.85, p.z), feet: __game.view.project(p.x, 0, p.z) };
    }, id);
    await page.screenshot({ path: info.outputPath('six-seven.png') });
    expect(Math.abs(box.head.sx - 422)).toBeLessThan(60);
    expect(box.head.sy).toBeGreaterThan(40);
    expect(box.feet.sy - box.head.sy).toBeGreaterThan(200);
    await until(page, "s.phase!=='goal'", 6);
    const size = await page.evaluate((i) => {
      for (let k = 0; k < 20; k++) __game.view.render(__game.state, 0.05);
      const p = __game.state.players[i];
      return __game.view.project(p.x, 0, p.z).sy - __game.view.project(p.x, 1.85, p.z).sy;
    }, id);
    expect(size).toBeLessThan(150);
  });
}

test('pause stops the match', async ({ page }) => {
  await open(page);
  await start(page);
  await page.getByRole('button', { name: /pause/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('pause');
  await page.getByRole('button', { name: /weiter/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
});

/** Plays the rest of the match and ends it with this score. */
async function endWith(page, score) {
  await page.evaluate((result) => {
    for (let i = 0; i < 600 && __game.mode === 'match'; i++) __game.run(0.5);
    if (__game.mode !== 'halftime') throw new Error('no half-time');
    document.querySelector('[data-act=halftime]').click();
    for (let i = 0; i < 6000 && __game.mode === 'match'; i++) { __game.state.score.splice(0, 2, ...result); __game.run(0.1); }
  }, score);
  expect(await page.evaluate(() => __game.mode)).toBe('end');
}

test('a win opens the next country and a prize, a defeat takes nothing away', async ({ page }) => {
  await open(page, '?seed=5&half=4');
  await openWorld(page);
  await page.getByRole('radio', { name: /Australien/ }).tap();
  await expect(page.getByRole('button', { name: 'Anpfiff!' })).toBeDisabled();
  await page.getByRole('radio', { name: /Deutschland/ }).tap();
  await page.getByRole('radio', { name: 'Mittel' }).tap();
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  await page.evaluate(() => __game.manual(true));
  await endWith(page, [9, 1]);
  await expect(page.getByText('Australien ist jetzt offen!')).toBeVisible();
  await expect(page.locator('.hms-prize svg')).toBeVisible();
  await page.getByRole('button', { name: 'Nächstes Land' }).tap();
  await expect(page.getByRole('radio', { name: 'Australien, 0 von 3 Sternen' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Deutschland, 2 von 3 Sternen' })).toBeVisible();
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  expect(await page.evaluate(() => [__game.country, __game.teams[1].name, __game.state.players[7].name])).toEqual(['australia', 'Kängurukrallen', 'Jack']);
  await endWith(page, [1, 9]);
  await expect(page.locator('[data-screen=end] .hms-stars')).toBeHidden();
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  expect(await page.evaluate(() => [__game.country, __game.progress])).toEqual(['australia', { stars: { germany: 2 }, losses: { australia: 1 } }]);

  await openTeam(page);
  await pick(page, 'symbol', 'cup');
  await expect(page.locator('.hms-note')).toHaveText('Gewinne in Dänemark!');
  await pick(page, 'symbol', 'anchor');
  expect(await page.evaluate(() => __game.teams[0].crest.symbol)).toBe('anchor');
});

test('the mode "legend" is hidden until the first win in the last country', async ({ page }) => {
  await page.addInitScript((lands) => {
    if (localStorage.getItem('handball-mega-spiel-world-1')) return;
    localStorage.setItem('handball-mega-spiel-world-1', JSON.stringify({ stars: Object.fromEntries(lands.map((l) => [l, 1])) }));
    localStorage.setItem('handball-mega-spiel-1', JSON.stringify({ difficulty: 'legend' })); // saved, but not open yet
  }, ALL.slice(0, 11));
  await open(page, '?seed=5&half=4');
  await openWorld(page);
  const legend = page.locator('[data-act=difficulty][data-v=legend]');
  await expect(legend).toBeHidden();
  await expect(page.getByRole('radio', { name: 'Schwer' })).toBeChecked();
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  await page.evaluate(() => __game.manual(true));
  await endWith(page, [9, 1]);
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await openWorld(page);
  await expect(legend).toBeVisible();
  await legend.tap();
  await expect(legend).toBeChecked();
  await expect(page.locator('.hms-place .how')).toHaveText('Der Gegner lernt von dir! Wechsle die Ecken!');
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  await page.evaluate(() => __game.manual(true));
  await endWith(page, [9, 1]);
  await expect(page.getByRole('img', { name: '3 Sterne, als Legende' })).toBeVisible();
  expect(await page.evaluate(() => __game.progress.stars.denmark)).toBe(4);
});

test('every hall opens without an error', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('handball-mega-spiel-world-1', '{"stars":{"germany":1,"australia":1,"usa":1,"japan":1,"brazil":1,"kenya":1,"egypt":1,"india":1,"iceland":1,"norway":1,"france":1}}'));
  await open(page);
  await page.evaluate(() => {
    __game.manual(true);
    for (const id of ['germany', 'australia', 'usa', 'japan', 'brazil', 'kenya', 'egypt', 'india', 'iceland', 'norway', 'france', 'denmark']) {
      document.querySelector('[data-screen=menu] [data-act=world]').click();
      document.querySelector(`[data-land=${id}]`).click();
      document.querySelector('[data-screen=world] [data-act=play]').click();
      if (__game.country !== id || __game.mode !== 'match') throw new Error(id);
      __game.run(0.2);
      document.querySelector('[data-screen=pause] [data-act=quit]').click();
    }
  });
});

test('the 3D map: no marker below the notch, and a chosen landmark stands still', async ({ page }) => {
  await page.addInitScript((lands) => localStorage.setItem('handball-mega-spiel-world-1', JSON.stringify({ stars: Object.fromEntries(lands.map((l) => [l, 1])) })), ['germany', 'australia', 'usa', 'japan', 'brazil', 'kenya', 'egypt', 'india', 'iceland', 'norway', 'france']);
  const phone = await page.context().newCDPSession(page);
  await phone.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21 } });
  await page.goto('/?intro=0&welcome=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const { spots, total, loud } = await page.evaluate(() => {
    const { view } = __game, canvas = document.querySelector('canvas'), k = canvas.width / innerWidth;
    __game.manual(true); document.querySelector('[data-screen=menu] [data-act=world]').click(); document.querySelector('[data-land=france]').click();
    for (let i = 0; i < 40; i++) view.render(null, 0.1);
    const s = view.mapSpots().find((q) => q.id === 'france'), g = document.createElement('canvas').getContext('2d'), w = g.canvas.width = 60 * k | 0, h = g.canvas.height = 70 * k | 0;
    const tower = () => { view.render(null, 1 / 30); g.drawImage(canvas, (s.x - 35) * k, (s.y - 100) * k, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
    let last = tower(), loud = 0;
    for (let n = 0; n < 6; n++) { const now = tower(); for (let i = 0; i < now.length; i += 4) if (Math.abs(now[i] - last[i]) + Math.abs(now[i + 1] - last[i + 1]) + Math.abs(now[i + 2] - last[i + 2]) > 90) loud++; last = now; }
    return { spots: view.mapSpots().map((q) => [q.id, q.x, q.y]), total: document.querySelector('.hms-total').getBoundingClientRect().toJSON(), loud: loud / 6 / (w * h) };
  });
  for (const [id, x, y] of spots) {
    expect(x - 24, id).toBeGreaterThan(59);
    if (x - 29 < total.right) expect(y + 33, `${id}: its stars and the total`).toBeLessThan(total.top);
  }
  expect(loud).toBeLessThan(0.004); // the sea and the clouds behind it still move
});

test('the 3D map: every marker can be tapped, and the hall looks the same afterwards', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.addInitScript(() => localStorage.setItem('handball-mega-spiel-world-1', '{"stars":{"germany":1,"australia":2}}'));
  await open(page);
  const picture = () => page.evaluate(() => {
    const g = __game, c = document.querySelector('canvas'), s = document.createElement('canvas'); s.width = 84; s.height = 47; g.manual(true); g.view.render(g.state, 0);
    const x = s.getContext('2d'); x.drawImage(c, 0, 0, 84, 47); return [...x.getImageData(0, 0, 84, 47).data];
  });
  await page.evaluate(() => { __game.manual(true); __game.view.setMode('match'); __game.view.render(__game.state, 0.1); });
  const before = await picture();
  await page.evaluate(() => { __game.view.setMode('menu'); document.querySelector('[data-screen=menu] [data-act=world]').click(); for (let i = 0; i < 40; i++) __game.view.render(__game.state, 0.1); __game.run(0); });
  const spots = await page.evaluate(() => __game.view.mapSpots());
  expect(spots.length).toBe(ALL.length);
  await page.waitForTimeout(200); // taps right after a new screen are ignored
  for (const { id, x, y } of spots) {
    expect(x, id).toBeGreaterThan(24); expect(y, id).toBeGreaterThan(24); expect(y, id).toBeLessThan(375 - 24); expect(x, id).toBeLessThan(667 - 247 - 10);
    for (const o of spots) if (o.id !== id) expect(Math.hypot(o.x - x, o.y - y), `${id} and ${o.id}`).toBeGreaterThan(43);
    await page.touchscreen.tap(x, y);
    await expect(page.locator(`[data-land=${id}]`)).toBeChecked();
  }
  const calls = await page.evaluate(() => { __game.view.render(__game.state, 0.1); return __game.view.stats().calls; });
  expect(calls, `draw calls: ${calls}`).toBeLessThan(80);
  await page.evaluate(() => { __game.view.setMode('match'); __game.view.render(__game.state, 0.1); });
  const after = await picture();
  expect(before.reduce((n, v, i) => n + Math.abs(v - after[i]), 0) / before.length).toBeLessThan(6);
});

async function openTeam(page) {
  await page.getByRole('button', { name: 'Mein Team' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('team');
}
const pick = (page, set, value) => page.locator(`[data-set="${set}"][data-v="${value}"]`).tap();

test('a child designs the own team, plays with it and finds it again', async ({ page }) => {
  await open(page);
  await openTeam(page);
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('<b>Löwen</b>');
  await pick(page, 'symbol', 'crown');
  await pick(page, 'tab', 'kit');
  await pick(page, 'shirt', 'blue');
  await pick(page, 'pattern', 'hoops');
  await pick(page, 'tab', 'player');
  await pick(page, 'player', '2');
  await page.getByRole('textbox', { name: 'Name der Figur' }).fill('Zoë');
  await page.getByRole('button', { name: 'Größere Nummer' }).tap(); // 10 is taken
  await pick(page, 'hairStyle', 'bun');
  await page.getByRole('button', { name: 'Fertig' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('menu');

  const check = async () => {
    const [home, away] = await page.evaluate(() => __game.teams);
    expect(home).toMatchObject({ name: 'bLöwenb', short: 'BLÖ', pattern: 'hoops', crest: { symbol: 'crown' }, colors: { shirt: '#1478d4' } });
    expect(home.players[2]).toMatchObject({ name: 'Zoë', nr: 11, look: { hairStyle: 'bun' } });
    expect(away.colors.shirt).not.toBe('#1478d4');
    await expect(page.locator('.hms-versus')).toContainText('bLöwenb');
  };
  await check();
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await check();
  await start(page);
  expect(await page.evaluate(() => __game.state.players[2])).toMatchObject({ name: 'Zoë', nr: 11 });
  await expect(page.locator('.hms-bar')).toContainText('BLÖ');
});

test('undo takes back the dice and a typed name in one step', async ({ page }) => {
  await open(page);
  await openTeam(page);
  const name = page.getByRole('textbox', { name: 'Name', exact: true }), undo = page.getByRole('button', { name: 'Zurücknehmen' });
  await expect(undo).toBeDisabled();
  await name.tap();
  await name.press('End');
  await name.pressSequentially('xyz');
  await name.press('Enter');
  await expect(name).toHaveValue('Blitzfüchsexyz');
  await page.getByRole('button', { name: 'Würfeln' }).tap();
  await expect(name).not.toHaveValue('Blitzfüchsexyz');
  await undo.tap();
  await expect(name).toHaveValue('Blitzfüchsexyz');
  await undo.tap();
  await expect(name).toHaveValue('Blitzfüchse');
  await expect(undo).toBeDisabled();
  await name.fill('');
  await name.blur();
  await expect(name).toHaveValue('Blitzfüchse');
});

test('a long team name does not cover the editor', async ({ page }) => {
  await open(page);
  await openTeam(page);
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('WWWWWWWWWWWWWW');
  const [panel, crest, name] = await Promise.all(['.hms-panel', '.hms-badge span', '.hms-badge b'].map((s) => page.locator(s).boundingBox()));
  expect(crest.x).toBeGreaterThanOrEqual(panel.x + panel.width);
  expect(name.x + name.width).toBeLessThanOrEqual(844);
});

test('broken saved data does not stop the game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('handball-mega-spiel-team-1', '{"players":[{"look":7}],"kit"'));
  await open(page);
  expect(await page.evaluate(() => __game.teams[0].name)).toBe('Blitzfüchse');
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

test('the six seven joke on the boards comes and goes', async ({ page }) => {
  await open(page);
  await start(page);
  const seen = await page.evaluate(() => {
    const { view, state } = __game, list = [view.stats().joke];
    for (let i = 0; i < 1200 && list.length < 3; i++) {
      view.render(state, 0.1);
      const { joke } = view.stats();
      if (joke !== list[list.length - 1]) list.push(joke);
    }
    return list;
  });
  expect(seen).toEqual([false, true, false]);
});

const ALL = ['germany', 'australia', 'usa', 'japan', 'brazil', 'kenya', 'egypt', 'india', 'iceland', 'norway', 'france', 'denmark'];
const travel = (page, id) => page.evaluate((land) => {
  document.querySelector('[data-screen=menu] [data-act=world]').click();
  document.querySelector(`[data-land=${land}]`).click();
  document.querySelector('[data-screen=world] [data-act=play]').click();
}, id);

test('the TV intro shows the stadium and both teams, then the match starts', async ({ page }) => {
  await open(page, '?seed=5&half=20', '&quality=low');
  await page.evaluate(() => __game.manual(true));
  await travel(page, 'germany');
  expect(await page.evaluate(() => __game.mode)).toBe('intro');
  await page.evaluate(() => __game.run(1));
  await expect(page.locator('.hms-lower.place')).toHaveText('Hafen-HalleDeutschland');
  await page.evaluate(() => __game.run(4));
  await expect(page.locator('[data-card=teams]')).toContainText('Hafenhaie');
  await expect(page.locator('.hms-lower.place')).toBeHidden();
  expect(await page.evaluate(() => [__game.state.phase, __game.state.clock])).toEqual(['kickoff', 20]); // the match waits
  await page.evaluate(() => __game.run(5));
  expect(await page.evaluate(() => __game.mode)).toBe('toss');
  await expect(page.locator('.hms-intro')).toBeHidden();
});

test('the child chooses a side of the coin, and the winner of the toss throws off', async ({ page }) => {
  for (const scene of [0, 1, 2]) {
    await open(page, '?seed=5&half=20', `&quality=low&scene=${scene}`);
    await page.evaluate(() => __game.manual(true));
    await travel(page, 'germany');
    await page.locator('[data-act=skip]').tap();
    await page.evaluate(() => __game.run(2));
    await expect(page.locator('.hms-ask')).toContainText('Stern oder Ball?');
    await page.getByRole('button', { name: 'Ball', exact: true }).tap();
    await page.evaluate(() => __game.run(4));
    const { up, pick, winner, at } = await page.evaluate(() => { const { up, pick, winner, scene } = __game.toss; return { up, pick, winner, at: scene }; });
    expect([at, pick, winner]).toEqual([scene, 1, up === 1 ? 0 : 1]);
    await expect(page.locator('.hms-won')).toContainText(up === 1 ? 'Ball!Du fängst an!' : 'Stern!Hafenhaie: Anwurf!');
    await page.evaluate(() => __game.run(3));
    expect(await page.evaluate(() => [__game.mode, __game.state.possession, __game.state.clock])).toEqual(['match', winner, 20]);
    await expect(page.locator('.hms-msg')).toBeHidden(); // the child has seen it
  }
});

test('the coin toss ends with a button at any time, and the match says who throws off', async ({ page }) => {
  await open(page, '?seed=5&half=20', '&quality=low');
  await page.evaluate(() => __game.manual(true));
  await travel(page, 'germany');
  await page.locator('[data-act=skip]').tap();
  const first = await page.evaluate(() => __game.toss.scene);
  await page.getByRole('button', { name: 'Weiter' }).tap();
  expect(await page.evaluate(() => __game.mode)).toBe('match');
  const team = await page.evaluate(() => __game.state.possession);
  await expect(page.locator('.hms-msg')).toContainText(team ? 'Hafenhaie: Anwurf!' : 'Du fängst an!');
  // a new match has a new toss with another scene
  await page.getByRole('button', { name: /pause/i }).first().tap();
  await page.getByRole('button', { name: 'Neu starten' }).tap();
  expect(await page.evaluate(() => __game.mode)).toBe('toss');
  expect(await page.evaluate(() => __game.toss.scene)).not.toBe(first);
});

test('the coin toss stays inside the budget of a frame', async ({ page }) => {
  await open(page, '?seed=5', '');
  await page.evaluate(() => __game.manual(true));
  await travel(page, 'germany');
  const most = await page.evaluate(() => {
    document.querySelector('[data-act=skip]').click();
    const g = __game, most = { calls: 0, triangles: 0 }, look = () => { const s = g.view.stats(); for (const k in most) most[k] = Math.max(most[k], s[k]); };
    for (let i = 0; i < 3; i++) { g.run(0.7); look(); }
    g.toss.choose(0);
    for (let i = 0; i < 6; i++) { g.run(0.9); look(); }
    return most;
  });
  expect(most.calls).toBeLessThanOrEqual(110);
  expect(most.triangles).toBeLessThanOrEqual(250000);
});

test('a tap ends the intro, and a second match starts with the coin toss', async ({ page }) => {
  await open(page, '?seed=5&half=20', '&quality=low');
  await travel(page, 'germany');
  await page.waitForTimeout(700); // the first half second ignores taps
  await page.touchscreen.tap(300, 150);
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('toss');
  await page.getByRole('button', { name: 'Weiter' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
  await page.getByRole('button', { name: /pause/i }).first().tap();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'Neu starten' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('toss');
});

// The full picture of three countries per test: every shader has to compile, from outside and from inside.
for (const lands of [ALL.slice(0, 3), ALL.slice(3, 6), ALL.slice(6, 9), ALL.slice(9)]) {
  test(`the full picture works in ${lands.join(', ')}`, async ({ page }) => {
    await page.addInitScript((ids) => localStorage.setItem('handball-mega-spiel-world-1', JSON.stringify({ stars: Object.fromEntries(ids.map((id) => [id, 1])) })), ALL);
    await open(page, '?seed=5&half=20', '');
    await page.evaluate(() => __game.manual(true));
    for (const id of lands) {
      await travel(page, id);
      const calls = await page.evaluate(() => { const { view, state } = __game; view.render(state, 0.1); view.render(state, 0.1); return view.stats().calls; });
      expect(calls).toBeGreaterThan(30);
      expect(calls).toBeLessThan(140);
      await page.evaluate(() => { document.querySelector('[data-act=skip]').click(); __game.view.render(__game.state, 0.1); }); // the coin toss
      expect(await page.evaluate(() => __game.mode)).toBe('toss');
      await page.evaluate(() => { document.querySelector('[data-act=tossDone]').click(); __game.view.render(__game.state, 0.1); });
      expect(await page.evaluate(() => __game.mode)).toBe('match');
      await page.evaluate(() => document.querySelector('[data-screen=pause] [data-act=quit]').click());
    }
  });
}

test('the finished picture changes the hall but not the players', async ({ page }) => {
  await open(page, '?seed=5', '');
  const change = await page.evaluate(() => {
    const { view } = __game, canvas = document.querySelector('canvas');
    __game.manual(true);
    view.setMode('team'); view.showPlayer(2);
    for (let i = 0; i < 3; i++) view.render(null, 0.1);
    const shot = (quality) => { // the same moment, with and without post.js
      view.setQuality(quality); view.render(null, 0);
      const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight;
      const g = c.getContext('2d'); g.drawImage(canvas, 0, 0, c.width, c.height); return g;
    };
    const a = shot('low'), b = shot('medium');
    const difference = (x, y, w, h) => { const p = a.getImageData(x, y, w, h).data, q = b.getImageData(x, y, w, h).data; return p.reduce((sum, v, i) => sum + Math.abs(v - q[i]), 0) / (w * h * 3); };
    const { sx, sy } = view.project(0, 1.05, 0);
    return { player: difference(Math.round(sx) - 6, Math.round(sy) - 6, 12, 12), hall: difference(0, 0, innerWidth, innerHeight) };
  });
  expect(change.player).toBeLessThan(2.5); // only the fine noise
  expect(change.hall).toBeGreaterThan(6);
});

test('a frame stays inside the budget and a slow device gets no gloss, also in the next hall', async ({ page }) => {
  await open(page, '?seed=5', '&intro=0');
  await start(page);
  await until(page, attack);
  const r = await page.evaluate(() => {
    const { view, state } = __game, look = () => { view.render(state, 0.05); return view.stats(); };
    const high = look();
    view.setHall('france'); const heavy = look(); // the most triangles
    view.setHall('usa'); look(); const walls = look(); view.setHall('germany'); // with the live picture
    view.setQuality('low'); const low = look();
    view.setHall('norway'); const next = look();
    view.setQuality('high'); const again = look();
    return { high, heavy, walls, low, next, again };
  });
  for (const { calls, triangles } of [r.high, r.heavy, r.walls]) {
    expect(calls).toBeLessThanOrEqual(110);
    expect(triangles).toBeLessThanOrEqual(250000);
  }
  expect(r.high.polished).toBeGreaterThan(10);
  expect(r.low.polished).toBe(0);
  expect(r.next.polished).toBe(0);
  expect(r.low.calls).toBeLessThan(r.high.calls);
  expect(r.again.polished).toBe(r.high.polished);
});

/** Plays until the child has scored and the clip of the goal is ready. */
async function scoreGoal(page) {
  await page.evaluate(() => {
    const g = __game;
    for (let i = 0; i < 3000; i++) {
      const s = g.state;
      if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click();
      if (s.phase === 'goal' && s.phaseT > 1) return;
      if (s.phase === 'play' && s.possession === 0 && s.ball.x > 10) g.command({ type: 'shoot', z: 0.9, h: 0.9 });
      g.run(0.1);
    }
    throw new Error('no goal');
  });
}

test('the trophy draws in the full picture and costs nothing while it is hidden', async ({ page }) => {
  await open(page, '?seed=5', '&intro=0');
  const [before, cup, after] = await page.evaluate(() => {
    const g = __game, calls = () => { g.view.render(g.state, 1 / 60); return g.view.stats().calls; };
    g.manual(true);
    const a = calls(); g.view.trophy(3); const b = calls(); g.view.trophy(0);
    return [a, b, calls()];
  });
  expect(cup).toBeGreaterThan(before);
  expect(after).toBe(before);
});

test('a button shows the last goal again and the match goes on where it was', async ({ page }) => {
  await open(page, '?seed=5&half=90');
  await start(page);
  await expect(page.locator('.hms-watch')).toBeHidden();
  await scoreGoal(page);
  expect(await page.evaluate(() => __game.mode)).toBe('match'); // nothing starts alone with ?replay=0
  const before = await page.evaluate(() => JSON.stringify([__game.state.score, __game.state.clock, __game.state.phaseT]));
  await page.locator('.hms-watch').tap();
  expect(await page.evaluate(() => __game.mode)).toBe('replay');
  await page.evaluate(() => __game.run(20));
  expect(await page.evaluate(() => __game.mode)).toBe('match');
  expect(await page.evaluate(() => JSON.stringify([__game.state.score, __game.state.clock, __game.state.phaseT]))).toBe(before);
  // the pause card keeps the button, and a tap ends the replay early
  await until(page, "s.phase==='play'", 10);
  await expect(page.locator('.hms-watch')).toBeHidden();
  await page.getByRole('button', { name: /pause/i }).first().tap();
  await page.getByRole('button', { name: 'Tor ansehen' }).tap();
  expect(await page.evaluate(() => __game.mode)).toBe('replay');
  await page.waitForTimeout(600); // a new screen ignores taps for half a second
  await page.locator('.hms-replay .hms-skip').tap();
  expect(await page.evaluate(() => __game.mode)).toBe('pause');
});

/** Plays the running lesson to its end, like a child who knows what to do. */
async function playLesson(page) {
  await page.evaluate(() => {
    const g = __game, c = g.command;
    g.manual(true);
    for (let i = 0; i < 1500 && g.mode !== 'end'; i++) {
      const s = g.state, id = s.drill?.id, p = s.players[s.ball.owner], to = s.drill?.target;
      if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click();
      if (p && to) c({ type: 'move', x: to.x - p.x, z: to.z - p.z });
      if (id === 'pass' && s.passOptions.length) c({ type: 'pass', to: [...s.passOptions].sort((a, b) => b.open - a.open)[0].id });
      if (s.shot) c({ type: 'save', z: Math.sign(s.shot.z) * 0.8, h: 0.5 }); else c({ type: 'defend', target: null });
      if (i % 5 === 0 && s.ball.x > 9) c({ type: 'shoot', z: 0.95, h: 0.9 });
      g.run(0.3);
    }
    if (g.mode !== 'end') throw new Error(`lesson never ends: ${JSON.stringify(g.state.drill)}`);
  });
}
const inside = async (page, selector) => {
  const b = await page.locator(selector).boundingBox(), { width, height } = page.viewportSize();
  expect(b.x, selector).toBeGreaterThanOrEqual(0); expect(b.y, selector).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width, selector).toBeLessThanOrEqual(width); expect(b.y + b.height, selector).toBeLessThanOrEqual(height);
};

test('a new player is asked once, and the way to the world trip stays free', async ({ page }) => {
  await open(page, '?seed=5&welcome=1');
  await page.getByRole('button', { name: 'Spielen', exact: true }).tap();
  await expect(page.getByText('Neu hier?')).toBeVisible();
  await page.waitForTimeout(600); // a new card ignores taps for half a second
  await page.getByRole('button', { name: 'Gleich spielen' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('world');
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await openWorld(page);
});

test('a player who already has stars of the world trip is not asked', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('handball-mega-spiel-world-1', '{"stars":{"germany":1}}'));
  await open(page, '?seed=5&welcome=1');
  await openWorld(page);
});

test('a child does the whole training, finds the stars again and repeats a lesson', async ({ page }, info) => {
  await page.setViewportSize({ width: 667, height: 375 }); // the smallest iPhone
  await open(page, '?seed=5&half=30&welcome=1');
  await page.getByRole('button', { name: 'Spielen', exact: true }).tap();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Zeig es mir!' }).tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('school');
  await inside(page, '.hms-school .list .go');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Los!' }).tap();
  for (const id of ['move', 'pass', 'shoot', 'defend', 'save', 'seven', 'match']) {
    await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
    expect(await page.evaluate(() => __game.state.drill?.id ?? 'match')).toBe(id);
    if (id === 'match') { await expect(page.locator('.hms-bar')).toBeVisible(); await expect(page.locator('.hms-hud .hms-tasks')).toBeVisible(); } else await expect(page.locator('.hms-bar')).toBeHidden();
    await playLesson(page);
    await page.evaluate(() => { for (const a of document.getAnimations()) if (a.effect.getTiming().iterations === 1) a.finish(); }); // the card has arrived
    await inside(page, '[data-screen=lesson] .hms-card');
    expect(await page.evaluate((k) => __game.school.stars[k], id)).toBeGreaterThan(0);
    if (id !== 'match') await page.evaluate(() => document.querySelector('[data-screen=lesson] [data-r=next]').click());
  }
  await expect(page.getByText('Du bist ein Handball-Profi!')).toBeVisible();
  await page.evaluate(() => __game.view.render(__game.state, 0.1));
  await page.screenshot({ path: info.outputPath('pro.png') });
  expect(await page.evaluate(() => __game.progress)).toEqual({ stars: {}, losses: {} }); // the training never changes the trip
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.getByRole('button', { name: 'Training' }).tap();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /^Halten, [123] von 3/ }).tap();
  await expect.poll(() => page.evaluate(() => __game.state.drill?.id)).toBe('save');
  // the next normal match has nothing left from the lesson
  await page.evaluate(() => document.querySelector('[data-screen=pause] [data-act=quit]').click());
  await start(page);
  expect(await page.evaluate(() => __game.state.drill)).toBe(null);
  await expect(page.locator('.hms-task')).toBeHidden();
  await expect(page.locator('.hms-bar')).toBeVisible();
});

test('the thumb runs to the star, and the texts of a lesson do not cover each other', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await open(page);
  await page.addStyleTag({ content: '.hms{letter-spacing:.07em}' }); // every device has another font, some are wide
  const lesson = async (id) => {
    await page.evaluate((k) => {
      __game.manual(true);
      document.querySelector('[data-screen=menu] [data-act=school]').click();
      document.querySelector(`.hms-school [data-v=${k}]`).click();
    }, id);
    await until(page, "s.phase==='play' || (s.seven && s.seven.ready)", 15);
    const [turn, task, pause] = await Promise.all(['.hms-turn', '.hms-task', '.hms-pause'].map((s) => page.locator(s).boundingBox()));
    expect(turn.x + turn.width, id).toBeLessThan(task.x);
    expect(task.x + task.width, id).toBeLessThan(pause.x);
  };
  for (const id of ['pass', 'shoot', 'defend', 'save', 'seven', 'move']) {
    await lesson(id);
    if (id !== 'move') await page.evaluate(() => document.querySelector('[data-screen=pause] [data-act=quit]').click());
  }
  await expect(page.locator('.hms-hint')).toBeVisible();
  const h = await hand(page);
  await h.down([[120, 260]]);
  await h.move([[105, 240]]);
  await h.move([[88, 222]]); // up and to the left, where the first star is
  await until(page, 's.drill.done===1', 4);
  await h.up();
  await page.evaluate(() => __game.run(1));
  const x = await page.evaluate(() => __game.state.players[3].x);
  await page.evaluate(() => __game.run(2));
  expect(await page.evaluate(() => __game.state.players[3].x)).toBeCloseTo(x, 1); // stands still without the thumb
});

test('on fire: a normal drag from far away becomes a spin throw, also while the left thumb steers', async ({ page }) => {
  await open(page, '?seed=5&half=60&replay=0', '&intro=0&quality=low');
  await start(page);
  await page.evaluate(() => {
    const g = __game, s = g.state;
    g.manual(true); s.fire = 0;
    for (let i = 0; i < 400 && !(s.phase === 'play' && s.possession === 0 && s.ball.owner > 0 && s.ball.x > 2); i++) g.run(0.02);
    g.run(0.1); s.fire = 0;
  });
  // two fingers at once: the left one steers and stays down, the right one aims and lets go
  const finger = (type, id, x, y) => page.evaluate(([kind, pointerId, clientX, clientY]) => {
    document.querySelector('canvas').dispatchEvent(new PointerEvent(kind, { pointerId, clientX, clientY, pointerType: 'touch', bubbles: true, cancelable: true }));
  }, [type, id, x, y]);
  await finger('pointerdown', 11, 120, 260); await finger('pointermove', 11, 120, 215);
  await finger('pointerdown', 12, 650, 280);
  for (let i = 1; i < 5; i++) await finger('pointermove', 12, 650 + i * 15, 280 - i * 25);
  const far = await page.evaluate(() => { const s = __game.state; return { aim: !!s.aim, x: s.players[s.ball.owner].x }; });
  expect(far.aim).toBe(true); expect(far.x).toBeLessThan(6); // more than the normal 14 metres
  await finger('pointerup', 12, 710, 180);
  const seen = await page.evaluate(() => {
    const g = __game, s = g.state; let spin = false, fire = false;
    for (let i = 0; i < 60; i++) { spin ||= s.players.some((p) => p.anim === 'spinshot'); fire ||= !!s.shot && s.ball.fire; g.run(1 / 60); }
    return { spin, fire };
  });
  expect(seen).toEqual({ spin: true, fire: true });
  await expect(page.locator('.hms-super, .hms-streak')).toHaveCount(0);
});
