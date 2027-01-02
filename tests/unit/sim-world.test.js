// Balance of the world trip: an average child can win everywhere on easy, and matches keep their length.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES } from '../../src/shared/world.js';
import { playMatch } from './sim-bots.js';

const N = Number(process.env.SIM_MATCHES) || 60; // the last country is won in about two of three matches, so fewer matches say nothing
function wins(country, difficulty, help = false) {
  let won = 0;
  for (let seed = 1; seed <= N; seed++) {
    const { match, real } = playMatch({ seed: 900 + seed, difficulty, level: country.level, style: country.style, help });
    assert.ok(real > 175 && real < 360, `${country.id} took ${real.toFixed(0)} s`);
    if (match.state.score[0] > match.state.score[1]) won++;
  }
  return won / N;
}

test('an average child wins in every country on easy', () => {
  for (const c of COUNTRIES) assert.ok(wins(c, 'easy') >= 0.6, c.id);
});

test('the last country is hard, and help after defeats works', () => {
  const last = COUNTRIES[COUNTRIES.length - 1], plain = wins(last, 'hard');
  assert.ok(plain < 0.5);
  assert.ok(wins(last, 'hard', true) > plain);
});
