import test from 'node:test';
import assert from 'node:assert/strict';
import { createJoke, JOKE } from '../../src/view/joke.js';

function record(random, seconds) {
  const joke = createJoke(random), out = [];
  for (let i = 0; i < seconds * 10; i++) out.push(joke.update(0.1));
  return out;
}

test('the six seven boards come, move and leave again', () => {
  for (const r of [0, 0.5, 0.999]) {
    const seen = record(() => r, 180);
    assert.equal(seen[0], null);
    assert.ok(seen.includes(0) && seen.includes(1));
    const shows = seen.filter((v, i) => v !== null && seen[i - 1] === null).length;
    assert.ok(shows >= 2, `${shows} shows`);
    const share = seen.filter((v) => v !== null).length / seen.length;
    assert.ok(share > 0.05 && share < 0.25, `share ${share}`);
  }
});

test('one show lasts about 6.7 seconds and a pause stops the time', () => {
  const joke = createJoke(() => 0);
  let shown = 0;
  for (let i = 0; i < 200; i++) if (joke.update(0.1) !== null) shown += 0.1;
  assert.ok(Math.abs(shown - JOKE.show) < 0.2, `${shown}`);
  const other = createJoke(() => 0);
  for (let i = 0; i < 1000; i++) assert.equal(other.update(0), null);
});
