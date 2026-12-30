import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { HALF_SECONDS, STEP } from '../../src/shared/constants.js';
import { playMatch, teams } from './sim-bots.js';

const LEVELS = ['easy', 'normal', 'hard', 'legend'];
const goalDist = (x, z, side) => Math.hypot(20 * side - x, Math.max(0, Math.abs(z) - 1.5));
const make = (seed = 1, difficulty = 'easy', halfSeconds = 90) => createMatch({ seed, difficulty, teams, halfSeconds });

// Steps until check(state, events) is true. Returns the events of that step.
function until(match, check, seconds = 60) {
  for (let i = 0; i < seconds * 60; i++) {
    if (match.state.phase === 'halftime') match.command({ type: 'resume' });
    match.step(STEP);
    const ev = match.drainEvents();
    if (check(match.state, ev)) return ev;
  }
  assert.fail('did not happen in time');
}
const homeCarrier = (s) => s.phase === 'play' && s.possession === 0 && s.ball.owner !== null && s.ball.owner !== 0;
// HOME carrier near the goal, standing free enough to act.
const homeInFront = (s) => homeCarrier(s) && goalDist(s.players[s.ball.owner].x, s.players[s.ball.owner].z, 1) < 9.8;

test('initial state follows the contract', () => {
  const s = make().state;
  assert.equal(s.phase, 'kickoff');
  assert.equal(s.players.length, 14);
  assert.deepEqual(s.players.map((p) => p.id), [...Array(14).keys()]);
  assert.equal(s.players[0].role, 'GK');
  assert.equal(s.players[7].role, 'GK');
  assert.equal(s.players[8].name, 'Ida');
  assert.equal(s.clock, 90);
  assert.equal(s.slowmo, 1);
});

test('a half lasts 90 seconds, a match three minutes', () => {
  assert.equal(HALF_SECONDS, 90);
  assert.equal(createMatch({ teams }).state.clock, 90);
});

test('passive play: one warning after a long attack, and it ends with the shot or the attack', () => {
  let warned = 0, shots = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const m = make(seed), s = m.state;
    let since = 0, team = s.possession;
    for (let i = 0; i < 80 * 60 && s.phase !== 'halftime'; i++) {
      if (s.possession !== team) { team = s.possession; since = 0; }
      if (s.phase === 'kickoff') since = 0;
      m.command({ type: 'move', x: s.possession === 0 ? -0.2 : 0, z: 0.1 }); // the child only strolls about
      m.step(STEP); if (s.phase === 'play') since += STEP;
      const list = m.drainEvents(), now = list.filter((e) => e.type === 'passive');
      if (now.length) { warned++; assert.equal(now.length, 1); assert.deepEqual([now[0].team, s.passive], [s.possession, true]); assert.ok(since > 11, `after ${since} s`); }
      if (s.shot || s.phase !== 'play') assert.equal(s.passive, false);
      if (list.some((e) => e.type === 'shot' && e.team === 0) && since > 17) shots++;
    }
  }
  assert.ok(warned > 3, `${warned} warnings`);
  assert.ok(shots > 0, 'the shot is forced in the end');
});

test('a shot that the child did not ask for almost never goes in', () => {
  let shots = 0, goals = 0;
  for (const difficulty of LEVELS) {
    for (let seed = 1; seed <= 60; seed++) {
      let auto = false;
      playMatch({ seed, difficulty, skill: 'idle', onStep: ({ state: s }, events) => {
        for (const e of events) {
          if (e.type === 'shot') { auto = e.team === 0 && s.phase === 'play'; if (auto) shots++; }
          if (e.type === 'goal' && e.team === 0 && auto) goals++;
        }
      } });
    }
  }
  console.log(`# ${goals} goals from ${shots} automatic shots`);
  assert.ok(shots > 200 && goals / shots < 0.05, `${goals} of ${shots}`);
});

test('4 against 4 plus keepers, and all seven players of a team play', () => {
  const played = new Set();
  playMatch({ seed: 3, onStep: ({ state: s }) => {
    const on = s.players.filter((p) => !p.bench);
    assert.equal(on.length, 10);
    if (s.ball.owner !== null) assert.ok(!s.players[s.ball.owner].bench);
    for (const p of s.players) if (p.bench) assert.equal(p.z, 11); else played.add(p.id);
  } });
  assert.equal(played.size, 14);
});

test('same seed and commands give the same match, another seed does not', () => {
  const run = (seed) => {
    const r = playMatch({ seed, difficulty: 'normal' });
    return JSON.stringify([r.match.state, r.events]);
  };
  assert.equal(run(5), run(5));
  assert.notEqual(run(5), run(6));
});

