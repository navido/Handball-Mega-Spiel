// Match flow: kick-off, goals, fouls, seven-metre throws, half time and end.
import { AREA, AWAY, COURT, HOME, LINEUP, isSixSeven, offCourt } from '../shared/constants.js';
import { arcPoint, clamp, dirOf, dist, goalDist, lineGap } from './geometry.js';
import { isClear } from './lanes.js';
import { faceTo, fieldPlayers, goTo, isBusy, movePlayers, nearest, setAnim, startJump } from './movement.js';
import { canCatch, giveBall, moveBall, startShot, throwPass } from './ball.js';
import { FIRE, SPEED, TIME } from './tuning.js';
import { startShootout, waitAtMiddle } from './shootout.js';

const KICKOFF = { GK: [-18.5, 0], LW: [-1, -6.5], CB: [0, 0], RW: [-1, 6.5], PV: [-1.6, 1.9] };
const WAIT = { GK: [-18.5, 0], LW: [-7, -5], CB: [-6, -1.4], RW: [-7, 5], PV: [-6, 1.4] };

const spot = (m, p, team) => {
  const [x, z] = (p.team === team ? KICKOFF : WAIT)[m.place[p.id]];
  return [dirOf(p.team) * x, dirOf(p.team) * z];
};
// The centre back throws off. If they are suspended, somebody else does.
const starter = (m, team) => {
  const cb = m.state.players[team * 7 + 3];
  return offCourt(cb) ? nearest(fieldPlayers(m, team), { x: 0, z: 0 }) : cb;
};

// The bench of each team is on its own side of the centre line.
const seat = (p) => -dirOf(p.team) * (4 + (p.id % 7) * 0.9);

// Who plays in this half and in which place.
function substitute(m) {
  for (const p of m.state.players) {
    m.place[p.id] = (m.drill ? m.drill.def[p.team === HOME ? 'home' : 'away'] : LINEUP[m.state.half])[p.role] || null;
    p.bench = !m.place[p.id];
    if (!p.bench) continue;
    // A suspension ends with the change.
    p.out = 0; p.x = seat(p); p.z = 11; p.y = 0; p.speed = 0;
    m.body[p.id].comingBack = false;
    setAnim(p, 'idle');
  }
}

// Everybody stands ready at once (start of a half).
export function lineUp(m, team) {
  const s = m.state;
  substitute(m);
  for (const p of s.players) {
    const b = m.body[p.id];
    Object.assign(b, { vx: 0, vz: 0, jump: null, dive: null, landing: false, faceT: 0 });
    if (offCourt(p)) continue;
    [p.x, p.z] = spot(m, p, team);
    p.y = 0; p.speed = 0;
    p.face = (dirOf(p.team) * Math.PI) / 2;
    setAnim(p, 'idle');
  }
  if (m.drill) return; // startDrill() goes on
  const c = starter(m, team);
  c.x = 0; c.z = 0;
  Object.assign(s.ball, { x: 0.3, y: 1.15, z: 0.25, vx: 0, vy: 0, vz: 0 });
  startKickoff(m, team);
  giveBall(m, c);
}

// How fast the clock runs: match seconds per second of the match. The slow motion is not in here: main.js gives the sim fewer steps then.
export function clockPace(m) {
  const { phase, shootout } = m.state;
  if (m.drill || shootout) return 0;
  if (phase === 'play' || phase === 'seven') return 1;
  if (phase === 'goal') return m.star ? 0 : TIME.slowClock;
  return phase === 'kickoff' && m.afterGoal ? TIME.slowClock : 0; // a half starts with its throw-off
}

function startKickoff(m, team, afterGoal = false) {
  m.afterGoal = afterGoal;
  m.setPhase('kickoff');
  m.state.possession = team;
  m.newAttack(team);
  if (m.fireNews) { m.fireNews = false; m.emit('fire', { team: m.state.fire }); }
}

