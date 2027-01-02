// How the clubs of the league career change between two seasons. No DOM, no Math.random, no clock.
// See docs/architecture.md, "Development".
//
//   grow({ clubs, order, before, after, team, rng }) -> { id: strength }
//     clubs   { id: { strength } } of all 54 teams in the season that is over
//     order   [3 x [ids]], the final tables of the three leagues, the best first. Only who has played
//     before  [3 x [18 ids]], all seats of the season that is over, also who rested
//     after   [3 x [18 ids]], all seats of the next season. Who stands in another league than before goes up or down
//     team    id of the child's team. Its strength counts nowhere, levelOf() takes the middle of the league. Any number is fine
//     rng     generator of rng.js, for this alone. Any number of draws is fine
//   An id that is missing in the answer keeps its strength.
//
// After this league.js puts every strength into the range of the new league, LEAGUE_LEVELS in clubs.js, and keeps three decimals.
// levelOf() stretches the clubs that play over the whole range. So inside of a league only the order and the distances count.
// The strength at the start of the career is clubOf(id).strength.
//
// The model. q is the place of a club between the weakest (0) and the strongest (1) of its league.
//   1. Everybody drifts a little to the middle (KEEP), so nobody runs away and nobody falls without end.
//   2. Who ended above its strength gets better, who ended below gets worse (LEARN). Who did as expected gets nothing.
//   3. Chance (LUCK): a good new player, a bad summer.
//   4. Who goes up is one of the weaker ones in the new league, who goes down one of the stronger ones (STEP).
//   5. The clubs are spread over the league again (EVEN), so a league is as close after 20 seasons as in the first one.
// The child's team is left out everywhere, and the other clubs are ranked without it. So the league of the child gets neither harder
// nor easier because of how the child plays.
import { LEAGUE_LEVELS } from './clubs.js';

const KEEP = 0.9; // what is left of the distance to the middle after a year
const LEARN = 0.25; // for a last place that was expected to be a first place, or the other way round
const LUCK = 0.72; // divided by the root of the teams, because 10 teams stand further apart than 18
const STEP = 0.7; // between two leagues
const EVEN = 0.6; // 1 = the same distance between all clubs, 0 = only as it comes

export function grow({ clubs, order, before, after, team, rng }) {
  const q = {}, grown = {};
  before.forEach((seats, l) => {
    const [low, high] = LEAGUE_LEVELS[l + 1];
    const played = order[l].filter((id) => id !== team), strong = [...played].sort((a, b) => clubs[b].strength - clubs[a].strength);
    for (const id of seats) {
      if (id === team) continue;
      const place = played.indexOf(id), better = place < 0 ? 0 : (strong.indexOf(id) - place) / (played.length - 1);
      q[id] = 0.5 + ((clubs[id].strength - low) / (high - low) - 0.5) * KEEP + better * LEARN + rng.noise(LUCK / Math.sqrt(order[l].length));
      if (!after[l].includes(id)) q[id] += after[l - 1]?.includes(id) ? -STEP : STEP;
    }
  });
  after.forEach((seats, l) => {
    const [low, high] = LEAGUE_LEVELS[l + 1], playing = order[l].length;
    // Who rests is spread alone, because the others only meet each other. So a club that comes back after its rest can be weak or strong.
    for (const group of [seats.slice(0, playing), seats.slice(playing)]) {
      const list = group.filter((id) => id !== team).sort((a, b) => q[a] - q[b]), least = q[list[0]], width = q[list.at(-1)] - least || 1;
      list.forEach((id, i) => { grown[id] = low + (high - low) * (EVEN * i / (list.length - 1) + (1 - EVEN) * (q[id] - least) / width); });
    }
  });
  return grown;
}
