// The Eurotops in the real game: from the season end into the cup, a shoot-out, the final with its ceremony, a whole season with the cup, and the way on.
import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { waitBeforeTaps } from './taps.js';
import { careerIn } from '../../dev/ui/states.js';
import { arenaOf, cleanCareers, nextMatch } from '../../src/shared/league.js';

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
/** Plays a shoot-out like a child who aims at the corners and swipes the right way: only with the commands of the touch input. -> what the page has shown */
const throwAll = (page) => page.evaluate(() => {
  const g = __game, seen = { offered: false, dots: [], words: new Set() };
  let done = -1;
  for (let i = 0; i < 20000 && g.mode === 'match'; i++) {
    const s = g.state, n = s.shootout.throws.flat().length;
    if (s.phase === 'seven' && s.seven.ready && !s.shot && s.seven.team === 0 && s.phaseT > 2.4) g.command({ type: 'shoot', z: n % 4 < 2 ? 0.95 : -0.95, h: 0.9 });
    if (s.shot?.team === 1 && s.shot.t > 0.1 && done !== n) { done = n; g.command({ type: 'save', z: Math.sign(s.shot.z) * 0.8, h: Math.min(1, s.shot.y / 2) }); }
    g.run(1 / 60);
    if (g.mode !== 'match') break;
    if (!document.querySelector('.hms-watch').hidden) seen.offered = true;
    seen.dots = [0, 1].map((k) => [...document.querySelectorAll(`.hms-shootout [data-side="${k}"] i`)].map((d) => d.className)); seen.score = document.querySelector('.hms-shootout strong').textContent;
    seen.words.add(document.querySelector('.hms-msg').hidden ? '' : document.querySelector('.hms-msg b').textContent);
  }
  return { ...seen, words: [...seen.words], mode: g.mode, state: JSON.parse(JSON.stringify(g.state.shootout)), match: [...g.state.score] };
});
/** The running match until the shoot-out, with a draw. */
const toShootout = (page, score) => page.evaluate((goals) => {
  const g = __game;
  for (let i = 0; i < 900 && !g.state.shootout; i++) { if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click(); g.state.score.splice(0, 2, ...goals); g.run(1 / 60); }
}, score);
const noDrawing = (page) => page.evaluate(() => { __game.view.render = () => {}; }); // for tests about the rules and the screens: drawing every step takes too long
const endCard = (page) => page.locator('[data-screen=end]'), cabinet = (page) => page.locator('[data-screen=careerCabinet]');
const table = (page) => page.locator('[data-screen=careerTable]'), euro = (page) => page.locator('[data-screen=careerEuro]');

