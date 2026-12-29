// The super throw: three goals in a row, then a turn in the air and a burning ball.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { STEP } from '../../src/shared/constants.js';
import { SUPER } from '../../src/sim/tuning.js';
import { SPIN, spinOf } from '../../src/view/anim-throw.js';
import { chooseHint, messageFor } from '../../src/ui/logic.js';
import { createBot, playMatch, teams } from './sim-bots.js';

const goals = (events) => events.filter((e) => e.type === 'goal');

test('three goals of HOME in a row bring one super throw, a goal of AWAY starts the count again', () => {
  let ready = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let row = 0, told = 0, have = false;
    playMatch({ seed, difficulty: 'normal', onStep: ({ state: s }, events) => {
      for (const e of goals(events)) {
        if (have) continue;
        row = e.team === 0 ? row + 1 : 0;
        if (row === SUPER.streak) { have = true; ready++; }
      }
      told += events.filter((e) => e.type === 'fire').length;
      assert.deepEqual([s.super.ready, s.super.streak], [have, row]);
      assert.ok(told <= 1 && (!told || have));
      if (!have) assert.ok(!s.super.can && !s.ball.fire);
      if (s.super.can) assert.ok(s.possession === 0 && s.phase === 'play');
    } });
  }
  assert.ok(ready >= 5, `${ready} matches with a super throw`);
});

test('without three goals the command is refused', () => {
  const m = createMatch({ seed: 1, teams });
  for (let i = 0; i < 600; i++) { m.step(STEP); assert.equal(m.command({ type: 'super' }), false); }
});

test('the super throw almost always scores, the ball burns into the net, and it is used up', () => {
  let thrown = 0, scored = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const m = createMatch({ seed, difficulty: ['easy', 'normal', 'hard', 'legend'][seed % 4], teams, halfSeconds: 40 }), s = m.state, bot = createBot(m, 'average', seed);
    Object.assign(s.super, { streak: 3, ready: true });
    let hot = false, spin = false, done = false, wait = 0;
    while (s.phase !== 'end' && wait < 4) {
      if (s.super.can && !hot && !spin) assert.equal(m.command({ type: 'super' }), true); else bot(STEP);
      m.step(STEP);
      if (s.players.some((p) => p.anim === 'spinshot')) spin = true;
      for (const e of m.drainEvents()) {
        if (e.type === 'shot' && e.fire) { hot = true; thrown++; assert.equal(e.team, 0); assert.deepEqual([s.super.ready, s.super.streak, s.ball.fire], [false, 0, true]); }
        if (e.type === 'goal' && hot && !done) { done = true; assert.equal(e.fire, true); assert.equal(s.ball.fire, true); scored++; }
      }
      if (hot) wait += STEP;
    }
    if (hot && s.super.streak === 0) assert.equal(s.super.ready, false);
    if (s.phase !== 'end') assert.ok(!s.ball.fire, 'the fire goes out');
  }
  console.log(`# ${scored} goals from ${thrown} super throws`);
  assert.ok(thrown >= 34 && scored / thrown > 0.85);
});

test('the picture turns the player once around until the ball leaves the hand', () => {
  assert.equal(SPIN, SUPER.windup);
  assert.ok(Math.abs(spinOf(0)) < 1e-9 && Math.abs(spinOf(SPIN) + 2 * Math.PI) < 1e-9 && Math.abs(spinOf(1) + 2 * Math.PI) < 1e-9);
});

test('the child is told what to do', () => {
  const s = { phase: 'play', possession: 0, shot: null, controlled: 0, players: [{ x: 12 }], ball: { mode: 'held' }, passOptions: [{ id: 2 }], super: { can: true } };
  assert.equal(chooseHint(s, { move: true, pass: true, shoot: true }), 'super');
  assert.equal(chooseHint(s, { move: true, pass: true, shoot: true, super: true }), null);
  assert.equal(messageFor({ type: 'fire', team: 0 }, teams).key, 'msg.fire');
  assert.equal(messageFor({ type: 'goal', team: 0, player: 2, score: [4, 1], fire: true }, teams).key, 'msg.superGoal');
  assert.equal(messageFor({ type: 'shot', team: 0 }, teams), null);
});
