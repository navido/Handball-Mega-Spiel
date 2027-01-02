// The rules of the league career.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLUBS, LEAGUE_LEVELS, OWN } from '../../src/shared/clubs.js';
import { createRng } from '../../src/shared/rng.js';
import { simulate } from '../../src/shared/league-sim.js';
import {
  cleanCareers, createCareer, fixtures, isOver, leagueOf, LEAGUES, LENGTHS, levelOf, matchday, matchdays, nextMatch, nextSeason, overview, pairing, played, putCareer, recordMatchday, scorerDays, scorersOf, seasonEnd, setDifficulty, SLOTS, table, topScorers,
} from '../../src/shared/league.js';
import { createMatch } from '../../src/sim/index.js';

const create = (o = {}) => createCareer({ team: OWN, teams: 10, legs: 1, difficulty: 'easy', seed: 7, ...o });
// result(day) -> [child, opponent]
const finish = (career, result = () => [9, 8]) => { while (!isOver(career)) career = recordMatchday(career, result(played(career) + 1)); return career; };
const WIN = () => [14, 2], LOSE = () => [1, 14];
const sorted = (list) => [...list].sort();
const copy = (v) => JSON.parse(JSON.stringify(v));

function checkCareer(c, label = '') {
  assert.deepEqual(c.leagues.map((l) => l.length), [18, 18, 18], label);
  assert.equal(new Set(c.leagues.flat()).size, 54, label);
  assert.ok(c.leagues.flat().includes(c.team), label);
  c.season.lists.forEach((list, i) => assert.deepEqual(sorted(list), sorted(c.leagues[i].slice(0, c.teams)), label));
  assert.ok(c.season.lists[leagueOf(c) - 1].includes(c.team), `${label} the child rests`);
  for (const l of LEAGUES) for (const id of c.leagues[l - 1]) { const s = c.clubs[id].strength; assert.ok(s >= LEAGUE_LEVELS[l][0] && s <= LEAGUE_LEVELS[l][1], `${label} ${id} ${s}`); }
}

test('fixtures: everyone meets everyone, once a day, home and away are balanced', () => {
  for (const { teams, legs, matches } of LENGTHS) {
    const plan = fixtures(teams, legs), home = Array(teams).fill(0), met = new Map();
    assert.equal(plan.length, matches);
    for (const day of plan) {
      assert.equal(new Set(day.flat()).size, teams);
      assert.equal(day.length, teams / 2);
      for (const [h, a] of day) { home[h]++; met.set(`${h}-${a}`, (met.get(`${h}-${a}`) || 0) + 1); }
    }
    assert.ok([...met.values()].every((n) => n === 1)); // never twice at the same place
    for (let a = 0; a < teams; a++) for (let b = a + 1; b < teams; b++) assert.equal((met.get(`${a}-${b}`) || 0) + (met.get(`${b}-${a}`) || 0), legs);
    for (const n of home) assert.ok(Math.abs(n - (matches - n)) <= (legs === 2 ? 0 : 1), `${n} of ${matches} at home`);
    if (legs === 2) plan.slice(0, teams - 1).forEach((day, i) => assert.deepEqual(plan[i + teams - 1], day.map(([h, a]) => [a, h])));
  }
  for (const teams of [10, 18]) { // never three times in a row at home or away
    const plan = fixtures(teams);
    for (let t = 0; t < teams; t++) assert.ok(!/111|000/.test(plan.map((day) => Number(day.some(([h]) => h === t))).join('')), `team ${t}`);
  }
});

test('the four lengths of a season are the ones of the goal', () => {
  assert.deepEqual(LENGTHS.map((l) => [l.id, l.matches]), [['10x1', 9], ['18x1', 17], ['10x2', 18], ['18x2', 34]]);
});

