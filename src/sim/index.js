// The match. See docs/architecture.md for the contract. No DOM, no Math.random.
//
//   tuning.js    all balance numbers          lanes.js   pass and shot lanes
//   ../shared/rng.js  seeded random numbers   ball.js    passes, shots, loose balls
//   geometry.js  distances, 6 m area          ai.js      positions and decisions
//   movement.js  running, jumping, facing     rules.js   phases, fouls, seven metres
//   defence.js   defence of a child           legend.js   the opponent that learns
//   drills.js    the tasks of the training    shootout.js  after a draw in a knockout match
//
// `m` is the match with everything that is not public; `m.state` is public.
import { AWAY, COURT, HALF_SECONDS, HOME, ROLES } from '../shared/constants.js';
import { clamp, dirOf, dist, goalDist } from './geometry.js';
import { createRng } from '../shared/rng.js';
import { AIM_SLOWMO, DUEL, FIRE, TIME, tune } from './tuning.js';
import { onThrow, updateShootout } from './shootout.js';
import { fieldPlayers, goTo, movePlayers, nearest } from './movement.js';
import { aimPoint, canCatch, commandSave, goalChance, moveBall, moveWindup, startShot, throwPass } from './ball.js';
import { awayTackles, chaseLoose, moveAttack, moveDefence, moveKeeper, passList, thinkAway, thinkChild } from './ai.js';
import { moveChildDefence } from './defence.js';
import { newLessons, planOf } from './legend.js';
import { DRILLS, drillAllows, holdDrill, onDrillEvent, startDrill, updateDrill, updateWalk } from './drills.js';
import {
  clockPace, commandDefend, endHalf, endMatch, lineUp, onFoul, onGoal, onSteal, resume, shotFoul, updateGoal, updateKickoff,
  settle, updateSeven, updateSuspensions, updateTackle,
} from './rules.js';

const SHOT_RANGE = 14; // no shots from further away
const number = (v, fallback) => (Number.isFinite(v) ? v : fallback);

