// Where the fans walk, who sits in which block, and what the crowd feels. No three.js here, so that a test can check it.
import { AWAY, HOME } from '../shared/constants.js';

export const AISLES = [-8.5, 5.5, 19.5]; // x of the stairs in the two long stands
const STREET = 96, GANG = 60;
const mod = (a, n) => ((a % n) + n) % n;
export const part = (i, k) => mod(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453, 1); // a fixed number 0..1 for every fan

// Fans outside: from far away along the path into the entrance. On a roof they walk around the stadium.
export function streetFan(i, t, roof, out = {}) {
  const speed = 2.1 + part(i, 1) * 1.1;
  if (roof) {
    const dir = i % 2 ? 1 : -1, a = part(i, 2) * Math.PI * 2 + dir * t * speed / 40, c = Math.cos(a), s = Math.sin(a), k = (v) => Math.sign(v) * Math.abs(v) ** 0.25, wide = 2.5 + part(i, 3) * 4;
    out.x = k(c) * (38 + wide); out.z = k(s) * (27 + wide); out.y = 0; out.face = Math.atan2(-s * dir * 1.2, c * dir); out.size = 1.25;
    return out;
  }
  const u = mod(part(i, 2) * STREET + t * speed, STREET);
  out.x = -136 + u; out.z = (part(i, 3) - 0.5) * 9; out.y = 0; out.face = Math.PI / 2;
  out.size = 1.3 * Math.min(1, u / 4, (STREET - u) / 3); // appear far away, disappear in the door
  return out;
}

// Fans inside: behind the boards, and up and down the stairs between the seats.
// Everybody on the same way has the same speed and a fixed distance to the next one, so nobody walks through anybody.
// heightAt(d) = height of the step d metres behind the front edge
export const FAN_WIDE = 0.36; // half the width of a walking fan with arms, at size 1
const LANE = 0.38, FOOT = 15.45, CLIMB = 5.85; // half the distance of the two lanes, z of the lowest place, way to the top
const UP = 10, TURN = 4, ROUNDTRIP = 2 * (UP + TURN), ON_STAIRS = 5, IN_GANG = 7; // most fans on one stair and on one side
// climb(side) = metres the fans walk up on the left (-1) or right (1) side, for lower stands
export function standFan(i, t, heightAt, out = {}, climb = null) {
  out.size = 1;
  if (i % 3) { // stairs: up on one lane, a look around while changing the lane, down on the other
    const j = i - Math.floor(i / 3) - 1, stair = j % 6, side = stair % 2 ? 1 : -1;
    const u = mod(Math.floor(j / 6) * ROUNDTRIP / ON_STAIRS + part(stair, 2) * ROUNDTRIP + t * 0.85, ROUNDTRIP);
    const top = u >= UP && u < UP + TURN, low = u >= ROUNDTRIP - TURN, down = u >= UP + TURN;
    const f = down ? Math.max(0, 1 - (u - UP - TURN) / UP) : Math.min(1, u / UP);
    const way = climb ? climb(side) : CLIMB, cross = top ? (u - UP) / TURN : low ? 1 - (u - ROUNDTRIP + TURN) / TURN : down ? 1 : 0;
    out.x = AISLES[stair >> 1] + LANE * (1 - 2 * cross * cross * (3 - 2 * cross)); out.z = side * (FOOT + f * way);
    out.y = heightAt(FOOT + f * way - 15.18, side);
    out.face = (side > 0) === (top || (down && !low)) ? Math.PI : 0; // at the top they look at the court
    out.walk = !top && !low;
    if (way < 4 && Math.floor(j / 6) % 2) out.size = 0.001; // short stairs have room for fewer fans
    return out;
  }
  // The gang is only 0.58 m wide: smaller fans, one behind the other.
  const g = i / 3, side = g % 2 ? 1 : -1, u = mod((g >> 1) * GANG / IN_GANG + part(side + 1, 3) * GANG + t * 1.3 * side, GANG);
  out.x = -28 + u * 52 / GANG; out.z = side * 14.89; out.y = 0; out.face = side * Math.PI / 2; out.size = 0.78; out.walk = true;
  return out;
}

// Places around the stands: 0 = left stand beside the own goal, 0.5 = behind the far goal, 1 = right stand beside the own goal.
const SIDE = 41, CORNER = 8, HALF = 15, FRONT_X = 25, ROUND = (SIDE + CORNER + HALF) * 2; // metres
export function wavePlace(x, z) {
  const dx = x - FRONT_X, dz = Math.abs(z) - HALF;
  const way = dx <= 0 ? HALF + CORNER - dx : dz <= 0 ? Math.abs(z) : HALF + CORNER * Math.atan2(dz, dx) / (Math.PI / 2); // from the middle of the far side
  return Math.min(1, Math.max(0, 0.5 + Math.sign(z) * way / ROUND));
}
// How far the fan at this place stands up while the front of the wave is at `front`. The shader in crowd.js does the same.
export const WAVE_WIDTH = 0.07;
export function waveLift(place, front) { const d = 1 - Math.min(1, Math.abs(place - front) / WAVE_WIDTH); return d * d * (3 - 2 * d); }

