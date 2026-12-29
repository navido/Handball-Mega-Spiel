// What test children have reported: the own keeper held every ball, and sometimes a player stood in the goal area.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { STEP } from '../../src/shared/constants.js';
import { createBot, playMatch, teams } from './sim-bots.js';

const LEVELS = ['easy', 'normal', 'hard', 'legend'];
const goalDist = (x, z, side) => Math.hypot(20 * side - x, Math.max(0, Math.abs(z) - 1.5));
const make = (seed, difficulty, halfSeconds) => createMatch({ seed, difficulty, teams, halfSeconds });

test('the own keeper cannot hold every ball: often it bounces off, as at the opponent', () => {
  const saves = [0, 0], loose = [0, 0];
  for (let seed = 1; seed <= 30; seed++) playMatch({ seed, difficulty: LEVELS[seed % 3], skill: 'good', onStep: ({ state: s }, events) => {
    for (const e of events) if (e.type === 'save') { saves[e.team]++; if (s.ball.mode === 'loose') loose[e.team]++; }
  } });
  console.log(`# the ball bounces off: HOME ${loose[0]} of ${saves[0]}, AWAY ${loose[1]} of ${saves[1]}`);
  assert.ok(loose[0] / saves[0] > 0.33 && loose[0] / saves[0] < 0.6);
  assert.ok(loose[1] > 0);
});

test('nobody stands in the goal area during half-time or after the end', () => {
  let late = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = make(seed, LEVELS[seed % 4], 25), s = m.state, bot = createBot(m, ['average', 'runner', 'good'][seed % 3], seed);
    for (const phase of ['halftime', 'end']) {
      while (s.phase !== phase) { bot(STEP); m.step(STEP); m.drainEvents(); if (s.phase === 'halftime' && phase === 'end') m.command({ type: 'resume' }); }
      const inside = () => s.players.filter((p) => p.role !== 'GK' && !p.bench && p.out === 0 && Math.min(goalDist(p.x, p.z, 1), goalDist(p.x, p.z, -1)) < 6);
      if (inside().length) late++;
      for (let i = 0; i < 90; i++) m.step(STEP);
      assert.deepEqual(inside().map((p) => p.id), [], `seed ${seed}, ${phase}`);
      assert.ok(s.players.every((p) => p.y === 0), 'nobody hangs in the air');
      if (phase === 'end') assert.ok(s.players.every((p) => p.bench || p.out > 0 || ['cheer', 'sad'].includes(p.anim)), 'everybody is happy or sad');
    }
  }
  assert.ok(late > 0, 'the whistle came while somebody was in the area, otherwise this test shows nothing');
});
