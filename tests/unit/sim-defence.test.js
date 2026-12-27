// The defence of HOME: opponents rarely get a free way to the goal, however the child plays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { STEP } from '../../src/shared/constants.js';
import { createBot, playMatch, teams } from './sim-bots.js';

const field = (s, team) => s.players.filter((p) => p.team === team && p.role !== 'GK' && !p.bench && !(p.out > 0));
// No defender is within 1.2 m of the line from p to the middle of the goal.
const freeWay = (s, p) => field(s, 0).every((o) => {
  const dx = -20 - p.x, dz = -p.z, u = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (dx * dx + dz * dz);
  return u < 0.02 || Math.hypot(p.x + dx * u - o.x, p.z + dz * u - o.z) > 1.2;
});
const throwing = (s) => {
  const p = s.phase === 'play' ? s.players[s.ball.owner] : null;
  return p && p.team === 1 && ['jumpshot', 'shoot'].includes(p.anim) && p.animT < 0.3 ? p : null;
};

// Counts the AWAY shots with a free way.
function counter() {
  let before = null;
  const r = { shots: 0, free: 0 };
  r.look = (s) => {
    const p = throwing(s);
    if (p && !before) { r.shots++; if (freeWay(s, p)) r.free++; }
    before = p;
  };
  return r;
}

test('a child who only taps and swipes: few opponents are alone in front of the goal', () => {
  for (const difficulty of ['easy', 'normal', 'hard', 'legend']) {
    const r = counter();
    for (let seed = 1; seed <= 30; seed++) playMatch({ seed, difficulty, onStep: ({ state }) => r.look(state) });
    console.log(`# ${difficulty}: free way in ${(r.free / r.shots * 100).toFixed(0)} % of ${r.shots} shots`);
    assert.ok(r.shots > 200 && r.free / r.shots < 0.25);
  }
});

test('a child who pushes the thumb straight at the ball does not open the way to the goal', () => {
  const r = counter();
  for (let seed = 1; seed <= 20; seed++) {
    const m = createMatch({ seed, difficulty: 'easy', teams, halfSeconds: 90 }), s = m.state, bot = createBot(m, 'average', seed);
    const seen = [];
    while (s.phase !== 'end') {
      const c = s.players[s.ball.owner ?? s.ball.target], d = s.players[s.controlled];
      let x = 0, z = 0;
      if (s.possession === 1 && s.phase === 'play' && !s.shot && c && d) {
        seen.push({ x: c.x, z: c.z });
        const at = seen[Math.max(0, seen.length - 21)]; // children react 0.35 s later
        const len = Math.hypot(at.x - d.x, at.z - d.z) || 1;
        if (c.x < 0) { x = (at.x - d.x) / len; z = (at.z - d.z) / len; }
      } else if (s.possession === 0) seen.length = 0;
      m.command({ type: 'move', x, z });
      if (s.possession === 0) m.command({ type: 'move', x: 0, z: 0 });
      bot(STEP / s.slowmo);
      m.step(STEP);
      m.drainEvents();
      r.look(s);
    }
  }
  console.log(`# thumb at the ball: free way in ${(r.free / r.shots * 100).toFixed(0)} % of ${r.shots} shots`);
  assert.ok(r.shots > 200 && r.free / r.shots < 0.45);
});