export function createMatch({ seed = 1, difficulty = 'normal', level = 0, style = 'balanced', help = false, teams = [], halfSeconds = HALF_SECONDS, drill = null, duel = false, first = HOME, shootout = false } = {}) {
  const rng = createRng(seed);
  let events = [];

  const players = [];
  for (const team of [HOME, AWAY]) {
    ROLES.forEach((role, i) => {
      const info = teams[team]?.players?.[i] || {};
      players.push({
        id: team * 7 + i, team, role, nr: info.nr ?? i + 1, name: info.name ?? role,
        x: 0, z: 0, y: 0, face: 0, speed: 0, anim: 'idle', animT: 0, out: 0, bench: false, side: 0,
      });
    });
  }

  const state = {
    phase: 'kickoff', phaseT: 0, half: 1, clock: halfSeconds, score: [0, 0], possession: HOME, slowmo: 1, passive: false,
    controlled: null, players,
    ball: { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, owner: null, mode: 'held', target: null, fire: false },
    passOptions: [], fire: null, shot: null, seven: null, aim: null,
    stats: [0, 1].map(() => ({ shots: 0, goals: 0, saves: 0, steals: 0 })),
    duel, away: duel ? { controlled: null, passOptions: [], aim: null } : null,
    shootout: null,
    drill: DRILLS[drill] ? { id: drill, done: 0, need: DRILLS[drill].need, misses: 0, t: 0, target: null } : null,
  };

  const m = {
    state, rng, diff: duel ? { ...tune(), ...DUEL } : tune({ difficulty, level, style, help }), halfSeconds,
    first: first === AWAY && !DRILLS[drill] ? AWAY : HOME, // this team throws off in the first half, the other one in the second
    human: [true, duel], // which teams are played by a child
    shootout: shootout && !duel && !DRILLS[drill], // a draw at the end leads to a shoot-out
    time: 0,
    drill: state.drill && { def: DRILLS[drill], info: state.drill, tries: 0, wait: null }, // wait: seconds until the next try, null = this one runs
    place: [], // place on the court of each player in this half, null = bench
    body: players.map((p) => ({
      vx: 0, vz: 0, tx: 0, tz: 0, vmax: 0, steered: false, face: 0, faceT: 0, jump: null, dive: null, landing: false,
      comingBack: false, away: false, cool: 0, fouls: [], slot: p.role, seed: rng.range(0, 6.28),
    })),
    attack: null, // timers and plans of the current attack
    windup: null, // a throw that has started but not left the hand
    row: { team: null, n: 0 }, // who has scored the last goals, and how many in a row
    hot: false, fireNews: false, // the ball of a spin throw burns, and a new fire is not announced yet
    flight: null, // private details of the current pass or shot
    // The left thumb of each child. move: { x, z } direction, length 0..1.
    // still, steeredId: the player just steered stands still for a moment after the thumb is lifted
    orders: duel ? [players, [...players.slice(7), ...players.slice(0, 7)]] : null, turn: 0, // who moves first, see movePlayers()
    hand: [0, 1].map(() => ({ move: null, still: 0, steeredId: null })),
    aim: null, // { z, h } while the child with the ball aims
    aimT: 0, aimFor: null, // slow motion already used, and by which ball carrier
    out: [null, null], // the defender of each team who steps out to the ball
    outFor: null, helper: null, marks: [], // defence of a child: whose ball, who closes the gap, who marks whom
    tackle: null, // defender who steps out by command
    restart: null, // ball was out: who gets it, and when
    queued: null, // command during a pass, done after the catch
    saveWish: null, // save command shortly before the shot
    lastTouch: HOME, holdT: 0, looseT: 0, idleT: 0, dribble: 0, freeThrow: 0, safeT: 0, heat: 0,
    lessons: newLessons(), // what AWAY has learned about the child, see legend.js
    teamFouls: [[], []], readyT: 0, sevenWait: 1, scorer: HOME, star: null, afterGoal: false, // the phase 'kickoff' follows a goal
    show: null, // the moment after a throw of a shoot-out: { happy: team, goal }, see shootout.js
    emit(type, data) {
      events.push({ type, ...data });
      if (m.drill) onDrillEvent(m, type, data?.team);
    },
    goTo: (p, x, z, v) => goTo(m, p, x, z, v),
    setPhase(phase) {
      state.phase = phase;
      state.phaseT = 0;
      if (phase !== 'seven') state.seven = null;
    },
    newAttack(team) {
      m.attack = {
        t: 0, until: rng.range(3, 6), next: rng.range(0.8, 1.6), thinkIn: 0, crossIn: rng.range(3, 6),
        gapIn: 0, gapFor: null, gap: null, lastPasser: null, autoPasses: 0,
        star: rng.pick(['LW', 'CB', 'RW', 'PV']), plan: planOf(m, team), pressed: false,
      };
      m.idleT = 0;
      m.tackle = null;
      m.queued = null;
      m.saveWish = null;
      for (const p of players) if (p.team === team) m.body[p.id].slot = m.place[p.id];
    },
    onGoal: (team, player) => onGoal(m, team, player),
    onThrow: (team, player, good) => onThrow(m, team, player, good),
    onSteal: (d) => onSteal(m, d),
    onFoul: (d, p) => onFoul(m, d, p),
  };

  function updatePlay(dt) {
    const team = state.possession;
    m.attack.t += dt;
    m.idleT = m.hand[team].move || m.aim ? 0 : m.idleT + dt;
    m.freeThrow = Math.max(0, m.freeThrow - dt);
    for (const h of m.hand) h.still = Math.max(0, h.still - dt);
    m.safeT = Math.max(0, m.safeT - dt);
    m.heat = Math.max(0, m.heat - dt * 0.22);
    runQueued();
    moveAttack(m, team, dt);
    if (m.human[1 - team]) moveChildDefence(m, 1 - team);
    else moveDefence(m);
    moveKeeper(m, HOME);
    moveKeeper(m, AWAY);
    chaseLoose(m);
    updateTackle(m, dt);
    if (state.phase !== 'play') return; // the tackle led to a seven-metre throw
    if (!m.human[AWAY]) awayTackles(m, dt);
    if (state.phase !== 'play') return;
    if (m.human[state.possession]) thinkChild(m);
    else thinkAway(m, dt);
  }

  // A pass or shot that the child asked for while the ball was still flying
  // or during the short stop after a foul.
  function runQueued() {
    const q = m.queued;
    if (!q || state.ball.owner === null) return;
    if (m.holdT < 0.06 || m.freeThrow > 0.35) return;
    m.queued = null;
    if (m.time - q.at < 1.6) command(q.cmd, q.team);
  }

  function updatePublic() {
    const { ball, phase } = state;
    updateSide(HOME, state);
    if (duel) updateSide(AWAY, state.away);
    ball.fire = m.hot || (state.fire === state.possession && (ball.owner ?? ball.target) !== null);
    // Passive play: the referees raise an arm until the shot or the end of the attack.
    const passive = phase === 'play' && !state.shot && m.attack.t > TIME.passiveWarn;
    if (passive && !m.attack.warned) { m.attack.warned = true; m.emit('passive', { team: state.possession }); }
    state.passive = passive;
  }

  // What the child of this team controls and may do. out = state for HOME, state.away for AWAY
  function updateSide(team, out) {
    const { ball, phase } = state;
    const carrier = ball.owner ?? ball.target;
    if (phase !== 'play' && phase !== 'seven') {
      out.controlled = phase === 'kickoff' && state.possession === team ? carrier : null;
    } else if (state.possession === team) out.controlled = carrier;
    else if (m.tackle) out.controlled = m.tackle.id;
    else if (phase === 'seven') out.controlled = team * 7; // the keeper
    else {
      const mine = fieldPlayers(m, team);
      const active = ball.mode === 'loose' ? null : mine.find((p) => p.id === m.out[team]);
      const near = nearest(mine, carrier === null ? ball : players[carrier]) || players[team * 7]; // a drill with nobody but the keeper
      const old = players[out.controlled];
      const point = carrier === null ? ball : players[carrier];
      // Stay with the same defender unless another one is clearly closer.
      if (active) out.controlled = active.id;
      else if (!old || !mine.includes(old) || dist(near, point) < dist(old, point) - 0.7) out.controlled = near.id;
    }
    out.passOptions = phase === 'play' && state.possession === team && ball.owner !== null && !m.windup
      ? passList(m, players[ball.owner]) : [];
    out.aim = publicAim(team);
  }

  // Who could shoot right now, or null.
  function shooter(team = HOME) {
    const { ball, phase, seven } = state;
    if (state.possession !== team || m.windup || state.shot) return null;
    if (phase === 'seven') return seven.ready ? players[seven.shooter] : null;
    const p = phase === 'play' && ball.owner !== null ? players[ball.owner] : null;
    return p && p.role !== 'GK' && goalDist(p.x, p.z, dirOf(team) * COURT.halfLength) <= (state.fire === team ? FIRE.range : SHOT_RANGE) ? p : null;
  }

  function publicAim(team) {
    const p = m.aim && shooter(team);
    if (!p) return null;
    const { z, y } = aimPoint(m.aim.z, m.aim.h);
    return { z, y, chance: goalChance(m, p, z, y, state.phase === 'seven') };
  }

  // Slow motion gives the child time to aim, but only for a moment.
  function updateAim(dt) {
    const side = state.possession === HOME ? state : state.away;
    if (!side || state.possession !== m.aim?.team) m.aim = null;
    if (state.shot) return;
    if (state.ball.owner !== null && m.aimFor !== state.ball.owner) { m.aimFor = state.ball.owner; m.aimT = 0; }
    const slow = state.phase === 'play' && side?.aim && m.aimT < TIME.aimSlow;
    if (slow) m.aimT += dt;
    state.slowmo = slow ? AIM_SLOWMO : 1;
  }

  function step(dt) {
    if (!(dt > 0)) return;
    if (state.phase === 'halftime' || state.phase === 'end') {
      state.phaseT += dt;
      settle(m, dt);
      return;
    }
    m.time += dt;
    state.phaseT += dt;
    const tick = clockPace(m) * dt;
    state.clock = Math.max(0, state.clock - tick);
    updateSuspensions(m, tick);

    if (m.drill) holdDrill(m);
    if (state.phase === 'play') updatePlay(dt);
    else if (state.phase === 'kickoff') { if (m.drill) updateWalk(m); else updateKickoff(m); }
    else if (state.phase === 'seven') { updateSeven(m, dt); moveKeeper(m, HOME); moveKeeper(m, AWAY); }
    else if (state.phase === 'goal') updateGoal(m);
    else if (state.phase === 'shootout') updateShootout(m, dt, endMatch);

    if (state.phase !== 'halftime' && state.phase !== 'end') {
      moveWindup(m, dt);
      movePlayers(m, dt);
      moveBall(m, dt);
      // A half never ends during a throw, a shot or a seven-metre throw. After a goal updateGoal() waits for the end of the joy.
      const waiting = state.phase === 'kickoff' && m.afterGoal; // on the way to the throw-off
      if (state.clock <= 0 && (waiting || (state.phase === 'play' && !state.shot && !m.windup))) endHalf(m);
    }
    if (m.drill) updateDrill(m, dt);
    updatePublic();
    updateAim(dt);
  }

  // team: whose child sends it. Without a duel only HOME has one.
  function command(cmd, team = HOME) {
    if (!cmd || typeof cmd !== 'object' || !m.human[team]) return false;
    if (m.drill && !drillAllows(m, cmd)) return false;
    const { ball, phase } = state, own = team === HOME ? state : state.away, hand = m.hand[team];
    if (cmd.type === 'resume') {
      if (phase !== 'halftime') return false;
      resume(m);
      updatePublic();
      return true;
    }
    if (cmd.type === 'move') {
      const x = number(cmd.x, 0), z = number(cmd.z, 0), len = Math.hypot(x, z);
      if (hand.move && len < 0.15) hand.still = TIME.still;
      hand.move = len < 0.15 ? null : { x: x / Math.max(1, len), z: z / Math.max(1, len) };
      return true;
    }
    if (cmd.type === 'aim') {
      if (state.possession !== team) return false;
      m.aim = Number.isFinite(cmd.z) ? { team, z: clamp(cmd.z, -1, 1), h: clamp(number(cmd.h, 0.5), 0, 1) } : null;
      own.aim = publicAim(team);
      return own.aim !== null;
    }
    if (cmd.type === 'pass' || cmd.type === 'shoot') {
      if (state.possession !== team) return false;
      if (cmd.type === 'shoot') { m.aim = null; own.aim = null; }
      if (m.windup) return false;
      const isShot = cmd.type === 'shoot';
      const z = clamp(number(cmd.z, 0), -1, 1), h = clamp(number(cmd.h, 0.5), 0, 1);
      if (phase === 'seven') {
        if (!isShot || !state.seven.ready || state.shot) return false;
        startShot(m, players[state.seven.shooter], z, h);
        return true;
      }
      if (phase !== 'play') return false;
      const to = isShot ? null : players[cmd.to];
      if (!isShot && (!to || !canCatch(m, team).includes(to))) return false;
      if ((ball.mode === 'pass' && !m.flight.quiet) || (ball.owner !== null && m.freeThrow > 0.35)) {
        if (!isShot && (cmd.to === ball.target || cmd.to === ball.owner)) return false;
        m.queued = { cmd: { ...cmd }, at: m.time, team };
        m.idleT = 0;
        return true;
      }
      if (ball.owner === null) return false;
      const p = players[ball.owner];
      if (isShot) {
        if (shooter(team) !== p) return false;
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
      return phase === 'play' && state.possession !== team && commandDefend(m, cmd.target, team);
    }
    if (cmd.type === 'save') {
      if (state.possession === team || (phase !== 'play' && phase !== 'seven')) return false;
      const wish = { z: clamp(number(cmd.z, 0), -1, 1), h: clamp(number(cmd.h, 0.5), 0, 1), at: m.time };
      if (state.shot) return commandSave(m, wish);
      // Early swipe: remember it for a moment if a shot may come.
      if (phase === 'play' && (goalDist(ball.x, ball.z, -dirOf(team) * COURT.halfLength) > 13 || ball.mode === 'loose')) return false;
      m.saveWish = wish;
      return true;
    }
    return false;
  }

  lineUp(m, m.first);
  if (m.drill) startDrill(m);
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
