// The fans, and the stadium in which the child plays next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EURO_CLUBS, euroClubOf } from '../../src/shared/euro-clubs.js';
import { cupRound, finalCity } from '../../src/shared/euro.js';
import { euroLevelIn } from '../../src/shared/euro-sim.js';
import { afterMatch, afterSeason, FANS, fillOf } from '../../src/shared/league-fans.js';
import { arenaOf, bestScorer, cleanCareers, createCareer, isOver, leagueOf, nextMatch, nextSeason, pairing, recordMatch, recordMatchday, scorersOf, table, topScorers } from '../../src/shared/league.js';
import { careerIn, playUntil } from '../../dev/ui/states.js';

const create = (o = {}) => createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 7, ...o });
const copy = (v) => JSON.parse(JSON.stringify(v));
const clean = (career) => cleanCareers({ slots: [copy(career)] }).slots[0];
const WIN = [14, 5], LOSE = [5, 14];

test('wins bring fans, defeats cost a few, and there are limits', () => {
  assert.deepEqual(['win', 'draw', 'loss'].map((r) => afterMatch(0.5, r)), [0.56, 0.51, 0.47]);
  assert.deepEqual(['champion', 'up', 'down', 'stay'].map((m) => afterSeason(0.5, m)), [0.5, 0.6, 0.4, 0.5]);
  assert.deepEqual([afterMatch(0.98, 'win'), afterMatch(0.16, 'loss'), afterSeason(0.95, 'up'), afterSeason(0.2, 'down')], [1, 0.15, 1, 0.15]);
  const full = (results) => results.reduce(afterMatch, FANS.start);
  assert.ok(full(Array(8).fill('win')) > 0.8, 'a great short season fills the stadium');
  assert.ok(full(Array.from({ length: 17 }, (_, i) => (i % 3 ? 'loss' : 'win'))) >= FANS.start, 'who wins every third match does not lose its fans');
  assert.equal(full(Array(34).fill('loss')), FANS.least);
});

test('a career keeps its fans: after matches, in the Eurotops and from season to season', () => {
  let c = create();
  assert.equal(c.fans, 0.35);
  c = recordMatchday(c, WIN); assert.equal(c.fans, 0.41);
  c = recordMatchday(c, [7, 7]); assert.equal(c.fans, 0.42);
  c = recordMatchday(c, LOSE); assert.equal(c.fans, 0.39);
  assert.equal(clean(c).fans, 0.39);
  c = playUntil(c, isOver);
  assert.equal(nextSeason(c).fans, Math.min(1, Math.round((c.fans + 0.1) * 100) / 100), 'promotion');
  // a shoot-out is a win or a defeat, no draw
  const quarter = { ...careerIn('quarter'), fans: 0.5 };
  assert.equal(recordMatch(quarter, { score: [9, 9], shootout: [4, 3] }).fans, 0.56);
  assert.equal(recordMatch(quarter, { score: [9, 9], shootout: [3, 4] }).fans, 0.47);
  const group = { ...careerIn('next'), fans: 0.5 };
  assert.equal(recordMatch(group, { score: [9, 9] }).fans, 0.51);
});

test('a save without fans gets what its seasons would have brought', () => {
  for (const version of ['5.5', '5.6']) {
    const saves = cleanCareers(JSON.parse(readFileSync(new URL(`./fixtures/careers-${version}.json`, import.meta.url), 'utf8')));
    for (const c of saves.slots.filter(Boolean)) assert.ok(c.fans >= FANS.least && c.fans <= FANS.most, version);
    assert.deepEqual(cleanCareers(copy(saves)), saves);
  }
  const played = playUntil(nextSeason(playUntil(create(), isOver, () => LOSE)), (c) => c.season.results.length === 3);
  const { fans, ...old } = played;
  assert.equal(clean(old).fans, 0.53); // start, no change of the league, three wins
  for (const bad of [null, 'x', -1, 2, NaN, {}]) assert.equal(clean({ ...played, fans: bad }).fans, 0.53);
  assert.ok(fans > 0);
});

