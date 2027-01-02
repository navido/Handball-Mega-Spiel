// The ball: holding, passes, shots and loose balls.
import { AWAY, BALL_RADIUS, COURT, GOAL } from '../shared/constants.js';
import { clamp, dirOf, dist, goalDist, lerp, lineGap, smooth } from './geometry.js';
import { blockers, passLane } from './lanes.js';
import { faceTo, fieldPlayers, nearest, setAnim, startDive, startJump } from './movement.js';
import { known, learnSave, learnShot } from './legend.js';
import { FIRE, PARRY, TIME, WEAK, swiped, unswiped } from './tuning.js';

const G = 9.8;
const burns = (m, team) => m.state.fire === team;
const hotter = (chance) => Math.min(0.97, chance * FIRE.goal); // chance of a goal for a burning team
const keeperOf = (m, team) => m.state.players[team * 7];

function setBall(m, mode, owner, target) {
  const b = m.state.ball;
  b.mode = mode; b.owner = owner; b.target = target;
}

// A player gets the ball. A change of possession restarts the attack timers.
export function giveBall(m, p) {
  const s = m.state;
  setBall(m, 'held', p.id, null);
  m.flight = null;
  m.restart = null;
  m.hot = false;
  m.holdT = 0;
  if (s.possession !== p.team || !m.attack) m.newAttack(p.team);
  s.possession = p.team;
}

// ---- Passes -------------------------------------------------------------

// quiet = technical throw (to the kick-off or after the ball was out). It
// cannot be intercepted and sends no events.
export function throwPass(m, from, to, quiet = false) {
  const s = m.state, b = s.ball;
  const d = Math.hypot(to.x - b.x, to.z - b.z);
  const speed = (quiet ? 19 : d > 14 ? 22 : 18) * (from && !quiet && burns(m, from.team) ? FIRE.pass : 1);
  const f = { kind: 'pass', from: from ? from.id : null, to: to.id, quiet, t: 0, time: Math.max(0.16, d / speed), x: b.x, y: b.y, z: b.z, arc: 0.1 + d * 0.035, rival: null, at: 0 };
  if (from) {
    setAnim(from, 'pass');
    faceTo(m, from, to.x, to.z);
  }
  if (!quiet) {
    const lane = passLane(m, from, to);
    const marked = m.tackle && m.tackle.target === to.id && lane.rival && lane.rival.id === m.tackle.id;
    let risk = clamp((0.6 - lane.open) / 0.6, 0, 1);
    risk *= m.human[from.team] ? m.diff.intercept : 0.12;
    if (marked) risk = Math.max(risk, 0.6);
    if (lane.rival && m.rng.chance(risk)) { f.rival = lane.rival.id; f.at = lane.at; }
    m.emit('pass', { team: from.team, player: from.id, to: to.id });
  }
  m.flight = f;
  setBall(m, 'pass', null, to.id);
}

function movePass(m, dt) {
  const s = m.state, b = s.ball, f = m.flight;
  const to = s.players[f.to];
  f.t += dt;
  const k = clamp(f.t / f.time, 0, 1);
  const hand = 1.25;
  const nx = lerp(f.x, to.x, k), nz = lerp(f.z, to.z, k);
  const ny = lerp(f.y, hand, k) + f.arc * 4 * k * (1 - k);
  b.vx = (nx - b.x) / dt; b.vy = (ny - b.y) / dt; b.vz = (nz - b.z) / dt;
  b.x = nx; b.y = ny; b.z = nz;
  if (f.rival !== null) {
    // The defender jumps into the pass.
    const r = s.players[f.rival];
    m.goTo(r, lerp(f.x, to.x, f.at), lerp(f.z, to.z, f.at), 7.5);
  }
  if (f.rival !== null && k >= f.at - 0.12) {
    const r = s.players[f.rival];
    if (dist(r, b) < 1.25) {
      s.stats[r.team].steals++;
      m.emit('intercept', { team: r.team, player: r.id });
      return giveBall(m, r);
    }
    if (k > f.at + 0.15) f.rival = null; // came too late
  }
  if (k >= 1) {
    giveBall(m, to);
    if (!f.quiet) m.emit('catch', { team: to.team, player: to.id });
  }
}

