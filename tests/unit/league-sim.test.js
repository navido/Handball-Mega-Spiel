// How real the simulated results are, measured over whole seasons. The targets are in docs/career-goal.md, "Simulation: how we measure it".
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, isOver, LEAGUES, LENGTHS, levelOf, matchday, matchdays, nextMatch, nextSeason, recordMatchday, table } from '../../src/shared/league.js';
import { simulate } from '../../src/shared/league-sim.js';
import { createRng } from '../../src/shared/rng.js';
import { playMatch } from './sim-bots.js';

const between = (value, low, high, what) => assert.ok(value >= low && value <= high, `${what}: ${value}, expected ${low} to ${high}`);
const share = (list, check) => list.filter(check).length / list.length;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const spread = (list) => { const m = mean(list); return Math.sqrt(mean(list.map((n) => (n - m) ** 2))); };

// The child plays like a team from the middle of its league, so it does not distort the table.
function playSeason(career, rng) {
  while (!isOver(career)) {
    const { level, home } = nextMatch(career), me = levelOf(career, career.team);
    const [h, a] = simulate({ home: home ? me : level, away: home ? level : me, rng, league: 3 });
    career = recordMatchday(career, home ? [h, a] : [a, h]);
  }
  return career;
}
// One entry for each league and season. rank: place by strength of the champion, 0 = the strongest team.
function measure({ teams, legs }, careers) {
  const seasons = [], matches = [];
  for (let seed = 1; seed <= careers; seed++) {
    const career = playSeason(createCareer({ team: 'own', teams, legs, difficulty: 'normal', seed: seed * 977 }), createRng(seed + 5000));
    for (const league of LEAGUES) {
      const rows = table(career, league), level = new Map(rows.map((r) => [r.id, levelOf(career, r.id)]));
      seasons.push({ rows, rank: rows.filter((r) => level.get(r.id) > level.get(rows[0].id)).length });
      for (let day = 1; day <= matchdays(career); day++) for (const m of matchday(career, day, league)) if (!m.mine) matches.push({ goals: m.goals, lead: m.goals[0] - m.goals[1], edge: level.get(m.home) - level.get(m.away) });
    }
  }
  return { seasons, matches };
}
const CAREERS = { '10x1': 400, '18x1': 200, '10x2': 200, '18x2': 100 }; // a short season is more chance and less work, so it needs more of them
const runs = new Map(LENGTHS.map((l) => [l.id, { ...l, ...measure(l, CAREERS[l.id]) }]));

test('goals, draws and the home advantage are like in played matches, for every length', () => {
  for (const { id, matches } of runs.values()) {
    const goals = matches.flatMap((m) => m.goals);
    between(mean(goals), 7.3, 8.4, `${id} goals of a team`);
    between(spread(goals), 1.8, 2.7, `${id} spread of the goals`);
    between(share(goals, (n) => n >= 4 && n <= 12), 0.94, 1, `${id} teams with 4 to 12 goals`);
    assert.ok(goals.every((n) => Number.isInteger(n) && n >= 1 && n <= 16), `${id} no 0 and no 17`);
    between(share(matches, (m) => m.lead === 0), 0.08, 0.13, `${id} draws`);
    between(share(matches, (m) => Math.abs(m.lead) >= 7), 0.03, 0.12, `${id} clear wins`);
    between(share(matches.filter((m) => m.lead), (m) => m.lead > 0), 0.55, 0.6, `${id} home wins of the decided matches`);
  }
});

// The numbers of league-sim.js are set by hand. This tells when the match itself has changed, for example its clock.
test('the results look like the matches of a child against an equal opponent', () => {
  const played = Array.from({ length: 60 }, (_, i) => [...playMatch({ seed: 700 + i, difficulty: 'normal', skill: 'average', level: 0.5 }).match.state.score]).flat();
  const rng = createRng(11), simulated = Array.from({ length: 5000 }, () => simulate({ home: 0.5, away: 0.5, rng, league: 2 })).flat();
  console.log(`# goals of a team: played ${mean(played).toFixed(2)}, simulated ${mean(simulated).toFixed(2)}, spread ${spread(played).toFixed(2)} and ${spread(simulated).toFixed(2)}`);
  between(mean(simulated) - mean(played), -0.9, 0.9, 'more goals than in played matches');
  between(spread(simulated) - spread(played), -0.6, 0.6, 'wider spread than in played matches');
});

