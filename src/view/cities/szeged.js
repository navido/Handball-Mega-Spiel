// Szeged: the Paprika-Schiff. The building IS a fat wooden pirate ship on the river Tisza, loaded with paprika: bow and figurehead to the fans,
// three masts with full sails, strings of paprika between them, a stern castle with lit windows, and a paprika sailor in every porthole.
// Inside is its belly: ribs, planks, sails and lanterns, and a mast with a crow's nest full of fans in both corners. The landmark is the Votive Church.
import { arcade, arcOf, beam, blob, block, boat, brush, copies, disc, dome, extrude, field, gabled, gableRoof, loft, onWall, path, poplar, post, put, quad, ringOf, road, sidesOf, spread, tower, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1478d4', WHITE = '#ffffff', RED = '#e0281f', DEEP = '#a81a1a', LEAF = '#3f9a3a', CREAM = '#fff0cf', WOOD = '#a8663a', BARK = '#8a4e2c', TAR = '#4f2c20', GOLD = '#ffc23c', LIT = '#ffdf80', INK = '#2a1a1c', ROPE = '#dcb878';
const BRICK = '#a5553a', PALE = '#efdcb6', SLATE = '#66747c', DECK = '#d9a868', RIVER = '#2f86d8', GRASS = '#86b052', SAND = '#ead2a0';

const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
// a pointed paprika, 1 unit high, with the tip at the bottom. eyes = it is a sailor that looks to +z
const pap = (b, seg = 6, eyes) => {
  tube(b, [[0.2, 0, 0], [0.06, 0.2, 0], [0, 0.5, 0], [0, 0.78, 0], [0, 0.93, 0]], [0.02, 0.14, 0.26, 0.29, 0.17], RED, { seg }); tube(b, [[0, 0.9, 0], [0, 0.98, 0], [0.07, 1.14, 0]], [0.22, 0.07, 0.05], LEAF, { seg });
  if (eyes) for (const s of [-1, 1]) { b.ball(0.085, { color: WHITE, at: [s * 0.11, 0.7, 0.25] }, 8, 6); b.ball(0.045, { color: INK, at: [s * 0.1, 0.7, 0.32] }, 6, 4); }
};
// a string of paprika from p to q that hangs down
const string = (b, p, q, sag, n, s) => { const line = arcOf(p, q, -sag, n, true); path(b, line, 0.14, ROPE); copies(b, line.map(([x, y, z], i) => ({ at: [x, y - s, z], turn: i * 2.4, scale: s })), (c) => pap(c)); };
// a sail full of wind, looks to +z. w = half width, d = depth
const sail = (b, w, y0, y1, d, color) => {
  const at = (i, j) => { const s = i / 5 - 1, t = j / 4; return [s * w * (1 - t * 0.14), y0 + (y1 - y0) * t + (1 - t) * (1 - s * s) * 1.6, d * (1 - s * s) * (0.35 + Math.sin(t * PI) * 0.65)]; };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) quad(b, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), color[i % color.length]);
  for (const [y, k] of [[y0, 1.04], [y1, 0.92]]) b.box(w * 2 * k, 0.8, 0.8, { color: TAR, at: [0, y, -0.3] });
};
// the hull: u = from the bow to the stern, v = from the water to the rail, q = side
const P = (u, v, q = 1) => [u * (88 + v * 8) - 35 - v * 6, v * (15 + 6 * Math.max(0, 1 - u / 0.3) ** 1.5), q * (27 + 7 * v ** 0.6) * (u < 0.28 ? Math.sqrt(1 - ((0.28 - u) / 0.28) ** 2.2) : 1 - Math.max(0, u - 0.8))];
// its outline at the rail, from the place `from` to the stern, m = narrower. Points 0 to 20 are the long side (+z), 21 to 41 the other one
const plan = (from, m = 1) => many(42, (i) => { const [x, , z] = P(1 - (1 - from) * (i < 21 ? i : 41 - i) / 20, 1, i < 21 ? 1 : -1); return [x, z * m]; });