test('nobody takes the ball while still landing in the goal area', () => {
  for (const [seed, difficulty] of [[35, 'hard'], [99, 'easy']]) playMatch({ seed, difficulty, skill: ['idle', 'average', 'runner', 'good'][Math.floor(seed / 3) % 4], onStep: ({ state: s }) => {
    const p = s.players[s.ball.owner];
    if (p && p.role !== 'GK' && s.phase === 'play' && p.y === 0) assert.ok(Math.min(goalDist(p.x, p.z, 1), goalDist(p.x, p.z, -1)) >= 6, `player ${p.id}`);
  } });
});

test('many full matches: valid numbers, court limits, 6 m area, no overlaps', () => {
  let slowest = 0;
  for (let seed = 1; seed <= 36; seed++) {
    const lastJump = {};
    let state, t = 0, stuck = 0, lastBall = '', prev = null;
    const started = performance.now();
    const { match } = playMatch({
      seed, difficulty: LEVELS[seed % 3], skill: ['idle', 'average', 'runner', 'good'][Math.floor(seed / 3) % 4],
      onStep(m) {
        const s = m.state;
        assert.equal(state ??= s, s, 'state stays the same object');
        t += STEP;
        const { ball } = s;
        for (const v of [ball.x, ball.y, ball.z, ball.vx, ball.vy, ball.vz, s.clock, s.slowmo]) assert.ok(Number.isFinite(v));
        assert.ok(ball.y > 0 && Math.abs(ball.x) <= 23.1 && Math.abs(ball.z) <= 12.1, 'ball in the hall');
        assert.equal(ball.owner !== null, ball.mode === 'held');
        assert.equal(s.shot !== null, ball.mode === 'shot');
        assert.ok(s.slowmo === 1 || (s.shot && s.shot.team === 1), 'slow motion only for AWAY shots');
        for (const p of s.players) {
          assert.ok([p.x, p.y, p.z, p.face, p.speed, p.animT, p.out].every(Number.isFinite), `NaN in ${p.id}`);
          assert.ok(Math.abs(p.x) <= 19.71 && Math.abs(p.z) <= (p.bench || p.out > 0 || (prev && prev[p.id].z > 9.6) ? 11 : 9.71), `player ${p.id} out of court`);
          if (prev && !p.bench && s.phaseT > 0.1) assert.ok(Math.hypot(p.x - prev[p.id].x, p.z - prev[p.id].z) < (p.role === 'GK' ? 0.55 : 0.2), `player ${p.id} jumped to another place`);
          if (p.anim === 'jumpshot' || p.y > 0) lastJump[p.id] = t;
          if (p.role === 'GK' || p.bench) continue;
          const inside = Math.min(goalDist(p.x, p.z, 1), goalDist(p.x, p.z, -1)) < 6;
          if (inside) {
            assert.ok(t - (lastJump[p.id] ?? -9) < 1.6, `player ${p.id} stands in the 6 m area`);
            assert.ok(s.phase === 'seven' || !(ball.owner === p.id && p.y === 0), 'ball carrier landed in the area');
          }
        }
        for (let i = 0; i < 14; i++) {
          for (let j = i + 1; j < 14; j++) {
            const a = s.players[i], b = s.players[j];
            assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.6, `players ${i} and ${j} overlap`);
          }
        }
        // The game must never stand still: something happens to the ball.
        const now = `${s.phase} ${ball.mode} ${ball.owner}`;
        stuck = now === lastBall ? stuck + STEP : 0;
        lastBall = now;
        assert.ok(stuck < 16, `stands still: ${now}`);
        prev = s.players.map((p) => ({ x: p.x, z: p.z }));
      },
    });
    slowest = Math.max(slowest, performance.now() - started);
    assert.equal(match.state.phase, 'end');
  }
  console.log(`# slowest match with all checks: ${slowest.toFixed(0)} ms`);
});

test('pass: accepted only when it makes sense, arrives, later pass is queued', () => {
  const match = make(2);
  assert.equal(match.command({ type: 'pass', to: 2 }), false, 'not during the kick-off');
  until(match, homeInFront);
  const s = match.state;
  const from = s.ball.owner;
  assert.equal(s.controlled, from);
  assert.ok(s.passOptions.length === 3 && s.passOptions.every((o) => o.open >= 0 && o.open <= 1 && o.id !== from));
  for (const to of [from, 9, 99, undefined, 'x']) assert.equal(match.command({ type: 'pass', to }), false);
  const [a, b] = [...s.passOptions].sort((x, y) => y.open - x.open);
  assert.equal(match.command({ type: 'pass', to: a.id }), true);
  assert.equal(s.ball.mode, 'pass');
  assert.equal(s.ball.target, a.id);
  assert.equal(match.command({ type: 'pass', to: b.id }), true, 'queued');
  const seen = [];
  until(match, (st, ev) => { seen.push(...ev.map((e) => e.type)); return st.ball.target === b.id; }, 3);
  assert.ok(seen.includes('pass') && seen.includes('catch'));
});

