// Plays many matches with simple bots, prints a table and checks the balance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playMatch } from './sim-bots.js';

// SIM_MATCHES=100 gives a more exact table.
const N = Number(process.env.SIM_MATCHES) || 40;

const LEVELS = ['easy', 'normal', 'hard', 'legend'];

test('balance: idle loses, an average child wins on easy, 2 to 4 minutes', () => {
  const table = {};
  for (const difficulty of LEVELS) {
    for (const skill of ['idle', 'average', 'runner', 'good']) {
      const r = { home: 0, away: 0, win: 0, draw: 0, minutes: 0 };
      for (let seed = 1; seed <= N; seed++) {
        const { match, real } = playMatch({ seed: seed + 500, difficulty, skill });
        const [h, a] = match.state.score;
        r.home += h / N; r.away += a / N;
        r.win += (h > a) * 100 / N; r.draw += (h === a) * 100 / N;
        r.minutes += real / 60 / N;
        assert.ok(real > 115 && real < 240, `match ${seed} took ${real.toFixed(0)} s`);
      }
      table[`${difficulty} ${skill}`] = r;
    }
  }
  console.log('# level, child      goals H:A    total  won  drawn  minutes');
  for (const [k, r] of Object.entries(table)) {
    console.log(`# ${k.padEnd(16)} ${r.home.toFixed(1).padStart(5)}:${r.away.toFixed(1).padEnd(5)} ${(r.home + r.away).toFixed(1).padStart(6)} ${r.win.toFixed(0).padStart(4)}% ${r.draw.toFixed(0).padStart(4)}% ${r.minutes.toFixed(2).padStart(7)}`);
  }
  for (const d of LEVELS) {
    assert.ok(table[`${d} idle`].win < 30, 'an idle child usually loses');
    assert.ok(table[`${d} good`].win > table[`${d} average`].win - 5);
    const t = table[`${d} average`];
    assert.ok(t.home + t.away > 8 && t.home + t.away < 25);
  }
  // Steering helps, but running alone must not win every match on every level.
  assert.ok(table['easy runner'].win > 70 && table['hard runner'].win < 90);
  assert.ok(table['easy average'].win > 70);
  assert.ok(table['easy average'].win > table['hard average'].win);
  // The fourth mode is clearly harder, but a good child still wins more often than not.
  for (const skill of ['average', 'runner']) assert.ok(table[`hard ${skill}`].win > table[`legend ${skill}`].win + 10, skill);
  assert.ok(table['legend good'].win > 55 && table['legend good'].win < table['hard good'].win);
});
