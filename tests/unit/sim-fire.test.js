// On fire: three goals in a row, then every throw is a spin throw until the other team scores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { goalChance } from '../../src/sim/ball.js';
import { STEP } from '../../src/shared/constants.js';
import { FIRE, tune } from '../../src/sim/tuning.js';
import { SPIN, spinOf } from '../../src/view/anim-throw.js';
import { messageFor } from '../../src/ui/logic.js';
import { createBot, playMatch, teams } from './sim-bots.js';

test('three goals in a row set a team on fire, a goal of the other team puts it out', () => {
  const lit = [0, 0];
  for (let seed = 1; seed <= 48; seed++) {
    let team = null, n = 0, fire = null, told = 0, due = 0;
    playMatch({ seed, difficulty: 'normal', onStep: ({ state: s }, events) => {
      for (const e of events) {
        if (e.type === 'goal') {
          n = e.team === team ? n + 1 : 1; team = e.team;
          if (fire === 1 - team) fire = null;
          if (n === FIRE.streak) { fire = team; due++; lit[team]++; }
        }
        if (e.type === 'fire') { told++; assert.equal(e.team, fire); }
      }
      assert.equal(s.fire, fire);
      assert.ok(told <= due);
      if (fire === null && s.ball.mode === 'held') assert.equal(s.ball.fire, false);
    } });
  }
  assert.ok(lit[0] > 10 && lit[1] > 10, `HOME ${lit[0]}, AWAY ${lit[1]}`);
});

// A shot from close by never flies shorter than this, so that a child can still react. There the fire cannot make it faster.
const SHORTEST = [0.25, 0.42];

// Plays with a team that always burns or never does.
function play(fire, seeds) {
  const r = { shots: [0, 0], goals: [0, 0], speed: [0, 0], far: [0, 0] };
  for (let seed = 1; seed <= seeds; seed++) {
    const m = createMatch({ seed, difficulty: 'normal', teams, halfSeconds: 60 }), s = m.state, bot = createBot(m, 'average', seed);
    while (s.phase !== 'end') {
      s.fire = fire; bot(STEP / s.slowmo); m.step(STEP);
      for (const e of m.drainEvents()) {
        if (e.type === 'shot') { r.shots[e.team]++; if (s.shot && s.shot.t + s.shot.eta > SHORTEST[e.team] + 0.005) { r.far[e.team]++; r.speed[e.team] += Math.hypot(s.ball.vx, s.ball.vz); } assert.equal(!!e.fire, fire === e.team); }
        if (e.type === 'goal') r.goals[e.team]++;
      }
    }
  }
  return { rate: r.goals.map((g, i) => g / r.shots[i]), speed: r.speed.map((v, i) => v / r.far[i]) };
}

test('burning shots are about 20 % faster and go in more often, but not always, for both teams', () => {
  const cold = play(null, 60);
  for (const team of [0, 1]) {
    const hot = play(team, 60), more = hot.rate[team] / cold.rate[team], fast = hot.speed[team] / cold.speed[team];
    console.log(`# team ${team}: goals ${(cold.rate[team] * 100).toFixed(0)} -> ${(hot.rate[team] * 100).toFixed(0)} %, speed x ${fast.toFixed(2)}`);
    assert.ok(more > 1.07 && more < 1.35 && hot.rate[team] < 0.9, `${more}`);
    assert.ok(fast > 1.17 && fast < 1.23, `${fast}`);
  }
});

test('the aim marker knows the fire, and a far shot rarely goes in', () => {
  for (const difficulty of ['easy', 'normal', 'hard', 'legend']) {
    const at = (x, fire) => goalChance({ diff: tune({ difficulty }), lessons: { shots: [] }, state: { fire, players: [] }, body: [] }, { team: 0, x, z: 0 }, 1.2, 1.7);
    assert.ok(Math.abs(at(12, 0) / at(12, null) - FIRE.goal) < 0.01 || at(12, 0) === 0.97, difficulty);
    assert.ok(at(2, 0) < 0.35, `${difficulty}: ${at(2, 0)}`);
    assert.ok(at(2, 0) < at(8, 0) && at(8, 0) < at(12, 0));
  }
});

test('only a burning HOME team may shoot from far away, and it is a spin throw', () => {
  for (const fire of [null, 0]) {
    const m = createMatch({ seed: 3, teams }), s = m.state;
    for (let i = 0; i < 1200 && !(s.phase === 'play' && s.ball.owner > 0 && s.possession === 0 && s.ball.x > 1.5 && s.ball.x < 4); i++) { s.fire = fire; m.step(STEP); }
    const id = s.ball.owner, ok = m.command({ type: 'shoot', z: 1, h: 0.5 });
    assert.equal(ok, fire === 0);
    if (ok) assert.equal(s.players[id].anim, 'spinshot');
  }
});

test('the picture turns the player once around until the ball leaves the hand', () => {
  assert.deepEqual(SPIN, FIRE.windup);
  for (const team of [0, 1]) for (const [t, turn] of [[0, 0], [SPIN[team], 1], [1, 1]]) assert.ok(Math.abs(spinOf(t, team) + 2 * Math.PI * turn) < 1e-9);
});

test('the child hears who burns and how it ends', () => {
  assert.equal(messageFor({ type: 'fire', team: 0 }, teams).key, 'msg.fire');
  assert.equal(messageFor({ type: 'fire', team: 1 }, teams).sub, 'msg.fireThemSub');
  assert.equal(messageFor({ type: 'goal', team: 0, player: 2, score: [4, 1], fire: true }, teams).key, 'msg.superGoal');
  assert.equal(messageFor({ type: 'goal', team: 1, player: 9, score: [1, 4], fire: true }, teams).key, 'msg.conceded');
});