test('risky passes are intercepted more often on higher levels, safe ones hardly ever', () => {
  const rate = (difficulty, risky) => {
    let lost = 0, n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const m = make(seed, difficulty);
      // With 4 against 4 a covered team-mate is rarer: not every match has one in time.
      let found = false;
      for (let i = 0; i < 60 * 60 && !found; i++) {
        if (m.state.phase === 'halftime') m.command({ type: 'resume' });
        m.step(STEP);
        found = homeInFront(m.state) && (!risky || m.state.passOptions.some((o) => o.open < 0.3));
      }
      m.drainEvents();
      if (!found) continue;
      const list = [...m.state.passOptions].sort((a, b) => a.open - b.open);
      const o = risky ? list[0] : list.at(-1);
      if (!risky && o.open < 0.7) continue;
      n++;
      m.command({ type: 'pass', to: o.id });
      if (until(m, (s, ev) => ev.some((e) => ['catch', 'intercept'].includes(e.type)), 3).some((e) => e.type === 'intercept')) lost++;
    }
    assert.ok(n > 40, `only ${n} passes`);
    return lost / n;
  };
  const r = LEVELS.map((d) => rate(d, true));
  console.log(`# intercepted risky passes: ${r.map((v) => `${(v * 100).toFixed(0)} %`).join(', ')}`);
  assert.ok(r[0] > 0.1 && r[0] < 0.45 && r[2] > r[0]);
  assert.ok(rate('hard', false) < 0.03); // a pass after a foul waits a moment, so not exactly 0
});

test('shoot: jump shot, one shot event and exactly one result', () => {
  const results = {};
  for (let seed = 1; seed <= 60; seed++) {
    const match = make(seed);
    until(match, homeInFront);
    const before = goalDist(match.state.players[match.state.ball.owner].x, match.state.players[match.state.ball.owner].z, 1);
    assert.ok(before >= 6);
    assert.equal(match.command({ type: 'shoot', z: seed % 2 ? 1 : -1, h: 0.9 }), true);
    if (match.state.phase === 'seven') continue; // fouled while shooting
    assert.equal(match.command({ type: 'shoot', z: 0, h: 0 }), false, 'only one throw at a time');
    const ev = [];
    until(match, (s, e) => { ev.push(...e); return ev.some((x) => ['goal', 'save', 'post', 'miss', 'block'].includes(x.type)); }, 4);
    assert.equal(ev.filter((e) => e.type === 'shot').length, 1);
    const end = ev.find((x) => ['goal', 'save', 'post', 'miss', 'block'].includes(x.type)).type;
    results[end] = (results[end] || 0) + 1;
  }
  assert.ok(results.goal > 10 && results.save > 3 && results.block > 3, JSON.stringify(results));
});

test('shoot from the own half is refused', () => {
  const match = make(1);
  until(match, homeCarrier);
  assert.equal(match.command({ type: 'shoot', z: 1, h: 0 }), false);
});

test('aim matters: corners beat the centre on every level', () => {
  for (const difficulty of LEVELS) {
    const rate = (z, h) => {
      let goals = 0, n = 0;
      for (let seed = 1; seed <= 250; seed++) {
        const match = make(seed, difficulty);
        until(match, homeInFront);
        // Swing between a good and a bad moment is the same for both aims.
        match.command({ type: 'shoot', z, h });
        if (match.state.phase === 'seven') continue;
        // A throw right after a foul waits a moment and can be fouled again: a seven-metre throw, no shot.
        const ev = until(match, (s, e) => e.some((x) => ['goal', 'save', 'post', 'miss', 'block', 'seven'].includes(x.type)), 4);
        if (ev.some((e) => e.type === 'block' || e.type === 'seven')) continue; // the keeper is tested here
        n++;
        if (ev.some((e) => e.type === 'goal')) goals++;
      }
      return goals / n;
    };
    const corner = (rate(1, 0.9) + rate(-1, 0.1)) / 2, centre = rate(0, 0.5);
    console.log(`# ${difficulty}: unblocked shots, corner ${(corner * 100).toFixed(0)} %, centre ${(centre * 100).toFixed(0)} %`);
    assert.ok(corner > centre + 0.3);
    if (difficulty === 'easy') assert.ok(corner > 0.6 && centre < 0.25);
  }
});

// Lets HOME stand idle until AWAY shoots, then saves with the given command.
function awayShots(difficulty, answer, count = 150) {
  let goals = 0, n = 0, real = 0, shots = 0;
  for (let seed = 1; seed <= count; seed++) {
    const match = make(seed, difficulty);
    if (until(match, (s, e) => (s.shot && s.shot.team === 1) || e.some((x) => x.type === 'shot' && x.team === 1), 120).some((x) => x.type === 'block')) continue;
    const s = match.state;
    assert.ok(s.slowmo >= 0.3 && s.slowmo <= 0.55);
    assert.equal(s.possession, 1);
    shots++;
    real += s.shot.eta / s.slowmo;
    const cmd = answer(s.shot);
    if (cmd) assert.equal(match.command(cmd), true);
    const ev = until(match, (st, e) => e.some((x) => ['goal', 'save', 'post', 'miss', 'block'].includes(x.type)), 3);
    assert.equal(s.slowmo, 1);
    if (!ev.some((e) => ['goal', 'save'].includes(e.type))) continue;
    n++;
    if (ev.some((e) => e.type === 'goal')) goals++;
  }
  return { saved: 1 - goals / n, real: real / shots };
}

