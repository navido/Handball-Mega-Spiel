// Heilbronn: the Traubenbottich. The stadium IS a harvest tub of oak staves and iron hoops, full of shiny grapes. Whole bunches hang over its rim,
// and one huge vine leaf is the roof of the entrance. Size 1 is a flat tub, size 2 a full one with a ladder, size 3 has a green stalk on the heap,
// two small tubs with green grapes and a press from which the juice runs. Inside one sits in the tub, under a pergola with leaves and bunches of light.
// Around it: the Neckar with a cargo ship, steep hills with vines in rows, half-timbered houses, and the tower of St. Kilian's Church.
import { arcade, beam, block, brush, cone, copies, disc, face, gabled, loft, nave, onWall, path, post, put, quad, ringOf, road, sidesOf, spread, statue, tower, tree, tube, windows } from '../kit/parts.js';

const { PI, sin, cos, sqrt, abs, hypot } = Math;
const RED = '#e0313d', WHITE = '#ffffff', OAK = ['#c48a4a', '#b37a3e', '#d09a58'], DARK = '#6e4526', IRON = '#4a5364', LIT = '#ffe08a', PAVE = '#cfccc6', RIVER = '#2f8fd0', STEM = '#6f9a34';
const GRAPE = ['#7a35b0', '#9a2f78', '#5f2a9c', '#b02f58', '#8a42c4'], GREEN = ['#a9d04a', '#c2dc62', '#93c03c'], LEAF = ['#3f9440', '#57a848', '#2f7f3a'], VINE = ['#3c8a3a', '#c9962e', '#629c38'];
const STONE = '#e2cb92', SHADE = '#a88f5c', PANE = '#33415f', TILE = '#b5462f';

// a round grape with its spot of light
const grape = (b, l, x, y, z, r, c, w = 12, h = 7) => { b.ball(r, { color: c, at: [x, y, z] }, w, h); l.ball(r * 0.2, { color: '#f6e4ff', at: [x - r * 0.36, y + r * 0.62, z + r * 0.64] }, 5, 3); };
// a bunch that hangs down from the origin, h metres long
const bunch = (b, l, h, colors, n = 22, w = 8, e = 6) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, R = h * 0.36 * (1 - t) ** 0.7; grape(b, l, cos(i * 2.4) * R, -h * (0.12 + t * 0.8), sin(i * 2.4) * R, h * 0.125, colors[i % colors.length], w, e); } };
// a vine leaf with five lobes, 1 unit long, grows from its stem along +y and looks to +z
const side = [[0.07, -0.12], [0.3, -0.18], [0.36, -0.06], [0.46, 0], [0.36, 0.13], [0.54, 0.16], [0.68, 0.34], [0.56, 0.38], [0.52, 0.5], [0.29, 0.44], [0.4, 0.62], [0.28, 0.68], [0.24, 0.84], [0.1, 0.86]];
const OUT = [[0, 0], ...side, [0, 1.04], ...side.map(([x, y]) => [-x, y]).reverse()];
const leaf = (b, color, o, faces = [1, -1]) => put(b, o, (q) => {
  for (const s of faces) { face(q, [[0, 0.3], ...OUT, OUT[0]].map(([x, y]) => [x, y, 0]), [0, 0, s], color); for (const [x, y] of [[0, 0.98], [0.6, 0.35], [-0.6, 0.35]]) face(q, [[y * 0.03, -x * 0.03, s * 0.02], [x, y, s * 0.02], [-y * 0.03, x * 0.03, s * 0.02]], [0, 0, s], '#d2e67c'); }
});
// a tendril: a green spring
const curl = (b, at, r, h, t) => tube(b, Array.from({ length: 22 }, (_, i) => [at[0] + cos(i * 0.9) * r, at[1] + i * h / 21, at[2] + sin(i * 0.9) * r]), t, STEM, { seg: 7, top: t * 0.4 });
// a tub of staves with hoops, and a heap of n grapes. Returns at(angle, k) = a place on its rim
const tub = (b, l, { x, z = 0, rx, rz = rx, y, up, n, m, r, e = 2.8, hoops = [0.2, 0.75], colors = GRAPE, foot = 0.9, w }) => {
  const k = (v) => foot + (1 - foot) * v, ring = (v, off = 0) => ringOf(m, { x, z, rx: rx * k(v) + off, rz: rz * k(v) + off, e });
  sidesOf(ring(0)).forEach(([p, q], i) => { const [s, t] = sidesOf(ring(1))[i], h = y + i % 3 * r * 0.1; quad(b, [p[0], 0, p[1]], [q[0], 0, q[1]], [t[0], h, t[1]], [s[0], h, s[1]], OAK[i * 5 % 3]); beam(b, [p[0], 0, p[1]], [s[0], h, s[1]], r * 0.07, DARK); });
  const o = { seg: m, e, at: [x, 0, z] }, wide = r * 0.09;
  for (const v of hoops) loft(b, [[-0.045, 0], [-0.045, wide], [0.045, wide], [0.045, 0]].map(([d, q]) => [(v + d) * y, rx * k(v) + q, rz * k(v) + q, IRON]), o);
  loft(b, [1, 0.8, 0.5, 0].map((p) => [y - r + up * (1 - p * p), rx * p, rz * p, '#4a2070']), o);
  for (let i = 0; i < n; i++) { const p = sqrt((i + 0.5) / n) * 0.94, a = i * 2.4; grape(b, l, x + cos(a) * p * rx, y + up * (1 - p * p), z + sin(a) * p * rz, r, colors[i * 3 % colors.length], w); }
};

