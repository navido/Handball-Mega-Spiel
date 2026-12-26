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

test('pause stops the match', async ({ page }) => {
  await open(page);
  await start(page);
  await page.getByRole('button', { name: /pause/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('pause');
  await page.getByRole('button', { name: /weiter/i }).first().tap();
  await expect.poll(() => page.evaluate(() => __game.mode)).toBe('match');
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