test('save: right direction saves, wrong is a goal, no command saves sometimes', () => {
  for (const difficulty of LEVELS) {
    const right = awayShots(difficulty, (k) => ({ type: 'save', z: Math.sign(k.z), h: k.y / 2 }));
    const wrong = awayShots(difficulty, (k) => ({ type: 'save', z: -Math.sign(k.z), h: k.y / 2 }), 40);
    const none = awayShots(difficulty, () => null, 500); // a rare event needs many shots
    console.log(`# ${difficulty}: saved with right swipe ${(right.saved * 100).toFixed(0)} %, none ${(none.saved * 100).toFixed(0)} %, wrong ${(wrong.saved * 100).toFixed(0)} %, time to react ${none.real.toFixed(2)} s`);
    assert.ok(right.saved > (difficulty === 'easy' ? 0.88 : 0.7));
    assert.equal(wrong.saved, 0);
    assert.ok(none.saved > 0.08 && none.saved < 0.42);
    if (difficulty === 'easy') assert.ok(none.real > 1.1);
  }
});

test('save: a swipe just before the shot is not punished', () => {
  let early = 0, plain = 0;
  for (let seed = 1; seed <= 150; seed++) {
    for (const wish of [false, true]) {
      const match = make(seed);
      until(match, (s) => s.possession === 1 && ['jumpshot', 'shoot'].includes(s.players[s.ball.owner]?.anim), 120);
      if (wish) assert.equal(match.command({ type: 'save', z: 1, h: 0.5 }), true);
      const ev = until(match, (s, e) => e.some((x) => ['goal', 'save', 'post', 'miss', 'block', 'seven'].includes(x.type)), 5);
      if (ev.some((e) => e.type === 'goal')) { if (wish) early++; else plain++; }
    }
  }
  assert.ok(early < plain * 0.8, `goals: early swipe ${early}, no swipe ${plain}`);
});

test('defend: steals, blocks and fouls; refused without need', () => {
  const match = make(1);
  until(match, homeCarrier);
  assert.equal(match.command({ type: 'defend', target: null }), false, 'HOME has the ball');
  assert.equal(match.command({ type: 'save', z: 1, h: 0 }), false);
  const seen = {};
  for (let seed = 1; seed <= 60; seed++) {
    const m = make(seed);
    until(m, (s) => s.possession === 1 && s.phase === 'play' && s.ball.owner > 7 && s.players[s.ball.owner].x < -9.5, 120);
    assert.equal(m.command({ type: 'defend', target: seed % 2 ? m.state.ball.owner : null }), true);
    const d = m.state.players[m.state.controlled];
    m.step(STEP);
    assert.ok(d.team === 0 && d.role !== 'GK');
    until(m, (s, ev) => { for (const e of ev) if (e.team === 0) seen[e.type] = (seen[e.type] || 0) + 1; return ev.some((e) => ['steal', 'foul', 'stop', 'shot', 'pass'].includes(e.type)); }, 8);
  }
  assert.ok(seen.steal > 5 && seen.foul > 1, JSON.stringify(seen));
  // Tap at the moment of the throw: a block much more often than without.
  const blocks = (tap) => {
    let n = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const m = make(seed);
      until(m, (s) => s.possession === 1 && s.players[s.ball.owner]?.anim === 'jumpshot', 120);
      if (tap) m.command({ type: 'defend', target: null });
      if (until(m, (s, e) => e.some((x) => ['goal', 'save', 'post', 'miss', 'block', 'seven'].includes(x.type)), 5).some((e) => e.type === 'block')) n++;
    }
    return n;
  };
  const a = blocks(true), b = blocks(false);
  console.log(`# blocks of 120 shots: ${a} with a tap, ${b} without`);
  assert.ok(a > b * 1.8);
});

test('suspension: player sits at the side line, the team is one fewer, then returns', () => {
  let found = null;
  for (let seed = 1; seed < 80 && !found; seed++) {
    const m = make(seed);
    for (let i = 0; i < 60 * 120 && m.state.phase !== 'halftime'; i++) {
      m.command({ type: 'defend', target: null }); // tackles all the time
      m.step(STEP);
      const e = m.drainEvents().find((x) => x.type === 'suspension' && x.team === 0);
      if (e && m.state.clock > 45) { found = { m, id: e.player }; break; }
    }
  }
  assert.ok(found, 'no suspension');
  const { m, id } = found, p = m.state.players[id];
  assert.ok(p.out > 12 && p.out <= 13);
  const clock = m.state.clock;
  until(m, (s) => { if (s.possession === 0) assert.ok(!s.passOptions.some((o) => o.id === id)); return clock - s.clock > 5; }, 60);
  assert.equal(p.z, 11);
  until(m, () => p.out === 0, 90);
  assert.ok(Math.abs(clock - m.state.clock - 13) < 0.5, 'counts match time');
  until(m, () => Math.abs(p.z) < 9.5, 3);
});