export function updateKickoff(m) {
  const s = m.state, team = s.possession;
  const c = starter(m, team);
  for (const p of s.players) {
    if (offCourt(p)) continue;
    const [x, z] = p === c ? [0, 0] : spot(m, p, team);
    goTo(m, p, x, z, SPEED.sprint);
  }
  const gk = s.players[team * 7];
  if (s.ball.owner === gk.id) throwPass(m, gk, c, true);
  const ready = s.ball.owner === c.id && Math.hypot(c.x, c.z) < 0.6 && s.phaseT > 1.2;
  if (!ready && s.phaseT < 4.5) return;
  if (m.afterGoal && s.clock < TIME.lastKickoff) return; // step() ends the half in a moment
  if (s.ball.owner !== c.id) giveBall(m, c);
  m.setPhase('play');
  m.newAttack(team);
  m.emit('whistle');
  m.emit('kickoff', { team });
}

// ---- Goals ----------------------------------------------------------------

// Goals in a row set a team on fire. A goal of the other team puts it out.
function countStreak(m, team) {
  if (m.drill) return;
  m.row = { team, n: m.row.team === team ? m.row.n + 1 : 1 };
  if (m.state.fire === 1 - team) m.state.fire = null;
  if (m.row.n < FIRE.streak || m.state.fire === team) return;
  m.state.fire = team;
  m.fireNews = true; // told with the next kick-off, when the message of the goal is over
}

export function onGoal(m, team, player) {
  const s = m.state;
  m.setPhase('goal');
  m.scorer = team;
  m.emit('goal', { team, player, score: [...s.score], ...(m.hot && { fire: true }) });
  countStreak(m, team);
  for (const p of s.players) if (!offCourt(p)) setAnim(p, p.team === team ? 'cheer' : 'sad');
  m.star = isSixSeven(s.score) && !offCourt(s.players[player]) ? s.players[player] : null;
  if (m.star) setAnim(m.star, 'sixseven');
}

// The scorer looks into the camera (-x). Everybody else leaves the space between them free.
function updateSixSeven(m) {
  const { star } = m;
  faceTo(m, star, star.x - 10, star.z);
  goTo(m, star, star.x, star.z, 1);
  for (const p of m.state.players) {
    if (p === star || offCourt(p)) continue;
    const dx = p.x - star.x, dz = p.z - star.z;
    if (dx > -6 && dx < (m.state.duel ? 6 : 1.2) && // in a duel the cameras stand on both sides
         Math.abs(dz) < 2) {
      let side = Math.sign(dz) || 1;
      if (Math.abs(star.z + side * 2.4) > COURT.halfWidth - 0.4) side = -side;
      goTo(m, p, p.x, star.z + side * 2.4, 6);
    } else {
      goTo(m, p, p.x, p.z, 1);
      if (p.team === m.scorer) hop(m, p);
    }
  }
}

// Little jumps of joy, not all at the same time.
export function hop(m, p) {
  const b = m.body[p.id];
  if (p.role !== 'GK' && !b.jump && !b.landing && m.state.phaseT > (b.seed % 0.4)) startJump(m, p, 0.3, 0.45);
}

export function updateGoal(m) {
  const s = m.state, gk = s.players[(1 - m.scorer) * 7];
  if (m.star) {
    if (s.phaseT < TIME.sixSeven) return updateSixSeven(m);
    setAnim(m.star, 'cheer');
    m.star = null;
    s.phaseT = 0.9; // go on with the run back of a normal goal
  }
  const over = s.clock <= 0; // nobody runs back any more, the joy goes on until the whistle
  for (const p of s.players) {
    if (offCourt(p)) continue;
    if (s.phaseT < 0.9 || over) {
      goTo(m, p, p.x, p.z, 1);
      if (p.team === m.scorer && !(over && p.speed > 1)) hop(m, p); // nobody can stop in the air
    } else if (p !== gk) {
      if (p.anim === 'sad' && s.phaseT > 1.3) setAnim(p, 'run');
      if (p.anim === 'cheer' && s.phaseT > 2) setAnim(p, 'run');
      const [x, z] = spot(m, p, 1 - m.scorer);
      goTo(m, p, x, z, p.team === m.scorer ? 5.5 : 6.5);
    }
  }
  // The keeper takes the ball out of the net.
  if (s.phaseT > 0.9 && s.ball.mode === 'loose') {
    goTo(m, gk, Math.sign(gk.x) * 19.6, clamp(s.ball.z, -1.3, 1.3), 4);
    if (gk.anim === 'sad') setAnim(gk, 'run');
    if (s.phaseT > 1.9) giveBall(m, gk);
  }
  if (s.phaseT < TIME.goal) return;
  for (const p of s.players) if (p.anim === 'cheer' || p.anim === 'sad') setAnim(p, 'idle');
  if (s.clock <= 0) return endHalf(m);
  startKickoff(m, 1 - m.scorer, true);
}

