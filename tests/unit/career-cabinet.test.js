// The trophy cabinet (src/ui/career/cabinet.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { careerIn, playUntil } from '../../dev/ui/states.js';
import { nextSeason } from '../../src/shared/league.js';
import { trophiesOf } from '../../src/ui/career/cabinet.js';

test('the trophy cabinet: promotions, titles and cups of every season, the newest first', () => {
  assert.deepEqual(trophiesOf(careerIn('watch')), []);
  assert.deepEqual(trophiesOf(careerIn('won')), [{ season: 4, kind: 'euro', league: null }, { season: 3, kind: 'league', league: 1 }, { season: 2, kind: 'up', league: 1 }, { season: 1, kind: 'up', league: 2 }]);
  assert.equal(trophiesOf(careerIn('years')).filter((x) => x.kind === 'euro').length, 2);
});

test('a trophy is there as soon as it is won, and stays when the next season starts', () => {
  const over = playUntil(careerIn('won'), () => false);
  assert.deepEqual(trophiesOf(over), trophiesOf(nextSeason(over)));
  assert.deepEqual(trophiesOf(over).slice(0, 2).map((x) => [x.season, x.kind]), [[4, 'euro'], [4, 'league']]);
});