test('everyone starts in league 3', () => {
  const own = create({ teams: 18 });
  checkCareer(own);
  assert.equal(leagueOf(own), 3);
  assert.equal(leagueOf(own, 'pforzheim'), 0); // the last club has left
  const kiel = create({ team: 'kiel', teams: 18 }); // a club of league 1 swaps places with the first club of league 3
  checkCareer(kiel);
  assert.deepEqual([leagueOf(kiel), leagueOf(kiel, 'rostock'), kiel.leagues[0][2]], [3, 1, 'rostock']);
  const last = create({ team: 'pforzheim' }); // would rest with 10 teams, but the child never rests
  checkCareer(last);
  assert.deepEqual([leagueOf(last), last.leagues[2][9]], [3, 'pforzheim']);
  for (const c of [...CLUBS.map((x) => x.id), OWN]) for (const { teams, legs } of LENGTHS) { const k = create({ team: c, teams, legs }); checkCareer(k, c); assert.equal(leagueOf(k), 3); }
  checkCareer(createCareer({ team: 'nope', teams: 11, legs: 5, difficulty: 'x' }));
});

test('the next match says what the sim needs', () => {
  const c = create({ difficulty: 'hard' }), next = nextMatch(c);
  assert.deepEqual([next.day, next.of, next.difficulty, next.help], [1, 9, 'hard', false]);
  assert.ok(next.opponent !== OWN && leagueOf(c, next.opponent) === 3);
  assert.equal(matchday(c, 1).find((m) => m.mine)[next.home ? 'home' : 'away'], OWN);
  const match = createMatch({ seed: 1, level: next.level, style: next.style, difficulty: next.difficulty, help: next.help });
  for (let i = 0; i < 60; i++) match.step(1 / 60);
  assert.equal(nextMatch(setDifficulty(c, 'legend')).difficulty, 'legend');
  assert.equal(nextMatch(setDifficulty(c, 'nope')).difficulty, 'hard');
  assert.equal(nextMatch(finish(c)), null);
});

test('the hall belongs to the next match, and to the last one when the season is over', () => {
  let c = create();
  for (; !isOver(c); c = recordMatchday(c, [9, 8])) {
    const { opponent, home } = nextMatch(c);
    assert.deepEqual(pairing(c), { home: home ? OWN : opponent, away: home ? opponent : OWN, opponent });
  }
  const { home, away } = matchday(c, matchdays(c)).find((m) => m.mine);
  assert.deepEqual(pairing(c), { home, away, opponent: home === OWN ? away : home });
});

test('the levels fill the range of the league, with 10 and with 18 teams', () => {
  for (const teams of [10, 18]) {
    const c = create({ teams });
    for (const l of LEAGUES) {
      const list = c.leagues[l - 1].slice(0, teams).filter((id) => id !== OWN).map((id) => levelOf(c, id));
      assert.deepEqual([Math.min(...list), Math.max(...list)], LEAGUE_LEVELS[l]);
      assert.equal(new Set(list).size, list.length);
      assert.deepEqual(list, [...list].sort((a, b) => b - a)); // the order of the document
    }
  }
});

test('a matchday stores all results of all leagues, and the child keeps its own', () => {
  for (const { teams, legs } of LENGTHS) {
    let c = create({ teams, legs });
    const before = copy(c);
    for (let day = 1; day <= 3; day++) {
      const { home, opponent } = nextMatch(c);
      c = recordMatchday(c, [11, 6]);
      assert.equal(played(c), day);
      for (const l of LEAGUES) assert.equal(matchday(c, day, l).filter((m) => m.goals).length, teams / 2);
      assert.deepEqual(matchday(c, day).find((m) => m.mine), home ? { home: OWN, away: opponent, goals: [11, 6], mine: true } : { home: opponent, away: OWN, goals: [6, 11], mine: true });
      assert.deepEqual(table(c).find((r) => r.mine).points, day * 2);
    }
    assert.deepEqual(recordMatchday(before, [11, 6]).season.results, c.season.results.slice(0, 1));
    assert.equal(before.season.results.length, 0); // the old career does not change
  }
  const done = finish(create());
  assert.equal(recordMatchday(done, [1, 0]), done);
});

test('stored results count, not the seed: a new version of the game cannot change the past', () => {
  const c = finish(create()), other = { ...c, seed: 999, clubs: Object.fromEntries(Object.keys(c.clubs).map((id) => [id, { strength: 0 }])) };
  for (const l of LEAGUES) assert.deepEqual(table(other, l), table(c, l));
});