export default {
  id: 'szeged',
  name: { de: 'Paprika-Schiff', en: 'Paprika Ship' }, hello: { de: 'SZIASZTOK!', en: 'SZIASZTOK!' }, colors: [BLUE, WHITE],
  look: { out: '#1f6fb8', wood: '#f2d6a6', area: '#e2553f' },
  mood: { like: 'dusk', top: '#3a4aa8', low: '#ffbea0', land: '#f0dcd8', sun: [-0.5, 0.45, 0.66], light: '#ffd2a8', power: 1.25, mist: ['#ffc4ac', 0.004, 7, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 43, z: 33, h: 19 }),

  // The great plain: flat fields, red ones full of paprika, white farms, poplars, and the wide river
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, GRASS);
    for (let i = 0; i < 27; i++) for (let k = 0; k < 7; k++) { const x = (i % 9) * 74 - 330, z = (i % 3) * 74 - 256 + k * 10; field(ground, x, z, x + 70, z + 7, i % 2 ? '#d8483a' : i % 4 ? '#e6bf58' : '#9cc25c'); }
    for (const [m, c] of [[14, SAND], [0, RIVER]]) road(ground, [[-420, 190], [-130, 92], [-30, 44], [70, 40], [460, 110]], 54 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const [x, z, t] of [[-70, 66, 1.3], [30, 60, 1], [104, 50, 1]]) boat(land, x, z, t, WOOD, CREAM);
    copies(land, many(16, (i) => ({ at: [(i < 9 ? -190 : -10) + i * 17, 0, -88 - (i % 3) * 4], turn: (i % 3 - 1) * 0.2 })), (b) => gabled(b, { w: 9, h: 5, top: 5, floors: 1, wall: '#fff4e0', roof: '#b8492f' }));
    spread(rnd, 60, [-200, -210, 280, 170], (x, z) => free(x, z, 14) && Math.hypot(x - 95, z + 126) > 52 && !(z > 0 && z < 110), (x, z) => poplar(land, x, z, rnd(1, 2.2)));
  },

  house({ ground, shell, lamp, rnd, sign }) {
    for (const [m, c] of [[1.3, RIVER], [0.98, '#9fd4ff']]) extrude(ground, ringOf(40, { x: 8, rx: 46 * m - 2, rz: 34 * m, e: 2.6 }), { axis: 'y', to: 0, color: c });
    for (let x = -74; x < -36; x += 2) field(ground, x, -7.5, x + 1.7, 7.5, x % 4 ? WOOD : ROPE);
    // planks, rail, deck, stern castle
    const rows = [TAR, BARK, WOOD, BARK, WOOD, BARK, WOOD, BLUE, CREAM], n = rows.length, N = 24;
    for (const q of [-1, 1]) {
      for (let i = 0; i < N; i++) rows.forEach((c, j) => quad(shell, ...[[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, e]) => P(a / N, e / n, q)), c));
      path(shell, many(N + 1, (i) => P(i / N, 1, q)), 1.1, GOLD);
      for (let k = 0; k < 9; k++) {
        const u = 0.16 + k * 0.095, a = P(u, 0.45, q), dz = P(u + 0.01, 0.45)[2] - P(u - 0.01, 0.45)[2];
        put([shell, lamp], { at: a, turn: Math.atan2(-dz, q * 1.8) }, ([b, l]) => { b.ball(3, { color: GOLD, at: [0, 0, 0], scale: [1, 1, 0.2] }, 14, 6); l.ball(2.4, { color: LIT, at: [0, 0, 0.3], scale: [1, 1, 0.25] }, 14, 6); if (q > 0) put(b, { at: [0, -2.6, 0.9], scale: 4.4 }, (c) => pap(c, 8, 1)); });
      }
    }
    quad(shell, P(1, 0), P(1, 0, -1), P(1, 1, -1), P(1, 1), WOOD);
    extrude(shell, plan(0, 0.99), { axis: 'y', from: 12, to: 12.6, color: DECK });
    for (const [u, y0, y1] of [[0.68, 12.6, 24], [0.84, 24, 32]]) {
      const p = plan(u, 0.985); extrude(shell, p, { axis: 'y', from: y0, to: y1, color: DECK, edge: WOOD }); for (const [y, c] of [[y1 - 1.4, BLUE], [y1, GOLD]]) path(shell, plan(u - 0.004).map(([x, z]) => [x, y, z]), 1, c, true);
      for (const [a, e, n] of [[20, 0, u > 0.8 ? 3 : 6], [0, 41, 8], [21, 20, 8]]) windows(lamp, [p[a], p[e]], { n, y: y1 - 6.4, w: 2.6, h: 3.8, round: true, off: 0.5, color: LIT, frame: [shell, RED] });
    }
    for (const z of [-20, 0, 20]) { post(shell, 53, 32, z, 0.4, 4, TAR); lamp.ball(2, { color: LIT, at: [53, 37, z], scale: [1, 1.3, 1] }, 8, 6); }
    // masts, sails, nets of rope, crow's nests
    const masts = [[-14, 12, 43, 21], [12, 12, 49, 25], [34, 24, 45, 14]];
    masts.forEach(([x, y, top, w], i) => {
      const mid = y + (top - y) * 0.56; post(shell, x, y, 0, 1.1, top - y, TAR, 0.5, 8); loft(shell, [[0, 1.4, 1.4, RED], [2.2, 2.4, 2.4, RED], [2.2, 0, 0]], { seg: 10, at: [x, mid, 0] });
      put(shell, { at: [x, 0, 0], turn: -0.64 }, (b) => {
        sail(b, w, y + 4, mid - 0.6, 7, [CREAM]); sail(b, w * 0.72, mid + 3, top - 1.6, 5, [RED, CREAM]);
        if (!i) { put(b, { at: [3, 15.6, 6.4], scale: [16, 13, 5] }, (c) => pap(c, 12)); b.ball(3.2, { color: BLUE, at: [-7, 23.5, 6], scale: [1, 1, 0.5] }, 12, 8); }
      });
      for (const q of [-1, 1]) { const on = (k, t) => [x + k * 3 * (1 - t), y + 1 + (mid - y) * t, q * 32 * (1 - t)]; for (const k of [-1, 0, 1]) beam(shell, on(k, 0), on(k, 1), 0.3, ROPE); for (let t = 0.1; t < 0.9; t += 0.11) beam(shell, on(-1, t), on(1, t), 0.24, ROPE); }
    });
    for (const [x, y, e, h] of [[-49, 35, -14, 41], [-14, 41, 12, 46], [12, 46, 34, 43]]) string(shell, [x, y, 0], [e, h, 0], 6, 12, 3);
    // a heap of paprika on the deck
    for (const [x, z] of [[-2, 20], [-24, 12]]) { blob(shell, [x, 12.5, z], [8, 5, 6], DEEP, { seg: 12, rows: 6 }); copies(shell, many(22, () => { const a = rnd(0, 6.3), r = rnd(0, 1); return { at: [x + Math.cos(a) * r * 7, 17.5 - r * 4, z + Math.sin(a) * r * 5], turn: a, rot: [rnd(1, 2), 0, 0], scale: 4 }; }), (b) => pap(b)); }
    // the gate under the bow, and the figurehead with an eye patch
    arcade(shell, [[-35, -9], [-35, 9]], { n: 1, h: 11, depth: 7, pier: 0.34, spring: 0.3, color: WOOD, edge: BARK, pane: [lamp, LIT] }); block(shell, -42.5, 11, -10, -33, 15, 10, BARK); block(shell, -43, 15, -10.5, -33, 15.8, 10.5, GOLD);
    sign({ at: [-42.7, 13, 0], w: 19, h: 3.4, back: RED });
    beam(shell, [-36, 27, 0], [-49.5, 35, 0], 1.3, TAR);
    put(shell, { at: [-43.5, 15.5, 0], turn: 0.3 - PI / 2, scale: [17, 14, 15] }, (b) => {
      pap(b, 18, 1); blob(b, [-0.12, 0.72, 0.27], [0.11, 0.11, 0.07], INK);
      path(b, ringOf(16, { rx: 0.3 }).map(([x, z]) => [x, 0.79 + x * 0.25, z]), 0.03, INK, true); path(b, arcOf([-0.13, 0.56, 0.29], [0.15, 0.57, 0.29], -0.08, 8, true), 0.03, INK);
    });
  },

  landmark: {
    name: { de: 'Votivkirche', en: 'Votive Church' }, at: [95, -126], turn: -0.3, scale: 0.97,
    build({ land }) { // it looks to +z
      block(land, -38, 0, -44, 38, 0.3, 30, '#d8bd98');
      const o = { round: true, color: INK, frame: [land, PALE] }, brick = { color: BRICK, edge: PALE }, roof = { color: SLATE, ends: BRICK, rim: PALE }, band = (x0, z0, x1, z1, ...ys) => { for (const y of ys) block(land, x0 - 0.25, y, z0 - 0.25, x1 + 0.25, y + 0.7, z1 + 0.25, PALE); };
      for (const s of [-1, 1]) {
        put(land, { at: [s * 11.5, 0, 0] }, () => {
          block(land, -4, 0, -4, 4, 38, 4, BRICK); band(-4, -4, 4, 4, 10, 18, 27, 37.4);
          for (const w of [[[-4, 4], [4, 4]], [[-4, -4], [-4, 4]], [[4, 4], [4, -4]]]) { for (const [n, y, l, h] of [[1, 11.5, 1.6, 5], [2, 20, 1.5, 5.4], [2, 29, 2, 6.8]]) windows(land, w, { n, y, w: l, h, ...o }); onWall(land, w, (b, l) => extrude(b, [[0, 38], [l, 38], [l / 2, 43]], { from: -1, to: 0, ...brick })); }
          tower(land, { at: [0, 0], y: 38, seg: 8, parts: [[1.5, 3.6, BRICK]], roof: { h: 14, color: SLATE, tip: GOLD } });
        });
        put(land, { at: [s * 27, 0, -4] }, (b) => { block(b, -11.5, 0, -6, 11.5, 8, 0, BRICK); arcade(b, [[-11.5, 0], [11.5, 0]], { n: 5, h: 8, ...brick, pane: [b, '#5a3028'] }); gableRoof(b, [-11.5, -6, 11.5, 1], { y: 8, h: 3, ...roof }); });
      }
      // the front with its wide arch, the long house and the great dome
      block(land, -8, 0, -40, 8, 22, 1, BRICK); gableRoof(land, [-8, -40, 8, 1.5], { y: 22, h: 6, axis: 'z', ...roof }); band(-7.4, 0, 7.4, 1, 21);
      arcade(land, [[-7.5, 1], [7.5, 1]], { n: 1, h: 17.5, depth: 1.6, pier: 0.24, spring: 0.55, ...brick, pane: [land, '#d8a648'] }); windows(land, [[-4, 1.4], [4, 1.4]], { n: 3, y: 0.5, w: 1.9, h: 6, off: 0.4, ...o });
      block(land, -17, 0, -34, 17, 20, -20, BRICK); gableRoof(land, [-17, -34, 17, -20], { y: 20, h: 6, ...roof });
      tower(land, { at: [0, -27], y: 20, seg: 16, parts: [[10, 9.4, BRICK], [1, 10, PALE]] }); for (const w of sidesOf(ringOf(12, { z: -27, rx: 9.5 }))) windows(land, w, { n: 1, y: 23.5, w: 1.8, h: 5, ...o });
      dome(land, { at: [0, 31, -27], r: 9.4, h: 11, color: SLATE, ribs: 8, rib: PALE, lantern: 1.7, seg: 20, rows: 5 });
    },
  },

  // Hoops of blue and white like a sailor's shirt, a railing with strings of paprika, and a crow's nest full of fans in both corners
  stands({ tier, rail, niche, solid }) {
    const sides = ['left', 'right'], o = { run: 1, paint: (u, row) => (row % 2 ? WHITE : BLUE), color: [DECK, '#c08a50'], edge: CREAM, corner: false }, low = tier({ ...o, rows: 6, rise: 0.58 });
    rail(0.05, 1.3, WOOD, { gaps: true, t: 0.2 });
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rail(d, y + 0.5, WOOD, { sides, t: 0.3 });
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const z = q * (15.05 + d); string(solid, [-15 + i * 10, y + 0.3, z], [-5 + i * 10, y + 0.3, z], 1.1, 8, 1.1); }
    niche(solid, (b, q, sit) => {
      const planks = (x, z, r, y, h) => loft(b, [[0, 0.8, WOOD], [0.3, 1, GOLD], [0.38, 1, WOOD], [0.75, 1, GOLD], [0.83, 1, WOOD], [1, 0.9]].map(([v, k, c]) => [v * h, k * r, k * r, c]), { seg: 12, at: [x, y, z] });
      post(b, 0, 0, 0, 0.8, 18, BARK, 0.6, 9); planks(0, 0, 3.3, 5.2, 2.4); post(b, 0, 6.8, 0, 3, 0.2, ROPE);
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.5; sit(Math.sin(a) * 2.5, 7, Math.cos(a) * 2.5); }
      for (const s of [-1, 1]) { const at = (k, t) => [s * (6.5 - t * 5) + k * (1 - t * 0.5), t * 11, t - 1]; for (const k of [-1, 1]) beam(b, at(k, 0), at(k, 1), 0.18, CREAM); for (let t = 0.1; t < 1; t += 0.1) beam(b, at(-1, t), at(1, t), 0.15, CREAM); }
      for (const [x, z] of [[-3.4, 1.4], [0, 2.6], [3.4, 1.4]]) { planks(x, z, 1.6, 0, 2.6); copies(b, many(7, (i) => ({ at: [x + Math.cos(i * 0.9) * (i && 0.9), 2.2, z + Math.sin(i * 0.9) * (i && 0.9)], turn: i * 2, scale: 1.6 })), (c) => pap(c)); }
    });
  },

  // The belly of the ship: planks, ribs, portholes with the blue river behind, sails and lanterns under the deck
  room(r) {
    const { X, Z, H, walls, glow, beams, lamps } = r;
    r.plain({ color: '#cf9a62' }); for (let y = 1.5; y < H; y += 1.7) r.band(y, 0.14, BARK); r.band(H - 1, 1.2, BLUE, { t: 0.1 });
    r.mural({ from: 11, to: 2 * Z - 11, y0: 5, y1: 15, frame: GOLD, out: 0.4 });
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let k = 0; k < 7; k++) { const t = 7 + k * 7, x = s === 'left' ? l - t : t; for (const [q, c, R] of [[b, GOLD, 2], [g, '#58b4f0', 1.6]]) q.ball(R, { color: c, at: [x, 14.6, 0.2], scale: [1, 1, 0.3 / R] }, 12, 4); } }, [walls, glow]);
    r.arches({ color: BARK, step: 7, foot: H * 0.5, w: 0.9 }); r.shell((u, v) => Math.sin(v * PI) * 4, { y: H, nx: 6, nz: 14, color: (i, k) => (k % 2 ? WOOD : '#c08a50'), end: '#cf9a62' });
    // sails under the roof
    for (let i = 0; i < 5; i++) for (let k = 0; k < 10; k++) { const at = (a, t) => [-24 + i * 14 + a * 1.9, H + 1.6 - Math.sin(a / 6 * PI) * 3, (t - 5) * 4.6]; for (let a = 0; a < 6; a++) quad(lamps, at(a, k), at(a + 1, k), at(a + 1, k + 1), at(a, k + 1), k % 2 ? CREAM : '#d8483a'); }
    for (let i = 0; i < 5; i++) for (const z of [-10, 0, 10]) { const x = i * 14 - 17.6; lamps.ball(0.9, { color: LIT, at: [x, H - 3.4, z] }, 6, 4); beams.box(0.1, 4, 0.1, { color: TAR, at: [x, H - 0.4, z] }); }
  },

  // The ship sails past the church to the island of red paprika
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f6fd0', '#ffcf9a'); disk('#fff0b0', 700, 70, 30); for (const x of [350, 900]) for (const q of [-28, 0, 28]) disk(CREAM, x + q, 44, 20);
    box(GRASS, 0, 176, w, 30); for (let i = 0; i < 24; i++) { const x = i * 44; disk(LEAF, x, 172, 9, 26); }
    // the church
    box(BRICK, 440, 110, 144, 84); box(BRICK, 474, 74, 76, 50); disk(SLATE, 512, 76, 40, 42); box(PALE, 470, 90, 84, 5); box(PALE, 506, 20, 12, 18);
    poly(SLATE, [[470, 120], [512, 92], [554, 120]]); box(BRICK, 476, 118, 72, 76); disk('#d8a648', 512, 156, 27); box(PALE, 485, 156, 54, 38); box(INK, 494, 158, 36, 36);
    for (const x of [452, 572]) { box(BRICK, x - 18, 62, 36, 132); poly(SLATE, [[x - 19, 62], [x, 8], [x + 19, 62]]); for (const y of [62, 96, 132]) box(PALE, x - 20, y, 40, 5); for (const q of [-8, 8]) for (const y of [72, 106, 142]) box(INK, x + q - 4, y, 8, 18); }
    box(RIVER, 0, 196, w, 60); for (let i = 0; i < 26; i++) box(WHITE, (i * 167) % w, 202 + (i * 13) % 50, 34, 2);
    // a paprika with its green hat
    const pod = (x, y) => { poly(RED, [[x - 9, y - 20], [x + 9, y - 20], [x + 11, y - 9], [x + 5, y + 8], [x - 6, y + 20], [x - 11, y - 8]]); disk(LEAF, x, y - 21, 8, 4); poly(LEAF, [[x, y - 21], [x + 3, y - 29]], 3); };
    disk(SAND, 850, 214, 130, 20); disk(DEEP, 850, 196, 80, 40); for (let r = 0; r < 3; r++) for (let i = 0; i < 8 - r * 2; i++) pod(768 + i * 24 + r * 24, 202 - r * 30);
    // the ship
    for (const [x, y, s] of [[116, 70, 0.75], [188, 52, 1], [264, 80, 0.7]]) { box(TAR, x - 3, y - 9, 7, 150); poly(RED, [[x - 30 * s, y], [x + 30 * s, y], [x + 48 * s, y + 42 * s], [x - 26 * s, y + 42 * s]]); poly(CREAM, [[x - 38 * s, y + 48 * s], [x + 38 * s, y + 48 * s], [x + 58 * s, y + 104 * s], [x - 34 * s, y + 104 * s]]); }
    pod(197, 128); poly(WOOD, [[62, 150], [104, 150], [108, 180], [290, 180], [338, 160], [306, 232], [92, 232]]); for (let i = 0; i < 6; i++) disk(GOLD, 124 + i * 31, 200, 9); pod(342, 176);
  },
};
