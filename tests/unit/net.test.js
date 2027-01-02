import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack } from '../../src/net/code.js';
import * as snap from '../../src/net/snapshot.js';
import { mirrorCommand, mirrorEvent, mirrorState } from '../../src/net/mirror.js';
import { cleanEvent, guestMatch, hostMatch } from '../../src/net/remote.js';
import { cleanTeam, defaultTeam, dressTeams, rivalTeam } from '../../src/shared/team.js';
import { tooClose } from '../../src/shared/color.js';
import { STEP } from '../../src/shared/constants.js';
import { createMatch } from '../../src/sim/index.js';
import { createBot, playDuel, teams } from './sim-bots.js';

const FP = Array.from({ length: 32 }, (_, i) => (i + 16).toString(16).toUpperCase()).join(':');
const SDP = ['v=0', 'a=candidate:1 1 udp 2122260223 192.168.1.23 54321 typ host', 'a=candidate:2 1 udp 2122260223 1b2c3d4e-1111-2222-3333-444455556666.local 5000 typ host', 'a=candidate:3 1 tcp 1518280447 192.168.1.23 9 typ host tcptype active',
  'a=ice-ufrag:abCD', 'a=ice-pwd:abcdefghijklmnopqrstuvwx', `a=fingerprint:sha-256 ${FP}`, ''].join('\r\n');

test('a code holds everything and is short', () => {
  const code = pack('offer', SDP), sdp = unpack('offer', code);
  assert.ok(code.length < 220);
  for (const part of [/192\.168\.1\.23 54321/, /\.local 5000/, /a=setup:actpass/]) assert.match(sdp, part);
  assert.ok(sdp.includes(FP)); assert.doesNotMatch(sdp, /tcp /);
  assert.equal(unpack('offer', `https://example.org/game/#${code}`), sdp); // from the camera app
});

test('wrong or evil codes are refused, also those of another game', () => {
  const code = pack('offer', SDP);
  const bad = ['', null, 'hello', unpack('offer', code), code.replace('H1O', 'H1A'), code.replace('H1O', 'R1O'), code.replace('abCD', 'ab\r\na=x'), code.replace('54321', '99999'), code.replace('192.168.1.23', 'evil.example.org'), `${code}~x`, code + '1'.repeat(700)];
  for (const b of bad) assert.equal(unpack('offer', b), null, String(b).slice(0, 40));
});

const wire = (v) => JSON.parse(JSON.stringify(v));

test('the mirror shows the match from the other side, and twice is the match itself', () => {
  playDuel({ seed: 4, halfSeconds: 20, onStep({ state: s }) {
    const v = mirrorState(s);
    assert.deepEqual(wire(mirrorState(v)), wire(s));
    v.players.forEach((p, i) => { assert.equal(p.id, i); assert.equal(p.team, i < 7 ? 0 : 1); assert.equal(p.name, s.players[(i + 7) % 14].name); });
    assert.equal(v.score[0], s.score[1]);
    if (s.ball.owner !== null) assert.equal(v.players[v.ball.owner].name, s.players[s.ball.owner].name);
  } });
  assert.deepEqual(mirrorEvent({ type: 'goal', team: 0, player: 3, score: [2, 1] }), { type: 'goal', team: 1, player: 10, score: [1, 2] });
  assert.deepEqual(mirrorEvent({ type: 'bounce', player: undefined }), { type: 'bounce', player: undefined });
});

test('only known commands with clean numbers get through', () => {
  assert.deepEqual(mirrorCommand({ type: 'move', x: 1, z: 0.5, more: 1 }), { type: 'move', x: -1, z: 0.5 });
  assert.deepEqual(mirrorCommand({ type: 'pass', to: 3 }), { type: 'pass', to: 10 });
  assert.deepEqual(mirrorCommand({ type: 'defend', target: null }), { type: 'defend', target: null });
  assert.deepEqual(mirrorCommand({ type: 'aim', z: null }), { type: 'aim', z: null, h: 0 });
  for (const bad of [null, 5, {}, { type: 'resume' }, { type: 'pass', to: '__proto__' }, { type: 'pass', to: 99 }]) assert.equal(mirrorCommand(bad), null);
  assert.deepEqual(mirrorCommand({ type: 'move', x: 'a', z: NaN }), { type: 'move', x: -0, z: 0 });
});