// ---- Shots --------------------------------------------------------------

// Where the aim of a child ends in the goal plane. The aim marker shows the same point.
export const aimPoint = (z, h) => ({ z: clamp(z, -1, 1) * GOAL.halfWidth * 0.84, y: 0.22 + clamp(h, 0, 1) * 1.5 });

// Chance that the keeper saves a shot of a child at (z, y): strong at the body, weak in the corners.
// In a duel the other child swipes, so there it is only a base, see holdChance().
function keeperChance(m, p, z, y) {
  const gx = dirOf(p.team) * COURT.halfLength;
  const corner = clamp(0.8 * Math.abs(z) / 1.26 + 0.2 * Math.abs(y - 1) / 0.75, 0, 1);
  const cos = Math.abs(gx - p.x) / Math.hypot(gx - p.x, p.z);
  const save = lerp(m.diff.keeperCentre, m.diff.keeperCorner, smooth(0.25, 0.8, corner));
  return clamp(save + 0.05 * Math.max(0, goalDist(p.x, p.z, gx) - 7) + 0.16 * (1 - cos) + m.diff.memory * known(m, z, y), 0, 0.96);
}

// Chance of a goal for a shot of a child right now. The colour of the aim marker comes from here.
export function goalChance(m, p, z, y, seven = false, hot = burns(m, p.team)) {
  let free = 1 - keeperChance(m, p, z, y);
  if (!seven) for (const c of blockers(m, p, z)) free *= 1 - clamp(c.chance * m.diff.wall, 0, 0.95);
  return hot ? hotter(free) : free;
}

// The shooter starts the throw. The ball leaves the hand in releaseShot(). weak: see WEAK in tuning.js.
// A burning team throws a spin throw (hot), see FIRE.
export function startShot(m, p, z, h, weak = false) {
  const hot = !weak && burns(m, p.team);
  if (weak) z *= WEAK.corner;
  const seven = m.state.phase === 'seven';
  const gx = dirOf(p.team) * COURT.halfLength;
  const gd = goalDist(p.x, p.z, gx);
  const slow = p.team === AWAY || m.state.duel; // the other child has to see the shot coming
  const time = hot && !seven ? FIRE.windup[slow ? 1 : 0] : slow ? TIME.awayWindup : TIME.windup;
  m.windup = { id: p.id, z, h, t: 0, time, seven, weak, hot, wall: null };
  // The lane counts at the moment the child lets go, just as the colour of the aim marker showed it.
  if (m.human[p.team] && !seven) m.windup.wall = blockers(m, p, aimPoint(z, h).z);
  faceTo(m, p, gx, 0, time + 0.3);
  if (seven || (!hot && gd > 11)) {
    setAnim(p, 'shoot');
    m.goTo(p, p.x, p.z, 1);
  } else {
    setAnim(p, hot ? 'spinshot' : 'jumpshot');
    const b = m.body[p.id];
    const len = Math.hypot(gx - p.x, p.z);
    b.vx = ((gx - p.x) / len) * 2.9;
    b.vz = (-p.z / len) * 2.9;
    b.landing = true;
    startJump(m, p, (hot ? 0.7 : 0.55) * (m.human[p.team] ? 1 : m.diff.jump), time * 2.1);
  }
}

export function moveWindup(m, dt) {
  const w = m.windup;
  if (!w) return;
  w.t += dt;
  if (w.t >= w.time) releaseShot(m, w);
}

