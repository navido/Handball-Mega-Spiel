// The results of the matches that the child does not play. No DOM, no Math.random, no clock.
// STUB: the agent "Simulation" replaces the inside and measures it over many seasons. The form of the export stays:
//
//   simulate({ home, away, rng, league }) -> [goals of home, goals of away]   // whole numbers, 0..99
//     home, away  strength on the scale of `level`, 0..1, from levelOf() in league.js. In one league they are at most 0.4 apart
//     rng         generator of rng.js, one for the whole matchday. The only source of chance. Any number of draws is fine
//     league      1..3
//
// league.js stores the results. So a change here never changes a match that was already played.
const MEAN = 9, GAP = 8, HOST = 0.7, SPREAD = 1.7; // goals of each team, more goals per strength, home advantage, chance

export function simulate({ home, away, rng }) {
  const lead = (home - away) * GAP + HOST;
  return [lead, -lead].map((d) => Math.round(Math.min(14, Math.max(5, MEAN + d / 2 + rng.noise(SPREAD)))));
}
