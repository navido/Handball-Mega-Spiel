import test from 'node:test';
import assert from 'node:assert/strict';
import { along, COAST, EXTRA, H, PLACES, ROUND, ROUTE, W } from '../../src/shared/map.js';
import { COUNTRIES } from '../../src/shared/world.js';
import { bakeLand, RANGES } from '../../src/view/atlas-data.js';
import { buildProps } from '../../src/view/atlas-props.js';
import { drop, MAP_MOOD } from '../../src/view/atlas-paint.js';
import { cloudX } from '../../src/view/atlas.js';
import { Builder } from '../../src/view/geo.js';
import { PLACES as STADIUMS } from '../../src/view/places.js';
import { eiffel } from '../../src/view/shapes.js';
import { MOODS } from '../../src/view/moods.js';
import { PANELS } from '../../src/view/trophy.js';

const land = bakeLand(500), away = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

test('every country has a place on land, inside the map and away from the others', () => {
  assert.deepEqual(Object.keys(PLACES).sort(), COUNTRIES.map((c) => c.id).sort());
  const list = Object.entries(PLACES);
  for (const [id, p] of list) {
    assert.ok(p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H, id);
    assert.ok(land.ground(...p).coast > 0.9, `${id} stands in the sea`);
    for (const [other, q] of list) if (other !== id) assert.ok(away(p, q) > 110, `${id} and ${other}`);
  }
});

test('the route goes from country to country, and around the world where that is shorter', () => {
  assert.deepEqual(ROUTE.map((r) => r.id), COUNTRIES.slice(1).map((c) => c.id));
  ROUTE.forEach((leg, i) => {
    assert.deepEqual(along(leg, 0), PLACES[COUNTRIES[i].id]);
    const [x, y] = along(leg, 1), to = PLACES[leg.id];
    assert.ok(Math.abs(x - leg.over * ROUND - to[0]) < 1e-9 && Math.abs(y - to[1]) < 1e-9, leg.id);
    if (leg.over) assert.ok(away(leg.a, leg.b) <= away(leg.a, to), leg.id);
  });
});

test('the same land comes out of every bake', () => {
  assert.deepEqual(bakeLand(200).land, bakeLand(200).land);
  assert.equal(land.land.length, land.w * land.h * 4);
  assert.ok([...COAST, ...EXTRA].flat(2).every(Number.isFinite));
  assert.ok(land.ground(PLACES.egypt[0] - 100, PLACES.egypt[1]).sand > 0.2, 'desert');
  assert.deepEqual(land.ground(-5, 700), { coast: 0, sand: 0, ice: 0, wood: 0 });
});

test('mountains and trees leave the landmarks free, and the geometry has no broken numbers', () => {
  const g = buildProps(land), p = g.attributes.position, gloss = g.attributes.gloss, N = COUNTRIES.length, high = new Array(N + 1).fill(0);
  assert.ok(p.array.every(Number.isFinite) && g.attributes.normal.array.every(Number.isFinite) && RANGES.length > 5);
  for (let i = 0; i < p.count; i++) {
    high[gloss.getX(i)] = Math.max(high[gloss.getX(i)], p.getY(i));
    if (gloss.getX(i) === N) for (const [x, y] of Object.values(PLACES)) assert.ok(away([p.getX(i) * 100 + 500, p.getZ(i) * 100 + 320], [x, y]) > 14);
  }
  for (let i = 0; i < N; i++) assert.ok(high[i] > 0.3 && high[i] < 1.6, `${COUNTRIES[i].id}: ${high[i]}`);
});

test('the map bends away only at the back, and has its light in the form of the halls', () => {
  assert.equal(drop(0), 0); assert.equal(drop(3), 0); assert.ok(drop(-5) > drop(-3) && drop(-3) > 0);
  for (const k of Object.keys(MOODS.germany)) if (!['land', 'weather', 'power', 'sky', 'earth', 'fill'].includes(k)) assert.ok(k in MAP_MOOD, k);
});

test('the World Cup carries a real handball: 12 panels with five corners, each between five of the 20 with six', () => {
  const five = PANELS.filter((p) => p.five), six = PANELS.filter((p) => !p.five), angle = (a, b) => Math.acos(Math.min(1, a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2])) * 180 / Math.PI;
  assert.equal(five.length, 12); assert.equal(six.length, 20);
  for (const p of PANELS) assert.ok(Math.abs(Math.hypot(...p.n) - 1) < 1e-9);
  for (const p of five) { assert.equal(six.filter((q) => angle(p, q) < 38).length, 5); assert.ok(five.every((q) => q === p || angle(p, q) > 60)); }
  for (const p of six) assert.equal(PANELS.filter((q) => q !== p && angle(p, q) < 42).length, 6);
});

test('the wind moves every cloud all the time, without a gap and without a jump when the clock starts again', () => {
  const TURN = ROUND / 100;
  for (const laps of [0, 17, 21, 25]) {
    const at = (t) => [-1, 0, 1].map((k) => cloudX({ x: 2, k, i: 1, laps }, t));
    for (const t of [0, 40, 700]) {
      const [a, b, c] = at(t);
      assert.ok(Math.abs(b - a - TURN) < 1e-9 && Math.abs(c - b - TURN) < 1e-9 && Math.abs(b) < TURN);
      if (laps) assert.ok(a < -TURN / 2 && c > TURN / 2);
      const far = Math.abs(at(t + 5)[1] - b); assert.ok(Math.min(far, TURN - far) > 0.1, `${laps} ${t}`);
    }
    if (laps) assert.ok(Math.abs(at(2999.999)[1] - at(0)[1]) < 0.001);
  }
});

test('the Eiffel Tower at the stadium is the same model as the one on the map', () => {
  const one = new Builder(), park = Object.fromEntries(['ground', 'land', 'glow', 'shell', 'lamp', 'glass', 'air'].map((k) => [k, new Builder()]));
  eiffel(one); STADIUMS.france.build(park);
  const { p } = park.land, max = Math.max(...one.p.filter((_, i) => i % 3 === 1)); assert.ok(max > 1 && max < 1.06);
  const same = (from) => { for (let i = 0; i < one.p.length; i += 30) for (const [q, move] of [[0, 165], [1, 0], [2, -112]]) if (Math.abs(one.p[i + q] * 155 + move - p[from + i + q]) > 1e-6) return false; return true; };
  let found = false; for (let from = 0; from + one.p.length <= p.length && !found; from += 3) found = same(from);
  assert.ok(found);
});
