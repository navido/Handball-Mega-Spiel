// Bucharest: the Book Stack. The building IS a pile of giant books: four thick ones, each turned a little, and an open one face down as the roof.
// A bookworm with round glasses has eaten the door into the lowest book and looks out of the third one. A reading lamp bends over the roof.
// Inside: shelves up to the roof in the corners, two worms that watch, a ruler on the upper seats, and the open book from below with green lamps.
// The landmark is the Romanian Athenaeum, the old concert hall with its round dome and six columns.
import { blob, block, brush, copies, disc, extrude, field, hipRoof, loft, onWall, path, put, ringOf, road, spread, starOf, temple, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#d8303a', WHITE = '#ffffff', CREAM = '#fff1d2', LINE = '#d2b282', GREEN = '#1c6b4c', GOLD = '#ffc53d', OCHRE = '#e08a2c', WOOD = '#a4663a', DARK = '#3a2a30', LIME = '#a4d83a', LEAF = '#6fae2c', NAVY = '#26427c', SAND = '#ecd9ac', STONE = '#f8e4b4', SHADE = '#d2b280', SLATE = '#43576a', BROWN = '#8a5426';
const LEAVES = ['#e8912c', '#d6552c', '#f2b23a', '#9aac42'], HOUSES = [STONE, '#f2cfa4', CREAM], SIDES = [-1, 1], BOTH = ['left', 'right'];
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n * PI * 2)); // n times, with the angle of a circle

// a closed book that lies on the ground: l along x, w along z, its round back looks to -z
const book = (b, l, w, h, c, lines = h / 0.9) => {
  const x = l / 2, z = w / 2, t = h * 0.1, m = h * 0.14, n = Math.round(lines);
  for (const y of [0, h - t]) block(b, -x, y, -z, x, y + t, z, c);
  block(b, m - x, t, 0.1 - z, x - m, h - t, z - m, CREAM);
  for (let i = 1; i < n; i++) { const y = t + (h - 2 * t) * i / n, e = m - 0.012 * h * (1 + i % 3); block(b, e - x, y, 0.1 - z, x - e, y + h * 0.018, z - e, LINE); }
  const back = (o) => each(9, (i) => [-z - Math.sin(i / 8 * PI) * (h * 0.3 + o), h / 2 - Math.cos(i / 8 * PI) * (h / 2 + o)]);
  extrude(b, back(0), { axis: 'x', from: -x, to: x, color: c });
  for (const u of [-0.9, -0.84, -0.3, 0.3, 0.84, 0.9]) extrude(b, back(h * 0.03), { axis: 'x', from: u * x - h * 0.06, to: u * x + h * 0.06, color: GOLD });
};
// the head of the worm, radius 1, looks to +z
const head = (b) => {
  blob(b, [0, 0, 0], [1, 0.95, 0.95], LIME, { seg: 14, rows: 9 });
  for (const s of SIDES) {
    const x = s * 0.47; b.ball(0.42, { color: WHITE, at: [x, 0.22, 0.78], scale: [1, 1, 0.35] }, 12, 6); b.ball(0.2, { color: DARK, at: [x * 0.85, 0.2, 0.92], scale: [1, 1.2, 0.4] }, 8, 5);
    path(b, ringOf(14, { x, z: 0.22, rx: 0.46 }).map(([u, v]) => [u, v, 0.9]), 0.1, RED, true); b.ball(0.15, { color: '#ff9d7a', at: [s * 0.68, -0.28, 0.62] }, 6, 4);
    tube(b, [[s * 0.3, 0.8, 0], [s * 0.45, 1.35, 0.1]], 0.05, LEAF, { seg: 5 }); b.ball(0.13, { color: RED, at: [s * 0.45, 1.4, 0.1] }, 6, 4);
  }
  path(b, [[-0.3, -0.36, 0.84], [0, -0.48, 0.84], [0.3, -0.36, 0.84]], 0.09, DARK);
};
// its body along points, with rings
const body = (b, pts, r) => tube(b, pts, pts.map((_, i) => r * (i % 2 ? 1.08 : 0.94)), [LIME, LEAF], { seg: 10 });
// standing books in a shelf from u0 to u1, in the coordinates of a wall
const shelf = (b, rnd, u0, u1, y, h, d, w = 1) => { for (let u = u0, i = Math.floor(rnd(0, 6)); u < u1 - w * 0.5; i++) { const q = Math.min(rnd(0.7, 1.4) * w, u1 - u); block(b, u + 0.04, y, 0, u + q - 0.04, y + h * rnd(0.72, 0.95), d, [RED, CREAM, GREEN, GOLD, WHITE, NAVY, OCHRE][i % 7]); u += q; } };