// Decides at the moment of the throw what the shot will do. If a child is in goal,
// a save command can still change the end.
function releaseShot(m, w) {
  const s = m.state, b = s.ball, { rng, diff } = m;
  const p = s.players[w.id];
  const team = p.team, child = m.human[team], guarded = m.human[1 - team]; // a child throws, a child is in goal
  const gx = dirOf(team) * COURT.halfLength;
  const gd = goalDist(p.x, p.z, gx);
  const rival = nearest(fieldPlayers(m, 1 - team), p);
  const pressure = rival && !w.seven ? clamp(1.6 - dist(rival, p), 0, 1) : 0;

  let z, y, result = 'goal';
  if (child) {
    const sigma = diff.aimNoise + 0.012 * Math.max(0, gd - 7) + 0.03 * pressure;
    const at = aimPoint(w.z, w.h);
    z = at.z + rng.noise(sigma);
    y = at.y + rng.noise(sigma * 0.7);
  } else {
    z = clamp(w.z, -1, 1) * GOAL.halfWidth * 0.88;
    y = 0.25 + clamp(w.h, 0, 1) * 1.45;
    if (rng.chance(diff.awayOff + diff.pressureMiss * pressure)) z = Math.sign(z || 1) * rng.range(1.5, 2);
  }
  y = Math.max(y, BALL_RADIUS + 0.03);
  if (Math.abs(z) > 1.58 || y > 2.08) result = 'miss';
  else if (Math.abs(z) > 1.44 || y > 1.94) result = 'post';

  // Defenders in the lane.
  let block = null;
  if (!w.seven) {
    const list = w.wall || blockers(m, p, z);
    const tapped = m.tackle && m.tackle.block ? s.players[m.tackle.id] : null;
    if (tapped && !list.some((c) => c.p === tapped)) {
      const { u, gap } = lineGap(p, { x: gx, z }, tapped);
      if (u > 0 && gap < 1.4) list.push({ p: tapped, u, chance: 0 });
    }
    for (const c of list) {
      let chance = c.chance * (child ? diff.wall : diff.homeBlock);
      if (c.p === tapped) chance = Math.max(chance, diff.tapBlock);
      if (rng.chance(clamp(chance, 0, 0.95))) { block = c; break; }
    }
  }

  if (!guarded && result === 'goal' && !block && rng.chance(keeperChance(m, p, z, y))) result = 'save';
  // The fire: some shots that would be blocked or saved go in, so that the chance is the one of the aim marker.
  if (!guarded && w.hot && (block || result === 'save')) {
    const plain = goalChance(m, p, z, y, w.seven, false);
    if (rng.chance((hotter(plain) - plain) / (1 - plain))) { block = null; result = 'goal'; }
  }

  const lesson = !guarded && !block && result === 'save' && m.diff.memory > 0 && known(m, z, y) > 0.5; // saved because the keeper knew it
  if (!guarded && !block && !w.weak && result !== 'miss') learnShot(m, z, y);

  if (w.weak && result === 'goal' && !block && rng.chance(WEAK.hold)) result = 'save';

  const d = Math.hypot(gx - b.x, z - b.z);
  const speed = w.weak ? WEAK.speed : (guarded ? diff.awayShotSpeed : 21) * (w.hot ? FIRE.speed : 1);
  const time = Math.max(guarded ? 0.42 : 0.25, d / speed);
  b.vx = (gx - b.x) / time;
  b.vz = (z - b.z) / time;
  b.vy = (y - b.y) / time + (G * time) / 2;
  m.windup = null;
  m.hot = w.hot;
  m.flight = {
    kind: 'shot', shooter: p.id, team, hot: w.hot, t: 0, time, z, y, result, seven: w.seven, weak: w.weak, lesson, dived: false,
    block: block ? { id: block.p.id, at: block.u } : null,
    skill: m.state.duel ? keeperChance(m, p, z, y) : null, // see holdChance()
    auto: rng.next(), good: rng.next(), wrongWay: rng.chance(0.6),
  };
  setBall(m, 'shot', null, null);
  s.shot = { team, y, z, t: 0, eta: time };
  if (s.seven) s.seven.ready = false;
  if (!s.shootout) s.stats[team].shots++;
  m.lastTouch = team;
  m.emit('shot', { team, player: p.id, ...(w.hot && { fire: true }) });
  if (guarded) s.slowmo = diff.slowmo;
  if (block) {
    setAnim(block.p, 'block', 0);
    startJump(m, block.p, 0.4, 0.55);
  }
  // A swipe just before the throw counts if it was right. If it was wrong it
  // is forgotten, so the child is not punished for being early.
  const early = m.saveWish;
  m.saveWish = null;
  if (guarded && early && m.time - early.at < (w.seven ? 2 : 1) && isRightSave(m, early)) commandSave(m, early);
}

