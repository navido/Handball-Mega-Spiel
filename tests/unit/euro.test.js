// The Eurotops: the cup itself (euro.js), and the cup inside of a career (league.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLUBS, LEAGUE_LEVELS, OWN } from '../../src/shared/clubs.js';
import { EURO_CLUBS, euroClubOf } from '../../src/shared/euro-clubs.js';
import { EURO_LEVELS, euroLevel, euroLevelIn, simulateTie } from '../../src/shared/euro-sim.js';
import {
  cleanCup, cupRound, cupStatus, cupTree, cupWinner, drawCup, euroDays, groupTable, isCupOver, playRound, podiumOf, roundsPlayed, seasonPlan, STAGES, winnerOfMatch,
} from '../../src/shared/euro.js';
import { cleanCareers, createCareer, inEuro, isOver, LENGTHS, matchdays, nextMatch, nextSeason, pairing, played, recordEuro, recordMatch, recordMatchday, seasonEnd, table } from '../../src/shared/league.js';
import { createRng } from '../../src/shared/rng.js';
import { isResult } from '../../src/shared/shootout.js';
import { careerIn, KINDS, playUntil } from '../../dev/ui/states.js';

const copy = (v) => JSON.parse(JSON.stringify(v));
const sorted = (list) => [...list].sort();
const level = (id) => (euroClubOf(id) ? euroLevel(id) : 0.9), germans = ['kiel', 'berlin'];
const draw = (seed) => drawCup({ germans, level, rng: createRng(seed) });
const playAll = (cup, seed = 1) => { const rng = createRng(seed); while (!isCupOver(cup)) cup = playRound(cup, { level, rng }); return cup; };

test('the calendar: six rounds between the matchdays, never two at once, the final before the last day', () => {
  assert.deepEqual(Object.fromEntries(LENGTHS.map((l) => [l.matches, euroDays(l.matches)])), { 9: [1, 3, 4, 5, 7, 8], 17: [3, 5, 8, 11, 13, 16], 18: [3, 6, 9, 11, 14, 17], 34: [6, 11, 17, 22, 28, 33] });
  for (const { matches } of LENGTHS) {
    const plan = seasonPlan(matches);
    assert.deepEqual(plan.filter((p) => p.competition === 'league').map((p) => p.day), Array.from({ length: matches }, (_, i) => i + 1));
    assert.deepEqual(plan.filter((p) => p.competition === 'euro').map((p) => p.round), [1, 2, 3, 4, 5, 6]);
    assert.ok(plan.every((p, i) => p.competition === 'league' || (plan[i - 1].competition === 'league' && plan[i + 1].competition === 'league')));
  }
});

test('the draw: 16 teams in four groups, and nobody meets a team of the same country there', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const cup = draw(seed);
    assert.deepEqual(cup.groups.map((g) => g.length), [4, 4, 4, 4]);
    assert.deepEqual(sorted(cup.groups.flat()), sorted([...germans, ...EURO_CLUBS.map((c) => c.id)]));
    for (const g of cup.groups) assert.equal(new Set(g.map((id) => euroClubOf(id)?.country ?? 'germany')).size, 4);
    assert.deepEqual(draw(seed), cup);
  }
  assert.notDeepEqual(draw(1), draw(2));
});

test('the draw: the German clubs are never in one group, however strong or weak they are', () => {
  for (const [a, b] of [[0, 0], [1, 1], [0.6, 1], [0.8, 0.8]]) for (let seed = 1; seed <= 100; seed++) {
    const { groups } = drawCup({ germans, level: (id) => ({ kiel: a, berlin: b })[id] ?? euroLevel(id), rng: createRng(seed) });
    assert.ok(!groups.some((g) => germans.every((id) => g.includes(id))));
    // Pots by strength: one of the four strongest and one of the four weakest European teams in every group
    for (const g of groups) for (const [low, high] of [[1, 4], [11, 14]]) assert.equal(g.filter((id) => euroClubOf(id)?.place >= low && euroClubOf(id)?.place <= high).length, 1);
  }
});

