// The drills of the training. One small task on the court, repeated until the child has done it often enough.
// The clock stands still, nobody is punished, and nothing happens without the child.
//
//   walk to the places ('kickoff') -> try ('play' or 'seven') -> result -> short wait -> walk back, or 'end'
import { AWAY, HOME, offCourt } from '../shared/constants.js';
import { dist } from './geometry.js';
import { goTo, setAnim } from './movement.js';
import { throwPass } from './ball.js';
import { startSeven } from './rules.js';
import { SPEED } from './tuning.js';

const GK = { GK: 'GK' }, THREE = { ...GK, LW: 'LW', CB: 'CB', RW: 'RW' };
const KEEPERS = { 0: [-18.5, 0], 7: [18.5, 0] };
// player id -> [x, z]. 1 = LW, 3 = CB, 5 = RW, 6 = PV of HOME. The same + 7 for AWAY.
const ATTACK = { ...KEEPERS, 1: [11, -6], 3: [8, 0], 5: [11, 6], 6: [13.6, 3], 10: [13.2, -1.6], 13: [13.2, 2.2] };
const WINGS = { 1: [-3, -6], 5: [-3, 6], 8: [3, 6], 12: [3, -6] };

// need: how often. home, away: who plays (role -> place, as in LINEUP). start: who has the ball.
// allow: commands beside 'move'. diff: changes of the numbers in tuning.js. spots(n): places for try number n.
export const DRILLS = {
  move: {
    need: 4, allow: [], home: { ...GK, CB: 'CB' }, away: GK, start: 3,
    targets: [[2, -4], [6, 3.5], [9, -3], [12, 2]],
    spots: () => ({ ...KEEPERS, 3: [-3, 0] }),
  },
  pass: {
    need: 4, allow: ['pass'], home: { ...THREE, PV: 'PV' }, away: { ...GK, CB: 'CB', PV: 'PV' }, start: 3,
    spots: () => ATTACK,
  },
  shoot: {
    need: 2, allow: ['pass', 'aim', 'shoot'], home: { ...THREE, PV: 'PV' }, away: { ...GK, CB: 'CB', PV: 'PV' }, start: 3,
    diff: { keeperCorner: 0.04 },
    spots: () => ATTACK,
  },
  defend: {
    need: 2, allow: ['defend'], home: THREE, away: THREE, start: 10, noShots: true,
    spots: (n) => ({ ...KEEPERS, 1: [-12.5, -4], 3: [-12, 0], 5: [-12.5, 4], 8: [-9, 6], 10: [-5, n % 2 ? 2 : -2], 12: [-9, -6] }),
  },
  save: {
    need: 3, allow: ['save'], home: GK, away: { ...GK, CB: 'CB' }, start: 10,
    diff: { slowmo: 0.3, awayOff: 0, pressureMiss: 0, autoSave: 0, goodSave: 1 },
    spots: (n) => ({ ...KEEPERS, 10: [-8, [0, 4, -4][n % 3]] }),
  },
  // first the child throws, then the child is in goal
  seven: {
    need: 2, allow: ['aim', 'shoot', 'save'], home: THREE, away: THREE, seven: true,
    diff: { keeperCorner: 0.04, slowmo: 0.3, autoSave: 0, awayOff: 0, goodSave: 1 },
    starter: (done) => (done ? 10 : 3),
    spots: (n, done) => ({ ...KEEPERS, ...WINGS, 3: [done ? -3 : 9, 0], 10: [done ? -9 : 3, 0] }),
  },
};

const WAIT = { goal: 2.2, other: 1.5 };

export const drillAllows = (m, cmd) => cmd.type === 'move' || (m.drill.wait === null && m.drill.def.allow.includes(cmd.type));

export function startDrill(m) {
  const { def, info } = m.drill;
  Object.assign(m.diff, def.diff);
  if (def.targets) info.target = { x: def.targets[0][0], z: def.targets[0][1] };
  for (const [id, [x, z]] of Object.entries(places(m))) Object.assign(m.state.players[id], { x, z });
  const p = m.state.players[starter(m)];
  Object.assign(m.state.ball, { x: p.x + 0.3, y: 1.15, z: p.z });
  walk(m);
}
const places = (m) => m.drill.def.spots(m.drill.tries, m.drill.info.done);
const starter = (m) => m.drill.def.starter?.(m.drill.info.done) ?? m.drill.def.start;

