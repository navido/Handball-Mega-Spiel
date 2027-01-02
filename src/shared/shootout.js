// The rules of a seven-metre shoot-out: five throws for each team, then one each until it is decided.
// The sim uses them for the match of the child, euro-sim.js for all others. No DOM, no Math.random, no clock.
//
// throws = [[bool], [bool]]: the throws of both teams so far, true = goal.
import { ROLES } from './constants.js';

export const THROWS = 5;

export const goalsOf = (throws) => throws.map((list) => list.filter(Boolean).length);
// Who throws next. first = the team that has begun.
export const nextTeam = (throws, first = 0) => (throws[first].length > throws[1 - first].length ? 1 - first : first);
// 0 | 1 = this team has won, null = it goes on. It ends early when the other team cannot catch up in its five throws.
export function winnerOf(throws) {
  const goals = goalsOf(throws), left = throws.map((list) => Math.max(0, THROWS - list.length));
  if (left[0] + left[1] > 0) return [0, 1].find((i) => goals[i] > goals[1 - i] + left[1 - i]) ?? null;
  return throws[0].length === throws[1].length && goals[0] !== goals[1] ? Number(goals[1] > goals[0]) : null;
}
// Both teams have used their five throws and nobody has won: from now on every pair of throws can decide it.
export const isSudden = (throws) => winnerOf(throws) === null && throws.every((list) => list.length >= THROWS);
// Who throws: first the back players, then the wings and the pivot, the keeper last. Then it starts again. n = throws of this team so far -> id
const ORDER = ['CB', 'LB', 'RB', 'LW', 'RW', 'PV', 'GK'].map((role) => ROLES.indexOf(role));
export const throwerOf = (team, n) => team * 7 + ORDER[n % ORDER.length];
// A whole shoot-out at once. scores(team) -> bool decides every throw -> throws
export function throwAll(scores, first = 0) {
  const throws = [[], []];
  while (winnerOf(throws) === null) { const team = nextTeam(throws, first); throws[team].push(!!scores(team)); }
  return throws;
}
// The score that says who has won: of the shoot-out when there was one. Takes the state of a match and its event 'end'
export const decider = ({ score, shootout }) => shootout?.score || shootout || score;
// Is this a possible result? [goals, goals]
export const isResult = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 99) && v[0] !== v[1];
