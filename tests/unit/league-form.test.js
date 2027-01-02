// The contract of league-form.js. What form does over whole seasons is measured here as well, as soon as it is more than a stub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FORM_DAYS, withForm } from '../../src/shared/league-form.js';

test('a team without matches plays as strong as it is, and form is always a number', () => {
  const match = (goals, against) => ({ goals, against, home: true, opponent: 0.5 });
  assert.ok(Number.isInteger(FORM_DAYS) && FORM_DAYS >= 1);
  for (const level of [0, 0.35, 1]) {
    assert.equal(withForm(level, []), level);
    for (let n = 1; n <= FORM_DAYS; n++) for (const [f, a] of [[12, 3], [7, 7], [3, 12]]) {
      const now = withForm(level, Array(n).fill(match(f, a)));
      assert.ok(Number.isFinite(now));
      assert.equal(withForm(level, Array(n).fill(match(f, a))), now);
    }
  }
});
