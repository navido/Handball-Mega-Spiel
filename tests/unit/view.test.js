import test from 'node:test';
import assert from 'node:assert/strict';
import { isSitting } from '../../src/view/bench.js';
import { Builder } from '../../src/view/geo.js';
import { HALLS } from '../../src/view/halls.js';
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