// Everybody runs to the places of the next try. The ball flies to the player who starts.
function walk(m) {
  const s = m.state, p = s.players[starter(m)];
  Object.assign(m, { windup: null, tackle: null, queued: null, restart: null, saveWish: null, aim: null, freeThrow: 0, safeT: 0, heat: 0 });
  m.hand[HOME].still = 0;
  Object.assign(s, { shot: null, slowmo: 1 });
  m.drill.wait = null;
  for (const o of s.players) if (o.anim === 'cheer' || o.anim === 'sad') setAnim(o, 'idle');
  m.setPhase('kickoff');
  s.possession = p.team;
  m.newAttack(p.team);
  throwPass(m, null, p, true);
}

export function updateWalk(m) {
  const s = m.state, spots = places(m), id = starter(m);
  let ready = s.ball.owner === id && s.phaseT > 0.8;
  for (const p of s.players) {
    if (offCourt(p)) continue;
    const [x, z] = spots[p.id];
    goTo(m, p, x, z, SPEED.sprint);
    if (dist(p, { x, z }) > 0.8) ready = false;
  }
  if (!ready && (s.phaseT < 6 || s.ball.owner !== id)) return;
  m.emit('whistle');
  if (m.drill.def.seven) return startSeven(m, s.players[id]);
  m.setPhase('play');
  m.newAttack(s.possession);
}

// Before every step: nothing is ever too slow, and the player waits for the thumb of the child.
export function holdDrill(m) {
  m.attack.t = 0;
  m.idleT = 0;
  if (m.state.seven?.team === HOME) m.readyT = 0;
  if (m.drill.def.targets && !m.hand[HOME].move) Object.assign(m.hand[HOME], { still: 1, steeredId: m.state.ball.owner });
}

function count(m, good, wait) {
  const d = m.drill, { info } = d;
  if (good) info.done = Math.min(info.need, info.done + 1); else info.misses++;
  if (wait !== null || info.done === info.need) d.wait = wait ?? WAIT.other;
  m.emit('drill', { id: info.id, good, done: info.done });
}

// Every event of the match comes through here. The first result of a try counts.
export function onDrillEvent(m, type, team) {
  const d = m.drill;
  if (d.wait !== null || !(m.state.phase === 'play' || m.state.phase === 'seven' || m.state.phase === 'goal')) return;
  if (type === 'catch') { if (d.info.id === 'pass' && team === HOME) count(m, true, null); return; }
  if (type === 'stop') return count(m, false, null); // came from behind: the opponent keeps the ball
  if (!['goal', 'save', 'steal', 'intercept', 'block', 'post', 'miss'].includes(type)) return;
  const wait = type === 'goal' ? WAIT.goal : WAIT.other, wide = type === 'post' || type === 'miss';
  if (team === HOME && ['goal', 'save', 'steal'].includes(type)) count(m, true, wait);
  else if (wide ? team === HOME : team === AWAY) count(m, false, wait);
  else d.wait = wait; // nothing learned, nothing lost
}

// After every step.
export function updateDrill(m, dt) {
  const s = m.state, d = m.drill, { info, def } = d;
  if (d.wait !== null) {
    d.wait -= dt;
    if (d.wait > 0) return;
    if (info.done < info.need) { d.tries++; return walk(m); }
    info.target = null;
    Object.assign(s, { shot: null, slowmo: 1 });
    s.score.splice(0, 2, 1, 0); // the hall celebrates with the child
    m.setPhase('end');
    for (const p of s.players) if (!offCourt(p)) setAnim(p, p.team === HOME ? 'cheer' : 'idle');
    m.emit('end', { score: [...s.score] });
    return;
  }
  if (s.phase !== 'play' && s.phase !== 'seven') return;
  info.t += dt;
  const p = s.players[s.ball.owner];
  if (!info.target || !p || dist(p, info.target) > 1.2) return;
  const next = def.targets[info.done + 1];
  info.target = next ? { x: next[0], z: next[1] } : null;
  count(m, true, null);
}
