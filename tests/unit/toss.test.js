import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, TOSS, createToss, nextScene } from '../../src/shared/toss.js';
import { CAPTAIN, FLOOR, coinAt, film, judge, placeOf } from '../../src/view/toss-film.js';
import { createMatch } from '../../src/sim/index.js';
import { TEAMS } from '../../src/shared/teams.js';
import { messageFor } from '../../src/ui/logic.js';

const STEP = 1 / 60, teams = [TEAMS.blitz, TEAMS.germany], HAND = [0.3, 1.1, -0.5];
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('both teams win half of the tosses, whatever the child chooses', () => {
  for (const side of [0, 1, null]) {
    const random = dice(77); let home = 0;
    for (let i = 0; i < 4000; i++) { const toss = createToss({ random }); if (side !== null) toss.choose(side); home += toss.finish() === 0; }
    assert.ok(Math.abs(home / 4000 - 0.5) < 0.03, `${side}: ${home}`);
  }
});

test('the toss waits for the choice, then it runs to its end and tells every part once', () => {
  const toss = createToss({ random: () => 0.1 }), parts = []; // the star is up
  for (let t = 0; t < 2; t += STEP) parts.push(...toss.step(STEP));
  assert.equal(toss.stage, 'ask'); assert.equal(toss.winner, null);
  assert.equal(toss.choose(5), false); assert.equal(toss.choose(1), true); assert.equal(toss.choose(0), false); // the first choice counts
  assert.equal(toss.stage, 'throw');
  while (!toss.done) parts.push(...toss.step(STEP));
  assert.deepEqual(parts.filter((p) => p !== 'beat'), ['throw', 'land', 'show']);
  assert.equal(toss.winner, 1); assert.equal(toss.finish(), 1);
});

test('without a choice the game chooses, and the toss can end at any time', () => {
  const toss = createToss({ random: dice(5) });
  for (let t = 0; t < TOSS.wait + TOSS.done + 0.1; t += STEP) toss.step(STEP);
  assert.ok(toss.done);
  assert.ok([0, 1].includes(createToss().finish()));
});

test('the same scene never comes twice in a row, and all three come', () => {
  const random = dice(3), seen = new Set();
  let last;
  for (let i = 0; i < 200; i++) { const next = nextScene(last, random); assert.notEqual(next, last); assert.ok(next >= 0 && next < SCENES); seen.add(next); last = next; }
  assert.equal(seen.size, SCENES);
});

// Runs one film and calls see(toss, coin, camera) for every picture.
function watch(scene, up, calm, see) {
  const toss = createToss({ scene, random: () => (up ? 0.9 : 0.1) }), c = {};
  let start = HAND;
  for (let t = 0; !toss.done; t += STEP) {
    if (t > 4) toss.choose(0);
    toss.step(STEP); coinAt(toss, HAND, start, c); see(toss, c, film(toss, c, HAND, calm));
  }
}

test('the coin flies without a jump, shows the right side and stays in the picture', () => {
  for (let scene = 0; scene < SCENES; scene++) for (const up of [0, 1]) {
    let old = null, top = 0;
    watch(scene, up, false, (toss, c, cam) => {
      assert.ok(Object.values(c).every((v) => typeof v === 'boolean' || Number.isFinite(v)));
      if (old) assert.ok(Math.hypot(c.x - old.x, c.y - old.y, c.z - old.z) < 0.25, `scene ${scene}: jump at ${toss.since}`);
      old = { ...c }; top = Math.max(top, c.y);
      if (toss.since >= TOSS.land) assert.equal(Math.round(c.flip / Math.PI) % 2, up);
      if (toss.since >= TOSS.show) assert.ok(c.tilt < 1e-9, 'it lies flat');
      const falls = scene === FLOOR && toss.since > TOSS.land - 0.26 && toss.since < TOSS.land; // the camera waits on the floor, the coin falls into its picture
      if (toss.since >= TOSS.release && toss.since < TOSS.winner && !falls) { // angle between the view and the coin, half of the picture has 19 degrees. The bars of the ui need some of it
        const see = [3, 4, 5].map((i) => cam[i] - cam[i - 3]), to = [c.x - cam[0], c.y - cam[1], c.z - cam[2]];
        const high = (v) => Math.atan2(v[1], Math.hypot(v[0], v[2]));
        const limit = Math.atan(Math.tan(19 * Math.PI / 180) * 0.86 / cam[6]);
        assert.ok(Math.abs(high(see) - high(to)) < limit, `scene ${scene}: coin outside at ${toss.since.toFixed(2)}`);
      }
    });
    assert.ok(top > 2.4 && top < 6, `${top} m`);
    assert.equal(old.y < 0.1, scene === FLOOR);
  }
});

test('the cameras look to the stands, stay under the roof and never stand inside a person', () => {
  for (const calm of [false, true]) for (let scene = 0; scene < SCENES; scene++) {
    const people = [judge(scene, 0), judge(scene, 1), ...Array.from({ length: 14 }, (_, i) => placeOf(i, null))];
    watch(scene, 1, calm, (toss, c, [x, y, z, lx, , , lens]) => {
      assert.ok(lx > x, 'looks to +x'); assert.ok(y > 0.1 && y < 11); assert.ok(lens > 0.8 && lens < 1.6);
      if (y < 2.1) for (const [px, pz] of people) assert.ok(Math.hypot(px - x, pz - z) > 0.45, `scene ${scene}, ${toss.t}`);
    });
  }
});

test('with reduced motion the camera only cuts', () => {
  for (let scene = 0; scene < SCENES; scene++) {
    const pictures = new Set();
    watch(scene, 0, true, (toss, c, cam) => pictures.add(cam.map((v) => v.toFixed(3)).join()));
    assert.ok(pictures.size <= 4, `scene ${scene}: ${pictures.size}`);
  }
});

test('nobody stands in somebody else, and the captains stand at the centre', () => {
  for (let scene = 0; scene < SCENES; scene++) {
    const all = [judge(scene, 0), judge(scene, 1), ...Array.from({ length: 14 }, (_, i) => placeOf(i, null))];
    all.forEach((a, i) => all.forEach((b, k) => { if (i < k) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.6, `${i} and ${k}`); }));
  }
  for (const i of [CAPTAIN, 7 + CAPTAIN]) assert.ok(Math.hypot(...placeOf(i, null).slice(0, 2)) < 2);
});

test('the winner of the toss throws off, the other team starts the second half', () => {
  for (const first of [0, 1]) {
    const m = createMatch({ seed: 4, teams, halfSeconds: 8, first }), s = m.state;
    assert.equal(s.possession, first); assert.equal(s.players[s.ball.owner].team, first);
    const starts = [];
    for (let i = 0; i < 60 * 60 && s.phase !== 'halftime'; i++) { m.step(STEP); starts.push(...m.drainEvents().filter((e) => e.type === 'kickoff')); }
    assert.equal(starts[0].team, first);
    assert.equal(s.phase, 'halftime'); m.command({ type: 'resume' });
    assert.equal(s.possession, 1 - first);
  }
  assert.equal(createMatch({ teams }).state.possession, 0);
  assert.equal(createMatch({ teams, drill: 'pass', first: 1 }).state.possession, 0); // a lesson belongs to the child
});

test('a message says who throws off when the child has skipped the toss', () => {
  assert.equal(messageFor({ type: 'first', team: 0 }, teams).key, 'toss.us');
  assert.equal(messageFor({ type: 'first', team: 1 }, teams).vars.team, teams[1].name);
});
