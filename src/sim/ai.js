// Where everybody runs, and what the computer decides.
import { AWAY, COURT, HOME } from '../shared/constants.js';
import { arcPoint, clamp, dirOf, dist, goalDist, lerp, thetaOf } from './geometry.js';
import { blockChance, isClear, passLane, shotChance } from './lanes.js';
import { fieldPlayers, goTo, nearest, setAnim } from './movement.js';
import { inTheWay } from './defence.js';
import { canCatch, startShot, throwPass } from './ball.js';
import { patienceOf, pressSpot, shotSide } from './legend.js';
import { SPEED, TIME } from './tuning.js';

// Attack positions in local coordinates (goal at x = 20, left wing at -z).
const ATTACK = {
  LW: [13.2, -6.4], CB: [10, 0], RW: [13.2, 6.4], PV: [13.6, 0],
};
// Where the outlets wait while their keeper has the ball.
const OUTLET = { LW: [2, -7.5], CB: [-8, 0], RW: [2, 7.5], PV: [5, 1] };
// Order of the defenders from left to right.
const DEFENCE_ORDER = ['LW', 'CB', 'PV', 'RW'];
const WAVE = { LW: [1, 1.3], CB: [0.8, 1.6], RW: [1, 1.3], PV: [0, 3] };

// ---- Attack ---------------------------------------------------------------

// The centre and a wing change places now and then.
function updateCrossing(m, dt) {
  const a = m.attack;
  a.crossIn -= dt;
  if (a.crossIn > 0) return;
  a.crossIn = m.rng.range(3.5, 6);
  const mates = fieldPlayers(m, m.state.possession);
  const cb = mates.find((p) => m.body[p.id].slot === 'CB');
  const back = mates.find((p) => m.body[p.id].slot === (m.rng.chance(0.5) ? 'LW' : 'RW'));
  if (!cb || !back) return;
  const slot = m.body[back.id].slot;
  m.body[back.id].slot = 'CB';
  m.body[cb.id].slot = slot;
}

// The pivot moves along the 6 m line, never in front of the ball carrier or the centre:
// there they would hide each other and one tap would mean both.
const PIVOT_GAP = 3;
function pivotSpot(m, p, owner) {
  const s = m.state, dir = dirOf(p.team);
  const wish = WAVE.PV[1] * Math.sin(m.time * 0.75 + m.body[p.id].seed) + 0.18 * dir * s.ball.z;
  const others = fieldPlayers(m, p.team).filter((o) => o !== p && (o === owner || s.ball.target === o.id || m.body[o.id].slot === 'CB')).map((o) => dir * o.z);
  const now = dir * p.z;
  let best = wish, cost = Infinity;
  for (const z of [wish, ...others.flatMap((o) => [o - PIVOT_GAP, o + PIVOT_GAP])]) {
    if (Math.abs(z) > 6) continue;
    const c = Math.abs(z - wish) + Math.abs(z - now) + others.reduce((n, o) => n + 9 * Math.max(0, PIVOT_GAP - 0.01 - Math.abs(z - o)), 0);
    if (c < cost) { cost = c; best = z; }
  }
  const side = Math.max(0, Math.abs(best) - 1.5);
  return [COURT.halfLength - Math.sqrt(6.35 ** 2 - side ** 2), best];
}

function attackSpot(m, p) {
  const s = m.state, dir = dirOf(p.team), slot = m.body[p.id].slot;
  const owner = s.ball.owner === null ? null : s.players[s.ball.owner];
  if (owner && owner.role === 'GK') return OUTLET[slot];
  if (slot === 'PV') return pivotSpot(m, p, owner);
  const [x, z] = ATTACK[slot], [wx, wz] = WAVE[slot];
  const t = m.time * 1.15 + m.body[p.id].seed;
  // Feints: small waves, plus a slight shift towards the ball.
  return [x + wx * Math.sin(t * 1.3), z + wz * Math.sin(t) + 0.08 * dir * s.ball.z];
}