// ---- Half time and end ------------------------------------------------------

export function endHalf(m) {
  const s = m.state;
  Object.assign(m, { windup: null, tackle: null, queued: null, flight: null, restart: null });
  s.clock = 0; s.shot = null; s.seven = null; s.slowmo = 1; s.passive = false;
  m.emit('whistle');
  if (s.half === 1) {
    m.setPhase('halftime');
    m.emit('halftime');
    return;
  }
  if (m.shootout && s.score[0] === s.score[1]) startShootout(m);
  else endMatch(m);
}
export function endMatch(m) {
  const s = m.state;
  m.setPhase('end');
  m.emit('end', { score: [...s.score], ...(s.shootout && { shootout: [...s.shootout.score] }) });
  settle(m, 0);
}

// After the whistle nobody stays in the air or in the goal area: jumps end, and who has landed there runs out.
// Then everybody stands still. At the end of the match they are happy or sad.
export function settle(m, dt) {
  const s = m.state, [a, b] = s.shootout?.score || s.score;
  for (const p of s.players) if (!offCourt(p)) goTo(m, p, p.x, p.z, 1);
  if (dt > 0) {
    movePlayers(m, dt);
    if (s.ball.mode === 'held') moveBall(m, dt);
  }
  if (s.phase !== 'end') return;
  for (const p of s.players) {
    if (offCourt(p) || m.body[p.id].landing || m.body[p.id].jump || p.anim === 'cheer' || p.anim === 'sad') continue;
    setAnim(p, a === b || (a > b) === (p.team === HOME) ? 'cheer' : 'sad');
  }
}

export function resume(m) {
  const s = m.state;
  s.half = 2;
  s.clock = m.halfSeconds;
  lineUp(m, 1 - m.first);
}

// ---- Tackles and fouls --------------------------------------------------------

export function onSteal(m, d) {
  m.windup = null;
  m.state.stats[d.team].steals++;
  m.emit('steal', { team: d.team, player: d.id });
  giveBall(m, d);
}

// d fouls p. Usually p keeps the ball. A foul in a clear chance is a
// seven-metre throw; repeated fouls are a suspension.
export function onFoul(m, d, p, clear = false) {
  const s = m.state, b = m.body[d.id];
  const gx = dirOf(p.team) * COURT.halfLength;
  const chance = clear || (goalDist(p.x, p.z, gx) < 9.5 && isClear(m, p));
  m.emit('whistle');
  m.emit('foul', { team: d.team, player: d.id });
  m.tackle = null;
  b.fouls = b.fouls.filter((t) => m.time - t < 30);
  b.fouls.push(m.time);
  m.teamFouls[d.team] = m.teamFouls[d.team].filter((t) => m.time - t < 25);
  m.teamFouls[d.team].push(m.time);
  if ((b.fouls.length >= 2 || m.teamFouls[d.team].length >= 4) && fieldPlayers(m, d.team).length > 3) suspend(m, d);
  if (chance) return startSeven(m, p);
  m.windup = null;
  m.freeThrow = 0.7; // short stop for the free throw
  m.safeT = 2.2;
}

function suspend(m, p) {
  p.out = TIME.suspension;
  m.body[p.id].fouls = [];
  m.teamFouls[p.team] = [];
  Object.assign(m.body[p.id], { jump: null, landing: false });
  p.y = 0;
  m.emit('suspension', { team: p.team, player: p.id });
}

