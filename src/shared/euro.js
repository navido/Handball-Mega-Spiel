// The rules of the Eurotops, the cup of the best 16 teams in Europe: draw, rounds, group tables, knockout tree, calendar.
// No DOM, no Math.random, no clock. Every function leaves its arguments alone. See docs/architecture.md, "Eurotops".
// league.js calls this file and keeps the cup in the running season. This file never imports league.js.
//
// A cup, as it is saved in career.season.euro:
//   { groups: [4 x [4 ids]],                          the draw
//     results: [round - 1][match] = [goals of home, goals of away] or, after a shoot-out, [goals, goals, shoot-out, shoot-out] }   only finished rounds
import { EURO_CLUBS, euroClubOf } from './euro-clubs.js';
import { simulateShootout, simulateTie } from './euro-sim.js';
import { isResult } from './shootout.js';

export const STAGES = ['group', 'quarter', 'semi', 'final', 'winner']; // how far a team has come
export const ROUNDS = ['group', 'group', 'group', 'quarter', 'semi', 'final']; // stage of the rounds 1..6
export const GERMANS = 2; // clubs of league 1 that play in it
const GROUP_SIZE = 4, NEXT = 2; // the best two of a group go on
// The three rounds of a group: [home, away], places in the list of the group
const PLAN = [[[0, 3], [1, 2]], [[3, 1], [2, 0]], [[2, 3], [0, 1]]];
// [group, place] of both teams. The winner of a group plays at home, and two teams of one group can only meet again in the final.
const QUARTERS = [[[0, 1], [1, 2]], [[2, 1], [3, 2]], [[1, 1], [0, 2]], [[3, 1], [2, 2]]];

// --- Calendar ---

// Round i + 1 is played after this matchday of the league. days: 9, 17, 18 or 34. The last round is always before the last matchday.
export const euroDays = (days) => ROUNDS.map((_, i) => Math.round((i + 1) * (days - 1) / ROUNDS.length));
// The whole season in the right order: [{ competition: 'league', day } | { competition: 'euro', round }]
export const seasonPlan = (days) => Array.from({ length: days }, (_, i) => {
  const round = euroDays(days).indexOf(i + 1) + 1;
  return [{ competition: 'league', day: i + 1 }, ...(round ? [{ competition: 'euro', round }] : [])];
}).flat();

// --- The cup ---

// germans: [2 ids], level(id) -> 0..1. Four pots, one team of each pot in every group, and teams of one country never meet in a group.
// The German clubs are always in pot 2, whatever their strength is: so they never share a group, and a child, whose own strength
// nobody knows, does not land in the last pot, where it would meet the three strongest teams. The others fill the pots by strength.
const GERMAN_POT = 1;
export function drawCup({ germans, level, rng }) {
  const ids = EURO_CLUBS.map((c) => c.id).sort((a, b) => level(b) - level(a) || (a < b ? -1 : 1));
  ids.splice(GERMAN_POT * GROUP_SIZE + GROUP_SIZE - germans.length, 0, ...germans);
  const land = (id) => euroClubOf(id)?.country ?? 'germany', groups = [[], [], [], []];
  for (let pot = 0; pot < GROUP_SIZE; pot++) {
    // All ways to share this pot where no country meets itself. There always is one: a country has two teams at most.
    const ways = orders(ids.slice(pot * 4, pot * 4 + 4)).filter((way) => way.every((id, g) => !groups[g].some((other) => land(other) === land(id))));
    rng.pick(ways).forEach((id, g) => groups[g].push(id));
  }
  return { groups: groups.map((g) => rng.pick(orders(g))), results: [] };
}
const orders = (list) => (list.length < 2 ? [list] : list.flatMap((id, i) => orders(list.filter((_, k) => k !== i)).map((rest) => [id, ...rest])));