// Plays until a team gets a seven-metre throw and the shooter is ready.
function toSeven(team, from) {
  for (let seed = from; seed < from + 400; seed++) {
    const m = make(seed);
    for (let i = 0; i < 60 * 200 && m.state.phase !== 'halftime'; i++) {
      const s = m.state;
      if (s.phase === 'play' && team === 0 && homeInFront(s)) m.command({ type: 'shoot', z: 1, h: 0.1 });
      if (s.phase === 'play' && team === 1) m.command({ type: 'defend', target: null });
      m.step(STEP);
      if (s.seven && s.seven.team !== team) break;
      if (s.seven && s.seven.ready) { m.drainEvents(); return { m, seed }; }
    }
  }
  return assert.fail('no seven-metre throw');
}

const sevens = []; // seeds with a seven-metre throw for HOME. The search is slow, so two tests share it
test('seven-metre throw for HOME: the child throws', () => {
  let goals = 0, from = 1;
  for (let i = 0; i < 12; i++) {
    const { m, seed } = toSeven(0, from);
    from = seed + 1; sevens.push(seed);
    const s = m.state, p = s.players[s.seven.shooter];
    assert.equal(s.phase, 'seven');
    assert.ok(Math.abs(p.x - 13) < 0.4 && Math.abs(p.z) < 0.4);
    for (const o of s.players) if (o !== p && o.role !== 'GK' && !o.bench && !(o.out > 0)) assert.ok(goalDist(o.x, o.z, 1) > 8.3, `player ${o.id} too close`);
    assert.equal(m.command({ type: 'shoot', z: -1, h: 1 }), true);
    const ev = until(m, (st, e) => e.some((x) => ['goal', 'save', 'post', 'miss'].includes(x.type)), 4);
    assert.equal(s.seven, null);
    if (ev.some((e) => e.type === 'goal')) goals++;
  }
  assert.ok(goals >= 6, `${goals} of 12`);
});

test('seven-metre throw without a command still happens, but almost never scores', () => {
  let goals = 0;
  assert.equal(sevens.length, 12);
  for (const seed of sevens) {
    const { m } = toSeven(0, seed);
    const ev = until(m, (s) => s.phase !== 'seven', 12);
    if (ev.some((e) => e.type === 'goal')) goals++;
  }
  assert.ok(goals <= 1, `${goals} of 12`);
});

test('seven-metre throw for AWAY: the child saves', () => {
  let saves = 0, from = 1;
  for (let i = 0; i < 8; i++) {
    const { m, seed } = toSeven(1, from);
    from = seed + 1;
    until(m, (s) => s.shot, 8);
    assert.ok(m.state.slowmo < 1);
    assert.equal(m.command({ type: 'save', z: Math.sign(m.state.shot.z), h: 0.5 }), true);
    if (until(m, (st, e) => e.some((x) => ['goal', 'save', 'post', 'miss'].includes(x.type)), 4).some((e) => e.type !== 'goal')) saves++;
  }
  assert.ok(saves >= 6, `${saves} of 8`);
});

test('half time waits for resume, AWAY starts the second half, then the match ends', () => {
  const m = make(4, 'normal', 20);
  assert.equal(m.command({ type: 'resume' }), false);
  const ev = until(m, (s) => s.phase === 'halftime', 90);
  assert.ok(ev.some((e) => e.type === 'halftime'));
  assert.equal(m.state.half, 1);
  for (let i = 0; i < 300; i++) m.step(STEP);
  assert.equal(m.state.phase, 'halftime');
  assert.equal(m.command({ type: 'pass', to: 2 }), false);
  assert.equal(m.command({ type: 'resume' }), true);
  assert.deepEqual([m.state.phase, m.state.half, m.state.clock, m.state.possession], ['kickoff', 2, 20, 1]);
  const end = until(m, (s) => s.phase === 'end', 90).find((e) => e.type === 'end');
  assert.deepEqual(end.score, m.state.score);
  for (const type of ['pass', 'shoot', 'defend', 'save', 'resume']) assert.equal(m.command({ type }), false);
});