test('the same seed and the same results of the child give the same seasons', () => {
  const play = (seed) => { let c = create({ seed, team: 'berlin' }); for (let n = 0; n < 3; n++) c = nextSeason(finish(c, (day) => [5 + day, 9])); return c; };
  assert.deepEqual(play(5), play(5));
  assert.notDeepEqual(play(5).season.lists, play(6).season.lists);
});

test('the table: points, then the difference, then the goals, then a fixed order', () => {
  // four results by hand, everything else 7:7
  const c = create(), list = c.season.lists[2], day = c.season.plan[0].map(() => [7, 7]);
  const scores = [[10, 5], [12, 7], [9, 4], [8, 7]];
  const mine = day.map((d, i) => scores[i] || d), full = { ...c, season: { ...c.season, results: [[day, day, mine]] } };
  const rows = table(full, 3), pairs = c.season.plan[0].map(([h, a]) => [list[h], list[a]]);
  assert.deepEqual(rows.slice(0, 4).map((r) => r.id), [pairs[1][0], pairs[0][0], pairs[2][0], pairs[3][0]]);
  assert.deepEqual(rows.slice(4, 6).map((r) => r.id), pairs[4].sort((a, b) => c.leagues[2].indexOf(a) - c.leagues[2].indexOf(b)));
  assert.deepEqual(rows[0], { place: 1, id: pairs[1][0], mine: pairs[1][0] === OWN, played: 1, wins: 1, draws: 0, losses: 0, goalsFor: 12, goalsAgainst: 7, diff: 5, points: 2, zone: 'up' });
  assert.deepEqual([rows[4].points, rows[4].draws, rows[9].points, rows[9].losses], [1, 1, 0, 1]);
  assert.deepEqual(table(full, 1).map((r) => r.id), c.leagues[0].slice(0, 10)); // all equal
});

test('a table adds up, and older days can be shown again', () => {
  const c = finish(create({ teams: 18, legs: 2 }));
  for (const l of LEAGUES) {
    const rows = table(c, l), sum = (k) => rows.reduce((a, r) => a + r[k], 0);
    assert.deepEqual(rows.map((r) => r.place), rows.map((_, i) => i + 1));
    assert.ok(rows.every((r) => r.played === 34 && r.wins + r.draws + r.losses === 34 && r.points === r.wins * 2 + r.draws && r.diff === r.goalsFor - r.goalsAgainst));
    assert.deepEqual([sum('points'), sum('diff'), sum('wins') - sum('losses')], [18 * 34, 0, 0]);
    assert.ok(table(c, l, 5).every((r) => r.played === 5) && table(c, l, 0).every((r) => r.played === 0));
    assert.deepEqual(rows.map((r) => r.zone).filter(Boolean), [[...Array(2).fill('down')], ['up', 'up', 'down', 'down'], ['up', 'up']][l - 1]);
  }
  assert.deepEqual(overview(c), { team: OWN, season: 1, league: 3, place: 1, points: overview(c).points, played: 34, of: 34, over: true });
});

