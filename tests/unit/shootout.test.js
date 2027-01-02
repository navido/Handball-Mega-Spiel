// The rules of a seven-metre shoot-out, and the shoot-out of the sim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../src/shared/rng.js';
import { goalsOf, isResult, isSudden, nextTeam, throwAll, throwerOf, THROWS, winnerOf } from '../../src/shared/shootout.js';
import { COURT, GOAL, STEP } from '../../src/shared/constants.js';
import { createMatch } from '../../src/sim/index.js';
import { playMatch } from './sim-bots.js';

const list = (text) => [...text].map((c) => c === 'x'); // x = goal, o = no goal

test('five throws each, it ends as soon as nobody can catch up, then one by one', () => {
  for (const [a, b, winner] of [
    ['', '', null], ['xxxxx', 'xxxxx', null], ['xxxxx', 'xxxxo', 0], ['xxxxo', 'xxxxx', 1],
    ['xxx', 'ooo', 0], ['xxx', 'oo', null], ['xxxx', 'xoo', 0], ['ooo', 'xxx', 1], ['oox', 'xxx', null], ['ooox', 'xxx', 1], ['oooo', 'xx', 1],
    ['xxxxxx', 'xxxxx', null], ['xxxxxx', 'xxxxxo', 0], ['xxxxxo', 'xxxxxx', 1], ['xxxxxo', 'xxxxxo', null],
  ]) assert.equal(winnerOf([list(a), list(b)]), winner, `${a} ${b}`);
});

test('the teams take turns, and every shoot-out has a winner', () => {
  assert.deepEqual([nextTeam([[], []], 1), nextTeam([[], [true]], 1), nextTeam([[true], [true]], 1)], [1, 0, 1]);
  const rng = createRng(4), lengths = new Set();
  for (let i = 0; i < 2000; i++) {
    const first = i % 2, throws = throwAll(() => rng.chance(0.7), first), [a, b] = throws.map((l) => l.length), goals = goalsOf(throws);
    assert.ok(a === b || (first ? b - a : a - b) === 1, `${a} ${b}`);
    assert.equal(winnerOf(throws), Number(goals[1] > goals[0]));
    assert.ok(isResult(goals));
    lengths.add(Math.max(a, b));
  }
  assert.ok(lengths.has(THROWS - 1) && lengths.has(THROWS) && lengths.has(THROWS + 2));
  for (const bad of [null, undefined, [1, 1], [1], [1, 2, 3], [-1, 2], ['1', 2], 'ab']) assert.equal(isResult(bad), false);
});

test('sudden death, and who throws', () => {
  for (const [a, b, sudden] of [['', '', false], ['xxxxx', 'xxxx', false], ['xxxxx', 'xxxxx', true], ['xxxxx', 'xxxxo', false], ['xxxxxx', 'xxxxx', true], ['xxxxxx', 'xxxxxo', false]]) {
    assert.equal(isSudden([list(a), list(b)]), sudden, `${a} ${b}`);
  }
  for (const team of [0, 1]) {
    const ids = Array.from({ length: 14 }, (_, n) => throwerOf(team, n));
    assert.equal(new Set(ids.slice(0, 7)).size, 7, 'everybody once');
    assert.ok(ids.every((id) => Math.floor(id / 7) === team));
    assert.equal(ids[6], team * 7, 'the keeper last');
    assert.deepEqual(ids.slice(7), ids.slice(0, 7));
  }
});

// Children who only play the shoot-out. corner: from here to the post they aim. save: how often they swipe to the right side. All times in real seconds.
const KIDS = {
  idle: null,
  weak: { corner: 0.3, save: 0.5, delay: 0.9, wait: 2 },
  average: { corner: 0.7, save: 0.62, delay: 0.75, wait: 1.2 },
  good: { corner: 0.95, save: 0.88, delay: 0.5, wait: 1 },
};
function child(match, kid, seed) {
  const k = KIDS[kid], rng = createRng(seed + 900), s = match.state;
  let wait = 0, save = null;
  return (real) => {
    if (!k) return;
    if (s.shot?.team === 1) {
      save ??= k.delay * rng.range(0.7, 1.3);
      save -= real;
      if (save > 0) return;
      save = Infinity;
      match.command({ type: 'save', z: Math.sign(s.shot.z) * (rng.chance(k.save) ? 0.8 : -0.8), h: Math.min(1, s.shot.y / 2) });
      return;
    }
    save = null;
    wait = s.seven?.team === 0 && s.seven.ready && !s.shot ? wait + real : 0;
    if (wait > k.wait) match.command({ type: 'shoot', z: rng.sign() * rng.range(k.corner, 1), h: rng.next() });
  };
}
// A very short match with this score, then the shoot-out.
const play = (options, score = [9, 9], { kid = 'idle', onStep } = {}) => {
  const match = createMatch({ seed: 3, halfSeconds: 0.05, ...options }), { state } = match, events = [], act = child(match, kid, options.seed ?? 3);
  let real = 0;
  for (let i = 0; i < 60 * 600 && state.phase !== 'end'; i++) {
    if (state.phase === 'halftime') match.command({ type: 'resume' });
    if (!state.shootout) state.score.splice(0, 2, ...score);
    else { real += STEP / state.slowmo; act(STEP / state.slowmo); }
    match.step(STEP);
    const now = match.drainEvents();
    events.push(...now);
    onStep?.(match, now);
  }
  return { state, events, real };
};

