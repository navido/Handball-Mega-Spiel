// The world trip: countries, what the child has reached, and what a win unlocks.
//
// Saved form: { stars: { countryId: 1..3 }, losses: { countryId: n } }
// Stars come from the difficulty of the best win: easy 1, normal 2, hard 3. Nothing is ever taken away.
import { TEAMS } from './teams.js';

// level: 0..1, how much stronger than the first team. style: see STYLES in sim/tuning.js.
const land = (id, level, style, symbols = [], patterns = []) => ({ id, team: TEAMS[id], level, style, rewards: { symbols, patterns } });
export const COUNTRIES = [
  land('germany', 0, 'balanced', ['anchor']),
  land('australia', 0.12, 'jump', ['boomerang']),
  land('usa', 0.25, 'wall', [], ['stars']),
  land('japan', 0.37, 'tempo', ['crane']),
  land('brazil', 0.5, 'passes', [], ['dots']),
  land('egypt', 0.62, 'counter', ['pyramid']),
  land('norway', 0.75, 'keeper', [], ['zigzag']),
  land('france', 0.87, 'moves', ['tower']),
  land('denmark', 1, 'power', ['helmet', 'cup']),
];
export const STARS = { easy: 1, normal: 2, hard: 3 };
export const MAX_STARS = COUNTRIES.length * 3;
export const countryOf = (id) => COUNTRIES.find((c) => c.id === id) || COUNTRIES[0];

export function cleanProgress(raw) {
  const read = (from, max) => Object.fromEntries(COUNTRIES.map((c) => [c.id, from?.[c.id]]).filter(([, n]) => Number.isInteger(n) && n > 0).map(([id, n]) => [id, Math.min(max, n)]));
  return { stars: read(raw?.stars, 3), losses: read(raw?.losses, 9) };
}

// A country is open after a win in the one before it.
export function isOpen(progress, id) {
  const i = COUNTRIES.findIndex((c) => c.id === id);
  return i === 0 || (i > 0 && (progress.stars[id] > 0 || progress.stars[COUNTRIES[i - 1].id] > 0));
}
// The country where the trip goes on: the first open one without a win, or the last one.
export const nextCountry = (progress) => (COUNTRIES.find((c) => !progress.stars[c.id]) || COUNTRIES[COUNTRIES.length - 1]).id;
export const totalStars = (progress) => Object.values(progress.stars).reduce((a, b) => a + b, 0);
// After two defeats in a row in a country the opponent gets a little weaker, without a word about it.
export const needsHelp = (progress, id) => (progress.losses[id] || 0) >= 2;

// kind: 'symbols' | 'patterns'. Returns the country that unlocks this choice, or null when it is free.
export function lockedBy(progress, kind, value) {
  const c = COUNTRIES.find((l) => l.rewards[kind].includes(value));
  return c && !progress.stars[c.id] ? c.id : null;
}

// -> { progress, stars: stars of this match, next: country that has just opened | null, rewards | null, finished: first win of the last country }
export function recordResult(progress, id, [us, them], difficulty) {
  const old = progress.stars[id] || 0, losses = { ...progress.losses };
  if (us <= them) {
    if (us < them) losses[id] = Math.min(9, (losses[id] || 0) + 1);
    return { progress: { stars: { ...progress.stars }, losses }, stars: 0, next: null, rewards: null, finished: false };
  }
  delete losses[id];
  const stars = STARS[difficulty] || 1, first = !old, i = COUNTRIES.findIndex((c) => c.id === id);
  return {
    progress: { stars: { ...progress.stars, [id]: Math.max(old, stars) }, losses }, stars,
    next: first && COUNTRIES[i + 1] ? COUNTRIES[i + 1].id : null,
    rewards: first ? COUNTRIES[i].rewards : null, finished: first && i === COUNTRIES.length - 1,
  };
}