// Fans of a team sit together: HOME on the left of the screen, AWAY on the right, like the names on the score board.
// Others sit between them and behind the goal. The long blocks end at the stairs.
const BLOCKS = [[4, 20], [28.5, 42.5], [56.5, 65]]; // metres from the middle of the far side
export function blockOf(x, z) {
  const way = (wavePlace(x, z) - 0.5) * ROUND, d = Math.abs(way);
  return BLOCKS.some(([a, b]) => d >= a && d < b) ? (way < 0 ? HOME : AWAY) : null;
}

export const HANDS = { free: 0, scarf: 1, flag: 2, banner: 3 };
export const depthOf = ([x, , z]) => Math.max(x - 25.18, Math.abs(z) - 15.18); // metres behind the front edge
const far = (a, list, d) => list.every((b) => Math.hypot(a[0] - b[0], a[2] - b[2]) >= d);
// Who holds what. Flags and banners stay away from the front edge, and from the roofs over the last rows.
// -> { teams: [0 | 1 | null], hands: [HANDS], banners: [{ team, x, y, z, face }] }
export function dressSeats(seats) {
  const teams = seats.map((s) => blockOf(s[0], s[2])), hands = seats.map(() => HANDS.free), banners = [];
  for (const team of [HOME, AWAY]) for (const way of [9.5, 35.5]) {
    const place = 0.5 + (team === HOME ? -way : way) / ROUND;
    let best = -1, bestD = 1e9;
    seats.forEach((s, i) => {
      const d = depthOf(s), off = Math.abs(wavePlace(s[0], s[2]) - place) * ROUND + Math.abs(d - 2.4);
      if (teams[i] === team && d > 1 && d < 3.2 && off < bestD) { best = i; bestD = off; }
    });
    if (best < 0) continue;
    const [x, y, z, face] = seats[best];
    banners.push({ team, x, y, z, face });
    seats.forEach((s, i) => { if (Math.abs(s[1] - y) < 0.05 && Math.abs(depthOf(s) - depthOf(seats[best])) < 0.25 && Math.hypot(s[0] - x, s[2] - z) < 1.6) hands[i] = HANDS.banner; });
  }
  const middle = banners.map((b) => [b.x, b.y, b.z]), order = seats.map((_, i) => i).sort((a, b) => part(a, 11) - part(b, 11));
  for (const team of [HOME, AWAY]) {
    const flags = [], scarves = [];
    for (const i of order) {
      const s = seats[i], d = depthOf(s);
      if (teams[i] !== team || hands[i] || !far(s, middle, 2.6)) continue;
      if (flags.length < 12 && d > 0.9 && d < 4.4 && far(s, flags, 2.6)) { hands[i] = HANDS.flag; flags.push(s); }
      else if (scarves.length < 18 && far(s, scarves, 1.3) && far(s, flags, 0.9)) { hands[i] = HANDS.scarf; scarves.push(s); }
    }
  }
  return { teams, hands, banners };
}

// What the crowd feels in this moment, for crowd.update() in crowd.js. Fills and returns `out`.
//   joy = how many cheer without a reason, party = joy of the team that cheered last, fair = everybody claps at the end,
//   clap = [fans of HOME, others, fans of AWAY], near = 0..1 how close the ball is to the goal, quiet = time for a wave, hush = no wave now
const ramp = (a, b, v) => { const f = Math.min(1, Math.max(0, (v - a) / (b - a))); return f * f * (3 - 2 * f); };
export const newMood = () => ({ joy: 0, party: 0, fair: false, clap: [0, 0, 0], near: 0, quiet: false, hush: false });
export function crowdMood(state, mode, out) {
  const { phase, possession, shot, seven, ball } = state, match = mode === 'match' || mode === 'replay';
  const seventh = phase === 'seven', done = phase === 'goal' || phase === 'end', attack = seventh && seven ? seven.team : possession;
  const x = (ball && Number.isFinite(ball.x) ? ball.x : 0) * (attack === AWAY ? -1 : 1);
  out.near = !match || done || shot ? 0 : seventh ? 1 : phase === 'play' ? ramp(4, 13, x) : 0;
  out.party = match && done ? 0.8 : 0;
  out.fair = match && phase === 'end';
  out.joy = !match ? 0.3 : done ? 0 : shot ? 0.2 : 0.04;
  out.clap[0] = out.near * (attack === AWAY ? 0.2 : 1); out.clap[1] = out.near * 0.55; out.clap[2] = out.near * (attack === AWAY ? 1 : 0.2);
  if (match && phase === 'kickoff') out.clap[0] = out.clap[1] = out.clap[2] = 0.4;
  out.hush = mode === 'replay' || mode === 'team' || mode === 'intro' || mode === 'toss' || !!shot || seventh || done;
  out.quiet = !out.hush && out.near < 0.4;
  return out;
}
