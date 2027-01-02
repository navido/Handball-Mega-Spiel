// The score of a shoot-out in the match (src/ui/shootout.js), and what the game says about it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTS } from '../../src/shared/i18n.js';
import { createRng } from '../../src/shared/rng.js';
import { decider, nextTeam, throwAll, winnerOf } from '../../src/shared/shootout.js';
import { TEAMS } from '../../src/shared/teams.js';
import { excitement } from '../../src/audio/mix.js';
import { messageFor, resultOf } from '../../src/ui/logic.js';
import { dotsOf, rowsOf } from '../../src/ui/shootout.js';

const list = (text) => [...text].map((c) => c === 'x'); // x = goal, o = no goal

test('a dot for every throw, and always room for the next one', () => {
  assert.deepEqual(dotsOf([list('xo'), list('x')]), [['in', 'off', '', '', ''], ['in', '', '', '', '']]);
  assert.deepEqual(dotsOf([list('xxxxxo'), list('xxxxx')])[1], ['in', 'in', 'in', 'in', 'in', '']);
});

test('the next throw always has a waiting dot, and a long shoot-out stays five dots wide', () => {
  assert.deepEqual(dotsOf([list('xxxxx'), list('xxxxx')]).map((d) => d.length), [6, 6], 'nobody has won: there is a sixth one');
  for (let seed = 1; seed <= 60; seed++) {
    const rng = createRng(seed), first = seed % 2, all = throwAll(() => rng.chance(0.85), first), throws = [[], []];
    while (winnerOf(throws) === null) {
      const team = nextTeam(throws, first), rows = rowsOf({ throws, winner: null });
      for (const { dots } of rows) assert.equal(dots.length, 5);
      assert.ok(rows[team].now >= 0 && rows[team].dots[rows[team].now] === '', `seed ${seed}`);
      throws[team].push(all[team][throws[team].length]);
    }
    for (const { dots, now } of rowsOf({ throws, winner: winnerOf(throws) })) assert.deepEqual([dots.length, now], [5, -1]);
  }
});

test('short messages for a row of throws, and no six seven', () => {
  const teams = [TEAMS.blitz, TEAMS.germany], say = (ev) => messageFor(ev, teams);
  for (const team of [0, 1]) for (const type of ['shootout', 'seven', 'goal', 'sudden']) {
    const m = say({ type, team, player: team * 7 + 2, shootout: true, score: [7, 6] });
    for (const lang of ['de', 'en']) assert.ok(TEXTS[lang][m.key] && (!m.sub || TEXTS[lang][m.sub]), `${type} ${lang}`);
    assert.notEqual(m.key, 'msg.sixSeven');
  }
  assert.equal(say({ type: 'goal', team: 0, player: 2, score: [7, 6] }).key, 'msg.sixSeven'); // in the match it stays
  for (const team of [0, 1]) for (const type of ['seven', 'goal']) {
    const ev = { type, team, player: team * 7 + 2, score: [2, 1] };
    assert.ok(say({ ...ev, shootout: true }).ms < say(ev).ms, `${type} is over before the next walk`);
  }
  assert.notEqual(say({ type: 'shootout', team: 0 }).sub, say({ type: 'shootout', team: 1 }).sub);
});

test('the shoot-out decides who has won, and the hall is loud between the throws', () => {
  const score = [9, 9], shootout = [3, 4];
  for (const end of [{ score, shootout: { score: shootout } }, { score, shootout }]) assert.equal(resultOf(decider(end)), 'loss'); // state and event
  assert.equal(resultOf(decider({ score, shootout: null })), 'draw');
  assert.ok(excitement({ phase: 'shootout' }) > excitement({ phase: 'kickoff' }));
});
