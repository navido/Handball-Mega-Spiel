// Who scores in the league career: the scorers of the matches that the child does not play, and the list of top scorers.
// No DOM, no Math.random, no clock. See docs/architecture.md, "Scorers".
//
//   drawScorers({ home, away, goals, rng, league }) -> [[7 numbers], [7 numbers]]     the goals of each player, home team first
//     home, away  ids of the teams. 'own' is the child's own team: its players are not known here, only their positions
//     goals       [goals of home, goals of away], the result. The numbers of a team must add up to it
//     rng         generator of rng.js, for this match alone. Any number of draws is fine and never changes a result
//     league      1..3
//   Player 0..6 stands on the position ROLES[i] of constants.js, 0 is the keeper. The names are in clubTeam(id).players.
//
//   rankScorers({ matches, team }) -> [{ place, id, player, goals, mine }]            everybody with a goal, the best first
//     matches     [{ home: id, away: id, scorers: [[7 numbers], [7 numbers]] }], all matches of one league so far
//     team        id of the child's team. mine = this player belongs to it
//   The same number of goals gives the same place: 1, 2, 2, 4. The order inside of a place never depends on chance.
//
// league.js calls both and stores the scorers. So a change here never changes a match that was already played.
//
// How: every player has an aim, a share of the TEAM goals of a good match. It comes only from the id of the club and the position, so the star
// of a club is the same in every match, season and career. Each goal falls in one of the two halves and goes to somebody who is on the
// court then, see LINEUP. CB and PV play both halves, so their aim is spread over both.
import { LINEUP, ROLES } from './constants.js';
import { OWN } from './clubs.js';
import { createRng } from './rng.js';

const KEEPER = 0.002; // chance that a goal is a long throw of the keeper: less than one goal in a season with 34 matches
const STAR_AT = { LW: 2, LB: 3, CB: 6, RB: 3, RW: 2, PV: 4 }; // how often the star and the second shooter play there
const STAR = [2.5, 3.1]; // aim of the star. Each club has its place in between: a few have one big star, others two good shooters
const SECOND = [2.1, 1.4]; // the bigger the star, the smaller the second one
const OTHERS = [0.6, 1.4]; // before they share what the two leave
const TEAM = 9; // all aims of a team together. Only the shares count, not how many goals a team scores
const HALF = 1.25; // who plays only one half throws more often in it. So a star on the wing can win the list too
const MOOD = [0.7, 1.3]; // good and bad days: the aim of a player in one match is multiplied by this

const HALVES = [1, 2].map((half) => ROLES.map((role) => role !== 'GK' && !!LINEUP[half][role]));
const halvesOf = (player) => HALVES.filter((on) => on[player]).length;

// A place in the list, by weight.
function pickBy(weights, rng) {
  let rest = rng.next() * weights.reduce((a, b) => a + b, 0), last = 0;
  for (let i = 0; i < weights.length; i++) if (weights[i] > 0) { last = i; rest -= weights[i]; if (rest < 0) break; }
  return last;
}
// The aims of the seven players of a club. The child's own team has no star: nobody knows its players here.
function aimsOf(id) {
  if (id === OWN) return ROLES.map((role) => (role === 'GK' ? 0 : 1));
  const rng = createRng([...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193), 0x811c9dc5)), size = rng.next();
  const others = ROLES.map((role) => (role === 'GK' ? 0 : rng.range(...OTHERS))), at = ROLES.map((role) => STAR_AT[role] || 0);
  const shooters = new Map([STAR, SECOND].map(([from, to]) => {
    const player = pickBy(at, rng);
    at[player] = others[player] = 0;
    return [player, from + (to - from) * size];
  }));
  const sum = (list) => list.reduce((a, b) => a + b, 0), share = (TEAM - sum([...shooters.values()])) / sum(others);
  return others.map((aim, player) => (shooters.has(player) ? shooters.get(player) * (halvesOf(player) === 1 ? HALF : 1) : aim * share));
}

export function drawScorers({ home, away, goals, rng }) {
  return [home, away].map((id, side) => {
    const today = aimsOf(id).map((aim, player) => (aim ? (aim * rng.range(...MOOD)) / halvesOf(player) : 0)), counts = ROLES.map(() => 0);
    for (let i = 0; i < goals[side]; i++) {
      const on = HALVES[rng.chance(0.5) ? 0 : 1];
      counts[rng.chance(KEEPER) ? 0 : pickBy(today.map((aim, player) => (on[player] ? aim : 0)), rng)]++;
    }
    return counts;
  });
}

export function rankScorers({ matches, team }) {
  const all = new Map();
  for (const { home, away, scorers } of matches) [home, away].forEach((id, side) => scorers[side].forEach((goals, player) => {
    if (!goals) return;
    const key = `${id} ${player}`, row = all.get(key) || { place: 0, id, player, goals: 0, mine: id === team };
    row.goals += goals;
    all.set(key, row);
  }));
  const list = [...all.values()].sort((a, b) => b.goals - a.goals || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.player - b.player));
  list.forEach((row, i) => { row.place = i && list[i - 1].goals === row.goals ? list[i - 1].place : i + 1; });
  return list;
}
