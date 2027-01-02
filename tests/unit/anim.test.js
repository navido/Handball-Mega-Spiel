import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ANKLE, B, FIGURE_SCALE, HAND, KNEE, makeFigure } from '../../src/view/figure.js';
import { animate, newMotion } from '../../src/view/anim.js';
import { COUNT, J, LIMITS, play } from '../../src/view/anim-pose.js';
import { CHEERS, cheerOf, styleOf } from '../../src/view/anim-style.js';
import { WINDUP } from '../../src/view/anim-throw.js';
import { TIME } from '../../src/sim/tuning.js';
import { HAIR_STYLES } from '../../src/shared/team.js';

const ANIMS = ['idle', 'run', 'dribble', 'pass', 'shoot', 'jumpshot', 'block', 'tackle', 'save', 'cheer', 'sad', 'sixseven'];
const kit = { shirt: '#2255cc', shorts: '#ffffff', accent: '#ffcc00', socks: '#2255cc', shoes: '#26304a', keeper: false, cell: 0 };
const material = new THREE.MeshBasicMaterial();
const figure = () => makeFigure({ skin: '#e0a679', hair: '#3a2414', hairStyle: 'short' }, kit, material);
const player = (o) => ({ id: 3, team: 0, anim: 'idle', animT: 0, y: 0, speed: 0, side: 0, ...o });
const around = (o) => ({ hasBall: false, defending: false, side: 0, vx: 0, vz: 0, face: 0, seven: false, sitting: false, keeper: false, asks: false, look: 0, lookUp: 0, sees: 0, goals: 0, star: false, joy: 0, tense: false, ...o });
const fig = figure(); // one is enough, animate() sets all joints
const pose = (m) => Array.from(m.cur);
const far = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);

function inside(m, name) {
  for (let i = 0; i < COUNT; i++) {
    assert.ok(Number.isFinite(m.cur[i]), `${name}: joint ${i} is ${m.cur[i]}`);
    assert.ok(m.cur[i] >= LIMITS[i][0] - 1e-5 && m.cur[i] <= LIMITS[i][1] + 1e-5, `${name}: joint ${i} is ${m.cur[i]}`);
  }
  for (const b of fig.bones) for (const v of [b.position.y, b.rotation.x, b.rotation.y, b.rotation.z]) assert.ok(Number.isFinite(v), name);
}

test('every pose stays finite and inside the limits of the joints', () => {
  for (const anim of ANIMS) for (const speed of [0, 0.5, 3, 8.2, 40]) for (const dt of [0.001, 1 / 60, 0.1]) for (let turn = 0; turn < 4; turn++) {
    const m = newMotion(), a = turn * Math.PI / 2 + 0.3, id = (turn * 5 + ANIMS.indexOf(anim)) % 14;
    for (let i = 0, t = 0; i < 40; i++, t += dt) {
      const c = around({ vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, hasBall: i % 20 < 10, defending: turn % 2 === 1, side: turn - 1, star: turn > 1, goals: turn, look: a, lookUp: 0.6, sees: 1, asks: turn === 2, seven: turn === 3 });
      animate(fig, m, player({ id, team: id > 6 ? 1 : 0, anim, animT: t, speed, y: Math.max(0, Math.sin(t * 6)) * 0.6 }), c, dt);
      inside(m, `${anim} ${speed} ${dt} ${turn}`);
    }
  }
});

test('the ball that decides whether a player is in the picture holds every pose', () => {
  const at = new THREE.Vector3(), { boundingSphere: ball, attributes } = fig.mesh.geometry; let most = 0;
  assert.equal(fig.mesh.frustumCulled, true); // players outside the picture cost nothing
  for (const anim of [...ANIMS, 'spinshot']) for (const side of [-1, 1]) for (const sitting of [false, true]) {
    const m = newMotion();
    for (let i = 0; i < 24; i++) {
      animate(fig, m, player({ anim, side, animT: i / 16, speed: 6, y: anim === 'save' ? 0.5 : 0 }), around({ side, sitting, keeper: anim === 'save', vx: 6 * side, hasBall: i % 2 === 0, star: true, joy: 1 }), 1 / 16);
      fig.mesh.updateMatrixWorld(true); fig.mesh.skeleton.update();
      for (let k = 0; k < attributes.position.count; k += 7) most = Math.max(most, fig.mesh.boneTransform(k, at).distanceTo(ball.center));
    }
  }
  assert.ok(most > 1 && most < ball.radius - 0.3, `${most} of ${ball.radius} m`);
});

test('no player has more than 3,100 triangles, because a frame draws everybody up to three times', () => {
  for (const hairStyle of HAIR_STYLES) for (const keeper of [false, true]) {
    const n = makeFigure({ hairStyle }, { ...kit, keeper }, material).mesh.geometry.index.count / 3; assert.ok(n > 2000 && n <= 3100, `${hairStyle}: ${n}`);
  }
});

