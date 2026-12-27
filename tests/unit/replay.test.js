import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../../src/shared/constants.js';
import { TEAMS } from '../../src/shared/teams.js';
import { REPLAY, createPlayer, createRecorder, highlightOf } from '../../src/shared/replay.js';
import { createMatch } from '../../src/sim/index.js';

const goal = (o) => ({ team: 0, score: [3, 1], half: 1, clock: 50, from: 8, y: 0.8, z: 0.4, seven: false, ...o });
const fresh = { shown: 0, since: REPLAY.goalsBetween };

test('only special goals of the child are shown on their own', () => {
  assert.equal(highlightOf(goal(), fresh), null);
  assert.equal(highlightOf(goal({ from: 12 }), fresh), 'far');
  assert.equal(highlightOf(goal({ y: 1.7, z: -1.2 }), fresh), 'corner');
  assert.equal(highlightOf(goal({ from: 12, team: 1 }), fresh), null);
  assert.equal(highlightOf(goal({ from: 12, score: [7, 6] }), fresh), null);
  assert.equal(highlightOf(goal({ from: 12, seven: true }), fresh), null);
});

test('replays do not come too often, but a late decisive goal always counts', () => {
  assert.equal(highlightOf(goal({ from: 12 }), { shown: REPLAY.perMatch, since: 9 }), null);
  assert.equal(highlightOf(goal({ from: 12 }), { shown: 1, since: 0 }), null);
  const late = goal({ half: 2, clock: 5, score: [4, 4] });
  assert.equal(highlightOf(late, { shown: REPLAY.perMatch, since: 0 }), 'late');
  assert.equal(highlightOf({ ...late, score: [9, 4] }, fresh), null);
});

/** Plays a match with simple shots. Calls each(clip) for every goal. */
function play(seed, each) {
  const m = createMatch({ seed, difficulty: 'easy', teams: [TEAMS.blitz, TEAMS.germany], halfSeconds: 60 }), rec = createRecorder();
  let goals = 0;
  for (let i = 0; i < 60 * 500 && m.state.phase !== 'end'; i++) {
    const s = m.state;
    if (s.phase === 'halftime') m.command({ type: 'resume' });
    if (i % 60 === 0 && s.possession === 0 && s.ball.x > 9) m.command({ type: 'shoot', z: 0.9, h: 0.9 });
    m.step(STEP);
    const events = m.drainEvents();
    goals += events.filter((e) => e.type === 'goal').length;
    const clip = rec.step(s, events);
    if (clip) each(clip);
  }
  return goals;
}

test('every goal gives one clip that ends with the ball in the goal, and few start alone', () => {
  for (const seed of [1, 2, 3]) {
    const clips = [], goals = play(seed, (c) => clips.push(c));
    assert.ok(goals > 0);
    assert.equal(clips.length, goals);
    assert.ok(clips.filter((c) => c.why && c.why !== 'late').length <= REPLAY.perMatch);
    for (const c of clips) {
      assert.ok(c.start < c.shot && c.shot < c.goal && c.goal <= c.end, JSON.stringify([c.start, c.shot, c.goal, c.end]));
      const p = createPlayer(c), seen = [];
      let seconds = 0;
      while (!p.done && seconds < 20) {
        for (const e of p.step(1 / 60)) { seen.push(e.type); if (e.type === 'goal') assert.ok(Math.abs(p.state.ball.x) > 18, String(p.state.ball.x)); }
        seconds += 1 / 60;
        for (const q of p.state.players) assert.ok(Number.isFinite(q.x + q.y + q.z + q.face + q.animT));
      }
      assert.deepEqual(seen, ['shot', 'goal']);
      assert.ok(seconds < 7, `${seconds} s`);
    }
  }
});

test('a clip does not change when the match goes on', () => {
  let first = null, copy = '';
  play(4, (c) => { if (!first) { first = c; copy = JSON.stringify(c); } });
  assert.equal(JSON.stringify(first), copy);
});
