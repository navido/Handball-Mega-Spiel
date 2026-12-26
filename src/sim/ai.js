// Where everybody runs, and what the computer decides.
import { AWAY, COURT, HOME } from '../shared/constants.js';
import { arcPoint, clamp, dirOf, dist, goalDist, lerp, thetaOf } from './geometry.js';
import { blockChance, isClear, passLane, shotChance } from './lanes.js';
import { fieldPlayers, goTo, nearest, setAnim } from './movement.js';
import { canCatch, startShot, throwPass } from './ball.js';
import { SPEED, TIME } from './tuning.js';

// Attack positions in local coordinates (goal at x = 20, left wing at -z).
const ATTACK = {
  LW: [17.4, -8.7], LB: [10.7, -5.2], CB: [9.5, 0], RB: [10.7, 5.2], RW: [17.4, 8.7], PV: [13.6, 0],
};
// Where the outlets wait while their keeper has the ball.
const OUTLET = { LW: [4, -8.4], LB: [-6, -5], CB: [-8, 0], RB: [-6, 5], RW: [4, 8.4], PV: [3, 1] };
// Order of the defenders from left to right.
const DEFENCE_ORDER = ['LW', 'LB', 'CB', 'PV', 'RB', 'RW'];
const WAVE = { LW: [0.6, 0.3], LB: [0.9, 1.1], CB: [0.7, 1.3], RB: [0.9, 1.1], RW: [0.6, 0.3], PV: [0, 2.7] };

// ---- Attack ---------------------------------------------------------------

// Two neighbouring backs change places now and then.
function updateCrossing(m, dt) {
  const a = m.attack;
  a.crossIn -= dt;
  if (a.crossIn > 0) return;
  a.crossIn = m.rng.range(3.5, 6);
  const mates = fieldPlayers(m, m.state.possession);
  const cb = mates.find((p) => m.body[p.id].slot === 'CB');
  const back = mates.find((p) => m.body[p.id].slot === (m.rng.chance(0.5) ? 'LB' : 'RB'));
  if (!cb || !back) return;
  const slot = m.body[back.id].slot;
  m.body[back.id].slot = 'CB';
  m.body[cb.id].slot = slot;
}

function attackSpot(m, p) {
  const s = m.state, dir = dirOf(p.team), slot = m.body[p.id].slot;
  const owner = s.ball.owner === null ? null : s.players[s.ball.owner];
  if (owner && owner.role === 'GK') return OUTLET[slot];
  const [x, z] = ATTACK[slot], [wx, wz] = WAVE[slot];
  const t = m.time * (slot === 'PV' ? 0.75 : 1.15) + m.body[p.id].seed;
  // Feints: small waves, plus a slight shift towards the ball.
  return [x + wx * Math.sin(t * 1.3), z + wz * Math.sin(t) + (slot === 'PV' ? 0.18 : 0.08) * dir * s.ball.z];
}

function moveCarrier(m, p, dt) {
  const dir = dirOf(p.team), gx = dir * COURT.halfLength;
  const b = m.body[p.id], a = m.attack;
  if (m.freeThrow > 0) return goTo(m, p, p.x, p.z, 1);
  if (p.role === 'GK') return goTo(m, p, -dir * 16.8, clamp(p.z, -1.5, 1.5), 3);
  const gd = goalDist(p.x, p.z, gx);
  if (isClear(m, p) && Math.abs(thetaOf(p, gx)) < 1.15) {
    // Free way: run to the 6 m line.
    const t = arcPoint(thetaOf(p, gx) * 0.8, 6.3, gx);
    return goTo(m, p, t.x, t.z, SPEED.ball);
  }
  if (gd > 11) {
    const [x, z] = ATTACK[b.slot];
    return goTo(m, p, dir * Math.min(x, 12), dir * z, SPEED.ball * (p.team === AWAY ? m.diff.awaySprint : 1));
  }
  // Set attack: look for the best gap nearby, twice a second.
  a.gapIn -= dt;
  if (a.gapIn <= 0 || a.gapFor !== p.id) {
    a.gapIn = m.rng.range(0.45, 0.8);
    a.gapFor = p.id;
    const here = thetaOf(p, gx);
    const wing = b.slot === 'LW' || b.slot === 'RW';
    const r = b.slot === 'PV' ? 6.3 : wing ? 6.6 : clamp(gd - 0.5, 7.6, 9.2);
    let best = -9;
    for (let i = -2; i <= 2; i++) {
      const t = arcPoint(clamp(here + i * 0.13, -1.15, 1.15), r, gx);
      const spot = { x: t.x, z: t.z, team: p.team };
      const block = Math.min(blockChance(m, spot, -1.2), blockChance(m, spot, 1.2));
      const v = 1 - block - 0.05 * Math.abs(i) + m.rng.range(0, 0.15) - (wing ? 0.12 * Math.abs(here + i * 0.13) : 0);
      if (v > best) { best = v; a.gap = t; }
    }
  }
  goTo(m, p, a.gap.x, a.gap.z, SPEED.set);
}

