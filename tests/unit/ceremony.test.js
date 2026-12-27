import test from 'node:test';
import assert from 'node:assert/strict';
import { CAPTAIN, CUP, DONE, RISE, STEPS, cupHeight, lineUp, risen } from '../../src/shared/ceremony.js';

const step = (place) => STEPS.find((s) => s.place === place);

test('the third place comes first, then the second, then the first, then the cup', () => {
  assert.ok(step(3).at + RISE <= step(2).at && step(2).at + RISE <= step(1).at && step(1).at + RISE <= CUP.at && CUP.at < CUP.lands && CUP.lands < DONE);
  assert.ok(step(1).high > step(2).high && step(2).high > step(3).high);
});

test('a step starts in the ground, ends exactly on its place and never jumps', () => {
  for (const s of STEPS) {
    assert.ok(Math.abs(risen(s, 0)) < 1e-9);
    assert.equal(risen(s, s.at + RISE), 1); assert.equal(risen(s, DONE), 1);
    for (let t = 0; t < DONE; t += 1 / 60) { const v = risen(s, t); assert.ok(v > -1e-9 && v < 1.2 && Math.abs(risen(s, t + 1 / 60) - v) < 0.16); }
  }
});

test('the cup only comes down and lands in the hands', () => {
  assert.equal(cupHeight(0), 1); assert.equal(cupHeight(CUP.lands), 0); assert.equal(cupHeight(DONE), 0);
  for (let t = 0; t < DONE; t += 0.05) assert.ok(cupHeight(t + 0.05) <= cupHeight(t));
});

test('all seven of the child and three of each other team stand on their step with room around them', () => {
  const all = lineUp(), of = (team) => all.filter((p) => p.team === team);
  assert.deepEqual(of(0).map((p) => p.index).sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(of(1).length, 3); assert.equal(of(2).length, 3);
  const captain = of(0).find((p) => p.index === CAPTAIN);
  assert.equal(captain.x, 0); assert.ok(of(0).every((p) => p.z <= captain.z), 'nobody stands in front of the captain');
  for (const p of all) {
    assert.equal(STEPS[p.step].place, p.team + 1);
    assert.ok(Math.abs(p.x) + 0.25 < STEPS[p.step].wide / 2 && Math.abs(p.z) < 1);
    for (const q of all) if (p !== q && p.team === q.team) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.6);
  }
  const edges = STEPS.map((s) => [s.x - s.wide / 2, s.x + s.wide / 2]).sort((a, b) => a[0] - b[0]);
  assert.ok(edges[0][1] <= edges[1][0] + 1e-9 && edges[1][1] <= edges[2][0] + 1e-9, 'the steps do not overlap');
});
