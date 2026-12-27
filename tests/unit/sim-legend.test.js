// The mode "legend": the opponent learns from the child. See src/sim/legend.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { goalChance } from '../../src/sim/ball.js';
import { STEP } from '../../src/shared/constants.js';
import { DIFFICULTY, tune } from '../../src/sim/tuning.js';
import { known, learnSave, learnShot, newLessons, patienceOf, shotSide } from '../../src/sim/legend.js';
import { playMatch } from './sim-bots.js';

const fake = (diff = {}, score = [0, 0]) => ({ diff: { ...tune({ difficulty: 'legend' }), ...diff }, lessons: newLessons(), state: { score, players: [] }, rng: { chance: (p) => p > 0.3, sign: () => 1 } });

test('the keeper knows a corner after a shot, and forgets it again', () => {
  const m = fake(), corner = [1.2, 1.6], other = [-1.2, 0.3];
  assert.equal(known(m, ...corner), 0);
  learnShot(m, ...corner);
  const once = known(m, ...corner);
  assert.ok(once > 0.5 && known(m, ...other) === 0);
  learnShot(m, ...corner);
  assert.ok(known(m, ...corner) > once && known(m, ...corner) <= 1);
  for (let i = 0; i < 4; i++) learnShot(m, ...other);
  assert.equal(known(m, ...corner), 0);
  assert.ok(known(m, ...other) > 0.99);
});

test('the aim marker shows what the keeper has learned', () => {
  const chance = (m, z) => goalChance(m, { team: 0, x: 13, z: 0 }, z, 1.6);
  const m = fake(), start = chance(m, 1.1);
  learnShot(m, 1.1, 1.6);
  assert.ok(chance(m, 1.1) < start - 0.2, 'the same corner is worse now');
  assert.equal(chance(m, -1.1), start, 'the other corner is as good as before');
  const hard = fake({ memory: 0 });
  learnShot(hard, 1.1, 1.6);
  assert.equal(chance(hard, 1.1), start);
});

test('in a match the keeper saves known shots, and the child hears why', () => {
  let tips = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const { events } = playMatch({ seed, difficulty: 'legend' });
    events.forEach((e, i) => { if (e.type === 'tactic' && e.plan === 'memory') { tips++; assert.equal(events[i - 1].type, 'save'); assert.equal(e.team, 1); } });
  }
  assert.ok(tips > 6, `${tips} tips`);
});

test('AWAY shoots to the side where the child saves less', () => {
  const m = fake({ read: 1 });
  assert.equal(shotSide(m, -1), -1, 'an open corner is more important');
  for (let i = 0; i < 3; i++) learnSave(m, -1, true);
  assert.equal(shotSide(m, 0), -1);
  for (let i = 0; i < 6; i++) learnSave(m, -1, false);
  assert.equal(shotSide(m, 0), 1);
});

test('AWAY hurries only while it is behind', () => {
  assert.equal(patienceOf(fake({}, [2, 2])), 1);
  assert.equal(patienceOf(fake({}, [1, 4])), 1);
  assert.ok(patienceOf(fake({}, [5, 1])) < patienceOf(fake({}, [2, 1])));
});

test('press: a second defender comes to the ball, and the child gets a warning first', () => {
  let near = 0, plain = 0, n = 0, k = 0, warnings = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let press = false, since = 0;
    playMatch({ seed, difficulty: 'legend', skill: 'average', onStep: ({ state: s }, events) => {
      for (const e of events) if (e.type === 'tactic' && e.plan === 'press') { assert.equal(s.possession, 0); press = true; since = 0; warnings++; }
      if (s.possession === 1 || s.phase !== 'play') { press = false; return; }
      const c = s.players[s.ball.owner];
      if (!c || c.role === 'GK' || Math.hypot(20 - c.x, c.z) > 10.5) return;
      const count = s.players.filter((p) => p.team === 1 && p.role !== 'GK' && !p.bench && p.out === 0 && Math.hypot(p.x - c.x, p.z - c.z) < 2.6).length;
      if (press) { since += STEP; if (since > 1) { near += count; n++; } } else { plain += count; k++; }
    } });
  }
  console.log(`# press: ${(near / n).toFixed(2)} defenders at the ball, without ${(plain / k).toFixed(2)}, ${(warnings / 12).toFixed(1)} warnings per match`);
  assert.ok(warnings > 12 && near / n > plain / k + 0.3);
});

test('same seed, same match, and the other modes know no tactics', () => {
  const run = (difficulty) => { const r = playMatch({ seed: 11, difficulty, skill: 'good' }); return JSON.stringify([r.events, r.match.state]); };
  assert.equal(run('legend'), run('legend'));
  for (const d of ['easy', 'normal', 'hard']) {
    for (const k of ['memory', 'read', 'press', 'rush']) assert.equal(tune({ difficulty: d, level: 1, style: 'power' })[k], 0, `${d} ${k}`);
    assert.ok(!run(d).includes('"tactic"'));
  }
  assert.deepEqual(Object.keys(DIFFICULTY.hard).filter((k) => !(k in DIFFICULTY.legend)), []);
});