export default {
  id: 'bukarest',
  name: { de: 'Bücherstapel', en: 'The Book Stack' }, hello: { de: 'BUNĂ ZIUA!', en: 'BUNĂ ZIUA!' }, colors: [RED, WHITE],
  look: { out: '#2b7a58', wood: '#f0cd94', area: '#e2553f' },
  mood: { like: 'day', weather: 'leaves', light: '#ffe2ae', cloud: '#ffeeda' }, light: 'warm', floor: 'warm',
  hall: () => ({ x: 43, z: 33, h: 18 }),

  // Autumn in the park of the old city: lime trees in gold and red, a lake, streets with bright houses and grey roofs
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#9dbb58'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#b4c262' : '#8aae50');
    for (const [m, c] of [[3, SAND], [0, '#3c9ad6']]) disc(ground, -106, 66, 38 + m, 18 + m, c);
    road(ground, [[-240, -78], [20, -70], [90, -66], [260, -84]], 11, SAND);
    // the carpet is the bookmark of the lowest book
    for (const [m, c] of [[0, GOLD], [0.7, RED]]) { field(ground, -128, m - 5, -38, 5 - m, c); for (const s of SIDES) ground.fan([-128, s * 2.5], [[-128, 0], [-128, s * (5 - m)], [-137 + m * 2, s * (5 - m)], [-128, 0]], { color: c }); }
    const at = each(16, (i) => [i * 21 - (i > 10 ? 50 : 196), -112 - i % 2 * 7]);
    at.forEach(([x, z], i) => put(land, { at: [x, 0, z] }, (b) => { const h = 11 + i % 3 * 2.5; block(b, -8, 0, -6, 8, h, 6, HOUSES[i % 3]); hipRoof(b, [-8, -6, 8, 6], { y: h, h: 5, flat: 0.75, color: SLATE }); windows(b, [[-8, 6], [8, 6]], { n: 4, rows: 3, y: 2, gap: h / 3.3, w: 1.7, h: 2.2, color: NAVY }); }));
    spread(rnd, 50, [-190, -210, 280, 36], (x, z) => free(x, z, 14) && (x < 30 || x > 150 || z > -60) && Math.abs(z + 74) > 12 && Math.hypot(x + 106, z - 66) > 48 && at.every(([a, e]) => Math.hypot(x - a, z - e) > 15), (x, z, i) => tree(land, x, z, rnd(1.5, 2.4), [LEAVES[i % 4], LEAVES[(i + i % 3) % 4]]));
  },

  house({ ground, shell, lamp, sign }) {
    // a page of an exercise book under the pile
    field(ground, -47, -46, 62, 47, CREAM); each(18, (i) => field(ground, -47, i * 5 - 42, 62, i * 5 - 41.5, i > 16 ? RED : LINE));
    const pile = [[4.5, 83, 66, 11.5, GREEN, 0], [4, 74, 60, 8, RED, PI + 0.06], [5, 72, 58, 7.5, OCHRE, -0.07], [5, 62, 52, 5, GREEN, PI + 0.13]]; let y = 0;
    for (const [x, l, w, h, c, turn] of pile) { put(shell, { at: [x, y, 0], turn }, (b) => book(b, l, w, h, c)); y += h; }
    // the open book: two covers with a gold frame, and its pages between them
    const T = [0, 0.15, 0.3, 0.5, 0.75, 1], W = 29;
    put([shell, lamp], { at: [5, y, 0], turn: -0.1 }, ([b, g]) => {
      for (const turn of [0, PI]) {
        put(b, { at: [0, 12.2, 0], turn, rot: [0, 0, -0.252] }, () => {
          block(b, 0, -0.9, -W, 36, 0, W, RED); for (const [x0, z0, x1, z1] of [[4, -25, 33, -24], [4, 24, 33, 25], [4, -25, 5, 25], [32, -25, 33, 25]]) block(b, x0, -0.1, z0, x1, 0.2, z1, GOLD);
          put(b, { at: [18.5, 0, 0] }, () => extrude(b, starOf(8, 12, 7), { axis: 'y', to: 0.25, color: GOLD, holes: [starOf(8, 8, 4.5)] }));
        });
        put(b, { turn }, () => {
          const at = (t, m) => { const y = 11 - t * 8.5; return [1 + t * (32 - 1.5 * m), y + (0.1 + (1 - t) ** 2.2 * 8 - y) * m]; }, side = (m) => T.map((t) => at(t, m));
          extrude(b, [...side(0), ...side(1).reverse()], { from: 1.5 - W, to: W - 1.5, color: CREAM });
          for (const m of [0.2, 0.4, 0.6, 0.8]) path(b, side(m).map((q) => [...q, turn ? 1.5 - W : W - 1.5]), 0.22, LINE);
        });
      }
      for (const [z, d, q, c] of [[0, W, 1.7, RED], [-22, 1, 2, GOLD], [0, 1, 2, GOLD], [22, 1, 2, GOLD]]) tube(b, [[0, 11.6, z - d], [0, 11.6, z + d]], q, c, { seg: 10 });
      extrude(g, [[-20, 0], [20, 0], [0, 10.2]], { from: 4 - W, to: W - 4, color: '#ffae3c' });
    });
    // the reading lamp
    loft(shell, [[0, 5.2, 5.2, GOLD], [1.6, 4.6, 4.6, GREEN], [2.4, 1.5, 1.5], [3, 0, 0]], { seg: 18, at: [51.4, 0, 16] });
    tube(shell, [[51.4, 2, 16], [53, 20, 15], [52.5, 36, 12], [48, 44.5, 8], [41, 48, 4], [34, 48, 1]], 1.1, GOLD);
    put(shell, { at: [30, 42.6, 0], rot: [0, 0, -0.25] }, (b) => loft(b, [[0, 9, 9, GOLD], [0.7, 9, 9, GREEN], [3.4, 6.6, 6.6, GREEN], [5.4, 2.2, 2.2, GOLD], [6.6, 1.6, 1.6], [6.6, 0, 0]], { seg: 20 })); lamp.ball(4, { color: '#fff0b8', at: [30, 42.4, 0] }, 12, 6);
    // the door: a round hole, eaten through cover and pages like the two above
    [[7.4, LINE], [6.5, BROWN], [5.2, '#ffc04e']].forEach(([q, color], i) => extrude(i > 1 ? lamp : shell, each(40, (k, t) => { const v = q + Math.abs(Math.sin(t * 4)) * 0.7; return [Math.cos(t) * v, Math.max(0, 5.2 + Math.sin(t) * v)]; }), { axis: 'x', from: i * 0.1 - 35, to: -37.4 - i * 0.2, color }));
    // pencils as columns carry the name
    for (const s of SIDES) for (const [z, h, c] of [[10.6, 15, RED], [13.2, 12.5, GOLD]]) tube(shell, [0, 1.4, h].map((y) => [-41, y, s * z]), 1.25, ['#ff9db0', c], { seg: 6, tip: 3, point: '#f0cd94' });
    block(shell, -41.6, 12.2, -10.6, -40.4, 15.8, 10.6, RED); sign({ at: [-41.8, 14, 0], w: 19.6, h: 3.4, back: RED });
    // the worm: out of the third book, around the corner, and its tail from the second hole
    for (const [p, q, e, turn] of [[-8, 23.2, 27.8, 0], [-31.3, 23.2, -12, -PI / 2]]) put(shell, { at: [p, q, e], turn }, (b) => { blob(b, [0, 0, 0], [4, 3.3, 1.2], LINE); blob(b, [0, 0, 0.5], [3.3, 2.7, 1.1], BROWN); });
    body(shell, [[-8, 23.2, 26], [-8.5, 23.2, 30], [-11, 22.6, 33], [-15, 22, 34.5], [-19, 22, 34.5], [-23, 22.4, 33.5], [-27, 23, 32], [-30.5, 24, 31.5], [-33, 26, 32], [-34, 28.6, 33]], 2.5);
    put(shell, { at: [-34.4, 30.8, 33.6], turn: -0.75, scale: 4.1 }, head);
    tube(shell, [[-31, 23, -12], [-35, 23, -12.5], [-37.5, 24.5, -13.5], [-38.5, 27.5, -14.5]], [1.9, 1.8, 1.3, 0.4], [LIME, LEAF], { seg: 9 });
    // an ink pot with a feather
    put(shell, { at: [20, 0, 38] }, (b) => { loft(b, [[0, 4.6, 4.6, NAVY], [5.5, 4.6, 4.6, NAVY], [6.6, 2, 2, NAVY], [7.4, 2.3, 2.3, GOLD], [8.4, 2.3, 2.3], [8.4, 0, 0]], { seg: 20, e: 5 }); put(b, { at: [0, 7.6, 0], rot: [0, 0, 0.3] }, () => { extrude(b, [[0, 0], [1.6, 5], [3, 10], [2.4, 16], [0.4, 21], [-2.2, 16], [-2.2, 9], [-1.2, 4]], { from: -0.2, to: 0.2, color: WHITE }); }); });
  },

  landmark: {
    name: { de: 'Athenäum', en: 'Romanian Athenaeum' }, at: [110, -176], turn: -0.35, scale: 1.12,
    build({ land }) { // it looks to +z
      loft(land, [[-0.5, 46, 42], [0.3, 45, 41], [0.3, 0, 0]], { seg: 30, color: '#94b04e' });
      // the round hall with its dome: a ring of round windows, and a lantern on top
      loft(land, [[0, 20, 20, SHADE], [3, 20, 20, STONE], [17, 20, 20, WHITE], [17.3, 21, 21], [18.3, 21, 21, SHADE], [18.3, 18.6, 18.6, STONE], [20.5, 19.4, 19.4, WHITE], [21.5, 19.4, 19.4, SLATE], [26.5, 17.6, 17.6, GOLD], [26.5, 18, 18], [27.3, 17.6, 17.6, SLATE], [31.5, 14.6, 14.6, SLATE], [35.5, 10, 10, SLATE], [38, 5.4, 5.4, GOLD], [38.9, 5.4, 5.4, STONE], [38.9, 3, 3], [43, 3, 3, GOLD], [43.7, 3.8, 3.8, SLATE], [46, 1.6, 1.6, GOLD], [49, 0, 0]], { at: [0, 0, -4] });
      each(16, (i, a) => { put(land, { at: [Math.sin(a) * 18.7, 24, Math.cos(a) * 18.7 - 4], turn: a, rot: [-0.3, 0, 0] }, (b) => { b.ball(2, { color: STONE, scale: [1, 1.15, 0.35] }, 10, 5); b.ball(1.3, { color: NAVY, at: [0, 0, 0.5], scale: [1, 1.15, 0.3] }, 10, 5); }); path(land, [[17.7, 27.3], [14.9, 31.6], [10.2, 35.7], [5.3, 38]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r - 4]), 0.5, '#a9b6bf'); });
      // low wings, and the front with six high columns and a gable
      for (const s of SIDES) put(land, { at: [s * 20, 0, 10] }, (b) => { block(b, -7, 0, -14, 7, 12, 5, STONE); block(b, -7.5, 12, -14.5, 7.5, 13.2, 5.5, WHITE); windows(b, [[-7, 5], [7, 5]], { n: 2, y: 3.5, w: 3, h: 6.5, round: true, color: NAVY, frame: [b, WHITE] }); hipRoof(b, [-7, -14, 7, 5], { y: 13.2, h: 3, color: SLATE }); });
      put(land, { at: [0, 0, 15] }, (b) => { temple(b, { w: 27, d: 12, h: 13, n: 6, r: 0.95, up: 3, rise: 5.6, color: '#fff4d8', shade: SHADE, core: '#c89a62', roof: SLATE }); block(b, -2, 3, 1, 2, 11, 1.8, NAVY); });
      // the garden: a path, round beds of flowers and trees
      block(land, -4, 0.2, 23, 4, 0.5, 38, SAND); for (const s of SIDES) { for (const [x, z, c] of [[11, 30, RED], [22, 26, GOLD]]) disc(land, s * x, z, 4.4, 3.2, c, 0.5, 14); for (const [x, z] of [[33, 20], [37, 6], [36, -10]]) tree(land, s * x, z, 1.5, LEAVES); }
    },
  },

  // Seats like the backs of books in a shelf, cherry and white with a band of the other colour
  stands({ tier, along, solid, ribbon, niche }) {
    const sides = BOTH, o = { run: 1, color: ['#c08a54', '#d09c64'], edge: CREAM, corner: false, paint: (u, row) => ((Math.floor((u + 40) / 2.94) % 2 === 0) !== (row % 5 === 3) ? RED : WHITE) };
    const low = tier({ ...o, rows: 6 });
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    // the front of the upper seats is a ruler
    ribbon(d - 0.14, y - 1.2, 1.2, '#ffd45a', { sides }); along(d - 0.16, 0.5, (u, side, [x, v, z], face, i) => { const l = i % 5 ? 0.35 : 0.7; solid.box(0.1, l, 0.1, { color: DARK, at: [x, v - l / 2, z] }); }, { sides, y });
    // in the corners two giant books, and a worm on them that watches the match
    niche(solid, (b, q) => {
      put(b, { turn: PI + 0.1 * q }, () => book(b, 9, 7, 1.6, q > 0 ? GREEN : RED, 4)); put(b, { at: [0, 1.6, 0], turn: -0.12 * q }, () => book(b, 8, 6.4, 1.4, q > 0 ? RED : GREEN, 4));
      body(b, [[2.9, 3.6, -1.4], [1, 3.7, -2], [-1.2, 3.7, -1.5], [-1.6, 3.8, 0], [-0.3, 4.3, 0.4], [0, 5.6, 0]], 0.85); put(b, { at: [0, 7, 0.3], scale: 1.75 }, head);
    });
  },

  room(r) {
    const { X, Z, H, walls, beams, lamps, rnd } = r, C = 13, p = r.cut(C, { color: '#e9c48c' });
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: 5, y1: 14, frame: RED });
    // shelves up to the roof with a ladder
    for (const i of [1, 3]) onWall(walls, [p[i], p[i + 1]], (b, l) => {
      for (const u of [0.3, l - 0.3]) block(b, u - 0.4, 0, 0, u + 0.4, H, 1.6, WOOD);
      each(5, (k) => { const y = 2.2 + k * 3.2; block(b, 0.5, y - 0.3, 0, l - 0.5, y, 1.6, WOOD); shelf(b, rnd, 0.8, l - 0.8, y, 2.8, 1.2, 1.15); });
      const x = i > 1 ? 4 : l - 4; for (const s of SIDES) path(b, [[x + s, 0, 4], [x + s, H - 1, 1.6]], 0.26, GOLD); each(13, (k) => block(b, x - 1, k * 1.2 + 1, 3.7 - k * 0.17, x + 1, k * 1.2 + 1.2, 3.9 - k * 0.17, GOLD));
    });
    // one long shelf above the upper seats
    for (const s of BOTH) r.on(s, (b, l) => { block(b, 0, H - 5, 0, l - C, H - 4.6, 1.3, WOOD); shelf(b, rnd, C, l - C, H - 4.6, 4.2, 1, 1.9); });
    // the open book from below: two pages with lines like writing, the back in the middle
    const at = (t) => H + 7 * (1 - Math.abs(t)) ** 0.8; r.shell((u, v) => at(v * 2 - 1) - H, { nx: 1, nz: 14, color: '#fff3d8', end: CREAM });
    beams.box(88, 0.8, 1.6, { color: RED, at: [-1, H + 6.5, 0] });
    each(20, (i) => { if (i % 4 - 3) for (const s of SIDES) path(beams, [0.1, 0.4, i % 4 > 1 && s > 0 ? 0.5 : 0.9].map((t) => [i * 3.5 - 26, at(t) - 0.3, s * t * Z]), 0.4, '#b9a27c'); });
    // green reading lamps
    const at15 = each(15, (i) => ({ at: [i % 5 * 12 - 20, H - 1.5, i % 3 * 15 - 15] }));
    copies(beams, at15, (b) => { loft(b, [[0, 2.1, 2.1, GREEN], [1, 1.7, 1.7], [1.5, 0.3, 0.3]], { seg: 10, color: GREEN }); block(b, -0.06, 1.4, -0.06, 0.06, 5, 0.06, GOLD); });
    copies(lamps, at15, (b) => disc(b, 0, 0, 1, 1, '#ffdc8a'));
  },

  // The concert hall in its garden. A worm rides on a flying book through the sky beside it
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f8fdc', '#ffe6bc'); disk('#fff0a0', 900, 50, 26); each(12, (i) => disk(WHITE, 90 + i * 26 + (i / 3 | 0) * 210, 60, i % 3 === 1 ? 20 : 13));
    each(12, (i) => { const x = i * 92; box(HOUSES[i % 3], x - 34, 150, 74, 80); poly(SLATE, [[x - 38, 152], [x - 24, 130], [x + 30, 130], [x + 44, 152]]); each(6, (k) => box(NAVY, x - 22 + k % 3 * 20, 162 + (k > 2) * 26, 9, 15)); });
    box('#9dbb58', 0, 218, w, 38); each(17, (i) => { const x = i * 64; if (Math.abs(x - 512) > 170) { box(WOOD, x - 3, 200, 6, 34); disk(LEAVES[i % 3], x, 190, 24, 26); } });
    poly(SAND, [[490, 224], [534, 224], [580, h], [444, h]]);
    // the round hall
    box(STONE, 400, 136, 224, 90); box(WHITE, 394, 130, 236, 9); disk(SLATE, 512, 116, 98, 82); box(WHITE, 408, 114, 208, 7); box(STONE, 414, 121, 196, 10);
    each(7, (i) => { disk(STONE, 431 + i * 27, 96, 9, 11); disk(NAVY, 431 + i * 27, 96, 6, 8); }); box(GOLD, 420, 78, 184, 4); box(WHITE, 498, 18, 28, 18); disk(SLATE, 512, 18, 18, 9); box(GOLD, 510, 1, 4, 10);
    for (const s of SIDES) { const x = 512 + s * 104; box(STONE, x - 32, 156, 64, 70); box(WHITE, x - 36, 150, 72, 8); for (const q of [-14, 14]) disk(NAVY, x + q, 194, 7, 20); }
    box('#c89a62', 444, 152, 136, 70); poly(WHITE, [[432, 152], [512, 112], [592, 152]]); each(6, (i) => box(WHITE, 445 + i * 25, 152, 10, 70)); box(WHITE, 434, 220, 156, 8);
    // the flying book with its rider
    poly(RED, [[150, 130], [236, 158], [322, 118], [316, 108], [236, 146], [156, 120]]); poly(WHITE, [[156, 120], [190, 104], [236, 146], [284, 94], [316, 108], [236, 150]]);
    poly(LIME, [[204, 132], [222, 120], [240, 122], [246, 92]], 22); disk(LIME, 250, 74, 25); for (const q of [240, 262]) { disk(RED, q, 70, 12); disk(WHITE, q, 70, 9); disk(DARK, q + 2, 71, 4); } poly(DARK, [[242, 88], [251, 92], [260, 88]], 3);
  },
};
