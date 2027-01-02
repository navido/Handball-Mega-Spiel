// Who scores in the league career: the scorers of the matches that the child does not play, and the list of top scorers.
// No DOM, no Math.random, no clock. STUB of the base: the form is final, the chances are not. See docs/architecture.md, "Scorers".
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
import { ROLES } from './constants.js';

export function drawScorers({ goals, rng }) {
  return goals.map((n) => {
    const counts = ROLES.map(() => 0);
    for (let i = 0; i < n; i++) counts[1 + Math.floor(rng.next() * (ROLES.length - 1))]++; // stub: everybody but the keeper scores alike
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
