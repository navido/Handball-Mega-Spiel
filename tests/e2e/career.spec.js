import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { waitBeforeTaps } from './taps.js';
import { CLUBS, clubOf } from '../../src/shared/clubs.js';
import { createCareer, isOver, putCareer, recordMatchday, seasonEnd, topScorers } from '../../src/shared/league.js';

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
const mode = (page) => page.evaluate(() => __game.mode);

test('the menu opens the career and comes back', async ({ page }) => {
  await page.goto('/?intro=0&quality=low&welcome=0');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.getByRole('button', { name: 'Karriere' }).tap();
  await expect.poll(() => mode(page)).toBe('career');
  await expect(page.locator('[data-screen=careerStart]')).toBeVisible();
  await expect(page.locator('[data-slot]')).toHaveCount(3);
  await page.locator('[data-screen=careerStart] [data-act=quit]').tap();
  await expect.poll(() => mode(page)).toBe('menu');
});

test('the buttons of the menu fit on small phones', async ({ page }) => {
  for (const [width, height] of [[844, 390], [667, 375], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?intro=0&quality=low&welcome=0');
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    await page.waitForTimeout(500); // the buttons come in with a short movement
    const boxes = await page.locator('.hms-menu button').evaluateAll((all) => all.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    boxes.forEach(([l, t, r, b], i) => {
      expect(l >= 0 && t >= 0 && r <= width && b <= height, `${width}: button ${i}`).toBe(true);
      for (const [l2, t2, r2, b2] of boxes.slice(i + 1)) expect(l < r2 && l2 < r && t < b2 && t2 < b, `${width}: button ${i} under another one`).toBe(false);
    });
  }
});

const WORLD = { stars: { germany: 1, australia: 2 }, losses: { usa: 2 } }; // the trip goes on in the USA, with a hidden help
const KEYS = ['handball-mega-spiel-world-1', 'handball-mega-spiel-school-1', 'handball-mega-spiel-team-1'];
const stored = (page) => page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), KEYS);
const scene = (page) => page.evaluate(() => [__game.country, __game.view.hallId, ...__game.teams.map((team) => team.id)]);
const results = (page) => page.evaluate(() => __game.career.season.results.length);
async function open(page, { query = 'intro=0', world = WORLD, careers, half = 2 } = {}) {
  await page.addInitScript(([w, c]) => {
    if (!localStorage.getItem('handball-mega-spiel-world-1')) localStorage.setItem('handball-mega-spiel-world-1', JSON.stringify(w));
    if (c && !localStorage.getItem('handball-mega-spiel-career-1')) localStorage.setItem('handball-mega-spiel-career-1', JSON.stringify(c));
  }, [world, careers]);
  await page.goto(`/?seed=5&half=${half}&quality=low&replay=0&welcome=0&${query}`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
}
/** The league on the table or on the list of top scorers: one tap opens the choice, one tap chooses. */
async function pickLeague(screen, n) {
  await expect(screen.locator('[data-league]').first()).toBeHidden();
  await screen.locator('[data-leagues]').tap();
  await screen.locator(`[data-league="${n}"]`).tap();
  await expect(screen.locator('[data-league]').first()).toBeHidden();
  await expect(screen.locator('[data-leagues]')).toHaveText(`${n}. Liga`);
}
const openSaves = (page) => page.locator('[data-screen=menu] [data-act=career]').tap();
/** From the saves to the table of a new career. */
async function create(page, slot, team, league = 1) {
  await page.locator(`[data-slot="${slot}"] [data-do=create]`).tap();
  if (league > 1) await page.locator(`[data-from="${league}"]`).tap();
  if (team) await page.locator(`[data-club=${team}]`).tap();
  await page.locator('[data-page=team] [data-do=next]').tap();
  await expect(page.locator('[data-page=season]')).toBeVisible();
  await page.waitForTimeout(400); // a double tap must not start the career
  await page.locator('[data-screen=careerPick] [data-do=create]').tap();
  await expect(page.locator('[data-screen=careerTable]')).toBeVisible();
}
async function kickOff(page) {
  await page.evaluate(() => __game.manual(true));
  await page.locator('[data-do=play]').tap();
  expect(await mode(page)).toBe('match');
}
/** Plays the running match to the end, with about this score. -> the real one */
const finish = (page, score) => page.evaluate((goals) => {
  const g = __game;
  for (let i = 0; i < 300 && g.mode !== 'end'; i++) {
    if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click();
    g.state.score.splice(0, 2, ...goals); g.run(1);
  }
  return [g.mode, ...g.state.score];
}, score);

test('a whole season from the first tap to the next season, and the world trip stays as it was', async ({ page }) => {
  await open(page);
  const before = [await stored(page), await scene(page)];
  expect(before[1]).toEqual(['usa', 'usa', 'own', 'usa']);
  await openSaves(page);
  await create(page, 0);
  const table = page.locator('[data-screen=careerTable]'), heading = table.locator('.top h3');
  await expect(heading).toHaveText('3. Liga'); // nobody has earned a place yet
  await expect(table.locator('.me i')).toHaveText('');
  const LOST = 3; // one defeat, but not against the strongest rival: with this seed they would be first then
  for (let day = 1; day <= 9; day++) {
    const next = await page.evaluate(() => { const { season, team } = __game.career, d = season.plan[season.results.length], i = season.lists[2].indexOf(team), m = d.find((x) => x.includes(i)); return { home: m[0] === i, opponent: season.lists[2][m[0] === i ? m[1] : m[0]], stadium: __game.view.stadium, fans: __game.career.fans }; });
    await kickOff(page);
    const hall = next.home ? 'own' : next.opponent;
    expect(await scene(page)).toEqual(['usa', hall, 'own', next.opponent]);
    expect(next.stadium).toMatchObject({ id: hall, size: 1 }); // it was there before the kick-off, and it is small in league 3
    if (next.home) expect(next.stadium.fill).toBe(next.fans);
    const [end, us, them] = await finish(page, day === LOST ? [5, 9] : [15, 4]);
    expect(end).toBe('end');
    // stored at once: a child who closes the game now loses nothing
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('handball-mega-spiel-career-1')).slots[0].season.results);
    expect(saved.length).toBe(day);
    expect(saved[day - 1][2]).toContainEqual(next.home ? [us, them] : [them, us]);
    const card = page.locator('[data-screen=end]');
    await expect(card.locator('button:visible')).toHaveText(['Zur Tabelle']);
    await expect(card.locator('[data-r=stars]')).toBeHidden();
    await expect(card.locator('[data-r=text]')).toHaveText(day === LOST ? 'Das nächste Spiel packst du!' : '2 Punkte für dein Team!');
    await card.getByRole('button', { name: 'Zur Tabelle' }).tap();
    await expect(table.locator('.own')).toBeVisible(); // first the results, then the table
    await expect(table.locator('.top h3')).toHaveText(`Spieltag ${day}`);
    await table.locator('[data-view=table]').tap();
    await expect(table.locator('.me .num').first()).toHaveText(String(day));
    await expect(heading).toHaveText(/^Platz \d+$/);
  }
  await expect(heading).toHaveText('Platz 1');
  await expect(table.locator('[data-do=play]')).toBeHidden();
  await table.locator('[data-do=end]').tap();
  const season = page.locator('[data-screen=careerSeason]');
  await expect(season).toHaveAttribute('data-mood', 'up');
  await expect(season.locator('h2')).toHaveText('Aufstieg!');
  await season.locator('[data-length="10x1"]').tap();
  await season.locator('[data-do=next]').tap();
  await expect(table.locator('h2')).toHaveText('Saison 2');
  await expect(heading).toHaveText('2. Liga');
  await expect(table.locator('.next small')).toHaveText('Spieltag 1 von 9');
  expect(await page.evaluate(() => __game.career.history)).toMatchObject([{ season: 1, league: 3, place: 1, mark: 'up' }]);

  // back in the world trip everything is as before, and a match there does not count for the career
  await table.locator('[data-act=quit]').tap();
  expect(await mode(page)).toBe('menu');
  expect([await stored(page), await scene(page)]).toEqual(before);
  await expect(page.locator('.hms-versus [data-name="1"]')).toHaveText(await page.evaluate(() => __game.teams[1].name));
  const careers = await page.evaluate(() => localStorage.getItem('handball-mega-spiel-career-1'));
  await page.getByRole('button', { name: 'Spielen' }).tap();
  await page.getByRole('button', { name: 'Anpfiff!' }).tap();
  await finish(page, [15, 4]);
  await expect(page.locator('[data-screen=end] [data-r=stars]')).toBeVisible();
  await expect(page.locator('[data-screen=end] [data-act=table]')).toBeHidden();
  expect(await page.evaluate(() => __game.progress.stars.usa)).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('handball-mega-spiel-career-1'))).toBe(careers);
});

