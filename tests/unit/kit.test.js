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
import { Builder as Same, arcOf, blob, copies, extrude, face, onWall, put, ringOf, smoke, tower, tube, wallsOf } from '../../src/view/kit/parts.js';
import { makeRoom } from '../../src/view/kit/room.js';
import { sizeOf } from '../../src/view/kit/rules.js';
import { shapesOf } from '../../src/view/kit/stadium.js';
import { makeStands, seated } from '../../src/view/kit/stands.js';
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

test('the checker finds what lies below the ground and a rail across the stairs, and lets smoke rise from the building', () => {
  const look = (change, size = 2) => { const r = checkStadium({ ...example, ...change }, { sizes: [size] }); return { errors: r.errors.join('\n'), hints: r.hints.join('\n') }; };
  const also = (key, fn) => ({ [key]: (k) => { example[key](k); fn(k); } });
  assert.match(look(also('house', (o) => o.shell.box(2, 4, 2, { at: [0, 0, 20] }))).errors, /the building goes down to y -2\.0/); assert.match(look(also('ground', (o) => o.land.box(2, 4, 2, { at: [100, 0, 90] }))).errors, /land goes down/);
  assert.equal(look(also('house', (o) => o.shell.box(2, 2, 2, { at: [0, 0, 20] }))).errors, ''); // 1 m is fine
  assert.match(look(also('room', (r) => r.walls.box(1, 2, 1, { at: [34, 0.5, 20] }))).errors, /walls: y -0\.5/);
  const { landmark } = example; assert.match(look({ landmark: { ...landmark, build(l) { landmark.build(l); l.land.box(2, 8, 2, { at: [0, 0, 0] }); } } }).hints, /landmark goes down/);
  const rail = (o) => look(also('stands', (s) => s.rail(0, 1.5, '#ffffff', o))).errors; assert.match(rail({ sides: ['left', 'right'] }), /on the stairs[\s\S]*gaps: true/); assert.equal(rail({ gaps: true }), '');
  assert.equal(look(also('stands', (s) => s.front(0, 0.6, 1.2, '#ffffff', { gaps: true }))).errors, '');
  assert.equal(look(also('house', (o) => smoke(o.air, 0, 30, 0, { h: 5, r: 2 }))).errors, ''); assert.match(look(also('house', (o) => smoke(o.air, 0, 50, 0))).errors, /smoke over the building rises/);
  assert.match(look(also('ground', (o) => smoke(o.land, 0, 20, 0))).errors, /place of the big stadium/); // only `air` may float there
});

test('the checker points at a wall picture that flickers, a hole in the roof and a sign that is cut off', () => {
  const hints = (change, size = 2) => checkStadium({ ...example, ...change }, { sizes: [size] }).hints.join('\n');
  const flat = (o, more = () => {}) => ({ room(r) { r.plain(); r.ceiling(); more(r); r.mural({ y0: 5.2, y1: 11.5, ...o }); } }), column = (r) => r.on('far', (b, l) => b.box(1, 9, 0.6, { color: '#ffffff', at: [l / 2, 5, 0.1] }));
  assert.equal(hints(flat({})), ''); assert.match(hints(flat({}, column)), /goes through the wall picture/); assert.equal(hints(flat({ out: 0.7 }, column)), '');
  const gable = (o) => ({ room(r) { r.plain(); r.shell((u, v) => 5 * (1 - Math.abs(v * 2 - 1)), { nx: 1, nz: 2, ...o }); r.mural({ y0: 5.2, y1: 11.5 }); } });
  assert.match(hints(gable({})), /hole between walls and roof/); assert.equal(hints(gable({ end: '#ffffff' })), '');
  const sign = (y) => ({ house(o) { example.house(o); o.sign({ text: '?', at: [-41, y, 0], h: 2 }); } }); assert.match(hints(sign(40), 3), /sign "\?" .* cut off/); assert.doesNotMatch(hints(sign(30), 3), /cut off/);
});