// tick: seconds that the clock has moved. A suspension stops and slows down with it.
export function updateSuspensions(m, tick) {
  for (const p of m.state.players) {
    if (m.body[p.id].comingBack) goTo(m, p, p.x, 8.5, 6); // over the side line first
    if (!(p.out > 0)) continue;
    p.out = Math.max(0, p.out - tick);
    if (p.out <= 0) m.body[p.id].comingBack = true;
    else goTo(m, p, seat(p), 11, 6);
    if (p.out > 0 && p.z > 10.85) p.z = 11;
  }
}

// ---- A child tackles by command ----------------------------------------------------

export function commandDefend(m, target, team) {
  const s = m.state;
  if (m.tackle || s.ball.mode === 'shot' || s.ball.mode === 'loose') return false;
  const carrier = s.ball.owner !== null ? s.ball.owner : s.ball.target;
  const rival = Number.isInteger(target) && s.players[target] && s.players[target].team !== team && !offCourt(s.players[target]) ? s.players[target] : s.players[carrier];
  if (!rival || rival.role === 'GK') return false;
  const free = canCatch(m, team).filter((p) => !(m.body[p.id].cool > 0) && !m.body[p.id].jump);
  // The child steers a defender: this one tackles if the opponent is near.
  const active = m.hand[team].move && free.find((p) => p.id === m.out[team]);
  // Somebody between the opponent and the goal is better than somebody behind.
  const dir = dirOf(team);
  let d = null, best = 9;
  for (const p of free) {
    const v = dist(p, rival) + (dir * p.x > dir * rival.x + 0.3 ? 1.5 : 0);
    if (v < best) { best = v; d = p; }
  }
  if (active && dist(active, rival) < 4.5) d = active;
  if (!d) return false;
  m.tackle = { marks: rival.id !== carrier, id: d.id, target: rival.id, t: 0, block: false };
  return true;
}

export function updateTackle(m, dt) {
  const k = m.tackle;
  if (!k) return;
  const s = m.state, { rng, diff } = m;
  const d = s.players[k.id], p = s.players[k.target], b = m.body[d.id];
  k.t += dt;
  if (s.possession === d.team || offCourt(d) || k.t > 1.6) { m.tackle = null; b.cool = 0.3; return; }
  if (s.ball.mode === 'shot') return; // endShot() clears a block
  const hasBall = s.ball.owner === p.id;
  // The ball has gone to somebody else: stop, do not run after a player without the ball.
  if (!k.marks && !hasBall && s.ball.target !== p.id) { m.tackle = null; return; }
  const dir = dirOf(d.team), gx = -dir * COURT.halfLength;
  // Run to the goal side of the opponent.
  const gd = Math.hypot(gx - p.x, p.z) || 1;
  goTo(m, d, p.x + ((gx - p.x) / gd) * 0.85, p.z - (p.z / gd) * 0.85, SPEED.step);

  if (m.windup && m.windup.id === p.id) {
    // The shot is coming: jump into the lane.
    if (k.block || dist(d, p) > 3.2) return;
    const { u, len } = lineGap(p, { x: gx, z: 0 }, d);
    if (u > 0) {
      k.block = true;
      setAnim(d, 'block');
      // Take off towards the lane, at most 5 m/s.
      const at = clamp(u, 1 / len, 0.9);
      const lx = p.x + (gx - p.x) * at - d.x, lz = p.z - p.z * at - d.z;
      const speed = 5 / Math.max(2, Math.hypot(lx, lz) * 2.2);
      b.vx = lx * speed; b.vz = lz * speed;
      startJump(m, d, 0.4, 0.6);
    } else if (dist(d, p) < 1.2) {
      setAnim(d, 'tackle');
      b.cool = 1.5;
      onFoul(m, d, p, true); // from behind into the throwing arm
    }
    return;
  }
  if (dist(d, p) > 1.15 || !hasBall || m.safeT > 0) return;
  // Contact. Many tackles in a short time get worse and worse.
  setAnim(d, 'tackle');
  b.cool = 1.1;
  m.tackle = null;
  const fresh = m.holdT < 0.6 || p.anim === 'dribble' ? 1.2 : 0.9;
  // From the front it is clean, from behind it is often a foul. Every contact has an effect:
  // the ball is won, a foul, or the attacker is stopped for a moment.
  const front = dir * d.x < dir * p.x + 0.3;
  // In the training it is no luck: from the front the child wins the ball, from behind not.
  const steal = m.drill ? Number(front) : diff.steal * fresh * (front ? 1.15 : 0.6) * 0.62 ** m.heat;
  const foul = m.drill ? 0 : clamp((front ? 0.05 : 0.4) + 0.25 * m.heat, 0, 0.75);
  m.heat += 1;
  const r = rng.next();
  if (r < steal) onSteal(m, d);
  else if (r < steal + foul) onFoul(m, d, p);
  else {
    m.freeThrow = 0.5;
    m.safeT = 1.2;
    m.emit('stop', { team: d.team, player: d.id });
  }
}

