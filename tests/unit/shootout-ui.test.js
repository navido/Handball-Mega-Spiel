// The score of a shoot-out in the match (src/ui/shootout.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { dotsOf } from '../../src/ui/shootout.js';

const list = (text) => [...text].map((c) => c === 'x'); // x = goal, o = no goal

test('a dot for every throw, and always room for the next one', () => {
  assert.deepEqual(dotsOf([list('xo'), list('x')]), [['in', 'off', '', '', ''], ['in', '', '', '', '']]);
  assert.deepEqual(dotsOf([list('xxxxxo'), list('xxxxx')])[1], ['in', 'in', 'in', 'in', 'in', '']);
});