test('equal points in a group: difference, goals, the matches against each other, the draw', () => {
  const ids = ['a', 'b', 'c', 'd'], order = (...rounds) => groupTable({ groups: [ids], results: rounds }, 0).map((r) => r.id).join('');
  // The matches: a-d b-c, d-b c-a, c-d a-b
  assert.equal(order([[9, 5], [9, 5]], [[5, 9], [5, 9]], [[7, 7], [7, 7]]), 'abcd', 'equal in everything and a draw against each other: the draw of the groups');
  assert.equal(order([[9, 5], [8, 5]], [[5, 9], [5, 9]], [[7, 7], [7, 7]]), 'abcd', 'the difference');
  assert.equal(order([[9, 5], [10, 6]], [[5, 9], [5, 9]], [[7, 7], [7, 7]]), 'bacd', 'the goals');
  // a and b: 4 points, 21:19 goals. b has won against a, so the draw does not count
  assert.equal(order([[8, 6], [5, 6]], [[6, 9], [6, 7]], [[7, 7], [6, 7]]), 'bacd', 'the match against each other');
  // a, b and c have beaten each other in a circle with equal goals: the draw decides, and the order is a real one
  assert.equal(order([[9, 5], [8, 7]], [[5, 9], [8, 7]], [[9, 5], [8, 7]]), 'abcd', 'a circle');
});

test('the strength of the European teams changes with the seasons, and only with the seed and the season', () => {
  const ids = EURO_CLUBS.map((c) => c.id), year = (seed, nr) => ids.map((id) => euroLevelIn(id, { seed, nr }));
  assert.deepEqual([euroLevel(ids[0]), euroLevel(ids.at(-1))], [EURO_LEVELS[1], EURO_LEVELS[0]]);
  assert.ok(ids.every((id, i) => !i || euroLevel(id) < euroLevel(ids[i - 1])));
  for (const seed of [0, 1, 4294967295]) {
    assert.deepEqual(year(seed, 1), ids.map(euroLevel));
    for (const nr of [2, 3, 50, 9999]) { assert.deepEqual(year(seed, nr), year(seed, nr)); assert.notDeepEqual(year(seed, nr), year(seed, nr - 1)); assert.equal(new Set(year(seed, nr)).size, 14); }
  }
  assert.notDeepEqual(year(1, 5), year(2, 5));
});

test('a cup: everybody meets everybody in the group, the best two go on, then the winners', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const start = draw(seed), before = copy(start), cup = playAll(start, seed);
    assert.deepEqual(start, before);
    assert.deepEqual(cup.results.map((r) => r.length), [8, 8, 8, 4, 2, 1]);
    const met = [1, 2, 3].flatMap((r) => cupRound(cup, r)).map((m) => sorted([m.home, m.away]).join());
    assert.equal(new Set(met).size, 24);
    const tables = [0, 1, 2, 3].map((g) => groupTable(cup, g)), { quarter, semi, final } = cupTree(cup);
    for (const rows of tables) {
      assert.ok(rows.every((r, i) => r.place === i + 1 && r.played === 3 && r.points === r.wins * 2 + r.draws && (!i || rows[i - 1].points >= r.points)));
      assert.equal(rows.reduce((sum, r) => sum + r.points, 0), 12);
      assert.deepEqual(rows.map((r) => r.zone), ['next', 'next', null, null]);
    }
    assert.deepEqual(sorted(quarter.flatMap((m) => [m.home, m.away])), sorted(tables.flatMap((rows) => rows.slice(0, 2).map((r) => r.id))));
    for (const m of quarter) assert.ok(tables.some((rows) => rows[0].id === m.home) && tables.some((rows) => rows[1].id === m.away), 'the winner of a group is at home');
    assert.deepEqual(semi.flatMap((m) => [m.home, m.away]), quarter.map(winnerOfMatch));
    assert.deepEqual(final.flatMap((m) => [m.home, m.away]), semi.map(winnerOfMatch));
    assert.deepEqual([final[0].neutral, semi[0].neutral, quarter[0].neutral], [true, false, false]);
    for (const m of [...quarter, ...semi, ...final]) assert.ok(winnerOfMatch(m) && !!m.shootout === (m.goals[0] === m.goals[1]) && (!m.shootout || isResult(m.shootout)));
    assert.equal(cupWinner(cup), winnerOfMatch(final[0]));
    const podium = podiumOf(cup);
    assert.ok(new Set(podium).size === 3 && podium[0] === cupWinner(cup) && podium.every((id) => semi.some((m) => m.home === id || m.away === id)));
    assert.deepEqual(STAGES.map((s) => cup.groups.flat().filter((id) => cupStatus(cup, id).stage === s).length), [8, 4, 2, 1, 1]);
    assert.deepEqual(cup.groups.flat().filter((id) => cupStatus(cup, id).alive), [cupWinner(cup)]);
    assert.deepEqual(cleanCup(copy(cup), germans), cup);
  }
});