// Chance that the keeper of a child holds the ball, with a right swipe or without any. A burning opponent scores more often.
function holdChance(m, right) {
  const { skill, hot } = m.flight, { goodSave, autoSave } = m.diff;
  const save = skill === null ? (right ? goodSave : autoSave) : right ? swiped(skill) : unswiped(skill);
  return hot ? 1 - hotter(1 - save) : save;
}

function isRightSave(m, cmd) {
  const { diff, flight: f } = m;
  const at = f.z / GOAL.halfWidth, height = f.y / GOAL.height;
  const near = Math.abs(cmd.z - at) <= diff.saveReach;
  const side = diff.sameSide && Math.abs(cmd.z) > 0.2 && cmd.z * at > 0;
  return (near || side) && Math.abs(cmd.h - height) <= diff.saveHeight;
}

// A swipe while the shot of the opponent flies. The last swipe counts.
export function commandSave(m, cmd) {
  const f = m.flight, gk = keeperOf(m, 1 - f.team);
  const left = f.time - f.t;
  if (left < 0.04) return false;
  const right = isRightSave(m, cmd);
  f.command = right ? 'right' : 'wrong';
  f.dived = true;
  const reach = right ? (f.good < holdChance(m, true) ? 1 : 0.6) : 0;
  const z = right ? f.z * reach : clamp(cmd.z, -1, 1) * 1.2;
  startDive(m, gk, z, right ? f.y : 0.3 + cmd.h * 1.5, left * 0.85);
  return true;
}

function moveShot(m, dt) {
  const s = m.state, b = s.ball, f = m.flight;
  f.t += dt;
  s.shot.t = f.t;
  s.shot.eta = Math.max(0, f.time - f.t);
  b.vy -= G * dt;
  b.x += b.vx * dt; b.z += b.vz * dt;
  b.y = Math.max(BALL_RADIUS, b.y + b.vy * dt + (G * dt * dt) / 2);
  const gk = keeperOf(m, 1 - f.team), guarded = m.human[gk.team];

  if (f.block) {
    const o = s.players[f.block.id];
    if (Math.abs(b.x - s.players[f.shooter].x) >= Math.abs(o.x - s.players[f.shooter].x) - 0.25 || f.t >= f.time * f.block.at) {
      m.emit('block', { team: o.team, player: o.id });
      m.lastTouch = o.team;
      endShot(m);
      return dropBall(m, -b.vx * m.rng.range(0.15, 0.35), m.rng.range(1, 3.5), m.rng.range(-3.5, 3.5));
    }
  }
  // Keeper without a command (the keeper of the computer always): reacts during the flight.
  if (!f.dived && f.t > f.time * (guarded ? 0.6 : 0.2)) {
    f.dived = true;
    if (guarded && !f.command && f.auto < holdChance(m, false) && f.result === 'goal') f.result = 'save';
    const left = Math.max(0.1, f.time - f.t);
    if (f.result === 'save') startDive(m, gk, f.z, f.y, left);
    else startDive(m, gk, f.wrongWay ? -f.z * 0.6 : f.z * 0.45, 0.8, left * 1.3);
  }
  let result = f.result;
  if (result !== 'miss' && result !== 'post' && f.command && !f.weak) {
    result = f.command === 'right' && f.good < holdChance(m, true) ? 'save' : 'goal';
  }
  // A save happens where the keeper is, everything else on the goal line.
  const dir = dirOf(f.team);
  const atKeeper = result === 'save' && (gk.x - b.x) * dir < 0.25;
  if (f.t < f.time && !atKeeper) return;
  if (!atKeeper) { b.x = dir * COURT.halfLength; b.z = f.z; b.y = f.y; }
  endShot(m);
  if (guarded && (result === 'goal' || result === 'save')) learnSave(m, f.z, result === 'goal');
  if (result === 'goal') {
    setBall(m, 'loose', null, null);
    b.vx *= 0.5; b.vz *= 0.3; b.vy = Math.min(b.vy, 0);
    if (s.shootout) return m.onThrow(f.team, f.shooter, true); // the score of the match stays
    s.stats[f.team].goals++;
    s.score[f.team]++;
    return m.onGoal(f.team, f.shooter);
  }
  if (s.phase === 'seven' && !s.shootout) m.setPhase('play');
  noGoal(m, f, result, gk);
  if (s.shootout) m.onThrow(f.team, f.shooter, false);
}