test('a league match is played in the stadium of the club, which grows after a promotion and fills with fans', async ({ page }) => {
  const career = playedCareers(9, 'kassel').slots[0]; // place 1 of league 3
  await open(page, { careers: { version: 1, slots: [{ ...career, fans: 0.5 }, null, null] } });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  const table = page.locator('[data-screen=careerTable]'), stadium = () => page.evaluate(() => __game.view.stadium), sizes = new Set();
  expect((await stadium()).size).toBe(1);
  await table.locator('[data-do=end]').tap();
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  expect(await page.evaluate(() => __game.career.fans)).toBe(0.6); // promotion
  for (let day = 1, home = 0; home < 2; day++) {
    const fans = await page.evaluate(() => __game.career.fans), here = await table.locator('.next .fans').isVisible(), now = await stadium();
    if (here) {
      home++;
      await expect(table.locator('.next .fans')).toContainText(`${Math.round(fans * 100)} %`);
      expect(now).toMatchObject({ id: 'kassel', size: 2, fill: fans });
    } else expect(now.id).not.toBe('kassel');
    sizes.add(now.size);
    await kickOff(page);
    await page.evaluate(() => __game.run(0.5));
    expect(await stadium()).toEqual(now);
    await finish(page, [15, 4]);
    await expect(page.locator('[data-screen=end] .fans')).toContainText('Neue Fans!');
    await page.locator('[data-screen=end] [data-act=table]').tap();
    expect(await page.evaluate(() => __game.career.fans)).toBe(Math.round((fans + 0.06) * 100) / 100);
  }
  expect([...sizes]).toEqual([2]);
});

