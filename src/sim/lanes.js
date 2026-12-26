// Judges passing and shooting lanes. Used by the rules, the AI and passOptions.
import { COURT, GOAL } from '../shared/constants.js';
import { clamp, dirOf, dist, goalDist, lineGap, smooth } from './geometry.js';
import { fieldPlayers } from './movement.js';

// How safe is a pass? 1 = nobody near the line, 0 = certainly covered.
// Also returns the opponent who is closest to the line.
export function passLane(m, from, to) {
  let open = 1, rival = null, at = 0;
  for (const o of fieldPlayers(m, 1 - from.team)) {
    const { u, gap } = lineGap(from, to, o);
    let v = 1;
    if (u > 0.12 && u < 0.97) v = (gap - 0.35) / 1.25;
    else if (u >= 0.97) v = 0.35 + (dist(o, to) - 0.7) / 1.4; // marked receiver
    if (v < open) { open = v; rival = o; at = clamp(u, 0.15, 0.92); }
  }
  open -= Math.max(0, dist(from, to) - 14) * 0.02;
  return { open: clamp(open, 0, 1), rival, at };
}

// Defenders who could block a shot from `from` to height-independent target z.
export function blockers(m, from, z) {
  const goal = { x: dirOf(from.team) * COURT.halfLength, z };
  const out = [];
  for (const o of fieldPlayers(m, 1 - from.team)) {
    const { u, gap, len } = lineGap(from, goal, o);
    if (u <= 0.03 || u >= 1 || gap > 0.95) continue;
    // The shooter jumps: somebody further away reaches the ball less often.
    const near = 1 - 0.45 * smooth(1.6, 4.5, u * len);
    out.push({ p: o, u, chance: 0.8 * (1 - smooth(0.25, 0.95, gap)) * near });
  }
  return out;
}
export const blockChance = (m, from, z) => 1 - blockers(m, from, z).reduce((free, b) => free * (1 - b.chance), 1);

// How promising is a shot from here? Returns the better corner as aim -1 or 1.
export function shotChance(m, p) {
  const gx = dirOf(p.team) * COURT.halfLength;
  const gd = goalDist(p.x, p.z, gx);
  const left = blockChance(m, p, -GOAL.halfWidth * 0.84);
  const right = blockChance(m, p, GOAL.halfWidth * 0.84);
  const block = Math.min(left, right);
  const cos = Math.abs(gx - p.x) / Math.hypot(gx - p.x, p.z);
  const value = (1 - block) * clamp(1.1 - 0.07 * (gd - 6), 0, 1) * (0.6 + 0.4 * cos);
  return { value, block, side: Math.abs(left - right) < 0.1 ? 0 : left < right ? -1 : 1, gd };
}

// Nobody but the keeper is between the player and the goal.
export function isClear(m, p) {
  const goal = { x: dirOf(p.team) * COURT.halfLength, z: 0 };
  return fieldPlayers(m, 1 - p.team).every((o) => {
    const { u, gap } = lineGap(p, goal, o);
    return u < 0.02 || gap > 1.7;
  });
}
