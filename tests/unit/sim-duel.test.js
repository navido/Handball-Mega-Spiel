import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { STEP } from '../../src/shared/constants.js';
import { mirrorCommand, mirrorState } from '../../src/net/mirror.js';
import { createBot, playDuel, teams } from './sim-bots.js';

test('a duel is fair and has goals and saves on both sides', () => {
  const goals = [0, 0], saves = [0, 0], shots = [0, 0], steals = [0, 0], held = [0, 0], loose = [0, 0], n = 40;
  for (let seed = 1; seed <= n; seed++) {
    const { state } = playDuel({ seed, onStep: (m, now) => { for (const e of now) if (e.type === 'save') (m.state.ball.mode === 'loose' ? loose : held)[e.team]++; } });
    for (const t of [0, 1]) { goals[t] += state.stats[t].goals; saves[t] += state.stats[t].saves; shots[t] += state.stats[t].shots; steals[t] += state.stats[t].steals; }
  }
  const text = `goals ${goals}, saves ${saves}, shots ${shots}, steals ${steals}, rebounds ${loose}`;
  assert.ok(Math.abs(goals[0] - goals[1]) < 0.15 * (goals[0] + goals[1]), text);
  const rebound = [0, 1].map((t) => loose[t] / (loose[t] + held[t]));
  assert.ok(Math.abs(rebound[0] - rebound[1]) < 0.12, text); // the keeper of HOME once let go of twice as many balls
  for (const t of [0, 1]) { assert.ok(goals[t] / n > 3 && goals[t] / n < 16, text); assert.ok(saves[t] / n > 1, text); }
});

test('the better child wins, no matter on which phone', () => {
  const won = [0, 0];
  for (let seed = 1; seed <= 16; seed++) {
    const a = playDuel({ seed, skills: ['good', 'idle'] }).state.score, b = playDuel({ seed, skills: ['idle', 'good'] }).state.score;
    if (a[0] > a[1]) won[0]++; if (b[1] > b[0]) won[1]++;
  }
  assert.ok(won[0] >= 14 && won[1] >= 14, String(won));
});

test('the same seed and commands give the same duel', () => {
  const [a, b] = [1, 2].map(() => JSON.stringify(playDuel({ seed: 3, halfSeconds: 30 })));
  assert.equal(a, b);
});

test('the computer never plays for the child of AWAY, and each child moves only the own team', () => {
  const m = createMatch({ seed: 2, teams, duel: true }), s = m.state;
  for (let i = 0; i < 600 && !(s.phase === 'play' && s.ball.owner === 3); i++) m.step(STEP);
  assert.equal(s.possession, 0);
  assert.equal(m.command({ type: 'shoot', z: 1, h: 1 }, 1), false);
  assert.equal(m.command({ type: 'pass', to: 10 }, 1), false);
  assert.equal(m.command({ type: 'aim', z: 1, h: 1 }, 1), false);
  assert.equal(m.command({ type: 'defend', target: null }, 0), false);
  assert.ok(s.away.controlled >= 8, 'the other child has a defender');
  const d = s.players[s.away.controlled], c = s.players[3], from = d.z;
  assert.equal(m.command({ type: 'move', x: 0, z: 1 }, 1), true);
  for (let i = 0; i < 20; i++) m.step(STEP);
  assert.ok(d.z > from + 0.5, `${from} -> ${d.z}`);
  assert.equal(c.team, 0);
});

test('without a duel nobody can send commands for AWAY', () => {
  const m = createMatch({ seed: 1, teams });
  assert.equal(m.state.away, null);
  assert.equal(m.command({ type: 'move', x: 1, z: 0 }, 1), false);
});

test('each keeper follows the swipe of the own child, and a right swipe helps', () => {
  const count = (right) => {
    const saved = [0, 0], all = [0, 0];
    for (let seed = 1; seed <= 30; seed++) {
      const m = createMatch({ seed, teams, duel: true, halfSeconds: 60 }), s = m.state;
      const bots = [createBot(m, 'good', seed)], seen = mirrorState(s);
      bots.push(createBot({ state: seen, command: (c) => c.type !== 'save' && c.type !== 'resume' && m.command(mirrorCommand(c), 1) }, 'good', seed + 9));
      let swiped = false;
      for (let i = 0; i < 60 * 200 && s.phase !== 'halftime'; i++) {
        const keeper = s.shot ? 1 - s.shot.team : null;
        if (keeper === null) swiped = false; else if (!swiped) { swiped = true; all[keeper]++; m.command({ type: 'save', z: Math.sign(s.shot.z) * (right ? 0.8 : -0.8), h: Math.min(1, s.shot.y / 2) }, keeper); }
        Object.assign(seen, mirrorState(s));
        if (!s.shot) for (const b of bots) b(STEP / s.slowmo);
        m.step(STEP);
        for (const e of m.drainEvents()) if (e.type === 'save') saved[e.team]++;
      }
    }
    return saved.map((n, t) => n / all[t]);
  };
  const good = count(true), bad = count(false);
  for (const t of [0, 1]) assert.ok(good[t] > bad[t] + 0.3, `${good} ${bad}`);
});
