// The screen of the Eurotops (src/ui/career/euro.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { careerIn } from '../../dev/ui/states.js';
import { firstView, noteOf } from '../../src/ui/career/euro.js';

test('the screen of the Eurotops says what it means for the child', () => {
  const note = (kind) => noteOf(careerIn(kind));
  assert.deepEqual(['watch', 'draw', 'out', 'final', 'won'].map(note), ['career.euro.goal', 'career.euro.in', 'career.euro.out', 'career.euro.in', 'career.euro.won']);
  assert.deepEqual(['draw', 'groups', 'quarter', 'won'].map((k) => firstView(careerIn(k).season.euro)), ['groups', 'groups', 'tree', 'tree']);
  assert.equal(firstView(null), 'groups');
});
