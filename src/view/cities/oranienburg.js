// Oranienburg: the Orangenschnitz. The building IS a huge slice of orange that lies on its cut side: a long half-round barrel of peel with pores,
// and a white-rimmed half circle with seven shining segments in front, at the back and in one gable on each long side.
// One more slice and a larger gable for every size, and in size 3 a straw and a paper umbrella. Inside one sits in the same fruit: the segments run from the far wall over the whole roof.
// Landmark: Oranienburg Palace. Only the palace, its garden and oranges belong into this file: the town also has a memorial, and nothing here may recall it.
import { block, blob, brush, copies, disc, extrude, face, field, fir, hipRoof, loft, onWall, post, put, quad, road, spread, statue, tent, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, PEEL = '#ff8412', DEEP = '#e8650a', PITH = '#fff6e0', FLESH = '#ff9d1c', PALE = '#ffc44a', WHITE = '#ffffff', LEAF = '#3f9a3c', DARK = '#2c7a38', SAND = '#f0dcb0', LAWN = '#7cba55', ROOF = '#b8523a', BLUE = '#3d5c86';

// The cut face of an orange in the coordinates of a wall, its middle at the origin. r, h = half width and height, full = a whole round slice. b: [Builder of the pith, Builder of the fruit]
const slice = ([b, l], r, h, { n = 7, full = 1, core = 0.2, z = 0.03 } = {}) => {
  const at = (q, a, d = 0) => [Math.cos(a) * q * r, Math.sin(a) * q * h, z + d], w = full * PI / n;
  face(b, Array.from({ length: 31 }, (_, i) => at(0.97, i / 30 * full * PI)), [0, 0, 1], PITH);
  for (let i = 0; i < n; i++) {
    const wedge = (p, q, m, d, c) => { const e = (t, s) => (s < 0 ? i * w + m / t : i * w + w - m / t); face(l, [at(p, (i + 0.5) * w, d), at(p * 1.25, e(p * 1.25, -1), d), at(q * 0.93, e(q * 0.93, -1), d), at(q, e(q, -1) + w * 0.13, d), at(q * 1.01, (i + 0.5) * w, d), at(q, e(q, 1) - w * 0.13, d), at(q * 0.93, e(q * 0.93, 1), d), at(p * 1.25, e(p * 1.25, 1), d)], [0, 0, 1], c); };
    wedge(core, 0.85, 0.02, 0.06, FLESH);
    for (let k = 0; k < 5; k++) { const a = (i + 0.2 + k * 0.15) * w, p = 0.34 + k % 2 * 0.16, q = p + 0.26; quad(l, at(p, a, 0.1), at(q, a - 0.025 * full, 0.1), at(q + 0.05, a, 0.1), at(q, a + 0.025 * full, 0.1), PALE); } // little drops of juice
  }
};
// Half a barrel of peel, front to +z, len metres long to the back, with its cut face
const barrel = (b, r, h, len) => {
  put(b[0], { rot: [PI / 2, 0, 0] }, (q) => loft(q, [[-len, 0.97, DEEP], [-len + 1, 1, PEEL], [-1.2, 1, '#ffb45c'], [0, 0.96, PITH], [-0.6, 0.95]].map(([y, k, c]) => [y, r * k, h * k, c]), { seg: 30, from: -PI, to: 0 }));
  slice(b, r, h, { z: -0.5 }); // a little behind its rim
};
// a leaf that stands on its stalk, and a whole orange with two leaves
const leaf = (b, l, turn, lean, c = LEAF) => put(b, { turn, rot: [0, 0, lean] }, (q) => { blob(q, [0, l * 0.55, 0], [l * 0.25, l * 0.5, l * 0.05], c, { e: 1.6, seg: 12, rows: 8 }); tube(q, [[0, 0, 0], [0, l * 0.9, 0]], l * 0.025, '#a8d86a', { seg: 5 }); });
const orange = (b, r, c = PEEL) => {
  blob(b, [0, r * 0.95, 0], [r, r * 0.95, r], c);
  for (let i = 0; i < 70; i++) { const y = 0.9 - i / 70 * 1.7, a = i * 2.4, q = Math.sqrt(1 - y * y), v = [Math.cos(a) * q, y, Math.sin(a) * q], s = r * 0.03; face(b, [0, 1, 2, 3, 4].map((k) => { const e = k * 1.257, c1 = Math.cos(e) * s, s1 = Math.sin(e) * s; return [v[0] * r * 1.01 - Math.sin(a) * c1 - Math.cos(a) * y * s1, r * 0.95 + y * r * 0.96 + q * s1, v[2] * r * 1.01 + Math.cos(a) * c1 - Math.sin(a) * y * s1]; }), v, DEEP); }
  put(b, { at: [0, r * 1.85, 0] }, (q) => { post(q, 0, 0, 0, r * 0.07, r * 0.25, '#7a5236'); leaf(q, r * 1.1, 0.3, 1.05); leaf(q, r * 0.9, 0.2, -1, DARK); });
};
// an orange tree in a white tub, as in the gardens of a palace
const potted = (b) => {
  block(b, -1.1, 0, -1.1, 1.1, 1.9, 1.1, WHITE); block(b, -1.25, 1.9, -1.25, 1.25, 2.2, 1.25, PALE); post(b, 0, 2, 0, 0.2, 2, '#7a5236', 0.2, 5); b.ball(1.9, { color: LEAF, at: [0, 5, 0] }, 9, 7);
  for (let i = 0; i < 9; i++) b.ball(0.42, { color: PEEL, at: [Math.cos(i * 2.4) * 1.75, 4.2 + i % 3 * 0.8, Math.sin(i * 2.4) * 1.75] }, 6, 4);
};

export default {
  id: 'oranienburg',
  name: { de: 'Orangenschnitz', en: 'The Orange Slice' }, hello: { de: 'HALLO, SAFTIG!', en: 'HELLO, JUICY!' }, colors: [PEEL, WHITE],
  look: { out: '#4fa04a', wood: '#f6deb2', area: '#f2762a' },
  mood: { like: 'gold', top: '#3f7fd0', low: '#b4dcf6', mist: ['#dcecf4', 0.003, 6, 0.0003] }, light: 'soft', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13, 14, 17) }),

  // The park of the palace: lawns, old trees, the river Havel and round beds of flowers that look like slices
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc460'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9bd06c' : LAWN);
    for (const [m, c] of [[5, SAND], [0, '#3c9ad6']]) road(ground, [[-230, -96], [-120, -84], [-40, -96], [20, -190], [60, -260]], 20 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); road(ground, [[74, -66], [60, 0], [64, 60], [0, 74], [-66, 62], [-74, 0]], 8, SAND);
    for (const [x, z, r] of [[-92, 48, 13], [86, 34, 13], [-20, 98, 15], [40, 92, 11]]) {
      disc(ground, x, z, r + 3, r + 3, SAND); disc(ground, x, z, r, r, PEEL); disc(ground, x, z, r * 0.9, r * 0.9, WHITE);
      for (let i = 0; i < 8; i++) { const p = (q, a) => [x + Math.cos(a) * r * q, z + Math.sin(a) * r * q], a = i * PI / 4; ground.fan(p(0.5, a), [p(0.14, a), p(0.76, a - 0.32), p(0.8, a), p(0.76, a + 0.32), p(0.14, a)], { color: i % 2 ? FLESH : PALE }); }
    }
    copies(land, [...[-132, -116, -100, -84, -68, -57].flatMap((x) => [[x, -9.6], [x, 9.6]]), [-66, 74], [-46, 84], [14, 84], [66, 76], [74, 58]].map(([x, z]) => ({ at: [x, 0, z] })), potted);
    spread(rnd, 62, [-190, -210, 280, 170], (x, z) => free(x, z, 24) && Math.hypot(x - 88, z + 128) > 74 && !(z < -70 && z > -210 && x < 62 && x > -235 && Math.abs(z + 92) < 24) && !(z > 20 && z < 118 && x < 104) && Math.abs(z) > 18, (x, z, i) => (i % 4 ? tree(land, x, z, rnd(1.5, 2.5), ['#4f9a48', '#68b254']) : fir(land, x, z, rnd(1.5, 2.1), DARK)));
  },

  house({ ground, shell, lamp, pick, size, rnd, sign }) {
    const both = [shell, lamp], all = pick([[-37, 33, 29, 20]], [[-37, 4, 32, 23], [4, 43, 35, 28.5]], [[-37, -8, 35, 27], [-8, 22, 38, 32.5], [22, 52, 41, 38]]), [, end, R, H] = all[size - 1];
    for (const [m, c] of [[9, SAND], [6, LAWN]]) field(ground, -37 - m * 0.4, -R - m, end + m, R + m, c);
    for (const [x0, x1, r, h] of all) {
      put(both, { at: [x0, 0, 0], turn: -PI / 2 }, (b) => barrel(b, r, h, x1 - x0));
      // pores in the peel
      for (let x = x0 + 3; x < x1 - 1.5; x += 3.4) for (let i = 1; i < 26; i++) {
        const a = (i + rnd(-0.3, 0.3)) / 26 * PI, c = Math.cos(a), s = Math.sin(a), q = rnd(0.3, 0.6), l = Math.hypot(c / r, s / h), n = [0, s / h / l, c / r / l], X = x + rnd(-1, 1);
        face(shell, [0, 1, 2, 3, 4].map((k) => { const u = Math.cos(k * 1.257) * q, v = Math.sin(k * 1.257) * q; return [X + u, s * h * 1.003 + n[2] * v + n[1] * 0.04, c * r * 1.003 - n[1] * v + n[2] * 0.04]; }), n, DEEP);
      }
    }
    // the gable: one more slice that looks out of the long side. Only one: two or more near the ground look like the wheels of a car
    for (const q of [-1, 1]) put(both, { at: [(end - 37) / 2, 0, q * (R + 1.6)], turn: q > 0 ? 0 : PI }, (b) => barrel(b, pick(14, 18, 22), pick(14.5, 18.5, 23), 24));
    put(both, { at: [end, 0, 0], turn: PI / 2 }, (b) => slice(b, R * 0.97, H * 0.97));
    // the door in the core of the slice, and oranges beside it
    const w = pick(7.4, 8.4, 9.6), half = (q) => Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * PI) * q, Math.sin(i / 16 * PI) * q]);
    put(both, { at: [-37, 0, 0], turn: -PI / 2 }, ([b, l]) => {
      extrude(b, [...half(w), ...half(w - 1.7).reverse()], { to: 5, color: PITH, edge: PEEL }); extrude(b, [...half(w + 0.5), ...half(w).reverse()], { to: 5.4, color: PEEL }); extrude(l, half(w - 1.6), { from: 0.1, to: 0.5, color: '#ffe9a8' });
      for (const s of [-1, 1]) for (const [u, r] of pick([[14, 2.8]], [[15, 3.2], [22, 2.4]], [[18, 4], [26, 3]])) put(b, { at: [s * u, 0, 3.6 + r * 0.4], turn: s }, (q) => orange(q, r));
    });
    // leaves and a blossom on the top edge
    const top = all[0][3], k = pick(7, 9, 9.5);
    put(shell, { at: [-34, top - 0.6, 0], turn: -0.7 }, (b) => {
      leaf(b, k, 0, 1.05); leaf(b, k, 0, -1.05, DARK); for (let i = 0; i < 5; i++) put(b, { at: [0, k * 0.3, k * 0.12], rot: [0.25, 0, i * 1.257] }, (q) => blob(q, [0, k * 0.26, 0], [k * 0.15, k * 0.26, k * 0.05], WHITE, { seg: 10, rows: 7 }));
      b.ball(k * 0.1, { color: '#ffd23c', at: [0, k * 0.3, k * 0.18] }, 8, 6);
    });
    if (size > 2) { // a straw and a paper umbrella
      tube(shell, Array.from({ length: 11 }, (_, i) => (i < 9 ? [34 - i * 0.5, 34 + i * 1.5, -11] : [30 - (i - 8) * 3.4, 46 + (i - 8) * 0.9, -11])), 1.1, [WHITE, LEAF], { seg: 9 });
      put(shell, { at: [9, 29, 13], rot: [0.4, 0, 0.2] }, (b) => { post(b, 0, 0, 0, 0.25, 14, '#d9b482', 0.25, 6); tent(b, { at: [0, 10.5, 0], r: 8, h: 4.2, colors: ['#ffe27a', LEAF, WHITE], seg: 12, sag: 0, skirt: 0 }); });
    }
    sign({ at: [-41.8, 4.2, pick(-22, -25, -27)], w: 13, h: 3, back: DARK }); sign({ at: [pick(-27, -30, -30), 3, R + 4], w: 15, h: 3.2, turn: -0.5, back: DARK });
  },

  landmark: {
    name: { de: 'Schloss Oranienburg', en: 'Oranienburg Palace' }, at: [88, -134], turn: -0.25, scale: 1.1,
    build({ land }) { // it looks to +z, like everything in a landmark
      const WALL = WHITE, EDGE = '#dcd2bc';
      // a part of the house: walls, edges, pillars and windows on the front and on both sides
      const part = (x0, z0, x1, z1, h, rows, roof) => {
        block(land, x0, 0, z0, x1, h + 0.3, z1, WALL); block(land, x0 - 0.3, 0, z0, x1 + 0.3, 1.6, z1 + 0.3, '#b9ae9c'); block(land, x0 - 0.8, h, z0 - 0.8, x1 + 0.8, h + 1, z1 + 0.8, EDGE);
        for (const wall of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x0, z0], [x0, z1]]]) onWall(land, wall, (b, l) => {
          const n = Math.round(l / 4.4); for (let i = 0; i <= n; i++) block(b, i * l / n - 0.3, 0, 0, i * l / n + 0.3, h, 0.3, EDGE);
          windows(b, [[0, 0], [l, 0]], { n, rows, y: 2.8, gap: (h - 1.6) / rows, w: 1.9, h: (h - 1.6) / rows * 0.62, color: BLUE });
        });
        if (roof) hipRoof(land, [x0, z0, x1, z1], { y: h + 1, h: 7, flat: 0.7, color: ROOF, shade: '#9c4432' });
      };
      disc(land, 0, 12, 60, 42, SAND, 0.12); for (const s of [-1, 1]) { disc(land, s * 18, 34, 13, 9, LAWN, 0.2); for (const [x, z] of [[8, 46], [30, 46]]) put(land, { at: [s * x, 0, z] }, potted); part(s > 0 ? 14 : -40, -8, s > 0 ? 40 : -14, 8, 18, 3, 1); part(s * 45 - 9, -12, s * 45 + 9, 26, 18, 3, 1); }
      part(-15, -9, 15, 12, 25, 3); block(land, -13, 26, -7, 13, 30, 10, WALL); block(land, -14, 30, -8, 14, 31, 11, EDGE);
      for (let i = 0; i < 8; i++) put(land, { at: [-12.6 + i * 3.6, 31, 10], scale: 5.4 }, (b) => statue(b, { color: '#a3967e', robe: i % 2, right: [0.24, i % 3 ? 0.45 : 1, 0.06] }));
      // the door with its balcony, and Princess Louise Henriette in front of the house
      for (const x of [-5, -2, 2, 5]) post(land, x, 0, 14.4, 0.5, 7.6, WHITE, 0.45, 8); block(land, -6.5, 7.6, 12, 6.5, 8.8, 15.6, EDGE); block(land, -1.5, 0, 12, 1.5, 6, 12.5, '#6b4630');
      block(land, -2, 0, 32, 2, 4, 36, '#b9ae9c'); put(land, { at: [0, 4, 34], scale: 7 }, (b) => statue(b, { color: '#3f7a66', robe: true }));
    },
  },

  // Seats in blocks of orange and white (no stripes in this town, see above), steps like the pale skin, and a long curl of peel above them. The corners belong to two oranges
  stands({ tier, pick, size, at, solid }) {
    const sides = ['left', 'right'], o = { run: 1, color: ['#ffe3ae', '#ffd590'], edge: DEEP, corner: false, paint: (u, row) => ((Math.floor((u + 40) / 5) + (row >> 1)) % 2 ? PEEL : WHITE) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides });
    for (const s of sides) tube(solid, Array.from({ length: 56 }, (_, i) => at(s, -16 + i * 41 / 55, low.y + 1.75 + Math.sin(i * 1.05) * 0.5, low.d + 0.5)), 0.24, PEEL, { seg: 5 });
    if (size > 2) tier({ ...o, at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, float: 1 });
  },

  // The inside of the slice: seven segments on the far wall, and above the court they go on as a round roof with light in them
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, low = pick(1.2, 4.9, 5), up = pick(5, 6.5, 9), pic = pick(12, 14, 17);
    r.plain({ color: '#ffab4a', side: '#fff0c0' }); r.band(H - 0.5, 1, PITH); r.band(H - 1.3, 0.5, PEEL);
    r.on('far', (b, l) => put(b, { at: [l / 2, 0, 0.1] }, () => slice([b, b], Z - 0.6, H + up - 1)));
    r.mural({ from: Z - pic, to: Z + pic, y0: low, y1: low + pick(6.4, 7.4, 8.8), frame: WHITE, out: 0.7 });
    for (const s of ['left', 'right']) r.on(s, (w, l) => { const [b] = w; for (let k = 0; k < 5; k++) { const t = pick(9, 11, 13) + k * 10; put(w, { at: [s === 'left' ? l - t : t, H - 6.4, 0.1] }, () => { extrude(b, Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * PI) * 4.2, Math.sin(i / 16 * PI) * 4.2]), { to: 0.3, color: PEEL }); slice(w, 4.1, 4.1, { n: 5, z: 0.35 }); }); } }, [walls, glow]);
    // the oranges in the corners
    r.niche(walls, (b) => orange(b, pick(3, 3.9, 5)));
    const high = (v) => up * Math.sqrt(Math.max(0, 1 - v * v));
    r.shell((u, v) => high(2 * v - 1), { nz: 14, nx: 1, color: (i, k) => ((k >> 1) % 2 ? '#ffc766' : '#ffdb94'), end: '#ffab4a' });
    for (let i = 1; i < 7; i++) { const v = i / 3.5 - 1; r.purlins([[v * Z, H + high(v) - 0.2]], WHITE, 0.6); }
    for (let i = 0; i < 7; i++) { const v = (i * 2 + 1) / 7 - 1; for (let x = -26; x < X - 3; x += 11) extrude(lamps, [[0, -0.5], [1.5, -1], [8, -1], [9.4, 0], [8, 1], [1.5, 1], [0, 0.5]].map(([p, q]) => [x + p, v * Z + q * Z * 0.07]), { axis: 'y', from: H + high(v) - 0.9, to: H + high(v) - 0.7, color: '#ffe3a0' }); }
  },

  // The garden of the palace: orange trees in tubs, and children who juggle oranges
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9be6', '#fff0c8'); disk('#ffe27a', 130, 50, 28); for (const x of [270, 760, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 46, q ? 14 : 21);
    for (let i = 0; i < 24; i++) disk(i % 2 ? '#4f9a48' : '#68b254', i * 46, 158 + i % 3 * 8, 38, 34); box(LAWN, 0, 172, w, 90); poly(SAND, [[480, 172], [544, 172], [640, h], [384, h]]);
    const house = (x, y, a, c, n) => { box('#fdf8ee', x, y, a, 176 - y); box('#d8cbb0', x - 3, y - 4, a + 6, 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) box(BLUE, x + (i + 0.5) * a / n - 4, y + 9 + k * (176 - y) / 3.2, 8, (176 - y) / 5); if (c) poly(ROOF, [[x - 5, y - 4], [x + 16, y - 30], [x + a - 16, y - 30], [x + a + 5, y - 4]]); };
    house(330, 100, 364, 1, 18); for (const x of [290, 654]) house(x, 94, 80, 1, 4); house(452, 66, 120, 0, 6); for (let i = 0; i < 7; i++) { disk('#cfc4ae', 464 + i * 16, 42, 4); poly('#cfc4ae', [[458 + i * 16, 62], [464 + i * 16, 44], [470 + i * 16, 62]]); } box('#6b4630', 504, 146, 16, 30);
    for (const x of [40, 236, 788, 984]) { box('#7a5236', x - 4, 160, 8, 40); disk(LEAF, x, 136, 42, 38); for (let i = 0; i < 9; i++) disk(PEEL, x + Math.cos(i * 2.4) * (10 + i * 2.6), 136 + Math.sin(i * 2.4) * (10 + i * 2.2), 6.5); poly(WHITE, [[x - 24, 196], [x + 24, 196], [x + 19, 236], [x - 19, 236]]); box(PALE, x - 27, 192, 54, 7); }
    [['#f6c9a0', '#8a4a24', WHITE], ['#8a5636', '#2a2433', PALE], ['#f6c9a0', '#e8b83a', LEAF], ['#c98a5a', '#3a2a24', '#3d8fd6']].forEach(([skin, hair, shirt], i) => {
      const x = [134, 384, 640, 886][i], y = 176; for (const s of [-1, 1]) { poly(BLUE, [[x + s * 7, y + 44], [x + s * 9, y + 68]], 10); poly(skin, [[x + s * 12, y + 24], [x + s * 30, y + 26], [x + s * 32, y + 8]], 8); }
      poly(shirt, [[x - 14, y + 18], [x + 14, y + 18], [x + 17, y + 50], [x - 17, y + 50]]); disk(hair, x, y - 4, 19, 19); disk(skin, x, y, 16, 16); for (const s of [-1, 1]) disk('#2a2433', x + s * 6, y - 1, 2.4, 3); g.strokeStyle = '#2a2433'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y + 3, 7, 0.4, 2.7); g.stroke();
      for (let k = 0; k < 5; k++) { const a = k / 4 * PI; disk(DEEP, x + Math.cos(a) * 34, y - 6 - Math.sin(a) * 46, 8); disk(FLESH, x + Math.cos(a) * 34 - 1, y - 7 - Math.sin(a) * 46, 6); }
    });
  },
};
