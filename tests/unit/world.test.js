import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProgress, COUNTRIES, isLegendOpen, isOpen, legendWins, lockedBy, needsHelp, nextCountry, playable, recordResult, totalStars, worldCup, cupGoal } from '../../src/shared/world.js';
import { PATTERNS } from '../../src/shared/team.js';
import { SHAPES, SYMBOLS } from '../../src/shared/crest.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { STYLES, tune, DIFFICULTY } from '../../src/sim/tuning.js';
import { HALLS } from '../../src/view/halls.js';

const empty = cleanProgress(null);

test('every country is complete', () => {
  assert.equal(COUNTRIES.length, 12);
  for (const c of COUNTRIES) {
    assert.ok(TEXTS.de[`country.${c.id}`] && TEXTS.de[`style.${c.style}`], c.id);
    assert.ok(STYLES[c.style] && HALLS[c.id] && c.team.id === c.id, c.id);
    assert.equal(c.team.players.length, 7);
    assert.equal(new Set(c.team.players.map((p) => p.nr)).size, 7, c.id);
    assert.ok(c.team.players.every((p) => p.name && p.look.skin && p.look.hair && p.look.hairStyle), c.id);
    assert.ok(SHAPES[c.team.crest.shape] && SYMBOLS[c.team.crest.symbol] && PATTERNS.includes(c.team.pattern), c.id);
    assert.ok(c.rewards.symbols.length + c.rewards.patterns.length > 0, c.id);
    for (const s of c.rewards.symbols) assert.ok(SYMBOLS[s], s);
    for (const p of c.rewards.patterns) assert.ok(PATTERNS.includes(p), p);
  }
});

test('the whole trip: each win opens exactly one country', () => {
  let p = empty;
  COUNTRIES.forEach((c, i) => {
    assert.equal(nextCountry(p), c.id);
    assert.deepEqual(COUNTRIES.filter((l) => isOpen(p, l.id)).length, i + 1);
    const r = recordResult(p, c.id, [3, 2], 'easy');
    assert.deepEqual([r.stars, r.next, r.finished, r.rewards], [1, COUNTRIES[i + 1]?.id ?? null, i === 11, c.rewards]);
    p = r.progress;
  });
  assert.equal(totalStars(p), 12);
  assert.equal(nextCountry(p), 'denmark');
});

test('only the best win counts and prizes come once', () => {
  let r = recordResult(empty, 'germany', [5, 1], 'hard');
  assert.equal(r.progress.stars.germany, 3);
  r = recordResult(r.progress, 'germany', [5, 1], 'easy');
  assert.deepEqual([r.progress.stars.germany, r.stars, r.next, r.rewards], [3, 1, null, null]);
  assert.deepEqual(empty, { stars: {}, losses: {} }); // not changed in place
});

test('two defeats bring help, a draw does not, a win ends it', () => {
  let p = recordResult(empty, 'germany', [2, 2], 'easy').progress;
  assert.deepEqual(p, empty);
  p = recordResult(p, 'germany', [0, 1], 'easy').progress;
  assert.equal(needsHelp(p, 'germany'), false);
  p = recordResult(p, 'germany', [0, 1], 'easy').progress;
  assert.equal(needsHelp(p, 'germany'), true);
  assert.equal(needsHelp(recordResult(p, 'germany', [2, 1], 'easy').progress, 'germany'), false);
});

test('prizes stay locked until the win, all other choices are free', () => {
  assert.equal(lockedBy(empty, 'symbols', 'anchor'), 'germany');
  assert.equal(lockedBy(recordResult(empty, 'germany', [1, 0], 'easy').progress, 'symbols', 'anchor'), null);
  for (const s of ['bolt', 'fox', 'shark', 'paw', 'star', 'crown', 'flame', 'heart']) assert.equal(lockedBy(empty, 'symbols', s), null);
  for (const s of ['sides', 'stripes', 'hoops', 'sash', 'half']) assert.equal(lockedBy(empty, 'patterns', s), null);
});

