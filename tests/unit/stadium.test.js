import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES } from '../../src/shared/world.js';
import { INTRO, introStage } from '../../src/shared/intro.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { flight } from '../../src/view/flight.js';
import * as THREE from 'three';
import { AISLES, standFan, streetFan } from '../../src/view/fans.js';
import { Builder } from '../../src/view/geo.js';
import { HALLS } from '../../src/view/halls.js';
import { MOODS } from '../../src/view/moods.js';
import { glossy, ground, mark, painted } from '../../src/view/paint.js';
import { PLACES } from '../../src/view/places.js';
import { polishFigure } from '../../src/view/polish.js';
import { loft } from '../../src/view/shapes.js';
import { STAND_OF, buildSeats } from '../../src/view/stands.js';

test('every country has a stadium, a mood and a name, and some are open air', () => {
  for (const { id } of COUNTRIES) {
    assert.ok(PLACES[id] && MOODS[id] && HALLS[id], id);
    assert.ok(TEXTS.de[`hall.${id}`] && TEXTS.en[`hall.${id}`], id);
    assert.equal(!PLACES[id].open, !!HALLS[id].roof, `${id}: a roof or open air`);
  }
  assert.equal(Object.values(PLACES).filter((p) => p.open).length, 4);
});

test('the flight is smooth, stays out of the building and ends behind the first attack', () => {
  for (const open of [true, false]) {
    let old = flight(0, open);
    for (let t = 0.05; t <= INTRO.seconds; t += 0.05) {
      const p = flight(t, open);
      assert.ok(p.every(Number.isFinite) && p[1] > 3, `t ${t}`);
      assert.ok(Math.hypot(p[0] - old[0], p[1] - old[1], p[2] - old[2]) < 6, `jump at ${t}`);
      if (t < INTRO.inside - 0.01) assert.ok(p[0] < -41 || Math.abs(p[2]) > 32 || p[1] > (open ? 18.5 : 99), `in the building at ${t}`);
      old = p;
    }
    assert.ok(old[0] > -22 && old[0] < -15 && Math.abs(old[2]) < 0.5);
  }
});

test('the ui shows the place, then the teams, and hides only the cut into a closed hall', () => {
  assert.equal(introStage(1, true).card, 'place');
  assert.equal(introStage(5, true).card, 'teams');
  assert.equal(introStage(INTRO.inside, true).wipe, null);
  assert.equal(introStage(INTRO.inside, false).wipe, 0);
  assert.equal(introStage(3, false).wipe, null);
});

test('walking fans never step on the court or into the benches', () => {
  for (let i = 0; i < 40; i++) for (let t = 0; t < 120; t += 0.7) {
    const p = standFan(i, t, (d) => (d < 0 ? 0 : 1));
    assert.ok(Math.abs(p.z) > 14.6 && Math.abs(p.z) < 22 && p.y >= 0 && p.y <= 1, `fan ${i} at ${t}`);
    const roof = streetFan(i, t, true);
    assert.ok((roof.x / 38) ** 8 + (roof.z / 27) ** 8 > 1); // outside the round wall
    assert.ok(Math.abs(roof.x) < 48 && Math.abs(roof.z) < 36);
    assert.ok(streetFan(i, t, false).x <= -40);
  }
});

test('every country has its own kind of stands', () => {
  assert.deepEqual(Object.keys(STAND_OF).sort(), COUNTRIES.map((c) => c.id).sort());
  assert.equal(new Set(Object.values(STAND_OF)).size, COUNTRIES.length);
});

for (const [id, kind] of Object.entries(STAND_OF)) {
  test(`the stands of ${id} have enough seats and leave the court and the stairs free`, () => {
    const solid = new Builder(), { seats, heightAt } = buildSeats(kind, solid, new Builder(), HALLS[id], ['#ff0000', '#0000ff']);
    assert.ok(seats.length > 150, `${seats.length} seats`);
    assert.ok(solid.p.length > 0 && solid.p.every(Number.isFinite));
    for (const seat of seats) {
      const [x, y, z] = seat;
      assert.ok(seat.length === 5 && seat.every(Number.isFinite) && y > 0, `seat ${seat}`);
      assert.ok(x > 25.18 || Math.abs(z) > 15.18, `in front of the stands: ${seat}`); // the boards are at x = 24.2 and z = 14.6
      if (Math.abs(z) > 15.18 && x <= 25) for (const a of AISLES) assert.ok(Math.abs(x - a) > 0.7, `on the stairs: ${seat}`);
    }
    for (const d of [-5, -1, -0.01]) assert.equal(heightAt(d), 0);
    for (let d = 0, old = 0; d < 10; d += 0.05) { const h = heightAt(d); assert.ok(Number.isFinite(h) && h >= old, `height at ${d}`); old = h; }
    assert.ok(heightAt(6.2) > 1); // the highest point of the walking fans
  });
}

test('only the material of the players carries the mark for post.js', () => {
  const compile = (paint) => {
    const s = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    paint(new THREE.MeshLambertMaterial()).onBeforeCompile(s);
    return s;
  };
  const s = compile(polishFigure);
  assert.equal(s.uniforms.uMark, mark);
  assert.match(s.fragmentShader, /gl_FragColor\.a = 1\. - uMark;\s*}\s*$/); // the last word in the shader
  assert.equal(mark.value, 0); // without post.js the players are opaque
  for (const paint of [glossy, ground, painted]) assert.doesNotMatch(compile(paint).fragmentShader, /uMark/);
});

test('a round shape closes exactly, a gap would let ink dots through on the court', () => {
  const b = new Builder(); loft(b, [[0, 48.5, 36.5], [0, 0, 0]], { e: 8, seg: 48 });
  const p = b.build().getAttribute('position'), ends = new Map();
  for (let i = 0; i < p.count; i++) if (p.getX(i) > 48 && Math.abs(p.getZ(i)) < 0.01) ends.set(`${p.getX(i)} ${p.getZ(i) + 0}`, true);
  assert.equal(ends.size, 1);
});
