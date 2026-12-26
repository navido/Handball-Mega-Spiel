import test from 'node:test';
import assert from 'node:assert/strict';
import { swipeFrom, aimDrag, stickMove, aimSave, nearestReceiver, SWIPE_MIN } from '../../src/input/geometry.js';

test('the aim follows the finger: the same drag gives the same spot', () => {
  const aim = (dx, dy) => aimDrag(dx, dy, 390);
  assert.equal(aim(0, -60).z, 0);
  assert.ok(aim(30, -60).z > 0.3 && aim(-30, -60).z < -0.3);
  assert.deepEqual([aim(200, 0).z, aim(-200, 0).z], [1, -1]);
  assert.ok(aim(80, 0).h < 0.2 && aim(80, -60).h > 0.4 && aim(80, -160).h === 1);
  assert.equal(aim(10, 80), null); // pulled down: no shot
});

test('all drags give a valid aim', () => {
  for (let a = 0; a < 360; a += 3) for (const len of [14, 28, 60, 150, 400]) {
    const dx = Math.sin(a * Math.PI / 180) * len, dy = -Math.cos(a * Math.PI / 180) * len;
    for (const aim of [aimDrag(dx, dy, 390), aimSave(dx, dy)]) {
      if (!aim) continue;
      assert.ok(aim.z >= -1 && aim.z <= 1 && aim.h >= 0 && aim.h <= 1, `${a} ${len} ${JSON.stringify(aim)}`);
    }
  }
});

test('thumb stick: up runs to the goal, right runs right, never faster than 1', () => {
  assert.ok(stickMove(0, -44).x === 1 && Math.abs(stickMove(0, -44).z) < 1e-9);
  assert.ok(stickMove(22, 0).z === 0.5);
  assert.ok(Math.hypot(stickMove(300, 300).x, stickMove(300, 300).z) < 1.0001);
  assert.deepEqual(stickMove(3, 3), { x: 0, z: 0 });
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
