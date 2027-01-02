// The fans of the career: how full the stands are. No DOM, no Math.random, no clock. See docs/architecture.md, "Fans".
// The child's team has a number in the save, 0..1 = part of its stadium that is full. The other teams need none: theirs follows from the table.

// The stadium is never empty, and it can be sold out. A good season fills it: eight wins out of nine bring about 80 %.
export const FANS = { start: 0.35, least: 0.15, most: 1, win: 0.06, draw: 0.01, loss: -0.03, up: 0.1, down: -0.1 };
const TOP = 0.95, SPAN = 0.35, STEP = 0.075; // other clubs: the first of league 1, from the first to the last of a league, from league to league

// Rounded, so that the save stays short.
const keep = (n) => Math.round(Math.min(FANS.most, Math.max(FANS.least, n)) * 100) / 100;
// result: 'win' | 'draw' | 'loss'. A shoot-out is a win or a loss
export const afterMatch = (fans, result) => keep(fans + FANS[result]);
// mark: see MARKS in league.js. Who goes up gets new fans, who goes down loses a few. Otherwise all of them stay
export const afterSeason = (fans, mark) => keep(fans + (FANS[mark] ?? 0));
export const isFans = (v) => Number.isFinite(v) && v >= FANS.least && v <= FANS.most;
// How full it is at another German club: place 1..of in league 1..3
export const fillOf = (place, of, league) => TOP - SPAN * (place - 1) / (of - 1) - STEP * (league - 1);
