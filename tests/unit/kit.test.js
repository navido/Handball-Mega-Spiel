// The kit for the stadiums of the clubs, and the checker itself: it must find what is wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import example from '../../dev/view/example.js';
import { checkStadium, readStadium } from '../../dev/view/check.js';
import { COUNTRIES } from '../../src/shared/world.js';
import { setLanguage } from '../../src/shared/i18n.js';
import { AISLES, standFan } from '../../src/view/fans.js';
import { Builder } from '../../src/view/geo.js';
import { Builder as Same, copies, extrude, face, onWall, put, ringOf, tower, wallsOf } from '../../src/view/kit/parts.js';
import { sizeOf } from '../../src/view/kit/rules.js';
import { shapesOf } from '../../src/view/kit/stadium.js';
import { seated } from '../../src/view/kit/stands.js';
import { clubPlan, countryPlan } from '../../src/view/stadium.js';

const middle = (b) => [0, 1, 2].map((a) => { let s = 0; for (let i = a; i < b.p.length; i += 3) s += b.p[i]; return s / b.size; });
const close = (a, b, d = 1e-6) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < d, `${a} is not ${b}`));

test('the finished example keeps the contract', () => {
  const { errors, numbers } = checkStadium(example);
  assert.deepEqual(errors, []); assert.equal(numbers.length, 3);
  const source = readFileSync(new URL('../../dev/view/example.js', import.meta.url), 'utf8').replace('../../src/view/kit/', '../kit/');
  assert.deepEqual(readStadium(source).errors, []);
});

test('the checker finds a stadium that breaks the game', () => {
  const broken = (change, size = 2) => checkStadium({ ...example, ...change }, { sizes: [size] }).errors.join('\n');
  const also = (key, fn) => ({ [key]: (k) => { example[key](k); fn(k); } });
  assert.match(broken(also('stands', (s) => s.solid.box(1, 1, 1, { at: [3, 1, 2] }))), /free air over the court/);
  assert.match(broken(also('room', (r) => r.beams.box(60, 0.4, 1, { at: [0, 9, 0] }))), /the roof reach into the free air/);
  assert.match(broken(also('stands', (s) => s.box('left', -9, -8, 0, 3.6, 1, 2, '#ffffff'))), /on the stairs/);
  assert.match(broken(also('stands', (s) => s.front(0.02, 0, 3.4, '#ffffff'))), /looks from the seats/);
  assert.match(broken(also('stands', (s) => { for (let i = 0; i < 400; i++) s.seats.push([26, 3, i / 30, 0, 0.5]); })), /seats, allowed[\s\S]*closer than/);
  assert.match(broken(also('house', (o) => o.shell.box(1, 1, 1, { at: [80, 1, 0] }))), /leaves its plot/);
  assert.match(broken(also('house', (o) => o.shell.box(4, 30, 4, { at: [-47, 15, 3] }))), /TV flight|way of the fans/);
  assert.match(broken(also('ground', (o) => o.land.box(3, 9, 3, { at: [10, 4, 30] }))), /place of the big stadium/);
  assert.match(broken(also('house', (o) => { o.shell.box(2, 2, 2, { at: [0, 30, 0], color: '#ff0000' }); o.shell.box(2, 2, 2, { at: [1, 30, 0], color: '#00ff00' }); })), /flicker/);
  assert.match(broken(also('ground', (o) => { for (let i = 0; i < 5000; i++) o.land.box(1, 1, 1, { at: [100 + i % 50, 1, 60] }); })), /triangles outside/);
  assert.match(broken({ landmark: { ...example.landmark, at: [60, 0] } }), /landmark touches/); assert.match(broken({ landmark: { ...example.landmark, at: [-60, 300] } }), /well seen/);
  assert.match(broken({ room: (r) => { r.plain(); r.mural({ y0: 12, y1: 15 }); } }), /wall picture/);
  assert.match(broken({ name: { de: 'Halle' } }), /name\.en/); assert.match(broken({ mood: 'sunshine' }), /no light with the name/);
  assert.match(broken({ mural(g, w, h) { example.mural(g, w, h); g.drawImage(null, 0, 0); } }), /not allowed/); assert.match(broken({ mural(g) { for (let i = 0; i < 30; i++) g.fillRect(0, i, NaN, 1); } }), /number/);
  let n = 0; assert.match(broken(also('house', (o) => o.shell.box(1, 1, 1, { at: [0, 20 + (n += 1), 0] }))), /two different pictures/);
  const same = checkStadium({ ...example, house: (o) => example.house({ ...o, size: 1, pick: (a) => a }), stands: (s) => example.stands({ ...s, size: 1, pick: (a) => a }) }).errors.join('\n');
  assert.match(same, /1\.3 times as many/); assert.match(same, /clearly larger/); assert.match(same, /front must be wider/);
  const text = (code) => readStadium(code).errors.join('\n');
  assert.match(text("import * as T from 'three';"), /only import/); assert.match(text('export default Math.random()'), /Math\.random/); assert.match(text("const a = 'https://x.de/a.png';"), /address/); assert.match(text(`export default '${'x'.repeat(10100)}';`), /bytes/);
  assert.equal(text("// Math.random and https://x.de in a comment are fine\nimport { block } from '../kit/parts.js';\nexport default block;"), '');
});

