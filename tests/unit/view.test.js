import test from 'node:test';
import assert from 'node:assert/strict';
import { isSitting } from '../../src/view/bench.js';
import { BOARDS, SIGNS } from '../../src/view/boards.js';
import { Builder } from '../../src/view/geo.js';
import { HALLS } from '../../src/view/halls.js';
import { makeNoise } from '../../src/view/noise.js';
import * as THREE from 'three';
import { MIRRORED, createMirror } from '../../src/view/mirror.js';
import { lightOf } from '../../src/view/light.js';

test('a suspended player sits only at the side line', () => {
  assert.equal(isSitting({ out: 18, z: 3 }), false); // still running off the court
  assert.equal(isSitting({ out: 12, z: 11 }), true);
  assert.equal(isSitting({ out: 0, z: 11 }), false); // coming back
  assert.equal(isSitting({ out: 0, bench: true, z: 11 }), true); // substitute
});

test('painted shade changes only the shapes added after the given place', () => {
  const b = new Builder({ gloss: true });
  b.box(1, 1, 1, { color: '#ffffff' });
  const from = b.size; b.shiny = 0.5;
  b.box(1, 1, 1, { color: '#ffffff' });
  b.tint((x, y) => (y < 0 ? 0.5 : 1), from);
  const g = b.build(), color = g.attributes.color, y = g.attributes.position;
  for (let i = 0; i < color.count; i++) assert.equal(color.getX(i), i >= from && y.getY(i) < 0 ? 0.5 : 1);
  assert.equal(g.attributes.gloss.count, color.count);
  assert.deepEqual([g.attributes.gloss.getX(0), g.attributes.gloss.getX(from)], [0, 0.5]);
});

test('the light of every country is pale, so shirts keep their colours', () => {
  for (const [id, look] of Object.entries(HALLS)) {
    const l = lightOf(look);
    for (const k of ['sky', 'ground', 'sun', 'haze']) assert.match(l[k], /^#[0-9a-f]{6}$/, `${id} ${k}`);
    for (const k of ['sky', 'sun']) for (const i of [1, 3, 5]) assert.ok(parseInt(l[k].slice(i, i + 2), 16) >= 0xb0, `${id} ${k}`);
  }
});

test('the noise repeats without a seam and uses the whole range', () => {
  const n = 64, d = makeNoise(n), at = (x, y, c) => d[((y % n) * n + (x % n)) * 4 + c];
  assert.deepEqual(d, makeNoise(n));
  let inside = 0, seam = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const step = Math.max(Math.abs(at(x, y, 0) - at(x + 1, y, 0)), Math.abs(at(y, x, 0) - at(y, x + 1, 0)));
    if (x === n - 1) seam = Math.max(seam, step); else inside = Math.max(inside, step);
  }
  assert.ok(seam <= inside * 1.1, `seam ${seam}, inside ${inside}`);
  const soft = d.filter((_, i) => i % 4 === 0);
  assert.equal(Math.min(...soft), 0); assert.equal(Math.max(...soft), 255);
});

test('the mirror camera sees a player where the floor shows the reflection', () => {
  const main = new THREE.PerspectiveCamera(38, 2, 0.3, 140);
  main.position.set(2, 8, 1); main.rotation.set(-0.5, -Math.PI / 2, 0, 'YXZ'); main.updateMatrixWorld();
  let cam = null;
  const renderer = { shadowMap: { autoUpdate: true }, getDrawingBufferSize: (v) => v.set(844, 390), setRenderTarget() {}, setClearColor() {}, clear() {},
    render(scene, c) { assert.equal(this.shadowMap.autoUpdate, false); c.updateMatrixWorld(); cam = c; } };
  const scene = new THREE.Scene(), back = scene.background = new THREE.Color('#123456');
  const mirror = createMirror();
  mirror.render(renderer, scene, main);
  const seen = new THREE.Vector3(14, 1.7, 3).project(cam), wanted = new THREE.Vector3(14, -1.7, 3).project(main);
  assert.ok(Math.abs(seen.x - wanted.x) < 1e-5 && Math.abs(seen.y + wanted.y) < 1e-5); // upside down, polishFloor() turns it back
  assert.ok(cam.matrixWorld.determinant() > 0); // front sides stay front sides
  assert.equal(cam.layers.mask, 1 << MIRRORED);
  assert.equal(renderer.shadowMap.autoUpdate, true); assert.equal(scene.background, back);
  assert.equal(mirror.sees(main, 14, 3), true); assert.equal(mirror.sees(main, -10, 0), false);
});

test('no board cuts a sign, and the goal does not hide a team', () => {
  for (const { first, count } of BOARDS) assert.ok(Number.isInteger(first) && Number.isInteger(count), `${first}, ${count}`);
  const { first, count } = BOARDS[0], middle = (first + (count - 1) / 2) % SIGNS;
  assert.ok(middle === 0 || middle === 2, `sign ${middle}`); // 1 and 3 are the teams, see makeBoards()
  // signs have the same width everywhere, so letters are not stretched
  const width = BOARDS.map(({ from, to, count: n }) => Math.hypot(to[0] - from[0], to[1] - from[1]) / n);
  assert.ok(Math.max(...width) / Math.min(...width) < 1.05);
});