// ---- Seven-metre throws ------------------------------------------------------

export function startSeven(m, p) {
  const s = m.state;
  Object.assign(m, { windup: null, tackle: null, queued: null, flight: null, freeThrow: 0, saveWish: null });
  m.body[p.id].jump = null; p.y = 0;
  if (s.ball.owner !== p.id) giveBall(m, p);
  s.shot = null; s.slowmo = 1;
  s.seven = { team: p.team, shooter: p.id, ready: false };
  m.readyT = 0;
  m.sevenWait = m.rng.range(1, 1.7);
  m.setPhase('seven');
  m.emit('seven', { team: p.team, player: p.id, ...(s.shootout && { shootout: true }) });
}

export function updateSeven(m, dt) {
  const s = m.state, v = s.seven;
  const dir = dirOf(v.team), gx = dir * COURT.halfLength;
  const shooter = s.players[v.shooter];
  if (!s.shot && !m.windup) goTo(m, shooter, gx - dir * AREA.seven, 0, 5);
  // All others wait behind the 9 m line, in a shoot-out at the middle line.
  if (s.shootout) waitAtMiddle(m, shooter);
  else for (const team of [HOME, AWAY]) {
    fieldPlayers(m, team).filter((p) => p !== shooter).forEach((p, i, list) => {
      const k = (i + (team === v.team ? 0.25 : 0.75)) / list.length;
      const t = arcPoint((k - 0.5) * 1.75, team === v.team ? 10 : 9.5, gx);
      goTo(m, p, t.x, t.z, 6);
    });
  }
  if (s.shot || m.windup) return;
  const there = Math.hypot(shooter.x - (gx - dir * AREA.seven), shooter.z) < 0.25;
  if (!v.ready) {
    const free = [...fieldPlayers(m, HOME), ...fieldPlayers(m, AWAY)].every((p) => p === shooter || goalDist(p.x, p.z, gx) > 8.7);
    if ((there && free && s.phaseT > 1.4) || s.phaseT > 5) { v.ready = true; m.emit('whistle'); }
    return;
  }
  m.readyT += dt;
  const auto = m.human[v.team] ? TIME.sevenAuto : m.sevenWait;
  if (m.readyT > auto) startShot(m, shooter, m.rng.sign() * m.rng.range(0.5, 1), m.rng.next(), m.human[v.team]); // the child did not throw: weak
}

// A defender next to the shooter sometimes fouls at the last moment.
export function shotFoul(m, p) {
  if (m.drill || m.state.phase !== 'play' || isBusy(p)) return false;
  const d = nearest(fieldPlayers(m, 1 - p.team), p);
  if (!d || dist(d, p) > 1.7 || goalDist(p.x, p.z, dirOf(p.team) * COURT.halfLength) > 9.5) return false;
  if (!m.rng.chance(0.09)) return false;
  setAnim(d, 'tackle');
  onFoul(m, d, p, true);
  return true;
}