test('before a round is known, its places are empty', () => {
  const cup = draw(1);
  assert.ok(cupRound(cup, 4).every((m) => m.home === null && m.away === null && m.goals === null));
  assert.deepEqual([cupWinner(cup), podiumOf(cup), cupStatus(cup, 'kiel'), cupStatus(cup, 'aue')], [null, null, { stage: 'group', alive: true }, null]);
  assert.ok(groupTable(cup, 0).every((r) => r.played === 0));
  assert.equal(groupTable(playAll(cup), 0, 2)[0].played, 2);
});

test('simulated ties: a knockout match has a winner, and the final no home advantage', () => {
  const rng = createRng(1), N = 6000, wins = (o) => { let n = 0; for (let i = 0; i < N; i++) { const { goals, shootout } = simulateTie({ home: 0.8, away: 0.8, rng, knockout: true, ...o }), [a, b] = shootout || goals; assert.notEqual(a, b); n += a > b; } return n / N; };
  const home = wins({}), final = wins({ neutral: true });
  assert.ok(home > 0.53 && Math.abs(final - 0.5) < 0.025, `${home} ${final}`);
  assert.ok(Array.from({ length: 500 }, () => simulateTie({ home: 0.8, away: 0.8, rng })).every((m) => m.shootout === null));
});

// --- Inside of a career ---

test('places 1 and 2 of league 1 play in the Eurotops of the next season, also without the child', () => {
  for (const { teams, legs } of LENGTHS) {
    let c = createCareer({ team: OWN, teams, legs, seed: teams + legs });
    const strongest = CLUBS.slice(0, 2).map((x) => x.id);
    for (const id of strongest) assert.ok(inEuro(c, id));
    for (let n = 0; n < 3; n++) {
      assert.equal(inEuro(c), false);
      const days = euroDays(matchdays(c));
      while (!isOver(c)) {
        assert.equal(nextMatch(c).competition, 'league');
        c = recordMatch(c, { score: [6, 11] });
        assert.equal(roundsPlayed(c.season.euro), days.filter((d) => d <= played(c)).length);
      }
      const top = table(c, 1).slice(0, 2).map((r) => r.id), end = seasonEnd(c), winner = cupWinner(c.season.euro);
      assert.deepEqual(end.euro, { next: top, qualified: false, winner, stage: null });
      c = nextSeason(c);
      assert.ok(top.every((id) => inEuro(c, id)) && roundsPlayed(c.season.euro) === 0);
      assert.deepEqual(c.history.at(-1).euro, { winner, stage: null });
    }
  }
});

