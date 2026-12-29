// Two forms of the same match. Both look like the match of the sim, so main.js can treat them alike.
//   hostMatch   the phone that has invited: runs the sim and sends pictures and events
//   guestMatch  the other phone: shows the pictures a moment later and sends its commands
// link = { send(data), sendFast(data), counter: { n } }, see duel.js. n = number of the last picture. It counts on over all
// matches of a connection, so late pictures of an old match are ignored.
import { mirrorCommand, mirrorEvent, mirrorState } from './mirror.js';
import { between, pack, unpack } from './snapshot.js';

const EVERY = 1 / 30; // seconds between two pictures
const DELAY = 0.07; // the guest is this far behind, so there is nearly always a next picture to move towards
const KEEP = 12;

export function hostMatch(match, link) {
  let at = 0, wait = 0, over = null;
  const snapshot = () => pack(mirrorState(match.state), ++link.counter.n, at);
  return {
    get state() { return match.state; },
    snapshot,
    step(dt) {
      match.step(dt);
      // The last picture before a break must arrive.
      const now = match.state.phase, end = now === 'halftime' || now === 'end' ? now : null;
      if (end && end !== over) link.send(snapshot());
      over = end;
    },
    command: (cmd) => match.command(cmd),
    // live = false: the match has stopped. Then only a lifted thumb still counts.
    remote(data, live) {
      const cmd = mirrorCommand(data);
      if (cmd && (live || cmd.type === 'move' || cmd.type === 'aim')) match.command(cmd, 1);
    },
    // every frame, with real seconds
    tick(real) {
      at += real; wait += real;
      if (wait < EVERY) return;
      wait %= EVERY;
      link.sendFast(snapshot());
    },
    drainEvents() {
      const list = match.drainEvents();
      if (list.length) link.send({ t: 'e', l: list.map(mirrorEvent) });
      return list;
    },
  };
}

const TYPES = new Set(['whistle', 'kickoff', 'pass', 'catch', 'intercept', 'steal', 'shot', 'save', 'post', 'miss', 'block', 'goal', 'foul', 'suspension', 'seven', 'stop', 'passive', 'fire', 'halftime', 'end', 'bounce']);
const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
// Everything from the other phone is checked. null = unknown event
export function cleanEvent(e) {
  if (!e || !TYPES.has(e.type)) return null;
  const out = { type: e.type };
  if (whole(e.team, 1)) out.team = e.team;
  for (const k of ['player', 'to']) if (whole(e[k], 13)) out[k] = e[k];
  if (Array.isArray(e.score) && e.score.length === 2 && e.score.every((v) => whole(v, 999))) out.score = [...e.score];
  if (e.fire === true) out.fire = true;
  if (e.type === 'goal' && !(out.score && 'team' in out && 'player' in out)) return null;
  return out;
}

export function guestMatch(first, teams, link) {
  let list = [], state = null, events = [], playT = 0, since = 0;
  const thumb = { move: null, aim: null }; // sent once per frame, not for every movement of a finger
  const flush = () => { for (const k of ['move', 'aim']) if (thumb[k]) { link.send({ t: 'c', c: thumb[k] }); thumb[k] = null; } };
  const set = (d) => {
    const s = unpack(d, teams);
    if (!s || d.n <= link.counter.n) return false;
    link.counter.n = d.n;
    list = [{ at: d.at, s }]; state = s; playT = d.at; since = 0;
    return true;
  };
  const match = {
    get state() { return state; },
    set, // starts again with this picture
    receive(d) {
      if (d.t === 'e') {
        if (Array.isArray(d.l)) for (const e of d.l.slice(0, 40)) { const c = cleanEvent(e); if (c) events.push(c); }
        return;
      }
      if (!(d.n > link.counter.n)) return;
      const s = unpack(d, teams);
      if (!s || d.at < list[list.length - 1].at) return;
      link.counter.n = d.n;
      list.push({ at: d.at, s }); since = 0;
      if (list.length > KEEP) list.shift();
    },
    // dt = real seconds. The slow motion is already in the pictures.
    step(dt) {
      flush();
      since += dt;
      const newest = list[list.length - 1].at, goal = newest + since - DELAY;
      playT += dt;
      // Softly back to the right distance. After a long gap at once.
      playT += Math.abs(goal - playT) > 0.4 ? goal - playT : (goal - playT) * Math.min(1, dt * 4);
      playT = Math.max(list[0].at, Math.min(newest, playT));
      while (list.length > 1 && list[1].at <= playT) list.shift();
      const [a, b] = list;
      state = b ? between(a.s, b.s, (playT - a.at) / (b.at - a.at || 1), b.at - a.at) : a.s;
    },
    // The answer of the sim would come too late, so this says what will most likely happen.
    command(cmd) {
      const { phase, possession, shot, ball, seven } = state, mine = possession === 0;
      if (cmd.type === 'move' || cmd.type === 'aim') {
        thumb[cmd.type] = cmd;
        const off = cmd.type === 'aim' ? cmd.z === null : !cmd.x && !cmd.z;
        if (off) flush(); // a lifted thumb counts at once, also when the match stops now
        return !off;
      }
      flush();
      link.send({ t: 'c', c: cmd });
      if (cmd.type === 'save') return !mine && (!!shot || phase === 'seven' || (phase === 'play' && ball.x < -7.5 && ball.mode !== 'loose'));
      if (cmd.type === 'shoot') return mine && (phase === 'play' || !!seven?.ready);
      return phase === 'play' && mine === (cmd.type === 'pass');
    },
    drainEvents() { const e = events; events = []; return e; },
  };
  return set(first) ? match : null;
}