test('a stopped match does not count, and a reload goes on exactly there', async ({ page }) => {
  await open(page);
  await openSaves(page);
  await create(page, 1, 'kassel');
  await kickOff(page);
  await finish(page, [8, 8]);
  await page.locator('[data-screen=end] [data-act=table]').tap();
  const career = () => page.evaluate(() => localStorage.getItem('handball-mega-spiel-career-1'));
  const saved = await career();
  const pause = page.locator('[data-screen=pause]');
  // leave it
  await kickOff(page);
  await page.evaluate(() => { __game.run(1); __game.state.score.splice(0, 2, 9, 1); });
  await page.locator('[data-act=pause]').tap();
  await expect(pause.locator('[data-act=quit]')).toBeHidden();
  await pause.getByRole('button', { name: 'Aufhören' }).tap();
  await expect(page.locator('[data-screen=careerTable] .top h3')).toHaveText(/^Platz/); // the table, without the results of a new matchday
  expect([await career(), await results(page)]).toEqual([saved, 1]);
  // play it again from the start
  await kickOff(page);
  await page.evaluate(() => { __game.run(1); __game.state.score.splice(0, 2, 9, 1); });
  const opponent = await page.evaluate(() => __game.teams[1].id);
  await page.locator('[data-act=pause]').tap();
  await pause.getByRole('button', { name: 'Neu starten' }).tap();
  expect(await page.evaluate(() => [__game.mode, ...__game.state.score, __game.teams[1].id])).toEqual(['match', 0, 0, opponent]);
  expect(await career()).toBe(saved);
  // close the game in the middle of the match
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  expect(await page.evaluate(() => __game.career)).toBe(null);
  await openSaves(page);
  await expect(page.locator('[data-slot="1"] .run b')).toHaveText('1/9');
  await page.locator('[data-slot="1"] [data-do=open]').tap();
  await expect(page.locator('[data-screen=careerTable] .next small')).toHaveText('Spieltag 2 von 9');
  expect(await career()).toBe(saved);
  await kickOff(page);
  expect(await page.evaluate(() => __game.teams.map((team) => team.id))).toEqual(['kassel', opponent]);
  await finish(page, [9, 4]);
  expect(await results(page)).toBe(2);
});