test('blob and tube: round bodies with normals that look to the outside, and put() with a tilt', () => {
  const outside = (b, mid, name) => { for (let i = 0; i < b.p.length; i += 3) { const m = mid(b.p.slice(i, i + 3)), d = [0, 1, 2].reduce((s, a) => s + (b.p[i + a] - m[a]) * b.n[i + a], 0); assert.ok(d > -1e-6 && Math.abs(Math.hypot(...b.n.slice(i, i + 3)) - 1) < 1e-6, `${name}: normal at ${b.p.slice(i, i + 3)}`); } };
  const size = (b, a) => { const v = b.p.filter((_, i) => i % 3 === a); return [Math.min(...v), Math.max(...v)]; };
  const volume = (b) => { let v = 0; for (let i = 0; i < b.i.length; i += 3) { const [p, q, r] = [0, 1, 2].map((k) => b.p.slice(b.i[i + k] * 3, b.i[i + k] * 3 + 3)); v += (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6; } return v; };
  for (const o of [{}, { e: 3.5 }, { e: 1.5, taper: 0.4 }, { rot: [0.4, 0, 0.7] }]) { const b = new Builder(); blob(b, [5, 6, 7], [3, 2, 4], '#ffffff', o); outside(b, () => [5, 6, 7], JSON.stringify(o)); assert.ok(volume(b) > 20); }
  const egg = new Builder(); blob(egg, [5, 6, 7], [3, 2, 4], '#ffffff', { low: 5.5 }); close([...size(egg, 1), ...size(egg, 2)], [5.5, 8, 3, 11], 0.1);
  for (const seg of [6, 8]) { const b = new Builder(); tube(b, [[0, 0, 0], [0, 10, 0]], 1, '#ffffff', { seg, tip: 2, top: 0.5 }); close(size(b, 1), [0, 12]); assert.ok(volume(b) > 12); for (let i = 0; i < b.n.length; i += 3) assert.ok(b.p[i] * b.n[i] + b.p[i + 2] * b.n[i + 2] > -1e-6); }
  for (const way of [[3, 0, 0], [0, -3, 0], [1, 2, -2]]) { const b = new Builder(); tube(b, [[0, 0, 0], way], 0.5, '#ffffff', { seg: 24 }); assert.ok(Math.abs(volume(b) - Math.PI / 4 * 3) < 0.06, `volume ${volume(b)}`); }
  const horn = new Builder(); tube(horn, arcOf([0, 0, 0], [10, 0, 0], 6), [1, ...Array(9).fill(0.8), 0.2], ['#ffffff', '#ff0000']); assert.ok([...horn.p, ...horn.n, ...horn.c].every(Number.isFinite) && volume(horn) > 10);
  const rot = [0.3, 0.2, -0.5], one = new Builder(), two = new Builder(); put(one, { at: [1, 2, 3], rot }, (b) => b.box(1, 2, 3)); two.box(1, 2, 3, { at: [1, 2, 3], rot }); close(one.p, two.p); close(one.n, two.n);
  const turned = new Builder(); put(turned, { turn: Math.PI / 2, rot: [0.5, 0, 0] }, (b) => b._vertex(0, 1, 0, 0, 1, 0, { r: 1, g: 1, b: 1 })); close(turned.p, [Math.sin(0.5), Math.cos(0.5), 0]); // nods to its own front, and that looks to +x now
  for (const [turn, x] of [[0, [1, 0, 0]], [Math.PI / 2, [0, 0, -1]], [Math.PI, [-1, 0, 0]], [-Math.PI / 2, [0, 0, 1]]]) { const b = new Builder(); put(b, { turn }, (q) => q._vertex(1, 0, 0, 1, 0, 0, { r: 1, g: 1, b: 1 })); close(b.p, x); } // the table above put()
});

test('the corners beside the goal: niche() looks to the court, and its seats stand where its floor is', () => {
  const tools = { size: 2, pick: (a, b) => b, rnd: () => 0.5 }, s = makeStands(tools), seen = [];
  s.niche([s.solid, s.glow], ([b, g], q, sit) => { seen.push(q); assert.ok(b instanceof Builder && g instanceof Builder); b._vertex(1, 2, 3, 0, 0, 1, { r: 1, g: 1, b: 1 }); sit(1, 2, 3); }, { m: 4, y: 0.5, scale: 2 });
  assert.deepEqual(seen, [-1, 1]); s.seats.forEach(([x, y, z, face], i) => { close([x, y, z], s.solid.p.slice(i * 3, i * 3 + 3)); close([Math.sin(face), Math.cos(face)], [-Math.SQRT1_2, -seen[i] * Math.SQRT1_2]); close(s.solid.n.slice(i * 3, i * 3 + 3), [-Math.SQRT1_2, 0, -seen[i] * Math.SQRT1_2]); });
  const { r, parts } = makeRoom(tools, { x: 35, z: 25, h: 15 }); r.niche(r.walls, (b, q, sit) => { assert.equal(sit, null); b.box(1, 1, 1); }); assert.equal(parts.walls.size, 48);
  assert.deepEqual(r.cut(8, { color: '#ffffff' }), [[-45, -25], [27, -25], [35, -17], [35, 17], [27, 25], [-45, 25]]); assert.equal(parts.walls.size, 48 + 5 * 4);
  const chair = makeStands(tools); chair.chair([1, 0, 2], 0.3, '#ffffff'); assert.equal(chair.solid.i.length / 3, 4);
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