export default {
  id: 'heilbronn',
  name: { de: 'Traubenbottich', en: 'The Grape Tub' }, hello: { de: 'GUTE TRAUBE!', en: 'GRAPE TO SEE U' }, colors: [WHITE, RED],
  look: { out: '#6a3a9e', wood: '#f0cd98', area: '#e8713f' },
  mood: { like: 'autumn', top: '#3f86d0', low: '#b4dcf8', sun: [-0.5, 0.5, 0.62], mist: ['#d8eaf6', 0.003, 6, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Neckar: meadows, the river in a wide bend, and hills with vines
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c05e');
    for (const [m, c] of [[7, '#a9cf78'], [0, RIVER]]) road(ground, [[-330, 150], [-190, 112], [-90, 78], [0, 70], [84, 74], [138, 46], [162, -10], [176, -80], [240, -160], [380, -210]], 22 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, PAVE);
    // the vines stand in rows that run up the hills
    for (const [x, z, r, h, turn] of [[-170, -240, 120, 44, 0.3], [20, -270, 130, 56, 0], [255, -250, 120, 48, -0.3], [330, -40, 110, 44, -1]]) put(land, { at: [x, 0, z], turn }, (b) => {
      const H = (u, v) => h * cos(Math.min(1, hypot(u, v)) * PI / 2) ** 1.2; loft(b, [1, 0.8, 0.6, 0.4, 0.2, 0].map((p) => [H(p, 0) - 0.5, r * p, r * 0.7 * p, '#8fb858']), { seg: 22 });
      for (let i = -11; i < 12; i++) { const u = i / 13, v = sqrt(1 - u * u) * 0.96; path(b, [1, 0.75, 0.5, 0.25, 0].map((t) => [u * r, H(u, v * t) + 1.3, v * t * r * 0.7]), 4, VINE[(i + 12) % 3]); }
    });
    tower(land, { at: [20, -262], y: 54, seg: 10, parts: [[13, 4, STONE]], roof: { h: 8, color: TILE } });
    for (let i = 0; i < 8; i++) block(land, 66 + i * 7, 0, -44, 68 + i * 7, 2.6, 36 - i * i * 0.5, VINE[i % 3]); // vines beside the stadium
    // half-timbered houses
    copies(land, Array.from({ length: 18 }, (_, i) => ({ at: [(i < 12 ? -170 : -32) + (i >> 1) * 15 + i % 2 * 7, 0, -108 - i % 2 * 17], turn: i < 12 ? 0.15 : -0.35 })), (b) => gabled(b, { h: 8, top: 7, roof: TILE, wall: '#fff6e0', beams: DARK }));
    // the cargo ship
    put(land, { at: [4, 0, 70], turn: 0.06 }, (b) => {
      loft(b, [[0, 23, 3.6, IRON], [2, 25, 4.2, RED], [2.5, 25, 4.2, IRON], [2.5, 0, 0]], { seg: 20, e: 4 }); for (let i = 0; i < 4; i++) block(b, i * 8 - 12, 2, -3, i * 8 - 5, 4, 3, i % 2 ? '#3f8a58' : '#d9a04a');
      block(b, -21, 2, -3, -14, 6, 3, WHITE); block(b, -21.5, 6, -3.4, -13.5, 6.6, 3.4, RED); block(b, -20, 3.6, 0, -15, 5, 3.1, PANE);
    });
    spread(rnd, 30, [-190, -88, 60, 40], (x, z) => free(x, z, 16) && abs(z) > 12, (x, z, i) => tree(land, x, z, rnd(1.4, 2.3), i % 3 ? LEAF : ['#e0a030', '#e8b848']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x = pick(-1, 2.5, 6), rx = pick(38.5, 43, 47), rz = pick(26, 30, 34.5), y = pick(11, 15, 18), up = pick(5, 10, 17), e = 2.8, both = [shell, lamp];
    disc(ground, x, 0, rx + 13, rz + 13, PAVE);
    tub(shell, lamp, { x, rx, rz, y, up, n: pick(42, 56, 70), m: 46, r: 5, hoops: size > 2 ? [0.12, 0.46, 0.8] : undefined });
    // the two handles: long staves with a hole
    for (const q of [-1, 1]) put(shell, { at: [x, y, q * rz] }, (b) => { const w = 4 + size; for (const s of [-1, 1]) block(b, s * w - 1.4, -3, -0.9, s * w + 1.4, w, 0.9, OAK[2]); block(b, -w - 1.6, w - 1, -1.1, w + 1.6, w + 1.4, 1.1, OAK[0]); });
    // bunches hang over the rim, each one under a leaf
    for (const i of pick([14], [14, 6], [14, 6, 27])) {
      const [px, pz] = ringOf(40, { x, rx: rx + 2, rz: rz + 2, e })[i], L = pick(10, 13, 15), turn = Math.atan2((px - x) / rx, pz / rz);
      put(both, { at: [px, y + 2, pz], turn }, ([b, l]) => { bunch(b, l, L, GRAPE); for (const q of [-1, 1]) leaf(b, LEAF[q + 1], { at: [0, 1.5, -2], scale: L * 0.62, rot: [0.5, 0, q * 1.1] }); });
    }
    // the gate, and the leaf over it
    const w = pick(9, 10, 11.5), h = pick(8, 10, 12), L = pick(15, 19, 23), t = pick(2.15, 2.2, 2.35);
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h, depth: 5, pier: 1 - 5.7 / w, spring: 0.2, color: OAK[2], edge: DARK, pane: [lamp, LIT] });
    sign({ at: [-42.5, h + 1.3, 0], w: w * 1.7, h: pick(2.8, 3.1, 3.5), back: RED });
    leaf(shell, LEAF[1], { at: [-43.5 + L * sin(t), h + pick(5, 6, 8) - L * cos(t), 0], turn: -PI / 2, scale: L, rot: [t, PI, 0] });
    for (const q of [-1, 1]) { post(shell, -42, 0, q * (w + 1), 0.5, h + 3, DARK); curl(shell, [-42, 0, q * (w + 1)], 1, h + 3, 0.34); }
    if (size < 2) return;
    // a ladder
    put(shell, { at: [x + rx * 0.33, 0, rz + 5], rot: [-0.3, 0, 0] }, (b) => { for (const q of [-2, 1.5]) block(b, q, 0, 0, q + 0.5, y + 5, 0.5, LIT); for (let i = 2; i < y + 4; i += 2) block(b, -2, i, 0.1, 2, i + 0.5, 0.4, LIT); });
    if (size < 3) return;
    // the stalk, the small tubs and the press
    tube(shell, [[x, 34, 0], [x - 1, 41, 0], [x + 2, 45, 0], [x + 7, 47, 0]], [2, 1.5, 1.5, 2.2], STEM); for (const q of [-1, 1]) leaf(shell, LEAF[q + 1], { at: [x, 40, 0], turn: q * 0.9 - 0.5, scale: 13, rot: [1.3, 0, 0] });
    for (const q of [-1, 1]) tub(shell, lamp, { x: -35, z: q * 35.5, rx: 6.2, y: 7, up: 3.5, n: 18, m: 18, r: 1.8, e: 2, colors: GREEN, w: 8 });
    put(both, { at: [46, 0, 35] }, ([b, l]) => {
      block(b, -7.5, 0, -6.5, 7.5, 2, 6.5, DARK); tub(b, l, { x: 0, rx: 4.6, y: 9, up: 1, n: 12, m: 16, r: 1.6, e: 2, foot: 1, w: 8 });
      for (const s of [-1, 1]) block(b, s * 6 - 0.8, 2, -0.8, s * 6 + 0.8, 17, 0.8, OAK[0]); block(b, -8, 15, -1.3, 8, 17.5, 1.3, OAK[1]); post(b, 0, 11, 0, 0.9, 10, IRON); post(b, 0, 10, 0, 4.3, 1, OAK[2], 4.3, 14); block(b, -5, 20, -0.5, 5, 21, 0.5, DARK);
      block(l, -1.3, 0, 4, 1.3, 2.6, 7.2, GRAPE[3]);
    });
  },

  landmark: {
    name: { de: 'Kilianskirche', en: 'St. Kilian\'s Church' }, at: [100, -160], turn: -0.35, scale: 0.88,
    build({ land }) { // the west tower looks to +z, like everything in a landmark
      put(land, { at: [0, 0, -4] }, (b) => nave(b, { w: 24, l: 48, h: 14, rise: 16, n: 7, roof: TILE, lit: [b, PANE] }));
      for (const q of [-1, 1]) tower(land, { at: [q * 13, -38], parts: [[30, 3.4, STONE], [0.8, 3.9, SHADE]], roof: { h: 9, color: TILE } });
      // the square part with its gate
      tower(land, { at: [0, 0], parts: [[11, 7, STONE], [0.7, 7.5, SHADE], [11, 6.7, STONE], [0.8, 7.6, SHADE]] });
      for (const a of [-1, 1]) for (const c of [-1, 1]) { block(land, a * 6.8 - 1.1, 0, c * 6.8 - 1.1, a * 6.8 + 1.1, 20, c * 6.8 + 1.1, SHADE); cone(land, a * 6.8, 23, c * 6.8, 1, 5, SHADE, 6); }
      for (const t of [0, -PI / 2]) put(land, { turn: t }, (b) => { const v = [[-7, 7], [7, 7]]; windows(b, v, { n: 1, y: 0, w: 5, h: 8.5, round: 'point', off: 0.3, color: '#5a3a28' }); windows(b, v, { n: 2, y: 13, w: 2.4, h: 7, round: 'point', color: PANE }); });
      // the eight-sided part gets narrower step by step
      let y = 23.5; for (const [r, h, w] of [[6.1, 8, 2.5], [4.7, 6.5, 1.9], [3.4, 5.5, 1.4], [2.2, 4, 0.9]]) {
        const p = ringOf(8, { rx: r }); tower(land, { at: [0, 0], y, seg: 8, parts: [[h, r, STONE], [0.7, r + 1, SHADE]] });
        for (const s of sidesOf(p)) windows(land, s, { n: 1, y: y + h * 0.16, w, h: h * 0.66, round: true, color: PANE }); for (const [a, c] of p) { post(land, a, y, c, 0.5, h, SHADE); cone(land, a * 1.1, y + h + 0.5, c * 1.1, 0.5, 2, STONE, 5); }
        y += h + 0.7;
      }
      // the little man with his flag
      post(land, 0, y, 0, 1.4, 2, STONE); put(land, { at: [0, y + 2, 0], scale: [9, 7, 9] }, (b) => { statue(b, { color: '#6d6250', hat: 'cap', right: [0.3, 0.72, 0.1] }); post(b, 0.3, 0, 0.1, 0.025, 1.5, DARK); block(b, 0.3, 1, 0.08, 0.95, 1.45, 0.12, '#e0b040'); });
    },
  },

  // White seats with red dots like the shirt, a rail of oak with an iron hoop. The corners belong to the vines
  stands({ tier, pick, size, rail, ribbon, niche, solid, glow }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, paint: (u, row) => ((Math.round(u / 0.98) + row * 2 + 40) % 4 ? WHITE : RED), color: ['#d9a763', '#e6b97a'], edge: WHITE, corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.1, 1.2, OAK[0], { sides: all, t: 0.3, gaps: true });
    niche([solid, glow], ([b, l], q) => {
      for (const s of [-2.9, 2.9]) { post(b, s, 0, 0, 0.35, 9, OAK[0]); curl(b, [s, 0, 0], 0.6, 8.6, 0.16); } block(b, -4, 8.6, -0.4, 4, 9.3, 0.4, OAK[2]);
      put([b, l], { at: [0, 8.9, 0.3] }, ([p, g]) => bunch(p, g, 7.8, q < 0 ? GRAPE : GREEN));
      for (const [i, x, y, t] of [[0, -2.6, 8.8, 1], [1, 2.6, 8.8, -1], [2, 0, 9, 2.7], [1, -3, 4.6, 0.6], [0, 3, 5.4, -0.5]]) leaf(b, LEAF[i], { at: [x, y, 0.9], scale: 2.6, rot: [0.3, 0, t] });
    }, { scale: pick(0.85, 0.95, 1.15) });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rail(d - 0.1, y + 0.7, OAK[0], { sides, t: 0.24 }); ribbon(d - 0.14, y - 0.9, 0.8, [GRAPE[4], GRAPE[3], GREEN[0]], { sides, len: 0.9 });
  },

  room(r) {
    const { pick, X, Z, H, walls, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), m = pick(5, 8.8, 13.8), h = H + 1.6, p = r.cut(C, { color: '#dcae72', h });
    // staves and hoops
    p.slice(1).forEach((e, i) => onWall(walls, [p[i], e], (b, l) => { for (let u = 0; u < l; u += 3.6) quad(b, [u, 0, 0.04], [u + 1.8, 0, 0.04], [u + 1.8, h, 0.04], [u, h, 0.04], '#cc9858'); for (const y of [3, H - 2.4]) block(b, 0, y, 0, l, y + 1.1, 0.25, IRON); }));
    r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.6, 6.4, 9), frame: DARK, out: 0.7 });
    // the pergola: beams, leaves, light between them, and bunches as lamps
    r.ceiling('#58a548', H + 1.5); let i = 0; for (let x = -27; x < X; x += 6) { beams.box(0.7, 0.9, Z * 2, { color: OAK[2], at: [x, H + 0.3, 0] }); for (let z = 3 - Z; z < Z; z += 7) leaf(beams, LEAF[++i % 2], { at: [x + i % 3, H - 0.4, z], turn: i * 1.9, scale: 3.6, rot: [PI / 2, 0, 0] }, [1]); }
    r.purlins([-16, -8, 0, 8, 16].map((z) => [z, H + 1]), OAK[0]); r.strips({ rows: [-12, -4, 4, 12], step: 6, l: 4, w: 1.1, y: H + 0.9 });
    for (let x = -12; x < X - 9; x += 12) for (const q of [-1, 1]) put(lamps, { at: [x, H + 0.4, q * Z * 0.42] }, (b) => bunch(b, b, pick(2.2, 3, 4.6), q > 0 ? ['#b070f0', '#d060b0', '#9a5ae8'] : ['#c8f070', '#e0f890'], 11, 6, 4));
  },

  // Harvest: the tower between the hills, the Neckar with a ship, and a tub full of grapes
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f92e4', '#e2f4ff'); disk('#fff0a0', 400, 44, 24); for (const x of [90, 660, 900]) for (const q of [-24, 0, 24]) disk(WHITE, x + q, 48 - !q * 6, 18);
    for (const s of [-1, 1]) { const c = 512 + s * 380; disk('#8fb858', c, 230, 330, 150); for (let i = -7; i < 8; i++) poly(VINE[(i + 9) % 3], [[c + i * 40, 230], [c + i * 22, 86 + i * i * 1.6]], 12); }
    box(RIVER, 0, 186, w, 32);
    poly(IRON, [[610, 196], [780, 196], [766, 212], [624, 212]]); box(RED, 610, 192, 170, 6); box(WHITE, 624, 176, 30, 16); box('#3f8a58', 666, 182, 90, 10);
    for (const x of [300, 352, 404, 608, 660]) { box('#fff6e0', x, 156, 40, 34); poly(TILE, [[x - 6, 158], [x + 20, 126], [x + 46, 158]]); for (const q of [0, 19, 38]) box(DARK, x + q, 156, 3, 34); }
    // the church
    box(STONE, 530, 132, 74, 58); poly(TILE, [[524, 134], [536, 100], [598, 100], [610, 134]]); for (const q of [0, 1, 2]) box(PANE, 552 + q * 18, 146, 8, 32);
    for (const [x, y, k] of [[482, 130, 60], [489, 96, 34], [495, 70, 26], [501, 50, 20]]) { box(STONE, x, y, 1024 - 2 * x, k); box(SHADE, x - 4, y - 3, 1032 - 2 * x, 5); for (const q of [-1, 1]) disk(PANE, 512 + q * (512 - x) * 0.45, y + k * 0.55, (512 - x) * 0.2, k * 0.26); }
    box('#5a3a28', 504, 166, 16, 24); poly('#6d6250', [[512, 48], [512, 28]], 7); poly(DARK, [[520, 48], [520, 12]], 2); box('#e0b040', 520, 12, 18, 11);
    box('#7dbb58', 0, 214, w, 42);
    for (const [x, c] of [[150, GRAPE], [340, GREEN], [890, GRAPE]]) { for (let i = 0; i < 14; i++) { const a = x - 52 + i * 31 % 105, b = 206 - i % 3 * 10; disk(c[i % c.length], a, b, 14); disk(WHITE, a - 4, b - 5, 3); } poly(OAK[1], [[x - 72, 208], [x + 72, 208], [x + 60, 256], [x - 60, 256]]); for (const y of [218, 240]) box(IRON, x - 70, y, 140, 6); }
  },
};