test('a club in English: the intro shows its city, the training works after it, and a save can be deleted', async ({ page }) => {
  await open(page, { query: 'scene=0' }); // with intro and coin toss
  await page.locator('[data-screen=menu] [data-v=en]').tap();
  const before = await scene(page);
  await openSaves(page);
  await create(page, 2, 'koeln', 3);
  await page.evaluate(() => __game.manual(true));
  const home = () => page.evaluate(() => { const { season, team } = __game.career, m = season.plan[season.results.length].find((x) => x.some((i) => season.lists[2][i] === team)); return season.lists[2][m[0]] === team; });
  const seen = new Set();
  for (let day = 1; day <= 2; day++) { // once at home, once away
    const here = await home(), city = await page.locator('.hms-ctable .who .city').textContent();
    seen.add(here);
    await page.getByRole('button', { name: 'Kick-off!' }).tap();
    expect(await mode(page)).toBe('intro');
    await page.evaluate(() => __game.run(1));
    const card = page.locator('.hms-lower.place');
    await expect(card.locator('b')).toHaveText(await page.evaluate(() => __game.view.stadium.name)); // the name of the stadium
    await expect(card).toContainText(here ? 'Cologne' : city);
    await expect(card.locator('span')).toHaveText(here ? /Home match$/ : /Away match$/);
    await page.locator('[data-act=skip]').tap();
    expect(await mode(page)).toBe('toss');
    await page.locator('[data-act=tossDone]').tap();
    await finish(page, [7, 7]);
    await expect(page.locator('[data-screen=end] [data-r=text]')).toHaveText('1 point for your team!');
    await page.getByRole('button', { name: 'To the table' }).tap();
  }
  expect([...seen].sort()).toEqual([false, true]);
  await page.locator('[data-screen=careerTable] [data-act=career]').tap();
  expect(await scene(page)).toEqual(before); // the saves belong to no career
  const box = page.locator('[data-slot="2"]');
  await box.locator('[data-do=ask]').tap();
  await box.locator('[data-do=keep]').tap();
  await box.locator('[data-do=ask]').tap();
  await box.locator('[data-do=remove]').tap();
  await expect(box.locator('[data-do=create]')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('handball-mega-spiel-career-1')).slots)).toEqual([null, null, null]);
  await page.locator('[data-screen=careerStart] [data-act=quit]').tap();
  await page.locator('[data-screen=menu] [data-act=school]').tap();
  await page.locator('[data-screen=school] .go').tap();
  expect(await page.evaluate(() => [__game.mode, !!__game.state.drill, __game.career])).toEqual(['match', true, null]);
});

test('"legend" in a save is only kept when the world trip has opened it, and a change is stored', async ({ page }) => {
  const save = { team: 'own', seed: 3, difficulty: 'legend', teams: 10, legs: 1 };
  await open(page, { careers: { version: 1, slots: [save, null, null] } });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  const level = page.locator('[data-screen=careerTable] .level');
  await expect(level).toContainText('Schwer');
  await expect(page.locator('[data-screen=careerTable] [data-v=legend]')).toBeHidden();
  await kickOff(page);
  await page.locator('[data-act=pause]').tap();
  await page.getByRole('button', { name: 'Aufhören' }).tap();
  await level.tap();
  await page.locator('[data-screen=careerTable] [data-v=normal]').tap();
  await expect(level).toContainText('Mittel');
  expect(await page.evaluate(() => [JSON.parse(localStorage.getItem('handball-mega-spiel-career-1')).slots[0].difficulty, document.querySelector('[data-screen=world] [data-act=difficulty][aria-checked=true]').dataset.v])).toEqual(['normal', 'easy']);
});

test('the long names of clubs fit into the intro and the coin toss on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await open(page, { query: 'scene=0' });
  await openSaves(page);
  await create(page, 0, 'berlin');
  await page.evaluate(() => { __game.manual(true); __game.teams[1].name = 'HC Gibtsgarnicht'; document.querySelectorAll('[data-name="1"]').forEach((n) => { n.textContent = 'HC Gibtsgarnicht'; }); }); // the longest pair
  await page.locator('[data-do=play]').tap();
  await page.evaluate(() => __game.run(5));
  const names = page.locator('[data-card=teams] [data-name]');
  await expect(names.first()).toBeVisible();
  for (const [inner, outer] of await names.evaluateAll((all) => all.map((n) => [n.scrollWidth, n.clientWidth]))) expect(inner).toBeLessThanOrEqual(outer);
  await page.locator('[data-act=skip]').tap();
  await page.evaluate(() => { document.querySelector('.hms-won').hidden = false; document.querySelector('.hms-won span').textContent = 'HC Gibtsgarnicht: Anwurf!'; document.querySelector('.hms-toss .hms-lower').hidden = false; });
  const boxes = await page.evaluate(() => ['.hms-won span', '[data-act=tossDone]', '.hms-toss .hms-lower'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.top, r.bottom, r.height]; }));
  expect(boxes[0][2]).toBeLessThan(40); // one line
  expect(boxes[0][1]).toBeLessThanOrEqual(boxes[2][0]);
  expect(boxes[0][1]).toBeLessThanOrEqual(boxes[1][0] + 12); // the button has a border that cannot be seen
});

