// The ceremony of the Eurotops: the screen (src/ui/career/champion.js), the scene (src/view/euro-podium.js) and the cup (src/view/euro-cup.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { careerIn, playUntil } from '../../dev/ui/states.js';
import { CUP, DONE, RISE, STEPS } from '../../src/shared/ceremony.js';
import { CLUBS, clubTeam } from '../../src/shared/clubs.js';
import { podiumOf } from '../../src/shared/euro.js';
import { setLanguage, t } from '../../src/shared/i18n.js';
import { nextSeason } from '../../src/shared/league.js';
import { dressPair } from '../../src/shared/team.js';
import { championCss, championHtml, honoursOf, TIMES } from '../../src/ui/career/champion.js';
import { EURO_CUP, euroCupGeometry } from '../../src/view/euro-cup.js';
import { createEuroPodium, cupDown, FLAGS, lifted, LIFT } from '../../src/view/euro-podium.js';

const winner = { winner: 'own', stage: 'winner' };

test('the ceremony knows the season, which title it is, and who stands on places 2 and 3', () => {
  const career = careerIn('won'), [, second, third] = podiumOf(career.season.euro);
  assert.deepEqual(honoursOf(career), { season: 4, title: 1, others: [second, third] });
  const again = (...cups) => honoursOf({ ...career, history: [...career.history, ...cups.map((euro) => ({ euro }))] }).title;
  assert.equal(again(winner), 2); assert.equal(again(winner, winner), 3);
  assert.equal(again({ winner: 'paris', stage: 'final' }, undefined), 1); // somebody else's cup does not count
});

test('the titles of a real career are counted, and a season without the cup does no harm', () => {
  const years = careerIn('years'); // won two cups
  assert.equal(honoursOf({ ...careerIn('won'), history: years.history }).title, 3);
  assert.deepEqual(honoursOf({ ...years, season: { ...years.season, euro: null } }).others, []);
  assert.deepEqual(honoursOf(nextSeason(playUntil(careerIn('won'), () => false))).others, []); // the cup of the new season is not over
});

test('the texts come with the scene: 3, 2, 1, then the headline with the lift. The button is there first', () => {
  const at = (place) => STEPS.find((s) => s.place === place).at;
  for (const [key, place] of [['place3', 3], ['place2', 2], ['us', 1]]) assert.ok(TIMES[key] > at(place) && TIMES[key] <= at(place) + RISE, key);
  assert.equal(TIMES.title, CUP.lands);
  assert.ok(TIMES.go < TIMES.us && TIMES.more > TIMES.title && TIMES.more <= DONE);
  assert.match(championCss, /animation:hms-prize/); assert.match(championHtml, /data-do="done"/);
});

test('every text of the screen exists in both languages', () => {
  const keys = [...championHtml.matchAll(/data-[tl]="([^"]+)"/g)].map((m) => m[1]).concat('career.champion.first', 'career.champion.again');
  for (const language of ['de', 'en']) { setLanguage(language); for (const k of keys) assert.notEqual(t(k), k); assert.match(t('career.champion.again', { n: 12 }), /12/); }
});

test('the cup comes down, rests in the hands for a moment, and is up exactly when the music plays', () => {
  assert.equal(cupDown(CUP.at), 1); assert.equal(cupDown(LIFT.takes), 0); assert.equal(lifted(LIFT.takes), 0); assert.equal(lifted(CUP.lands), 1);
  assert.ok(CUP.at < LIFT.takes && LIFT.takes < LIFT.up && LIFT.up === CUP.lands && lifted(CUP.lands - 0.1) < 1);
  for (let s = 0; s < DONE; s += 0.05) { assert.ok(cupDown(s + 0.05) <= cupDown(s)); assert.ok(lifted(s + 0.05) >= lifted(s)); assert.ok(!(cupDown(s) > 0 && lifted(s) > 0)); }
});