// The keeper has the ball, or it bounces back or flies past.
function noGoal(m, f, result, gk) {
  const s = m.state, b = s.ball;
  if (result === 'save') {
    if (!s.shootout) s.stats[gk.team].saves++;
    m.emit('save', { team: gk.team, player: gk.id });
    if (f.lesson) m.emit('tactic', { team: gk.team, plan: 'memory' });
    m.lastTouch = gk.team;
    // Often the keeper only parries and there is a rebound. In the training a save always ends the try.
    if (!m.drill && !f.weak && m.rng.chance(PARRY[m.human[gk.team] ? 0 : 1])) {
      const back = -dirOf(f.team);
      return dropBall(m, back * m.rng.range(7, 10), 3, m.rng.range(-3, 3));
    }
    return giveBall(m, gk);
  }
  m.emit(result, { team: f.team, player: f.shooter });
  if (result === 'post') {
    b.x -= dirOf(f.team) * 0.2;
    return dropBall(m, -b.vx * m.rng.range(0.3, 0.6), m.rng.range(0, 2.5), b.vz * 0.4 + m.rng.range(-2, 2));
  }
  dropBall(m, b.vx * 0.7, Math.max(b.vy, -1), b.vz * 0.7); // flies past the goal
}

function endShot(m) {
  m.state.shot = null;
  m.state.slowmo = 1;
  m.flight = null;
  if (m.tackle && m.tackle.block) m.tackle = null;
}

// Somebody who has just landed in the goal area must leave it first.
export const canCatch = (m, team) => fieldPlayers(m, team).filter((p) => !m.body[p.id].landing);

// ---- Loose balls ----------------------------------------------------------

export function dropBall(m, vx, vy, vz) {
  const b = m.state.ball;
  setBall(m, 'loose', null, null);
  m.flight = null;
  m.looseT = 0;
  b.vx = vx; b.vy = vy; b.vz = vz;
}

