// The contract of league-scorers.js. How real the scorers are is measured here as well, as soon as they are more than a stub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawScorers, rankScorers } from '../../src/shared/league-scorers.js';
import { createRng } from '../../src/shared/rng.js';

test('the scorers add up to the result, for every pair of teams', () => {
  for (let seed = 0; seed < 200; seed++) for (const [home, away] of [['kiel', 'own'], ['own', 'aue'], ['berlin', 'kassel']]) {
    const goals = [seed % 20, (seed * 7) % 20], draw = () => drawScorers({ home, away, goals, rng: createRng(seed), league: 1 }), scorers = draw();
    assert.deepEqual(scorers.map((c) => [c.length, c.reduce((a, b) => a + b, 0)]), [[7, goals[0]], [7, goals[1]]]);
    assert.ok(scorers.flat().every((n) => Number.isInteger(n) && n >= 0));
    assert.deepEqual(draw(), scorers); // the same seed, the same scorers
  }
});

test('the list: most goals first, the same place for the same goals, nobody without a goal', () => {
  const none = [0, 0, 0, 0, 0, 0, 0];
  const matches = [{ home: 'own', away: 'kiel', scorers: [[0, 3, 0, 0, 0, 0, 1], [0, 0, 5, 0, 0, 0, 0]] }, { home: 'aue', away: 'own', scorers: [none, [0, 2, 0, 0, 0, 0, 3]] }];
  const rows = rankScorers({ matches, team: 'own' });
  assert.deepEqual(rows.map((r) => [r.place, r.goals]), [[1, 5], [1, 5], [3, 4]]);
  assert.deepEqual(rows[2], { place: 3, id: 'own', player: 6, goals: 4, mine: true });
  assert.deepEqual(rows.find((r) => r.id === 'kiel'), { place: 1, id: 'kiel', player: 2, goals: 5, mine: false });
  assert.deepEqual(rankScorers({ matches: [], team: 'own' }), []);
});