test('a snapshot brings the whole picture to the other phone', () => {
  let n = 0;
  const seen = new Set();
  for (const seed of [1, 2, 3]) playDuel({ seed, halfSeconds: 60, onStep({ state: s }) {
    if (++n % 7) return;
    const d = wire(snap.pack(mirrorState(s), n, n / 60)), v = snap.unpack(d, [teams[1], teams[0]]), want = mirrorState(s);
    assert.ok(v, `step ${n}`); assert.ok(JSON.stringify(d).length < 1200);
    for (const k of ['phase', 'half', 'score', 'possession', 'passive', 'controlled', 'fire', 'stats', 'duel']) assert.deepEqual(v[k], want[k], k);
    for (const k of ['owner', 'mode', 'target', 'fire']) assert.equal(v.ball[k], want.ball[k], k);
    assert.deepEqual([!!v.aim, !!v.shot, v.seven], [!!want.aim, !!want.shot, want.seven]);
    assert.deepEqual(v.passOptions.map((o) => o.id), want.passOptions.map((o) => o.id));
    v.players.forEach((p, i) => { const q = want.players[i]; assert.ok(Math.abs(p.x - q.x) < 0.01); for (const k of ['anim', 'bench', 'side', 'nr', 'name', 'role', 'team']) assert.equal(p[k], q[k], k); });
    seen.add(s.phase);
  } });
  for (const p of ['kickoff', 'play', 'goal']) assert.ok(seen.has(p), p);
});

test('a broken snapshot is ignored', () => {
  const d = snap.pack(mirrorState(createMatch({ teams, duel: true }).state), 1, 0);
  assert.ok(snap.unpack(d, teams));
  for (const bad of [null, {}, { ...d, p: d.p.slice(1) }, { ...d, m: d.m.map(String) }, { ...d, b: 'x' }, { ...d, a: [1] }, { ...d, o: 5 }, { ...d, n: 'a' }, { ...d, at: null }, { ...d, b: d.b.map((v, i) => (i === 3 ? 1e308 : v)) }]) assert.equal(snap.unpack(bad, teams), null);
  assert.equal(snap.unpack({ ...d, b: d.b.map((v, i) => (i === 6 ? 99 : v)) }, teams).ball.owner, null);
});

test('events of the other phone are checked', () => {
  assert.deepEqual(cleanEvent({ type: 'goal', team: 1, player: 9, score: [1, 2], evil: '<b>' }), { type: 'goal', team: 1, player: 9, score: [1, 2] });
  for (const bad of [null, 'goal', { type: 'champion' }, { type: 'goal', team: 1 }, { type: 'goal', team: 7, player: 1, score: [0, 1] }]) assert.equal(cleanEvent(bad), null);
  assert.deepEqual(cleanEvent({ type: 'steal', player: 99 }), { type: 'steal' });
});

// Two matches with a slow network between them: every message needs 40 ms, and every fifth picture is lost.
function connect(seed, halfSeconds = 25) {
  let now = 0, lost = 0;
  const post = [], wait = (to, data) => post.push({ at: now + 0.04, to, data: wire(data) });
  const hostLink = { counter: { n: 0 }, send: (d) => wait('guest', d), sendFast: (d) => { if (++lost % 5) wait('guest', d); } };
  const guestLink = { counter: { n: 0 }, send: (d) => wait('host', d) };
  const sim = createMatch({ seed, teams, duel: true, halfSeconds }), host = hostMatch(sim, hostLink);
  const guest = guestMatch(wire(host.snapshot()), [teams[1], teams[0]], guestLink);
  let rest = 0;
  return {
    sim, host, guest, guestLink,
    frame(dt, live = true) {
      now += dt;
      while (post.length && post[0].at <= now) { const m = post.shift(); if (m.to === 'host') host.remote(m.data.c, live); else guest.receive(m.data); }
      rest += dt * host.state.slowmo;
      while (rest >= STEP && !['halftime', 'end'].includes(host.state.phase)) { rest -= STEP; host.step(STEP); host.drainEvents(); }
      host.tick(dt); guest.step(dt);
    },
  };
}