test('place 1 of league 1 leads into the Eurotops, and its first match comes after a matchday', async ({ page }) => {
  await open(page, careerIn('qualified'));
  await table(page).locator('[data-do=end]').tap();
  await expect(page.locator('[data-screen=careerSeason] .sub.cup')).toContainText('Eurotops');
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Spieltag 1 von 9');
  await expect(table(page).locator('.next')).not.toHaveClass(/euro/);
  expect(await page.evaluate(() => __game.view.hello)).not.toBe('EUROTOPS!');
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await endCard(page).getByRole('button', { name: 'Zur Tabelle' }).tap();
  // now it is clear that the next match is another competition
  await expect(table(page).locator('.next small')).toHaveText('Eurotops: Gruppe, Spiel 1');
  await expect(table(page).locator('.next')).toHaveClass(/euro/);
  const next = nextMatch(await stored(page));
  expect(await page.evaluate(() => [__game.view.stadium.id, __game.view.stadium.size, __game.view.hello, __game.teams[1].id])).toEqual([next.home ? 'own' : next.opponent, 3, 'EUROTOPS!', next.opponent]);
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await expect(endCard(page).locator('[data-r=text]')).toHaveText('2 Punkte für dein Team!');
  await endCard(page).getByRole('button', { name: 'Zu den Eurotops' }).tap();
  await expect(euro(page).locator('[data-view=matches]')).toHaveAttribute('aria-checked', 'true'); // first the results of this round
  await expect(euro(page).locator('.game.own')).toContainText('Blitzfüchse');
  await expect(euro(page).locator('.game')).toHaveCount(8);
  await euro(page).locator('[data-view=groups]').tap();
  await expect(euro(page).locator('section')).toHaveCount(4);
  const { season } = await stored(page);
  expect([season.results.length, season.euro.results.length]).toEqual([1, 1]);
  await euro(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Spieltag 2 von 9');
  expect(await page.evaluate(() => __game.view.hello)).not.toBe('EUROTOPS!');
});

test('a draw in the quarter-final: a shoot-out with its own score, and its result is stored and shown everywhere', async ({ page }) => {
  await open(page, careerIn('quarter'), 'scene=0'); // with the intro
  const { home } = nextMatch(await stored(page));
  await page.locator('[data-do=play]').tap();
  await page.evaluate(() => __game.run(1));
  await expect(page.locator('.hms-lower.place b')).toHaveText(await page.evaluate(() => __game.view.stadium.name));
  await expect(page.locator('.hms-lower.place span')).toContainText('Eurotops: Viertelfinale');
  await page.locator('[data-act=skip]').tap();
  await page.locator('[data-act=tossDone]').tap();
  await noDrawing(page);
  const hud = page.locator('.hms-shootout');
  await expect(hud).toBeHidden();
  await toShootout(page, [9, 9]);
  await expect(hud).toBeVisible();
  await expect(page.locator('.hms-msg b')).toHaveText('Siebenmeterwerfen!');
  // the pause in the middle of it, and on again
  await page.evaluate(() => __game.run(0.5));
  await page.locator('[data-act=pause]').tap();
  await expect(page.locator('[data-screen=pause] [data-act=replay]')).toBeHidden();
  await page.locator('[data-act=resume]').tap();
  const seen = await throwAll(page), { throws, score: shootout, winner } = seen.state;
  expect([seen.mode, seen.match, seen.offered]).toEqual(['end', [9, 9], false]); // no replay between the throws
  expect(seen.score).toBe(shootout.join(' : '));
  for (const k of [0, 1]) expect(seen.dots[k].filter((c) => c === 'in' || c === 'off')).toEqual(throws[k].slice(-5).map((good) => (good ? 'in' : 'off')));
  expect(seen.words).not.toContain('SIEBENMETER!'); // the long message of the match would cover every throw
  const won = winner === 0;
  await expect(endCard(page).locator('h2')).toHaveText(won ? 'Gewonnen!' : 'Gut gekämpft!');
  await expect(endCard(page).locator('[data-r=score]')).toHaveText('9 : 9');
  await expect(endCard(page).locator('[data-r=pens]')).toHaveText(`${shootout[0]} : ${shootout[1]} im Siebenmeterwerfen`);
  await expect(endCard(page).locator('[data-r=text]')).toHaveText(won ? 'Weiter! Jetzt kommt: Halbfinale' : 'Du bist raus. Stark gespielt!');
  expect((await stored(page)).season.euro.results[3]).toContainEqual([9, 9, ...(home ? shootout : [...shootout].reverse())]);
  await endCard(page).getByRole('button', { name: 'Zu den Eurotops' }).tap();
  await expect(euro(page).locator('.game.own .pens')).toHaveText(shootout.join(' : '));
  await euro(page).locator('[data-view=tree]').tap();
  await expect(euro(page).locator('section')).toHaveCount(3);
  await expect(euro(page).locator('.slot.me .toss').first()).toBeVisible();
  await euro(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('.next small')).toHaveText(/^Spieltag/);
  // the next match is a normal one again
  await page.locator('[data-do=play]').tap();
  await page.locator('[data-act=skip]').tap();
  await page.locator('[data-act=tossDone]').tap();
  await page.evaluate(() => __game.run(0.1));
  await expect(hud).toBeHidden();
  await expect(page.locator('.hms-bar [data-r=clock]')).toHaveText('0:02');
});

test('who loses the shoot-out has lost, and the other team is happy', async ({ page }) => {
  await open(page, careerIn('quarter'));
  await page.locator('[data-do=play]').tap();
  await noDrawing(page);
  await toShootout(page, [7, 7]);
  const end = await page.evaluate(() => { // nobody touches the phone
    const g = __game, hear = g.view.event; let heard = null;
    g.view.event = (ev) => { if (ev.type === 'end') heard = ev; hear(ev); };
    for (let i = 0; i < 20000 && g.mode === 'match'; i++) g.run(1 / 60);
    return { heard, moods: g.state.players.map((p) => p.anim) };
  });
  expect(end.heard.score).toEqual([7, 7]);
  expect(end.heard.shootout[0]).toBeLessThan(end.heard.shootout[1]);
  expect(end.moods).toEqual([...Array(7).fill('sad'), ...Array(7).fill('cheer')]);
  await expect(endCard(page).locator('h2')).toHaveText('Gut gekämpft!');
  await expect(endCard(page).locator('.fans')).toHaveCount(0); // a defeat does not talk about fans
});

test('the final: a stadium where nobody is at home, the cup, the ceremony, the trophy cabinet, and the career goes on', async ({ page }) => {
  await open(page, careerIn('final'));
  const arena = arenaOf(await stored(page));
  expect(arena.neutral).toBe(true);
  expect(await page.evaluate(() => [__game.view.stadium.id, __game.view.stadium.size, __game.view.hello])).toEqual([arena.id, 3, 'EUROTOPS!']);
  await expect(table(page).locator('.next p')).toHaveText(/^Finale in /);
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await expect(endCard(page).locator('[data-r=text]')).toHaveText('Du hast die Eurotops gewonnen!');
  await endCard(page).getByRole('button', { name: 'Zum Pokal!' }).tap();
  const show = page.locator('[data-screen=careerChampion]');
  await expect(show.locator('h2')).toBeVisible();
  expect(await mode(page)).toBe('final');
  expect(await page.evaluate(() => { for (let t = 0; t < 6.5; t += 0.1) __game.view.render(__game.state, 0.1); __game.run(0); return __game.view.podiumT; })).toBeGreaterThan(6);
  // the button leads to the cabinet, and from there home. The screen of the Eurotops was never open
  await show.getByRole('button', { name: 'Zu deinen Pokalen' }).tap();
  expect([await mode(page), await page.evaluate(() => __game.view.podiumT)]).toEqual(['career', -1]);
  await expect(cabinet(page).locator('li').first()).toHaveAttribute('data-kind', 'euro');
  await expect(cabinet(page).locator('li')).toHaveCount(6); // the cup, the title of season 3, first in leagues 2 and 3, and two promotions
  await cabinet(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Spieltag 9 von 9');
  // the cabinet from the home screen, and back to its button
  await table(page).locator('[data-do=cabinet]').tap();
  await expect(cabinet(page).locator('li')).toHaveCount(6);
  await cabinet(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('[data-do=cabinet]')).toBeFocused();
  // the cabinet from the Eurotops, and back there
  await table(page).locator('[data-do=euro]').tap();
  await euro(page).locator('[data-do=cabinet]').tap();
  await cabinet(page).locator('[data-do=back]').tap();
  await expect(euro(page).locator('[data-do=cabinet]')).toBeFocused();
  await euro(page).locator('[data-do=party]').tap(); // the ceremony once more
  await expect(show).toBeVisible();
  await show.locator('[data-do=done]').tap();
  await cabinet(page).locator('[data-do=back]').tap();
  await page.locator('[data-do=play]').tap(); // the last matchday of the league
  await finish(page, [12, 4]);
  await endCard(page).getByRole('button', { name: 'Zur Tabelle' }).tap();
  await table(page).locator('[data-do=end]').tap();
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  const { season, history } = await stored(page);
  expect([season.nr, season.results.length, season.euro.results.length, history.at(-1).euro]).toEqual([5, 0, 0, { winner: 'own', stage: 'winner' }]);
  // nothing of it stays in the world trip
  await table(page).locator('[data-act=quit]').tap();
  expect(await page.evaluate(() => [__game.view.hallId, __game.view.hello, __game.view.stadium])).toEqual(['germany', 'HALLO!', null]);
});

test('a whole season with the cup: groups, knockout with a shoot-out, final, ceremony, cabinet, next season', async ({ page }) => {
  await open(page, careerIn('draw'));
  await noDrawing(page);
  const stages = [], stadiums = new Set();
  for (let n = 0; n < 20; n++) {
    const before = await stored(page), next = nextMatch(before);
    if (!next) break;
    expect(await page.evaluate(() => __game.view.stadium)).toMatchObject({ id: arenaOf(before).id, size: 3 });
    await expect(table(page).locator('.next')).toHaveClass(next.competition === 'euro' ? /euro/ : /^next ?$/);
    await page.locator('[data-do=play]').tap();
    if (next.stage === 'quarter') { // the child decides it with its own throws
      await toShootout(page, [6, 6]);
      const { state } = await throwAll(page);
      expect(state.winner).toBe(0);
    } else await finish(page, [12, 5]);
    await expect(endCard(page).locator('[data-r=pens]')).toBeVisible({ visible: next.stage === 'quarter' });
    await endCard(page).locator('[data-act=table]').tap();
    if (next.competition === 'league') { await expect(table(page).locator('.game.own')).toBeVisible(); continue; }
    stages.push(next.stage); stadiums.add(arenaOf(before).id);
    if (next.stage === 'final') {
      await page.locator('[data-screen=careerChampion] [data-do=done]').tap();
      await expect(cabinet(page).locator('[data-kind=euro]')).toHaveCount(1);
      await cabinet(page).locator('[data-do=back]').tap();
    } else {
      await expect(euro(page).locator('.game.own')).toBeVisible();
      await euro(page).locator('[data-do=back]').tap();
    }
    await expect(table(page).locator('.list')).toBeVisible();
  }
  expect(stages).toEqual(['group', 'group', 'group', 'quarter', 'semi', 'final']);
  expect(stadiums.size).toBeGreaterThan(2);
  await table(page).locator('[data-do=end]').tap();
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  const { season, history, fans } = await stored(page);
  expect([season.nr, season.results.length, season.euro.results.length, fans]).toEqual([5, 0, 0, 1]); // sold out
  expect(history.at(-1)).toMatchObject({ place: 1, euro: { winner: 'own', stage: 'winner' } });
});

test('a child that is not qualified finds the Eurotops as the big goal, and the cabinet with its free places', async ({ page }) => {
  await open(page, careerIn('watch'));
  await table(page).locator('[data-do=euro]').tap();
  await expect(euro(page).locator('.note')).toContainText('1. Liga');
  for (const view of ['matches', 'groups', 'tree']) { await euro(page).locator(`[data-view=${view}]`).tap(); await expect(euro(page).locator('.scroll section, .scroll .game').first()).toBeVisible(); }
  await expect(euro(page).locator('.own')).toHaveCount(0);
  await euro(page).locator('[data-do=back]').tap();
  await expect(table(page).locator('[data-do=euro]')).toBeFocused();
  await table(page).locator('[data-do=cabinet]').tap();
  await expect(cabinet(page).locator('.none')).toBeVisible();
  await expect(cabinet(page).locator('li')).toHaveCount(0);
  await cabinet(page).locator('[data-do=back]').tap();
  // its matches are only those of the league, also when the cup has one on this day
  for (let i = 0; i < 3; i++) {
    await expect(table(page).locator('.next small')).toHaveText(/^Spieltag/);
    await page.locator('[data-do=play]').tap();
    await finish(page, [12, 4]);
    await endCard(page).getByRole('button', { name: 'Zur Tabelle' }).tap();
  }
  expect((await stored(page)).season.euro.results.length).toBeGreaterThan(3);
});

test('a save of version 5.6 opens and goes on, with and without a place in the cup', async ({ page }) => {
  await open(page, JSON.parse(readFileSync(new URL('../unit/fixtures/careers-5.6.json', import.meta.url), 'utf8')));
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await page.locator('[data-screen=end] [data-act=table]').tap();
  await expect(table(page).locator('.next small')).toHaveText('Eurotops: Gruppe, Spiel 1');
  await table(page).locator('[data-do=cabinet]').tap();
  await cabinet(page).locator('[data-do=back]').tap();
  await table(page).locator('[data-act=career]').tap();
  await page.locator('[data-slot="2"] [data-do=open]').tap();
  await table(page).locator('[data-do=euro]').tap();
  await expect(euro(page).locator('.note')).toHaveText('Die Eurotops starten in der nächsten Saison.');
});

test('a save of version 5.5 opens and goes on: it gets fans and a cup', async ({ page }) => {
  const old = JSON.parse(readFileSync(new URL('../unit/fixtures/careers-5.5.json', import.meta.url), 'utf8')), [mine] = cleanCareers(old).slots;
  expect(old.slots[0].fans).toBe(undefined);
  await open(page, old);
  expect(await page.evaluate(() => __game.career.fans)).toBe(mine.fans);
  await page.locator('[data-do=play]').tap();
  await finish(page, [12, 4]);
  await endCard(page).locator('[data-act=table]').tap();
  const now = await stored(page);
  expect([now.season.results.length, now.fans, !!now.season.euro]).toEqual([old.slots[0].season.results.length + 1, Math.round((mine.fans + 0.06) * 100) / 100, true]);
  await table(page).locator('[data-do=euro]').tap();
  await expect(euro(page).locator('.scroll')).toBeVisible();
});
