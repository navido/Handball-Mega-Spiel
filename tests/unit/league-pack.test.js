import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack } from '../../src/shared/league-pack.js';
import { createRng } from '../../src/shared/rng.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const share = (goals, rng) => { const counts = Array(7).fill(0); for (let i = 0; i < goals; i++) counts[Math.floor(rng.next() * 7)]++; return counts; };

test('every number of goals comes back as it was, up to 99', () => {
  const rng = createRng(1);
  for (let goals = 0; goals <= 99; goals++) for (const counts of [share(goals, rng), share(goals, rng), [goals, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, goals]]) assert.deepEqual(unpack(pack(counts), [goals]), [counts]);
});

test('two different shares never look the same', () => {
  const seen = new Set();
  for (let n = 0; n < 5 ** 7; n++) { const counts = [...n.toString(5).padStart(7, '0')].map(Number); if (sum(counts) === 4) seen.add(pack(counts)); }
  assert.equal(seen.size, 210); // all ways to share 4 goals among 7 players
});

test('it is short, and teams can stand one after the other', () => {
  const rng = createRng(2), teams = [3, 0, 8, 20, 21, 9].map((goals) => share(goals, rng));
  assert.deepEqual(teams.map((c) => pack(c).length), [2, 1, 2, 3, 4, 3]);
  assert.deepEqual(unpack(teams.map(pack).join(''), teams.map(sum)), teams);
});

test('what does not fit to the result is null', () => {
  const text = pack([0, 1, 2, 3, 1, 1, 1]);
  for (const bad of [undefined, null, 5, [], '', 'A', `${text}A`, '??', 'ä1', '__']) assert.equal(unpack(bad, [9]), null, String(bad));
  assert.equal(unpack('__', [8]), null); // letters that exist, but no way has this number
});