export function moveAttack(m, team, dt) {
  const s = m.state, dir = dirOf(team), quick = team === AWAY ? m.diff.awaySprint : 1;
  updateCrossing(m, dt);
  for (const p of fieldPlayers(m, team)) {
    if (s.ball.owner === p.id) { moveCarrier(m, p, dt); continue; }
    const [lx, lz] = attackSpot(m, p);
    const x = dir * lx, z = clamp(dir * lz, -9.2, 9.2);
    const far = Math.hypot(x - p.x, z - p.z);
    // Nobody waits for the ball while running away from it.
    const catching = s.ball.mode === 'pass' && s.ball.target === p.id;
    goTo(m, p, x, z, catching ? 3.5 : far > 3.5 ? SPEED.sprint * quick : SPEED.set);
  }
  const owner = s.ball.owner;
  if (owner === team * 7) moveCarrier(m, s.players[owner], dt);
}

// ---- Defence --------------------------------------------------------------

// A 6-0: everybody stands on the 6 m line between ball and goal. Each defender
// follows an attacker a little; the one at the ball steps out.
export function moveDefence(m, team) {
  const s = m.state, dir = dirOf(team), gx = -dir * COURT.halfLength;
  const mine = fieldPlayers(m, team).sort((a, b) => DEFENCE_ORDER.indexOf(a.role) - DEFENCE_ORDER.indexOf(b.role));
  const ballTheta = thetaOf(s.ball, gx);
  const rivals = fieldPlayers(m, 1 - team).map((p) => ({ p, theta: dir * thetaOf(p, gx) })).sort((a, b) => a.theta - b.theta);
  const carrier = s.ball.owner !== null ? s.players[s.ball.owner] : s.ball.target !== null ? s.players[s.ball.target] : null;
  const slots = mine.map((p, i) => {
    const n = mine.length;
    let theta = n > 1 ? lerp(-0.98, 0.98, i / (n - 1)) : 0;
    const r = rivals[Math.round((i * (rivals.length - 1)) / Math.max(1, n - 1))];
    if (r) theta = lerp(theta, clamp(r.theta, -1.1, 1.1), 0.35);
    return lerp(dir * theta, ballTheta, 0.16);
  });
  let out = -1;
  if (carrier && carrier.team !== team) {
    const ct = thetaOf(carrier, gx);
    slots.forEach((t, i) => { if (out < 0 || Math.abs(t - ct) < Math.abs(slots[out] - ct)) out = i; });
    slots[out] = lerp(slots[out], ct, 0.75);
  }
  mine.forEach((p, i) => {
    if (m.tackle && m.tackle.id === p.id) return; // runs after the opponent
    const max = team === AWAY ? m.diff.stepOut : 7.7;
    const r = i === out ? clamp(goalDist(carrier.x, carrier.z, gx) - 1.25, 6.5, max) : 6.6;
    const t = arcPoint(slots[i], r, gx);
    const far = Math.hypot(t.x - p.x, t.z - p.z);
    goTo(m, p, t.x, t.z, far > 5 ? SPEED.back : team === AWAY ? m.diff.defSpeed : SPEED.homeDef);
  });
}

export function moveKeeper(m, team) {
  const s = m.state, p = s.players[team * 7];
  if (s.ball.owner === p.id) return;
  const gx = -dirOf(team) * COURT.halfLength;
  const { ball } = s;
  // Fetch a loose ball in the own area.
  if (s.phase === 'play' && ball.mode === 'loose' && !m.restart && goalDist(ball.x, ball.z, gx) < 6 && ball.x * gx > 0) {
    return goTo(m, p, ball.x, ball.z, 6);
  }
  const near = goalDist(ball.x, ball.z, gx) < 14;
  goTo(m, p, gx - Math.sign(gx) * (near ? 0.8 : 1.8), clamp(ball.z * 0.09, -0.7, 0.7), 3);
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
  const shoot = () => startShot(m, p, (c.side || rng.sign()) * rng.range(0.5, 1), rng.next());
  if (c.gd < 7.3 && c.block < 0.15 && isClear(m, p)) return shoot(); // fast break
  const late = a.t - a.until * m.diff.patience;
  if (late > 0) {
    const star = m.body[p.id].slot === a.star;
    if (c.gd < 10.2 && c.value > 0.66 - late * 0.07 - (star ? 0.2 : 0)) return shoot();
    if (late > 5 && c.gd < 12) return shoot();
  }
  if (a.next > 0) return;
  if (c.gd > 13 && !nearestWithin(m, p, 2)) return; // still running forward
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

// HOME acts alone only if the child does nothing for a long time, or if the
// attack takes too long (passive play). The keeper always throws out alone.
export function thinkHome(m) {
  const s = m.state, a = m.attack;
  if (s.ball.owner === null || m.windup || m.freeThrow > 0) return;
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
    return startShot(m, p, (c.side || m.rng.sign()) * m.rng.range(0.3, 0.95), m.rng.next());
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
  if (s.ball.owner === null || m.windup || m.freeThrow > 0 || m.safeT > 0) return;
  const p = s.players[s.ball.owner];
  if (p.team !== HOME || p.role === 'GK') return;
  const d = nearest(fieldPlayers(m, AWAY), p);
  if (!d || dist(d, p) > 1.6 || m.body[d.id].cool > 0) return;
  if (!m.rng.chance(m.diff.tackleRate * dt * 2)) return;
  setAnim(d, 'tackle');
  m.body[d.id].cool = 1.5;
  const r = m.rng.next();
  if (r < m.diff.tackleSteal) m.onSteal(d);
  else if (r < m.diff.tackleSteal + 0.45) m.onFoul(d, p);
}
