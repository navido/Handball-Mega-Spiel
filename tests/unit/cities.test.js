// Every stadium of a club must pass the same test. Only one or a few stadiums, fast:
//   STADIUM=kassel node --test tests/unit/cities.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CLUBS } from '../../src/shared/clubs.js';
import { checkStadium, readStadium } from '../../dev/view/check.js';
import { CITIES, EUROPE } from '../../src/view/cities/index.js';
import { BUDGET } from '../../src/view/kit/rules.js';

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
    const sizes = CITIES[id].stub && id !== 'own' && !only.length ? [] : EUROPE.includes(id) ? [3] : [1, 2, 3], { errors, numbers } = checkStadium(CITIES[id], { sizes });
    if (id !== 'own') { const file = readStadium(readFileSync(new URL(`${id}.js`, folder), 'utf8')); errors.push(...file.errors); if (only.length) console.log(`${id}: ${file.size} of ${BUDGET.file} bytes`); }
    if (only.length) console.table(numbers.map(({ bulk, front, light, ...n }) => n));
    assert.equal(errors.length, 0, `${id}:\n- ${errors.join('\n- ')}\n`);
  });
}
