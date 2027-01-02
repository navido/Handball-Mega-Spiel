// The contract of league-form.js. What form does over whole seasons is measured here as well.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FORM_DAYS, withForm } from '../../src/shared/league-form.js';
import { simulate } from '../../src/shared/league-sim.js';
import { fixtures } from '../../src/shared/league.js';
import { createRng } from '../../src/shared/rng.js';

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

const match = (goals, against, opponent = 0.5, home = true) => ({ goals, against, home, opponent });

test('wins help, defeats hurt, whoever the other team was, and a surprise counts more', () => {
  for (const level of [0.6, 0.8, 1]) for (const opponent of [0.6, 0.8, 1]) for (const home of [true, false]) for (let n = 1; n <= FORM_DAYS; n++) {
    assert.ok(withForm(level, Array(n).fill(match(9, 8, opponent, home))) > level);
    assert.ok(withForm(level, Array(n).fill(match(8, 9, opponent, home))) < level);
  }
  assert.ok(withForm(0.8, [match(9, 8, 1)]) > withForm(0.8, [match(9, 8, 0.6)]));
  assert.ok(withForm(0.8, [match(9, 8, 0.8, false)]) > withForm(0.8, [match(9, 8, 0.8, true)]));
  const win = match(9, 8), loss = match(8, 9);
  assert.ok(withForm(0.5, [win, loss]) > withForm(0.5, [loss, win]), 'the newest match counts most');
  assert.ok(withForm(0.5, [win, win, win]) > withForm(0.5, [win]), 'a run counts more than one win');
  assert.equal(withForm(0.5, [match(20, 1)]), withForm(0.5, [win]), 'only the points count, not the goals');
});

test('form never bridges more than a third of a league', () => {
  for (const level of [0, 0.35, 0.6, 1]) for (const opponent of [0, 0.35, 0.6, 1]) for (const [f, a] of [[9, 8], [8, 9]]) {
    const change = Math.abs(withForm(level, Array(FORM_DAYS).fill(match(f, a, opponent))) - level);
    assert.ok(change <= 0.35 / 2.4, `${change}`);
  }
  assert.ok(withForm(0.8, Array(FORM_DAYS).fill(match(9, 8, 0.8))) - 0.8 > 0.04, 'five wins are felt');
});

// Whole seasons of 18 teams, home and away, all simulated. The same chance with and without form.
function seasons(form, count) {
  const levels = Array.from({ length: 18 }, (_, i) => 1 - 0.4 * i / 17), plan = fixtures(18, 2), sum = { best: 0, weak: 0, long: 0, month: 0, form: levels.map(() => 0) };
  for (let seed = 1; seed <= count; seed++) {
    const rng = createRng(seed), last = levels.map(() => []), points = levels.map(() => 0);
    for (const day of plan) {
      const now = levels.map((level, i) => (form ? withForm(level, last[i].slice(0, FORM_DAYS)) : level));
      now.forEach((n, i) => { sum.form[i] += (n - levels[i]) / plan.length / count; });
      for (const [h, a] of day) {
        const [f, g] = simulate({ home: now[h], away: now[a], rng, league: 1 });
        last[h].unshift(match(f, g, levels[a], true)); last[a].unshift(match(g, f, levels[h], false));
        points[h] += f > g ? 2 : f === g ? 1 : 0; points[a] += f < g ? 2 : f === g ? 1 : 0;
      }
    }
    const champion = points.indexOf(Math.max(...points)), won = last.map((list) => list.map((m) => m.goals > m.against));
    if (champion === 0) sum.best++;
    if (champion >= 12) sum.weak++;
    sum.long += won.filter((w) => w.some((_, i) => i + 5 <= w.length && w.slice(i, i + 5).every(Boolean))).length / 18;
    sum.month += won.slice(12).filter((w) => w.some((_, i) => i + 5 <= w.length && w.slice(i, i + 5).filter(Boolean).length >= 4)).length / 6;
  }
  return { ...sum, best: sum.best / count, weak: sum.weak / count, long: sum.long / count, month: sum.month / count };
}

test('form brings runs and good months for weak teams, but strength still decides the season', () => {
  const without = seasons(false, 500), now = seasons(true, 500), text = JSON.stringify({ without, now });
  assert.ok(now.long > without.long + 0.02, `teams with five wins in a row: ${text}`);
  assert.ok(now.month > without.month * 1.2, `teams of the bottom third that win four of five matches: ${text}`);
  assert.ok(now.best > 0.33 && now.best > without.best - 0.12, `the strongest team is champion: ${text}`);
  assert.ok(now.weak <= 0.01, `a champion from the bottom third: ${text}`);
  // No snowball: over a whole season form is close to zero for the strong and for the weak.
  for (const n of now.form) assert.ok(Math.abs(n) < 0.01, text);
});