test('promotion and relegation: two up, two down, 54 teams in every season', () => {
  for (const { teams, legs } of LENGTHS) for (const result of [WIN, LOSE, (day) => (day % 2 ? [9, 7] : [6, 10])]) {
    let c = create({ teams, legs, seed: teams + legs });
    for (let n = 1; n <= 6; n++) {
      assert.equal(seasonEnd(c), null);
      assert.equal(nextSeason(c), c);
      c = finish(c, result);
      const end = seasonEnd(c), next = nextSeason(c), label = `${teams}x${legs} season ${n}`;
      checkCareer(next, label);
      for (const id of end.up[2]) assert.deepEqual([leagueOf(c, id), leagueOf(next, id)], [2, 1], label);
      for (const id of end.up[3]) assert.deepEqual([leagueOf(c, id), leagueOf(next, id)], [3, 2], label);
      for (const id of end.down[1]) assert.deepEqual([leagueOf(c, id), leagueOf(next, id)], [1, 2], label);
      for (const id of end.down[2]) assert.deepEqual([leagueOf(c, id), leagueOf(next, id)], [2, 3], label);
      for (const l of LEAGUES) {
        assert.deepEqual([end.rest[l].length, end.back[l].length], teams === 10 ? [2, 2] : [0, 0], label);
        for (const id of end.rest[l]) assert.ok(id !== OWN && c.season.lists[l - 1].includes(id) && next.leagues[l - 1].indexOf(id) >= 10, label);
        for (const id of end.back[l]) assert.ok(c.leagues[l - 1].indexOf(id) >= 10 && next.season.lists[l - 1].includes(id), label);
      }
      const moved = new Set([...end.up[2], ...end.up[3], ...end.down[1], ...end.down[2]]);
      assert.equal(moved.size, 8);
      for (const id of c.leagues.flat()) if (!moved.has(id)) assert.equal(leagueOf(next, id), leagueOf(c, id), label);
      assert.equal(leagueOf(next), end.nextLeague);
      assert.deepEqual([next.season.nr, next.history.length, played(next)], [n + 1, n, 0]);
      c = next;
    }
    if (result === WIN) assert.deepEqual(c.history.map((h) => [h.league, h.place, h.mark]), [[3, 1, 'up'], [2, 1, 'up'], ...Array(4).fill([1, 1, 'champion'])]);
    if (result === LOSE) assert.ok(c.history.every((h) => h.league === 3 && h.mark === 'stay')); // nobody goes below league 3
  }
});

test('the child can go down', () => {
  let c = nextSeason(finish(create(), WIN));
  assert.equal(leagueOf(c), 2);
  c = finish(c, LOSE);
  assert.deepEqual([seasonEnd(c).mark, seasonEnd(c).place, seasonEnd(c).nextLeague], ['down', 10, 3]);
  assert.equal(leagueOf(nextSeason(c)), 3);
});

test('with 10 teams all clubs of league 3 get their turn', () => {
  let c = create();
  const seen = new Set();
  for (let n = 0; n < 6; n++) { for (const id of c.season.lists[2]) seen.add(id); c = nextSeason(finish(c, LOSE)); }
  for (const id of create().leagues[2]) assert.ok(seen.has(id), id);
});

test('with 10 teams the clubs of every league take turns', () => {
  // The child wins, loses, or ends in the middle, so it is in every league and on every place.
  for (const result of [WIN, LOSE, (day) => (day % 2 ? [9, 7] : [6, 10])]) for (const legs of [1, 2]) for (let seed = 1; seed <= 5; seed++) {
    let c = create({ seed, legs });
    const start = c.leagues, seen = new Set(c.season.lists.flat()), waiting = new Map(start.flatMap((list) => list.slice(10)).map((id) => [id, 1]));
    for (let n = 1; n < 10; n++) {
      c = nextSeason(finish(c, result));
      checkCareer(c, `season ${n + 1}`);
      const plays = new Set(c.season.lists.flat());
      assert.equal(plays.size, 30);
      for (const id of c.leagues.flat()) { if (plays.has(id)) seen.add(id); waiting.set(id, plays.has(id) ? 0 : (waiting.get(id) || 0) + 1); }
      assert.ok(Math.max(...waiting.values()) <= 4, 'nobody rests for more than four seasons'); // eight rest, two come back each year
    }
    for (const id of start.flat()) assert.ok(seen.has(id), `${id} has never played in ten seasons`);
  }
});

test('who rests: the two lowest who stay in the league, and the child never', () => {
  const places = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    let c = create({ seed });
    for (let n = 0; n < 4; n++) {
      c = finish(c, !n && seed % 2 ? WIN : (day) => [day % (2 + seed % 4) ? 5 : 12, 8]); // in league 2 or 3, mostly in the lower half
      const end = seasonEnd(c), next = nextSeason(c);
      for (const l of LEAGUES) {
        const order = table(c, l).map((r) => r.id), stay = order.filter((id) => id !== OWN && leagueOf(next, id) === l);
        assert.deepEqual(end.rest[l], stay.slice(-2));
        assert.deepEqual(next.leagues[l - 1].slice(10), [...c.leagues[l - 1].slice(12), ...end.rest[l]], 'the queue moves on by two');
        assert.deepEqual(end.back[l], c.leagues[l - 1].slice(10, 12));
      }
      places.add(`${end.league} ${end.place}`);
      c = next;
    }
  }
  assert.ok(['3 9', '3 10', '2 7', '2 8'].every((p) => places.has(p)), [...places].sort().join()); // also where somebody else would rest
});

