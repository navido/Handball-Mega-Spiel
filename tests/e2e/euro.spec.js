// The Eurotops in the real game: from the season end into the cup, a shoot-out, the final with its ceremony, and the way on.
import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { waitBeforeTaps } from './taps.js';
import { careerIn } from '../../dev/ui/states.js';
import { euroClubOf } from '../../src/shared/euro-clubs.js';
import { nextMatch } from '../../src/shared/league.js';

// Every test fails on an uncaught error or a request to another host.
const test = base.extend({
  page: async ({ page }, use) => {
    waitBeforeTaps(page);
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.stack || e.message));
    page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('request', (r) => { if (!/^(http:\/\/localhost:\d+|data:|blob:)/.test(r.url())) problems.push('request: ' + r.url()); });
    await use(page);
    expect(problems).toEqual([]);
  },
});
const KEY = 'handball-mega-spiel-career-1';
const mode = (page) => page.evaluate(() => __game.mode);
const stored = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).slots[0], KEY);
/** Opens the game with this career (or whole saves) in it, on its home screen. */
async function open(page, career, query = 'intro=0') {
  const saves = career.slots ? career : { version: 1, slots: [career, null, null] };
  await page.addInitScript(([key, c]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(c)); }, [KEY, saves]);
  await page.goto(`/?seed=5&half=2&quality=low&replay=0&welcome=0&${query}`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => __game.manual(true));
  await page.locator('[data-screen=menu] [data-act=career]').tap();
  await page.locator('[data-slot="0"] [data-do=open]').tap();
}
/** Plays the running match to the end, with about this score. A shoot-out is left alone. -> [mode, score, score of the shoot-out] */
const finish = (page, score) => page.evaluate((goals) => {
  const g = __game, draw = g.view.render;
  g.view.render = () => {}; // the score is set after every step, and drawing all of them takes too long
  for (let i = 0; i < 900 && g.mode !== 'end'; i++) {
    if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click();
    if (!g.state.shootout) g.state.score.splice(0, 2, ...goals);
    g.run(1 / 60);
  }
  for (let i = 0; i < 300 && g.mode !== 'end'; i++) g.run(1);
  g.view.render = draw;
  return [g.mode, [...g.state.score], g.state.shootout ? [...g.state.shootout.score] : null];
}, score);
const table = (page) => page.locator('[data-screen=careerTable]'), euro = (page) => page.locator('[data-screen=careerEuro]');