function stopNow(m, p) {
  goTo(m, p, p.x, p.z, 1);
  m.body[p.id].steered = true;
}
const steers = (m, p) => m.human[p.team] && (m.hand[p.team].move || (m.hand[p.team].still > 0 && m.hand[p.team].steeredId === p.id));

// The child steers this player with the left thumb.
function steerBy(m, p, speed) {
  const hand = m.hand[p.team];
  if (!hand.move) return stopNow(m, p);
  const { x, z } = hand.move;
  goTo(m, p, p.x + x * 4, p.z + z * 4, speed * Math.min(1, Math.hypot(x, z)));
  m.body[p.id].steered = true;
  hand.steeredId = p.id;
}

function moveCarrier(m, p, dt) {
  const dir = dirOf(p.team), gx = dir * COURT.halfLength;
  const b = m.body[p.id], a = m.attack;
  if (m.freeThrow > 0) return goTo(m, p, p.x, p.z, 1);
  if (p.role === 'GK') return goTo(m, p, -dir * 16.8, clamp(p.z, -1.5, 1.5), 3);
  if (steers(m, p)) return steerBy(m, p, SPEED.ball);
  const gd = goalDist(p.x, p.z, gx);
  if (isClear(m, p) && Math.abs(thetaOf(p, gx)) < 1.15) {
    // Free way: run to the 6 m line.
    const t = arcPoint(thetaOf(p, gx) * 0.8, 6.3, gx);
    return goTo(m, p, t.x, t.z, SPEED.ball);
  }
  // A defender of the child in the way slows the computer down.
  const slow = !m.human[p.team] && fieldPlayers(m, HOME).some((d) => inTheWay(d, p, 1.5)) ? 0.55 : 1;
  if (gd > 11) {
    const [x, z] = ATTACK[b.slot];
    return goTo(m, p, dir * Math.min(x, 12), dir * z, SPEED.ball * (p.team === AWAY ? m.diff.awaySprint : 1) * slow);
  }
  // Set attack: look for the best gap nearby, twice a second.
  a.gapIn -= dt;
  if (a.gapIn <= 0 || a.gapFor !== p.id) {
    a.gapIn = m.rng.range(0.45, 0.8);
    a.gapFor = p.id;
    const here = thetaOf(p, gx);
    const r = b.slot === 'PV' ? 6.3 : clamp(gd - 0.5, 7.6, 9.2);
    let best = -9;
    for (let i = -2; i <= 2; i++) {
      const t = arcPoint(clamp(here + i * 0.13, -1.15, 1.15), r, gx);
      const spot = { x: t.x, z: t.z, team: p.team };
      const block = Math.min(blockChance(m, spot, -1.2), blockChance(m, spot, 1.2));
      const v = 1 - block - 0.05 * Math.abs(i) + m.rng.range(0, 0.15);
      if (v > best) { best = v; a.gap = t; }
    }
  }
  goTo(m, p, a.gap.x, a.gap.z, SPEED.set * slow);
}

export function moveAttack(m, team, dt) {
  const s = m.state, dir = dirOf(team), quick = team === AWAY ? m.diff.awaySprint : 1;
  updateCrossing(m, dt);
  for (const p of fieldPlayers(m, team)) {
    if (s.ball.owner === p.id) { moveCarrier(m, p, dt); continue; }
    const [lx, lz] = attackSpot(m, p);
    const slot = m.body[p.id].slot, z = clamp(dir * lz, -9.2, 9.2);
    const catching = s.ball.mode === 'pass' && s.ball.target === p.id;
    let x = dir * lx;
    if (slot !== 'PV' && dir * s.ball.x > 6) {
      // All but the pivot wait a little deeper and catch the ball at a run towards the goal.
      if (catching && goalDist(p.x, p.z, dir * COURT.halfLength) > 7.6) { goTo(m, p, p.x + dir * 3, p.z * 0.97, SPEED.run); continue; }
      x -= dir * 1.2;
    }
    const far = Math.hypot(x - p.x, z - p.z);
    // Nobody waits for the ball while running away from it.
    goTo(m, p, x, z, catching ? 3.5 : far > 3.5 ? SPEED.sprint * quick : SPEED.set);
  }
  const owner = s.ball.owner;
  if (owner === team * 7) moveCarrier(m, s.players[owner], dt);
}