test('the child plays its Eurotops between the matchdays, in the order of the calendar', () => {
  for (const { teams, legs } of LENGTHS) {
    let c = careerIn('draw', { teams, legs }), seen = [];
    assert.ok(inEuro(c));
    while (!isOver(c)) {
      const next = nextMatch(c), before = copy(c), { home, away, opponent } = pairing(c);
      assert.deepEqual([next.opponent, next.home], [opponent, home === OWN]);
      assert.ok([home, away].includes(OWN) && next.level >= LEAGUE_LEVELS[1][0] && next.level <= 1 && next.help === false);
      seen.push(next.competition === 'euro' ? { competition: 'euro', round: next.round } : { competition: 'league', day: next.day });
      assert.deepEqual([next.knockout, next.neutral], next.competition === 'euro' ? [next.round > 3, next.round === 6] : [false, false]);
      c = recordMatch(c, { score: [12, 7] });
      assert.deepEqual([played(c) - played(before), roundsPlayed(c.season.euro) - before.season.euro.results.length], next.competition === 'euro' ? [0, 1] : [1, 0]);
      if (next.competition === 'euro') assert.deepEqual(cupRound(c.season.euro, next.round).find((m) => m.home === OWN || m.away === OWN).goals, next.home ? [12, 7] : [7, 12]);
    }
    assert.deepEqual(seen, seasonPlan(matchdays(c)));
    assert.deepEqual([seasonEnd(c).euro.winner, seasonEnd(c).euro.stage, seasonEnd(c).euro.qualified], [OWN, 'winner', true]);
    const next = nextSeason(c);
    assert.deepEqual(next.history.at(-1).euro, { winner: OWN, stage: 'winner' });
  }
});

test('a child that is out goes on in the league, and the cup without it', () => {
  let c = careerIn('out');
  assert.deepEqual(cupStatus(c.season.euro, OWN), { stage: 'group', alive: false });
  while (!isOver(c)) { assert.equal(nextMatch(c).competition, 'league'); c = recordMatch(c, { score: [12, 7] }); }
  assert.ok(isCupOver(c.season.euro) && cupWinner(c.season.euro) !== OWN);
  assert.equal(seasonEnd(c).euro.stage, 'group');
});

test('a draw of the child in a knockout match is decided by its shoot-out', () => {
  const c = careerIn('quarter'), { home, round } = nextMatch(c), own = (x) => cupRound(x.season.euro, round).find((m) => m.home === OWN || m.away === OWN);
  const won = recordMatch(c, { score: [9, 9], shootout: [4, 3] }), lost = recordMatch(c, { score: [9, 9], shootout: [2, 3] });
  assert.deepEqual([own(won).goals, own(won).shootout], [[9, 9], home ? [4, 3] : [3, 4]]);
  assert.deepEqual([cupStatus(won.season.euro, OWN), cupStatus(lost.season.euro, OWN)], [{ stage: 'semi', alive: true }, { stage: 'quarter', alive: false }]);
  for (const bad of [undefined, null, [3, 3], [1], 'x']) assert.ok(isResult(own(recordMatch(c, { score: [9, 9], shootout: bad })).shootout), 'somebody always wins');
  assert.equal(own(recordMatch(c, { score: [9, 8], shootout: [1, 2] })).shootout, null);
  const league = careerIn('draw');
  assert.equal(recordEuro(league, [9, 3]), league); // the league comes first
});

test('the same seed and the same results give the same cup, and the past never changes', () => {
  const play = (seed) => playUntil(careerIn('draw', { seed }), () => false).season.euro;
  assert.deepEqual(play(3), play(3));
  assert.notDeepEqual(play(3), play(4));
  const c = careerIn('final'), other = { ...c, seed: 1 };
  assert.deepEqual(cleanCareers({ slots: [copy(other)] }).slots[0].season.euro, c.season.euro);
});

