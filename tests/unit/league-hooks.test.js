// league.js calls the files of stage 2 with what the contract promises (docs/architecture.md, "League career").
// Here spies take their places. So this test does not depend on what the real ones do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { LEAGUE_LEVELS } from '../../src/shared/clubs.js';

const calls = globalThis.hookCalls = { form: [], simulate: [], draw: [], rank: [], grow: [], tie: [] };
const SPIES = {
  'league-form.js': 'export const FORM_DAYS = 3; export const withForm = (level, last) => { hookCalls.form.push({ level, last }); return level + last.length * 10; };',
  'league-sim.js': 'export const simulate = (o) => { hookCalls.simulate.push(o); o.rng.next(); return [6, 4]; };',
  'league-scorers.js': 'export const drawScorers = (o) => { const first = o.rng.next(); hookCalls.draw.push({ ...o, first }); return o.goals.map((n) => [0, n, 0, 0, 0, 0, 0]); }; export const rankScorers = (o) => { hookCalls.rank.push(o); return ["list"]; };',
  // The Eurotops: the European teams are weaker than every German club. Two of its matches end in a draw, then there is a shoot-out.
  'euro-sim.js': 'export const euroLevelIn = () => 0.5; export const simulateShootout = () => [3, 4]; export const simulateTie = (o) => { hookCalls.tie.push(o); o.rng.next(); return { goals: [5, 5], shootout: o.knockout ? [4, 3] : null }; };',
  'league-growth.js': 'export const grow = (o) => { hookCalls.grow.push(o); return { kiel: 0.91234, aue: 7, berlin: -5 }; };',
};
registerHooks({
  resolve(name, context, next) {
    const spy = SPIES[name.split('/').pop()];
    return spy ? { url: `data:text/javascript,${encodeURIComponent(spy)}`, shortCircuit: true } : next(name, context);
  },
});
const { createCareer, isOver, leagueOf, levelOf, matchday, nextSeason, recordMatchday, scorersOf, seasonEnd, table, topScorers } = await import('../../src/shared/league.js');
const clear = () => { for (const list of Object.values(calls)) list.length = 0; };
const create = () => createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 3 });

test('form changes the strength before simulate(), from the last matches with the newest first', () => {
  let c = create();
  for (let day = 1; day <= 5; day++) {
    clear();
    const before = c;
    c = recordMatchday(c, [9, 8]);
    assert.equal(calls.simulate.length, 14, 'all matches but the one of the child');
    const last = Math.min(day - 1, 3);
    for (const { home, away } of calls.simulate) assert.ok([home, away].every((n) => n >= last * 10 && n <= last * 10 + 1), 'simulate() gets the answer of withForm()');
    assert.equal(calls.form.length, 28);
    const match = matchday(before, day, 1)[0], { level, last: seen } = calls.form[0]; // the first team of the day
    assert.equal(level, levelOf(before, match.home));
    assert.deepEqual(seen, [1, 2, 3].map((n) => day - n).filter((d) => d > 0).map((d) => {
      const m = matchday(before, d, 1).find((x) => [x.home, x.away].includes(match.home)), home = m.home === match.home;
      return { goals: home ? 6 : 4, against: home ? 4 : 6, home, opponent: levelOf(before, home ? m.away : m.home) };
    }));
  }
});

test('the scorers of every match are drawn, with a chance of their own', () => {
  clear();
  const c = recordMatchday(create(), [9, 8]);
  assert.equal(calls.draw.length, 15);
  assert.equal(new Set(calls.draw.map((d) => d.first)).size, 15);
  calls.draw.forEach(({ home, away, goals, league }, i) => assert.deepEqual({ home, away, goals }, (({ home: h, away: a, goals: g }) => ({ home: h, away: a, goals: g }))(matchday(c, 1, league)[i % 5])));
  assert.deepEqual(scorersOf(c, 1, 1)[0], [[0, 6, 0, 0, 0, 0, 0], [0, 4, 0, 0, 0, 0, 0]]);
  assert.deepEqual(topScorers(c, 2), ['list']);
  assert.equal(calls.rank[0].team, 'own');
  assert.deepEqual(calls.rank[0].matches, matchday(c, 1, 2).map(({ home, away }, i) => ({ home, away, scorers: scorersOf(c, 1, 2)[i] })));
});

test('the clubs grow once between two seasons, and stay in the range of their new league', () => {
  let c = create();
  clear();
  while (!isOver(c)) c = recordMatchday(c, [14, 2]);
  assert.equal(calls.grow.length, 0);
  const next = nextSeason(c), end = seasonEnd(c), [o] = calls.grow;
  assert.equal(calls.grow.length, 1);
  assert.deepEqual([o.clubs, o.before, o.after, o.team], [c.clubs, c.leagues, next.leagues, 'own']);
  assert.deepEqual(o.order, [1, 2, 3].map((l) => table(c, l).map((r) => r.id)));
  assert.equal(typeof o.rng.next(), 'number');
  assert.deepEqual([next.clubs.kiel.strength, next.clubs.berlin.strength, next.clubs.aue.strength], [leagueOf(next, 'kiel') === 1 ? 0.912 : 0.65, LEAGUE_LEVELS[leagueOf(next, 'berlin')][0], LEAGUE_LEVELS[leagueOf(next, 'aue')][1]]);
  const moved = [...end.up[2], ...end.up[3], ...end.down[1], ...end.down[2]];
  for (const id of Object.keys(c.clubs)) if (!['kiel', 'berlin', 'aue', ...moved].includes(id)) assert.deepEqual(next.clubs[id], c.clubs[id], `${id} is missing in the answer and keeps its strength`);
});

test('the Eurotops play after the days of the calendar, with the strength of the clubs and a chance of their own', () => {
  let c = create();
  clear();
  const seen = [];
  while (!isOver(c)) { const before = calls.tie.length; c = recordMatchday(c, [9, 8]); seen.push(calls.tie.slice(before)); }
  assert.deepEqual(seen.map((day) => day.length), [8, 0, 8, 8, 4, 0, 2, 1, 0]);
  for (const o of seen.flat()) for (const level of [o.home, o.away]) assert.ok(level === 0.5 || (level >= LEAGUE_LEVELS[1][0] && level <= LEAGUE_LEVELS[1][1]), 'without form');
  assert.deepEqual(seen.map((day) => [...new Set(day.map((o) => `${o.knockout} ${o.neutral}`))].join()), ['false false', '', 'false false', 'false false', 'true false', '', 'true false', 'true true', '']);
  assert.deepEqual(c.season.euro.results.map((r) => r[0]), [[5, 5], [5, 5], [5, 5], [5, 5, 4, 3], [5, 5, 4, 3], [5, 5, 4, 3]]);
});