export const roundsPlayed = (cup) => cup.results.length;
export const isCupOver = (cup) => roundsPlayed(cup) >= ROUNDS.length;
export const isIn = (cup, id) => cup.groups.some((g) => g.includes(id));

// The matches of a round, 1..6. Ids are null as long as nobody knows who plays.
// -> [{ home, away, goals: [home, away] | null, shootout: [home, away] | null, group: 0..3 | null, neutral: bool }]
//    8 matches in rounds 1..3 (two for each group, in the order of the groups), then 4, 2 and 1
export function cupRound(cup, round) {
  const stage = ROUNDS[round - 1];
  const pairs = stage === 'group' ? cup.groups.flatMap((ids) => PLAN[round - 1].map((p) => p.map((i) => ids[i])))
    : stage === 'quarter' ? QUARTERS.map((pair) => pair.map(([g, place]) => (roundsPlayed(cup) >= PLAN.length ? groupTable(cup, g)[place - 1].id : null)))
      : inPairs(cupRound(cup, round - 1).map(winnerOfMatch));
  return pairs.map(([home, away], i) => {
    const r = cup.results[round - 1]?.[i];
    return { home, away, goals: r ? r.slice(0, 2) : null, shootout: r?.length === 4 ? r.slice(2) : null, group: stage === 'group' ? Math.floor(i / 2) : null, neutral: stage === 'final' };
  });
}
const inPairs = (ids) => ids.flatMap((id, i) => (i % 2 ? [] : [[id, ids[i + 1]]]));
// The winner of a knockout match: id | null
export function winnerOfMatch({ home, away, goals, shootout }) {
  const [a, b] = shootout || goals || [0, 0];
  return a > b ? home : b > a ? away : null;
}
const loserOfMatch = (m) => { const id = winnerOfMatch(m); return id && (id === m.home ? m.away : m.home); };

// The table of a group, 0..3, after so many rounds. As in the league: points, then the difference, then the goals, so the order can be
// read from the table. When all three are equal: who has more points in the matches of these teams against each other, then the draw.
// -> rows like table() of league.js, without `mine`. zone: 'next' for the places that go on
export function groupTable(cup, group, rounds = roundsPlayed(cup)) {
  const rows = new Map(cup.groups[group].map((id) => [id, { place: 0, id, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, diff: 0, points: 0, zone: null }]));
  const met = []; // [team, opponent, points of the team]
  for (let round = 1; round <= Math.min(rounds, roundsPlayed(cup), PLAN.length); round++) PLAN[round - 1].forEach((pair, i) => {
    const goals = cup.results[round - 1][group * 2 + i];
    pair.forEach((seat, side) => {
      const r = rows.get(cup.groups[group][seat]), f = goals[side], a = goals[1 - side];
      r.played++; r.goalsFor += f; r.goalsAgainst += a; r.diff = r.goalsFor - r.goalsAgainst;
      r[f > a ? 'wins' : f < a ? 'losses' : 'draws']++; r.points = r.wins * 2 + r.draws;
      met.push([r.id, cup.groups[group][pair[1 - side]], f > a ? 2 : f < a ? 0 : 1]);
    });
  });
  const seats = cup.groups[group], order = (a, b) => b.points - a.points || b.diff - a.diff || b.goalsFor - a.goalsFor;
  const direct = (r) => met.reduce((sum, [id, other, points]) => sum + (id === r.id && order(r, rows.get(other)) === 0 ? points : 0), 0);
  return [...rows.values()].sort((a, b) => order(a, b) || direct(b) - direct(a) || seats.indexOf(a.id) - seats.indexOf(b.id))
    .map((r, i) => ({ ...r, place: i + 1, zone: i < NEXT ? 'next' : null }));
}
// The knockout tree -> { quarter: [4 matches], semi: [2], final: [1] }, each like in cupRound(). Matches 1 and 2 of a round lead to match 1 of the next one
export const cupTree = (cup) => ({ quarter: cupRound(cup, 4), semi: cupRound(cup, 5), final: cupRound(cup, 6) });
export const cupWinner = (cup) => winnerOfMatch(cupRound(cup, 6)[0]);
// How far a team has come -> { stage: one of STAGES, alive: it still plays or has won } | null when it is not in the cup
export function cupStatus(cup, id) {
  if (!isIn(cup, id)) return null;
  const plays = (round) => cupRound(cup, round).some((m) => m.home === id || m.away === id);
  if (cupWinner(cup) === id) return { stage: 'winner', alive: true };
  const round = [6, 5, 4].find(plays) || 3, done = roundsPlayed(cup) >= round;
  return { stage: ROUNDS[round - 1], alive: !done };
}
// The city of the final, where nobody is at home: another one of the 14 in every season, never that of a finalist. nr = any number that goes up by
// one with every season. null = the finalists are not known yet
export function finalCity(cup, nr) {
  const [{ home, away }] = cupRound(cup, 6), n = EURO_CLUBS.length;
  return home && EURO_CLUBS.map((_, i) => EURO_CLUBS[(nr * 5 + i) % n].id).find((id) => id !== home && id !== away); // 5: no city twice in 14 years
}
// Who stands on the podium: [winner, other finalist, the better loser of the semi-finals] | null before the final
export function podiumOf(cup) {
  if (!isCupOver(cup)) return null;
  const [final] = cupRound(cup, 6), close = (m) => Math.abs(m.goals[0] - m.goals[1]), semis = [...cupRound(cup, 5)].sort((a, b) => close(a) - close(b));
  return [winnerOfMatch(final), loserOfMatch(final), loserOfMatch(semis[0])];
}