test('the scorer of 7:6 or 6:7 does the six seven gesture into the camera for 3 seconds', () => {
  const scoreAt = (before, team, seed) => {
    const m = make(seed);
    for (let i = 0; i < 90 * 60; i++) {
      m.state.score.splice(0, 2, ...before);
      if (homeInFront(m.state)) m.command({ type: 'shoot', z: 0.9, h: 0.9 });
      m.step(STEP);
      const goal = m.drainEvents().find((e) => e.type === 'goal');
      if (goal) return goal.team === team ? { m, goal } : null;
    }
    return null;
  };
  for (const [before, team, special] of [[[6, 6], 0, true], [[6, 6], 1, true], [[5, 7], 0, true], [[7, 5], 1, true], [[7, 6], 1, false], [[5, 6], 0, false]]) {
    let found = 0;
    for (let seed = 1; seed <= 40 && found < 4; seed++) {
      const r = scoreAt(before, team, seed);
      if (!r) continue;
      found++;
      const { m, goal } = r, p = m.state.players[goal.player];
      let seen = 0, total = 0;
      while (m.state.phase === 'goal') {
        if (p.anim === 'sixseven') {
          seen += STEP;
          if (seen > 0.6) {
            assert.ok(Math.abs(p.face + Math.PI / 2) < 0.15, `looks at the camera, ${p.face}`);
            for (const o of m.state.players) if (o !== p && seen > 1.2 && o.x < p.x && o.x > p.x - 4) assert.ok(Math.abs(o.z - p.z) > 0.9, 'nobody stands in front');
          }
        }
        assert.equal(m.state.players.filter((o) => o.anim === 'sixseven' && o !== p).length, 0);
        total += STEP;
        m.step(STEP);
      }
      if (special) assert.ok(seen > 3.5 && seen < 3.7, `gesture ${seen}`); else assert.equal(seen, 0);
      assert.ok(Math.abs(total - (special ? 5.2 : 2.5)) < 0.1, `phase ${total}`);
      assert.ok(m.state.players.every((o) => o.anim !== 'sixseven'));
    }
    assert.ok(found, `no goal for ${before} team ${team}`);
  }
});

test('events, score and statistics agree; events are cleared after reading', () => {
  const known = new Set(['whistle', 'kickoff', 'pass', 'catch', 'intercept', 'steal', 'shot', 'save', 'post', 'miss', 'block', 'goal', 'foul', 'stop', 'passive', 'suspension', 'fire', 'seven', 'halftime', 'end', 'bounce']);
  const all = new Set(['intercept', 'passive']); // rare with careful bots, have their own tests
  for (let seed = 1; seed <= 25; seed++) {
    const { match, events } = playMatch({ seed, difficulty: LEVELS[seed % 3] });
    const s = match.state, count = (type, team) => events.filter((e) => e.type === type && e.team === team).length;
    for (const e of events) { assert.ok(known.has(e.type), e.type); all.add(e.type); }
    for (const t of [0, 1]) {
      assert.equal(count('goal', t), s.score[t]);
      assert.deepEqual(s.stats[t], { shots: count('shot', t), goals: s.score[t], saves: count('save', t), steals: count('steal', t) + count('intercept', t) });
      const rest = ['goal', 'miss', 'post'].reduce((n, type) => n + count(type, t), count('save', 1 - t) + count('block', 1 - t));
      assert.equal(count('shot', t), rest, 'every shot has one result');
    }
    assert.deepEqual(match.drainEvents(), []);
  }
  assert.deepEqual([...known].filter((k) => !all.has(k)), []);
});

test('aim: the marker shows where the ball goes, again and again', () => {
  let shots = 0, off = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = make(seed), s = m.state;
    assert.equal(m.command({ type: 'aim', z: 1, h: 0.5 }), false, 'nobody can shoot yet');
    until(m, homeInFront);
    assert.equal(m.command({ type: 'aim', z: seed % 2 ? 1 : -1, h: 0.8 }), true);
    const { z, y } = s.aim;
    m.step(STEP);
    assert.ok(s.slowmo < 1, 'time to aim');
    if (!m.command({ type: 'shoot', z: seed % 2 ? 1 : -1, h: 0.8 }) || s.phase === 'seven') continue;
    assert.equal(s.aim, null);
    until(m, () => s.shot, 2);
    shots++;
    off = Math.max(off, Math.hypot(s.shot.z - z, s.shot.y - y));
  }
  assert.ok(shots > 40 && off < 0.25, `${shots} shots, up to ${off.toFixed(2)} m off`);
});

