import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../src/sim/index.js';
import { DRILLS } from '../../src/sim/drills.js';
import { STEP } from '../../src/shared/constants.js';
import { TEXTS } from '../../src/shared/i18n.js';
import {
  LESSONS, PRACTICE, PRACTICE_HALF, cleanSchool, createTasks, drillStars, isNewPlayer, lessonOf, nextLesson, recordLesson, schoolStars,
} from '../../src/shared/school.js';
import { cleanProgress } from '../../src/shared/world.js';
import { cleanCareers, createCareer, nextSeason, isOver, putCareer, recordMatchday } from '../../src/shared/league.js';
import { messageFor, tipOf } from '../../src/ui/logic.js';
import { playMatch, teams } from './sim-bots.js';

const drills = LESSONS.map((l) => l.id).filter((id) => id !== PRACTICE);
const create = (id, seed = 1) => createMatch({ seed, difficulty: 'easy', teams, drill: id });

// A child who does what the lesson asks for.
const PUPIL = {
  move(m, s) {
    const p = s.players[s.ball.owner], to = s.drill.target;
    if (p && to) m.command({ type: 'move', x: to.x - p.x, z: to.z - p.z });
  },
  pass(m, s) {
    const best = [...s.passOptions].sort((a, b) => b.open - a.open)[0];
    if (best?.open > 0.6) m.command({ type: 'pass', to: best.id });
  },
  shoot(m, s) {
    const z = [0.95, -0.95].find((side) => m.command({ type: 'aim', z: side, h: 0.9 }) && s.aim.chance > 0.6);
    if (z) m.command({ type: 'shoot', z, h: 0.9 });
  },
  defend(m) { m.command({ type: 'defend', target: null }); },
  save(m, s) { if (s.shot) m.command({ type: 'save', z: Math.sign(s.shot.z) * 0.8, h: 0.5 }); },
  seven(m, s) { if (s.shot) PUPIL.save(m, s); else m.command({ type: 'shoot', z: 0.95, h: 0.9 }); },
};
function run(id, pupil, seconds, seed) {
  const m = create(id, seed), s = m.state, events = [];
  let t = 0;
  for (; t < seconds && s.phase !== 'end'; t += STEP) {
    if (Math.round(t / STEP) % 12 === 0) pupil?.(m, s);
    m.step(STEP);
    events.push(...m.drainEvents());
  }
  return { m, s, events, t };
}

test('every lesson has a drill, and only the practice match has none', () => {
  assert.deepEqual(Object.keys(DRILLS), drills);
  assert.equal(LESSONS.at(-1).id, PRACTICE);
  for (const { id } of LESSONS) for (const lang of ['de', 'en']) for (const key of [`school.${id}`, `lesson.${id}`, `tip.${id}`]) assert.ok(TEXTS[lang][key], key);
});

for (const id of drills) {
  test(`drill "${id}": a child who follows the hint finishes it quickly`, () => {
    for (let seed = 1; seed <= 25; seed++) {
      const { s, events, t } = run(id, PUPIL[id], 70, seed);
      assert.equal(s.phase, 'end', `seed ${seed}: ${JSON.stringify(s.drill)}`);
      assert.equal(s.drill.done, s.drill.need);
      assert.ok(t > 3, `seed ${seed}: ${t}`);
      assert.equal(events.filter((e) => e.type === 'drill' && e.good).length, s.drill.need);
      assert.equal(events.filter((e) => e.type === 'end').length, 1);
      assert.ok(!events.some((e) => ['foul', 'suspension', 'passive', 'halftime'].includes(e.type)));
    }
  });

  test(`drill "${id}": it waits for a child who does nothing`, () => {
    for (let seed = 1; seed <= 5; seed++) {
      const { s, events } = run(id, null, 60, seed);
      assert.notEqual(s.phase, 'end');
      assert.equal(s.drill.done, 0, `seed ${seed}`);
      assert.equal(s.passive, false);
      assert.equal(s.clock, create(id).state.clock);
      assert.ok(!events.some((e) => e.type === 'pass' && e.team === 0) && s.stats[0].shots === 0);
    }
  });

  test(`drill "${id}": any commands at any time never break it`, () => {
    for (let seed = 1; seed <= 6; seed++) {
      let n = seed;
      const next = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
      const { s } = run(id, (m) => {
        const type = ['move', 'pass', 'shoot', 'aim', 'defend', 'save'][Math.floor(next() * 6)];
        m.command({ type, x: next() * 2 - 1, z: next() * 2 - 1, h: next(), to: Math.floor(next() * 8), target: Math.floor(next() * 15) });
      }, 90, seed);
      for (const p of s.players) assert.ok(Number.isFinite(p.x + p.y + p.z));
      assert.ok(Number.isFinite(s.ball.x + s.ball.y + s.ball.z));
    }
  });
}

