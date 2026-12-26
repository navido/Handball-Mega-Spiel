// The match. See docs/architecture.md for the contract. No DOM, no Math.random.
//
//   rng.js       seeded random numbers        lanes.js   pass and shot lanes
//   tuning.js    all balance numbers          ball.js    passes, shots, loose balls
//   geometry.js  distances, 6 m area          ai.js      positions and decisions
//   movement.js  running, jumping, facing     rules.js   phases, fouls, seven metres
//
// `m` is the match with everything that is not public; `m.state` is public.
import { AWAY, COURT, HOME, ROLES } from '../shared/constants.js';
import { clamp, dist, dirOf, goalDist } from './geometry.js';
import { createRng } from './rng.js';
import { tune } from './tuning.js';
import { fieldPlayers, goTo, movePlayers, nearest } from './movement.js';
import { canCatch, commandSave, moveBall, moveWindup, startShot, throwPass } from './ball.js';
import { awayTackles, chaseLoose, moveAttack, moveDefence, moveKeeper, passList, thinkAway, thinkHome } from './ai.js';
import {
  commandDefend, endHalf, lineUp, onFoul, onGoal, onSteal, resume, shotFoul, updateGoal, updateKickoff,
  updateSeven, updateSuspensions, updateTackle,
} from './rules.js';

const SHOT_RANGE = 14; // no shots from further away
const number = (v, fallback) => (Number.isFinite(v) ? v : fallback);

