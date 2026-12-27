import test from 'node:test';
import assert from 'node:assert/strict';
import { AWAY, HOME } from '../../src/shared/constants.js';
import { bannerGeometry, clothGeometry, fanGeometry } from '../../src/view/crowd.js';
import { AISLES, HANDS, WAVE_WIDTH, blockOf, crowdMood, depthOf, dressSeats, newMood, waveLift, wavePlace } from '../../src/view/fans.js';
import { Builder } from '../../src/view/geo.js';
import { HALLS } from '../../src/view/halls.js';
import { STAND_OF, buildSeats } from '../../src/view/stands.js';

const triangles = (g) => g.index.count / 3;
const OLD_FAN = 78; // triangles of the simple fans before

for (const [id, kind] of Object.entries(STAND_OF)) {
  const { seats } = buildSeats(kind, new Builder(), new Builder(), HALLS[id], ['#ff0000', '#0000ff']);
  const dressed = dressSeats(seats), { teams, hands, banners } = dressed;

  test(`${id}: both teams have their own blocks, HOME on the left and AWAY on the right`, () => {
    assert.deepEqual(dressSeats(seats), dressed); // always the same
    for (const team of [HOME, AWAY]) {
      const share = teams.filter((t) => t === team).length / seats.length;
      assert.ok(share > 0.18 && share < 0.42, `team ${team}: ${share}`);
      assert.ok(seats.some((s, i) => teams[i] === team && s[0] > 25.18 && Math.abs(s[2]) < 15), `team ${team} behind the goal`);
    }
    seats.forEach((s, i) => { if (teams[i] !== null) assert.equal(teams[i], s[2] < 0 ? HOME : AWAY); });
  });

  test(`${id}: flags, scarves and banners are with the right fans and behind the front edge`, () => {
    for (const team of [HOME, AWAY]) {
      const count = (what) => hands.filter((h, i) => h === what && teams[i] === team).length;
      assert.ok(count(HANDS.flag) >= 3 && count(HANDS.flag) <= 12, `${count(HANDS.flag)} flags`);
      assert.ok(count(HANDS.scarf) >= 3 && count(HANDS.scarf) <= 18, `${count(HANDS.scarf)} scarves`);
      assert.equal(banners.filter((b) => b.team === team).length, 2);
    }
    hands.forEach((h, i) => {
      if (h) assert.notEqual(teams[i], null);
      if (h === HANDS.flag) assert.ok(depthOf(seats[i]) > 0.9);
    });
    for (const b of banners) {
      assert.ok(depthOf([b.x, b.y, b.z]) > 1);
      if (b.x < 25) for (const a of AISLES) assert.ok(Math.abs(b.x - a) > 2.3, `banner over the stairs at ${b.x}`);
    }
    const p = bannerGeometry(banners).attributes.position;
    for (let i = 0; i < p.count; i++) assert.ok(depthOf([p.getX(i), 0, p.getZ(i)]) > 0.3);
  });

  test(`${id}: the crowd costs at most 20,000 triangles more than before`, () => {
    const things = hands.filter((h) => h === HANDS.flag || h === HANDS.scarf).length;
    const extra = (seats.length + 10) * (triangles(fanGeometry()) - OLD_FAN) + things * triangles(clothGeometry()) + triangles(bannerGeometry(banners));
    assert.ok(extra <= 20000, `${extra} more triangles`);
  });
}

test('a fan has few triangles, and their front sides look outwards', () => {
  const g = fanGeometry(), p = g.attributes.position, n = g.attributes.normal, ix = g.index.array;
  assert.ok(triangles(g) <= 92, `${triangles(g)}`);
  for (const k of ['position', 'normal', 'color', 'part']) assert.ok([...g.attributes[k].array].every(Number.isFinite), k);
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((q) => [p.getX(ix[i + q]), p.getY(ix[i + q]), p.getZ(ix[i + q])]);
    const u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]);
    const face = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const m = [0, 1, 2].reduce((s, q) => s + n.getX(ix[i + q]) * face[0] + n.getY(ix[i + q]) * face[1] + n.getZ(ix[i + q]) * face[2], 0);
    assert.ok(m > 0, `triangle ${i / 3}`);
  }
});

test('the wave runs around the stands without a jump', () => {
  assert.equal(wavePlace(-16, -15.5), 0); assert.equal(wavePlace(-16, 15.5), 1); assert.equal(wavePlace(26, 0), 0.5);
  const way = [];
  for (let x = -16; x < 25; x += 0.25) way.push([x, -17]);
  for (let a = 90; a >= 0; a -= 3) way.push([25 + Math.cos(a * Math.PI / 180) * 2, -15 - Math.sin(a * Math.PI / 180) * 2]);
  for (let z = -15; z <= 15; z += 0.25) way.push([27, z]);
  for (let a = 0; a <= 90; a += 3) way.push([25 + Math.cos(a * Math.PI / 180) * 2, 15 + Math.sin(a * Math.PI / 180) * 2]);
  for (let x = 25; x >= -16; x -= 0.25) way.push([x, 17]);
  let old = 0;
  for (const [x, z] of way) { const v = wavePlace(x, z); assert.ok(v >= old - 1e-9 && v - old < 0.01, `${x} ${z}`); old = v; }
  assert.equal(waveLift(0.4, 0.4), 1); assert.equal(waveLift(0.4, 0.4 + WAVE_WIDTH), 0);
  assert.ok(waveLift(0.4, 0.42) > waveLift(0.4, 0.45));
  assert.equal(blockOf(26, 0), null); // nobody in team colours directly behind the goal
});

test('the crowd claps near the goal and makes no wave in exciting moments', () => {
  const m = newMood(), state = (o) => ({ phase: 'play', possession: HOME, ball: { x: 0 }, shot: null, seven: null, ...o });
  const at = (o, mode = 'match') => crowdMood(state(o), mode, m);
  assert.equal(at({}).quiet, true); assert.equal(m.clap[0], 0);
  at({ ball: { x: 14 } }); assert.ok(m.clap[0] === 1 && m.clap[2] < 0.3 && !m.quiet);
  at({ ball: { x: -14 }, possession: AWAY }); assert.ok(m.clap[2] === 1 && m.clap[0] < 0.3);
  assert.ok(at({ shot: { team: AWAY } }).hush && !m.quiet && m.near === 0);
  assert.ok(at({ phase: 'seven', seven: { team: HOME } }).hush && !m.quiet && m.clap[0] === 1);
  assert.ok(at({ phase: 'goal' }).party > 0 && m.hush && !m.fair);
  assert.equal(at({ phase: 'end' }).fair, true); // at the end nobody is sad, everybody claps
  assert.equal(at({}, 'team').quiet, false);
});
