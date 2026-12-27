// What only the opponent of the mode "legend" can do: it learns from the child. The values in tuning.js switch every part on.
// With the value 0 nothing here uses the random numbers, so the other modes stay as they are.
//
//   memory  the AWAY keeper remembers the last shots and is stronger near them. The aim marker shows it.
//   read    AWAY shoots to the side where the child has saved less.
//   press   in some HOME attacks two defenders go to the ball. Then a team-mate is free.
//   rush    AWAY attacks faster while it is behind.
import { AWAY, HOME } from '../shared/constants.js';
import { clamp, goalDist, lerp, smooth, thetaOf } from './geometry.js';

const WEIGHTS = [0.6, 0.25, 0.1, 0.05]; // the newest shot counts most
export const newLessons = () => ({ shots: [], weakSide: 0 });

// 0..1: how well the keeper knows a shot at (z, y) in the goal plane.
export function known(m, z, y) {
  return m.lessons.shots.reduce((sum, s, i) => sum + WEIGHTS[i] * (1 - smooth(0.35, 1, Math.hypot(z - s.z, y - s.y))), 0);
}
export function learnShot(m, z, y) {
  if (!m.diff.memory) return;
  m.lessons.shots.unshift({ z, y });
  m.lessons.shots.length = Math.min(m.lessons.shots.length, WEIGHTS.length);
}

// After an AWAY shot: weakSide goes to the side of a goal, and away from the side of a save. -1..1
export function learnSave(m, z, goal) {
  m.lessons.weakSide = lerp(m.lessons.weakSide, Math.sign(z) * (goal ? 1 : -1), 0.4);
}
// The side of an AWAY shot. free: both corners are equally open.
export function shotSide(m, side) {
  if (side) return side;
  const { read } = m.diff, w = m.lessons.weakSide;
  return read && m.rng.chance(read * Math.abs(w)) ? Math.sign(w) : m.rng.sign();
}

export const planOf = (m, team) => (team === HOME && m.diff.press && m.rng.chance(m.diff.press) ? 'press' : null);
const PRESS = 11.5; // metres to the goal: from here on the second defender comes
// The place of the second defender beside the first one, or null.
export function pressSpot(m, carrier, gx, from) {
  if (m.attack.plan !== 'press' || !carrier || carrier.role === 'GK' || m.state.possession !== HOME) return null;
  const gd = goalDist(carrier.x, carrier.z, gx);
  if (gd > PRESS) return null;
  if (!m.attack.pressed) { m.attack.pressed = true; m.emit('tactic', { team: AWAY, plan: 'press' }); }
  const theta = thetaOf(carrier, gx);
  return { theta: theta + 0.13 * (Math.sign(from - theta) || 1), r: clamp(gd - 0.9, 6.5, 10) };
}

export function patienceOf(m) {
  const behind = clamp((m.state.score[HOME] - m.state.score[AWAY]) / 3, 0, 1);
  return m.diff.patience * (1 - m.diff.rush * behind);
}
