// Kielce: the Hauer-Hügel. A legend explains the name of the city with the tusks of a boar, so the stadium IS a giant boar that turned into a wooded hill:
// its back is a forest, the firs on the ridge are its bristles, its snout is limestone, and the fans walk in between its tusks. Small boars with yellow scarves run on the wooden walkway.
// Inside it is the den: rock, roots, holes in the roof with sunlight, and in both corners a boar looks out of its cave. Only the big size exists.
import { arcade, arcOf, beam, blob, block, brush, cone, copies, disc, extrude, fir, gabled, hill, hipRoof, lamppost, loft, onWall, put, ringOf, road, sidesOf, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, YELLOW = '#ffd23f', BLUE = '#1f45b8', WHITE = '#ffffff', IVORY = '#fff1cf', ROCK = '#bdb9aa', PALE = '#d6d1c0', SHADE = '#918d84', DARK = '#3a3038', MOSS = '#6b9c42', FOREST = '#2f6b3c', WOOD = '#9a6638', LIT = '#ffdf80';
const FERN = '#94744c', FUR = '#a06a44', BRISTLE = '#6e452e', NOSE = '#d79a84', WALL = '#f7e9cc', TRIM = '#c4a878', ROOF = '#a04a34', PANE = '#34507c', FALL = ['#e9a52c', '#d8702c', '#f0c040'];

// a small boar, about 1 unit high, looks to +z. run = its legs fly
const boar = (b, run = 0) => {
  const egg = (c, at, half, seg = 10, rows = 6) => blob(b, at, half, c, { seg, rows });
  egg(FUR, [0, 0.58, -0.12], [0.3, 0.33, 0.55]); egg(BRISTLE, [0, 0.82, -0.1], [0.07, 0.19, 0.48], 6, 6); egg(FUR, [0, 0.66, 0.46], [0.25, 0.26, 0.32]); egg(YELLOW, [0, 0.62, 0.27], [0.28, 0.3, 0.09]);
  egg(FUR, [0, 0.57, 0.76], [0.14, 0.13, 0.17], 8, 5); egg(NOSE, [0, 0.58, 0.92], [0.13, 0.11, 0.05], 8, 5);
  for (const s of [-1, 1]) {
    egg(DARK, [s * 0.05, 0.59, 0.965], [0.025, 0.035, 0.02], 5, 4); egg(WHITE, [s * 0.13, 0.77, 0.68], [0.07, 0.08, 0.06], 7, 5); egg(DARK, [s * 0.13, 0.77, 0.73], [0.035, 0.045, 0.03], 5, 4);
    cone(b, s * 0.17, 0.84, 0.42, 0.08, 0.2, BRISTLE, 5); tube(b, [[s * 0.11, 0.49, 0.8], [s * 0.2, 0.5, 0.86], [s * 0.22, 0.64, 0.87]], 0.035, IVORY, { top: 0.01, seg: 5 });
    for (const q of [-1, 1]) beam(b, [s * 0.16, 0.4, q * 0.3 - 0.1], [s * 0.16, 0, q * (0.3 + run) - 0.1], 0.13, BRISTLE);
  }
};
// the bodies of the hill: middle, half sizes, fullness, colour. top() = height of the grass
const HILL = [[[13, 0], [40, 32, 34.5], 2.6, '#5f8c3e'], [[-2, 0], [26, 38, 29], 2.3, '#55833a'], [[-19, 15], [19, 22, 20], 2.4, FERN]];
const top = (x, z) => Math.max(0, ...HILL.map(([[cx, y], [a, h, c], e]) => { const q = 1 - Math.abs((x - cx) / a) ** e - Math.abs(z / c) ** e; return q > 0 ? y + h * q ** (1 / e) : 0; }));

export default {
  id: 'kielce',
  name: { de: 'Hauer-Hügel', en: 'Tusk Hill' }, hello: { de: 'CZEŚĆ!', en: 'CZEŚĆ!' }, colors: [YELLOW, BLUE],
  look: { out: '#3f7a3c', wood: '#eccb90', area: '#e0703a' },
  mood: { like: 'autumn', sun: [-0.55, 0.45, 0.55], mist: ['#f0dcc0', 0.006, 7, 0.0009] }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 43, z: 33, h: 19 }),

  // The Holy Cross Mountains in autumn: long low ridges full of trees, meadows and a town with red roofs
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#a3b75a'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), ['#b3c163', '#8fae50', '#d3b95c'][i % 3]);
    road(ground, [[-170, 0], [-40, 0]], 15, '#dcc492'); road(ground, [[-20, 52], [40, 62], [150, 20], [92, -106]], 8, '#dcc492');
    for (const [x, h, c] of [[250, 40, '#7d9a4a'], [40, 30, '#c08a3c'], [-170, 44, '#6f9148']]) hill(land, x, -290, { rx: 190, rz: 70, h, color: c, cap: FOREST });
    copies(land, Array.from({ length: 16 }, (_, i) => ({ at: [-180 + i * 14, 0, -128 - (i % 3) * 14], turn: rnd(-0.3, 0.3) })), (b) => gabled(b, { w: 10, h: 8, top: 6, roof: '#b8503a' }));
    for (const x of [-60, -78, -96, -114]) for (const s of [-1, 1]) lamppost(land, glow, x, s * 9, 6, WOOD);
    spread(rnd, 80, [-200, -225, 280, 170], (x, z) => free(x, z, 18) && Math.hypot(x - 80, z + 150) > 60 && !(z < -110 && z > -175 && x < 50) && Math.abs(z) > 26, (x, z, i) => (i % 3 ? fir(land, x, z, rnd(1.5, 2.5), i % 2 ? FOREST : '#3f7f45') : tree(land, x, z, rnd(1.5, 2.4), FALL)));
  },

  house({ ground, shell, lamp, rnd, sign }) {
    disc(ground, 10, 0, 62, 56, '#dcc492'); disc(ground, 10, 0, 58, 52, '#8fae50');
    for (const [[x, y], half, e, c] of HILL) blob(shell, [x, y, 0], half, c, { e, seg: 32, rows: 20, low: -0.5 });
    // limestone at the foot, cave windows in it, and the walkway above
    const at = ringOf(30, { x: 12.6, rx: 39, rz: 37, e: 2.7 }).filter(([x]) => x > -22);
    sidesOf(at).forEach((w, i) => {
      if (Math.abs(w[0][0] - w[1][0]) + Math.abs(w[0][1] - w[1][1]) > 20) return; // here is the head
      if (i % 3 === 1) { onWall([shell, lamp], w, ([b, l], len) => { arcade(b, [[-1, 0], [len + 1, 0]], { n: 1, h: 10, depth: 3.4, pier: 0.3, color: ROCK, edge: SHADE, pane: [l, LIT] }); }); } else {
        const [x, z] = w[1], o = w[0]; for (const t of [0.1, 0.6]) { const r = rnd(3.6, 4.6), h = rnd(8, 11); loft(shell, [[-0.5, r, r, i % 2 ? ROCK : PALE], [h * 0.55, r * 0.9, r * 0.9, i % 2 ? PALE : ROCK], [h * 0.6, r * 0.7, r * 0.7, ROCK], [h, r * 0.6, r * 0.6, PALE], [h, 0, 0]], { seg: 6, at: [x + (o[0] - x) * t, 0, z + (o[1] - z) * t] }); }
      }
      onWall(shell, w, (b, len) => { block(b, -0.3, 11.2, -4, len + 0.3, 12, 3.6, WOOD); block(b, -0.3, 13.5, 3.2, len + 0.3, 13.9, 3.5, IVORY); block(b, 0, 12, 3.1, 0.5, 14.3, 3.6, YELLOW); });
      if (i % 3 === 0) put(shell, { at: [(w[0][0] + w[1][0]) / 2, 12, (w[0][1] + w[1][1]) / 2], turn: w[0][1] > 0 ? -PI / 2 : PI / 2, scale: 5 }, (b) => boar(b, 0.22));
    });
    // the bristles: a comb of firs, and autumn bushes on the flanks
    for (let i = 0; i < 17; i++) for (const q of [-1, 0, 1]) { const x = -16 + i * 4 + Math.abs(q) * 1.8, z = q * 4.4, y = top(x, z); if (x < 49 && y > 9) fir(shell, x, z, (q ? 1.05 : 1.35) * Math.min(1, (49.5 - y) / 12.5), q ? '#3f7f45' : FOREST, '', y - 1); }
    spread(rnd, 120, [-10, -34, 52, 34], (x, z) => Math.abs(z) > 8 && top(x, z) > 15, (x, z, i) => (i % 2 ? shell.ball(rnd(1.3, 2.3), { color: FALL[i % 5] || '#4f8a40', at: [x, top(x, z) + 0.4, z] }, 7, 5) : fir(shell, x, z, rnd(0.8, 1.2), FOREST, '', top(x, z) - 0.6)));
    // a collar of bushes and young firs between the head and the hill
    for (let i = 0; i < 15; i++) {
      const y = 8 + i * 2, wide = ([[cx, m], [a, h, c], e], x) => c * Math.max(0, 1 - Math.abs((x - cx) / a) ** e - Math.abs((y - m) / h) ** e) ** (1 / e); let x = -37; while (x < -4 && wide(HILL[1], x) <= wide(HILL[2], x)) x += 0.5;
      for (const s of [-1, 1]) shell.ball(1.7 + i % 3 * 0.4, { color: i % 4 ? i % 2 ? '#4f8a40' : FOREST : FALL[i % 3], at: [x + 0.6, y, s * wide(HILL[1], x)] }, 7, 5);
    }
    // the head: snout, nose, eyes, ears
    blob(shell, [-34, 22.5, 0], [12, 7.4, 9.6], '#b8976c', { e: 2.8, seg: 20 }); blob(shell, [-46, 23, 0], [2.4, 6.6, 8.4], '#94807a', { e: 2.5 });
    for (const s of [-1, 1]) {
      blob(shell, [-47.9, 23.4, s * 3.4], [1, 2.5, 1.7], DARK, { seg: 12, rows: 8 });
      blob(shell, [-34, 32, s * 8.6], [2.6, 3.4, 3.2], WHITE); blob(shell, [-36, 31.8, s * 8.2], [1.4, 2.2, 1.9], DARK); blob(shell, [-37.1, 32.8, s * 8.2 + 0.5], 0.6, WHITE, { seg: 6, rows: 4 });
      tube(shell, [[-34.8, 35.6, s * 5], [-35, 36.6, s * 9], [-32.5, 35, s * 12.6]], 1.2, BRISTLE);
      blob(shell, [-15, 37, s * 15], [2.6, 7.4, 4.8], BRISTLE, { taper: 0.55, rot: [s * 0.45, 0, 0] }); blob(shell, [-17, 36.6, s * 14.9], [1.4, 5.4, 3], '#d9a877', { taper: 0.55, rot: [s * 0.45, 0, 0] });
      // the tusks
      tube(shell, [[-34, 12, s * 11], [-41, 9, s * 14], [-45.6, 11.5, s * 17], [-46.8, 18, s * 18.5], [-46, 25, s * 17.6], [-44, 31, s * 15]], [2.9, 2.8, 2.5, 2, 1.4, 0.5], IVORY, { seg: 12, tip: 1.2 });
      blob(shell, [-33, 8, s * 14], [8, 9.5, 7], ROCK, { e: 2.6, low: -0.5, seg: 12, rows: 8 });
    }
    // the gate below the snout and the beam with the name between the tusks
    arcade(shell, [[-37, -11], [-37, 11]], { n: 1, h: 15, depth: 4, pier: 0.46, spring: 0.25, color: SHADE, edge: PALE, pane: [lamp, LIT] });
    tube(shell, [[-45.6, 13.6, -19.5], [-45.6, 13.6, 19.5]], 1.9, WOOD, { seg: 10 }); sign({ at: [-47.7, 13.6, 0], w: 24, h: 3.4, back: YELLOW, ink: '#14307c' });
  },

  landmark: {
    name: { de: 'Bischofspalast', en: 'Bishops’ Palace' }, at: [80, -150], turn: -0.35,
    build({ land, rnd }) { // it looks to +z. Six-sided towers with pointed hoods at the corners of a palace with a high steep roof
      loft(land, [[-0.5, 54, 46, '#8fae50'], [5, 42, 32, '#a3b75a'], [5, 0, 0]], { seg: 24 });
      put(land, { at: [0, 5, 0] }, (b) => {
        block(b, -21, 0, -13, 21, 17, 13, WALL); for (const y of [0, 8.4, 16.2]) block(b, -21.4, y, -13.4, 21.4, y + 0.9, 13.4, TRIM); hipRoof(b, [-21, -13, 21, 13], { y: 17.2, h: 15, flat: 0.5, over: 1.4, color: ROOF, shade: '#8a3e2e' });
        for (const w of [[[-21, 13], [21, 13]], [[-21, -13], [-21, 13]]]) windows(b, w, { n: w[1][0] > 0 ? 9 : 5, rows: 2, y: 2.6, gap: 7.7, w: 2, h: 4, color: PANE, frame: [b, TRIM] });
        arcade(b, [[-7.5, 13.2], [7.5, 13.2]], { n: 3, h: 9.4, depth: 1.8, pier: 0.24, spring: 0.55, color: WHITE, edge: TRIM, pane: [b, DARK] });
        for (const x of [-26, 26]) { block(b, x > 0 ? 20 : -24, 0, 10, x > 0 ? 24 : -20, 7, 12, WALL); for (const z of [-12, 12]) {
          tower(b, { at: [x, z], seg: 6, parts: [[9, 4.5, WALL], [0.9, 5, TRIM], [8, 4.3, WALL], [0.9, 4.8, TRIM], [5.6, 4.1, WALL], [0.9, 4.8, TRIM]], roof: { h: 17, color: ROOF } });
          for (const y of [3, 12, 20]) windows(b, [[x - 2, z + 3.95], [x + 2, z + 3.95]], { n: 1, y, w: 1.7, h: 3.4, color: PANE });
        } }
      });
      spread(rnd, 22, [-46, -38, 46, 40], (x, z) => { const d = Math.hypot(x / 54, z / 46); return d > 0.72 && d < 0.95 && (z < 0 || Math.abs(x) > 34); }, (x, z) => tree(land, x, z, rnd(1, 1.5), FALL, WOOD, 1.5));
    },
  },

  // Logs in front, then yellow seats with blue sides. Moss grows on the front edge, and the upper tier is the wooden walkway
  stands({ tier, rail, ribbon, along, free, solid }) {
    const sides = ['left', 'right'], paint = (u, row, side) => (Math.abs(side === 'far' ? u : u - 4.5) > (side === 'far' ? 5 : 10) + row ? BLUE : YELLOW), o = { run: 1, paint, color: ['#a39c88', '#b8b19c'], edge: '#dfe8b8', corner: false };
    const log = tier({ ...o, rows: 2, rise: 0.58, seat: 'log', color: '#8a7a58', edge: MOSS }), low = tier({ ...o, at: log.d, y: log.y + 0.58, rows: 4, rise: 0.58 });
    along(0.3, 0.9, (u, side, [x, , z], f, i) => free(u, side, 1.2) && solid.ball(0.24 + (i % 3) * 0.06, { color: i % 4 ? MOSS : '#8fbf50', at: [x, 0.52, z] }, 5, 4));
    const d = low.d + 0.6, y = low.y + 2.7; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1, color: [WOOD, '#b07c48'] });
    rail(d - 0.06, y + 0.8, IVORY, { sides, t: 0.2 }); along(d - 0.06, 2, (u, side, [x, v, z]) => solid.box(0.3, 1.1, 0.3, { color: YELLOW, at: [x, v, z] }), { sides, y: y + 0.4 }); ribbon(d - 0.14, y - 0.6, 0.7, [YELLOW, YELLOW, BLUE], { sides, len: 1.5 });
  },

  room(r) {
    const { X, Z, H, walls, glow, beams, lamps, rnd } = r; r.cut(13, { color: '#c8c2ae' });
    for (let y = 2; y < H; y += 2.6) r.band(y, 0.3, y % 2 < 1 ? SHADE : '#aaa594');
    r.mural({ from: 13.8, to: 2 * Z - 13.8, y0: 5.4, y1: 14.6, frame: WOOD });
    // openings in the rock: one sees firs in the evening sun
    for (const s of ['left', 'right']) onWall([walls, glow], r.wallOf[s], ([b, g], l) => { for (let k = 0; k < 6; k++) { const t = 17 + k * 8, x = s === 'left' ? l - t : t; put([b, g], { at: [x - 3.4, 9, 0.04] }, ([q, w]) => { arcade(q, [[0, 0], [6.8, 0]], { n: 1, h: 9, depth: 0.7, pier: 0.16, spring: 0.5, color: PALE, edge: SHADE, pane: [w, '#ffe3a0'] }); for (const [u, v] of [[2, 5], [4.4, 6.4]]) extrude(q, [[u - 1.5, 0], [u + 1.5, 0], [u, v]], { from: 0.16, to: 0.3, color: FOREST }); }); } });
    // the caves: a boar with a scarf looks out, more eyes shine behind it
    r.niche([walls, glow], ([b, g], q) => {
      extrude(b, arcOf([-5.6, 0, 0], [5.6, 0, 0], 11.5, 12).map(([x, y]) => [x, y]), { from: -3.2, to: -3, color: '#4a3d48' });
      tube(b, arcOf([-6, 0.7, -2], [6, 0.7, -2], 11.3, 9), [2.6, 1.9, 2.4, 1.8, 2.5, 2, 2.5, 1.8, 2.4, 2.6], [ROCK, PALE, SHADE], { seg: 6 });
      blob(b, [0, 0, 0.5], [6, 2.2, 3.8], MOSS, { e: 2.6, low: 0, seg: 14, rows: 8 }); put(b, { at: [0, 2, -0.6], turn: q * 0.15, scale: 7.4 }, (c) => boar(c));
      for (const [x, y] of [[-3.4, 7.4], [3.2, 8], [0.2, 10]]) for (const s of [-1, 1]) g.ball(0.3, { color: LIT, at: [x + s * 0.45, y, -2.9] }, 6, 4);
    });
    // the roof: rock with roots, and holes with sunlight
    const up = (v) => Math.sin(v * PI) * 4; r.shell((u, v) => up(v) + Math.sin(u * 40 + v * 9) * 0.25, { nx: 12, nz: 10, color: (i, k) => ['#b3a98f', '#aca288', '#b9af95'][(i * i + k * 3 + i * k) % 3], end: '#aaa594' });
    for (let x = -24, i = 0; x < X; x += 9, i++) for (const s of [-1, 1]) tube(beams, [[x, 7, s * (Z - 0.5)], [x + 1.5, H - 2, s * (Z - 1.6)], [x - 1, H + 1, s * 20], [x + 3, H + 2.6, s * 10], [x + (i % 2 ? 7 : -3), H + 3.4, s * -3]], 1, WOOD, { top: 0.1, seg: 7 });
    for (let i = 0; i < 24; i++) { const x = -22 + (i % 8) * 8 + rnd(-2, 2), z = ((i >> 3) - 1) * 13 + rnd(-3, 3); lamps.ball(rnd(1.2, 2.2), { color: '#fff3c4', at: [x, H + up(z / Z / 2 + 0.5) - 0.3, z], scale: [1.3, 0.14, 1] }, 8, 4); }
  },

  // A herd of fast boars runs through the autumn forest in front of the palace
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4a9be0', '#ffe9c0'); disk('#fff3b0', 180, 48, 24); for (const x of [80, 330, 720, 930]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 44, 20 - q * q / 99);
    disk('#8a9c4c', 170, 220, 330, 110); disk('#b98a40', 860, 220, 330, 100);
    for (let i = 0; i < 34; i++) { const x = (i * 211) % w, y = 168 + (i % 3) * 14; if (Math.abs(x - 512) > 175) { if (i % 2) poly(i % 4 > 1 ? FOREST : '#3f7f45', [[x - 20, y + 22], [x, y - 52], [x + 20, y + 22]]); else { box(WOOD, x - 3, y, 6, 26); disk(FALL[i % 3], x, y - 12, 20, 24); } } }
    box('#a3b75a', 0, 186, w, 70); poly('#dcc492', [[470, 196], [554, 196], [680, h], [344, h]]);
    // the palace
    poly(ROOF, [[392, 110], [450, 50], [574, 50], [632, 110]]); box(WALL, 400, 108, 224, 90); for (const y of [106, 150, 194]) box(TRIM, 396, y, 232, 5);
    for (let i = 0; i < 9; i++) for (const y of [118, 162]) if (y < 150 || Math.abs(i - 4) > 1) box(PANE, 410 + i * 24, y, 12, 22); for (const x of [482, 512, 542]) { disk(DARK, x, 168, 11); box(DARK, x - 11, 168, 22, 28); }
    for (const x of [376, 648]) { box(WALL, x - 20, 76, 40, 122); for (const y of [74, 114, 154]) box(TRIM, x - 23, y, 46, 6); poly(ROOF, [[x - 25, 76], [x, 10], [x + 25, 76]]); for (const y of [88, 128, 168]) box(PANE, x - 6, y, 12, 18); }
    const run = (x, y, s) => { const at = (...p) => p.map(([a, e]) => [x + a * s, y + e * s]); for (const [a, e] of [[-24, -42], [-16, -28], [18, 34], [24, 46]]) poly(BRISTLE, at([a, 6], [e, 27]), 8 * s); poly(BRISTLE, at([-38, -8], [-50, -20]), 4 * s); disk(BRISTLE, x - 2 * s, y - 8 * s, 34 * s, 19 * s); disk(FUR, x, y, 38 * s, 20 * s); disk(FUR, x + 40 * s, y - 2 * s, 22 * s, 17 * s); poly(FUR, at([44, 2], [66, 6]), 15 * s); disk(NOSE, x + 73 * s, y + 6 * s, 5 * s, 9 * s); poly(YELLOW, at([20, -16], [20, 16]), 9 * s); poly(YELLOW, at([18, -12], [-12, -26]), 7 * s); poly(BRISTLE, at([26, -14], [28, -32], [40, -17])); poly(IVORY, at([54, 12], [62, 10], [63, -4]), 5 * s); disk(WHITE, x + 47 * s, y - 8 * s, 5 * s); disk(DARK, x + 49 * s, y - 8 * s, 3 * s); };
    for (const [x, y, s] of [[90, 206, 0.9], [235, 222, 1.1], [395, 226, 0.95], [545, 222, 1.1], [710, 208, 0.9], [860, 222, 1.15]]) run(x, y - 4, s);
  },
};
