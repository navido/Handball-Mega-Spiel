// The clock of the match follows handball, with one change for children: after a goal it runs at half speed. See docs/architecture.md, "Clock".
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { STEP, isSixSeven } from '../../src/shared/constants.js';
import { TIME } from '../../src/sim/tuning.js';
import { createBot, playDuel, playMatch, teams } from './sim-bots.js';

const LEVELS = ['easy', 'normal', 'hard', 'legend'];
// How much clock a step has used, as a part of the step.
const pace = (before, after) => (before - after) / STEP;
const near = (a, b) => Math.abs(a - b) < 1e-6;

test('the clock: full speed in the play, half speed from a goal to the throw-off, still before the throw-off of a half', () => {
  const seen = { play: 0, goal: 0, back: 0, first: 0, slow: 0 };
  for (let seed = 1; seed <= 12; seed++) {
    let clock = null, phase = null, star = false, slowmo = 1, afterGoal = false, left = 0;
    const check = ({ state: s }, events) => {
      // The phase before this step says how the clock had to run in it.
      if (clock !== null && clock > STEP && !['halftime', 'end'].includes(phase)) {
        const p = pace(clock, s.clock);
        if (phase === 'kickoff' && !afterGoal) { assert.ok(near(p, 0), `before the half: ${p}`); seen.first++; }
        else if (phase === 'goal' && star) assert.ok(near(p, 0), `six seven: ${p}`);
        else if (phase === 'goal' || phase === 'kickoff') { assert.ok(near(p, 0.5), `${phase} after a goal: ${p}`); seen[phase === 'goal' ? 'goal' : 'back']++; assert.equal(slowmo, 1, 'no slow motion on top'); }
        else { assert.ok(near(p, 1), `${phase}: ${p}`); seen.play++; if (slowmo < 1) seen.slow++; }
      }
      if (events.some((e) => e.type === 'goal')) { afterGoal = true; left = s.clock; }
      if (events.some((e) => e.type === 'kickoff') && afterGoal) { afterGoal = false; if (s.clock > 0) assert.ok(left - s.clock > 1 && left - s.clock < 4, `a goal costs ${left - s.clock} s`); }
      if (s.phase === 'halftime') afterGoal = false;
      star = s.players.some((q) => q.anim === 'sixseven');
      ({ clock, phase, slowmo } = s);
    };
    playMatch({ seed, difficulty: LEVELS[seed % 4], skill: 'average', onStep: check });
  }
  for (const [k, n] of Object.entries(seen)) assert.ok(n > 100, `${k}: ${n}`);
});

// A match in which the next goal makes the given score with so many seconds left. Calls see() after every step from the goal on.
function goalAt(seed, { before = [0, 0], left, half = 1, skill = 'average', difficulty = 'normal' }, see) {
  const m = createMatch({ seed, difficulty, teams, halfSeconds: 30 }), s = m.state, bot = createBot(m, skill, seed), log = [];
  let goal = null;
  for (let i = 0; i < 60 * 200 && !(s.phase === 'end' || (goal && s.phase === 'halftime')); i++) {
    if (s.half === half && !goal) s.score.splice(0, 2, ...before);
    bot(STEP);
    m.step(STEP);
    for (const e of m.drainEvents()) {
      log.push(e);
      if (e.type !== 'goal' || goal || s.half !== half) continue;
      goal = e; log.length = 0; log.push(e);
      if (left !== undefined) s.clock = left;
    }
    if (goal) { see?.(m); if (log.some((e) => e.type === 'kickoff')) break; }
  }
  return { m, goal, log };
}

test('the clock stands still during the six seven gesture, for both teams, and then goes on at half speed', () => {
  const found = [0, 0];
  for (let seed = 1; seed <= 12; seed++) for (const before of [[6, 6], [5, 7], [7, 5]]) {
    let still = 0, slow = 0, old = null;
    const { goal } = goalAt(seed, { before, left: 20 }, ({ state: s }) => {
      const star = s.players.some((p) => p.anim === 'sixseven');
      if (old && old.phase !== 'play') {
        const p = pace(old.clock, s.clock);
        if (old.star) { assert.ok(near(p, 0), `${p}`); still += STEP; } else if (['goal', 'kickoff'].includes(old.phase)) { assert.ok(near(p, 0.5), `${p}`); slow += STEP; }
      }
      old = { clock: s.clock, phase: s.phase, star };
    });
    if (!goal || !isSixSeven(goal.score)) { assert.equal(still, 0); continue; }
    found[goal.team]++;
    assert.ok(Math.abs(still - TIME.sixSeven) < 0.1, `it stands for ${still} s`);
    assert.ok(slow > 2);
  }
  assert.ok(found[0] && found[1], `${found}`);
});

test('the time runs out during the joy about a goal: the goal counts, the joy goes on to its end, then the half is over', () => {
  for (const half of [1, 2]) for (let seed = 1; seed <= 8; seed++) for (const before of [[2, 2], [6, 6]]) {
    let t = 0, zero = null, moved = 0, place = null;
    const { m, goal, log } = goalAt(seed, { left: 0.5, half, before }, ({ state: s }) => {
      if (s.phase !== 'goal') return;
      t += STEP;
      if (s.clock > 0) return;
      zero ??= t;
      if (t < zero + 0.7) return; // who was running needs a moment to stop
      const now = s.players.filter((p) => p.role !== 'GK').map((p) => p.x);
      if (place) moved = Math.max(moved, ...now.map((x, i) => Math.abs(x - place[i])));
      place ??= now;
    });
    if (!goal) continue;
    assert.deepEqual(m.state.score, goal.score);
    assert.ok(t > TIME.goal - 0.1, `${t} s of joy`);
    assert.equal(m.state.phase, half === 1 ? 'halftime' : 'end');
    assert.ok(!log.some((e) => e.type === 'kickoff'), 'no throw-off any more');
    assert.ok(moved < 1.5, `nobody runs back: ${moved} m`);
  }
});