test('the goals of the match reach the list of top scorers, one tap from the table', async ({ page }) => {
  await open(page, { half: 40 });
  await openSaves(page);
  await create(page, 0, 'kassel');
  const table = page.locator('[data-screen=careerTable]'), list = page.locator('[data-screen=careerScorers]');
  await table.locator('[data-do=scorers]').tap();
  await expect(list.locator('.none')).toBeVisible(); // nobody has played
  await list.locator('[data-do=back]').tap();
  await kickOff(page);
  const { state, score, goals } = await page.evaluate(() => { // the real goals, nobody changes the score here
    const g = __game, goals = [0, 1].map(() => Array(7).fill(0)), tell = g.view.event;
    g.view.event = (ev) => { if (ev.type === 'goal') goals[ev.team][ev.player % 7]++; tell(ev); };
    for (let i = 0; i < 400 && g.mode !== 'end'; i++) {
      if (g.mode === 'halftime') document.querySelector('[data-act=halftime]').click();
      if (g.state.aim || g.state.possession === 0) g.command({ type: 'shoot', z: 0.9, h: 0.9 });
      g.run(0.5);
    }
    g.view.event = tell;
    return { state: g.mode, score: [...g.state.score], goals };
  });
  expect(state).toBe('end');
  expect(score[0] + score[1]).toBeGreaterThan(0);
  expect(goals.map((team) => team.reduce((a, b) => a + b, 0))).toEqual(score);
  await page.locator('[data-screen=end] [data-act=table]').tap();
  const opponent = await page.evaluate(() => __game.teams.map((team) => team.players.map((p) => p.name)));
  const names = [];
  await table.locator('[data-do=scorers]').tap();
  for (const row of await list.locator('li.me').all()) names.push([await row.locator('u').first().textContent(), Number(await row.locator('b').textContent())]);
  expect(Object.fromEntries(names)).toEqual(Object.fromEntries(goals[0].map((n, i) => [opponent[0][i], n]).filter(([, n]) => n)));
  // the other leagues, and back: the table still waits with the results and then moves
  await pickLeague(list, 1);
  await expect(list.locator('li.me')).toHaveCount(0);
  await expect(list.locator('li').first()).toBeVisible();
  await list.locator('[data-do=back]').tap();
  await expect(table.locator('.own')).toBeVisible();
  await table.locator('[data-view=table]').tap();
  await expect(table.locator('.me .num').first()).toHaveText('1');
});

test('the way from the table to the top scorers and back: every league, the same table, the same button', async ({ page }) => {
  const careers = playedCareers(4), rows = (n) => topScorers(careers.slots[0], n).slice(0, 3).map((r) => String(r.goals));
  await open(page, { careers });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  const table = page.locator('[data-screen=careerTable]'), list = page.locator('[data-screen=careerScorers]');
  for (const n of [1, 2, 3]) {
    await pickLeague(table, n);
    const before = await table.locator('ol').innerText();
    await table.locator('[data-do=scorers]').tap();
    await expect(list.locator(`[data-league="${n}"]`)).toHaveAttribute('aria-checked', 'true'); // the league of the table
    await expect(list.locator('.top h3')).toHaveText(`${n}. Liga`);
    expect((await list.locator('li b').allTextContents()).slice(0, 3)).toEqual(rows(n));
    await pickLeague(list, n % 3 + 1); // another one does not change the table
    await list.locator('[data-do=back]').tap();
    await expect(table.locator('[data-do=scorers]')).toBeFocused();
    await expect(table.locator(`[data-league="${n}"]`)).toHaveAttribute('aria-checked', 'true');
    expect(await table.locator('ol').innerText()).toBe(before);
  }
});