test('place 1 of league 1 leads into the Eurotops, and its first match comes after a matchday', async ({ page }) => {
  await open(page, careerIn('qualified'));
  await table(page).locator('[data-do=end]').tap();
  await expect(page.locator('[data-screen=careerSeason] .sub')).toContainText('Eurotops');
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Spieltag 1 von 9');
  expect(await page.evaluate(() => __game.view.hello)).toBe('HALLO!');
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await page.locator('[data-screen=end]').getByRole('button', { name: 'Zur Tabelle' }).tap();
  // now it is clear that the next match is another competition
  await expect(table(page).locator('.next small')).toHaveText('Eurotops: Gruppe, Spiel 1');
  const next = nextMatch(await stored(page)), hall = next.home ? 'germany' : euroClubOf(next.opponent).hall;
  expect(await page.evaluate(() => [__game.view.hallId, __game.view.hello, __game.teams[1].id])).toEqual([hall, 'EUROTOPS!', next.opponent]);
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await expect(page.locator('[data-screen=end] [data-r=text]')).toHaveText('2 Punkte für dein Team!');
  await page.locator('[data-screen=end]').getByRole('button', { name: 'Zu den Eurotops' }).tap();
  await expect(euro(page).locator('section')).toHaveCount(4);
  const { season } = await stored(page);
  expect([season.results.length, season.euro.results.length]).toEqual([1, 1]);
  await euro(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Spieltag 2 von 9');
  expect(await page.evaluate(() => __game.view.hello)).toBe('HALLO!');
});

test('a draw in the quarter-final is decided by a shoot-out, and its result is stored', async ({ page }) => {
  await open(page, careerIn('quarter'), 'scene=0'); // with the intro
  const { home, opponent } = nextMatch(await stored(page));
  await page.locator('[data-do=play]').tap();
  await page.evaluate(() => __game.run(1));
  await expect(page.locator('.hms-lower.place')).toHaveText(`${home ? 'Deine Arena' : `Arena ${euroClubOf(opponent).city}`}Eurotops: Viertelfinale`);
  await page.locator('[data-act=skip]').tap();
  await page.locator('[data-act=tossDone]').tap();
  const [end, score, shootout] = await finish(page, [9, 9]);
  expect([end, score[0] === score[1]]).toEqual(['end', true]);
  expect(shootout[0]).not.toBe(shootout[1]);
  const won = shootout[0] > shootout[1];
  await expect(page.locator('[data-screen=end] [data-r=text]')).toHaveText(`Siebenmeter: ${shootout[0]} zu ${shootout[1]}. ${won ? 'Weiter! Jetzt kommt: Halbfinale' : 'Du bist raus. Stark gespielt!'}`);
  expect((await stored(page)).season.euro.results[3]).toContainEqual([...score, ...(home ? shootout : [...shootout].reverse())]);
  await page.locator('[data-screen=end]').getByRole('button', { name: 'Zu den Eurotops' }).tap();
  await expect(euro(page).locator('section')).toHaveCount(3); // the tree
  // a match that is stopped does not count, and the league goes on
  await euro(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('.next small')).toHaveText(/^Spieltag/);
});

test('the final: the cup, the ceremony, the trophy cabinet, and the career goes on', async ({ page }) => {
  await open(page, careerIn('final'));
  expect(await page.evaluate(() => [__game.view.hallId, __game.view.hello])).toEqual(['germany', 'EUROTOPS!']);
  await expect(table(page).locator('.next p')).toHaveText('Das große Finale');
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await expect(page.locator('[data-screen=end] [data-r=text]')).toHaveText('Du hast die Eurotops gewonnen!');
  await page.locator('[data-screen=end]').getByRole('button', { name: 'Zum Pokal!' }).tap();
  const show = page.locator('[data-screen=careerChampion]');
  await expect(show.locator('h2')).toBeVisible();
  expect(await mode(page)).toBe('final');
  expect(await page.evaluate(() => { for (let t = 0; t < 6.5; t += 0.1) __game.view.render(__game.state, 0.1); __game.run(0); return __game.view.podiumT; })).toBeGreaterThan(6);
  await show.locator('[data-do=done]').tap();
  expect([await mode(page), await page.evaluate(() => __game.view.podiumT)]).toEqual(['career', -1]);
  await euro(page).locator('[data-do=party]').tap(); // once more
  await expect(show).toBeVisible();
  await show.locator('[data-do=done]').tap();
  await euro(page).locator('[data-do=cabinet]').tap();
  await expect(page.locator('[data-screen=careerCabinet] li').first()).toHaveAttribute('data-kind', 'euro');
  await expect(page.locator('[data-screen=careerCabinet] li')).toHaveCount(4);
  await page.locator('[data-screen=careerCabinet] [data-do=back]').tap();
  await euro(page).locator('[data-do=back]').tap();
  await page.locator('[data-do=play]').tap(); // the last matchday of the league
  await finish(page, [12, 4]);
  await page.locator('[data-screen=end]').getByRole('button', { name: 'Zur Tabelle' }).tap();
  await table(page).locator('[data-do=end]').tap();
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  const { season, history } = await stored(page);
  expect([season.nr, season.results.length, season.euro.results.length, history.at(-1).euro]).toEqual([5, 0, 0, { winner: 'own', stage: 'winner' }]);
  // nothing of it stays in the world trip
  await table(page).locator('[data-act=quit]').tap();
  expect(await page.evaluate(() => [__game.view.hallId, __game.view.hello])).toEqual(['germany', 'HALLO!']);
});

test('a child in league 3 finds the Eurotops as the big goal', async ({ page }) => {
  await open(page, careerIn('watch'));
  await table(page).locator('[data-do=euro]').tap();
  await expect(euro(page).locator('.note')).toContainText('1. Liga');
  await euro(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('[data-do=euro]')).toBeFocused();
});

test('a save of version 5.6 opens and goes on, with and without a place in the cup', async ({ page }) => {
  await open(page, JSON.parse(readFileSync(new URL('../unit/fixtures/careers-5.6.json', import.meta.url), 'utf8')));
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await page.locator('[data-screen=end] [data-act=table]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Eurotops: Gruppe, Spiel 1');
  await table(page).locator('[data-act=career]').tap();
  await page.locator('[data-slot="2"] [data-do=open]').tap();
  await table(page).locator('[data-do=euro]').tap();
  await expect(euro(page).locator('.note')).toHaveText('Die Eurotops starten in der nächsten Saison.');
});