test('more fans fill free places, and nobody changes the place', () => {
  const { seats } = shapesOf(example, 3).stands, sets = [0, 0.2, 0.5, 0.9, 1].map((f) => new Set(seated(seats, f)));
  assert.equal(sets[0].size, 0); assert.equal(sets[4].size, seats.length);
  for (let i = 1; i < sets.length; i++) { assert.ok(sets[i].size > sets[i - 1].size); for (const s of sets[i - 1]) assert.ok(sets[i].has(s)); }
  const rows = (set) => [...set].reduce((a, s) => a + s[1], 0) / set.size; assert.ok(rows(sets[1]) < rows(sets[4])); // the front rows first
});

test('on low stands the walking fans turn earlier, do not touch each other and stay on the steps', () => {
  for (const size of [1, 2, 3]) {
    const { heightAt, climb } = shapesOf(example, size).stands, fans = Array.from({ length: 34 }, () => ({}));
    for (let t = 0; t < 90; t += 0.2) {
      fans.forEach((p, i) => { standFan(i, t, heightAt, p, climb); if (i % 3) { assert.ok(Math.abs(p.z) <= 15.45 + climb(1) + 1e-6); assert.ok(AISLES.some((a) => Math.abs(p.x - a) < 0.5)); } });
      for (let a = 0; a < 34; a++) for (let b = 0; b < a; b++) if (a % 3 && b % 3 && fans[a].size === 1 && fans[b].size === 1) assert.ok(Math.abs(fans[a].x - fans[b].x) > 0.7 || Math.abs(fans[a].z - fans[b].z) > 0.54 || fans[a].z * fans[b].z < 0, `size ${size}, fans ${a} and ${b} at ${t.toFixed(1)}`);
    }
  }
});

test('parts: turning, walls, copies, rings and outlines', () => {
  assert.equal(Same, Builder);
  const a = new Builder(); put(a, { at: [10, 0, 0], turn: -Math.PI / 2, scale: 2 }, (b) => face(b, [[-1, 0, 1], [1, 0, 1], [1, 2, 1], [-1, 2, 1]], [0, 0, 1], '#ffffff'));
  close(middle(a), [8, 2, 0]); close(a.n.slice(0, 3), [-1, 0, 0]); // the front looks to the fans now
  const { front, side, rear, far } = wallsOf(-5, -3, 5, 3);
  for (const [wall, normal, at] of [[front, [-1, 0, 0], [-6, 0, 0]], [side, [0, 0, 1], [0, 0, 4]], [rear, [1, 0, 0], [6, 0, 0]], [far, [0, 0, -1], [0, 0, -4]]]) { const b = new Builder(); onWall(b, wall, (q, len) => face(q, [[0, -1, 1], [len, -1, 1], [len, 1, 1], [0, 1, 1]], [0, 0, 1], '#ffffff')); close(middle(b), at); close(b.n.slice(0, 3), normal); }
  const where = [{ at: [1, 2, 3], turn: 0.7, scale: 1.5 }, { at: [-4, 0, 1], light: 0.5 }], fn = (b) => b.box(1, 2, 3, { color: '#ff8800', at: [0, 1, 0] }), one = new Builder(), two = new Builder();
  copies(one, where, fn); for (const w of where) put(two, w, fn); close(one.p, two.p); close(one.n, two.n); assert.deepEqual(one.i, two.i); assert.ok(one.c[72] < two.c[72]);
  const ring = ringOf(24, { x: 3, rx: 30, rz: 20, e: 4 }), gap = ring.map((p, i) => Math.hypot(p[0] - ring[(i + 1) % 24][0], p[1] - ring[(i + 1) % 24][1])); assert.ok(Math.max(...gap) / Math.min(...gap) < 1.12); close(ring[0], [33, 0], 1e-3);
  for (const pts of [[[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4]], [[0, 4], [1, 4], [1, 1], [4, 1], [4, 0], [0, 0]]]) { // an L, drawn in both directions: every side looks to the outside
    const b = new Builder(); extrude(b, pts, { from: 0, to: 2 }); let volume = 0;
    for (let i = 0; i < b.i.length; i += 3) { const [p, q, r] = [0, 1, 2].map((k) => b.p.slice(b.i[i + k] * 3, b.i[i + k] * 3 + 3)); volume += (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6; }
    assert.ok(Math.abs(volume - 14) < 1e-6, `volume ${volume}`);
  }
  assert.equal(tower(new Builder(), { at: [0, 0], y: 2, parts: [[10, 2, '#ffffff'], [3, 1, '#ffffff']] }), 15);
});

test('the plan of a stadium: sizes, fill, language, and a stadium for everybody', () => {
  assert.deepEqual([1, 2, 3].map(sizeOf), [3, 2, 1]);
  for (const { id } of COUNTRIES) { const p = countryPlan(id); assert.ok(p.key === id && !p.club && p.look && p.mood && p.hall && p.floor && p.players); }
  setLanguage('en'); assert.equal(clubPlan('koeln', { size: 2 }).name, clubPlan('koeln', { size: 1 }).name); assert.equal(clubPlan('own', {}).name, 'Your Arena'); setLanguage('de'); assert.equal(clubPlan('own', {}).name, 'Deine Arena');
  const p = clubPlan('kassel', { size: 9, fill: -3 }); assert.deepEqual([p.size, p.fill], [3, 0]); assert.equal(clubPlan('kassel', { fill: NaN }).fill, 0.7);
  assert.equal(clubPlan('porto', { size: 1 }).size, 3); // the European clubs have one size
  assert.equal(clubPlan('atlantis', {}).id, 'own'); // an unknown club never stops the game
  assert.notEqual(clubPlan('own', {}, ['#111111', '#222222']).key, clubPlan('own', {}, ['#333333', '#222222']).key); // new shirts, new colours
});