test('the guest sees a smooth match, reaches the break and can play', () => {
  const c = connect(5), seen = { ...c.guest.state }, bot = createBot({ state: seen, command: (cmd) => c.guest.command(cmd) }, 'good', 7), own = createBot(c.host, 'average', 5);
  let before = null, jumps = 0, frames = 0;
  const kinds = new Set();
  for (; frames < 60 * 120 && c.guest.state.phase !== 'halftime'; frames++) {
    if (c.host.state.phase !== 'halftime') own(1 / 60);
    bot(1 / 60);
    c.frame(1 / 60);
    Object.assign(seen, c.guest.state);
    for (const e of c.guest.drainEvents()) kinds.add(e.type);
    const now = c.guest.state.players.map((p) => [p.x, p.z]);
    if (before) for (let i = 0; i < 14; i++) if (Math.hypot(now[i][0] - before[i][0], now[i][1] - before[i][1]) > 0.35) jumps++;
    before = now;
  }
  assert.equal(c.guest.state.phase, 'halftime');
  assert.deepEqual(c.guest.state.score, [...c.host.state.score].reverse());
  assert.ok(jumps < 5, `${jumps} jumps in ${frames} frames`);
  assert.ok(kinds.has('pass') && kinds.has('halftime'));
  assert.ok(c.host.state.stats[1].shots > 0, 'the commands of the guest arrive');
  // the second half starts with a picture of its own, and an old one cannot bring the break back
  const old = c.host.snapshot();
  c.host.command({ type: 'resume' });
  assert.equal(c.guest.set(c.host.snapshot()), true);
  c.guest.receive(wire(old));
  c.guest.step(1 / 60);
  assert.deepEqual([c.guest.state.phase, c.guest.state.half], ['kickoff', 2]);
});

test('both phones show the same clock, also after a goal while it is slow', () => {
  const slow = [], off = [];
  for (let seed = 1; seed <= 3; seed++) {
    const c = connect(seed, 40), bots = [createBot(c.host, 'good', seed), createBot({ get state() { return c.guest.state; }, command: () => false }, 'idle', 1)];
    let old = null, mark = null; // mark = one second in the middle of the joy
    for (let i = 0; i < 60 * 150 && c.guest.state.phase !== 'halftime'; i++) {
      if (c.host.state.phase !== 'halftime') bots[0](1 / 60);
      c.frame(1 / 60);
      const { clock, phase, phaseT } = c.guest.state;
      if (c.host.state.phase !== 'halftime') off.push(clock - c.host.state.clock);
      if (old) assert.ok(clock <= old.clock + 1e-9, 'it never goes back');
      if (!mark && phase === 'goal' && phaseT > 1 && clock > 2) mark = { clock, until: i + 60 };
      if (mark?.until === i) { slow.push(mark.clock - clock); mark = null; }
      old = { clock };
    }
  }
  assert.ok(Math.max(...off.map(Math.abs)) < 0.25, `${Math.max(...off.map(Math.abs))} s apart`);
  assert.ok(slow.length > 2);
  for (const s of slow) assert.ok(Math.abs(s - 0.5) < 0.05, `${s} s in a second`);
});

test('a lifted thumb arrives although the match has stopped, but nothing else does', () => {
  const c = connect(2);
  for (let i = 0; i < 300; i++) c.frame(1 / 60);
  c.guest.command({ type: 'move', x: 0, z: 1 });
  const sent = [];
  c.guestLink.send = (d) => sent.push(d);
  c.guest.command({ type: 'move', x: 0, z: 0 });
  assert.deepEqual(sent.map((d) => d.c), [{ type: 'move', x: 0, z: 0 }]);
  const got = [];
  const host = hostMatch({ ...c.sim, command: (cmd, team) => got.push([cmd.type, team]) }, { counter: { n: 0 } });
  for (const type of ['move', 'aim', 'shoot', 'defend']) host.remote({ type }, false);
  assert.deepEqual(got, [['move', 1], ['aim', 1]]);
});

test('the team of the other child always looks different, also when both have the same one', () => {
  const mine = defaultTeam(), [home, away] = dressTeams(mine, rivalTeam(mine, mine.name));
  assert.notEqual(home.name, away.name); assert.notEqual(home.short, away.short);
  for (const shirt of ['orange', 'red', 'white', 'navy', 'yellow', 'purple']) for (const accent of ['white', 'navy', 'orange', 'yellow']) {
    const t = cleanTeam({ ...mine, kit: { ...mine.kit, shirt, accent } }), [h, a] = dressTeams(t, rivalTeam(t, 'x'));
    assert.equal(tooClose(h.colors.shirt, a.colors.shirt), false, `${shirt} ${accent}`);
    assert.equal(new Set([h.colors.shirt, a.colors.shirt, h.colors.keeper, a.colors.keeper]).size, 4);
  }
  for (const bad of [null, 5, { name: '<img>', players: 3 }]) assert.equal(rivalTeam(bad, 'x').players.length, 7);
});
