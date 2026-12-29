// The way through the world trip gets harder step by step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES } from '../../src/shared/world.js';
import { playMatch } from './sim-bots.js';

const N = Number(process.env.SIM_MATCHES) || 20;

// Goals of the child minus goals of the opponent, on average per match.
function lead(c, difficulty, skill, n = N) {
  let sum = 0;
  for (let seed = 1; seed <= n; seed++) { const [a, b] = playMatch({ seed: 300 + seed, difficulty, skill, level: c.level, style: c.style }).match.state.score; sum += a - b; }
  return sum / n;
}
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

test('later opponents are clearly harder: the child can feel it on every normal difficulty', () => {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const [first, middle, last] = [0, 4, 8].map((i) => mean(COUNTRIES.slice(i, i + 4).map((c) => lead(c, difficulty, 'average'))));
    console.log(`# ${difficulty}: lead ${first.toFixed(1)}, ${middle.toFixed(1)}, ${last.toFixed(1)}`);
    assert.ok(first > middle && middle > last, difficulty);
    assert.ok(first > last + 1, difficulty);
  }
});

test('"Legend" is always hard: the first country is harder than the last one on "hard"', () => {
  const last = COUNTRIES[COUNTRIES.length - 1];
  assert.ok(lead(COUNTRIES[0], 'legend', 'average', N * 2) < lead(last, 'hard', 'average', N * 2));
});
