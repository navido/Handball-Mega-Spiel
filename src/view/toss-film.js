// The three films of the coin toss: who stands where, where the coin is and what the TV cameras show. No three.js, so that a test can check it.
// The cameras always look towards +x, because only there and at the sides are stands.
import { AWAY } from '../shared/constants.js';
import { TOSS } from '../shared/toss.js';

const PI = Math.PI;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => { const q = clamp(v); return q * q * (3 - 2 * q); };
const mix = (a, b, k) => a + (b - a) * k;

export const CAPTAIN = 3; // index in the team, the centre back throws off
// Referee who throws, and the other one with the ball. They look at the camera (-x).
const JUDGES = [[[0.75, -0.3], [0.95, 0.62]], [[0.95, -0.62], [0.75, 0.3]], [[0.75, -0.3], [0.95, 0.62]]];
export const THROWS = [0, 1, 0]; // which referee throws in which scene
export const FLOOR = 1; // the scene in which the coin falls on the floor
const SPOT = [-0.55, 0.12]; // there
const HIGH = [1.9, 2.1, 3.0]; // metres that the coin rises above the hand
const TURNS = [5, 6, 7];

// [x, z, face] of player i, 0..13, on the line behind the captains. winner: 0 | 1 when it is known, otherwise null
export function placeOf(i, winner) {
  const team = i < 7 ? 0 : 1, s = team ? 1 : -1, q = i % 7;
  const turn = winner === team ? 0.15 : 1; // the winner turns to the camera
  if (q === CAPTAIN) return [0, s * 1.4, -PI / 2 - s * 1.15 * turn];
  const n = q > CAPTAIN ? q - 1 : q;
  return [4.4 + (n % 2) * 0.12, s * (1.5 + n * 0.98), -PI / 2];
}
export const judge = (scene, n) => JUDGES[scene][n];

// The coin. hand = [x, y, z] of the palm. Writes { x, y, z, flip, tilt, spin }: flip = turns about z (half a turn shows the other side),
// tilt and spin = it dances on its edge.
export function coinAt(toss, hand, start, out) {
  const { scene, since, up } = toss, floor = scene === FLOOR, end = floor ? [SPOT[0], 0.02, SPOT[1]] : hand;
  out.tilt = out.spin = 0; out.flying = false;
  if (since < TOSS.release) { out.x = hand[0]; out.y = hand[1]; out.z = hand[2]; out.flip = 0; return out; }
  if (since < TOSS.land) {
    const q = (since - TOSS.release) / (TOSS.land - TOSS.release), u = q + 0.1 * Math.sin(2 * PI * q); // slower at the top, like a slow motion
    out.x = mix(start[0], end[0], u); out.z = mix(start[2], end[2], u);
    out.y = mix(start[1], end[1], u) + 4 * HIGH[scene] * u * (1 - u);
    out.flip = (TURNS[scene] * 2 + up) * PI * u; out.flying = true;
    return out;
  }
  out.x = end[0]; out.y = end[1]; out.z = end[2]; out.flip = up * PI;
  if (floor) {
    const w = clamp((since - TOSS.land) / (TOSS.show - TOSS.land));
    out.y += 0.17 * Math.max(0, Math.sin(w * PI / 0.3)) * (w < 0.3 ? 1 : 0);
    out.tilt = 1.05 * (1 - w) ** 0.6; out.spin = 9 * w + 26 * w ** 3;
  }
  return out;
}

const shot = (o, x, y, z, lx, ly, lz, lens = 1) => { o[0] = x; o[1] = y; o[2] = z; o[3] = lx; o[4] = ly; o[5] = lz; o[6] = lens; return o; };

// Until the choice. The camera arrives and then keeps moving very slowly.
function arrive(scene, t, o) {
  const d = Math.sin(t * 0.35);
  if (scene === 0) { const e = ease(t / 2.8); return shot(o, mix(-13, -4.7, e), mix(9.6, 1.75, e), mix(-7.5, -0.9 + d * 0.5, e), mix(-1, 0.4, e), mix(1.5, 1.2, e), 0, 1); }
  if (scene === 1) { const a = mix(-1.2, 0.3, ease(t / 3.6)) + d * 0.1; return shot(o, 0.3 - Math.cos(a) * 4.5, 1.5 + 0.05 * Math.sin(t * 1.7), Math.sin(a) * 4.5, 0.3, 1.18, 0, 1); }
  const e = ease(t / 3.2); return shot(o, mix(-2.4, -4.6, e), mix(10.4, 3.5, e), d * 0.4, mix(0.2, 0.4, e), mix(0, 0.95, e), 0, 1);
}

// During the throw the camera belongs to the coin c.
function follow(scene, s, c, o) {
  if (scene === 0) return shot(o, -3.0, 0.45, 1.0, 0.55, mix(1.35, c.y, 0.8), mix(0, c.z, 0.7), 1.3);
  if (scene === 1) {
    if (s < TOSS.land - 0.25) return shot(o, c.x - 2.1, c.y * 0.8 + 0.3, c.z - 0.5, c.x, c.y, c.z, 1.1);
    const e = ease((s - TOSS.land - 0.45) / 0.55); // from the floor up over the coin
    return shot(o, mix(SPOT[0] - 1.35, SPOT[0] - 0.5, e), mix(0.2, 0.95, e), SPOT[1] + mix(-0.25, 0, e), SPOT[0], mix(0.14, 0.02, e), SPOT[1], 1.15);
  }
  return shot(o, -2.9, 5.5, 0, mix(0.3, c.x, 0.6), mix(0.9, c.y, 0.76), mix(0, c.z, 0.6), 1);
}

// The camera at this moment: [x, y, z, look x, y, z, lens]. lens > 1 = closer. calm = reduced motion: still pictures with cuts
export function film(toss, c, hand, calm, o = []) {
  const { scene, since: s } = toss;
  if (s < 0 || (calm && s < TOSS.land + 0.1)) return arrive(scene, calm ? 20 : toss.t, o);
  if (s >= TOSS.winner) { // the captain who may throw off
    const z = placeOf(toss.winner === AWAY ? 7 + CAPTAIN : CAPTAIN, toss.winner)[1], e = calm ? 1 : ease((s - TOSS.winner) / 2.2);
    return shot(o, mix(-3.5, -2.9, e), mix(1.0, 1.2, e), z * mix(0.6, 0.75, e), 0, 1.22, z * 0.85, 0.95);
  }
  if (s < TOSS.land + 0.1 || scene === FLOOR) return follow(scene, calm ? 99 : s, c, o);
  const e = calm ? 1 : ease((s - TOSS.land) / 1.2); // close to the hands
  return shot(o, hand[0] - mix(0.95, 0.72, e), hand[1] + mix(0.35, 0.62, e), hand[2] - 0.12, hand[0], hand[1] - 0.07, hand[2], 1.1);
}
