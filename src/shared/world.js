// The world trip: countries, what the child has reached, and what a win unlocks.
//
// Saved form: { stars: { countryId: 1..4 }, losses: { countryId: n }, cup?: 1..4 = won before there were more countries }
// Stars come from the difficulty of the best win: easy 1, normal 2, hard 3, legend 4. Nothing is ever taken away.
import { TEAMS } from './teams.js';

// level: 0..1, how much stronger than the first team. style: see STYLES in sim/tuning.js.
const land = (id, level, style, symbols = [], patterns = []) => ({ id, team: TEAMS[id], level, style, rewards: { symbols, patterns } });
export const COUNTRIES = [
  land('germany', 0, 'balanced', ['anchor']),
  land('australia', 0.09, 'jump', ['boomerang']),
  land('usa', 0.18, 'wall', [], ['stars']),
  land('japan', 0.27, 'tempo', ['crane']),
  land('brazil', 0.36, 'passes', [], ['dots']),
  land('kenya', 0.45, 'sprint', ['lion'], ['checks']),
  land('egypt', 0.55, 'counter', ['pyramid']),
  land('india', 0.64, 'catch', ['lotus']),
  land('iceland', 0.73, 'early', ['volcano']),
  land('norway', 0.82, 'keeper', [], ['zigzag']),
  land('france', 0.91, 'moves', ['tower']),
  land('denmark', 1, 'power', ['helmet', 'cup']),
];
// These came later. Who had won the cup before keeps it.
const ADDED = ['kenya', 'india', 'iceland'];
export const STARS = { easy: 1, normal: 2, hard: 3, legend: 4 };
export const MAX_STARS = COUNTRIES.length * 3; // a win in the mode "legend" shows three stars in another colour, not a fourth one
export const countryOf = (id) => COUNTRIES.find((c) => c.id === id) || COUNTRIES[0];

export function cleanProgress(raw) {
  const read = (from, max) => Object.fromEntries(COUNTRIES.map((c) => [c.id, from?.[c.id]]).filter(([, n]) => Number.isInteger(n) && n > 0).map(([id, n]) => [id, Math.min(max, n)]));
  const stars = read(raw?.stars, STARS.legend), clean = { stars, losses: read(raw?.losses, 9) };
  const old = ADDED.every((id) => stars[id]) ? 0 : Math.min(...COUNTRIES.filter((c) => !ADDED.includes(c.id)).map((c) => stars[c.id] || 0));
  const cup = Math.max(old, Number.isInteger(raw?.cup) ? Math.min(METALS.length, raw.cup) : 0);
  return cup > 0 ? { ...clean, cup } : clean;
}

// A country is open after a win in the one before it.
export function isOpen(progress, id) {
  const i = COUNTRIES.findIndex((c) => c.id === id);
  return i === 0 || (i > 0 && (progress.stars[id] > 0 || progress.stars[COUNTRIES[i - 1].id] > 0));
}
// The country where the trip goes on: the first open one without a win, or the last one.
export const nextCountry = (progress) => (COUNTRIES.find((c) => !progress.stars[c.id]) || COUNTRIES[COUNTRIES.length - 1]).id;
export const totalStars = (progress) => Object.values(progress.stars).reduce((a, b) => a + Math.min(3, b), 0);

// The fourth mode opens with the first win in the last country, no matter on which level.
export const isLegendOpen = (progress) => progress.stars[COUNTRIES[COUNTRIES.length - 1].id] > 0;
// The difficulty that may be played: a saved choice can be unknown or still locked.
export const playable = (progress, difficulty) => (!Object.hasOwn(STARS, difficulty) ? 'easy' : difficulty === 'legend' && !isLegendOpen(progress) ? 'hard' : difficulty);
export const legendWins = (progress) => Object.values(progress.stars).filter((n) => n >= STARS.legend).length;
// After two defeats in a row in a country the opponent gets a little weaker, without a word about it.
export const needsHelp = (progress, id) => (progress.losses[id] || 0) >= 2;

// kind: 'symbols' | 'patterns'. Returns the country that unlocks this choice, or null when it is free.
export function lockedBy(progress, kind, value) {
  const c = COUNTRIES.find((l) => l.rewards[kind].includes(value));
  return c && !progress.stars[c.id] ? c.id : null;
}

// The World Cup: 0 = not yet, 1 bronze = a win in every country, 2 silver = every win at least on normal, 3 gold = all on hard, 4 diamond = all as a legend.
export const METALS = ['bronze', 'silver', 'gold', 'diamond'];
export const worldCup = (progress) => Math.max(progress.cup || 0, Math.min(...COUNTRIES.map((c) => progress.stars[c.id] || 0)));
// What is missing for the next cup: { level, done: countries that count already, of }, or null with the last cup.
export function cupGoal(progress) {
  const level = worldCup(progress) + 1;
  return level > METALS.length ? null : { level, done: COUNTRIES.filter((c) => progress.stars[c.id] >= level).length, of: COUNTRIES.length };
}

// The world ranking: the child's team and all opponents, best team first. Only from the progress, no data from outside.
// The opponents have played against each other, and the stronger team won: so the first country has 0 wins and the last one the most.
// With equal wins the opponent stays in front. So every new country moves the child up by exactly one place, up to 1.
// -> [{ place, id: countryId | null = the child, team | null, wins, stars: of the child against this team }]
export function ranking(progress) {
  const rows = COUNTRIES.map((c, i) => ({ id: c.id, team: c.team, wins: i, stars: progress.stars[c.id] || 0 }));
  rows.push({ id: null, team: null, wins: rows.filter((r) => r.stars > 0).length, stars: 0 });
  return rows.sort((a, b) => b.wins - a.wins || (a.id === null) - (b.id === null)).map((r, i) => ({ place: i + 1, ...r }));
}
export const placeOf = (progress) => ranking(progress).find((r) => r.id === null).place;

// -> { progress, stars: stars of this match, next: country that has just opened | null, rewards | null,
//      finished: first win of the last country, cup: level of the World Cup that is new with this win, otherwise 0 }
export function recordResult(progress, id, [us, them], difficulty) {
  const old = progress.stars[id] || 0, losses = { ...progress.losses };
  if (us <= them) {
    if (us < them) losses[id] = Math.min(9, (losses[id] || 0) + 1);
    return { progress: { ...progress, stars: { ...progress.stars }, losses }, stars: 0, next: null, rewards: null, finished: false, cup: 0 };
  }
  delete losses[id];
  const stars = STARS[difficulty] || 1, first = !old, i = COUNTRIES.findIndex((c) => c.id === id);
  const after = { ...progress, stars: { ...progress.stars, [id]: Math.max(old, stars) }, losses }, cup = worldCup(after);
  return {
    progress: after, stars, cup: cup > worldCup(progress) ? cup : 0,
    next: first && COUNTRIES[i + 1] ? COUNTRIES[i + 1].id : null,
    rewards: first ? COUNTRIES[i].rewards : null, finished: first && i === COUNTRIES.length - 1,
  };
}
