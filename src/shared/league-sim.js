// The results of the matches that the child does not play. No DOM, no Math.random, no clock.
//
//   simulate({ home, away, rng, league }) -> [goals of home, goals of away]   // whole numbers, 2..16
//     home, away  strength on the scale of `level`, from levelOf() in league.js, 0..1 and in one league at most 0.4 apart.
//                 The form of the last matches is already inside, see withForm() in league-form.js
//     rng         generator of rng.js, one for the whole matchday. The only source of chance. Any number of draws is fine
//     league      1..3. Not used: only the difference in strength counts, so all leagues score alike
//
// A match is a row of attacks, as in the real one: both teams get the same number, and each attack is a goal or not.
// This alone gives the spread of played matches: in even bot matches a team scores 7 to 8 goals, give or take 2. Here it is 7.8.
// The numbers follow the clock of the match (clockPace() in sim/rules.js): it keeps running after a goal. When that changes, measure both again.
// Who scores the goals is decided afterwards in league-scorers.js.
//
// league.js stores the results. So a change here never changes a match that was already played.
const ATTACKS = [13, 16]; // of each team. Fast and slow matches
const CHANCE = 0.54; // that an attack of equal teams is a goal
const GAP = 0.43; // more chance per strength. The other team loses the same. STEEP and HOST in league-form.js follow from this and from HOST
const HOST = 0.02; // more chance at home, less for the guests: about 0.6 goals in a match
export const HOME_EDGE = HOST / GAP; // the same as strength. Who takes it away from the home team plays on neutral ground, see euro-sim.js
const LEAST = 2; // no child should read a 0. A team would score less than 2 about once in 1,000 times

export function simulate({ home, away, rng }) {
  const attacks = Math.floor(rng.range(ATTACKS[0], ATTACKS[1] + 1)), edge = (home - away) * GAP + HOST;
  return [edge, -edge].map((e) => {
    let goals = 0;
    for (let i = 0; i < attacks; i++) if (rng.chance(CHANCE + e)) goals++;
    return Math.max(LEAST, goals);
  });
}