test('the longest names of clubs fit into the results on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await open(page, { careers: playedCareers(1) });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  const table = page.locator('[data-screen=careerTable]');
  await table.locator('[data-view=results]').tap();
  // every long name on both sides and beside the widest result. Parts of pixels count, because the browser then cuts the last letters
  const names = CLUBS.map((c) => c.name).filter((name) => name.length > 13);
  const cut = await table.locator('.game:not(.own)').first().evaluate((row, all) => {
    row.querySelector('b').textContent = '12 : 10';
    return all.filter((name) => [...row.querySelectorAll('.tm')].some((side) => {
      const u = side.querySelector('u'), text = document.createRange();
      side.classList.add('full'); u.textContent = name; text.selectNodeContents(u);
      return text.getBoundingClientRect().width > u.getBoundingClientRect().width + 0.05;
    }));
  }, names);
  expect(names.length).toBeGreaterThan(5);
  expect(cut).toEqual([]);
});

test('the choice of the league is small, opens from the own league, and works with the keyboard', async ({ page }) => {
  await open(page, { careers: playedCareers(3) });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  const table = page.locator('[data-screen=careerTable]'), list = page.locator('[data-screen=careerScorers]');
  for (const screen of [table, list]) {
    const now = screen.locator('[data-leagues]'), all = screen.locator('.hms-cleague [role=radiogroup]');
    await expect(now).toHaveAccessibleName('3. Liga, deine Liga. Welche Liga?');
    for (const [width, height] of [[844, 390], [568, 320]]) { // open it is inside of the picture, and every button is large enough
      await page.setViewportSize({ width, height });
      await now.tap();
      await expect(now).toHaveAttribute('aria-expanded', 'true');
      for (const b of await all.locator('button').all()) { const r = await b.boundingBox(); expect(r.x >= 0 && r.x + r.width <= width && r.height >= 48 && r.width >= 48, `${width}`).toBe(true); }
      await screen.locator('.list').tap({ position: { x: 20, y: 120 } }); // a tap beside it closes it
      await expect(all).toBeHidden();
    }
    await now.focus();
    await page.keyboard.press('Enter');
    await expect(screen.locator('[data-league="3"]')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(screen.locator('.top h3')).toHaveText('2. Liga');
    await expect(all).toBeVisible(); // the arrow keys may try several
    await page.keyboard.press('Enter');
    await expect(all).toBeHidden();
    await expect(now).toBeFocused();
    await expect(now).toHaveAccessibleName('2. Liga. Welche Liga?');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(all).toBeHidden();
    await expect(now).toBeFocused();
    if (screen === table) await table.locator('[data-do=scorers]').tap();
  }
});

test('the results and the climb in the table are not shown again after a look at the top scorers', async ({ page }) => {
  await open(page, { careers: playedCareers(3) });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  await kickOff(page);
  await finish(page, [15, 4]);
  await page.locator('[data-screen=end] [data-act=table]').tap();
  const table = page.locator('[data-screen=careerTable]');
  const look = async () => { await table.locator('[data-do=scorers]').tap(); await page.locator('[data-screen=careerScorers] [data-do=back]').tap(); };
  const moving = () => table.locator('.list').evaluate((n) => n.getAnimations({ subtree: true }).filter((a) => a.animationName?.startsWith('hms-ctable')).length);
  await expect(table.locator('ol')).toHaveClass(/fresh/);
  await look();
  await expect(table.locator('.own')).toBeVisible();
  expect(await moving()).toBe(0);
  await table.locator('[data-view=table]').tap();
  await expect(table.locator('ol')).toHaveClass(/climbing/); // this one has not been shown yet
  await look();
  await expect(table.locator('.me')).toBeVisible();
  expect(await moving()).toBe(0);
});

test('a new season: resting clubs come back in every league, others rest, and the top scorers start again', async ({ page }) => {
  const careers = playedCareers(9), { rest, back } = seasonEnd(careers.slots[0]);
  await open(page, { careers });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  const table = page.locator('[data-screen=careerTable]');
  await table.locator('[data-do=end]').tap();
  await page.locator('[data-screen=careerSeason] [data-do=next]').tap();
  await expect(table.locator('h2')).toHaveText('Saison 2');
  for (const n of [1, 2, 3]) {
    await pickLeague(table, n);
    await expect(table.locator('li.row')).toHaveCount(10);
    const names = await table.locator('li.row u').allTextContents();
    for (const id of back[n]) expect(names).toContain(clubOf(id).name);
    for (const id of rest[n]) expect(names).not.toContain(clubOf(id).name);
  }
  await table.locator('[data-do=scorers]').tap();
  await expect(page.locator('[data-screen=careerScorers] .none')).toBeVisible();
});

test('a save of version 5.5 opens and goes on', async ({ page }) => {
  await open(page, { careers: JSON.parse(readFileSync(new URL('../unit/fixtures/careers-5.5.json', import.meta.url), 'utf8')) });
  await openSaves(page);
  await page.locator('[data-slot="0"] [data-do=open]').tap();
  await page.locator('[data-do=scorers]').tap();
  await expect(page.locator('[data-screen=careerScorers] .none')).toBeVisible();
  await page.locator('[data-screen=careerScorers] [data-do=back]').tap();
  await kickOff(page);
  await finish(page, [9, 4]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('handball-mega-spiel-career-1')).slots[0].season.scorers.map(Boolean))).toEqual([false, false, false, false, true]);
});

