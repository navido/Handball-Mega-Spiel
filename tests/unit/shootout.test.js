// The rules of a seven-metre shoot-out, and the shoot-out of the sim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../src/shared/rng.js';
import { goalsOf, isResult, nextTeam, throwAll, THROWS, winnerOf } from '../../src/shared/shootout.js';
import { createMatch } from '../../src/sim/index.js';

const list = (text) => [...text].map((c) => c === 'x'); // x = goal, o = no goal

test('five throws each, it ends as soon as nobody can catch up, then one by one', () => {
  for (const [a, b, winner] of [
    ['', '', null], ['xxxxx', 'xxxxx', null], ['xxxxx', 'xxxxo', 0], ['xxxxo', 'xxxxx', 1],
    ['xxx', 'ooo', 0], ['xxx', 'oo', null], ['xxxx', 'xoo', 0], ['ooo', 'xxx', 1], ['oox', 'xxx', null], ['ooox', 'xxx', 1], ['oooo', 'xx', 1],
    ['xxxxxx', 'xxxxx', null], ['xxxxxx', 'xxxxxo', 0], ['xxxxxo', 'xxxxxx', 1], ['xxxxxo', 'xxxxxo', null],
  ]) assert.equal(winnerOf([list(a), list(b)]), winner, `${a} ${b}`);
});

test('the teams take turns, and every shoot-out has a winner', () => {
  assert.deepEqual([nextTeam([[], []], 1), nextTeam([[], [true]], 1), nextTeam([[true], [true]], 1)], [1, 0, 1]);
  const rng = createRng(4), lengths = new Set();
  for (let i = 0; i < 2000; i++) {
    const first = i % 2, throws = throwAll(() => rng.chance(0.7), first), [a, b] = throws.map((l) => l.length), goals = goalsOf(throws);
    assert.ok(a === b || (first ? b - a : a - b) === 1, `${a} ${b}`);
    assert.equal(winnerOf(throws), Number(goals[1] > goals[0]));
    assert.ok(isResult(goals));
    lengths.add(Math.max(a, b));
  }
  assert.ok(lengths.has(THROWS - 1) && lengths.has(THROWS) && lengths.has(THROWS + 2));
  for (const bad of [null, undefined, [1, 1], [1], [1, 2, 3], [-1, 2], ['1', 2], 'ab']) assert.equal(isResult(bad), false);
});

const play = (options, score) => {
  const match = createMatch({ seed: 3, halfSeconds: 2, ...options }), events = [];
  for (let i = 0; i < 60 * 600 && match.state.phase !== 'end'; i++) {
    if (match.state.phase === 'halftime') match.command({ type: 'resume' });
    if (!match.state.shootout) match.state.score.splice(0, 2, ...score);
    match.step(1 / 60); events.push(...match.drainEvents());
  }
  return { state: match.state, events };
};

test('a draw leads to a shoot-out only when the match asks for it', () => {
  for (const [options, score] of [[{}, [9, 9]], [{ shootout: true }, [9, 8]], [{ shootout: true, duel: true }, [9, 9]]]) {
    const { state, events } = play(options, score);
    assert.deepEqual([state.phase, state.shootout], ['end', null]);
    assert.ok(!events.some((e) => e.type === 'shootout' || e.type === 'throw') && !('shootout' in events.at(-1)));
  }
});

// The contract of docs/architecture.md, "Shoot-out". It holds for the stub and for the real one.
test('the shoot-out decides the match and leaves its score alone', () => {
  const winners = new Set(), starters = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const { state, events } = play({ seed, shootout: true }, [9, 9]), { shootout } = state, throws = events.filter((e) => e.type === 'throw');
    assert.equal(state.phase, 'end');
    assert.deepEqual(state.score, [9, 9]);
    assert.deepEqual(shootout.score, goalsOf(shootout.throws));
    assert.equal(shootout.winner, winnerOf(shootout.throws));
    assert.ok(shootout.winner === 0 || shootout.winner === 1);
    assert.deepEqual(events.filter((e) => e.type === 'shootout').map((e) => e.team), [shootout.first]);
    assert.equal(throws[0].team, shootout.first);
    for (const i of [0, 1]) assert.deepEqual(throws.filter((e) => e.team === i).map((e) => e.good), shootout.throws[i]);
    assert.ok(throws.every((e) => Math.floor(e.player / 7) === e.team && e.player % 7 !== 0), 'the keeper does not throw');
    assert.deepEqual(throws.at(-1).score, shootout.score);
    assert.deepEqual(events.filter((e) => e.type === 'end').map((e) => [e.score, e.shootout]), [[[9, 9], shootout.score]]);
    winners.add(shootout.winner); starters.add(shootout.first);
  }
  assert.deepEqual([winners.size, starters.size], [2, 2]);
  assert.deepEqual(play({ seed: 5, shootout: true }, [7, 7]).state.shootout, play({ seed: 5, shootout: true }, [7, 7]).state.shootout);
});
