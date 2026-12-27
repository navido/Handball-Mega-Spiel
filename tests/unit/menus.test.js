import test from 'node:test';
import assert from 'node:assert/strict';
import { countUp } from '../../src/ui/logic.js';
import { worldHtml } from '../../src/ui/world.js';
import { ROUTE } from '../../src/shared/map.js';
import { starRow } from '../../src/ui/stars.js';
import { CSS } from '../../src/ui/css.js';
import { COUNTRIES, STARS } from '../../src/shared/world.js';
import { METALS, placeTrophy, trophyLevel } from '../../src/view/trophy.js';

test('the score counts up and ends at the right value', () => {
  assert.deepEqual(countUp([12, 9], 0), [0, 0]);
  assert.deepEqual(countUp([12, 9], 1), [12, 9]);
  assert.deepEqual(countUp([12, 9], 5), [12, 9]);
  assert.deepEqual(countUp([12, 9], NaN), [12, 9]); // never a wrong score
  let last = [0, 0];
  for (let q = 0; q <= 1; q += 0.05) {
    const now = countUp([12, 9], q);
    assert.ok(now[0] >= last[0] && now[1] >= last[1] && now[0] <= 12 && now[1] <= 9);
    last = now;
  }
});

test('the stars of a win choose the metal of the cup', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(trophyLevel), [null, ...METALS]);
  for (const bad of [undefined, null, NaN, -1, 5]) assert.equal(trophyLevel(bad), null);
  assert.deepEqual(['easy', 'normal', 'hard', 'legend'].map((d) => trophyLevel(STARS[d])), ['bronze', 'silver', 'gold', 'diamond']);
});

test('the cup stands inside the free part beside the card', () => {
  for (const [w, h] of [[844, 390], [667, 375], [932, 430]]) {
    const { x, size } = placeTrophy(w / h, 1, {}), px = h / 2; // half height of the picture = 1
    const middle = w / 2 + x * px, half = 0.44 * size * px, free = Math.min(0.46 * h, 0.21 * w); // the same part as .hms-over.cup in css.js
    assert.ok(middle + half < w, `${w}: right side`);
    assert.ok(middle - half > w - free - 14, `${w}: left side`);
    assert.ok(size * 1.13 * px > h * 0.4, `${w}: large enough`);
  }
});

test('the map shows every country once and a route between them', () => {
  const html = worldHtml('');
  for (const c of COUNTRIES) assert.equal(html.split(`data-land="${c.id}"`).length, 2, c.id);
  assert.deepEqual(ROUTE.map((l) => l.id), COUNTRIES.slice(1).map((c) => c.id));
  assert.ok(!/NaN|undefined/.test(html));
});

test('a legend win shows three stars in another colour', () => {
  const on = (n) => [starRow(n).split('class="on').length - 1, starRow(n).includes('leg')];
  assert.deepEqual([0, 1, 3, 4].map(on), [[0, false], [1, false], [3, false], [3, true]]);
});

test('every animation of the styles exists, and reduced motion switches all of them off', () => {
  const known = new Set([...CSS.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
  for (const [, rule] of CSS.matchAll(/animation:([^;}]+)/g)) for (const [name] of rule.matchAll(/hms-\w+/g)) assert.ok(known.has(name), name);
  assert.match(CSS, /prefers-reduced-motion:reduce\)\{[^}]*animation:none!important;transition:none!important/);
});