test('broken numbers do not break the pose', () => {
  const m = newMotion();
  for (const bad of [NaN, undefined, Infinity]) {
    animate(fig, m, player({ id: bad, anim: 'cheer', animT: bad, y: bad, speed: bad }), around({ vx: bad, vz: bad, face: bad, look: bad, lookUp: bad, sees: bad, goals: bad }), 1 / 60);
    animate(fig, m, player({ anim: 'unknown', animT: bad, y: bad }), around({}), 1 / 60);
    inside(m, String(bad));
  }
});

test('a pause changes nothing', () => {
  const m = newMotion();
  for (let i = 0; i < 30; i++) animate(fig, m, player({ anim: 'run', animT: i / 60, speed: 5 }), around({ vz: 5 }), 1 / 60);
  const before = pose(m), phase = m.phase, turns = fig.bones.map((b) => b.rotation.x);
  for (const anim of ANIMS) animate(fig, m, player({ anim, animT: 0.2 }), around({ hasBall: true, vz: 1 }), 0);
  assert.deepEqual(pose(m), before);
  assert.equal(m.phase, phase);
  assert.deepEqual(fig.bones.map((b) => b.rotation.x), turns);
});

test('the first frame shows the pose at once', () => {
  const now = newMotion(), later = newMotion();
  animate(fig, now, player({ anim: 'block', animT: 0.3 }), around({}), 1 / 60);
  for (let i = 0; i < 60; i++) animate(fig, later, player({ anim: 'block', animT: 0.3 }), around({}), 1 / 60);
  assert.ok(now.cur[J.aRx] < -2.8);
  assert.ok(Math.abs(now.cur[J.aRx] - later.cur[J.aRx]) < 0.01);
});

test('time may jump back, as in a replay', () => {
  const m = newMotion();
  for (const t of [0.1, 0.2, 0.3, 0.4, 0.05, 0.06, 0.5, 0]) { animate(fig, m, player({ anim: 'jumpshot', animT: t, y: 0.3 }), around({ hasBall: t < 0.28 }), 1 / 60); inside(m, `jump to ${t}`); }
});

test('the wind-up has the same length as in the sim, and the hand is up and moves forward when the ball leaves', () => {
  assert.deepEqual(WINDUP, [TIME.windup, TIME.awayWindup]);
  for (const anim of ['shoot', 'jumpshot']) for (const team of [0, 1]) {
    const f = figure(), m = newMotion(), W = WINDUP[team], at = (time) => {
      f.mesh.updateMatrixWorld(true);
      return { time, hand: f.bones[B.foreR].localToWorld(HAND.clone()) };
    };
    let cocked, release, after;
    for (let i = 0; i <= Math.round((W + 0.15) * 60); i++) {
      const t = i / 60;
      animate(f, m, player({ id: team * 7 + 2, team, anim, animT: t, y: anim === 'jumpshot' ? 0.4 : 0 }), around({ hasBall: t < W }), 1 / 60);
      const h = at(t);
      if (t <= W * 0.65) cocked = h;
      if (t <= W + 1e-6) release = h;
      after = h;
    }
    const name = `${anim} of team ${team}`;
    assert.ok(release.hand.y > 1.5, `${name}: hand at ${release.hand.y}`);
    assert.ok(release.hand.z > cocked.hand.z + 0.12, `${name}: hand from ${cocked.hand.z} to ${release.hand.z}`);
    assert.ok(after.hand.y < release.hand.y - 0.25, `${name}: follow-through at ${after.hand.y}`);
  }
});

test('a foot on the floor stays where it is', () => {
  const dt = 1 / 120, foot = new THREE.Vector3();
  for (const id of [1, 9]) for (const [vx, vz] of [[0, 1.5], [0, 4], [0, 7], [0, -2.5], [2.5, 0], [-2.5, 0]]) {
    const f = figure(), m = newMotion(), last = [null, null], slips = [], speed = Math.hypot(vx, vz);
    for (let i = 0; i < 480; i++) {
      animate(f, m, player({ id, anim: 'run', animT: i * dt, speed }), around({ vx, vz }), dt);
      f.mesh.position.set(vx * i * dt, 0, vz * i * dt); f.mesh.updateMatrixWorld(true);
      [B.shinR, B.shinL].forEach((bone, k) => {
        f.bones[bone].localToWorld(foot.set(0, ANKLE - KNEE, 0));
        const down = foot.y < (ANKLE + 0.012) * FIGURE_SCALE, old = last[k];
        if (i > 240 && down && old) slips.push(Math.hypot(foot.x - old[0], foot.z - old[1]) / dt);
        last[k] = down ? [foot.x, foot.z] : null;
      });
    }
    slips.sort((a, b) => a - b);
    assert.ok(slips.length > 20, `${vx} ${vz}: only ${slips.length} pictures with a foot on the floor`);
    const middle = slips[slips.length >> 1];
    assert.ok(middle < speed * 0.3, `player ${id} ${vx} ${vz}: slides with ${middle} m/s`);
  }
});