test('a match of the league: the stadium of the home team, as big as the league, and fuller for a good team', () => {
  for (const team of ['own', 'kassel']) for (const teams of [10, 18]) {
    let c = create({ team, teams }), seen = new Set();
    for (let day = 0; day < 2 * (teams - 1); day++) {
      if (isOver(c)) c = nextSeason(c);
      const arena = arenaOf(c), { home } = pairing(c);
      if (nextMatch(c).competition === 'league') {
        assert.deepEqual([arena.id, arena.league, arena.neutral], [home, leagueOf(c), false]);
        const rows = table(c), place = rows.find((r) => r.id === home).place;
        assert.equal(arena.fill, home === team ? c.fans : fillOf(place, rows.length, leagueOf(c)));
      }
      assert.ok(arena.fill >= 0.15 && arena.fill <= 1);
      seen.add(arena.league);
      c = recordMatch(c, { score: WIN });
    }
    assert.deepEqual([...seen].sort(), [2, 3], 'the stadiums grow after a promotion');
  }
  const fills = [1, 2, 3].map((league) => [fillOf(1, 18, league), fillOf(18, 18, league)]);
  for (const [first, last] of fills) assert.ok(first > last && first <= 0.95 && last >= 0.44);
  assert.ok(fills[0][0] > fills[1][0] && fills[1][1] > fills[2][1]);
});

test('the Eurotops are played in big stadiums, and the final where nobody is at home', () => {
  let c = careerIn('draw'), places = new Set();
  for (; !isOver(c); c = recordMatch(c, { score: WIN })) {
    const next = nextMatch(c), arena = arenaOf(c);
    assert.equal(arena.league, 1);
    if (next.competition !== 'euro') continue;
    places.add(next.stage);
    if (!next.neutral) { assert.equal(arena.id, next.home ? 'own' : next.opponent); continue; }
    assert.deepEqual([arena.neutral, arena.fill], [true, 1]);
    assert.ok(euroClubOf(arena.id) && arena.id !== next.opponent);
  }
  assert.deepEqual([...places], ['group', 'quarter', 'semi', 'final']);
  assert.ok(arenaOf(c).id, 'also after the season');
});

test('the final is in another city every season', () => {
  const cup = careerIn('final').season.euro, [{ home, away }] = cupRound(cup, 6), cities = Array.from({ length: 28 }, (_, i) => finalCity(cup, 4000000000 + i));
  assert.ok(cities.every((id) => euroClubOf(id) && id !== home && id !== away));
  cities.forEach((id, i) => assert.ok(!i || id !== cities[i - 1]));
  assert.ok(new Set(cities).size >= EURO_CLUBS.length - 2);
  assert.equal(finalCity(careerIn('quarter').season.euro, 3), null, 'nobody knows the finalists yet');
});

test('the European teams have other good years in every career', () => {
  let other = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const c = careerIn('next', { seed }), { opponent, level } = nextMatch(c);
    assert.equal(level, euroLevelIn(opponent, { seed: c.seed, nr: 4 }));
    if (level !== euroLevelIn(opponent, { seed: c.seed, nr: 1 })) other++;
  }
  assert.ok(other > 0);
});

test('the best scorer of every season stays in the history', () => {
  let c = create();
  assert.equal(bestScorer(c), null);
  c = recordMatchday(c, [9, 5], [[0, 1, 0, 6, 0, 0, 2], [0, 5, 0, 0, 0, 0, 0]]);
  assert.deepEqual(bestScorer(c), { player: 3, goals: 6 });
  c = playUntil(c, isOver);
  const best = bestScorer(c), mine = topScorers(c).filter((r) => r.mine);
  assert.equal(best.goals, Math.max(...mine.map((r) => r.goals)));
  assert.ok(scorersOf(c, 1));
  c = nextSeason(c);
  assert.deepEqual(c.history[0].best, best);
  assert.deepEqual(clean(c), c);
  for (const bad of [null, 5, {}, { player: 7, goals: 3 }, { player: 1, goals: 0 }, { player: 1.5, goals: 2 }]) {
    const raw = copy(c); raw.history[0].best = bad;
    const [h] = clean(raw).history;
    assert.ok(!('best' in h) && h.season === 1, 'a broken one costs only itself');
  }
});