export function createMatch({ seed = 1, difficulty = 'normal', level = 0, style = 'balanced', help = false, teams = [], halfSeconds = 90 } = {}) {
  const rng = createRng(seed);
  let events = [];

  const players = [];
  for (const team of [HOME, AWAY]) {
    ROLES.forEach((role, i) => {
      const info = teams[team]?.players?.[i] || {};
      players.push({
        id: team * 7 + i, team, role, nr: info.nr ?? i + 1, name: info.name ?? role,
        x: 0, z: 0, y: 0, face: 0, speed: 0, anim: 'idle', animT: 0, out: 0, side: 0,
      });
    });
  }

  const state = {
    phase: 'kickoff', phaseT: 0, half: 1, clock: halfSeconds, score: [0, 0], possession: HOME, slowmo: 1,
    controlled: null, players,
    ball: { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, owner: null, mode: 'held', target: null },
    passOptions: [], shot: null, seven: null,
    stats: [0, 1].map(() => ({ shots: 0, goals: 0, saves: 0, steals: 0 })),
  };

  const m = {
    state, rng, diff: tune({ difficulty, level, style, help }), halfSeconds,
    time: 0,
    body: players.map((p) => ({
      vx: 0, vz: 0, tx: 0, tz: 0, vmax: 0, face: 0, faceT: 0, jump: null, dive: null, landing: false,
      comingBack: false, cool: 0, fouls: [], slot: p.role, seed: rng.range(0, 6.28),
    })),
    attack: null, // timers and plans of the current attack
    windup: null, // a throw that has started but not left the hand
    flight: null, // private details of the current pass or shot
    tackle: null, // HOME defender who steps out by command
    restart: null, // ball was out: who gets it, and when
    queued: null, // command during a pass, done after the catch
    saveWish: null, // save command shortly before the shot
    lastTouch: HOME, holdT: 0, looseT: 0, idleT: 0, dribble: 0, freeThrow: 0, safeT: 0, heat: 0,
    teamFouls: [[], []], readyT: 0, sevenWait: 1, scorer: HOME, star: null,
    emit: (type, data) => events.push({ type, ...data }),
    goTo: (p, x, z, v) => goTo(m, p, x, z, v),
    setPhase(phase) {
      state.phase = phase;
      state.phaseT = 0;
      if (phase !== 'seven') state.seven = null;
    },
    newAttack(team) {
      m.attack = {
        t: 0, until: rng.range(5, 9), next: rng.range(0.8, 1.6), thinkIn: 0, crossIn: rng.range(3, 6),
        gapIn: 0, gapFor: null, gap: null, lastPasser: null, autoPasses: 0,
        star: rng.pick(['LW', 'LB', 'CB', 'RB', 'RW', 'PV', 'PV']),
      };
      m.idleT = 0;
      m.tackle = null;
      m.queued = null;
      m.saveWish = null;
      for (const p of players) if (p.team === team) m.body[p.id].slot = p.role;
    },
    onGoal: (team, player) => onGoal(m, team, player),
    onSteal: (d) => onSteal(m, d),
    onFoul: (d, p) => onFoul(m, d, p),
  };

  function updatePlay(dt) {
    const team = state.possession;
    m.attack.t += dt;
    m.idleT += dt;
    m.freeThrow = Math.max(0, m.freeThrow - dt);
    m.safeT = Math.max(0, m.safeT - dt);
    m.heat = Math.max(0, m.heat - dt * 0.22);
    runQueued();
    moveAttack(m, team, dt);
    moveDefence(m, 1 - team);
    moveKeeper(m, HOME);
    moveKeeper(m, AWAY);
    chaseLoose(m);
    updateTackle(m, dt);
    if (state.phase !== 'play') return; // the tackle led to a seven-metre throw
    awayTackles(m, dt);
    if (state.phase !== 'play') return;
    if (state.possession === HOME) thinkHome(m);
    else thinkAway(m, dt);
  }

  // A pass or shot that the child asked for while the ball was still flying
  // or during the short stop after a foul.
  function runQueued() {
    const q = m.queued;
    if (!q || state.ball.owner === null) return;
    if (m.holdT < 0.06 || m.freeThrow > 0.35) return;
    m.queued = null;
    if (m.time - q.at < 1.6) command(q.cmd);
  }

  function updatePublic() {
    const { ball, phase } = state;
    const carrier = ball.owner ?? ball.target;
    if (phase !== 'play' && phase !== 'seven') {
      state.controlled = phase === 'kickoff' && state.possession === HOME ? carrier : null;
    } else if (state.possession === HOME) state.controlled = carrier;
    else if (m.tackle) state.controlled = m.tackle.id;
    else if (phase === 'seven') state.controlled = 0; // the keeper
    else {
      const mine = fieldPlayers(m, HOME);
      const near = nearest(mine, carrier === null ? ball : players[carrier]);
      const old = players[state.controlled];
      const point = carrier === null ? ball : players[carrier];
      // Stay with the same defender unless another one is clearly closer.
      if (!old || !mine.includes(old) || dist(near, point) < dist(old, point) - 0.7) state.controlled = near.id;
    }
    state.passOptions = phase === 'play' && state.possession === HOME && ball.owner !== null && !m.windup
      ? passList(m, players[ball.owner]) : [];
  }

  function step(dt) {
    if (!(dt > 0)) return;
    if (state.phase === 'halftime' || state.phase === 'end') {
      state.phaseT += dt;
      for (const p of players) { p.animT += dt; p.speed = 0; }
      return;
    }
    m.time += dt;
    state.phaseT += dt;
    const running = state.phase === 'play' || state.phase === 'seven';
    if (running) state.clock = Math.max(0, state.clock - dt);
    updateSuspensions(m, dt, running);

    if (state.phase === 'play') updatePlay(dt);
    else if (state.phase === 'kickoff') updateKickoff(m);
    else if (state.phase === 'seven') { updateSeven(m, dt); moveKeeper(m, HOME); moveKeeper(m, AWAY); }
    else if (state.phase === 'goal') updateGoal(m);

    if (state.phase !== 'halftime' && state.phase !== 'end') {
      moveWindup(m, dt);
      movePlayers(m, dt);
      moveBall(m, dt);
      // A half never ends during a throw, a shot or a seven-metre throw.
      if (state.clock <= 0 && state.phase === 'play' && !state.shot && !m.windup) endHalf(m);
    }
    updatePublic();
  }

  function command(cmd) {
    if (!cmd || typeof cmd !== 'object') return false;
    const { ball, phase } = state;
    if (cmd.type === 'resume') {
      if (phase !== 'halftime') return false;
      resume(m);
      updatePublic();
      return true;
    }
    if (cmd.type === 'pass' || cmd.type === 'shoot') {
      if (state.possession !== HOME || m.windup) return false;
      const isShot = cmd.type === 'shoot';
      const z = clamp(number(cmd.z, 0), -1, 1), h = clamp(number(cmd.h, 0.5), 0, 1);
      if (phase === 'seven') {
        if (!isShot || !state.seven.ready || state.shot) return false;
        startShot(m, players[state.seven.shooter], z, h);
        return true;
      }
      if (phase !== 'play') return false;
      const to = isShot ? null : players[cmd.to];
      if (!isShot && (!to || !canCatch(m, HOME).includes(to))) return false;
      if ((ball.mode === 'pass' && !m.flight.quiet) || (ball.owner !== null && m.freeThrow > 0.35)) {
        if (!isShot && (cmd.to === ball.target || cmd.to === ball.owner)) return false;
        m.queued = { cmd: { ...cmd }, at: m.time };
        m.idleT = 0;
        return true;
      }
      if (ball.owner === null) return false;
      const p = players[ball.owner];
      if (isShot) {
        if (p.role === 'GK' || goalDist(p.x, p.z, dirOf(HOME) * COURT.halfLength) > SHOT_RANGE) return false;
        m.idleT = 0;
        m.freeThrow = 0;
        if (!shotFoul(m, p)) startShot(m, p, z, h);
        return true;
      }
      if (to === p) return false;
      m.idleT = 0;
      m.freeThrow = 0;
      m.attack.autoPasses = 0;
      m.attack.lastPasser = p.id;
      throwPass(m, p, to);
      return true;
    }
    if (cmd.type === 'defend') {
      return phase === 'play' && state.possession === AWAY && commandDefend(m, cmd.target);
    }
    if (cmd.type === 'save') {
      if (state.possession !== AWAY || (phase !== 'play' && phase !== 'seven')) return false;
      const wish = { z: clamp(number(cmd.z, 0), -1, 1), h: clamp(number(cmd.h, 0.5), 0, 1), at: m.time };
      if (state.shot) return commandSave(m, wish);
      // Early swipe: remember it for a moment if a shot may come.
      if (phase === 'play' && (goalDist(ball.x, ball.z, -COURT.halfLength) > 13 || ball.mode === 'loose')) return false;
      m.saveWish = wish;
      return true;
    }
    return false;
  }

  lineUp(m, HOME);
  updatePublic();

  return {
    state,
    step,
    command,
    drainEvents() {
      const list = events;
      events = [];
      return list;
    },
  };
}
