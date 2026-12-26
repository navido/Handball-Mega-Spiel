import test from 'node:test';
import assert from 'node:assert/strict';
import { swipeFrom, shotHeight, aimShot, aimSave, nearestReceiver, fullSwipe, SWIPE_MIN } from '../../src/input/geometry.js';

const p = (sx, sy) => ({ sx, sy });
const goal = { lb: p(372, 110), rb: p(472, 110), lt: p(372, 45), rt: p(472, 45) };
const shot = (dx, dy, from = p(422, 260), ms = 200) => aimShot({ from, dx, dy, length: Math.hypot(dx, dy), ms, goal, screenMin: 390 });

test('swipe aim follows the direction from the ball carrier to the goal', () => {
  assert.ok(Math.abs(shot(0, -80).z) < 0.01);
  assert.ok(shot(18, -80).z > 0.2);
  assert.ok(shot(-18, -80).z < -0.2);
  const wing = p(700, 200); // from the right wing the goal is to the left
  const straight = shot(-278, -145, wing);
  assert.ok(Math.abs(straight.z) < 0.2, `z ${straight.z}`);
  assert.ok(Math.abs(shot(-278, -115, wing).z) < 0.7); // some degrees more or less do not jump to a post
  assert.ok(shot(-90, -145, wing).z > 0.8 && shot(-278, -10, wing).z < -0.8);
});

test('a clumsy swipe still goes at the goal', () => {
  for (const [dx, dy, sign] of [[90, -5, 1], [-90, -5, -1], [80, 10, 1], [70, -70, 1], [-70, -70, -1]]) {
    const a = shot(dx, dy);
    assert.equal(Math.sign(a.z), sign, `${dx},${dy}`);
    assert.ok(Math.abs(a.z) <= 0.92);
  }
  assert.equal(shot(0, 80), null); // away from the goal is no shot
});

test('all angles and lengths give a valid aim', () => {
  for (let a = 0; a < 360; a += 3) for (const len of [28, 60, 150, 400]) {
    const dx = Math.sin(a * Math.PI / 180) * len, dy = -Math.cos(a * Math.PI / 180) * len;
    for (const aim of [shot(dx, dy), aimSave(dx, dy)]) {
      if (!aim) continue;
      assert.ok(aim.z >= -1 && aim.z <= 1 && aim.h >= 0 && aim.h <= 1, `${a} ${len} ${JSON.stringify(aim)}`);
    }
  }
});

test('short swipes are low, long swipes are high', () => {
  const h = [30, 60, 100, 140, 200].map((l) => shotHeight(l, 200, 390));
  for (let i = 1; i < h.length; i++) assert.ok(h[i] >= h[i - 1]);
  assert.ok(h[0] < 0.15 && h[4] > 0.8);
  assert.ok(fullSwipe(375) >= 110 && fullSwipe(1200) <= 220);
});

test('save direction', () => {
  const up = aimSave(0, -50), upRight = aimSave(40, -40), left = aimSave(-50, 0), downLeft = aimSave(-40, 40);
  assert.ok(up.z === 0 && up.h > 0.8);
  assert.ok(upRight.z > 0.8 && upRight.h > 0.8);
  assert.ok(left.z < -0.8 && left.h < 0.2);
  assert.ok(downLeft.z < -0.8 && downLeft.h < 0.2);
  assert.equal(aimSave(5, -50).z, 0); // nearly straight
});

test('slow, long and rested swipes', () => {
  const slow = Array.from({ length: 21 }, (_, i) => ({ x: i * 10, y: 0, t: i * 100 })); // 2 seconds
  assert.equal(swipeFrom(slow, 2000).from.x, 110); // only the last 900 ms count
  const rested = [{ x: 0, y: 0, t: 0 }, { x: 0, y: -40, t: 3000 }];
  const s = swipeFrom(rested, 3000);
  assert.ok(s.length >= SWIPE_MIN && s.ms < 100); // resting does not make the swipe slow
});

test('the nearest team-mate gets the pass, a free one wins a close call', () => {
  const o = [{ id: 1, open: 0, sx: 100, sy: 100 }, { id: 2, open: 1, sx: 210, sy: 100 }];
  assert.equal(nearestReceiver(90, 110, o), 1);
  assert.equal(nearestReceiver(153, 100, o), 2);
  assert.equal(nearestReceiver(0, 0, []), null);
});
