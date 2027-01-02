// Moves the players: acceleration limits, no overlaps, court limits, facing,
// jumps and the basic animations. The other files only set targets.
import { COURT, GOAL, offCourt } from '../shared/constants.js';
import { clamp, dirOf, dist, goalDist, KEEP_OUT, lerp, pushOutOfArea } from './geometry.js';

const ACCEL = 13;
const THUMB_ACCEL = 40; // a player steered by the child starts and stops at once
const TURN = 10; // rad/s
const BODY = 0.8; // smallest distance between two players
// How long an action animation is shown before run/idle comes back.
const ANIM_TIME = { pass: 0.4, shoot: 0.6, jumpshot: 0.85, spinshot: 0.95, block: 0.65, tackle: 0.55, save: 0.9, cheer: 99, sad: 99, sixseven: 99 };

export function setAnim(p, name, side = 0) {
  p.anim = name;
  p.animT = 0;
  p.side = side;
}
export const isBusy = (p) => p.anim in ANIM_TIME && p.animT < ANIM_TIME[p.anim];

export function goTo(m, p, x, z, speed) {
  const b = m.body[p.id];
  b.tx = x; b.tz = z; b.vmax = speed; b.steered = false;
}

export function startJump(m, p, height, time) {
  m.body[p.id].jump = { t: 0, time, height };
}

// Keeper dive: reach (z, y) after `time` seconds, stay a moment, get up.
export function startDive(m, p, z, y, time) {
  m.body[p.id].dive = { fromZ: p.z, z: clamp(z, -1.45, 1.45), y: clamp(y - 1.2, 0, 0.7), t: 0, time: Math.max(0.18, time) };
  setAnim(p, 'save', Math.abs(z) < 0.3 ? 0 : Math.sign(z));
}

function steer(m, p, b, dt) {
  let dx = b.tx - p.x, dz = b.tz - p.z;
  const d = Math.hypot(dx, dz);
  const want = d < 0.08 ? 0 : Math.min(b.vmax, d * 3.5);
  if (d > 1e-6) { dx /= d; dz /= d; }
  // Runners bend their path around somebody who stands in the way.
  if (want > 1.5 && !b.steered) {
    for (const o of m.state.players) {
      if (o === p || offCourt(o)) continue;
      const ox = o.x - p.x, oz = o.z - p.z;
      const ahead = ox * dx + oz * dz;
      if (ahead < 0.1 || ahead > 2.2 || ahead > d) continue;
      const side = oz * dx - ox * dz;
      if (Math.abs(side) > 0.95) continue;
      const push = (0.95 - Math.abs(side)) * (1 - ahead / 2.6) * (side > 0 ? -1 : 1);
      const ndx = dx - dz * push, ndz = dz + dx * push;
      const n = Math.hypot(ndx, ndz);
      dx = ndx / n; dz = ndz / n;
    }
  }
  let ax = dx * want - b.vx, az = dz * want - b.vz;
  const a = Math.hypot(ax, az), max = (b.steered ? THUMB_ACCEL : ACCEL) * dt;
  if (a > max) { ax *= max / a; az *= max / a; }
  b.vx += ax; b.vz += az;
}

function keepInBounds(m, p, b) {
  if (p.out > 0 || b.comingBack) {
    p.x = clamp(p.x, -19.5, 19.5);
    p.z = clamp(p.z, -9.7, 11);
    if (p.out <= 0 && p.z < 9.6) b.comingBack = false;
    if (p.out > 0 && p.z > 10) return;
  } else {
    p.z = clamp(p.z, -COURT.halfWidth + 0.3, COURT.halfWidth - 0.3);
    p.x = clamp(p.x, -COURT.halfLength + 0.3, COURT.halfLength - 0.3);
  }
  if (p.role === 'GK') {
    // Keepers stay in their own area.
    if (b.away) return; // except for their own throw in a shoot-out
    const gx = -dirOf(p.team) * COURT.halfLength;
    if (Math.abs(p.x - gx) > 4) p.x = gx - Math.sign(gx) * 4;
    p.z = clamp(p.z, -4, 4);
    return;
  }
  if (Math.abs(p.x) < COURT.halfLength - KEEP_OUT) { if (!b.jump) b.landing = false; return; }
  const gx = p.x > 0 ? COURT.halfLength : -COURT.halfLength;
  if (b.landing) {
    // A jump shooter may land in the area and then leaves it at once.
    if (goalDist(p.x, p.z, gx) >= KEEP_OUT && !b.jump) b.landing = false;
    return;
  }
  const n = pushOutOfArea(p, gx);
  if (n) {
    const into = b.vx * n.x + b.vz * n.z;
    if (into < 0) { b.vx -= into * n.x; b.vz -= into * n.z; }
  }
}