test('aim: slow motion ends, and the colour of the marker tells the truth', () => {
  const m = make(3);
  until(m, homeInFront);
  m.command({ type: 'aim', z: 1, h: 0.9 });
  let slow = 0;
  for (let i = 0; i < 180 && m.state.aim; i++) { m.step(STEP); if (m.state.slowmo < 1) slow++; }
  assert.ok(slow > 30 && slow <= 62, `${slow} slow steps`);
  const seen = { good: [0, 0], bad: [0, 0] };
  for (let seed = 1; seed <= 400; seed++) {
    const g = make(seed), aim = { z: [-1, 0, 1][seed % 3], h: 0.9 };
    until(g, homeInFront);
    g.command({ type: 'aim', ...aim });
    const c = g.state.aim.chance, row = c > 0.6 ? seen.good : c < 0.35 ? seen.bad : null;
    g.command({ type: 'shoot', ...aim });
    if (!row || g.state.phase === 'seven') continue;
    row[0]++;
    if (until(g, (s, e) => e.some((x) => ['goal', 'save', 'post', 'miss', 'block'].includes(x.type)), 4).some((e) => e.type === 'goal')) row[1]++;
  }
  const good = seen.good[1] / seen.good[0], bad = seen.bad[1] / seen.bad[0];
  console.log(`# goals: green marker ${(good * 100).toFixed(0)} % of ${seen.good[0]}, red ${(bad * 100).toFixed(0)} % of ${seen.bad[0]}`);
  assert.ok(seen.good[0] > 20 && seen.bad[0] > 20 && good > 0.6 && bad < 0.35);
});

test('aim: a child who runs and passes gets a green marker in most attacks', () => {
  let attacks = 0, green = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let near = false, free = false, i = 0;
    playMatch({ seed, skill: 'runner', onStep(m) {
      const s = m.state;
      if (s.possession === 1 && near) { attacks++; green += free; near = free = false; }
      if (++i % 15 || !homeInFront(s)) return;
      for (const z of [-1, 1]) if (m.command({ type: 'aim', z, h: 0.95 })) { // refused while a throw has started
        near = true;
        if (s.aim.chance > 0.6) free = true;
      }
      m.command({ type: 'aim', z: null });
    } });
  }
  console.log(`# attacks with a green marker on easy: ${(green / attacks * 100).toFixed(0)} % of ${attacks}`);
  assert.ok(green / attacks > 0.5);
});

test('move: the thumb steers the ball carrier and the marked defender', () => {
  for (const z of [-1, 1]) {
    const m = make(2), s = m.state;
    until(m, (st) => homeCarrier(st) && Math.abs(st.players[st.ball.owner].x) < 8);
    const p = s.players[s.ball.owner], from = p.z;
    m.command({ type: 'move', x: 0, z });
    for (let i = 0; i < 30 && s.ball.owner === p.id; i++) m.step(STEP);
    assert.ok((p.z - from) * z > 1, `carrier moved ${p.z - from}`);
  }
  for (const z of [-1, 1]) {
    const m = make(2), s = m.state;
    until(m, (st) => st.phase === 'play' && st.possession === 1 && st.ball.owner > 7 && st.players[st.ball.owner].x < -9, 120);
    const d = s.players[s.controlled], from = d.z;
    m.command({ type: 'move', x: 0, z });
    for (let i = 0; i < 30; i++) m.step(STEP);
    assert.equal(s.controlled, d.id, 'the child keeps the same defender');
    assert.ok((d.z - from) * z > 0.7, `defender moved ${d.z - from}`);
  }
});

test('move: a steered player stops soon after the thumb is lifted', () => {
  for (const team of [0, 1]) for (const z of [-1, 1]) {
    const m = make(2), s = m.state;
    until(m, (st) => (team ? st.phase === 'play' && st.possession === 1 && st.ball.owner > 7 && st.players[st.ball.owner].x < -9
      : homeCarrier(st) && Math.abs(st.players[st.ball.owner].x) < 8), 120);
    const p = s.players[s.controlled];
    m.command({ type: 'move', x: 0, z });
    for (let i = 0; i < 24; i++) m.step(STEP);
    assert.ok(p.speed > 3, `only ${p.speed.toFixed(1)} m/s`);
    m.command({ type: 'move', x: 0, z: 0 });
    const from = { x: p.x, z: p.z };
    for (let i = 0; i < 24; i++) m.step(STEP);
    const way = Math.hypot(p.x - from.x, p.z - from.z);
    assert.ok(way < 0.9 && p.speed < 0.5, `${way.toFixed(2)} m, still ${p.speed.toFixed(1)} m/s`);
  }
});

test('the pivot stays at the 6 m line and does not stand with the centre or the ball carrier', () => {
  let n = 0, close = 0, deep = 0;
  for (let seed = 1; seed <= 30; seed++) {
    let t = 0;
    playMatch({ seed, skill: seed % 2 ? 'average' : 'runner', onStep({ state: s }) {
      t = homeInFront(s) ? t + STEP : 0;
      const pv = s.players[6], c = s.players[s.ball.owner];
      if (t < 0.5 || c === pv || pv.out > 0) return;
      n++;
      if (goalDist(pv.x, pv.z, 1) < 7.5) deep++;
      if (Math.hypot(pv.x - c.x, pv.z - c.z) < 2 || (!(s.players[3].out > 0) && Math.hypot(pv.x - s.players[3].x, pv.z - s.players[3].z) < 2)) close++;
    } });
  }
  console.log(`# pivot: at the line ${(deep / n * 100).toFixed(0)} %, too close ${(close / n * 100).toFixed(0)} % of ${(n * STEP).toFixed(0)} s`);
  assert.ok(n > 1000 && deep / n > 0.85 && close / n < 0.1);
});