test('the head of the table fits on every phone', async ({ page }) => {
  for (const [width, height, notch] of [[568, 320, 14], [667, 375, 14], [812, 375, 50], [844, 390, 50], [932, 430, 59]]) {
    await page.setViewportSize({ width, height });
    await open(page, { careers: { slots: [{ team: 'own', season: { nr: 12 } }] } });
    await page.evaluate((n) => { for (const side of ['--sl', '--sr']) document.querySelector('.hms').style.setProperty(side, `${n}px`); }, notch);
    await openSaves(page);
    await page.locator('[data-slot="0"] [data-do=open]').tap();
    const head = page.locator('[data-screen=careerTable] header');
    await expect(head).toBeVisible();
    expect(await head.evaluate((n) => n.scrollWidth - n.clientWidth), `${width}`).toBeLessThanOrEqual(0);
  }
});

/** A career after some matchdays, as it is stored on the device. */
function playedCareers(days, team = 'own') {
  let career = createCareer({ team, teams: 10, legs: 1, difficulty: 'easy', seed: 4 });
  for (let day = 0; day < days && !isOver(career); day++) career = recordMatchday(career, [12, 6]);
  return putCareer({ version: 1, slots: [null, null, null] }, 0, career);
}

test('the own match shows the child first, at home and away, with the same result as the end card', async ({ page }) => {
  await open(page);
  await openSaves(page);
  await create(page, 0);
  const seen = new Set(), table = page.locator('[data-screen=careerTable]');
  for (let day = 1; day <= 2; day++) { // once at home, once away
    const { home, names } = await page.evaluate(() => { const { season, team } = __game.career; return { home: season.plan[season.results.length].some((m) => season.lists[2][m[0]] === team), names: __game.teams.map((x) => x.name) }; });
    seen.add(home);
    await kickOff(page);
    const [, us, them] = await finish(page, [15, 4]);
    await expect(page.locator('[data-screen=end] [data-r=score]')).toHaveText(`${us} : ${them}`);
    await page.locator('[data-screen=end] [data-act=table]').tap();
    await table.locator('[data-view=results]').tap(); // they stay
    const card = table.locator('.own');
    await expect(card.locator('b')).toHaveText(`${us} : ${them}`);
    await expect(card.locator('u')).toHaveText(names);
    await expect(card.locator('b svg')).toBeVisible();
    await expect(card.locator('.sr')).toHaveText(`${home ? 'Heimspiel' : 'Auswärtsspiel'}. ${names[0]} gegen ${names[1]}: ${us} zu ${them}`);
    await expect(table.locator('.game:not(.own) svg')).toHaveCount(8); // only the crests of the other matches
  }
  expect([...seen].sort()).toEqual([false, true]);
});

