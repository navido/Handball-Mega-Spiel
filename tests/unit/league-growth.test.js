// The contract of league-growth.js. What happens over many seasons is measured here as well.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUBS, LEAGUE_LEVELS } from '../../src/shared/clubs.js';
import { grow } from '../../src/shared/league-growth.js';
import { createCareer, isOver, leagueOf, LEAGUES, LENGTHS, levelOf, matchday, matchdays, nextMatch, nextSeason, recordMatchday, table } from '../../src/shared/league.js';
import { simulate } from '../../src/shared/league-sim.js';
import { createRng } from '../../src/shared/rng.js';

test('every club gets a strength, and the old ones stay untouched', () => {
  const clubs = Object.fromEntries(CLUBS.map((c) => [c.id, { strength: c.strength }])), old = structuredClone(clubs);
  const before = [1, 2, 3].map((l) => CLUBS.filter((c) => c.league === l).map((c) => c.id)), after = structuredClone(before);
  for (const l of [0, 1]) { const down = after[l].splice(-2), up = after[l + 1].splice(0, 2); after[l].push(...up); after[l + 1].unshift(...down); }
  const play = () => grow({ clubs, order: before.map((list) => list.slice(0, 10)), before, after, team: 'rostock', rng: createRng(4) }), grown = play();
  assert.ok(Object.entries(grown).every(([id, s]) => id in clubs && Number.isFinite(s)));
  assert.deepEqual(clubs, old);
  assert.deepEqual(play(), grown); // the same seed, the same strengths
});

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const share = (list, check) => list.filter(check).length / list.length;
const between = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}, expected ${low} to ${high}`);
const SEASONS = 20;

// What nextSeason() did before there was development: who changes the league only moves to the edge of the new one.
const frozen = (old, next) => ({ ...next, clubs: Object.fromEntries(Object.entries(old.clubs).map(([id, { strength }]) => {
  const [low, high] = LEAGUE_LEVELS[leagueOf(next, id)];
  return [id, { strength: Math.min(high, Math.max(low, strength)) }];
})) });

// A whole career. The child plays like a team from the middle, or always with the same score.
// -> one entry for each season: { champion, league: { id: 1..3 }, strong: [ids of league 1, the strongest first], best, weak: [3 x bool], levels, matches }
function play({ teams, legs }, seed, { score = null, grows = true } = {}) {
  const rng = createRng(seed + 5000), years = [];
  let c = createCareer({ team: 'own', teams, legs, difficulty: 'normal', seed: seed * 977 });
  for (let y = 0; y < SEASONS; y++) {
    const mine = leagueOf(c), [low, high] = LEAGUE_LEVELS[mine];
    const levels = c.season.lists[mine - 1].filter((id) => id !== 'own').map((id) => (levelOf(c, id) - low) / (high - low));
    while (!isOver(c)) {
      const { level, home } = nextMatch(c), me = levelOf(c, c.team), [h, a] = simulate({ home: home ? me : level, away: home ? level : me, rng, league: 3 });
      c = recordMatchday(c, score || (home ? [h, a] : [a, h]));
    }
    const ranks = LEAGUES.map((l) => { const all = table(c, l).map((r) => levelOf(c, r.id)); return all.filter((n) => n > all[0]).length; });
    const matches = LEAGUES.flatMap((l) => Array.from({ length: matchdays(c) }, (_, d) => matchday(c, d + 1, l)).flat()).filter((m) => !m.mine).map((m) => m.goals);
    years.push({
      champion: table(c, 1)[0].id, league: Object.fromEntries(c.leagues.flatMap((list, l) => list.map((id) => [id, l + 1]))),
      strong: c.season.lists[0].filter((id) => id !== 'own').sort((a, b) => levelOf(c, b) - levelOf(c, a)), ranks, levels, matches,
    });
    const next = nextSeason(c);
    c = grows ? next : frozen(c, next);
  }
  return years;
}
const many = (length, count, options) => Array.from({ length: count }, (_, i) => play(length, i + 1, options));
const titles = (years) => { const n = {}; for (const { champion } of years) n[champion] = (n[champion] || 0) + 1; return Object.values(n); };
const COUNT = { '10x1': 20, '18x1': 8, '10x2': 8, '18x2': 3 };
const careers = new Map(LENGTHS.map((l) => [l.id, many(l, COUNT[l.id])]));

test('the champion changes, and nobody wins nearly everything', () => {
  for (const [id, list] of careers) {
    between(mean(list.map((years) => Math.max(...titles(years)))), 3, 8, `${id} titles of the best club in ${SEASONS} seasons`);
    between(mean(list.map((years) => titles(years).length)), 5.5, 12, `${id} different champions`);
  }
  const without = many(LENGTHS[1], 6, { grows: false }), now = careers.get(LENGTHS[1].id), best = (list) => mean(list.map((years) => Math.max(...titles(years))));
  assert.ok(best(now) < best(without) - 1, `titles of the best club: ${best(now)}, without development ${best(without)}`);
});

test('strong clubs stay strong for some years, but not for ever', () => {
  for (const [id, list] of careers) {
    const kept = (n) => mean(list.flatMap((years) => years.slice(0, -n).flatMap((year, y) => year.strong.slice(0, 3).map((club) => (years[y + n].strong.slice(0, 5).includes(club) ? 1 : 0)))));
    between(kept(1), 0.75, 0.97, `${id} one of the three strongest is among the best five a year later`);
    between(kept(10), 0.15, 0.75, `${id} the same after ten years`);
  }
});

test('promoted clubs stay or go straight down, and relegated clubs come back', () => {
  for (const [id, list] of careers) {
    const moved = (from, to) => list.flatMap((years) => years.slice(1, -4).flatMap((year, i) => Object.keys(year.league)
      .filter((club) => club !== 'own' && years[i].league[club] === from && year.league[club] === to).map((club) => years.slice(i + 2, i + 6).map((y) => y.league[club]))));
    const up = moved(2, 1), down = moved(1, 2);
    between(share(up, (later) => later[0] === 2), 0.2, 0.65, `${id} straight down again`);
    between(share(up, (later) => later.slice(0, 2).every((l) => l === 1)), 0.15, 0.7, `${id} still there in the third season`);
    between(share(down, (later) => later.includes(1)), 0.4, 0.95, `${id} back in league 1 within four years`);
  }
});

test('the targets of the simulation stay true over many seasons', () => {
  const best = { '10x1': [0.38, 0.55], '18x1': [0.27, 0.45], '10x2': [0.48, 0.65], '18x2': [0.37, 0.55] }; // 180 to 1200 seasons each
  for (const [id, list] of careers) {
    const years = list.flat(), matches = years.flatMap((y) => y.matches), ranks = years.flatMap((y) => y.ranks), teams = Number(id.split('x')[0]);
    between(mean(matches.flat()), 8.5, 9.8, `${id} goals of a team`);
    between(share(matches, ([h, a]) => h === a), 0.08, 0.13, `${id} draws`);
    between(share(matches.filter(([h, a]) => h !== a), ([h, a]) => h > a), 0.55, 0.6, `${id} home wins of the decided matches`);
    between(share(ranks, (r) => r === 0), ...best[id], `${id} the strongest team is champion`);
    between(share(ranks, (r) => r >= teams - Math.floor(teams / 3)), 0, 0.015, `${id} the champion is from the bottom third`);
  }
});

test('a season above its strength helps a club, and the strongest and weakest drift to the middle', () => {
  const leagues = [1, 2, 3].map((l) => CLUBS.filter((c) => c.league === l).map((c) => c.id)), clubs = Object.fromEntries(CLUBS.map((c) => [c.id, { strength: c.strength }]));
  const after = (order) => Array.from({ length: 300 }, (_, i) => grow({ clubs, order, before: leagues, after: leagues, team: 'pforzheim', rng: createRng(i) }));
  const average = (list, id) => mean(list.map((g) => g[id])), [first, , third] = leagues;
  const same = after(leagues), turned = after([[...first].reverse(), leagues[1], third]);
  assert.ok(average(turned, first[0]) < average(same, first[0]) - 0.03 && average(turned, first[17]) > average(same, first[17]) + 0.03);
  assert.ok(average(same, first[0]) < 1 && average(same, first[17]) > 0.6);
  for (const list of same) for (const [l, ids] of leagues.entries()) {
    const all = ids.filter((id) => id !== 'pforzheim').map((id) => list[id]).sort((a, b) => a - b), [low, high] = LEAGUE_LEVELS[l + 1];
    assert.ok(all[0] >= low - 1e-9 && all.at(-1) <= high + 1e-9);
    assert.ok(all.every((s, i) => !i || s - all[i - 1] < (high - low) / 2), 'no club stands far away from the others');
  }
});

test('development looks at the child neither for nor against it', () => {
  // The strength of the child's team and its place change nothing for the others.
  const leagues = [1, 2, 3].map((l) => CLUBS.filter((c) => c.league === l).map((c) => c.id)), team = leagues[2][4];
  const others = leagues[2].filter((id) => id !== team);
  const play = (strength, order) => {
    const clubs = Object.fromEntries(CLUBS.map((c) => [c.id, { strength: c.id === team ? strength : c.strength }]));
    const { [team]: _, ...rest } = grow({ clubs, order: [leagues[0], leagues[1], order], before: leagues, after: leagues, team, rng: createRng(8) });
    return rest;
  };
  assert.deepEqual(play(0, [team, ...others]), play(0.35, [...others, team]));
  // A child that always wins and one that always loses meet leagues of the same kind.
  for (const score of [[20, 1], [1, 20]]) {
    const levels = many(LENGTHS[0], 12, { score }).flatMap((years) => years.slice(1).flatMap((y) => y.levels));
    between(mean(levels), 0.47, 0.53, `the average opponent in its league with ${score}`);
  }
});

test('grow() copes with equal clubs and never answers with something else than a number', () => {
  const leagues = [1, 2, 3].map((l) => CLUBS.filter((c) => c.league === l).map((c) => c.id)), clubs = Object.fromEntries(CLUBS.map((c) => [c.id, { strength: LEAGUE_LEVELS[c.league][0] }]));
  const grown = grow({ clubs, order: leagues.map((list) => list.slice(0, 10)), before: leagues, after: leagues, team: 'own', rng: createRng(1) });
  assert.equal(Object.keys(grown).length, CLUBS.length);
  assert.ok(Object.values(grown).every(Number.isFinite));
});