test('a cup in a save survives JSON, and broken rounds are played again', () => {
  for (const kind of KINDS) { const c = careerIn(kind); assert.deepEqual(cleanCareers({ slots: [copy(c)] }).slots[0], c, kind); }
  const c = careerIn('final'), { results } = c.season.euro, clean = (euro) => cleanCareers({ slots: [{ ...copy(c), season: { ...copy(c.season), euro } }] }).slots[0];
  for (const [i, bad] of [[1, null], [3, [[7, 7]]], [4, [[5, 5], [6, 4]]], [0, 'x'], [2, results[2].map(() => [9, 9, 1, 2])]]) {
    const broken = copy(c.season.euro); broken.results[i] = bad;
    const back = clean(broken);
    assert.deepEqual(back.season.euro.results, results.slice(0, i), `round ${i + 1}`);
    assert.equal(nextMatch(back).round, i + 1);
    assert.deepEqual(clean(copy(back.season.euro)), back);
  }
  for (const bad of [undefined, 5, {}, { groups: [] }, { groups: [[], [], [], []] }, { ...c.season.euro, groups: c.season.euro.groups.map((g) => g.map((id) => (id === 'athen' ? 'skopje' : id))) }]) {
    const back = clean(bad); // the child would have missed matches: no cup in this season
    assert.deepEqual([back.season.euro, nextMatch(back).competition, back.season.results.length], [null, 'league', c.season.results.length]);
    const end = playUntil(back, () => false);
    assert.deepEqual([seasonEnd(end).euro.winner, seasonEnd(end).euro.stage, 'euro' in nextSeason(end).history.at(-1)], [null, null, false]);
    assert.ok(inEuro(nextSeason(end)));
  }
  const old = careerIn('years'), raw = copy(old);
  Object.assign(raw.history[3], { euro: { winner: 'nope', stage: 'final' } }); raw.history[4].euro.stage = 'x';
  const { history } = cleanCareers({ slots: [raw] }).slots[0];
  assert.deepEqual([history[3].euro, history[4].euro, history[5]], [undefined, { winner: old.history[4].euro.winner, stage: null }, old.history[5]]);
});

test('saves of versions 5.5 and 5.6 go on', () => {
  for (const version of ['5.5', '5.6']) {
    const raw = JSON.parse(readFileSync(new URL(`./fixtures/careers-${version}.json`, import.meta.url), 'utf8')), saves = cleanCareers(raw);
    assert.deepEqual(cleanCareers(copy(saves)), saves);
    saves.slots.forEach((c, i) => {
      const old = raw.slots[i];
      if (!old) { assert.equal(c, null); return; }
      for (const key of ['team', 'leagues', 'clubs', 'history']) assert.deepEqual(c[key], old[key], `${version} ${i} ${key}`);
      for (const key of ['nr', 'lists', 'plan', 'results']) assert.deepEqual(c.season[key], old.season[key], `${version} ${i} ${key}`);
      if (version === '5.6') assert.deepEqual(c.season.scorers, old.season.scorers);
      if (!isOver(c)) assert.equal(nextMatch(c).competition, 'league');
      let next = nextSeason(playUntil(c, () => false));
      assert.ok(next.season.euro && next.season.nr === old.season.nr + 1);
      next = nextSeason(playUntil(next, () => false));
      assert.ok(next.history.at(-1).euro.winner);
    });
  }
  const [fresh, over, middle] = cleanCareers(JSON.parse(readFileSync(new URL('./fixtures/careers-5.6.json', import.meta.url), 'utf8'))).slots;
  assert.ok(inEuro(fresh) && nextMatch(recordMatch(fresh, { score: [9, 4] })).competition === 'euro'); // the champion of last season has not played yet: it is in
  assert.ok(isOver(over) && !inEuro(over) && cupWinner(over.season.euro) && seasonEnd(over).euro.qualified); // the cup without the child was played to the end
  assert.equal(middle.season.euro, null); // it would have missed matches
});

test('recordMatchday() is only the league: a match of the Eurotops waits for the child', () => {
  let c = careerIn('next');
  c = recordMatchday(c, [9, 8]);
  assert.deepEqual([nextMatch(c).competition, nextMatch(c).round], ['euro', 1]);
  while (!isOver(c)) c = recordMatchday(c, [9, 8]);
  assert.equal(nextMatch(c), null);
  assert.equal(nextSeason(c).season.nr, c.season.nr + 1);
});

test('the Eurotops use no clock, no Math.random and nothing of the sim', () => {
  for (const f of ['euro', 'euro-sim', 'euro-clubs', 'euro-looks', 'shootout']) {
    const code = readFileSync(new URL(`../../src/shared/${f}.js`, import.meta.url), 'utf8').replace(/\/\/.*/g, '');
    assert.ok(!/Math\.random|Date\b|performance|document|window|from '\.\.\/|from '\.\/league\.js'/.test(code), f);
  }
});
