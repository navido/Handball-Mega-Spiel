// The contract of league-scorers.js, and how real the scorers are, measured over whole seasons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawScorers, rankScorers } from '../../src/shared/league-scorers.js';
import { CLUBS } from '../../src/shared/clubs.js';
import { ROLES } from '../../src/shared/constants.js';
import { createCareer, isOver, LEAGUES, LENGTHS, levelOf, matchday, nextMatch, nextSeason, played, recordMatchday, scorersOf, topScorers } from '../../src/shared/league.js';
import { simulate } from '../../src/shared/league-sim.js';
import { createRng } from '../../src/shared/rng.js';

const between = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}, expected ${low} to ${high}`);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const mean = (list) => sum(list) / list.length;
const share = (list, check) => list.filter(check).length / list.length;

test('the scorers add up to the result, for every pair of teams', () => {
  for (let seed = 0; seed < 200; seed++) for (const [home, away] of [['kiel', 'own'], ['own', 'aue'], ['berlin', 'kassel']]) {
    const goals = [seed % 20, (seed * 7) % 20], draw = () => drawScorers({ home, away, goals, rng: createRng(seed), league: 1 }), scorers = draw();
    assert.deepEqual(scorers.map((c) => [c.length, c.reduce((a, b) => a + b, 0)]), [[7, goals[0]], [7, goals[1]]]);
    assert.ok(scorers.flat().every((n) => Number.isInteger(n) && n >= 0));
    assert.deepEqual(draw(), scorers); // the same seed, the same scorers
  }
});

test('the list: most goals first, the same place for the same goals, nobody without a goal', () => {
  const none = [0, 0, 0, 0, 0, 0, 0];
  const matches = [{ home: 'own', away: 'kiel', scorers: [[0, 3, 0, 0, 0, 0, 1], [0, 0, 5, 0, 0, 0, 0]] }, { home: 'aue', away: 'own', scorers: [none, [0, 2, 0, 0, 0, 0, 3]] }];
  const rows = rankScorers({ matches, team: 'own' });
  assert.deepEqual(rows.map((r) => [r.place, r.goals]), [[1, 5], [1, 5], [3, 4]]);
  assert.deepEqual(rows[2], { place: 3, id: 'own', player: 6, goals: 4, mine: true });
  assert.deepEqual(rows.find((r) => r.id === 'kiel'), { place: 1, id: 'kiel', player: 2, goals: 5, mine: false });
  assert.deepEqual(rankScorers({ matches: [], team: 'own' }), []);
});

// The share of each player in the goals of a club, over many matches with 9 goals. from: the first seed
const sharesOf = (id, from, matches = 600) => {
  const all = ROLES.map(() => 0);
  for (let i = 0; i < matches; i++) drawScorers({ home: id, away: 'own', goals: [9, 0], rng: createRng(from + i * 77), league: 1 })[0].forEach((n, k) => { all[k] += n / 9 / matches; });
  return all;
};

test('every club has shooters who stay the same, and the clubs differ', () => {
  const stars = [], leads = [];
  for (const { id } of CLUBS) {
    const a = sharesOf(id, 1), b = sharesOf(id, 900001), order = [...a].sort((x, y) => y - x);
    a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < 0.04, `${id} ${ROLES[i]} is as good in other matches: ${n}, ${b[i]}`));
    between(order[0], 0.2, 0.38, `${id} share of the star`);
    between(a[0], 0, 0.01, `${id} share of the keeper`);
    between(order[5], 0.03, 0.16, `${id} share of the weakest field player`);
    stars.push(a.indexOf(order[0]));
    leads.push(order[0] - order[1]);
  }
  between(share(leads, (n) => n < 0.05), 0.1, 0.5, 'clubs with two equal shooters');
  between(share(leads, (n) => n > 0.1), 0.1, 0.5, 'clubs with one big star');
  for (let player = 1; player < ROLES.length; player++) between(share(stars, (n) => n === player), 0.03, 0.45, `stars on the position ${ROLES[player]}`);
});

test('the own team has no invented star: all field players score alike', () => {
  const all = sharesOf('own', 1, 2000);
  for (let i = 1; i < ROLES.length; i++) between(all[i], 0.15, 0.185, ROLES[i]);
});

test('the real scorers of the child count, and only a team that does not add up is filled in', () => {
  const start = createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 7 }), real = [0, 1, 0, 6, 0, 0, 2];
  const c = recordMatchday(start, [9, 8], [real, [0, 1, 0, 0, 0, 0, 0]]), i = matchday(c, 1).findIndex((m) => m.mine), home = matchday(c, 1)[i].home === 'own';
  const sides = scorersOf(c, 1)[i], [us, them] = home ? sides : [sides[1], sides[0]];
  assert.deepEqual(us, real);
  assert.equal(sum(them), 8);
});

// ---- Whole seasons ----
// The child plays like a team from the middle of its league.
function playSeason(career, rng) {
  while (!isOver(career)) {
    const { level, home } = nextMatch(career), me = levelOf(career, career.team);
    const [h, a] = simulate({ home: home ? me : level, away: home ? level : me, rng, league: 3 });
    career = recordMatchday(career, home ? [h, a] : [a, h]);
  }
  return career;
}
const CAREERS = 16, SEASONS = 3;
function measure({ teams, legs }) {
  const lists = [], matches = []; // lists: one entry for each league and season. matches: the goals of each player in each match
  for (let seed = 1; seed <= CAREERS; seed++) {
    let career = createCareer({ team: 'own', teams, legs, difficulty: 'normal', seed: seed * 977 });
    const rng = createRng(seed + 5000);
    for (let season = 1; season <= SEASONS; season++) {
      career = playSeason(career, rng);
      for (const league of LEAGUES) {
        const rows = topScorers(career, league), days = Array.from({ length: played(career) }, (_, i) => i + 1);
        const scored = sum(days.flatMap((day) => matchday(career, day, league).flatMap((m) => m.goals)));
        assert.equal(sum(rows.map((r) => r.goals)), scored, 'every goal has a scorer');
        lists.push({ seed, season, league, rows, average: scored / (teams * 6) });
        for (const day of days) matches.push(...scorersOf(career, day, league).flat(2));
      }
      career = nextSeason(career);
    }
  }
  return { lists, matches };
}
const nameOf = (r) => `${r.id} ${r.player}`;

for (const length of LENGTHS) test(`a list looks like in a real league: ${length.id}`, () => {
  const { lists, matches } = measure(length);
  between(mean(lists.map((l) => l.rows[0].goals / length.matches)), 2.6, 3.6, 'goals of the best one in a match');
  for (const { rows, average } of lists) {
    between(rows[0].goals / average, 1.7, 3.6, 'the best one against the average field player');
    assert.ok(new Set(rows.slice(0, 10).map((r) => r.id)).size >= 5, 'the top ten come from several clubs');
    for (const r of rows) if (!r.player) between(r.goals, 1, 6, 'goals of a keeper');
  }
  between(mean(lists.map((l) => new Set(l.rows.slice(0, 10).map((r) => r.id)).size)), 7, 10, 'clubs in the top ten');
  between(mean(lists.map((l) => sum(l.rows.filter((r) => !r.player).map((r) => r.goals)) / length.teams / length.matches)), 0, 0.04, 'goals of a keeper in a match');
  between(share(lists, (l) => l.rows[0].goals - l.rows[1].goals <= 2), 0.2, 0.75, 'close races');
  between(share(matches, (n) => n >= 8), 0, 0.003, 'players with 8 goals or more in one match');
  // Not always the same one, neither in the next season nor in other careers.
  for (const league of LEAGUES) {
    const best = lists.filter((l) => l.league === league), wins = new Map();
    for (const l of best) wins.set(nameOf(l.rows[0]), (wins.get(nameOf(l.rows[0])) || 0) + 1);
    assert.ok(wins.size >= 5, `league ${league}: ${wins.size} different best ones`);
    between(Math.max(...wins.values()) / best.length, 0, 0.6, `league ${league}: lists that the same player wins`);
  }
  const again = lists.filter((l) => l.season > 1).map((l) => nameOf(l.rows[0]) === nameOf(lists.find((b) => b.seed === l.seed && b.season === l.season - 1 && b.league === l.league).rows[0]));
  between(share(again, Boolean), 0.02, 0.45, 'the best one wins again in the next season');
});
