// How hard and how fair the Eurotops are, measured over many cups with fixed seeds. Each target is the range behind a measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAGUE_LEVELS, OWN } from '../../src/shared/clubs.js';
import { EURO_CLUBS, euroClubOf } from '../../src/shared/euro-clubs.js';
import { EURO_LEVELS, euroLevel, euroLevelIn, simulateTie } from '../../src/shared/euro-sim.js';
import { cupRound, cupStatus, cupWinner, drawCup, groupTable, isCupOver, playRound, ROUNDS } from '../../src/shared/euro.js';
import { createCareer, isOver, levelOf, nextMatch, nextSeason, recordMatch } from '../../src/shared/league.js';
import { createRng } from '../../src/shared/rng.js';
import { careerIn } from '../../dev/ui/states.js';

const between = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}, expected ${low} to ${high}`);
const share = (list, check) => list.filter(check).length / list.length;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const IDS = EURO_CLUBS.map((c) => c.id), isGerman = (id) => !euroClubOf(id);
const play = (germans, level, rng) => { let cup = drawCup({ germans, level, rng }); while (!isCupOver(cup)) cup = playRound(cup, { level, rng }); return cup; };

// The child stays in league 3, so two other German clubs play. Their strengths come out of real careers, and each season is played many times.
// strength: 'start' = the same European strengths in every season, 'years' = they change.
const seasons = [];
for (let seed = 1; seed <= 12; seed++) {
  let c = createCareer({ team: OWN, teams: seed % 3 ? 10 : 18, legs: 1, seed: seed * 977 });
  for (let nr = 1; nr <= 4; nr++) {
    const germans = c.season.euro.groups.flat().filter(isGerman);
    seasons.push({ seed: c.seed, nr, germans, levels: new Map(germans.map((id) => [id, levelOf(c, id)])) });
    if (nr < 4) { while (!isOver(c)) c = recordMatch(c, { score: [5, 11] }); c = nextSeason(c); }
  }
}
const cups = (strength, times = 50) => seasons.flatMap((s, i) => {
  const rng = createRng(i + 1), level = (id) => s.levels.get(id) ?? (strength === 'years' ? euroLevelIn(id, s) : euroLevel(id));
  return Array.from({ length: times }, () => ({ ...s, level, cup: play(s.germans, level, rng) }));
});
const RUNS = { start: cups('start'), years: cups('years') };
const titles = (list, ids) => share(list, ({ cup }) => ids.includes(cupWinner(cup)));

test('a German club wins about one cup in five when the child is not in it', () => {
  for (const [name, list] of Object.entries(RUNS)) {
    const clubs = list.flatMap(({ cup, germans }) => germans.map((id) => cupStatus(cup, id).stage)), won = share(clubs, (s) => s === 'winner') * 2;
    const quarter = share(clubs, (s) => s !== 'group'), final = share(clubs, (s) => s === 'final' || s === 'winner');
    console.log(`# ${name}: a German club wins ${won.toFixed(3)}, one club reaches the quarter-final ${quarter.toFixed(3)}, the final ${final.toFixed(3)}`);
    between(won, 0.12, 0.24, `${name}: titles of both together`);
    between(quarter, 0.5, 0.68, `${name}: a German club survives the group`);
    between(final, 0.12, 0.24, `${name}: a German club in the final`);
  }
});

test('strong European teams win clearly more often, weak ones almost never, nobody always', () => {
  const won = IDS.map((id) => titles(RUNS.start, [id]));
  console.log(`# start: ${IDS.map((id, i) => `${id} ${(won[i] * 100).toFixed(1)}`).join(', ')}`);
  between(won[0], 0.15, 0.25, 'the strongest');
  between(titles(RUNS.start, IDS.slice(0, 4)), 0.48, 0.66, 'the best four');
  between(titles(RUNS.start, IDS.slice(4, 10)), 0.17, 0.33, 'the middle');
  between(titles(RUNS.start, IDS.slice(10)), 0.001, 0.04, 'the last four');
  // In the long run the place in the document still shows, but everybody has a chance.
  const long = [IDS.slice(0, 4), IDS.slice(4, 10), IDS.slice(10)].map((ids) => titles(RUNS.years, ids) / ids.length);
  assert.ok(long[0] > long[1] * 1.5 && long[1] > long[2] * 1.5 && long[2] > 0, `${long}`);
});

