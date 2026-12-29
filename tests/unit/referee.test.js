import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SHIRTS, createReferees, refereeShirt } from '../../src/view/referee.js';
import { PALETTE, cleanTeam, dressTeams } from '../../src/shared/team.js';
import { TEAMS } from '../../src/shared/teams.js';
import { colorDistance } from '../../src/shared/color.js';
import { createRecorder } from '../../src/shared/replay.js';
import { B, makeFigure } from '../../src/view/figure.js';
import { animate, newMotion } from '../../src/view/anim.js';
import { playMatch } from './sim-bots.js';

const scene = (o = {}) => ({ phase: 'play', possession: 0, passive: false, players: [], ball: { x: 10, y: 1, z: 0 }, ...o });
const run = (r, s, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) r.step(s, 1 / 60); };

test('one referee stands beside the goal, the other one follows the play, and they change over', () => {
  const r = createReferees(), s = scene(), [a, b] = r.list;
  r.step(s, 1 / 60);
  assert.ok(b.x > 20 && Math.abs(b.z) > 3, 'behind the goal line, not in the goal');
  assert.ok(a.x > 3 && a.x < 10 && a.z * b.z < 0, 'diagonal');
  s.possession = 1; s.ball.x = -10;
  run(r, s, 9);
  assert.ok(a.x < -20 && b.x < -3 && b.x > -10 && a.z * b.z < 0);
});

test('signals: foul, seven, goal, and the more important one wins', () => {
  const r = createReferees(), s = scene(), [court, line] = r.list;
  r.step(s, 1 / 60);
  r.event({ type: 'whistle' }, s); r.event({ type: 'foul' }, s);
  assert.deepEqual([court.anim, line.anim], ['freethrow', 'idle']);
  r.event({ type: 'suspension' }, s); r.event({ type: 'seven' }, s);
  assert.deepEqual([court.anim, line.anim], ['armup', 'seven']);
  run(r, s, 3);
  assert.deepEqual([court.anim, line.anim], ['idle', 'idle']);
  r.event({ type: 'goal' }, s);
  assert.deepEqual([court.anim, line.anim], ['armup', 'armup']);
});

test('passive play: both arms stay up until it is over', () => {
  const r = createReferees(), s = scene({ passive: true });
  run(r, s, 5);
  assert.ok(r.list.every((p) => p.anim === 'passive'));
  s.passive = false; run(r, s, 0.1);
  assert.ok(r.list.every((p) => p.anim === 'idle'));
});

test('the raised hand is above the head, the whistle is at the mouth', () => {
  const kit = { shirt: '#1c1e26', shorts: '#1c1e26', accent: '#ffffff', socks: '#1c1e26', shoes: '#ffffff', cell: 14, referee: true };
  const f = makeFigure({ skin: '#e0a679', hair: '#3a2414', hairStyle: 'short' }, kit, new THREE.MeshBasicMaterial());
  const hands = (anim, vx = 0) => {
    const m = newMotion();
    for (let i = 0; i < 60; i++) animate(f, m, { id: 14, anim, animT: i / 60, speed: vx, y: 0 }, { side: 0, vx, vz: 0, face: 0, look: 0, lookUp: 0, sees: 0 }, 1 / 60);
    f.mesh.updateMatrixWorld(true);
    const at = (bone, y) => f.bones[bone].localToWorld(new THREE.Vector3(0, y, 0));
    return { left: at(B.foreL, -0.3), right: at(B.foreR, -0.33), mouth: f.bones[B.head].localToWorld(new THREE.Vector3(0, 0.175, 0.25)), top: f.bones[B.head].localToWorld(new THREE.Vector3(0, 0.45, 0)).y };
  };
  for (const [anim, v] of [['passive', 0], ['passive', 5], ['armup', 0]]) { const h = hands(anim, v); assert.ok(h.left.y > h.top - 0.15, `${anim} ${h.left.y} ${h.top}`); }
  for (const anim of ['whistle', 'armup', 'seven', 'freethrow']) { const h = hands(anim); assert.ok(h.right.distanceTo(h.mouth) < 0.2, `${anim} ${h.right.distanceTo(h.mouth)}`); }
  assert.ok(hands('passive').right.y < 1.2, 'no whistle for passive play');
  assert.ok(hands('freethrow').left.x > 0.6);
});

test('in whole matches the referees never touch a player, never jump and never tremble', () => {
  let turns = 0, minutes = 0, near = 9;
  for (let seed = 1; seed <= 6; seed++) {
    const r = createReferees(), way = [0, 0];
    playMatch({ seed, skill: seed % 2 ? 'average' : 'runner', onStep: ({ state }, events) => {
      for (const e of events) r.event(e, state);
      const old = r.list.map((p) => [p.x, p.z]), first = old[0][0] === 0;
      r.step(state, 1 / 60); minutes += 1 / 3600;
      r.list.forEach((p, i) => {
        assert.ok(Number.isFinite(p.x + p.z + p.face) && Math.abs(p.x) < 22 && Math.abs(p.z) < 11);
        assert.ok(Math.abs(p.x) > 20 || Math.abs(p.z) > 10, 'outside the court');
        if (first) return;
        const dx = p.x - old[i][0], dz = p.z - old[i][1];
        assert.ok(Math.hypot(dx, dz) < 0.13, 'no jumps');
        const dir = Math.abs(dx) > 1e-4 ? Math.sign(dx) : way[i]; // how often somebody turns round
        if (way[i] && dir !== way[i]) turns++;
        way[i] = dir;
        for (const q of state.players) if (!q.bench && q.out === 0 && Math.abs(q.z) <= 9.71) near = Math.min(near, Math.hypot(q.x - p.x, q.z - p.z));
      });
    } });
  }
  console.log(`# the referees turn round ${(turns / minutes).toFixed(1)} times a minute, nearest player ${near.toFixed(2)} m`);
  assert.ok(near > 0.5);
  assert.ok(turns / minutes < 30);
});

test('the shirt of the referees differs from everybody on the court', () => {
  const team = cleanTeam(null);
  for (const shirt of Object.keys(PALETTE)) for (const [id, other] of Object.entries(TEAMS)) {
    if (id === 'blitz') continue;
    const teams = dressTeams({ ...team, kit: { ...team.kit, shirt } }, other), c = refereeShirt(teams);
    assert.ok(SHIRTS.includes(c));
    for (const t of teams) for (const k of ['shirt', 'keeper']) assert.ok(colorDistance(c, t.colors[k]) >= 200, `${shirt} ${id} ${k} ${c}`);
  }
});

test('the goal replay remembers passive play', () => {
  const rec = createRecorder();
  let clip = null;
  playMatch({ seed: 2, onStep: ({ state }, events) => { clip = clip || rec.step({ ...state, passive: true }, events); } });
  assert.ok(clip.pictures.every((p) => p.passive === true));
});