const firm = (m, p) => (p.role === 'GK' && !m.body[p.id].away) || p.bench;

function separate(m, ps) {
  for (let i = 0; i < 14; i++) {
    for (let j = i + 1; j < 14; j++) {
      const a = ps[i], b = ps[j];
      let dx = b.x - a.x, dz = b.z - a.z;
      if (dx > BODY || dx < -BODY || dz > BODY || dz < -BODY) continue;
      let d = Math.sqrt(dx * dx + dz * dz);
      if (d >= BODY) continue;
      if (d < 1e-4) { dx = 0; dz = 1; d = 1; }
      const push = (BODY - d) / 2 / d;
      // Keepers and substitutes do not give way, others move the full distance.
      const fa = firm(m, a), fb = firm(m, b);
      const wa = fa ? 0 : fb ? 2 : 1, wb = fb ? 0 : fa ? 2 : 1;
      a.x -= dx * push * wa; a.z -= dz * push * wa;
      b.x += dx * push * wb; b.z += dz * push * wb;
    }
  }
}

function turn(m, p, b, dt) {
  const ball = m.state.ball;
  let want;
  if (b.faceT > 0) { b.faceT -= dt; want = b.face; }
  else if (p.out > 0 && p.speed < 1) want = Math.PI; // sits and watches the court
  else if (ball.owner === p.id && p.speed < 5) want = Math.atan2(dirOf(p.team) * 20 - p.x, -p.z);
  else if (p.speed > 4.6) want = Math.atan2(b.vx, b.vz);
  else want = Math.atan2(ball.x - p.x, ball.z - p.z);
  let d = want - p.face;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  p.face += clamp(d * 9, -TURN, TURN) * dt;
  p.face = Math.atan2(Math.sin(p.face), Math.cos(p.face));
}

export function faceTo(m, p, x, z, time = 0.35) {
  const b = m.body[p.id];
  b.face = Math.atan2(x - p.x, z - p.z);
  b.faceT = time;
}

export function movePlayers(m, dt) {
  const { ball } = m.state;
  // Whoever moves later already sees the new places of the others. In a duel the teams take turns, so that it is fair.
  const players = m.orders ? m.orders[m.turn = 1 - m.turn] : m.state.players;
  for (const p of players) {
    const b = m.body[p.id];
    p.animT += dt;
    if (p.bench) continue;
    b.cool = Math.max(0, b.cool - dt);
    if (b.dive) {
      const v = b.dive;
      v.t += dt;
      const k = clamp(v.t / v.time, 0, 1);
      p.z = lerp(v.fromZ, v.z, 1 - (1 - k) * (1 - k));
      p.y = v.y * (k < 1 ? Math.sin((k * Math.PI) / 2) : Math.max(0, 1 - (v.t - v.time) * 3.5));
      b.vx = 0; b.vz = 0;
      if (v.t > v.time + 0.45) { b.dive = null; p.y = 0; }
      continue;
    }
    if (b.landing && !b.jump) {
      // Run out of the area on the shortest way.
      const gx = Math.sign(p.x || 1) * COURT.halfLength;
      const nz = clamp(p.z, -GOAL.halfWidth, GOAL.halfWidth);
      const d = goalDist(p.x, p.z, gx) || 1;
      goTo(m, p, p.x + ((p.x - gx) / d) * 3, p.z + ((p.z - nz) / d) * 3, 6);
    }
    if (b.jump) {
      const j = b.jump;
      j.t += dt;
      const k = j.t / j.time;
      if (k >= 1) { b.jump = null; p.y = 0; } else p.y = 4 * j.height * k * (1 - k);
    } else steer(m, p, b, dt); // nobody can change direction in the air
    p.x += b.vx * dt;
    p.z += b.vz * dt;
  }
  for (let i = 0; i < 3; i++) {
    separate(m, players);
    for (const p of players) if (!p.bench) keepInBounds(m, p, m.body[p.id]);
  }
  for (const p of players) {
    const b = m.body[p.id];
    if (p.bench) { p.face = Math.PI; continue; }
    p.speed = Math.hypot(b.vx, b.vz);
    turn(m, p, b, dt);
    if (isBusy(p)) continue;
    const base = p.speed < (p.anim === 'idle' ? 0.9 : 0.45) ? 'idle' : ball.owner === p.id && p.role !== 'GK' ? 'dribble' : 'run';
    if (p.anim !== base) setAnim(p, base);
  }
}

// Who can currently play: not suspended. `field` leaves the keeper out.
export const fieldPlayers = (m, team) =>
  m.state.players.filter((p) => p.team === team && p.role !== 'GK' && !offCourt(p) && !m.body[p.id].comingBack);

export function nearest(list, point) {
  let best = null, bd = Infinity;
  for (const p of list) {
    const d = dist(p, point);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