test('a draw leads to a shoot-out only when the match asks for it', () => {
  for (const [options, score] of [[{}, [9, 9]], [{ shootout: true }, [9, 8]], [{ shootout: true, duel: true }, [9, 9]]]) {
    const { state, events } = play(options, score);
    assert.deepEqual([state.phase, state.shootout], ['end', null]);
    assert.ok(!events.some((e) => e.type === 'shootout' || e.type === 'throw') && !('shootout' in events.at(-1)));
  }
  assert.equal(createMatch({ shootout: true, drill: 'seven' }).state.shootout, null);
});

test('the match before the shoot-out does not change', () => {
  const run = (seed, shootout) => {
    const steps = [];
    playMatch({ seed, difficulty: 'legend', level: 0.9, halfSeconds: 20, shootout, onStep: (m, now) => { if (!m.state.shootout) steps.push(JSON.stringify([m.state, now])); } });
    return steps;
  };
  let draws = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const plain = run(seed, false), cup = run(seed, true), draw = plain.length !== cup.length || plain.at(-1) !== cup.at(-1);
    if (draw) { // only the whistle of the last step is different
      const { score } = JSON.parse(plain.at(-1))[0];
      assert.equal(score[0], score[1]);
      draws++;
    }
    assert.ok(cup.length >= plain.length - 1);
    for (let i = 0; i < plain.length - 1; i++) if (plain[i] !== cup[i]) assert.fail(`seed ${seed}, step ${i}`);
  }
  assert.ok(draws > 0 && draws < 12, `${draws} draws`);
});

// The contract of docs/architecture.md, "Shoot-out".
test('the shoot-out decides the match and leaves its score alone', () => {
  const winners = new Set(), starters = new Set(), endings = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    let before = null;
    const { state, events } = play({ seed, shootout: true, difficulty: 'hard' }, [9, 9], { kid: 'average', onStep: ({ state: s }) => { if (s.shootout) before ??= JSON.stringify([s.stats, s.clock]); } });
    const { shootout } = state, throws = events.filter((e) => e.type === 'throw');
    assert.equal(state.phase, 'end');
    assert.deepEqual(state.score, [9, 9]);
    assert.equal(JSON.stringify([state.stats, state.clock]), before);
    assert.deepEqual(shootout.score, goalsOf(shootout.throws));
    assert.equal(shootout.winner, winnerOf(shootout.throws));
    assert.ok(shootout.winner === 0 || shootout.winner === 1);
    assert.deepEqual(events.filter((e) => e.type === 'shootout').map((e) => e.team), [shootout.first]);
    for (const i of [0, 1]) {
      const mine = throws.filter((e) => e.team === i);
      assert.deepEqual(mine.map((e) => e.good), shootout.throws[i]);
      assert.deepEqual(mine.map((e) => e.player), mine.map((_, n) => throwerOf(i, n)));
    }
    throws.forEach((e, i) => assert.equal(e.team, i % 2 ? 1 - shootout.first : shootout.first));
    assert.deepEqual(throws.at(-1).score, shootout.score);
    assert.deepEqual(events.filter((e) => e.type === 'goal' && e.shootout).map((e) => [e.player, e.score]), throws.filter((e) => e.good).map((e) => [e.player, e.score]));
    assert.equal(events.filter((e) => e.type === 'seven' && e.shootout).length, throws.length);
    assert.ok(!events.some((e) => e.type === 'seven' && !e.shootout && events.indexOf(e) > events.findIndex((x) => x.type === 'shootout')));
    assert.equal(events.filter((e) => e.type === 'sudden').length, Number(shootout.sudden));
    assert.equal(shootout.sudden, throws.length > 2 * THROWS);
    assert.deepEqual(events.filter((e) => e.type === 'end').map((e) => [e.score, e.shootout]), [[[9, 9], shootout.score]]);
    assert.ok(!events.some((e) => ['fire', 'suspension', 'foul', 'pass', 'catch'].includes(e.type) && events.indexOf(e) > events.findIndex((x) => x.type === 'shootout')));
    for (const p of state.players) assert.equal(p.anim, p.team === shootout.winner ? 'cheer' : 'sad');
    winners.add(shootout.winner); starters.add(shootout.first);
    endings.add(shootout.sudden ? 'sudden' : throws.length < 2 * THROWS ? 'early' : 'all');
  }
  assert.deepEqual([winners.size, starters.size, endings.size], [2, 2, 3]);
});

test('the same seed and commands give the same shoot-out', () => {
  const run = (seed) => { const all = []; play({ seed, shootout: true }, [7, 7], { kid: 'average', onStep: (m, now) => all.push(JSON.stringify([m.state, now])) }); return all.join(); };
  assert.ok(run(5) === run(5));
  assert.ok(run(5) !== run(6));
});