function moveLoose(m, dt) {
  const s = m.state, b = s.ball;
  m.looseT += dt;
  b.vy -= G * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < BALL_RADIUS) {
    b.y = BALL_RADIUS;
    if (b.vy < -1.2) { b.vy *= -0.6; b.vx *= 0.8; b.vz *= 0.8; m.emit('bounce'); } else b.vy = 0;
  }
  if (b.y <= BALL_RADIUS + 0.01) {
    const slow = Math.max(0, 1 - 1.1 * dt);
    b.vx *= slow; b.vz *= slow;
  }
  if (s.phase === 'goal' || m.show?.goal) {
    // The net stops the ball.
    if (Math.abs(b.x) > COURT.halfLength + 0.75) { b.x = Math.sign(b.x) * (COURT.halfLength + 0.75); b.vx *= -0.1; b.vz *= 0.3; }
    b.z = clamp(b.z, -1.35, 1.35);
    return;
  }
  // Out of court. Nets around the hall stop the ball soon.
  if (Math.abs(b.x) > 23) { b.x = Math.sign(b.x) * 23; b.vx *= -0.2; }
  if (Math.abs(b.z) > 12) { b.z = Math.sign(b.z) * 12; b.vz *= -0.2; }
  if (s.phase !== 'play') return;
  if (!m.restart) {
    if (Math.abs(b.x) > COURT.halfLength + 0.15) m.restart = { to: b.x > 0 ? 7 : 0, t: 0.55 };
    else if (Math.abs(b.z) > COURT.halfWidth + 0.15) m.restart = { to: (nearest(fieldPlayers(m, 1 - m.lastTouch), b) || s.players[(1 - m.lastTouch) * 7]).id, t: 0.35 };
  }
  if (m.restart) {
    m.restart.t -= dt;
    if (m.restart.t <= 0) throwPass(m, null, s.players[m.restart.to], true);
    return;
  }
  // Somebody picks it up. In the goal area only the keeper may do that.
  const gx = b.x > 0 ? COURT.halfLength : -COURT.halfLength;
  const inArea = goalDist(b.x, b.z, gx) < 6;
  const gk = s.players[b.x > 0 ? 7 : 0];
  const who = inArea ? gk : nearest([...canCatch(m, 0), ...canCatch(m, 1)], b);
  if ((m.looseT > 0.25 && b.y < 2.1 && dist(who, b) < 0.95) || m.looseT > 5) {
    m.lastTouch = who.team;
    giveBall(m, who);
    m.emit('catch', { team: who.team, player: who.id });
  }
}

// ---- Ball in the hand -----------------------------------------------------

function holdBall(m, dt) {
  const s = m.state, b = s.ball;
  const p = s.players[b.owner];
  m.holdT += dt;
  m.lastTouch = p.team;
  const fx = Math.sin(p.face), fz = Math.cos(p.face);
  let ahead = 0.3, side = 0.28, y = p.y + 1.15;
  if (m.windup) {
    const k = clamp(m.windup.t / m.windup.time, 0, 1);
    ahead = lerp(-0.25, 0.3, k); y = p.y + lerp(1.5, 2.05, k);
  } else if (p.anim === 'dribble') {
    // One bounce every 0.5 s.
    const before = Math.floor(m.dribble);
    m.dribble += dt * 2;
    if (Math.floor(m.dribble) !== before) m.emit('bounce', { player: p.id });
    ahead = 0.5; y = BALL_RADIUS + 0.9 * Math.abs(Math.sin(m.dribble * Math.PI));
  }
  // Right hand of the player: to the right of the view direction.
  const nx = p.x + fx * ahead - fz * side, nz = p.z + fz * ahead + fx * side;
  // The hand moves quickly but does not jump.
  const gap = Math.hypot(nx - b.x, y - b.y, nz - b.z);
  const k = Math.min(1, dt * 22, (dt * 24) / (gap || 1));
  const x = lerp(b.x, nx, k), z = lerp(b.z, nz, k), yy = lerp(b.y, y, k);
  b.vx = (x - b.x) / dt; b.vy = (yy - b.y) / dt; b.vz = (z - b.z) / dt;
  b.x = x; b.y = yy; b.z = z;
}

export function moveBall(m, dt) {
  const mode = m.state.ball.mode;
  if (mode === 'held') holdBall(m, dt);
  else if (mode === 'pass') movePass(m, dt);
  else if (mode === 'shot') moveShot(m, dt);
  else moveLoose(m, dt);
}