test('the cup is one shape within its budget, and its grips are at the handles', () => {
  const g = euroCupGeometry(); g.computeBoundingBox();
  assert.ok(g.index.count / 3 < 7000, `${g.index.count / 3} triangles`);
  assert.ok(Math.abs(g.boundingBox.min.y - EURO_CUP.low) < 0.02 && Math.abs(g.boundingBox.max.y - EURO_CUP.top) < 0.05, `${g.boundingBox.min.y} to ${g.boundingBox.max.y}`);
  const p = g.attributes.position, [x, y] = EURO_CUP.grip; let near = 9;
  for (let i = 0; i < p.count; i++) near = Math.min(near, Math.hypot(Math.abs(p.getX(i)) - x, p.getY(i) - y));
  assert.ok(near < 0.06, `${near}`);
});

test('the flags are only colours, and no two are the same', () => {
  assert.equal(new Set(FLAGS.map((f) => JSON.stringify(f))).size, FLAGS.length);
  for (const f of FLAGS) for (const c of Object.values(f)[0]) assert.match(c, /^#[0-9a-f]{6}$/);
});

// The whole scene without a browser: pictures are painted on a canvas that does nothing.
function withCanvas(run) {
  const nothing = new Proxy(() => {}, { get: (o, k) => (k === 'width' ? 40 : k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true });
  const before = [globalThis.document, globalThis.Path2D];
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => nothing }) }; globalThis.Path2D = class {};
  try { return run(); } finally { [globalThis.document, globalThis.Path2D] = before; }
}
const kitOf = (team, i) => ({ ...team.colors, pattern: team.pattern, crest: team.crest, keeper: i === 0, shoes: '#222222', socks: '#ffffff' });
function build(first, options = {}) {
  const [a, b, c] = [first, 'paris', 'barcelona'].map(clubTeam);
  const show = createEuroPodium({ teams: [a, dressPair(a, b)[1], dressPair(a, c)[1]], kitOf, level: 3, high: true, calm: false, ...options });
  show.resize(844, 390); return show;
}
// What the phone has to draw: draw calls with those for the shadows, and triangles
function cost(scene) {
  let calls = 0, triangles = 0;
  scene.traverseVisible((o) => {
    if (!o.isMesh) return;
    const n = o.geometry.index.count / 3 * (o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : 1), times = o.castShadow ? 2 : 1;
    calls += times; triangles += n * times;
  });
  return { calls, triangles };
}

test('the finished scene stays inside the budgets, and slow phones get less', () => withCanvas(() => {
  const run = (high) => { const show = build('kiel', { high }); while (show.t < DONE) show.update(0.1); show.burst(!high); const c = cost(show.scene); show.dispose(); return c; }, rich = run(true), poor = run(false);
  assert.ok(rich.calls <= 85 && rich.triangles < 185000, JSON.stringify(rich));
  assert.ok(poor.triangles < rich.triangles * 0.9, JSON.stringify(poor));
}));

test('the captain holds the cup over the head, in front of the team and above everybody', () => withCanvas(() => {
  const show = build('hamburg'); while (show.t < DONE) show.update(1 / 30);
  const root = show.scene.children.find((o) => o.isGroup), cup = root.children.find((o) => o.material?.uniforms?.uMark && !o.geometry.isInstancedBufferGeometry), people = root.children.filter((o) => o.isSkinnedMesh);
  assert.equal(people.length, 13); assert.ok(people.every((m) => m.visible) && cup.visible);
  const captain = people[0].position; // the first one in lineUp()
  assert.ok(Math.abs(cup.position.x) < 0.1 && cup.position.y + EURO_CUP.low * cup.scale.y > captain.y + 1.3, `${cup.position.y} over ${captain.y}`);
  show.dispose();
}));

test('with reduced motion nothing moves, and the cup is up from the start', () => withCanvas(() => {
  const show = build('kiel', { calm: true }), look = () => { show.update(0.1); show.scene.updateMatrixWorld(true); const list = []; show.scene.traverse((o) => list.push(...o.matrixWorld.elements)); return list; }, first = look();
  assert.ok(show.t > DONE); look(); assert.deepEqual(look(), first); show.dispose();
}));

test('every club can stand on the podium', () => withCanvas(() => {
  for (const { id } of CLUBS) { const show = build(id); show.update(0.1); show.dispose(); }
}));
