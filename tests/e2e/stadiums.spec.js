// The stadiums of the clubs in the finished game: view.setStadium(). What a single stadium must keep is in tests/unit/cities.test.js.
import { test as base, expect } from '@playwright/test';
import { STATES } from '../../dev/view/states.js';

// Every test fails on an error, also of a shader, or on a request to another host.
const test = base.extend({
  page: async ({ page }, use) => {
    const problems = [];
    page.on('pageerror', e => problems.push(e.stack || e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('request', r => { if (!/^(http:\/\/localhost:\d+|data:|blob:)/.test(r.url())) problems.push('request: ' + r.url()); });
    await use(page);
    expect(problems).toEqual([]);
  },
});
async function open(page, extra) {
  await page.goto('/?seed=5&intro=0&welcome=0&replay=0' + extra);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => __game.manual(true));
}

test('after 50 matches in other stadiums nothing of them is left', async ({ page }) => {
  await open(page, '&quality=low');
  const [before, after] = await page.evaluate(() => {
    const { view, state } = __game, ids = ['kassel', 'berlin', 'porto', 'own', 'aue', 'koeln', 'athen'], count = () => { const { shapes, pictures, shaders } = view.stats(); return { shapes, pictures, shaders }; };
    const visit = (id, size, fill) => { view.setStadium(id, { size, fill }); for (const mode of ['intro', 'match']) { view.setMode(mode); view.render(state, 0.1); } };
    visit('kassel', 3, 0.8); visit('berlin', 1, 0.2); visit('kassel', 3, 0.8);
    const first = count();
    for (let i = 0; i < 50; i++) { if (i % 9 === 8) { view.setHall(['usa', 'france', 'kenya'][i % 3]); view.render(state, 0.1); } visit(ids[i % 7], i % 3 + 1, (i % 11) / 10); }
    visit('kassel', 3, 0.8);
    return [first, count()];
  });
  expect(after).toEqual(before);
});

test('a stadium works in every mode and quality, and stays inside the budget of a frame', async ({ page }) => {
  await open(page, '&quality=high');
  const r = await page.evaluate(() => {
    const { view } = __game, state = __game.state, most = {}, info = {}, draw = (n = 2, s = state) => { for (let i = 0; i < n; i++) view.render(s, 0.1); };
    const toss = { scene: 2, t: 2, since: -1, up: 0, winner: null, caller: 0 };
    for (const quality of ['high', 'medium', 'low']) {
      view.setQuality(quality);
      for (const size of quality === 'high' ? [1, 2, 3] : [3]) {
        view.setStadium('kassel', { size, fill: 1 }); info[size] = view.stadium;
        view.setMode('menu'); draw(); view.setMode('intro'); draw(); const flight = view.stats();
        view.startToss(toss); draw(); view.setMode('match'); draw(3);
        const goal = { ...state, phase: 'goal', players: state.players.map((p) => ({ ...p, anim: p.team ? 'sad' : 'cheer' })) };
        view.event({ type: 'goal', team: 0 }); draw(3, goal); const { calls, triangles } = view.stats(); most[`${quality} ${size}`] = { calls, triangles, flight: flight.triangles };
        view.startReplay({ team: 0, from: [12, 1], z: 1, player: 3, pictures: [state] }); draw();
      }
    }
    view.setHall('japan'); draw(); const back = [view.hallId, view.stadium]; view.setStadium('own'); draw();
    return { most, info, back, own: view.stadium.id };
  });
  for (const [name, { calls, triangles, flight }] of Object.entries(r.most)) {
    expect(calls, name).toBeLessThanOrEqual(110); expect(triangles, name).toBeLessThanOrEqual(250000); expect(flight, name).toBeLessThanOrEqual(190000);
  }
  expect(r.info[3]).toMatchObject({ id: 'kassel', size: 3, fill: 1 });
  expect(r.info[3].name.length).toBeGreaterThan(3); expect(r.info[3].landmark.length).toBeGreaterThan(3);
  expect(r.back).toEqual(['japan', null]); expect(r.own).toBe('own');
});

test('the heaviest moments stay inside the budget: everybody has curly hair, every pass is open, and all players are in the picture of a seven-metre throw', async ({ page }) => {
  await open(page, '&quality=high');
  const attack = STATES.attack(); attack.passOptions = [1, 2, 4, 5, 6].map((id) => ({ id, open: 0.9 })); attack.aim = { z: 1.2, y: 1.6, chance: 0.8 };
  for (const p of attack.players) Object.assign(p, { bench: false, out: 0, z: Math.min(p.z, 6) }); // nobody sits
  const seven = STATES.sevenAway(); seven.shot = { team: 1, y: 1.5, z: 1, t: 0.4, eta: 0.6 };
  for (const p of seven.players) if (p.id !== 0 && p.id !== 10) Object.assign(p, { bench: false, x: p.team ? 2 : -2, z: (p.id % 7 - 3) * 1.9 }); // they wait in the middle, as in a shoot-out
  const most = await page.evaluate((states) => {
    const { view, teams } = __game, out = {}; view.setTeams(teams.map((t) => ({ ...t, players: t.players.map((p) => ({ ...p, look: { ...p.look, hairStyle: 'curly' } })) })));
    for (const id of ['potsdam', 'nantes', 'athen']) {
      view.setStadium(id, { size: 3, fill: 1 }); view.setMode('menu'); for (let i = 0; i < 2; i++) view.render(null, 0.1);
      const note = (name) => { const { calls, triangles } = view.stats(); out[`${id}: ${name}`] = [calls, triangles]; }; note('menu'); view.setMode('match');
      for (const [name, state] of Object.entries(states)) { for (let i = 0; i < 12; i++) view.render(state, 0.1); view.event({ type: 'bounce' }); view.render(state, 0.02); note(name); }
    }
    return out;
  }, { attack, seven });
  for (const [name, [calls, triangles]] of Object.entries(most)) { expect.soft(calls, name).toBeLessThanOrEqual(110); expect.soft(triangles, name).toBeLessThanOrEqual(250000); }
});

test('a mistake in one stadium does not stop the game', async ({ page }) => {
  await open(page, '&quality=low');
  const r = await page.evaluate(() => {
    const { view, state } = __game; view.setStadium('aue', { size: 1, fill: 0.5 }); view.setMode('match'); view.render(state, 0.1); const before = view.stats();
    // the picture on the wall is the last part of a stadium that can fail
    const paint = CanvasRenderingContext2D.prototype.createLinearGradient; let broken = 0;
    CanvasRenderingContext2D.prototype.createLinearGradient = function (...a) { if (!broken++) throw new Error('broken on purpose'); return paint.apply(this, a); };
    view.setStadium('kiel', { size: 1, fill: 0.5 }); CanvasRenderingContext2D.prototype.createLinearGradient = paint; view.render(state, 0.1);
    const after = view.stats(); return { broken, id: view.hallId, stadium: view.stadium, same: before.shapes === after.shapes && before.pictures === after.pictures };
  });
  expect(r.broken).toBeGreaterThan(1); expect(r.id).toBe('kiel'); expect(r.stadium.size).toBe(1); expect(r.same).toBe(true);
});