// ---- Defence --------------------------------------------------------------

// The defence of the computer. A child has its own in defence.js.
// Everybody stands on the 6 m line between ball and goal. Each defender
// follows an attacker a little; the one at the ball steps out.
export function moveDefence(m) {
  const team = AWAY, s = m.state, dir = dirOf(team), gx = -dir * COURT.halfLength;
  const mine = fieldPlayers(m, team).sort((a, b) => DEFENCE_ORDER.indexOf(m.place[a.id]) - DEFENCE_ORDER.indexOf(m.place[b.id]));
  if (!mine.length) return; // only in the training
  const ballTheta = thetaOf(s.ball, gx);
  const rivals = fieldPlayers(m, 1 - team).map((p) => ({ p, theta: dir * thetaOf(p, gx) })).sort((a, b) => a.theta - b.theta);
  const carrier = s.ball.owner !== null ? s.players[s.ball.owner] : s.ball.target !== null ? s.players[s.ball.target] : null;
  const slots = mine.map((p, i) => {
    const n = mine.length;
    const wide = 0.24 * (n - 1);
    let theta = n > 1 ? lerp(-wide, wide, i / (n - 1)) : 0;
    const r = rivals[Math.round((i * (rivals.length - 1)) / Math.max(1, n - 1))];
    if (r) theta = lerp(theta, clamp(r.theta, -1.1, 1.1), 0.35);
    return lerp(dir * theta, ballTheta, 0.16);
  });
  // One defender steps out. They keep the job until
  // somebody else stands clearly better, so nobody turns back and forth.
  let out = -1;
  if (carrier && carrier.team !== team) {
    const ct = thetaOf(carrier, gx);
    const off = (i) => Math.abs(slots[i] - ct);
    slots.forEach((t, i) => { if (out < 0 || off(i) < off(out)) out = i; });
    const old = mine.findIndex((p) => p.id === m.out[team]);
    if (old >= 0 && off(old) < off(out) + 0.14) out = old;
    slots[out] = lerp(slots[out], ct, m.diff.cover);
    m.out[team] = mine[out].id;
  }
  // Mode "legend": sometimes a neighbour comes too.
  let second = -1, spot = null;
  if (out >= 0) {
    const ct = thetaOf(carrier, gx);
    mine.forEach((_, i) => { if (Math.abs(i - out) === 1 && (second < 0 || Math.abs(slots[i] - ct) < Math.abs(slots[second] - ct))) second = i; });
    spot = second < 0 ? null : pressSpot(m, carrier, gx, slots[second]);
  }
  mine.forEach((p, i) => {
    if (spot && i === second) { const t = arcPoint(spot.theta, spot.r, gx); goTo(m, p, t.x, t.z, m.diff.defSpeed); return; }
    const r = i === out ? clamp(goalDist(carrier.x, carrier.z, gx) - 1.25, 6.5, m.diff.stepOut) : 6.6;
    const t = arcPoint(slots[i], r, gx);
    const far = Math.hypot(t.x - p.x, t.z - p.z);
    goTo(m, p, t.x, t.z, far > 5 ? SPEED.back : m.diff.defSpeed);
  });
}