// Plays the next round. level(id) -> 0..1. own: the match of the child { id, goals: [child, opponent], shootout: [child, opponent] | null }, or null.
export function playRound(cup, { level, rng, own = null }) {
  if (isCupOver(cup)) return cup;
  const round = roundsPlayed(cup) + 1, knockout = ROUNDS[round - 1] !== 'group';
  const played = cupRound(cup, round).map(({ home, away, neutral }) => {
    const side = own ? [home, away].indexOf(own.id) : -1, levels = { home: level(home), away: level(away) };
    if (side < 0) { const { goals, shootout } = simulateTie({ ...levels, rng, neutral, knockout }); return [...goals, ...(shootout || [])]; }
    const turn = (pair) => (side ? [pair[1], pair[0]] : [...pair]);
    if (!knockout || own.goals[0] !== own.goals[1]) return turn(own.goals);
    return [...turn(own.goals), ...(isResult(own.shootout) ? turn(own.shootout) : simulateShootout({ ...levels, rng }))];
  });
  return { ...cup, results: [...cup.results, played] };
}

// A cup out of saved data, with all rounds before the first broken one. null = it cannot be used. germans: who must be in it
export function cleanCup(raw, germans) {
  const all = [...germans, ...EURO_CLUBS.map((c) => c.id)], groups = raw?.groups;
  if (!Array.isArray(groups) || groups.length !== 4 || !groups.every((g) => Array.isArray(g) && g.length === GROUP_SIZE) || !all.every((id) => groups.flat().includes(id))) return null;
  const isGoal = (n) => Number.isInteger(n) && n >= 0 && n <= 99;
  let cup = { groups: groups.map((g) => [...g]), results: [] };
  for (const [i, stage] of ROUNDS.entries()) {
    const round = Array.isArray(raw.results) ? raw.results[i] : null, count = cupRound(cup, i + 1).length;
    const good = ([a, b, ...more]) => isGoal(a) && isGoal(b) && (stage !== 'group' && a === b ? isResult(more) : !more.length);
    if (!Array.isArray(round) || round.length !== count || !round.every((m) => Array.isArray(m) && good(m))) break;
    cup = { ...cup, results: [...cup.results, round.map((m) => [...m])] };
  }
  return cup;
}