test('a season with 18 teams between two short ones, and a save of version 5.5, keep the turns', () => {
  let c = nextSeason(finish(create()), { teams: 18 });
  assert.equal(c.season.lists.flat().length, 54);
  c = finish(c);
  assert.deepEqual([seasonEnd(c).rest, seasonEnd(c).back], [{ 1: [], 2: [], 3: [] }, { 1: [], 2: [], 3: [] }]);
  c = nextSeason(c, { teams: 10 });
  checkCareer(c);
  const saves = cleanCareers(JSON.parse(readFileSync(new URL('./fixtures/careers-5.5.json', import.meta.url), 'utf8')));
  for (const old of [c, ...saves.slots.filter(Boolean)]) {
    let run = old;
    const seen = new Set(run.season.lists.flat());
    for (let n = 0; n < 5; n++) { run = nextSeason(finish(run), { teams: 10 }); checkCareer(run); for (const id of run.season.lists.flat()) seen.add(id); }
    assert.equal(seen.size, 54);
  }
});

test('the length can change before every season, and the child stays in its league and never rests', () => {
  const rng = createRng(3);
  for (let run = 0; run < 12; run++) {
    let c = create({ seed: run, team: rng.pick([OWN, 'kiel', 'pforzheim', 'hamm']) });
    for (let n = 0; n < 8; n++) {
      const mood = rng.range(-5, 5), done = finish(c, () => [Math.round(8 + mood + rng.noise(2)), 8].map((g) => Math.max(0, g)));
      const end = seasonEnd(done), { teams, legs } = rng.pick(LENGTHS), difficulty = rng.pick(['easy', 'legend']);
      c = nextSeason(done, { teams, legs, difficulty });
      checkCareer(c, `run ${run} season ${n}`);
      assert.deepEqual([c.teams, c.legs, c.difficulty, matchdays(c), leagueOf(c)], [teams, legs, difficulty, (teams - 1) * legs, end.nextLeague]);
      for (const id of [...end.up[2], ...end.up[3], ...end.down[1], ...end.down[2]]) assert.ok(c.season.lists.flat().includes(id), `${id} has earned its league`);
    }
  }
  const same = nextSeason(finish(create({ teams: 18, legs: 2 })), { teams: 11 });
  assert.deepEqual([same.teams, same.legs], [18, 2]);
});

test('cleanCareers keeps good careers as they are, also through JSON', () => {
  let c = create({ team: 'berlin', teams: 18 });
  for (let i = 0; i < 5; i++) c = recordMatchday(c, [9, 9]);
  const second = nextSeason(finish(create(), WIN), { teams: 18 }), saves = putCareer(putCareer(cleanCareers(null), 0, c), 2, second);
  assert.deepEqual(cleanCareers(copy(saves)), saves);
  assert.deepEqual(saves.slots.map((s) => s?.team ?? null), ['berlin', null, OWN]);
  assert.deepEqual(putCareer(saves, 0, null).slots[0], null);
  assert.equal(saves.slots[0], c);
  assert.ok(JSON.stringify(finish(create({ teams: 18, legs: 2 }))).length < 20000); // three of them fit on the device
});

