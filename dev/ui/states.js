// Careers in interesting states of the Eurotops, for the dev page and the tests. No DOM.
import { roundsPlayed } from '../../src/shared/euro.js';
import { createCareer, isOver, matchdays, nextMatch, nextSeason, played, recordMatch } from '../../src/shared/league.js';

const WIN = [14, 5], LOSE = [5, 14];
const step = (career, score) => recordMatch(career, { score });
/** Plays until done(career) or to the end of the season. score(next) -> [child, opponent], next = nextMatch(career) */
export function playUntil(career, done, score = () => WIN) { while (!isOver(career) && !done(career)) career = step(career, score(nextMatch(career))); return career; }
const season = (career, score) => playUntil(career, () => false, score);
const rounds = (n) => (career) => career.season.euro && roundsPlayed(career.season.euro) >= n;
const isEuro = (career) => nextMatch(career)?.competition === 'euro';

// Each one starts with the first matchday of season 4: three times first place, so the child plays in the Eurotops.
const STATES = {
  draw: (c) => c,
  next: (c) => playUntil(c, isEuro),
  groups: (c) => playUntil(c, rounds(2)),
  quarter: (c) => playUntil(c, (x) => rounds(3)(x) && isEuro(x)),
  final: (c) => playUntil(c, (x) => rounds(5)(x) && isEuro(x)),
  won: (c) => playUntil(c, rounds(6)),
  out: (c) => playUntil(c, rounds(3), (next) => (next.competition === 'euro' ? LOSE : WIN)),
  years: (c) => { for (let i = 0; i < 4; i++) c = nextSeason(season(c, (next) => (next.competition === 'euro' && i % 2 ? LOSE : WIN))); return c; },
};
export const KINDS = ['watch', 'qualified', ...Object.keys(STATES)];
export function careerIn(kind, { team = 'own', teams = 10, legs = 1, difficulty = 'easy', seed = 1 } = {}) {
  let career = createCareer({ team, teams, legs, difficulty, seed });
  if (kind === 'watch') return playUntil(career, (c) => played(c) >= Math.ceil(matchdays(c) / 2));
  for (let n = 1; n < 3; n++) career = nextSeason(season(career));
  career = season(career);
  return kind === 'qualified' ? career : (STATES[kind] || STATES.draw)(nextSeason(career));
}