test('home teams win more often than guests of the same strength, on every level', () => {
  for (const level of [0, 0.5, 1]) {
    const rng = createRng(7), leads = Array.from({ length: 20000 }, () => { const [h, a] = simulate({ home: level, away: level, rng, league: 2 }); return h - a; });
    between(share(leads.filter(Boolean), (d) => d > 0), 0.56, 0.62, `home wins on level ${level}`);
  }
});

test('the strongest team wins the league in about half of the seasons, a weak one almost never', () => {
  // Fewer matches mean more luck. In a league of 10 the gaps between the teams are wider.
  const best = { '10x1': [0.43, 0.59], '18x1': [0.32, 0.48], '10x2': [0.54, 0.7], '18x2': [0.42, 0.58] };
  for (const { id, teams, seasons } of runs.values()) {
    between(share(seasons, (s) => s.rank === 0), ...best[id], `${id} the strongest team is champion`);
    between(share(seasons, (s) => s.rank < 3), 0.7, 1, `${id} the champion is one of the three strongest`);
    between(share(seasons, (s) => s.rank >= teams - Math.floor(teams / 3)), 0, 0.01, `${id} the champion is from the bottom third`);
  }
});

test('surprises happen, but rarely', () => {
  for (const { id, matches } of runs.values()) {
    const unequal = matches.filter((m) => Math.abs(m.edge) > 0.2); // more than half of the league between them
    between(share(unequal, (m) => m.lead * m.edge < 0), 0.05, 0.14, `${id} wins of the much weaker team`);
  }
});

test('the final tables look real', () => {
  for (const { id, seasons } of runs.values()) {
    const first = seasons.map((s) => s.rows[0]), last = seasons.map((s) => s.rows.at(-1));
    // With 9 matches a perfect season is possible, like in a small real league.
    between(share(first, (r) => r.wins === r.played), 0, id === '10x1' ? 0.15 : 0.02, `${id} champions who won everything`);
    between(share(last, (r) => r.points === 0), 0, id === '10x1' ? 0.15 : 0.02, `${id} last teams without a point`);
    between(mean(first.map((r) => r.points / r.played / 2)), 0.75, 0.9, `${id} points of the champion`);
    between(mean(last.map((r) => r.points / r.played / 2)), 0.1, 0.25, `${id} points of the last team`);
    if (id === '18x2') between(mean(seasons.map((s) => new Set(s.rows.map((r) => r.points)).size)), 11, 18, `${id} different numbers of points`);
  }
});

test('the results stay plausible over many seasons with promotion and relegation', () => {
  const rng = createRng(3);
  let career = createCareer({ team: 'own', teams: 18, legs: 1, difficulty: 'easy', seed: 4 });
  for (let i = 0; i < 20; i++) {
    career = playSeason(career, rng);
    for (const league of LEAGUES) {
      const rows = table(career, league);
      between(mean(rows.map((r) => r.goalsFor / r.played)), 7.1, 8.6, `goals in season ${i + 1}`);
      between(rows[0].points - rows.at(-1).points, 12, 34, `points between first and last in season ${i + 1}`);
    }
    career = nextSeason(career);
  }
});

test('the same seed gives the same results, another one does not', () => {
  const day = (seed) => { const rng = createRng(seed); return Array.from({ length: 50 }, () => simulate({ home: 0.7, away: 0.6, rng, league: 1 })); };
  assert.deepEqual(day(1), day(1));
  assert.notDeepEqual(day(1), day(2));
});
