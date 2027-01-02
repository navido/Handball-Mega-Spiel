// The matches of the Eurotops that the child does not play, and how strong the European teams are. No DOM, no Math.random, no clock.
//
//   euroLevel(id) -> 0..1            strength of a European team at the start, from its place in the document. German clubs: levelOf() in league.js
//   euroLevelIn(id, { seed, nr }) -> 0..1   its strength in season nr of the career with this seed. Season 1 is euroLevel()
//   simulateTie({ home, away, rng, neutral, knockout }) -> { goals: [home, away], shootout: [home, away] | null }
//     home, away  levels. neutral: nobody has the home advantage (the final). knockout: a draw leads to a shoot-out, so somebody always wins
//
// How the European teams change: the 14 levels are a ladder that stays, so the cup is equally hard in every season. The teams
// change their steps on it. Every year brings each team luck or bad luck, which counts for YEARS.length seasons. So a team has a
// few great years, then others come, and nobody can rise or fall without end: the place in the document always counts too.
// It is computed from the seed and the season and never stored.
import { EURO_CLUBS, euroClubOf } from './euro-clubs.js';
import { HOME_EDGE, simulate } from './league-sim.js';
import { createRng } from './rng.js';
import { goalsOf, throwAll } from './shootout.js';

export const EURO_LEVELS = [0.82, 1]; // the weakest and the strongest European team. League 1 plays from 0.6 to 1, its middle is 0.8
const SEVEN = 0.72; // chance of a goal for a throw of equal teams
const EDGE = 0.25; // more chance per strength
const YEARS = [1, 0.8, 0.5]; // how much the luck of this year, the last one and the one before counts
const LUCK = 2; // steps on the ladder

const step = (place) => EURO_LEVELS[1] - (EURO_LEVELS[1] - EURO_LEVELS[0]) * (place - 1) / (EURO_CLUBS.length - 1);
export const euroLevel = (id) => step(euroClubOf(id).place);

const luckOf = (seed, year) => { const rng = createRng(Math.imul(seed ^ 0x2f6e2b1, 0x9e3779b1) ^ Math.imul(year, 0x85ebca6b)); return EURO_CLUBS.map(() => rng.noise(LUCK)); };
export function euroLevelIn(id, { seed, nr }) {
  const places = EURO_CLUBS.map((c) => c.place);
  YEARS.forEach((weight, ago) => { if (nr - ago > 1) luckOf(seed, nr - ago).forEach((luck, i) => { places[i] -= luck * weight; }); });
  const mine = places[euroClubOf(id).place - 1];
  return step(1 + places.filter((p) => p < mine).length);
}

export function simulateTie({ home, away, rng, neutral = false, knockout = false }) {
  const goals = simulate({ home: neutral ? home - HOME_EDGE : home, away, rng, league: 1 });
  return { goals, shootout: knockout && goals[0] === goals[1] ? simulateShootout({ home, away, rng }) : null };
}
// Also for a knockout match of the child that has ended in a draw without a shoot-out. Should never happen.
export function simulateShootout({ home, away, rng }) {
  const edge = (home - away) * EDGE;
  return goalsOf(throwAll((team) => rng.chance(SEVEN + (team ? -edge : edge)), Number(rng.chance(0.5))));
}
