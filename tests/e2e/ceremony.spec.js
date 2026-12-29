// The ceremony of the World Cup: podium, cup, and the way back to the game.
import { test as base, expect } from '@playwright/test';
import { waitBeforeTaps } from './taps.js';

const test = base.extend({
  page: async ({ page }, use) => {
    waitBeforeTaps(page);
    const problems = [];
    page.on('pageerror', e => problems.push(e.stack || e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    await use(page);
    expect(problems).toEqual([]);
  },
});
const LANDS = ['germany', 'australia', 'usa', 'japan', 'brazil', 'kenya', 'egypt', 'india', 'iceland', 'norway', 'france', 'denmark'];
const mode = (page) => page.evaluate(() => __game.mode);
async function open(page, lands, query) {
  await page.addInitScript((stars) => localStorage.getItem('handball-mega-spiel-world-1') || localStorage.setItem('handball-mega-spiel-world-1', JSON.stringify({ stars })), Object.fromEntries(lands.map((l) => [l, 1])));
  await page.goto('/?seed=5&half=4&intro=0&replay=0' + query);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => __game.manual(true));
}
const watch = (page, seconds) => page.evaluate((s) => { for (let t = 0; t < s; t += 0.1) __game.view.render(__game.state, 0.1); __game.run(0); return __game.view.podiumT; }, seconds);

test('a win in Denmark leads to the podium, and the next match works as before', async ({ page }) => {
  await open(page, LANDS.slice(0, 11), '&quality=low');
  await page.getByRole('button', { name: 'Spielen' }).tap();
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  expect(await page.evaluate(() => __game.country)).toBe('denmark');
  await page.evaluate(() => {
    const g = __game;
    for (let i = 0; i < 3000 && g.mode !== 'end'; i++) { if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click(); g.state.score.splice(0, 2, 9, 1); g.run(0.1); }
  });
  await page.getByRole('button', { name: 'Zum Pokal!' }).tap();
  expect(await mode(page)).toBe('final');
  expect(await watch(page, 6.5)).toBeGreaterThan(6);
  await expect(page.getByRole('heading', { name: 'Weltmeister!' })).toBeVisible();
  // the cup button, the text and the podium do not cover each other
  const box = await page.locator('.hms-final .txt').boundingBox(); expect(box.x).toBeGreaterThan(844 / 2);

  await expect(page.getByText('Neuer Modus: Legende!')).toBeVisible();

  await page.getByRole('button', { name: 'Rangliste' }).tap();
  expect([await mode(page), await page.evaluate(() => __game.view.podiumT)]).toEqual(['rank', -1]);
  await page.getByRole('button', { name: 'Siegerehrung noch einmal' }).tap(); // the cup in the ranking shows it again
  expect(await mode(page)).toBe('final');
  expect(await watch(page, 1)).toBeLessThan(2);
  await expect(page.getByText('Neuer Modus: Legende!')).toBeHidden(); // that was only news the first time
  await page.getByRole('button', { name: 'Rangliste' }).tap();
  await page.locator('[data-screen=rank] [data-act=world]').tap();
  expect(await mode(page)).toBe('world');
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  expect(await mode(page)).toBe('match');
  expect(await page.evaluate(() => { __game.run(2); return __game.teams[1].id; })).toBe('denmark');
});

test('the hall, the kits and the light are the same after the ceremony, and its shapes are gone', async ({ page }) => {
  await open(page, LANDS, '&quality=medium');
  const r = await page.evaluate(() => {
    const { view, teams } = __game, canvas = document.querySelector('canvas');
    const shot = () => {
      view.setMode('team'); view.showPlayer(2); view.render(null, 0.1); view.render(null, 0);
      const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; const g = c.getContext('2d'); g.drawImage(canvas, 0, 0, c.width, c.height);
      return { data: g.getImageData(0, 0, c.width, c.height).data, stats: view.stats() };
    };
    const ceremony = () => { view.setPodium([teams[0], teams[1], teams[1]], 1); view.setMode('podium'); for (let i = 0; i < 3; i++) view.render(null, 0.1); return view.stats(); };
    shot(); const a = shot(), podium = ceremony(), b = shot(); ceremony(); const c = shot();
    let sum = 0; for (let i = 0; i < a.data.length; i++) sum += Math.abs(a.data[i] - b.data[i]);
    return { change: sum / a.data.length, podium, a: a.stats, b: b.stats, c: c.stats };
  });
  expect(r.change).toBeLessThan(3); // the player turns a little and the crowd moves
  expect(r.podium.calls).toBeLessThan(110);
  expect([r.b.calls, r.b.triangles]).toEqual([r.a.calls, r.a.triangles]);
  expect([r.c.shapes, r.c.pictures]).toEqual([r.b.shapes, r.b.pictures]);
});

test('with reduced motion the ceremony is a finished, still picture', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, LANDS, '&quality=low');
  const same = await page.evaluate(() => {
    const { view, teams } = __game, canvas = document.querySelector('canvas');
    view.setPodium([teams[0], teams[1], teams[1]], 3); view.setMode('podium');
    const look = () => { view.render(null, 0.1); return canvas.toDataURL(); }, a = look(); for (let i = 0; i < 5; i++) look();
    return a === look();
  });
  expect(same).toBe(true);
});
