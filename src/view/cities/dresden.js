// Dresden: the Naschturm. The building IS a cake stand of fine porcelain, full of florentine biscuits: round plates with a wavy golden rim on one column.
// The hall with its tall windows is the foot of the stand. It stands on a huge lace doily.
// Size 1 has one plate under a glass cover, size 2 two plates, size 3 three plates and a cup and a milk jug beside them.
// Inside stacks of florentines stand in the corners, and the roof is a plate from below. The landmark is the Church of Our Lady (Frauenkirche).
import { arcade, block, brush, copies, cutOf, disc, extrude, face, gabled, hill, loft, onWall, post, put, quad, ringOf, road, smoke, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, NAVY = '#1f2f78', WHITE = '#ffffff', GOLD = '#ffc52e', CREAM = '#fff4dc', CHOC = '#54291a', BLUE = '#3f68c8', STONE = '#ecd3a0', SHADE = '#c39f64', OLD = '#5b4a3c', LIT = '#ffe7a8', ROOF = '#b5492f', RIVER = '#4a9fd8', LAWN = '#8cbf5c', GREEN = '#2f7a4c', PASTEL = ['#f6d98c', '#f2b79c', '#f7eed8', '#bcd6c0'];

const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
// a round body: rows of [height, radius, colour], q = widens it
const round = (b, rows, seg = 20, at = [0, 0, 0], q = 1, h = 1) => loft(b, rows.map(([y, r, c = WHITE]) => [y * h, r * q, r * q, c]), { seg, at });
// a florentine with the radius 1, lies flat: chocolate below, caramel, n almonds and candied cherries
const biscuit = (b, n = 11) => {
  round(b, [[-0.17, 0, CHOC], [-0.17, 0.9, CHOC], [0, 1, '#c46a1e'], [0.16, 0.9, '#d9852c'], [0.16, 0]], 18);
  for (let i = 0; i < n; i++) { const r = Math.sqrt((i + 0.3) / n) * 0.84, k = i % 4 === 2; b.ball(k ? 0.13 : 0.2, { color: k ? (i % 8 === 2 ? '#dc3038' : '#86b43c') : '#ffe8b8', at: [Math.cos(i * 2.4) * r, 0.17, Math.sin(i * 2.4) * r], scale: k ? [1, 1, 1] : [1, 0.3, 0.6], rot: [0, i * 1.7, 0] }, 6, 3); }
};
// a stack of n florentines at the place `at`, radius r, height h
const stack = (b, at, n, r, h) => put(b, { at }, () => { const all = many(n, (i) => ({ at: [Math.sin(i * 2.3) * r * 0.1, h * (i + 0.5) / n, Math.cos(i * 1.7) * r * 0.1], turn: i, scale: [r, h / n * 2.9, r] })), top = all.pop(); copies(b, all, (q) => biscuit(q, 0)); copies(b, [top], biscuit); });
// a flower of porcelain paint with the radius r, looks to +z. o = its place, as in put()
const flower = (b, o, r, c = NAVY) => put(b, o, () => { for (const [q, k, z, v] of [[0.72, 0.36, 0.1, c], [0.26, 0, 0.16, GOLD]]) face(b, many(22, (i) => { const a = i / 10 * PI, l = i && r * q * (1 + k * Math.cos(a * 5)); return [Math.sin(a) * l, Math.cos(a) * l, z]; }), [0, 0, 1], v); });

export default {
  id: 'dresden',
  name: { de: 'Naschturm', en: 'Nibble Tower' }, hello: { de: 'NU, LECKER!', en: 'YUM, YUM!' }, colors: ['#1f2a5a', '#ffd23f'],
  look: { out: '#2c408e', wood: '#f0cd98', area: '#e2703a' },
  mood: { like: 'gold', top: '#2f6cc8', low: '#bcdcf8', light: '#ffdcae', mist: ['#dfeaf6', 0.002, 6, 0.0004] }, light: 'sunny', floor: 'warm',

  // The Elbe with its meadows, an old bridge of stone and a white paddle steamer
  ground({ ground, land, air, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9ccb68' : '#79b152');
    const elbe = [[-330, 50], [-190, 84], [-60, 76], [30, 74], [86, 56], [110, 10], [132, -46], [190, -84], [330, -110]];
    for (const [w, c] of [[34, '#e9d9a8'], [27, RIVER]]) { road(ground, elbe, w, c); for (const [x, z] of elbe) disc(ground, x, z, w / 2, w / 2, c); }
    road(ground, [[-170, 0], [-40, 0]], 15, CREAM); road(ground, [[60, -12], [170, 28]], 9, CREAM);
    arcade(land, [[85.5, -7.5], [141.5, 12.8]], { n: 5, h: 7, depth: 9, pier: 0.3, spring: 0.2, color: STONE, edge: SHADE });
    for (const x of [230, 20, -150]) hill(land, x, -290, { rx: 150, h: 24, color: '#6ea658' });
    put(land, { at: [14, 0, 74], scale: 1.1 }, (b) => { // the steamer
      loft(b, [[0, 15, 2.6, GREEN], [1, 16.5, 3], [2, 17.5, 3.3], [2, 0, 0]]);
      for (const [x, y, z] of [[11, 2, 2.4], [7, 4.9, 2]]) { block(b, -x, y, -z, x, y + 2.5, z, CREAM); block(b, -x - 1, y + 2.5, -z - 0.5, x + 1, y + 2.9, z + 0.5, WHITE); windows(b, [[-x, z], [x, z]], { n: x, y: y + 0.8, w: 1.1, h: 1.1, color: NAVY }); }
      extrude(b, ringOf(16, { z: 2.7, rx: 2.6 }), { from: -4.6, to: 4.6, color: GOLD, edge: GREEN }); flower(b, { at: [0, 2.7, 4.6] }, 2, WHITE);
      post(b, 3, 7, 0, 0.9, 5, OLD, 0.9, 10);
    });
    smoke(air, 18, 14, 74, { h: 9, r: 2.4, drift: 12 });
    spread(rnd, 46, [-200, -210, 290, 190], (x, z) => free(x, z, 20) && Math.hypot(x - 88, z + 124) > 58 && Math.abs(z) > 14 && (z < 36 || z > 108) && (x < 66 || z < -125), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, glass, air, pick, size, sign }) {
    const rx = pick(41, 45, 48), rz = pick(30.3, 36, 40), cx = rx - 42, tops = pick([12], [12, 25.5], [12, 25, 34.6]), top = tops[size - 1];
    // a place on the plate, k = 1 at the rim, and the direction to the outside
    const on = (k, a) => { const c = Math.cos(a), s = Math.sin(a); return [cx + c * rx * k, s * rz * k, Math.atan2(c * rz, s * rx)]; }, turned = (b, rows) => loft(b, rows.map(([y, k, c]) => [y, rx * k, rz * k, c]), { seg: 40, at: [cx, 0, 0] });
    // the doily
    const lace = (n, m, q, c) => ringOf(n, { x: cx, rx: rx + m, rz: rz + m }).forEach(([x, z]) => disc(ground, x, z, q, q, c, 0, 12));
    lace(46, 10, 4.4, CREAM); lace(46, 10, 1.7, LAWN); disc(ground, cx, 0, rx + 8, rz + 8, CREAM); lace(40, 3, 1.7, '#dcc59c');
    // the foot with its tall windows
    turned(shell, [[0, 0.87, GOLD], [0.6, 0.86, WHITE], [1.3, 0.85, WHITE], [1.3, 0.77, NAVY], [9, 0.77, GOLD], [9.5, 0.8, WHITE], [10, 0.86]]);
    const plan = ringOf(26, { x: cx, rx: rx * 0.78, rz: rz * 0.78 }); plan.forEach((p, i) => arcade(shell, [plan[(i + 1) % 26], p], { n: 1, y: 1.3, h: 7.8, depth: 0.8, pier: 0.36, spring: 0.66, color: WHITE, edge: GOLD }));
    tops.forEach((y, k) => {
      // a plate with a wavy rim: white outside with blue flowers, golden edge
      const f = [1, 0.66, 0.42][k], n = [26, 18, 12][k], next = tops[k + 1], rows = [[0.8, -2.9, 0, WHITE], [0.91, -2.5, 0.3, WHITE], [0.985, 0, 1, GOLD], [1, 0.9, 1, GOLD], [0.96, 0.9, 1, WHITE], [0.88, 0, 0, '#f4ecdf'], [0, 0, 0]];
      const p = ([q, h, w], i) => { const t = Math.abs(Math.sin(i * PI / 4)), [x, z] = on(f * q * (1 - w * 0.045 * (1 - t)), (i % (n * 4)) / n * PI / 2); return [x, y + h + w * t * 0.5, z]; };
      for (let i = 0; i < n * 4; i++) for (let r = 0; r < 6; r++) quad(shell, p(rows[r], i + 1), p(rows[r], i), p(rows[r + 1], i), p(rows[r + 1], i + 1), rows[r][3]);
      for (let i = 0; i < n; i++) { const [x, z, turn] = on(f * 0.95, (i + 0.5) / n * PI * 2); flower(shell, { at: [x, y - 1.1, z], turn, rot: [0.5, 0, 0] }, 1.5); }
      // the florentines: large ones lean on each other, small ones lie at the rim
      const r = 5.2 - k * 0.9, m = [10, 7, 5][k], out = [];
      for (let i = 0; i < m; i++) { const a = (i + 0.35) / m * PI * 2, [x, z, turn] = on(f * 0.56, a), [u, v] = on(f * 0.78, a + PI / m); out.push({ at: [x, y + r * 0.62, z], turn, rot: [0.55 + (i % 3) * 0.1, 0, 0], scale: r }); if (!k) out.push({ at: [u, y + 0.75, v], turn: i, scale: 4 }); }
      copies(shell, out, biscuit);
      // the column above
      if (size > 1) { const h = next ? next - y - 2.6 : 4.5, q = next ? 6 - k * 1.6 : 2; round(shell, [[0, 1.9], [0.1, 1.2], [0.4, 0.85, GOLD], [0.46, 1.15, GOLD], [0.54, 1.15, NAVY], [0.7, 0.85, GOLD], [0.76, 0.85], [1, next ? 2 : 0.5]], 18, [cx, y, 0], q, h); }
    });
    if (size < 2) { // the glass cover with its knob
      const cover = [[12, 0.86], [17, 0.84], [21, 0.74], [24, 0.5], [25.3, 0.1]]; turned(glass, cover.map((q) => [...q, '#d8f0ff'])); for (let i = 0; i < 8; i++) tube(shell, cover.map(([y, k]) => { const [x, z] = on(k, i * PI / 4); return [x, y, z]; }), 0.35, GOLD, { seg: 6 }); turned(shell, [[12, 0.87, GOLD], [12.9, 0.87, GOLD], [12.9, 0.84]]);
      stack(shell, [cx, 12, 0], 4, 8, 7); round(shell, [[0, 4.5, GOLD], [0.8, 1.5], [1.8, 1.5, GOLD], [3, 2.6, GOLD], [4.3, 0]], 14, [cx, 25, 0]);
    } else put(shell, { at: [cx, top + 7.6, 0], turn: -0.75 }, (b) => tube(b, many(25, (i) => [Math.sin(i * PI / 12) * 3.7, Math.cos(i * PI / 12) * 3.7, 0]), 0.75, GOLD)); // the golden ring
    // the gate between two stacks of florentines
    arcade(shell, [[-36, -8.5], [-36, 8.5]], { n: 1, h: 9, depth: 5, pier: 0.34, spring: 0.34, color: WHITE, edge: GOLD, pane: [lamp, LIT] });
    for (const s of [-1, 1]) stack(shell, [-39, 0, s * 12], 5, 3, 9);
    sign({ at: [-43, 11.2, 0], w: 19, h: 3.5, back: NAVY, ink: GOLD });
    // a cup of cocoa and a milk jug
    if (size > 2) for (const [x, z, h, a] of [[-35, 36, 1, -0.9], [49, 35.5, 1.5, 0.3]]) put(shell, { at: [x, 0, z], turn: a }, (b) => {
      const jug = h > 1, w = jug ? 3.4 : 5.6; round(b, [[0, 6.2, GOLD], [0.5, 6.8], [0.6, 3], [3.5, 5], [7, w, GOLD], [7.6, w, GOLD], [7.6, w - 0.5, CHOC], [7.2, 0]], 22, [0, 0, 0], 1, h);
      tube(b, [[4, 6.4 * h, 0], [6.6, 6.2 * h, 0], [7, 4.4 * h, 0], [4.4, 2.6 * h, 0]], 0.6, GOLD); flower(b, { at: [0, 4.4 * h, 5.1] }, 2.4); if (!jug) smoke(air, x, 8, z, { h: 9, r: 2, drift: 2 });
    });
  },

  landmark: {
    name: { de: 'Frauenkirche', en: 'Church of Our Lady' }, at: [92, -126], turn: -0.35, scale: 1.04,
    build({ land, rnd }) { // it looks to +z, like everything in a landmark
      
      disc(land, 0, 0, 42, 36, '#dccfb4', 0.15);
      extrude(land, cutOf(-13, 13, 13, 5), { axis: 'y', to: 16, color: STONE });
      for (let k = 0; k < 4; k++) put(land, { turn: k * PI / 2 }, (b) => {
        // a front with a gable
        block(b, -7, 0, 12, 7, 17, 14, STONE); windows(b, [[-7, 14], [7, 14]], { n: 3, y: 4, w: 2.4, h: 9, round: true, color: NAVY, frame: [b, SHADE] }); extrude(b, [[-8, 16.5], [8, 16.5], [8, 17.5], [0, 21.5], [-8, 17.5]], { from: 11, to: 14.7, color: STONE, edge: SHADE });
        // a corner tower, one of them is still old and dark
        const c = k === 2 ? OLD : STONE, at = [11.2, 11.2]; tower(b, { at, seg: 8, parts: [[18, 3.3, c], [0.9, 3.9, SHADE], [5, 2.5, c], [0.8, 3.1, SHADE], [1.6, 2.7, c, 1.5], [5, 1.5, SHADE, 0.05]] });
        block(b, 10.5, 19.6, 11, 11.9, 23, 13.8, NAVY); block(b, 11, 19.6, 10.5, 13.8, 23, 11.9, NAVY);
      });
      // the bell of stone with its small windows, and single dark old stones
      const out = (y) => 10.1 - ((y - 20) / 15) ** 3 * 4;
      round(land, [[16, 12.9], [18, 11.6], [20.3, 10.4, SHADE], [20.3, 11, SHADE], [21, 11, SHADE], [21, 10.1], [24, 9.9], [28, 9.5], [31.5, 8.4], [34.5, 6.5], [36.5, 4.5], [37.3, 4, SHADE], [37.3, 4.8, SHADE], [38, 4.8, SHADE], [38, 2, NAVY], [43, 2, SHADE], [43, 4.1, SHADE], [43.8, 4.1], [45, 3], [46.6, 2.3], [47.8, 0.6]].map(([y, r, c = STONE]) => [y, r, c]), 24);
      for (let i = 0; i < 16; i++) put(land, { turn: i * PI / 8 }, (b) => { const y = i % 2 ? 28.5 : 22.5, s = i % 2 ? 0.8 : 1.2; block(b, -s, y, 7, s, y + s * 2.4, out(y) + 0.5, SHADE); block(b, -s * 0.6, y + 0.3, 7, s * 0.6, y + s * 2, out(y) + 0.65, NAVY); });
      for (let i = 0; i < 30; i++) { const y = rnd(21.5, 35); put(land, { turn: i * 2.4 }, (b) => b.box(1.3, 0.8, 0.5, { color: i % 3 ? SHADE : OLD, at: [0, y, out(y) - 0.1] })); }
      // the lantern
      for (const [x, z] of ringOf(8, { rx: 3.1 })) post(land, x, 38, z, 0.6, 5, STONE);
      land.ball(0.9, { color: GOLD, at: [0, 48.4, 0] }, 8, 6); block(land, -0.22, 49, -0.22, 0.22, 52.4, 0.22, GOLD); block(land, -1.1, 50.6, -0.2, 1.1, 51.1, 0.2, GOLD);
      // the houses around the square
      for (let i = 0; i < 11; i++) { const a = PI * (0.93 + i * 0.114); put(land, { at: [Math.cos(a) * 35, 0, Math.sin(a) * 29], turn: Math.atan2(-Math.cos(a), -Math.sin(a)) }, (b) => gabled(b, { h: 9 + i % 3 * 0.7, top: 5, floors: 3, wall: PASTEL[i % 4], roof: ROOF })); }
    },
  },

  // Navy seats with a diagonal golden band, like the shirt. Steps of porcelain, and in front a white wavy rim with a golden line
  stands({ tier, pick, size, front, along, rail, ribbon, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, paint: (u, row) => ((u + 60 - row * 0.95) % 13 < 3.4 ? GOLD : NAVY), color: ['#f5eee2', '#dfe4f0'], edge: GOLD, corner: false };
    const rim = (d, y, sides) => { front(d, y, y + 0.7, WHITE, { sides, gaps: true }); rail(d + 0.05, y + 0.3, GOLD, { sides, t: 0.3, h: 0.16, gaps: true }); along(d + 0.18, 1.1, (u, side, at, turn) => free(u, side) && put(solid, { at, turn }, (b) => b.ball(0.5, { color: WHITE, scale: [1, 0.7, 0.3] }, 8, 4)), { y: y + 0.65, sides }); };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rim(0.05, 0.55, all);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rim(d + 0.05, y, sides); ribbon(d - 0.14, y - 0.9, 0.8, [GOLD, WHITE, BLUE, WHITE], { sides, len: 0.9 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, lamps } = r, C = pick(2.8, 6.5, 12), low = pick(1.2, 4.9, 5), side = C + pick(2.8, 1.6, 0.8), R = pick(1.85, 2.8, 3.7);
    const p = r.cut(C, { color: '#dfe5f6' }), oval = (n, k) => ringOf(n, { x: -2, rx: (X + 2) * k, rz: Z * k }); r.band(H - 1, 2, NAVY); r.band(H - 2.3, 0.4, GOLD);
    r.mural({ from: side, to: 2 * Z - side, y0: low, y1: low + pick(6.6, 6.6, 9), frame: GOLD });
    // stacks of florentines in the corners, one more biscuit leans on them
    for (const i of [1, 3]) arcade(walls, [p[i], p[i + 1]], { n: 1, h: H - 2.5, depth: 0.6, pier: 0.24, spring: 0.6, color: WHITE, edge: GOLD, pane: [glow, LIT] });
    r.niche(walls, (b) => { round(b, [[0, 1.1], [0.9, 1.1, GOLD], [1.2, 1.1], [1.2, 0]], 18, [0, 0, 0], R); stack(b, [0, 1.2, 0], 7, R * 0.92, H - pick(4, 4, 5)); put(b, { at: [0, R * 0.95, R], rot: [1.25, 0, 0], scale: R * 0.85 }, (q) => biscuit(q)); });
    // tall windows with evening light, blue flowers between them
    for (const s of ['left', 'right']) onWall([walls, glow], r.wallOf[s], ([b, g], l) => { for (let k = 0; k < 6; k++) { const t = pick(9, 12.5, 17) + k * 8, x = s === 'left' ? l - t : t; windows(g, [[x - 2, 0], [x + 2, 0]], { n: 1, y: 1, w: 3.4, h: H - 4.2, round: true, off: 0.2, color: LIT, frame: [b, NAVY] }); flower(b, { at: [x + 4, H - 4.2, 0] }, 1.5); } });
    // the plate from below: golden lines, two rings of flowers, candles
    const cuts = [0.94, 0.9, 0.56, 0.53]; for (let i = 0; i < 5; i++) extrude(lamps, i ? oval(36, cuts[i - 1]) : cutOf(-45, X, Z, C), { axis: 'y', from: H + i * 0.5, to: H + i * 0.5 + 0.55, color: i % 2 ? GOLD : '#e6ebfa', holes: i < 4 ? [oval(36, cuts[i])] : [] });
    for (const [k, n, s, y] of [[0.73, 14, 3, 0.9], [0.34, 6, 2.4, 1.9], [0, 1, 4.5, 1.9]]) for (const [x, z] of oval(n, k)) flower(lamps, { at: [x, H + y, z], rot: [PI / 2, 0, 0] }, s, BLUE);
    r.ring({ x: -2, rx: X * 0.5, rz: Z * 0.5, y: H - 1.3, color: GOLD }); for (const [x, z] of oval(12, 0.47)) { post(lamps, x, H - 1.2, z, 0.35, 1.7, LIT); }
  },

  // The Elbe: a paddle steamer, the bridge, the towers of the old town, and the bell of stone in the middle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4f8fe0', '#ffe2a8'); for (const x of [90, 350, 690, 930]) for (const q of [-30, 0, 30]) disk(WHITE, x + q, 46, q ? 15 : 22);
    for (let i = 0; i < 20; i++) { const x = i * 54, t = 30 + (i * 37) % 22; box(PASTEL[i % 4], x, 196 - t, 52, t); poly(ROOF, [[x - 3, 197 - t], [x + 10, 178 - t], [x + 42, 178 - t], [x + 55, 197 - t]]); for (const q of [8, 22, 36]) box(NAVY, x + q, 204 - t, 7, 10); }
    for (const [x, t] of [[300, 62], [374, 78], [690, 66]]) { box(SHADE, x - 11, t + 20, 22, 110); poly('#3f9a80', [[x - 11, t + 22], [x, t - 26], [x + 11, t + 22]]); }
    // the church
    box(STONE, 446, 128, 132, 70); for (const x of [486, 512, 538]) { box(NAVY, x - 7, 148, 14, 44); disk(NAVY, x, 148, 7); } poly(SHADE, [[470, 130], [512, 106], [554, 130]]);
    for (const [x, c] of [[450, OLD], [574, STONE]]) { box(c, x - 12, 104, 24, 94);  poly(SHADE, [[x - 14, 104], [x - 4, 86], [x, 72], [x + 4, 86], [x + 14, 104]]); }
    poly('#f7dfae', [[458, 124], [468, 108], [472, 84], [480, 62], [494, 46], [530, 46], [544, 62], [552, 84], [556, 108], [566, 124]]); for (const q of [-30, 0, 30]) { poly(SHADE, [[512 + q * 1.1, 112], [512 + q, 76], [512 + q * 0.4, 50]], 4); disk(NAVY, 512 + q / 2, 90, 5, 9); }
    box(SHADE, 490, 42, 44, 6); box(STONE, 496, 22, 32, 20); for (const x of [500, 510, 520]) box(NAVY, x, 25, 4, 15); poly(SHADE, [[491, 22], [512, 2], [533, 22]]); box(GOLD, 510, 1, 4, 10);
    // river, bridge, steamer
    box(RIVER, 0, 198, w, 58); for (let i = 0; i < 26; i++) box(i % 2 ? '#8cc8f0' : '#ffe2a8', (i * 167) % w, 206 + (i * 13) % 46, 46, 3);
    box(STONE, 640, 180, 384, 34); for (let i = 0; i < 6; i++) disk(RIVER, 674 + i * 64, 216, 25, 24);
    poly(WHITE, [[110, 214], [420, 214], [396, 240], [134, 240]]); box(CREAM, 160, 190, 210, 24); for (let i = 0; i < 9; i++) box(NAVY, 168 + i * 22, 198, 12, 10); disk(GREEN, 265, 222, 32); disk(GOLD, 265, 222, 24);
    box(OLD, 300, 150, 16, 40); for (const i of [0, 1, 2]) disk(WHITE, 300 - i * 20, 138 - i * 12, 10 + i * 4);
  },
};
