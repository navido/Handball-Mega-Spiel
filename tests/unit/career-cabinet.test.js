// The trophy cabinet (src/ui/career/cabinet.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { careerIn, playUntil } from '../../dev/ui/states.js';
import { createCareer, nextSeason } from '../../src/shared/league.js';
import { getLanguage, setLanguage } from '../../src/shared/i18n.js';
import { bestPlace, cabinetCss, cabinetHtml, prizeText, recordOf, shelvesOf, trophiesOf, widest } from '../../src/ui/career/cabinet.js';

const fresh = createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 5 });
const after = (...seasons) => ({ ...fresh, history: seasons.map(([league, place, mark, stage], i) => ({ season: i + 1, league, place, mark, teams: 10, legs: 1, difficulty: 'easy', ...(stage !== undefined && { euro: { winner: stage === 'winner' ? 'own' : 'paris', stage } }) })), season: { ...fresh.season, nr: seasons.length + 1 } });
const short = (career) => trophiesOf(career).map(({ season, kind, league }) => `${season} ${kind}${league ? ` ${league}` : ''}`);

test('the prizes of a history: cups, titles and promotions, the newest and the greatest first', () => {
  assert.deepEqual(short(fresh), []);
  assert.deepEqual(short(after([3, 1, 'up'], [2, 2, 'up'], [1, 1, 'champion', null], [1, 1, 'champion', 'winner'])),
    ['4 euro', '4 league 1', '3 league 1', '2 up 1', '1 title 3', '1 up 2']);
  assert.deepEqual(short(after([2, 1, 'up', null])), ['1 title 2', '1 up 1']);
});

test('going down, staying and a lost final are no prizes', () => {
  assert.deepEqual(short(after([3, 5, 'stay'], [2, 9, 'down'], [1, 2, 'stay', 'final'], [1, 3, 'stay', null])), []);
});

test('a prize is there as soon as it is won, and stays when the next season starts', () => {
  const won = careerIn('won'), over = playUntil(won, () => false);
  assert.deepEqual(short(careerIn('watch')), []);
  assert.deepEqual(short(won), ['4 euro', '3 league 1', '2 title 2', '2 up 1', '1 title 3', '1 up 2']);
  assert.deepEqual(short(over).slice(0, 2), ['4 euro', '4 league 1']);
  assert.deepEqual(trophiesOf(over), trophiesOf(nextSeason(over)));
  assert.equal(trophiesOf(careerIn('years')).filter((x) => x.kind === 'euro').length, 2);
});

test('a season without the Eurotops (an old save) does no harm', () => {
  assert.deepEqual(short({ ...after([3, 2, 'up']), season: { ...fresh.season, nr: 2, euro: null } }), ['1 up 2']);
});

test('empty shelves show what can be won, and no prize is missing on them', () => {
  const empty = shelvesOf([]);
  assert.deepEqual(empty.map((s) => [s.kind, s.empty]), [['euro', [0]], ['title', [2, 3]], ['league', [0]], ['up', [0]]]);
  const some = shelvesOf(trophiesOf(after([3, 1, 'up'], [2, 2, 'up'])));
  assert.deepEqual(some.map((s) => [s.prizes.length, s.empty]), [[0, [0]], [1, [2]], [0, [0]], [2, []]]);
  assert.ok(some.every((s) => !s.dense));
});

test('fifty seasons: every prize has its place, in rows of small ones', () => {
  const all = trophiesOf(after([3, 1, 'up'], [2, 1, 'up'], ...Array(48).fill([1, 1, 'champion', 'winner']))), shelves = shelvesOf(all);
  assert.deepEqual(shelves.map((s) => [s.kind, s.prizes.length, s.dense]), [['euro', 48, true], ['title', 2, false], ['league', 48, true], ['up', 2, false]]);
  assert.equal(shelves.reduce((sum, s) => sum + s.prizes.length, 0), all.length);
  assert.ok(shelves[0].prizes.every((x, i, list) => !i || x.season < list[i - 1].season), 'the newest first');
  // three cups of one league leave no room for an outline
  assert.deepEqual(shelvesOf(Array(3).fill({ season: 1, kind: 'title', league: 2 }))[1].empty, []);
});

test('the best place: a higher league counts more, then the place', () => {
  assert.equal(bestPlace(fresh), null);
  assert.deepEqual(bestPlace(after([3, 1, 'up'], [2, 9, 'down'], [3, 1, 'up'], [2, 4, 'stay'])), { league: 2, place: 4 });
  assert.deepEqual(bestPlace(playUntil(fresh, () => false)), { league: 3, place: 1 }, 'a season that is just over counts');
});

test('the goal record: the best season of one player, the running one counts too, old seasons know none', () => {
  const with_ = (...bests) => ({ ...fresh, history: bests.map((best, i) => ({ season: i + 1, league: 3, place: 4, mark: 'stay', ...(best && { best: { player: best[0], goals: best[1] } }) })) });
  assert.equal(recordOf(fresh), null);
  assert.equal(recordOf(with_(null, null)), null);
  assert.deepEqual(recordOf(with_([3, 12], null, [2, 20], [1, 20])), { season: 3, player: 2, goals: 20 });
  const run = playUntil(fresh, (c) => c.season.results.length === 5), { season, goals } = recordOf(run);
  assert.ok(season === 1 && goals > 5);
  assert.equal(recordOf({ ...with_([6, 99]), season: run.season }).goals, 99);
});

test('a screen reader hears one sentence for each prize', () => {
  const old = getLanguage();
  setLanguage('de');
  assert.deepEqual(trophiesOf(after([3, 1, 'up'], [1, 1, 'champion', 'winner'])).map(prizeText), [
    'Saison 2: Du hast die Eurotops gewonnen.', 'Saison 2: Du bist Deutscher Meister.', 'Saison 1: Du bist Erster in der 3. Liga.', 'Saison 1: Aufstieg in die 2. Liga.']);
  setLanguage('en');
  assert.deepEqual([{ season: 2, kind: 'title', league: 2 }, { season: 3, kind: 'up', league: 1 }].map(prizeText), ['Season 2: You came first in league 2.', 'Season 3: Promoted to League 1.']);
  setLanguage(old);
});

test('the longest word of a name decides how large it is', () => {
  assert.ok(widest('Heinzelmännchen') > widest('Hauptstadt Hunde'));
  assert.equal(widest('Grün-Weiß'), widest('Grün Weiß'));
  assert.ok(widest('A') > 0);
});

test('the way back is the main button, and the screen keeps to the rules of the career screens', () => {
  assert.equal(cabinetHtml.match(/class="go"/g).length, 1);
  assert.match(cabinetHtml, /class="go" data-do="back"/);
  assert.match(cabinetHtml, /data-screen="careerCabinet"/);
  assert.doesNotMatch(cabinetHtml, /data-act|NaN|undefined/);
  for (const [, name] of cabinetCss.matchAll(/@keyframes ([\w-]+)/g)) assert.match(name, /^hms-ccabinet[A-Z]\w+$/);
  const rules = cabinetCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^}]*\}/g)) for (const s of selectors.split(',')) assert.match(s.trim(), /^\.hms-ccabinet/, s);
});
