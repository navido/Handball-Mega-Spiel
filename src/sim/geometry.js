import { AREA, COURT, GOAL } from '../shared/constants.js';

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (lo, hi, v) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Direction in which a team attacks: +1 for HOME, -1 for AWAY.
// "Local" coordinates are (dir * x, dir * z): every team attacks towards local
// +20 and has its left wing at negative local z.
export const dirOf = (team) => (team === 0 ? 1 : -1);

// Distance to the goal at x = gx, measured like the 6 m line: to the nearest
// point between the posts.
export function goalDist(x, z, gx) {
  return Math.hypot(gx - x, z - clamp(z, -GOAL.halfWidth, GOAL.halfWidth));
}

// Point at distance r from the goal at x = gx. theta 0 = straight in front,
// positive theta = positive z.
export function arcPoint(theta, r, gx) {
  const dz = r * Math.sin(theta);
  const post = GOAL.halfWidth * clamp(theta / 0.35, -1, 1);
  return {
    x: gx - Math.sign(gx) * r * Math.cos(theta),
    z: clamp(post + dz, -COURT.halfWidth + 0.7, COURT.halfWidth - 0.7),
  };
}
export const thetaOf = (p, gx) => Math.atan2(p.z, Math.max(0.5, Math.abs(gx - p.x)));

// Smallest distance a field player keeps to the goal (just outside the line).
export const KEEP_OUT = AREA.radius + 0.12;

// Pushes a point out of the goal area at gx. Returns the outward normal if the
// point was inside, else null.
export function pushOutOfArea(p, gx) {
  const nz = clamp(p.z, -GOAL.halfWidth, GOAL.halfWidth);
  let dx = p.x - gx;
  let dz = p.z - nz;
  let d = Math.hypot(dx, dz);
  if (d >= KEEP_OUT) return null;
  if (d < 1e-6) { dx = -Math.sign(gx); dz = 0; d = 1; }
  dx /= d; dz /= d;
  p.x = gx + dx * KEEP_OUT;
  p.z = nz + dz * KEEP_OUT;
  return { x: dx, z: dz };
}

// How far point p is from the line a-b, and where along the line (u: 0 = a, 1 = b).
export function lineGap(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1e-9;
  const u = ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2;
  return { u, gap: Math.hypot(a.x + dx * u - p.x, a.z + dz * u - p.z), len: Math.sqrt(len2) };
}
