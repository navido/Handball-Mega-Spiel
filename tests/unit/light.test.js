import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { COUNTRIES } from '../../src/shared/world.js';
import { INTRO } from '../../src/shared/intro.js';
import { DARKEST, TOSS_DARK, FLOOR_LIGHT, HALL_LIGHT, house, lampsOf, stage } from '../../src/view/light.js';
import { WALL, scorer, wallCorners } from '../../src/view/wall.js';
import { dimmed, housed, painted, walled } from '../../src/view/paint.js';
import { FLASH, createFlashes, createShow, dimOf, lampColor, showLevel, sweepLevel, tossAim } from '../../src/view/show.js';

const TEAMS = [{ colors: { shirt: '#ff7a1a' } }, { colors: { shirt: '#1a6fd0' } }];
const SEATS = Array.from({ length: 300 }, (_, i) => [-15 + (i % 40), 1 + Math.floor(i / 40), -16 - Math.floor(i / 40), 0, 0.5]);
const dice = () => { let r = 11; return () => { r = (r * 16807) % 2147483647; return r / 2147483647; }; };

test('the hall light of every country is pale and bright, and the stands are darker than the court', () => {
  assert.deepEqual(Object.keys(HALL_LIGHT).sort(), COUNTRIES.map((c) => c.id).sort());
  for (const [id, l] of Object.entries(HALL_LIGHT)) {
    for (const k of ['sun', 'sky', 'ground']) assert.match(l[k], /^#[0-9a-f]{6}$/, `${id} ${k}`);
    for (const k of ['sun', 'sky']) for (const i of [1, 3, 5]) assert.ok(parseInt(l[k].slice(i, i + 2), 16) >= 0xb0, `${id} ${k}`);
    const court = l.fill + l.power * 0.8; // the lamp stands at an angle, see index.js
    assert.ok(court > 1.25 && court < 1.5, `${id}: court ${court}`);
    assert.ok(l.house >= 0.6 && l.house <= 0.85, `${id}: stands ${l.house}`);
  }
});

test('the light show starts inside the hall and stays dark until the coin toss', () => {
  for (const [open, night] of [[false, 0], [true, 0], [true, 1]]) {
    let most = 0, old = null;
    for (let t = -1; t <= INTRO.seconds + 1; t += 0.05) {
      const v = showLevel(t, open, night), dim = dimOf(v);
      assert.ok(dim >= DARKEST - 1e-9 && dim <= 1, `dim ${dim} at ${t}`);
      if (t < INTRO.inside - 0.01) assert.equal(v, 0, `level at ${t}`);
      // only the cut into a closed hall may be sudden
      if (old !== null && (open || t > INTRO.inside + 0.1)) assert.ok(Math.abs(v - old) < 0.1, `jump at ${t}`);
      old = v; most = Math.max(most, v);
    }
    assert.equal(old, most); // no playing light yet
    assert.equal(most > 0.9, !open);
    assert.ok(open ? most > 0.3 : true);
  }
  assert.equal(showLevel(-1), 0); assert.equal(showLevel(NaN), 0);
});

test('a goal lights the stands softly for about two seconds', () => {
  assert.equal(sweepLevel(-1), 0); assert.equal(sweepLevel(0), 0); assert.equal(sweepLevel(1), 1); assert.equal(sweepLevel(2.5), 0);
  for (const hex of ['#000000', '#ffffff', '#1a6fd0', '#ff7a1a']) { const c = lampColor(hex); assert.ok(Math.abs(Math.max(c.x, c.y, c.z) - 1) < 1e-9 && Math.min(c.x, c.y, c.z) >= 0, hex); }
});

test('camera flashes never flicker in one place and are few in the whole hall', () => {
  const f = createFlashes(dice()), all = []; f.setSeats(SEATS);
  for (let i = 0; i < 60 * 20; i++) {
    const clock = i / 60, k = f.update(clock, 1 / 60, 500);
    if (k >= 0) all.push([f.data[k * 4], f.data[k * 4 + 2], clock]);
  }
  assert.ok(all.length > 40, `${all.length} flashes`);
  for (const [x, z, t] of all) {
    assert.ok(all.filter((q) => q[2] >= t && q[2] < t + 1).length <= FLASH.rate + 2);
    assert.ok(all.filter((q) => q[2] >= t && q[2] < t + 1 && Math.hypot(q[0] - x, q[1] - z) < 1.5).length <= 3);
  }
  assert.equal(f.update(30, 1, 0), -1);
  const empty = createFlashes(); empty.setSeats([]); assert.equal(empty.update(1, 1, 9), -1);
});

test('the show draws nothing while nothing happens, and nothing with reduced motion', () => {
  const scene = new THREE.Scene(), show = createShow(scene), drawn = () => scene.children.filter((m) => m.visible).length;
  show.setHall({ open: false, mood: {}, seats: SEATS, heightAt: (d) => (d < 0 ? 0 : 1 + d * 0.6) }); show.setTeams(TEAMS);
  const triangles = scene.children.reduce((n, m) => n + m.geometry.index.count / 3 * (m.geometry.instanceCount < 1e6 ? m.geometry.instanceCount : 1), 0);
  assert.ok(scene.children.length <= 4 && triangles < 3000, `${scene.children.length} calls, ${triangles} triangles`);
  for (const m of scene.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  show.update(0.05, -1, true, false); assert.equal(drawn(), 0); assert.equal(show.dim, 1);
  show.event({ type: 'goal', team: 0 }); show.update(0.3, -1, true, false); assert.equal(drawn(), 2);
  for (let i = 0; i < 40; i++) show.update(0.1, -1, true, false);
  assert.equal(drawn(), 0);
  show.event({ type: 'goal', team: 1 }); show.update(0.1, INTRO.inside + 0.5, true, true); assert.equal(drawn(), 0); assert.equal(show.dim, 1);
  // a tap in the dark: the light comes back quickly, but not at once
  show.update(0.1, INTRO.inside + 0.5, true, false); assert.ok(show.dim < 0.5);
  show.update(0.1, -1, true, false); assert.ok(show.dim < 0.6);
  for (let i = 0; i < 8; i++) show.update(0.1, -1, true, false);
  assert.equal(show.dim, 1);
});

test('during the coin toss only the spotlights are on, also with reduced motion, and then the light comes back', () => {
  const scene = new THREE.Scene(), show = createShow(scene), toss = { scene: 0, t: 4, winner: null, z: 0, flash: false }, drawn = () => scene.children.filter((m) => m.visible).length;
  show.setHall({ open: true, mood: {}, seats: SEATS, heightAt: (d) => (d < 0 ? 0 : 1 + d * 0.6) }); show.setTeams(TEAMS);
  show.update(0.1, -1, true, false, toss); assert.ok(Math.abs(show.dim - TOSS_DARK) < 1e-9); assert.ok(drawn() >= 2);
  show.update(0.1, -1, true, false); assert.ok(show.dim < 0.5, 'not at once');
  for (let i = 0; i < 12; i++) show.update(0.1, -1, true, false);
  assert.equal(show.dim, 1); assert.equal(show.dark, 0);
  show.update(0.1, -1, true, true, toss); assert.ok(show.dim < 0.1); assert.equal(drawn(), 2); // beams and pools, no flashes
  show.update(0.1, -1, false, false, toss); assert.ok(scene.children[0].visible, 'the spot on the floor also in low quality');
  for (let scene1 = 0; scene1 < 3; scene1++) for (const winner of [null, 0, 1]) for (let i = 0; i < 6; i++) {
    const [x, z, r] = tossAim(i, { scene: scene1, t: 3, winner, z: winner === null ? 0 : winner ? 1.4 : -1.4 });
    assert.ok(Math.hypot(x, z) < 2 && r > 1, `spot ${i} misses the centre`);
  }
});

test('stands, walls and lamps share the light of the hall, buildings outside do not', () => {
  const compile = (paint, kind) => {
    const s = { uniforms: {}, vertexShader: THREE.ShaderLib[kind].vertexShader, fragmentShader: THREE.ShaderLib[kind].fragmentShader };
    paint(kind === 'basic' ? new THREE.MeshBasicMaterial() : new THREE.MeshLambertMaterial()).onBeforeCompile(s);
    return s;
  };
  for (const paint of [housed, walled]) { const s = compile(paint, 'lambert'); assert.equal(s.uniforms.uHouse, house.uHouse); assert.match(s.fragmentShader, /outgoingLight[^;]*uHouse/); }
  const lamp = compile(dimmed, 'basic'); assert.equal(lamp.uniforms.uDim, stage.uDim); assert.match(lamp.fragmentShader, /1\.00 \* uDim/);
  assert.doesNotMatch(compile(painted, 'lambert').fragmentShader, /uHouse/);
});

test('the floor of every country has its own light: bright in the middle, more colour at the edge', () => {
  assert.deepEqual(Object.keys(FLOOR_LIGHT).sort(), COUNTRIES.map((c) => c.id).sort());
  const lum = (hex) => [0.3, 0.59, 0.11].reduce((a, w, i) => a + w * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255, 0), looks = new Set();
  for (const [id, l] of Object.entries(FLOOR_LIGHT)) {
    assert.ok(lum(l.tint) > 0.8, `${id}: the middle is too dark to see the game well`);
    assert.ok(lum(l.edge) > 0.45 && lum(l.edge) < lum(l.tint) - 0.1, `${id}: edge`);
    assert.ok(l.streak > 0 && l.streak <= 1 && l.flood > 0 && l.flood <= 0.5, id);
    looks.add(l.edge + l.lamp);
  }
  assert.equal(looks.size, COUNTRIES.length);
  for (const open of [true, false]) { const lamps = lampsOf(open); assert.equal(lamps.length, 4); for (const [, y] of lamps) assert.ok(y > 10); } // the shader has room for four
});

test('the video walls face the court and celebrate only real goals', () => {
  assert.equal(scorer([3, 2], [4, 2]), 0); assert.equal(scorer([3, 2], [3, 3]), 1);
  assert.equal(scorer([3, 2], [0, 0]), null); assert.equal(scorer([0, 0], [12, 10]), null); assert.equal(scorer(null, [1, 0]), null);
  for (const side of [-1, 1]) {
    const [a, b, , d] = wallCorners(side).map((p) => new THREE.Vector3(...p)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = 0;
    assert.ok(n.dot(mid.clone().negate().normalize()) > 0.8, 'the front looks at the middle of the court');
    assert.ok(Math.abs(a.distanceTo(b) - WALL.wide) < 1e-9 && a.x > 20 && Math.abs(a.z) > 10);
  }
});
