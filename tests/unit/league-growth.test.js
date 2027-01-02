// The contract of league-growth.js. What happens over many seasons is measured here as well, as soon as it is more than a stub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUBS } from '../../src/shared/clubs.js';
import { grow } from '../../src/shared/league-growth.js';
import { createRng } from '../../src/shared/rng.js';

test('every club gets a strength, and the old ones stay untouched', () => {
  const clubs = Object.fromEntries(CLUBS.map((c) => [c.id, { strength: c.strength }])), old = structuredClone(clubs);
  const before = [1, 2, 3].map((l) => CLUBS.filter((c) => c.league === l).map((c) => c.id)), after = structuredClone(before);
  for (const l of [0, 1]) { const down = after[l].splice(-2), up = after[l + 1].splice(0, 2); after[l].push(...up); after[l + 1].unshift(...down); }
  const play = () => grow({ clubs, order: before.map((list) => list.slice(0, 10)), before, after, team: 'rostock', rng: createRng(4) }), grown = play();
  assert.ok(Object.entries(grown).every(([id, s]) => id in clubs && Number.isFinite(s)));
  assert.deepEqual(clubs, old);
  assert.deepEqual(play(), grown); // the same seed, the same strengths
});
