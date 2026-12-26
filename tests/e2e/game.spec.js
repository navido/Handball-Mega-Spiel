import { readFileSync } from 'node:fs';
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


async function open(page, query = '?seed=5&half=20') {
  await page.goto('/' + query);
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
      for (let k = 0; k < 45; k++) __game.run(1 / 30);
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
  expect(await page.evaluate(() => [__game.country, __game.teams[1].name, __game.state.players[7].name])).toEqual(['australia', 'Kängurukicker', 'Jack']);
  await endWith(page, [1, 9]);
  await expect(page.locator('.hms-stars')).toBeHidden();
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  expect(await page.evaluate(() => [__game.country, __game.progress])).toEqual(['australia', { stars: { germany: 2 }, losses: { australia: 1 } }]);

  await openTeam(page);
  await pick(page, 'symbol', 'cup');
  await expect(page.locator('.hms-note')).toHaveText('Gewinne in Dänemark!');
  await pick(page, 'symbol', 'anchor');
  expect(await page.evaluate(() => __game.teams[0].crest.symbol)).toBe('anchor');
});

test('every hall opens without an error', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('handball-mega-spiel-world-1', '{"stars":{"germany":1,"australia":1,"usa":1,"japan":1,"brazil":1,"egypt":1,"norway":1,"france":1}}'));
  await open(page);
  await page.evaluate(() => {
    __game.manual(true);
    for (const id of ['germany', 'australia', 'usa', 'japan', 'brazil', 'egypt', 'norway', 'france', 'denmark']) {
      document.querySelector('[data-screen=menu] [data-act=world]').click();
      document.querySelector(`[data-land=${id}]`).click();
      document.querySelector('[data-screen=world] [data-act=play]').click();
      if (__game.country !== id || __game.mode !== 'match') throw new Error(id);
      __game.run(0.2);
      document.querySelector('[data-screen=pause] [data-act=quit]').click();
    }
  });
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