test('defence: the marked defender does not change back and forth', () => {
  let flips = 0, seconds = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const m = make(seed), s = m.state, last = [];
    for (let i = 0; i < 60 * 120 && s.phase !== 'halftime'; i++) {
      m.step(STEP);
      if (s.phase !== 'play' || s.possession !== 1 || s.ball.mode !== 'held' || s.ball.x > -7) { last.length = 0; continue; }
      seconds += STEP;
      const id = s.controlled;
      if (last.at(-1)?.id !== id) {
        // back to the one before within a second, although the same opponent has the ball
        if (last.length > 1 && last.at(-2).id === id && last.at(-2).owner === s.ball.owner && s.clock > last.at(-1).clock - 1) flips++;
        last.push({ id, owner: s.ball.owner, clock: s.clock });
      }
    }
  }
  console.log(`# defender changes back and forth: ${flips} in ${seconds.toFixed(0)} s`);
  assert.ok(seconds > 100 && flips <= 2);
});

test('defence: every tackle has a visible result', () => {
  const seen = {};
  let contacts = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const m = make(seed), s = m.state;
    until(m, (st) => st.possession === 1 && st.phase === 'play' && st.ball.owner > 7 && st.players[st.ball.owner].x < -9.5, 120);
    m.command({ type: 'defend', target: null });
    for (let i = 0; i < 120; i++) {
      m.step(STEP);
      const ev = m.drainEvents();
      if (s.players.some((p) => p.team === 0 && p.anim === 'tackle' && p.animT < 0.02)) {
        contacts++;
        const e = ev.find((x) => ['steal', 'foul', 'stop'].includes(x.type));
        assert.ok(e, 'contact without a result');
        seen[e.type] = (seen[e.type] || 0) + 1;
        break;
      }
    }
  }
  console.log(`# results of ${contacts} first tackles: ${JSON.stringify(seen)}`);
  assert.ok(contacts > 25 && seen.steal > 5 && seen.stop > 5);
});

test('strange commands do no harm', () => {
  const m = make(9);
  const bad = [null, undefined, 5, {}, { type: 'x' }, { type: 'shoot', z: NaN, h: 'a' }, { type: 'save', z: Infinity }, { type: 'defend', target: 'q' }, { type: 'pass', to: -1 },
    { type: 'move', x: NaN, z: 'q' }, { type: 'move', x: 99, z: -99 }, { type: 'aim' }, { type: 'aim', z: 7, h: NaN }];
  for (let i = 0; i < 6000; i++) {
    m.command(bad[i % bad.length]);
    m.step(STEP);
    assert.ok(Number.isFinite(m.state.ball.x + m.state.ball.y + m.state.ball.z));
  }
});

// The opponent once passed sideways again and again on the way to an empty goal.
test('a fast break of AWAY ends with a shot, and nobody passes with a free way to the goal', () => {
  const depth = (p) => goalDist(p.x, p.z, -1);
  let breaks = 0, slow = 0, shots = 0, wasted = 0;
  for (const difficulty of ['easy', 'hard']) for (let seed = 1; seed <= 40; seed++) {
    let near = false, passes = null, free = false;
    playMatch({ seed, difficulty, level: 0.5, onStep(m, ev) {
      const s = m.state, p = s.players[s.ball.owner], live = s.phase === 'play' && s.possession === 1;
      const by = (type) => ev.some((e) => e.type === type && e.team === 1), defenders = s.players.filter((d) => d.team === 0 && d.role !== 'GK' && !d.bench && !(d.out > 0));
      if (by('pass')) { if (passes !== null) passes++; if (free) wasted++; }
      if (by('shot')) { shots++; if (passes !== null) { breaks++; if (passes > 1) slow++; } passes = null; }
      if (!live) { near = false; passes = null; }
      free = false;
      if (!live || !p || p.team !== 1 || p.role === 'GK') return;
      if (!near && depth(p) <= 12) { near = true; if (defenders.filter((d) => depth(d) < depth(p) - 0.3).length <= 2) passes = 0; }
      const dx = -20 - p.x, dz = -p.z, l = dx * dx + dz * dz;
      free = depth(p) < 7.2 && defenders.every((d) => { const u = ((d.x - p.x) * dx + (d.z - p.z) * dz) / l; return u < 0.02 || Math.hypot(p.x + dx * u - d.x, p.z + dz * u - d.z) > 1.8; });
    } });
  }
  console.log(`# fast breaks ${breaks}, with two passes or more ${slow}, passes with a free way ${wasted}, shots ${shots}`);
  assert.ok(breaks > 80);
  assert.ok(slow <= breaks * 0.06, `${slow} of ${breaks}`);
  assert.ok(wasted <= 4, `${wasted} passes with a free way`);
});