export function moveKeeper(m, team) {
  const s = m.state, p = s.players[team * 7];
  if (s.ball.owner === p.id || s.seven?.shooter === p.id) return;
  const gx = -dirOf(team) * COURT.halfLength;
  const { ball } = s;
  // Fetch a loose ball in the own area.
  if (s.phase === 'play' && ball.mode === 'loose' && !m.restart && goalDist(ball.x, ball.z, gx) < 6 && ball.x * gx > 0) {
    return goTo(m, p, ball.x, ball.z, 6);
  }
  const near = goalDist(ball.x, ball.z, gx) < 14;
  goTo(m, p, gx - Math.sign(gx) * (near ? 0.8 : 1.8), clamp(ball.z * 0.09, -0.7, 0.7), m.body[p.id].away ? SPEED.sprint : 3);
}

// One player of each team runs to a loose ball.
export function chaseLoose(m) {
  const { ball } = m.state;
  if (ball.mode !== 'loose' || m.restart) return;
  const gx = ball.x > 0 ? COURT.halfLength : -COURT.halfLength;
  const at = { x: ball.x + ball.vx * 0.25, z: ball.z + ball.vz * 0.25 };
  if (goalDist(at.x, at.z, gx) < 6) return;
  for (const team of [HOME, AWAY]) {
    const p = nearest(canCatch(m, team), at);
    if (p) goTo(m, p, at.x, at.z, SPEED.sprint);
  }
}

// ---- Decisions ------------------------------------------------------------

// Everybody who can get a pass, with the safety of the pass.
export function passList(m, from) {
  return canCatch(m, from.team).filter((p) => p !== from).map((p) => ({ id: p.id, open: passLane(m, from, p).open }));
}

function bestPass(m, from, prefer) {
  let best = null, bv = -9;
  for (const o of passList(m, from)) {
    const p = m.state.players[o.id];
    let v = o.open + m.rng.range(0, 0.45) + (prefer ? prefer(p, o.open) : 0);
    if (o.id === m.attack.lastPasser) v -= 0.25;
    if (v > bv) { bv = v; best = { p, open: o.open }; }
  }
  return best;
}

function passTo(m, from, p) {
  m.attack.lastPasser = from.id;
  throwPass(m, from, p);
}

const forward = (from) => (p) => clamp((dirOf(from.team) * (p.x - from.x)) / 40, -0.2, 0.4);

// A fast break: the ball comes near the goal while at most two of the four defenders are back. It is decided once per attack
// and lasts a few seconds, then the others are back and the normal play goes on.
const BREAK = { near: 13, lasts: 4, shot: 8.5 };
function isBreak(m, p, gd) {
  const a = m.attack, gx = dirOf(p.team) * COURT.halfLength;
  if (m.drill || gd > BREAK.near) return false;
  a.breakAt ??= fieldPlayers(m, 1 - p.team).filter((d) => goalDist(d.x, d.z, gx) < gd - 0.3).length <= 2 ? a.t : -Infinity;
  return a.t - a.breakAt < BREAK.lasts;
}