test('the time runs out on the way to the throw-off: then there is none, and no throw-off comes in the last second', () => {
  let ended = 0, thrown = 0;
  for (let seed = 1; seed <= 6; seed++) for (const left of [1.6, 2, 2.4, 2.8, 3.2, 3.6, 4]) {
    let waited = 0;
    const { m, goal, log } = goalAt(seed, { left }, ({ state: s }) => { if (s.phase === 'kickoff') waited += STEP; });
    if (!goal) continue;
    if (log.some((e) => e.type === 'kickoff')) { thrown++; assert.ok(m.state.clock >= TIME.lastKickoff - STEP, `${m.state.clock} s left`); continue; }
    ended++;
    assert.equal(m.state.phase, 'halftime');
    assert.equal(m.state.clock, 0);
    assert.deepEqual(m.state.score, goal.score);
    assert.deepEqual(log.filter((e) => ['whistle', 'halftime'].includes(e.type)).map((e) => e.type), ['whistle', 'halftime']);
    assert.ok(waited < 6, `${waited} s of waiting`);
  }
  assert.ok(ended > 5 && thrown > 5, `${ended} ${thrown}`);
});

// Plays until a team gets a seven-metre throw: shots near defenders and many tackles bring the most.
function toSeven(seed, team) {
  const m = createMatch({ seed, difficulty: 'normal', teams }), s = m.state;
  while (s.phase !== 'halftime') {
    if (s.phase === 'play' && team === 1) m.command({ type: 'defend', target: null });
    if (s.phase === 'play' && team === 0 && s.ball.x > 11) m.command({ type: 'shoot', z: 1, h: 0.1 });
    m.step(STEP); m.drainEvents();
    if (s.phase === 'seven') return s.seven.team === team ? m : null;
  }
  return null;
}

test('a seven-metre throw: the clock runs before and after it, and a due one is thrown after the time, without a second shot', () => {
  const ends = { goal: 0, none: 0, loose: 0 };
  for (const team of [0, 1]) for (let seed = 1; seed <= 90; seed++) {
    const m = toSeven(seed, team);
    if (!m) continue;
    const s = m.state, before = [...s.score], shots = s.stats.map((q) => q.shots), log = [];
    if (seed % 5 === 0) { // with time left
      let clock = s.clock;
      while (s.phase === 'seven') { m.step(STEP); if (s.clock > 0) assert.ok(near(pace(clock, s.clock), 1)); clock = s.clock; if (s.seven?.ready && team === 0) m.command({ type: 'shoot', z: 1, h: 0.2 }); }
      if (s.phase === 'play' && s.clock > 1) { clock = s.clock; m.step(STEP); assert.ok(near(pace(clock, s.clock), 1), 'also after it'); }
      continue;
    }
    s.clock = 0.3; // the time ends long before the whistle for the throw
    let over = 0, thrown = false;
    for (let i = 0; i < 60 * 30 && !['halftime', 'end'].includes(s.phase); i++) {
      const was = s.phase;
      if (s.seven?.ready && team === 0) m.command({ type: 'shoot', z: seed % 2 ? 1 : 0.1, h: 0.2 });
      if (team === 1 && s.shot) m.command({ type: 'save', z: Math.sign(s.shot.z) * 0.8, h: Math.min(1, s.shot.y / 2) });
      m.step(STEP);
      if (was === 'seven' && !thrown) { assert.ok(['seven', 'goal', 'halftime'].includes(s.phase)); if (s.shot) { thrown = true; assert.equal(s.clock, 0); } }
      assert.notEqual(s.phase, 'play', 'no play after it');
      if (s.phase === 'goal') over++;
      log.push(...m.drainEvents());
    }
    assert.ok(thrown, 'the throw is taken');
    assert.equal(s.phase, 'halftime');
    const goals = log.filter((e) => e.type === 'goal').length;
    assert.equal(s.stats[0].shots + s.stats[1].shots, shots[0] + shots[1] + 1, 'one shot and no second one');
    assert.equal(s.score[0] + s.score[1], before[0] + before[1] + goals);
    if (goals) { ends.goal++; assert.ok(over * STEP > TIME.goal - 0.1, 'there is time for the joy'); } else ends.none++;
    if (!goals && s.ball.mode === 'loose') ends.loose++;
  }
  assert.ok(ends.goal > 5 && ends.none > 5 && ends.loose > 0, JSON.stringify(ends));
});

test('a suspension stops and slows down with the clock', () => {
  let found = 0;
  for (let seed = 1; seed <= 40 && found < 6; seed++) {
    let old = null;
    playMatch({ seed, difficulty: 'hard', onStep: ({ state: s }) => {
      const out = s.players.map((p) => p.out);
      if (old && old.half === s.half && s.clock > 0) out.forEach((v, i) => { if (v > 0 && old.out[i] > 0 && v <= old.out[i]) { assert.ok(near((old.out[i] - v), old.clock - s.clock)); if (s.phase === 'goal') found++; } });
      old = { out, clock: s.clock, half: s.half };
    } });
  }
  assert.ok(found, 'no goal during a suspension');
});

test('the same seed gives the same clock, also in a duel', () => {
  const clocks = (play) => { const list = []; play((m) => list.push(m.state.clock)); return JSON.stringify(list); };
  for (const play of [(onStep) => playMatch({ seed: 9, halfSeconds: 40, onStep }), (onStep) => playDuel({ seed: 9, halfSeconds: 40, onStep })]) assert.equal(clocks(play), clocks(play));
});
