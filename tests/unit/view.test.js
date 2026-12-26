import test from 'node:test';
import assert from 'node:assert/strict';
import { isSitting } from '../../src/view/bench.js';

test('a suspended player sits only at the side line', () => {
  assert.equal(isSitting({ out: 18, z: 3 }), false); // still running off the court
  assert.equal(isSitting({ out: 12, z: 11 }), true);
  assert.equal(isSitting({ out: 0, z: 11 }), false); // coming back
  assert.equal(isSitting({ out: 0, bench: true, z: 11 }), true); // substitute
});