test('the end of the season has a way back to the saves and to the menu, and nothing is lost', async ({ page }) => {
  await open(page, { careers: playedCareers(9) });
  const before = await scene(page), season = page.locator('[data-screen=careerSeason]'), table = page.locator('[data-screen=careerTable]');
  const saved = () => page.evaluate(() => localStorage.getItem('handball-mega-spiel-career-1')), was = await saved();
  const toSeason = async () => {
    await page.locator('[data-slot="0"] [data-do=open]').tap();
    await table.locator('[data-do=end]').tap();
    await expect(season.locator('h2')).toHaveText('Aufstieg!');
  };
  await openSaves(page);
  await toSeason();
  // the two buttons cover nothing, also with a long title
  await season.locator('.nr').evaluate((n) => { n.textContent = 'Saison 88 ist vorbei'; });
  for (const [width, height] of [[844, 390], [667, 375], [568, 320]]) {
    await page.setViewportSize({ width, height });
    const boxes = await season.evaluate((node) => {
      const text = document.createRange(); text.selectNodeContents(node.querySelector('.nr'));
      return [...node.querySelectorAll('.round'), text, node.querySelector('.news'), node.querySelector('.badge')].map((n) => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
    });
    for (const [i, [l, t, r, b]] of boxes.slice(0, 2).entries()) {
      expect(l >= 0 && t >= 0 && r - l >= 48 && b - t >= 48, `${width}: button ${i}`).toBe(true);
      for (const [j, [l2, t2, r2, b2]] of boxes.entries()) if (j !== i) expect(l < r2 && l2 < r && t < b2 && t2 < b, `${width}: button ${i} and part ${j}`).toBe(false);
    }
  }
  await season.getByRole('button', { name: 'Zurück' }).tap();
  await expect(page.locator('[data-screen=careerStart]')).toBeVisible();
  expect(await scene(page)).toEqual(before);
  await toSeason();
  await season.getByRole('button', { name: 'Menü' }).tap();
  expect(await mode(page)).toBe('menu');
  expect([await saved(), await scene(page)]).toEqual([was, before]);
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await openSaves(page);
  await toSeason();
  await season.locator('[data-do=next]').tap();
  await expect(table.locator('.top h3')).toHaveText('2. Liga');
  expect(await page.evaluate(() => [__game.career.season.nr, __game.career.season.results.length])).toEqual([2, 0]);
});

test.describe('the question for new players', () => {
  const fresh = async (page, careers) => {
    if (careers) await page.addInitScript((c) => localStorage.setItem('handball-mega-spiel-career-1', JSON.stringify(c)), careers);
    await page.goto('/?seed=5&half=2&quality=low&replay=0&intro=0');
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  };
  const play = (page) => page.getByRole('button', { name: 'Spielen', exact: true }).tap();

  test('comes once, also when the first tap is the career', async ({ page }) => {
    await fresh(page);
    await openSaves(page);
    await expect(page.getByText('Neu hier?')).toBeVisible();
    await page.getByRole('button', { name: 'Gleich spielen' }).tap();
    await expect(page.locator('[data-screen=careerStart]')).toBeVisible();
    expect(await mode(page)).toBe('career');
    await page.locator('[data-screen=careerStart] [data-act=quit]').tap();
    await play(page);
    expect(await mode(page)).toBe('world');
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    await openSaves(page);
    expect(await mode(page)).toBe('career');
  });

  test('leads through the training to the career', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await fresh(page);
    await openSaves(page);
    await page.getByRole('button', { name: 'Zeig es mir!' }).tap();
    await page.getByRole('button', { name: 'Los!' }).tap();
    for (let n = 1; n <= 7; n++) { // the training itself is tested in game.spec.js
      expect(await mode(page)).toBe('match');
      await page.evaluate(() => { const g = __game; g.manual(true); g.state.phase = 'end'; g.run(0.1); });
      expect(await page.evaluate(() => [__game.mode, Object.keys(__game.school.stars).length])).toEqual(['end', n]);
      if (n < 7) await page.locator('[data-screen=lesson] [data-r=next]').tap();
    }
    await expect(page.getByText('Auf in die Liga!')).toBeVisible();
    await expect(page.locator('[data-screen=lesson] .go:visible')).toHaveText(['Zur Karriere']);
    await page.getByRole('button', { name: 'Zur Karriere' }).tap();
    await expect(page.locator('[data-screen=careerStart]')).toBeVisible();
    // from the menu the training leads to the world trip, as always
    await page.locator('[data-screen=careerStart] [data-act=quit]').tap();
    await page.locator('[data-screen=menu] [data-act=school]').tap();
    await page.locator('.hms-school [data-v=match]').tap();
    await page.evaluate(() => { const g = __game; g.manual(true); g.state.phase = 'end'; g.run(0.1); });
    await expect(page.locator('[data-screen=lesson] .go:visible')).toHaveText(['Zur Weltreise']);
  });

  test('does not come after a match of the career', async ({ page }) => {
    await fresh(page, playedCareers(1));
    await play(page);
    expect(await mode(page)).toBe('world');
  });
});
