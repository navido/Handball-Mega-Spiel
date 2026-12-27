// Records the last seconds of a match and plays goals again. Pure: no DOM, no clock. The match itself is never changed.
import { HOME, STEP, isSixSeven } from './constants.js';

const EVERY = 2; // steps of the match per picture
const GAP = EVERY * STEP;
const BEFORE = 1.1, AFTER = 0.9, LONGEST = 3.6; // seconds before the throw, after the goal, and of the whole clip
const ROOM = Math.ceil(LONGEST / GAP) + 2;
export const REPLAY = { slow: 0.36, perMatch: 2, goalsBetween: 2, far: 9.6, late: 15 };

const NUMBERS = ['x', 'y', 'z', 'face', 'speed', 'animT'];
const FIELDS = ['id', 'team', 'role', 'nr', 'name', 'anim', 'out', 'bench', 'side'];
const picture = () => ({ t: 0, phase: 'play', phaseT: 0, possession: 0, passive: false, shot: null, ball: {}, players: Array.from({ length: 14 }, () => ({})) });

function copyInto(to, state, t) {
  to.t = t; to.phase = state.phase; to.phaseT = state.phaseT; to.possession = state.possession; to.passive = !!state.passive;
  to.shot = state.shot ? { ...state.shot } : null;
  Object.assign(to.ball, state.ball);
  state.players.forEach((p, i) => { const q = to.players[i]; for (const k of NUMBERS) q[k] = p[k]; for (const k of FIELDS) q[k] = p[k]; });
}
const copyOf = (from) => { const to = picture(); copyInto(to, from, from.t); return to; };

/**
 * Why a goal is worth an automatic replay, or null. Only goals of the child: nobody wants to be shown the own mistakes.
 * goal: { team, score, half, clock, from: metres to the goal at the throw, y, z: where it went in, seven }
 * seen: { shown: automatic replays so far, since: goals since the last one }
 */
export function highlightOf(goal, seen) {
  if (goal.team !== HOME || isSixSeven(goal.score)) return null; // 7:6 has its own scene
  const [us, them] = goal.score, level = us === them || us === them + 1;
  if (goal.half === 2 && goal.clock <= REPLAY.late && level) return 'late'; // always, whatever was shown before
  if (seen.shown >= REPLAY.perMatch || seen.since < REPLAY.goalsBetween || goal.seven) return null;
  if (goal.from >= REPLAY.far) return 'far';
  return goal.y > 1.35 && Math.abs(goal.z) > 0.85 ? 'corner' : null;
}

export function createRecorder() {
  const ring = Array.from({ length: ROOM }, picture);
  let steps = 0, count = 0, thrown = null, pending = null;
  const seen = { shown: 0, since: REPLAY.goalsBetween }; // the first special goal may be shown at once
  const now = () => steps * STEP;

  function cut() {
    const from = Math.max(pending.shot - BEFORE, now() - LONGEST), pictures = [];
    for (let i = Math.max(0, count - ROOM); i < count; i++) if (ring[i % ROOM].t >= from) pictures.push(copyOf(ring[i % ROOM]));
    const clip = { ...pending, pictures, start: pictures[0].t, end: pictures[pictures.length - 1].t };
    pending = null;
    return clip;
  }

  return {
    /** After every step of the match, with its events. Returns a finished clip once per goal, a little after it. */
    step(state, events) {
      steps++;
      for (const ev of events) {
        if (ev.type === 'shot') {
          const p = state.players[ev.player] || state.ball;
          thrown = { t: now(), x: p.x, z: p.z, seven: state.phase === 'seven' };
        }
        if (ev.type === 'goal') {
          const s = thrown || { t: now() - 0.5, x: state.ball.x, z: state.ball.z, seven: false }, gx = ev.team === HOME ? 20 : -20;
          const goal = { team: ev.team, score: [...ev.score], half: state.half, clock: state.clock, from: Math.hypot(gx - s.x, s.z), y: state.ball.y, z: state.ball.z, seven: s.seven };
          const why = highlightOf(goal, seen);
          if (why) { seen.shown++; seen.since = 0; } else seen.since++;
          pending = { team: ev.team, player: ev.player, event: { ...ev }, half: state.half, shot: s.t, goal: now(), from: [s.x, s.z], z: state.ball.z, why };
        }
      }
      if (steps % EVERY === 0) { copyInto(ring[count % ROOM], state, now()); count++; }
      // the next half may start before the clip is long enough
      if (pending && (now() >= pending.goal + AFTER || (state.phase !== 'goal' && now() > pending.goal))) return cut();
      return null;
    },
  };
}

const mix = (a, b, k) => a + (b - a) * k;

/** Plays a clip: normal speed, slow from the throw to the net, then normal again. */
export function createPlayer(clip) {
  const { pictures } = clip, state = { ...copyOf(pictures[0]), half: 1, clock: 0, score: [0, 0], slowmo: 1, controlled: null, passOptions: [], aim: null, seven: null, stats: [{}, {}] };
  const scene = { ball: state.ball, players: state.players };
  let t = clip.start, i = 0;
  function show() {
    while (i < pictures.length - 2 && pictures[i + 1].t <= t) i++;
    const a = pictures[i], b = pictures[Math.min(i + 1, pictures.length - 1)], k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0, near = k < 0.5 ? a : b;
    state.phase = near.phase; state.phaseT = near.phaseT; state.possession = near.possession; state.passive = near.passive; state.shot = near.shot;
    Object.assign(scene.ball, near.ball);
    const flying = a.ball.owner === b.ball.owner && Math.abs(b.ball.x - a.ball.x) < 2;
    if (flying) for (const n of ['x', 'y', 'z']) scene.ball[n] = mix(a.ball[n], b.ball[n], k);
    for (let n = 0; n < scene.players.length; n++) {
      const p = a.players[n], q = b.players[n], to = scene.players[n];
      Object.assign(to, near.players[n]);
      for (const f of ['x', 'y', 'z', 'speed']) to[f] = mix(p[f], q[f], k);
      const turn = q.face - p.face;
      to.face = p.face + Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
      if (p.anim === q.anim && q.animT >= p.animT) to.animT = mix(p.animT, q.animT, k);
    }
  }
  show();
  return {
    clip, state,
    get done() { return t >= clip.end; },
    /** Moves on by real seconds. Returns the events that happened: 'shot' and 'goal'. */
    step(dt) {
      const before = t, slow = t > clip.shot - 0.12 && t < clip.goal + 0.12;
      t = Math.min(clip.end, t + dt * (slow ? REPLAY.slow : 1));
      show();
      const events = [];
      if (before < clip.shot && t >= clip.shot) events.push({ type: 'shot', team: clip.team, player: clip.player });
      if (before < clip.goal && t >= clip.goal) events.push(clip.event);
      return events;
    },
  };
}
