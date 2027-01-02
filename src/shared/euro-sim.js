// The matches of the Eurotops that the child does not play, and how strong the European teams are. No DOM, no Math.random, no clock.
// STUB with real rules: the agent "Eurotops rules" measures the numbers and changes them.
//
//   euroLevel(id) -> 0..1            strength of a European team on the scale of `level`, the same in every season. German clubs: levelOf() in league.js
//   simulateTie({ home, away, rng, neutral, knockout }) -> { goals: [home, away], shootout: [home, away] | null }
//     home, away  levels. neutral: nobody has the home advantage (the final). knockout: a draw leads to a shoot-out, so somebody always wins
import { EURO_CLUBS, euroClubOf } from './euro-clubs.js';
import { HOME_EDGE, simulate } from './league-sim.js';
import { goalsOf, throwAll } from './shootout.js';

export const EURO_LEVELS = [0.72, 1]; // the weakest and the strongest European team. League 1 plays from 0.6 to 1
const SEVEN = 0.72; // chance of a goal for a throw of equal teams
const EDGE = 0.25; // more chance per strength

export const euroLevel = (id) => {
  const [low, high] = EURO_LEVELS;
  return high - (high - low) * (euroClubOf(id).place - 1) / (EURO_CLUBS.length - 1);
};
export function simulateTie({ home, away, rng, neutral = false, knockout = false }) {
  const goals = simulate({ home: neutral ? home - HOME_EDGE : home, away, rng, league: 1 });
  return { goals, shootout: knockout && goals[0] === goals[1] ? simulateShootout({ home, away, rng }) : null };
}
// Also for a knockout match of the child that has ended in a draw without a shoot-out. Should never happen.
export function simulateShootout({ home, away, rng }) {
  const edge = (home - away) * EDGE;
  return goalsOf(throwAll((team) => rng.chance(SEVEN + (team ? -edge : edge)), Number(rng.chance(0.5))));
}