// AWAY attack: about 5 to 13 s including the way forward, then a shot from a good position.
export function thinkAway(m, dt) {
  const s = m.state, a = m.attack, { rng } = m;
  if (s.ball.owner === null || m.windup || m.freeThrow > 0) return;
  const p = s.players[s.ball.owner];
  a.next -= dt;
  if (p.role === 'GK') {
    if (m.holdT > 0.6) { const o = bestPass(m, p, forward(p)); if (o) passTo(m, p, o.p); }
    return;
  }
  if (m.holdT < 0.3) return;
  a.thinkIn -= dt;
  if (a.thinkIn > 0) return;
  a.thinkIn = 0.12;
  const c = shotChance(m, p);
  const free = c.gd < 7.3 && c.block < 0.15 && isClear(m, p);
  const shoot = () => !m.drill?.def.noShots && startShot(m, p, shotSide(m, c.side) * rng.range(0.5, 1), rng.next());
  // Fast break or a gap. The child gets a moment to close it.
  if (m.holdT > m.diff.clearWait && free && !nearestWithin(m, p, 1.2)) return shoot();
  if (isBreak(m, p, c.gd)) {
    // Straight to the goal and shoot. Only one pass is allowed, past a defender to somebody who is free.
    const covered = c.block > 0.3;
    if (covered && !a.breakPass && m.holdT > 0.4) {
      const o = bestPass(m, p, (q) => shotChance(m, q).value);
      if (o && o.open > 0.5 && shotChance(m, o.p).value > c.value + 0.2) { a.breakPass = true; return passTo(m, p, o.p); }
    }
    if (m.holdT > m.diff.clearWait && c.gd < (covered ? BREAK.shot : 7.3)) return shoot();
    if (a.t - a.breakAt < BREAK.lasts - 1 || !covered) return;
  }
  const late = a.t - a.until * patienceOf(m);
  if (late > 0) {
    const star = m.body[p.id].slot === a.star;
    if (c.gd < 10.2 && c.value > 0.66 - late * 0.07 - (star ? 0.2 : 0)) return shoot();
    if (late > 5 && c.gd < 12) return shoot();
  }
  if (a.next > 0) return;
  if (c.gd > 13 && !nearestWithin(m, p, 2)) return; // still running forward
  // A defender at the side gave the child time. But nobody passes the ball away with a free way to the goal.
  if (free && !m.drill) return shoot();
  // Shortly before the end the ball goes to the chosen finisher.
  const wants = (o) => (late > -1.5 && m.body[o.id].slot === a.star ? 0.7 : 0) + (late > 0 ? shotChance(m, o).value * 0.6 : 0);
  const o = bestPass(m, p, wants);
  a.next = rng.range(0.8, 1.9) * m.diff.passTempo;
  if (o && o.open > 0.3) passTo(m, p, o.p);
}
const nearestWithin = (m, p, d) => {
  const o = nearest(fieldPlayers(m, 1 - p.team), p);
  return o && dist(o, p) < d;
};

// The team of a child acts alone only if the child does nothing for a long time, or if the
// attack takes too long (passive play). The keeper always throws out alone.
export function thinkChild(m) {
  const s = m.state, a = m.attack;
  if (m.drill || s.ball.owner === null || m.windup || m.freeThrow > 0) return;
  const p = s.players[s.ball.owner];
  if (p.role === 'GK') {
    if (m.holdT > 1.6) { const o = bestPass(m, p, forward(p)); if (o) passTo(m, p, o.p); }
    return;
  }
  const passive = a.t > TIME.passive;
  if (m.idleT < TIME.idle && !passive) return;
  if (m.holdT < 0.6) return;
  const c = shotChance(m, p);
  if (c.gd < 11 && (passive || c.value > 0.55 || a.autoPasses >= 2)) {
    return startShot(m, p, (c.side || m.rng.sign()) * m.rng.range(0.3, 0.95), m.rng.next(), true);
  }
  const o = bestPass(m, p);
  if (!o) return;
  a.autoPasses++;
  m.idleT = TIME.idle - TIME.idleNext;
  passTo(m, p, o.p);
}

// AWAY defenders tackle a carrier who stays close to them.
export function awayTackles(m, dt) {
  const s = m.state;
  if (m.drill || s.ball.owner === null || m.windup || m.freeThrow > 0 || m.safeT > 0) return;
  const p = s.players[s.ball.owner];
  if (p.team !== HOME || p.role === 'GK') return;
  const d = nearest(canCatch(m, AWAY), p); // not somebody who has just landed in the goal area
  if (!d || dist(d, p) > 1.6 || m.body[d.id].cool > 0) return;
  if (!m.rng.chance(m.diff.tackleRate * dt * 2)) return;
  setAnim(d, 'tackle');
  m.body[d.id].cool = 1.5;
  const r = m.rng.next();
  if (r < m.diff.tackleSteal) m.onSteal(d);
  else if (r < m.diff.tackleSteal + 0.45) m.onFoul(d, p);
}