test('cleanCareers survives rubbish', () => {
  const empty = { version: 1, slots: Array(SLOTS).fill(null) };
  for (const raw of [undefined, null, 5, 'x', [], {}, { slots: 7 }, { slots: 'abc' }, { slots: [1, 'x', []] }, { slots: [{}, { team: 'nope' }, { team: { a: 1 } }] }]) assert.deepEqual(cleanCareers(raw), empty);
  assert.equal(cleanCareers({ slots: Array(9).fill({ team: OWN }) }).slots.length, SLOTS);
  const usable = (raw, label) => {
    const c = cleanCareers({ slots: [raw] }).slots[0];
    checkCareer(c, label);
    assert.deepEqual(cleanCareers({ slots: [copy(c)] }).slots[0], c, label);
    nextSeason(finish(c));
    return c;
  };
  usable({ team: OWN }, 'only the team');
  usable({ team: 'kiel', leagues: [['kiel', 'kiel', 'nope', 5], null, {}], season: 5, history: [null, 3, { season: 1 }], clubs: 'x', seed: 'y' }, 'broken parts');
  usable({ team: OWN, leagues: [0, 1, 2].map((i) => CLUBS.slice(i * 18, i * 18 + 18).map((c) => c.id)) }, 'the own team is missing');
  // every field of a good career is broken once, and deeper ones too
  let good = nextSeason(finish(create({ seed: 4 })));
  for (let i = 0; i < 4; i++) good = recordMatchday(good, [8, 7]);
  const walk = (node, path = []) => Object.keys(node).slice(0, 4).flatMap((k) => [[...path, k], ...(node[k] && typeof node[k] === 'object' ? walk(node[k], [...path, k]) : [])]);
  for (const path of walk(good)) for (const bad of [null, 'x', -1, 1e9, [], {}, [[]]]) {
    if (path[0] === 'team') continue;
    const raw = copy(good), parent = path.slice(0, -1).reduce((o, k) => o[k], raw);
    parent[path[path.length - 1]] = bad;
    usable(raw, `${path.join('.')} = ${JSON.stringify(bad)}`);
  }
});

test('a broken day keeps the days before it', () => {
  let c = create();
  for (let i = 0; i < 6; i++) c = recordMatchday(c, [9, 5]);
  const raw = copy(c);
  raw.season.results[4][1][2] = [7, 'x'];
  const clean = cleanCareers({ slots: [raw] }).slots[0];
  assert.deepEqual(clean.season.results, c.season.results.slice(0, 4));
  assert.deepEqual(clean.season.lists, c.season.lists);
});

// ---- Scorers, and saves of version 5.5 ----

const sum = (list) => list.reduce((a, b) => a + b, 0);
function checkScorers(c, from = 1) {
  for (const l of LEAGUES) {
    for (let day = from; day <= played(c); day++) matchday(c, day, l).forEach((m, i) => assert.deepEqual(scorersOf(c, day, l)[i].map(sum), m.goals, `league ${l} day ${day}`));
    const goals = Array.from({ length: played(c) - from + 1 }, (_, i) => matchday(c, from + i, l).flatMap((m) => m.goals)).flat();
    assert.equal(sum(topScorers(c, l).map((r) => r.goals)), sum(goals), 'the list adds up to the results');
  }
}

test('every goal has a scorer, and the scorers of the child come from its match', () => {
  for (const { teams, legs } of LENGTHS) {
    let c = create({ teams, legs });
    for (let day = 1; day <= 4; day++) {
      const real = [[0, 1, 2, 3, 2, 1, 0], [0, 0, 7, 0, 0, 0, 1]], { home } = nextMatch(c);
      c = recordMatchday(c, [9, 8], real);
      assert.deepEqual(scorersOf(c, day)[matchday(c, day).findIndex((m) => m.mine)], home ? real : [...real].reverse());
    }
    checkScorers(c);
    assert.equal(scorerDays(c), 4);
    assert.deepEqual(topScorers(c).filter((r) => r.mine && r.player === 3).map((r) => r.goals), [12]);
    assert.equal(scorersOf(c, 5), null);
    assert.deepEqual(scorersOf(nextSeason(finish(c)), 1), null); // a new season starts with an empty list
  }
});

test('scorers that do not fit to the score are replaced, and never change a result', () => {
  const c = create(), plain = recordMatchday(c, [9, 8]), good = [0, 0, 0, 9, 0, 0, 0];
  for (const bad of [undefined, null, 5, [], [null, null], [[1, 2], [8]], [[0, 0, 0, 10, 0, 0, 0], [0, 0, 0, 0, 0, 0, 7]], [[-1, 10, 0, 0, 0, 0, 0], ['8', 0, 0, 0, 0, 0, 0]]]) assert.deepEqual(recordMatchday(c, [9, 8], bad), plain);
  const half = recordMatchday(c, [9, 8], [good, null]), { home } = nextMatch(c);
  assert.deepEqual(scorersOf(half, 1).find((_, i) => matchday(half, 1)[i].mine)[home ? 0 : 1], good);
  assert.deepEqual(half.season.results, plain.season.results);
  for (const score of [[0, 0], [99, 30]]) checkScorers(recordMatchday(c, score));
});

