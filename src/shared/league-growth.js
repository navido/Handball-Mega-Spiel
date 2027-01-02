// How the clubs of the league career change between two seasons. No DOM, no Math.random, no clock.
// STUB of the base: nobody changes yet. See docs/architecture.md, "Development".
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

export function grow({ clubs }) {
  return Object.fromEntries(Object.entries(clubs).map(([id, { strength }]) => [id, strength]));
}
