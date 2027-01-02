// The rules of a seven-metre shoot-out: five throws for each team, then one each until it is decided.
// The sim uses them for the match of the child, euro-sim.js for all others. No DOM, no Math.random, no clock.
//
// throws = [[bool], [bool]]: the throws of both teams so far, true = goal.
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
// A whole shoot-out at once. scores(team) -> bool decides every throw -> throws
export function throwAll(scores, first = 0) {
  const throws = [[], []];
  while (winnerOf(throws) === null) { const team = nextTeam(throws, first); throws[team].push(!!scores(team)); }
  return throws;
}
// Is this a possible result? [goals, goals]
export const isResult = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 99) && v[0] !== v[1];
