import test from 'node:test';
import assert from 'node:assert/strict';
import { BACK, HOLD, NET_MAX, NET_TIME, SPARK, STAR, ZOOM_MAX, createFreeze, createLandings, createSparks, createZoom, netPush, walkTrail } from '../../src/view/impact.js';

const RATES = [15, 24, 30, 60, 90, 120];

test('the short stop stays in 0..1 and always ends at 1, at every frame rate', () => {
  for (const kind of Object.keys(HOLD)) for (const fps of RATES) {
    const f = createFreeze();
    assert.equal(f.scale(), 1);
    f.hit(kind);
    assert.ok(f.scale() < 0.1, `${kind} starts`);
    let before = 0;
    for (let t = 0; t < HOLD[kind] + BACK + 1e-6; t += 1 / fps) {
      const s = f.scale();
      assert.ok(s >= 0 && s <= 1 && s >= before, `${kind} at ${fps}`);
      before = s; f.update(1 / fps);
    }
    f.update(1 / fps);
    assert.equal(f.scale(), 1, `${kind} at ${fps}`);
  }
});

test('many hits in a row cannot hold the game', () => {
  const f = createFreeze();
  let game = 0, real = 0;
  for (let i = 0; i < 600; i++) { f.hit('goal'); game += f.scale() / 60; real += 1 / 60; f.update(1 / 60); }
  assert.ok(game > real * 0.7, `${game} of ${real}`);
  f.hit('unknown'); f.update(1); f.update(0);
  assert.equal(f.scale(), 1);
});

test('the zoom is small, never negative and goes back to 0', () => {
  for (const fps of RATES) {
    const z = createZoom();
    let top = 0;
    for (let i = 0; i < fps; i++) { if (i < 5) z.kick(1); const v = z.update(1 / fps); assert.ok(v >= 0 && v <= ZOOM_MAX); top = Math.max(top, v); }
    assert.ok(ZOOM_MAX <= 0.04 && top > ZOOM_MAX * 0.4);
    for (let i = 0; i < fps * 2; i++) z.update(1 / fps);
    assert.equal(z.update(1 / fps), 0);
  }
});

test('the net bulges most at the hit point and comes to rest', () => {
  assert.equal(netPush(0, 0, 1), 0);
  assert.equal(netPush(0, -0.1, 1), 0); // the ball is not there yet
  assert.equal(netPush(0, NET_TIME, 1), 0);
  assert.ok(netPush(0, 0.08, 1) > 0.4);
  assert.ok(netPush(0, 0.08, 1) > netPush(1, 0.08, 1) + 0.2);
  assert.ok(netPush(0, 0.08, 1) > netPush(0, 0.08, 0.6));
  for (let t = 0; t < NET_TIME; t += 0.01) for (let d = 0; d < 3; d += 0.2) assert.ok(Math.abs(netPush(d, t, 1.1)) <= NET_MAX);
});

test('the trail has the wanted length, even points, and never leaves the path', () => {
  const path = new Float32Array([-1, 1, 0, -2, 1, 0, -2, 1, 1]), out = new Float32Array(15);
  assert.equal(walkTrail(path, 3, 0, 1, 0, 2.4, out, 5), 2.4);
  assert.deepEqual([...out.slice(0, 3)], [0, 1, 0]);
  assert.ok(Math.abs(out[3] + 0.6) < 1e-5);
  assert.ok(Math.abs(out[12] + 2) < 1e-5 && Math.abs(out[14] - 0.4) < 1e-5); // around the corner
  assert.equal(walkTrail(path, 3, 0, 1, 0, 99, out, 5), 3);
  assert.ok(Math.abs(out[14] - 1) < 1e-5);
  assert.equal(walkTrail(new Float32Array(9), 3, 0, 0, 0, 2, out, 5), 0);
  assert.ok(out.every((v) => v === 0));
});

test('sparks use a fixed pool again and again and die out', () => {
  const c = { r: 1, g: 1, b: 1 }, s = createSparks(16);
  const at = s.at;
  for (let i = 0; i < 20; i++) s.dust(0, 0, 1, 5, c);
  assert.equal(s.update(0.01), 16);
  assert.equal(s.at, at);
  assert.equal(at.length, 64);
  for (let i = 0; i < 60; i++) s.update(1 / 60);
  assert.equal(s.update(1 / 60), 0);
  assert.equal(s.hit(1, 1, 1, 1, 4, [c, c, c]), true);
  assert.equal(s.update(0.01), 5);
  assert.deepEqual([s.kind[0], s.kind[2]].sort(), [STAR, SPARK]);
  assert.ok(s.look.every(Number.isFinite) && s.at.every(Number.isFinite));
});

test('never more than three flashes in one second', () => {
  const c = { r: 1, g: 1, b: 1 }, s = createSparks(48);
  let n = 0;
  for (let i = 0; i < 60; i++) { if (s.hit(0, 1, 0, 1, 4, [c, c, c])) n++; s.update(1 / 60); }
  assert.ok(n >= 1 && n <= 3, `${n}`);
});

test('dust only after a real jump, not after a new line-up', () => {
  const l = createLandings(1);
  assert.equal(l.step(0, 0, 0, 0), 0);
  for (const y of [0.1, 0.4, 0.2]) assert.equal(l.step(0, 0, y, 0), 0);
  assert.ok(l.step(0, 0.1, 0, 0) > 0.5);
  assert.equal(l.step(0, 0.1, 0, 0), 0); // only once
  l.step(0, 0, 0.5, 0);
  assert.equal(l.step(0, 8, 0, 0), 0); // moved to another place
  l.step(0, 8, 0.1, 0);
  assert.equal(l.step(0, 8, 0, 0), 0); // a small hop
});