test('the mode "legend" opens with the first win in the last country', () => {
  let p = empty;
  for (const c of COUNTRIES) {
    assert.equal(isLegendOpen(p), false, c.id);
    assert.equal(playable(p, 'legend'), 'hard', 'a saved choice that is still locked');
    p = recordResult(p, c.id, [2, 1], 'easy').progress;
  }
  assert.ok(isLegendOpen(p));
  assert.deepEqual(['easy', 'normal', 'hard', 'legend', 'toString', undefined].map((d) => playable(p, d)), ['easy', 'normal', 'hard', 'legend', 'easy', 'easy']);
  const r = recordResult(p, 'germany', [2, 1], 'legend');
  assert.deepEqual([r.stars, r.progress.stars.germany, legendWins(r.progress)], [4, 4, 1]);
  assert.equal(totalStars(r.progress), 3 + 11); // it counts as three stars
});

test('all wins as a legend bring the diamond cup', () => {
  const all = (n) => ({ stars: Object.fromEntries(COUNTRIES.map((c) => [c.id, n])), losses: {} });
  assert.deepEqual([1, 2, 3, 4].map((n) => worldCup(all(n))), [1, 2, 3, 4]);
  assert.deepEqual(cupGoal(all(3)), { level: 4, done: 0, of: 12 });
  assert.equal(cupGoal(all(4)), null);
  const last = { ...all(4), stars: { ...all(4).stars, japan: 3 } };
  assert.equal(recordResult(last, 'japan', [3, 2], 'legend').cup, 4);
});

test('new countries take nothing away from a child who has won the old ones', () => {
  const old = ['germany', 'australia', 'usa', 'japan', 'brazil', 'egypt', 'norway', 'france', 'denmark'];
  let p = cleanProgress({ stars: Object.fromEntries(old.map((id) => [id, 3])), losses: {} });
  assert.equal(worldCup(p), 3, 'the golden cup stays');
  assert.ok(isLegendOpen(p) && old.every((id) => isOpen(p, id)));
  assert.equal(nextCountry(p), 'kenya');
  for (const id of ['kenya', 'india', 'iceland']) {
    assert.ok(isOpen(p, id), id);
    p = cleanProgress(JSON.parse(JSON.stringify(recordResult(recordResult(p, id, [0, 1], 'easy').progress, id, [2, 1], 'easy').progress)));
    assert.equal(worldCup(p), 3, `after an easy win in ${id}`);
  }
  assert.deepEqual(cupGoal(p), { level: 4, done: 0, of: 12 });
  assert.equal(worldCup(cleanProgress({ stars: { denmark: 3 } })), 0);
  assert.equal(worldCup(cleanProgress({ stars: {}, cup: 'x' })), 0);
});

test('every country is stronger than the one before, on every difficulty', () => {
  for (const difficulty of Object.keys(DIFFICULTY)) {
    const all = COUNTRIES.map((c) => tune({ difficulty, level: c.level }));
    for (let i = 1; i < all.length; i++) {
      for (const k of ['keeperCorner', 'awayShotSpeed', 'defSpeed', 'cover']) assert.ok(all[i][k] > all[i - 1][k], `${COUNTRIES[i].id} ${k}`);
      assert.ok(all[i].goodSave < all[i - 1].goodSave && all[i].clearWait <= all[i - 1].clearWait, COUNTRIES[i].id);
    }
  }
});

test('broken progress is repaired', () => {
  for (const raw of [undefined, 4, 'x', [], { stars: 3 }, { stars: { mars: 2, germany: 'a', usa: -1, japan: 1.5 } }]) assert.deepEqual(cleanProgress(raw), empty);
  assert.deepEqual(cleanProgress({ stars: { germany: 99 }, losses: { usa: 50 } }), { stars: { germany: 4 }, losses: { usa: 9 } });
});

test('level and help change the strength, chances stay chances', () => {
  for (const [k, v] of Object.entries(DIFFICULTY.easy)) assert.equal(tune({ difficulty: 'easy' })[k], v, k);
  for (const difficulty of Object.keys(DIFFICULTY)) {
    const at = (level, help) => tune({ difficulty, level, help });
    assert.ok(at(1).keeperCorner > at(0).keeperCorner && at(0).keeperCorner > at(0, true).keeperCorner);
    for (const { level, style } of COUNTRIES) for (const help of [false, true]) {
      const d = tune({ difficulty, level, style, help });
      for (const k of ['awayOff', 'autoSave', 'goodSave', 'keeperCorner', 'keeperCentre', 'intercept', 'tackleSteal', 'steal', 'tapBlock']) assert.ok(d[k] > 0 && d[k] < 1, `${style} ${k}`);
      assert.ok(d.awayShotSpeed > 10 && d.awayShotSpeed < 21, style);
    }
  }
});
