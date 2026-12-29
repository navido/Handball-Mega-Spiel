// The state of a match as short lists of numbers for the other phone, and back. The other side checks every value.
import { ROLES } from '../shared/constants.js';

const PHASES = ['kickoff', 'play', 'seven', 'goal', 'halftime', 'end'], MODES = ['held', 'pass', 'shot', 'loose'];
const ANIMS = ['idle', 'run', 'dribble', 'pass', 'shoot', 'jumpshot', 'block', 'tackle', 'save', 'cheer', 'sad', 'sixseven', 'spinshot'];
const STATS = ['shots', 'goals', 'saves', 'steals'], PLAYER = 10;
const r = (v) => Math.round(v * 100) / 100 || 0;
const none = (v) => v ?? -1, bit = (v) => (v ? 1 : 0);

// n = number of the snapshot, at = seconds on the clock of the sender
export function pack(s, n, at) {
  const { ball: b, aim, shot, seven } = s;
  return {
    t: 's', n, at: Math.round(at * 1000) / 1000,
    m: [PHASES.indexOf(s.phase), r(s.phaseT), s.half, r(s.clock), ...s.score, s.possession, r(s.slowmo), bit(s.passive), none(s.controlled), none(s.fire)],
    b: [r(b.x), r(b.y), r(b.z), r(b.vx), r(b.vy), r(b.vz), none(b.owner), MODES.indexOf(b.mode), none(b.target), bit(b.fire)],
    p: s.players.flatMap((p) => [r(p.x), r(p.y), r(p.z), r(p.face), r(p.speed), ANIMS.indexOf(p.anim), r(p.animT), r(p.out), bit(p.bench), p.side]),
    o: s.passOptions.flatMap((o) => [o.id, r(o.open)]),
    a: aim ? [r(aim.z), r(aim.y), r(aim.chance)] : 0,
    f: shot ? [shot.team, r(shot.y), r(shot.z), r(shot.t), r(shot.eta)] : 0,
    v: seven ? [seven.team, seven.shooter, bit(seven.ready)] : 0,
    w: s.stats.flatMap((q) => STATS.map((k) => q[k])),
  };
}

// Nothing in a match is ever this large. Larger numbers would break the picture for good.
const numbers = (list, n) => Array.isArray(list) && list.length === n && list.every((v) => Number.isFinite(v) && Math.abs(v) < 1e4);
const maybe = (list, n) => list === 0 || numbers(list, n);
const id = (v) => (Number.isInteger(v) && v >= 0 && v < 14 ? v : null), team = (v) => (v === 1 ? 1 : 0);

// teams = the dressed teams of this phone. null when something is wrong
export function unpack(d, teams) {
  if (!d || !Number.isInteger(d.n) || !Number.isFinite(d.at) || !numbers(d.m, 11) || !numbers(d.b, 10) || !numbers(d.p, PLAYER * 14) || !numbers(d.w, 8)) return null;
  if (!maybe(d.a, 3) || !maybe(d.f, 5) || !maybe(d.v, 3) || !Array.isArray(d.o) || d.o.length > 12 || !numbers(d.o, d.o.length)) return null;
  const { m, b } = d;
  const passOptions = [];
  for (let i = 0; i + 1 < d.o.length; i += 2) if (id(d.o[i]) !== null) passOptions.push({ id: d.o[i], open: d.o[i + 1] });
  return {
    phase: PHASES[m[0]] || 'play', phaseT: m[1], half: m[2] === 2 ? 2 : 1, clock: m[3], score: [m[4], m[5]], possession: team(m[6]),
    slowmo: Math.min(1, Math.max(0.05, m[7])), passive: !!m[8], controlled: id(m[9]), fire: m[10] < 0 ? null : team(m[10]),
    ball: { x: b[0], y: b[1], z: b[2], vx: b[3], vy: b[4], vz: b[5], owner: id(b[6]), mode: MODES[b[7]] || 'loose', target: id(b[8]), fire: !!b[9] },
    players: Array.from({ length: 14 }, (_, i) => {
      const p = d.p.slice(i * PLAYER, (i + 1) * PLAYER), info = teams[i < 7 ? 0 : 1].players[i % 7];
      return { id: i, team: i < 7 ? 0 : 1, role: ROLES[i % 7], nr: info.nr, name: info.name, x: p[0], y: p[1], z: p[2], face: p[3], speed: p[4], anim: ANIMS[p[5]] || 'idle', animT: p[6], out: p[7], bench: !!p[8], side: Math.sign(p[9]) };
    }),
    passOptions,
    aim: d.a ? { z: d.a[0], y: d.a[1], chance: d.a[2] } : null,
    shot: d.f ? { team: team(d.f[0]), y: d.f[1], z: d.f[2], t: d.f[3], eta: d.f[4] } : null,
    seven: d.v && id(d.v[1]) !== null ? { team: team(d.v[0]), shooter: d.v[1], ready: !!d.v[2] } : null,
    stats: [0, 4].map((i) => Object.fromEntries(STATS.map((k, j) => [k, d.w[i + j]]))),
    drill: null, duel: true, away: null,
  };
}

const lerp = (a, b, k) => a + (b - a) * k;
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const JUMP = 2.5; // metres between two snapshots: somebody has a new place, nobody runs that fast

// A picture between two snapshots, k = 0..1, seconds = time between them. Everything that is no place comes from the older one.
export function between(a, b, k, seconds) {
  const move = (p, q, extra) => (Math.hypot(q.x - p.x, q.z - p.z) > JUMP ? { ...p, ...extra } : { ...p, x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k), ...extra });
  return {
    ...a, clock: a.half === b.half ? lerp(a.clock, b.clock, k) : a.clock,
    ball: move(a.ball, b.ball),
    players: a.players.map((p, i) => {
      const q = b.players[i], same = p.anim === q.anim && q.animT >= p.animT;
      return move(p, q, { face: turn(p.face, q.face, k), animT: same ? lerp(p.animT, q.animT, k) : p.animT + k * seconds * a.slowmo });
    }),
    shot: a.shot && b.shot ? { ...a.shot, t: lerp(a.shot.t, b.shot.t, k), eta: lerp(a.shot.eta, b.shot.eta, k) } : a.shot,
  };
}
