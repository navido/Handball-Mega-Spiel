import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES } from '../../src/shared/world.js';
import { INTRO, introStage } from '../../src/shared/intro.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { flight } from '../../src/view/flight.js';
import { standFan, streetFan } from '../../src/view/fans.js';
import { HALLS } from '../../src/view/halls.js';
import { MOODS } from '../../src/view/moods.js';
import { PLACES } from '../../src/view/places.js';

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
