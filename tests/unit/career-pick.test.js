import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUBS, OWN } from '../../src/shared/clubs.js';
import { LEAGUES, LENGTHS } from '../../src/shared/league.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { isTooSoon, matchDots, pickHtml, tabStop, teamsIn, timeText, TURN_GUARD } from '../../src/ui/career/pick.js';

test('every league shows the own team first, and every club can be found once', () => {
  for (const league of LEAGUES) {
    const list = teamsIn(league);
    assert.equal(list[0], OWN);
    assert.equal(list.length, 19);
  }
  const clubs = LEAGUES.flatMap((league) => teamsIn(league).slice(1));
  assert.deepEqual(clubs, CLUBS.map((c) => c.id));
  for (const id of [OWN, ...clubs]) assert.equal(pickHtml.split(`data-club="${id}"`).length, 2, id);
});

test('the keyboard always reaches a team that is visible', () => {
  assert.equal(tabStop(1, 'kassel'), 'kassel');
  assert.equal(tabStop(3, 'kassel'), OWN);
  assert.equal(tabStop(2, OWN), OWN);
});

test('the time of a season is short and honest', () => {
  assert.deepEqual(LENGTHS.map((l) => timeText(l.minutes)), [
    ['career.pick.minutes', { n: 35 }], ['career.pick.hour', {}], ['career.pick.hour', {}], ['career.pick.hours', { n: 2 }],
  ]);
  for (const { minutes } of LENGTHS) for (const lang of ['de', 'en']) assert.ok(TEXTS[lang][timeText(minutes)[0]], `${lang} ${minutes}`);
});

test('there is one dot for each match, and two colours only for home and away', () => {
  for (const l of LENGTHS) {
    const dots = matchDots(l), back = dots.filter((d) => d === 'back').length;
    assert.equal(dots.length, l.matches);
    assert.equal(back, l.legs === 2 ? l.matches / 2 : 0);
  }
});

test('only the shortest season is the suggestion', () => {
  const cards = pickHtml.match(/<button[^>]*data-length=.*?<\/button>/g);
  assert.equal(cards.length, LENGTHS.length);
  const tips = cards.filter((c) => c.includes('career.pick.tip'));
  assert.equal(tips.length, 1);
  assert.ok(tips[0].includes(`data-length="${LENGTHS[0].id}"`));
  assert.equal(LENGTHS[0].matches, Math.min(...LENGTHS.map((l) => l.matches)));
});

test('a double tap on "next" does not start the career, the keyboard may be fast', () => {
  assert.equal(isTooSoon(1000, { detail: 2, timeStamp: 1000 + TURN_GUARD - 1 }), true);
  assert.equal(isTooSoon(1000, { detail: 1, timeStamp: 1000 + TURN_GUARD }), false);
  assert.equal(isTooSoon(1000, { detail: 0, timeStamp: 1001 }), false);
  assert.equal(isTooSoon(-Infinity, { detail: 1, timeStamp: 5 }), false);
});