test('the strengths change: season 1 is the document, then other favourites come, and the cup stays as hard', () => {
  const favourites = [], stays = [], first = [], champions = [], most = [];
  for (let seed = 1; seed <= 100; seed++) {
    const seen = [], winners = [];
    for (let nr = 1; nr <= 10; nr++) {
      const now = new Map(IDS.map((id) => [id, euroLevelIn(id, { seed, nr })])), level = (id) => now.get(id) ?? 0.93;
      if (nr === 1) assert.deepEqual([...now.values()], IDS.map(euroLevel));
      assert.deepEqual([...now.values()].sort(), IDS.map(euroLevel).sort(), 'the same ladder in every season');
      seen.push(IDS.find((id) => now.get(id) === EURO_LEVELS[1]));
      winners.push(cupWinner(play(['kiel', 'berlin'], level, createRng(seed * 100 + nr))));
    }
    favourites.push(new Set(seen).size); first.push(share(seen, (id) => id === IDS[0]));
    for (let i = 1; i < 10; i++) stays.push(Number(seen[i] === seen[i - 1]));
    champions.push(new Set(winners).size); most.push(Math.max(...winners.map((id) => winners.filter((w) => w === id).length)));
  }
  console.log(`# ten seasons: ${mean(favourites).toFixed(1)} favourites, ${mean(champions).toFixed(1)} winners, at most ${Math.max(...most)} titles for one, the favourite stays ${mean(stays).toFixed(2)}`);
  between(mean(favourites), 2.3, 4.5, 'favourites in ten seasons');
  between(mean(stays), 0.4, 0.75, 'the favourite is the same as last year');
  between(mean(first), 0.35, 0.7, 'the first team of the document is the favourite');
  between(mean(champions), 5.5, 8, 'winners in ten seasons');
  between(Math.max(...most), 3, 7, 'titles of one team in ten seasons');
  assert.ok(seasons.some((s) => s.nr > 1 && euroLevelIn(IDS[0], s) !== euroLevelIn(IDS[0], { seed: s.seed + 1, nr: s.nr })), 'another career, other years');
});

test('the draw: no easy and no impossible group, and other opponents every season', () => {
  const sums = [], germanGroups = new Set(), other = new Map();
  for (let seed = 1; seed <= 2000; seed++) {
    const { groups } = drawCup({ germans: ['kiel', 'berlin'], level: (id) => (isGerman(id) ? 0.1 : euroLevel(id)), rng: createRng(seed) });
    for (const g of groups) {
      const places = g.filter((id) => !isGerman(id)).map((id) => euroClubOf(id).place);
      assert.equal(new Set(g.map((id) => euroClubOf(id)?.country ?? 'germany')).size, 4);
      assert.deepEqual([[1, 4], [7, 10], [11, 14]].map(([low, high]) => places.filter((p) => p >= low && p <= high).length), [1, 1, 1], 'one team of each pot');
      if (!g.includes('kiel')) continue;
      sums.push(mean(places.map((p) => euroLevel(IDS[p - 1]))));
      germanGroups.add([...g].sort().join());
      for (const id of g) other.set(id, (other.get(id) || 0) + 1);
    }
  }
  between(Math.min(...sums), 0.85, 1, 'the easiest group of a German club');
  between(Math.max(...sums), 0, 0.95, 'the hardest group of a German club');
  assert.equal(germanGroups.size, 60); // 4 x 4 x 4 groups, without the 4 where Paris and Nantes would meet
  // Equal chances are 0.25. Veszprém has 0.33, because it never stands in the group of Szeged, and there is no German club either.
  for (const id of [...IDS.slice(0, 4), ...IDS.slice(6)]) between(other.get(id) / 2000, 0.18, 0.37, `${id} is in the group`);
});

