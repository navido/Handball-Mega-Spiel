import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES } from '../../src/shared/world.js';
import { INTRO, introStage } from '../../src/shared/intro.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { flight } from '../../src/view/flight.js';
import * as THREE from 'three';
import { AISLES, FAN_WIDE, standFan, streetFan } from '../../src/view/fans.js';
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
  assert.equal(Object.values(PLACES).filter((p) => p.open).length, 5);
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

/** Pairs of flat faces that lie in the same place, look the same way and have different colours. They flicker when the camera moves. */
function fights(g) {
  const p = g.attributes.position, c = g.attributes.color, ix = g.index, planes = new Map(), found = [];
  for (let i = 0; i < ix.count; i += 3) {
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(i + k)));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(), axis = ['x', 'y', 'z'].find((k) => Math.abs(n[k]) > 0.999);
    if (!axis || (axis === 'y' && n.y < 0)) continue; // nobody sees the lower sides
    const [a, b] = ['x', 'y', 'z'].filter((k) => k !== axis), range = (k) => [Math.min(...v.map((q) => q[k])), Math.max(...v.map((q) => q[k]))];
    const at = v[0][axis], key = `${axis}${Math.sign(n[axis])} ${Math.round(at * 200)}`, q = ix.getX(i);
    const face = { at, u: range(a), v: range(b), color: [c.getX(q), c.getY(q), c.getZ(q)].map((x) => x.toFixed(3)).join() };
    const list = planes.get(key) || planes.set(key, []).get(key);
    for (const o of list) {
      if (o.color === face.color || Math.abs(o.at - at) > 0.002) continue;
      const w = Math.min(o.u[1], face.u[1]) - Math.max(o.u[0], face.u[0]), h = Math.min(o.v[1], face.v[1]) - Math.max(o.v[0], face.v[0]);
      if (w > 0.03 && h > 0.03 && w * h > 0.0075) found.push(`${key}: ${o.color} / ${face.color}, ${w.toFixed(2)} x ${h.toFixed(2)}`);
    }
    list.push(face);
  }
  return found; // boxes around the triangles: turned shapes that only touch may overlap by a few centimetres
}

test('no two faces of the stands lie in the same place, so nothing flickers', () => {
  for (const { id } of COUNTRIES) {
    const b = new Builder(), glow = new Builder();
    buildSeats(STAND_OF[id], b, glow, HALLS[id], ['#ff7a1a', '#1a7ad9']);
    const found = fights(b.build());
    assert.equal(found.length, 0, `${id}: ${found.length}\n${[...new Set(found)].slice(0, 12).join('\n')}`);
  }
});

test('walking fans stay behind the boards, never touch each other and never jump on the stairs', () => {
  const fans = Array.from({ length: 34 }, () => ({})), old = [];
  for (let t = 0; t < 150; t += 0.1) {
    fans.forEach((p, i) => {
      standFan(i, t, () => 0, p);
      const along = Math.abs(Math.sin(p.face)) > 0.5; // walks along the boards, so the arms point to them
      if (along) assert.ok(Math.abs(p.z) - FAN_WIDE * p.size > 14.6 && Math.abs(p.z) + FAN_WIDE * p.size < 15.18, `fan ${i} touches the boards or the stands`);
      else if (old[i]) assert.ok(Math.hypot(p.x - old[i].x, p.z - old[i].z) < 0.12, `fan ${i} jumps at ${t}`);
      old[i] = { x: p.x, z: p.z };
    });
    for (let a = 0; a < fans.length; a++) for (let b = 0; b < a; b++) {
      const p = fans[a], q = fans[b], dx = Math.abs(p.x - q.x), dz = Math.abs(p.z - q.z);
      const inGang = (f) => f.size < 1, wide = (f) => (inGang(f) ? 0.27 : FAN_WIDE) * f.size, deep = (f) => (inGang(f) ? FAN_WIDE : 0.27) * f.size;
      assert.ok(dx > wide(p) + wide(q) || dz > deep(p) + deep(q), `fans ${a} and ${b} at ${t.toFixed(1)}: ${dx.toFixed(2)}, ${dz.toFixed(2)}`);
    }
  }
});