test('a career of version 5.5 goes on: its old days have no scorers, the new ones do', () => {
  const raw = JSON.parse(readFileSync(new URL('./fixtures/careers-5.5.json', import.meta.url), 'utf8')), saves = cleanCareers(raw);
  assert.deepEqual(cleanCareers(copy(saves)), saves);
  let [c, , over] = saves.slots;
  const old = raw.slots[0];
  assert.deepEqual([c.team, c.season.nr, c.season.results, c.season.lists, c.season.plan, c.clubs, c.leagues, c.history], [old.team, 2, old.season.results, old.season.lists, old.season.plan, old.clubs, old.leagues, old.history]);
  assert.deepEqual([played(c), scorerDays(c), scorersOf(c, 1), topScorers(c)], [4, 0, null, []]);
  c = finish(c);
  assert.deepEqual([played(c), scorerDays(c), scorersOf(c, 4)], [9, 5, null]);
  checkScorers(c, 5);
  assert.deepEqual(cleanCareers(copy(putCareer(saves, 0, c))).slots[0], c);
  checkCareer(nextSeason(c));
  assert.ok(isOver(over)); // a season that was over before
  over = nextSeason(over);
  checkCareer(over);
  checkScorers(finish(over));
});

test('broken scorers cost only the scorers of their day', () => {
  let c = create();
  for (let i = 0; i < 4; i++) c = recordMatchday(c, [9, 5]);
  const clean = (scorers) => cleanCareers({ slots: [{ ...copy(c), season: { ...copy(c.season), scorers } }] }).slots[0].season, days = c.season.scorers;
  for (const bad of [null, 5, 'x', {}, [], [days[0][0]], ['', '', ''], [days[1][0], days[1][1], `${days[1][2]}A`]]) {
    const season = clean([days[0], bad, days[2], days[3]]);
    assert.deepEqual(season.results, c.season.results);
    assert.deepEqual(season.scorers, [days[0], null, days[2], days[3]]);
  }
  for (const bad of [undefined, null, 7, 'abcd', {}]) assert.deepEqual(clean(bad).scorers, [null, null, null, null]);
  assert.deepEqual(clean([...days, days[0]]).scorers, days);
});

test('the longest season stays small, also after many years', () => {
  let c = finish(create({ teams: 18, legs: 2 }));
  assert.ok(JSON.stringify(c.season.scorers).length < 5600, `${JSON.stringify(c.season.scorers).length}`);
  for (let i = 0; i < 20; i++) c = finish(nextSeason(c));
  assert.ok(JSON.stringify(c).length < 20000, `${JSON.stringify(c).length}`);
});

// The contract of league-sim.js. How good the results are is measured in a test of its own.
test('simulated results look like played matches', () => {
  const play = (seed) => { const rng = createRng(seed); return Array.from({ length: 400 }, () => simulate({ home: 0.5, away: 0.5, rng, league: 2 })); };
  assert.deepEqual(play(1), play(1));
  const all = play(2).flat();
  assert.ok(all.every((n) => Number.isInteger(n) && n >= 0 && n <= 99));
  const usual = all.filter((n) => n >= 5 && n <= 14).length / all.length, mean = all.reduce((a, b) => a + b, 0) / all.length;
  assert.ok(usual > 0.9 && mean > 7 && mean < 12, `${usual} ${mean}`);
});

test('the rules use no clock, no Math.random and nothing of the sim', () => {
  for (const f of ['league', 'league-sim', 'league-form', 'league-growth', 'league-pack', 'league-scorers', 'clubs', 'club-looks', 'rng']) {
    const code = readFileSync(new URL(`../../src/shared/${f}.js`, import.meta.url), 'utf8').replace(/\/\/.*/g, '');
    assert.ok(!/Math\.random|Date\b|performance|document|window|from '\.\.\//.test(code), f);
  }
});