test('goals, draws and shoot-outs look like in the league', () => {
  const groups = RUNS.start.flatMap(({ cup }) => cup.results.slice(0, 3).flat()), knockout = RUNS.start.flatMap(({ cup }) => cup.results.slice(3).flat()), goals = groups.flat();
  between(mean(goals), 8.5, 9.8, 'goals of a team');
  between(share(goals, (n) => n >= 5 && n <= 14), 0.94, 1, '5 to 14 goals');
  between(share(groups, ([a, b]) => a === b), 0.08, 0.14, 'draws in the groups');
  between(share(groups, ([a, b]) => Math.abs(a - b) >= 7), 0.02, 0.12, 'clear wins');
  const shootouts = knockout.filter((m) => m.length === 4).map((m) => m.slice(2).sort((a, b) => b - a)), named = (...list) => share(shootouts, (s) => list.includes(s.join(':')));
  between(shootouts.length / knockout.length, 0.09, 0.15, 'knockout matches with a shoot-out');
  between(named('4:3', '5:4', '4:2', '3:2', '5:3', '3:1'), 0.68, 0.85, 'the usual results');
  between(named('6:5', '7:6', '8:7'), 0.07, 0.2, 'long ones');
  between(share(shootouts, ([a]) => a > 10), 0, 0.03, 'endless ones');
  const rng = createRng(1), strong = Array.from({ length: 12000 }, () => simulateTie({ home: 1, away: 0.82, rng, neutral: true, knockout: true })).filter((m) => m.shootout);
  between(share(strong, (m) => m.shootout[0] > m.shootout[1]), 0.56, 0.72, 'the much stronger team wins a shoot-out');
});

test('equal points decide a group often, lots almost never', () => {
  const tables = RUNS.start.flatMap(({ cup }) => [0, 1, 2, 3].map((g) => groupTable(cup, g)));
  const same = (...keys) => share(tables, ([, b, c]) => keys.every((k) => b[k] === c[k]));
  between(same('points'), 0.2, 0.4, 'places 2 and 3 with equal points');
  between(same('points', 'diff', 'goalsFor'), 0, 0.01, 'places 2 and 3 equal in everything');
  between(mean(tables.map((t) => t[1].points)), 3.5, 4.3, 'points of the second place');
});

test('the opponents of the child are clearly harder than in league 1, and harder from round to round', () => {
  // In real careers: what nextMatch() hands to the match.
  const met = { league: [], group: [], quarter: [], semi: [], final: [] };
  for (let seed = 1; seed <= 12; seed++) {
    let c = careerIn('draw', { seed, teams: seed % 3 ? 10 : 18 });
    while (!isOver(c)) { const next = nextMatch(c); met[next.stage || 'league'].push(next.level); c = recordMatch(c, { score: [12, 7] }); }
  }
  for (const [k, v] of Object.entries(met)) console.log(`# ${k}: level ${Math.min(...v).toFixed(2)} to ${Math.max(...v).toFixed(2)}, mean ${mean(v).toFixed(3)}`);
  between(mean(met.league), 0.77, 0.83, 'league 1');
  between(mean(met.group), 0.88, 0.93, 'group');
  for (const k of ['quarter', 'semi', 'final']) between(mean(met[k]), 0.9, 0.98, k);
  assert.ok(Object.values(met).flat().every((v) => v <= LEAGUE_LEVELS[1][1]), 'never harder than the strongest club of league 1, so it is as fair on every difficulty');
  // The steps between the knockout rounds are small, so they need many cups. The child wins everything.
  const ways = Object.fromEntries(Object.keys(met).slice(1).map((k) => [k, []]));
  for (const [i, s] of RUNS.start.entries()) {
    const [id] = s.germans, rng = createRng(i + 1);
    let cup = drawCup({ ...s, rng });
    for (const [r, stage] of ROUNDS.entries()) {
      const { home, away } = cupRound(cup, r + 1).find((m) => m.home === id || m.away === id);
      ways[stage].push(s.level(home === id ? away : home));
      cup = playRound(cup, { level: s.level, rng, own: { id, goals: [12, 7], shootout: null } });
    }
    assert.equal(cupWinner(cup), id);
  }
  const [group, quarter, semi, final] = Object.values(ways).map(mean);
  console.log(`# ${RUNS.start.length} cups: group ${group.toFixed(3)}, quarter-final ${quarter.toFixed(3)}, semi-final ${semi.toFixed(3)}, final ${final.toFixed(3)}`);
  assert.ok(group + 0.01 < quarter && quarter + 0.01 < semi && semi + 0.003 < final, `${[group, quarter, semi, final]}`);
});

test('a team at home in a quarter-final is the winner of its group, and wins more often', () => {
  const quarters = RUNS.start.flatMap(({ cup }) => cupRound(cup, 4));
  between(share(quarters, (m) => { const [a, b] = m.shootout || m.goals; return a > b; }), 0.54, 0.7, 'wins at home');
});