test('a runner leans into the start and into the curve, and back when braking', () => {
  const run = (list) => { const m = newMotion(); let i = 0; for (const [vx, vz, n] of list) for (let k = 0; k < n; k++) animate(fig, m, player({ anim: 'run', animT: i++ / 60, speed: Math.hypot(vx, vz) }), around({ vx, vz }), 1 / 60); return m.cur; };
  assert.ok(run([[0, 0, 20], [0, 5, 8]])[J.rx] > 0.08);
  assert.ok(run([[0, 6, 60], [0, 1, 8]])[J.rx] < -0.05);
  assert.ok(run([[0, 5, 60], [3, 4, 8]])[J.rz] < -0.03); // to the own left = +x
  assert.ok(Math.abs(run([[0, 5, 120]])[J.rx]) < 0.02); // steady speed: upright
});

test('the knees bend after a jump', () => {
  const m = newMotion(), step = (y, i) => animate(fig, m, player({ anim: 'idle', animT: i / 60, y }), around({}), 1 / 60);
  for (let i = 0; i < 60; i++) step(0, i);
  const before = m.cur[J.kR];
  for (let i = 0; i < 24; i++) step(0.5 * Math.sin(i / 24 * Math.PI), i);
  let most = 0;
  for (let i = 0; i < 18; i++) { step(0, i); if (i > 5) most = Math.max(most, m.cur[J.kR]); }
  assert.ok(most > before + 0.25, `${before} -> ${most}`);
});

test('the head follows the ball, but not over the shoulder', () => {
  const look = (yaw, up, anim = 'idle') => { const m = newMotion(); for (let i = 0; i < 90; i++) animate(fig, m, player({ anim, animT: i / 60 }), around({ look: yaw, lookUp: up, sees: 1 }), 1 / 60); return m.cur; };
  assert.ok(look(0.8, 0)[J.hy] > 0.45); assert.ok(look(-0.8, 0)[J.hy] < -0.45);
  assert.ok(look(0, 0.5)[J.hx] < look(0, -0.3)[J.hx] - 0.3);
  assert.ok(Math.abs(look(3.1, 0)[J.hy]) < 0.3);
  assert.ok(Math.abs(look(0.8, 0, 'sixseven')[J.hy]) < 0.2); // this one looks into the camera
});

test('every player has an own style, always the same one', () => {
  const seen = new Set();
  for (let id = 0; id < 14; id++) {
    assert.equal(styleOf(id), styleOf(id)); seen.add(JSON.stringify(styleOf(id)));
    for (const v of Object.values(styleOf(id))) assert.ok(Number.isFinite(v));
  }
  assert.equal(seen.size, 14);
  assert.equal(new Set([0, 1, 2, 3, 4, 5, 6].map((id) => styleOf(id).idle)).size, 4);
  const at = (id) => { const m = newMotion(); for (let i = 0; i < 60; i++) animate(fig, m, player({ id, anim: 'run', animT: i / 60, speed: 5 }), around({ vz: 5 }), 1 / 60); return pose(m); };
  assert.deepEqual(at(2), at(2));
  assert.ok(far(at(2), at(3)) > 0.2);
});

test('celebrations differ between neighbours and from goal to goal, and look different', () => {
  for (let id = 0; id < 14; id++) for (let goals = 0; goals < 20; goals++) {
    assert.equal(cheerOf(id, goals), cheerOf(id, goals));
    assert.ok(cheerOf(id, goals) >= 0 && cheerOf(id, goals) < CHEERS.length);
    assert.notEqual(cheerOf(id, goals), cheerOf(id, goals + 1));
    if (id % 7) assert.notEqual(cheerOf(id, goals), cheerOf(id - 1, goals));
  }
  // the same player, so only the celebration differs
  const film = (goals, star = false) => { const m = newMotion(), all = []; for (let i = 0; i < 90; i++) { animate(fig, m, player({ anim: 'cheer', animT: i / 60 }), around({ goals, star }), 1 / 60); all.push(pose(m)); } return all; };
  const films = [0, 1, 2, 3, 4].map((g) => film(g)), gap = (a, b) => a.reduce((s, p, i) => s + far(p, b[i]), 0) / a.length;
  for (let a = 0; a < 5; a++) for (let b = 0; b < a; b++) assert.ok(gap(films[a], films[b]) > 0.5, `${a} and ${b}`);
  assert.ok(gap(film(1), film(1, true)) > 0.2); // the scorer
});

test('the bench reacts to a goal', () => {
  for (const id of [1, 2]) {
    const sit = (joy) => { const m = newMotion(); for (let i = 0; i < 40; i++) { animate(fig, m, player({ id, animT: i / 60 }), around({ sitting: true, joy }), 1 / 60); inside(m, 'bench'); } return pose(m); };
    assert.ok(far(sit(1), sit(0)) > 0.5); assert.ok(far(sit(-1), sit(0)) > 0.1);
  }
});

test('a curve goes through its rows and does not swing too far', () => {
  const rows = [[0, 0], [1, 1], [1.5, 1], [2, -2]], P = [0];
  for (const [t, v] of rows) { play(P, rows, [0], t); assert.ok(Math.abs(P[0] - v) < 1e-9); }
  for (let t = -1; t < 3; t += 0.05) { play(P, rows, [0], t); assert.ok(P[0] <= 1 + 1e-9 && P[0] >= -2 - 1e-9); }
});