test('thrower at the line, keeper in the goal, the others at the middle line, nobody inside another player', () => {
  let keepers = 0, seconds = 0;
  for (let seed = 1; seed <= 25; seed++) {
    play({ seed, shootout: true, difficulty: 'hard' }, [9, 9], {
      kid: 'average',
      onStep: ({ state: s }, now) => {
        const so = s.shootout;
        if (!so) return;
        seconds = now.some((e) => e.type === 'throw' || e.type === 'shootout') ? 0 : seconds + STEP;
        assert.ok(seconds < 16, 'nobody waits long'); // the weak throw after TIME.sevenAuto is part of it
        for (const p of s.players) {
          assert.ok(Math.abs(p.x) < COURT.halfLength && Math.abs(p.z) < (so.throws[so.first].length ? COURT.halfWidth : 11.01), `player ${p.id} at ${p.x} ${p.z}`);
          assert.ok(!p.bench && !p.out);
          for (const q of s.players) if (q.id > p.id) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.75, `${p.id} in ${q.id}`);
        }
        if (s.phase === 'shootout' && !now.length) assert.equal(s.possession, so.team);
        if (s.phase !== 'seven') return;
        const { team, shooter, ready } = s.seven, dir = team ? -1 : 1, p = s.players[shooter], gk = s.players[(1 - team) * 7];
        assert.deepEqual([team, shooter, s.possession], [so.team, so.player, so.team]);
        if (!ready) return;
        if (shooter % 7 === 0) keepers++;
        assert.ok(Math.hypot(p.x - dir * 13, p.z) < 0.3);
        assert.ok(Math.abs(gk.x) > 18.5 && gk.x * dir > 0 && Math.abs(gk.z) < GOAL.halfWidth);
        for (const o of s.players) if (o !== p && o.role !== 'GK' && so.throws[so.first].length) assert.ok(Math.abs(o.x) < 3, `player ${o.id} at ${o.x}`);
      },
    });
  }
  assert.ok(keepers > 0, 'in a long one the keeper throws too');
});

test('after real matches with passes, jumps and suspensions in the last second', () => {
  let n = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { match: { state } } = playMatch({ seed, difficulty: 'hard', level: 0.9, halfSeconds: 20, shootout: true });
    assert.equal(state.phase, 'end');
    if (!state.shootout) continue;
    n++;
    assert.equal(state.score[0], state.score[1]);
    assert.ok(state.shootout.winner !== null);
  }
  assert.ok(n > 3, `${n} shoot-outs`);
});

test('a child that does not throw gets a weak throw, also here', () => {
  const { state } = play({ seed: 2, shootout: true, difficulty: 'easy' });
  assert.ok(state.shootout.throws[0].length > 0);
  assert.equal(state.shootout.winner, 1);
});

// SHOOTOUTS=300 gives a more exact table.
test('balance: exciting and fair on every difficulty', () => {
  const N = Number(process.env.SHOOTOUTS) || 40, table = {};
  console.log('# level 0.9, child     in H    in A    won  sudden  seconds');
  for (const difficulty of ['easy', 'normal', 'hard', 'legend']) {
    for (const kid of Object.keys(KIDS)) {
      const r = { goals: [0, 0], throws: [0, 0], win: 0, sudden: 0, real: 0 };
      for (let seed = 1; seed <= N; seed++) {
        const { state: { shootout: so }, real } = play({ seed, shootout: true, difficulty, level: 0.9 }, [9, 9], { kid });
        for (const i of [0, 1]) { r.goals[i] += so.score[i]; r.throws[i] += so.throws[i].length; }
        r.win += (so.winner === 0) / N; r.sudden += so.sudden / N; r.real += real / N;
      }
      r.rate = r.goals.map((g, i) => g / r.throws[i]);
      table[`${difficulty} ${kid}`] = r;
      const pc = (v) => `${(v * 100).toFixed(0)}%`.padStart(7);
      console.log(`# ${`${difficulty} ${kid}`.padEnd(16)} ${pc(r.rate[0])} ${pc(r.rate[1])} ${pc(r.win)} ${pc(r.sudden)} ${r.real.toFixed(0).padStart(6)}`);
    }
  }
  for (const d of ['easy', 'normal', 'hard', 'legend']) {
    const [idle, weak, average, good] = Object.keys(KIDS).map((k) => table[`${d} ${k}`]);
    assert.ok(idle.win < 0.05, `${d}: waiting does not win`);
    assert.ok(weak.win > 0 && weak.win < average.win && average.win < good.win && good.win > 0.6, `${d}: who plays better wins more often`);
    assert.ok(average.win > 0.1 && average.win < 0.97, `${d}: average ${average.win}`);
    assert.ok(good.rate[0] < 0.9 && good.rate[1] > 0.1, `${d}: nobody is sure of a throw`);
    for (const r of [weak, average, good]) assert.ok(r.real > 45 && r.real < 100, `${d}: ${r.real} s`);
  }
  assert.ok(table['easy average'].win > table['hard average'].win && table['hard average'].win > table['legend average'].win);
});