test('a mistake always comes with a tip that has a text', () => {
  for (const id of drills) for (const done of [0, 1]) {
    const m = messageFor({ type: 'drill', id, good: false, done }, teams);
    assert.equal(m.sub, tipOf(id, done));
    for (const lang of ['de', 'en']) assert.ok(TEXTS[lang][m.key] && TEXTS[lang][m.sub], m.sub);
    assert.ok(m.prio > messageFor({ type: 'goal', team: 1, player: 10 }, teams).prio);
  }
});

test('the drill accepts only the commands of its lesson', () => {
  const { m } = run('pass', null, 4);
  assert.equal(m.command({ type: 'shoot', z: 1, h: 1 }), false);
  assert.equal(m.command({ type: 'aim', z: 1, h: 1 }), false);
  assert.equal(m.command({ type: 'pass', to: m.state.passOptions[0].id }), true);
});

test('the same seed gives the same drill', () => {
  const [a, b] = [1, 2].map(() => JSON.stringify(run('shoot', PUPIL.shoot, 20, 7).s));
  assert.equal(a, b);
});

test('a mistake is counted, and the drill starts again', () => {
  const wrong = (m, s) => { if (s.shot) m.command({ type: 'save', z: -Math.sign(s.shot.z), h: 0.5 }); };
  const { s, events } = run('save', wrong, 30);
  assert.equal(s.drill.done, 0);
  assert.ok(s.drill.misses >= 3);
  assert.ok(events.filter((e) => e.type === 'shot').length >= 3);
});

test('stars: every finished lesson gives at least one', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 99].map((misses) => drillStars({ id: 'save', misses, t: 500 })), [3, 3, 2, 2, 1, 1]);
  assert.deepEqual([5, 20, 500].map((t) => drillStars({ id: 'move', misses: 0, t })), [3, 2, 1]);
});

test('results are kept, the best one counts, and broken data does no harm', () => {
  for (const bad of [null, 7, 'x', { stars: 3 }, { stars: { move: 'a', pass: -1, nope: 3 } }]) assert.deepEqual(cleanSchool(bad), { stars: {}, asked: false });
  let school = cleanSchool({ stars: { move: 9 }, asked: true });
  assert.deepEqual(school, { stars: { move: 3 }, asked: true });
  assert.equal(nextLesson(school), 'pass');
  let r = recordLesson(school, 'move', 1);
  assert.deepEqual([r.school.stars.move, r.stars, r.next, r.finished], [3, 1, 'pass', false]);
  for (const { id } of LESSONS) { r = recordLesson(school, id, 2); school = r.school; }
  assert.deepEqual([r.next, r.finished, schoolStars(school), school.asked], [null, true, 15, true]);
  assert.equal(recordLesson(school, 'pass', 3).finished, false); // only once
  assert.equal(lessonOf('nope'), null);
});

test('the tasks of the practice match count only what the child did', () => {
  const tasks = createTasks();
  assert.equal(tasks.stars, 1);
  for (const type of ['pass', 'pass', 'pass', 'goal', 'steal', 'save']) tasks.event({ type, team: 1 });
  assert.ok(tasks.list.every((x) => x.done === 0));
  for (const type of ['pass', 'pass', 'pass', 'pass', 'goal']) tasks.event({ type, team: 0 });
  assert.equal(tasks.stars, 2);
  tasks.event({ type: 'block', team: 0 }); tasks.event({ type: 'save', team: 0 });
  assert.equal(tasks.stars, 3);
  assert.deepEqual(tasks.list.map((x) => x.done), [3, 1, 1, 1]);
});

test('an average child can do most tasks in one practice match', () => {
  let sum = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const tasks = createTasks();
    playMatch({ seed, halfSeconds: PRACTICE_HALF, help: true, onStep: (m, events) => events.forEach((e) => tasks.event(e)) });
    sum += tasks.stars;
  }
  assert.ok(sum / 40 > 2.2, `${sum / 40}`);
});

test('only a player who has played nothing yet is new, and only until the question came', () => {
  const school = cleanSchool(null), trip = cleanProgress(null), none = cleanCareers(null);
  const fresh = createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 4 }), one = recordMatchday(fresh, [9, 7]);
  let season = fresh;
  while (!isOver(season)) season = recordMatchday(season, [9, 7]);
  const next = nextSeason(season, { teams: 10, legs: 1, difficulty: 'easy' });
  assert.equal(isNewPlayer(school, trip, none), true);
  assert.equal(isNewPlayer(school, trip, putCareer(none, 1, fresh)), true, 'a career without a match');
  assert.equal(isNewPlayer({ ...school, asked: true }, trip, none), false);
  assert.equal(isNewPlayer(cleanSchool({ stars: { move: 1 } }), trip, none), false);
  assert.equal(isNewPlayer(school, cleanProgress({ stars: { germany: 1 } }), none), false);
  assert.equal(isNewPlayer(school, cleanProgress({ losses: { germany: 1 } }), none), false);
  assert.equal(isNewPlayer(school, trip, putCareer(none, 2, one)), false, 'a matchday of the career');
  assert.equal(isNewPlayer(school, trip, putCareer(none, 0, next)), false, 'the first day of the second season');
});
