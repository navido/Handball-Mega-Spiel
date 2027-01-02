// Every stadium of a club must pass the same test. Only one or a few stadiums, fast:
//   STADIUM=kassel node --test tests/unit/cities.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CLUBS } from '../../src/shared/clubs.js';
import { checkStadium, readStadium, tableOf } from '../../dev/view/check.js';
import { PARTS } from '../../dev/view/parts.js';
import { CITIES, EUROPE } from '../../src/view/cities/index.js';
import { WATER, brush, cutOf, onWall, put, ringOf, sidesOf, starOf, windows } from '../../src/view/kit/parts.js';
import { BUDGET } from '../../src/view/kit/rules.js';
import { Builder } from '../../src/view/geo.js';

const folder = new URL('../../src/view/cities/', import.meta.url), only = (process.env.STADIUM || '').split(',').filter(Boolean);
for (const id of only) assert.ok(CITIES[id], `no stadium "${id}"`);
const ids = only.length ? only : Object.keys(CITIES);

test('all 54 German and 14 European clubs have a stadium of their own, and no file is left over', () => {
  assert.deepEqual(Object.keys(CITIES).sort(), ['own', ...CLUBS.map((c) => c.id), ...EUROPE].sort());
  assert.equal(EUROPE.length, 14);
  assert.deepEqual(readdirSync(folder).sort(), [...Object.keys(CITIES).filter((id) => id !== 'own').map((id) => `${id}.js`), 'index.js'].sort());
  for (const [id, file] of Object.entries(CITIES)) assert.equal(file.id, id);
  for (const { id } of CLUBS) assert.ok(!CITIES[id].open, `${id}: a German club has a hall with a roof`); // an open stadium confused the player
  for (const l of ['de', 'en']) { const names = Object.values(CITIES).map((c) => c.name[l]); assert.equal(new Set(names).size, names.length, `two stadiums with the same name in ${l}`); }
});

for (const id of ids) {
  test(`the stadium of ${id} keeps the contract`, () => {
    // the stubs are all the same building, so one full test is enough for them
    const sizes = CITIES[id].stub && id !== 'own' && !only.length ? [] : EUROPE.includes(id) ? [3] : [1, 2, 3], result = checkStadium(CITIES[id], { sizes }), { errors } = result;
    const text = id === 'own' ? null : readStadium(readFileSync(new URL(`${id}.js`, folder), 'utf8')); if (text) errors.push(...text.errors);
    if (only.length) console.log(`${id}\n${tableOf(result, text && text.size)}`);
    assert.equal(errors.length, 0, `${id}:\n- ${errors.join('\n- ')}\n`);
  });
}

test('the larger parts of the kit are sound: real numbers, few triangles, no flicker', () => {
  const sizes = {}, all = ({ land }) => PARTS.forEach(([name, build], i) => {
    const air = new Builder(), start = land.i.length; put([land, air], { at: [(i % 5) * 130, 0, -Math.floor(i / 5) * 70] }, ([b, a]) => build(b, a));
    for (const list of [land.p, land.n, land.c, air.p]) assert.ok(list.every(Number.isFinite), `${name}: a number that is none`);
    sizes[name] = (land.i.length - start + air.i.length) / 3; assert.ok(sizes[name] > 20 && sizes[name] < 2200, `${name}: ${sizes[name]} triangles`);
  });
  const { errors } = checkStadium({ ...CITIES.own, landmark: { name: CITIES.own.landmark.name, at: [200, -300], build: all } }, { sizes: [3] });
  assert.ok(Object.keys(sizes).length === PARTS.length); assert.deepEqual(errors.filter((e) => /^size 3: landmark: /.test(e)), []);
});

test('plans, pointed windows and the brush of the kit', () => {
  for (const plan of [cutOf(-20, 20, 14, 8), ringOf(9, { rx: 20, rz: 12 })]) for (const wall of sidesOf(plan)) { // every wall looks away from the middle
    let out; onWall(new Builder(), wall, (b, len) => { b._vertex(len / 2, 0, 1, 0, 0, 1, { r: 1, g: 1, b: 1 }); out = b; });
    const mid = [0, 1].map((k) => (wall[0][k] + wall[1][k]) / 2); assert.ok((out.p[0] - mid[0]) * mid[0] + (out.p[2] - mid[1]) * mid[1] > 0);
  }
  assert.equal(starOf(5, 4).length, 10); assert.ok(starOf(5, 4).every(([x, y]) => y <= 4 && Math.abs(x) <= 4));
  for (const round of [false, true, 'point']) { const b = new Builder(); windows(b, [[0, 0], [10, 0]], { n: 1, y: 2, w: 2, h: 6, round }); const y = b.p.filter((_, i) => i % 3 === 1); assert.ok(Math.abs(Math.max(...y) - 8) < 1e-6 && Math.abs(Math.min(...y) - 2) < 1e-6, `${round}: as high as h`); }
  assert.match(WATER, /^#00/); // the shader `shining` in paint.js knows flowing water by the missing red
  const log = [], g = { fillRect: (...a) => log.push(a), beginPath() {}, lineTo: (...a) => log.push(a), stroke: () => log.push('line'), fill: () => log.push('area') }, { box, poly } = brush(g);
  box('#ffffff', 1, 2, 3, 4); poly('#ffffff', [[0, 0], [9, 9]], 2); poly('#ffffff', [[0, 0], [9, 9], [0, 9]]); assert.deepEqual(log, [[1, 2, 3, 4], [0, 0], [9, 9], 'line', [0, 0], [9, 9], [0, 9], 'area']);
});

test('the check finds a landmark without its top, a picture that hangs too high and a file that is too large, and prints the numbers', () => {
  const own = CITIES.own, high = { ...own, landmark: { ...own.landmark, scale: 1 } }, tooHigh = { ...own, room(r) { const { mural } = r; own.room({ ...r, mural: (o) => mural({ ...o, y0: 7.2, y1: 11.4 }) }); } };
  assert.match(checkStadium(high, { sizes: [2] }).errors.join(), /top of the landmark \(64 m high\) is cut off/);
  const errors = checkStadium(tooHigh, { sizes: [1] }).errors.join(); assert.match(errors, /wall picture fills only .* in a fast break/); assert.doesNotMatch(errors, /behind the menus/);
  const large = readStadium(`export default { text: '${'x'.repeat(BUDGET.file)}' };`); assert.match(large.errors.join(), /bytes after minifying, at most/);
  const table = tableOf(checkStadium(own), large.size); for (const text of ['TOO LARGE', 'triangles inside', '<= 105000', 'landmark seen with its top', 'wall picture in a fast break', 'lit area']) assert.ok(table.includes(text), text);
});
