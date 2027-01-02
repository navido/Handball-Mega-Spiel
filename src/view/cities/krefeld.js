// Krefeld: the Samtkissen. The stadium is a fat cushion of black velvet with a gold cord, tassels and a paw print, fit for the finest cat in the city of silk.
// It lies on yellow silk. Flat in size 1, thick in size 2, and in size 3 a pile of three with a proud black cat on top and a spool of silk behind it.
// Inside: buttoned silk on the walls, folds of silk under the roof, and two cats that look over the curtains in the corners.
import { block, blob, brush, copies, disc, extrude, gabled, loft, onWall, poplar, post, put, quad, rampart, ringOf, road, spread, tent, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, VELVET = '#332a52', NIGHT = '#1b1726', GOLD = '#ffc62e', AMBER = '#e0951c', VIOLET = '#7a45d0', DEEP = '#55309c', LIT = '#ffe48a', LILAC = '#a46cff', CREAM = '#fff0c8', PINK = '#f58aa0';
const BRICK = '#b65a42', SHADE = '#8a3f30', SLATE = '#4c5472', WATER = '#3f86d8', LAWN = '#8fcc74', E = 2.5;

// A cushion: the middle of its seam [x, y, z], half sizes [rx, h, rz]. The corners are pulled out to points
const pull = (u, v) => 1 + 0.38 * (Math.abs(u * v) / 0.574) ** 3;
const egg = (b, at, half, c) => blob(b, at, half, c, { rows: 8 }), loop = (b, pts, r, c, seg = 8) => tube(b, [...pts, pts[0]], r, c, { seg });
// Ring around the cushion at the height t, -1..1
const ringAt = ([x, y, z], [rx, h, rz], t, n) => ringOf(n, { rx: 1, e: E }).map(([u, v]) => { const s = (1 - Math.abs(t) ** E) ** (1 / E), k = pull(u * s, v * s) * s; return [x + u * k * rx, y + t * h, z + v * k * rz]; });
function cushion(b, lamp, at, half, color, r, low = -Infinity) {
  const from = b.size * 3, { p } = b, [x, , z] = at;
  blob(b, at, half, color, { e: E, seg: 48, rows: 20, low });
  for (let i = from; i < p.length; i += 3) { const k = pull((p[i] - x) / half[0], (p[i + 2] - z) / half[2]); p[i] = x + (p[i] - x) * k; p[i + 2] = z + (p[i + 2] - z) * k; }
  loop(b, ringAt(at, half, 0, 96), r, [GOLD, AMBER]);
  for (const s of [-1, 1]) for (const q of [-1, 1]) tassel(b, x + s * half[0] * 1.04, at[1], z + q * half[2] * 1.04, r * 3, Math.min(r * 9, at[1] - 0.2));
  // buttons of light
  [0.45, 0.8].forEach((t, k) => ringAt(at, half, t, 28).forEach((q, i) => { if ((i + k) % 2) lamp.ball(r, { color: LIT, at: q }, 8, 5); }));
}
function tassel(b, x, y, z, r, l) { b.ball(r * 0.62, { color: GOLD, at: [x, y, z] }, 10, 7); tent(b, { at: [x, y - l, z], r, h: l, colors: [GOLD, AMBER], seg: 12, sag: -0.5, skirt: 0, top: 0.3 }); }
// A paw print on any surface: at(u, v) = its point. Gold edge, filled with light
function paw(b, lamp, at, s, w) {
  for (const [x, y, r, q] of [[0, -0.3, 1, 0.8], [-1.25, 0.65, 0.4, 0.52], [-0.45, 1.25, 0.42, 0.56], [0.45, 1.25, 0.42, 0.56], [1.25, 0.65, 0.4, 0.52]]) {
    const ring = (k) => ringOf(16, { rx: r * k, rz: q * k }).map(([u, v]) => at((x + u) * s, (y + v) * s)), [o, m, i] = [1, 0.6, 0.01].map(ring);
    for (const [p, c] of [[o, m], [m, i]]) p.forEach((e, j) => { const n = (j + 1) % 16, f = [e, p[n], c[n], c[j]]; quad(lamp, ...f, LILAC); quad(lamp, ...f.reverse(), LILAC); }); loop(b, o, w, GOLD, 6);
  }
}
// Head of a cat, 2 units high, looks to +z
function cat(b, lamp) {
  blob(b, [0, 0, 0], [1.05, 0.88, 0.85], NIGHT, { e: 2.3 });
  for (const s of [-1, 1]) {
    for (const [c, k, z] of [[NIGHT, 1, 0], [PINK, 0.55, 0.16]]) loft(b, [[0, 0.44 * k, 0.24], [0.95 * k, 0, 0]], { seg: 12, color: c, at: [s * 0.62, 0.5, z] });
    egg(lamp, [s * 0.42, 0.14, 0.74], [0.27, 0.25, 0.14], '#ffd21f'); egg(b, [s * 0.4, 0.14, 0.86], [0.08, 0.2, 0.06], NIGHT);
    egg(b, [s * 0.15, -0.34, 0.78], [0.22, 0.17, 0.16], '#3a3450');
  }
  b.ball(0.1, { color: PINK, at: [0, -0.2, 0.92] }, 8, 6);
}
// A theatre curtain from -w to w, held open by gold cords. Front = +z
function curtain(b, w, h, [c0, c1, trim]) {
  const rows = [0, 0.2, 0.38, 0.5, 0.64, 0.8, 1], n = 10;
  for (const s of [-1, 1]) {
    const at = (i, v) => [s * w * (1 - i / n * (v > 0.38 ? 0.32 + 0.68 * ((v - 0.38) / 0.62) ** 1.7 : 0.32 + (0.38 - v) * 0.3)), v * h, (i % 2) * w * 0.07];
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const [l, r] = s < 0 ? [i, i + 1] : [i + 1, i]; quad(b, at(l, rows[k]), at(r, rows[k]), at(r, rows[k + 1]), at(l, rows[k + 1]), i === n - 1 ? trim : i % 2 ? c0 : c1); }
    egg(b, [s * w * 0.83, 0.38 * h, 0.1], [w * 0.2, h * 0.03, w * 0.13], trim); tassel(b, s * w * 0.68, 0.37 * h, w * 0.14, w * 0.07, h * 0.17);
  }
  // the pelmet with its fringe
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * w / 3; for (const [c, d, z] of [[trim, 0.17, 0.1], [c0, 0.13, 0.13]]) extrude(b, [[x - w / 6, h], ...Array.from({ length: 7 }, (_, j) => [x - Math.cos(j / 6 * PI) * w / 6, h * (0.95 - Math.sin(j / 6 * PI) * d)]), [x + w / 6, h]], { from: w * z - 0.1, to: w * z, color: c }); }
  tube(b, [[-w * 1.08, h, w * 0.05], [w * 1.08, h, w * 0.05]], w * 0.09, GOLD);
}
function yarn(b, x, y, z, r) { b.ball(r, { color: LILAC, at: [x, y, z] }, 16, 12); for (let i = 0; i < 5; i++) put(b, { at: [x, y, z], rot: [i * 0.7, 0, i * 1.1] }, () => { loop(b, ringOf(18, { rx: r }).map(([u, v]) => [u, 0, v]), r * 0.09, DEEP, 5); }); }

export default {
  id: 'krefeld',
  name: { de: 'Samtkissen', en: 'The Velvet Cushion' }, hello: { de: 'PSST, LEISE!', en: 'SHH, SOFTLY!' }, colors: [VELVET, GOLD],
  look: { out: '#6a44b8', wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'dusk' }, light: 'sunny', floor: 'warm',

  // The flat green land on the Lower Rhine: the river, rows of poplars, houses of brick, and balls of silk thread
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#8cc472' : '#72ab5e');
    road(ground, [[-420, -210], [-160, -215], [20, -235], [460, -230]], 44, WATER);
    road(ground, [[-170, 0], [-40, 0]], 15, CREAM);
    // a thread rolls off its ball
    road(ground, [[22, 62], [0, 70], [-40, 60], [-99, 66]], 1, VIOLET); yarn(land, 24, 5.2, 64, 5.6);
    copies(land, Array.from({ length: 16 }, (_, i) => ({ at: [-178 + i * 13, 0, -128 - (i * 5 % 3) * 11], light: 0.9 + (i * 3 % 4) * 0.06 })), (b) => gabled(b, { w: 11, h: 9, d: 12, wall: '#d08a68', roof: '#b0483a', gable: 'step', panes: LIT }));
    for (let i = 0; i < 16; i++) poplar(land, -190 + i * 27, -182, 2.2);
    spread(rnd, 40, [-190, -110, 280, 170], (x, z) => free(x, z, 22) && Math.hypot(x - 92, z + 122) > 66 && !(x < -20 && z > -26 && z < 70), (x, z) => tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(34, 42, 50), x = (x1 - 37) / 2, rx = (x1 + 37) / 2, rz = pick(25, 30, 36), y = pick(5.4, 8, 7), h = pick(8.4, 13, 9), r = pick(0.75, 1, 1.05), at = [x, y, 0], half = [rx, h, rz];
    // the silk cloth with its folds
    const silk = ringOf(72, { rx: 1, e: 4 }).map(([u, v], i) => { const k = 1 + (i % 4 < 2 ? 0.05 : -0.03); return [x + u * (rx + 15) * k, v * (rz + 14) * k]; });
    silk.forEach((p, i) => extrude(ground, [[x, 0], p, silk[(i + 1) % 72]], { axis: 'y', from: -0.1, to: 0, color: ['#ffd95a', '#ffcf3c', '#f3b52c', '#ffe483'][i % 4] }));
    cushion(shell, lamp, at, half, VELVET, r, -0.9);
    const third = (a, b) => Math.max(0, 1 - Math.abs(a) ** E - Math.abs(b) ** E) ** (1 / E);
    if (size < 3) { const t = Math.SQRT1_2, s = pick(8.6, 9.8); paw(shell, lamp, (u, v) => { const k = v * 1.25, p = (u + k) * t - pick(7, 11), q = (u - k) * t + pick(6, 9); return [x + p, y + h * third(p / rx, q / rz) + 0.5, q]; }, s, 0.5); } else {
      for (const q of [-21, 0, 21]) paw(shell, lamp, (u, v) => { const a = (q + u) / rx, t = third(a, (v * 0.75 + 2) / h); return [x + q + u, y + 2 + v * 0.75, rz * t * pull(a, t) + 0.4]; }, 3.7, 0.35);
      // two more cushions, each one turned a little
      for (const [c, Y, H, a, e, turn] of [[VIOLET, 19, 5.6, 31, 26, 0.2], [GOLD, 27, 4.4, 22, 19, -0.22]]) put([shell, lamp], { at: [x - 3, 0, 0], turn }, ([b, l]) => cushion(b, l, [0, Y, 0], [a, H, e], c, 0.85));
      // the spool of silk thread
      for (const [y0, y1, R, c] of [[0, 2, 8, '#d9a066'], [30, 32.5, 8, '#d9a066']]) post(shell, 46, y0, -26, R, y1 - y0, c, R, 20);
      for (let i = 0; i < 14; i++) post(shell, 46, 2 + i * 2, -26, 6.4, 2, i % 2 ? LILAC : '#8f58ec', 6.4, 18);
    }
    // the cat, as a kitten on a little cushion in size 2
    if (size > 1) {
      if (size < 3) cushion(shell, lamp, [x + 23, 20, -14], [10, 2.6, 10], GOLD, 0.6);
      put([shell, lamp], { at: pick(0, [x + 23, 22.1, -14], [x - 4, 30.5, 1]), turn: 0.85 - PI / 2, scale: pick(0, 0.85, 1.1) }, ([b, l]) => {
        blob(b, [0, 3, -1.5], [4.4, 4.6, 4.8], NIGHT, { taper: 0.3, low: -0.6 }); blob(b, [0, 4, 1], [2.7, 4.2, 2.5], '#262136');
        for (const s of [-1, 1]) { blob(b, [s * 1.4, 2.4, 2.6], [1, 3, 1.1], NIGHT); blob(b, [s * 1.5, 0.1, 3.6], [1.2, 0.8, 1.7], NIGHT); }
        tube(b, [[2, 0.6, -5], [6, 0.4, -4], [8, 0.6, -0.5], [7.4, 1, 3], [5.6, 2, 4.4]], 0.9, NIGHT, { top: 0.7 });
        loft(b, [[-0.5, 2.1, 1.9], [0.5, 1.9, 1.7]], { seg: 16, color: GOLD, at: [0, 7.3, 0.6] }); l.ball(0.7, { color: LIT, at: [0, 6.6, 2.7] }, 10, 7);
        put([b, l], { at: [0, 9.3, 0.9], scale: 2.7 }, ([c, d]) => cat(c, d));
      });
    }
    // the entrance: a stage with a curtain
    const w = pick(8.4, 9.6, 11), d = pick(8.6, 10.6, 12.4);
    put([shell, lamp], { at: [-40.4, 0, 0], turn: -PI / 2 }, ([b, l]) => {
      block(b, -w - 0.6, 0, -14, w + 0.6, d, -1, VELVET); block(l, -w, 0, -1, w, d - 0.1, -0.9, LIT); curtain(b, w, d, [VIOLET, DEEP, GOLD]);
      tube(b, [[-w - 1, d + 0.9, -2.4], [w + 1, d + 0.9, -2.4]], 2, VIOLET, { seg: 14 }); for (const s of [-1, 1]) { b.ball(1.5, { color: GOLD, at: [s * (w + 1), d + 0.9, -2.4] }, 12, 8); tassel(b, s * (w + 2), d + 0.6, -2.4, 1.1, 5); }
    });
    sign({ at: [-41.3, d + 1.8, 0], w: w * 1.5, h: pick(2.5, 3, 3.5), back: GOLD, ink: '#1b1726' });
  },

  // Linn Castle: brick walls in the water, the thick round keep, the hall with its steep roof, a long bridge
  landmark: {
    name: { de: 'Burg Linn', en: 'Linn Castle' }, at: [92, -124], turn: -0.3,
    build({ land, glow }) {
      loft(land, [[-0.5, 58, 50, LAWN], [1.6, 50, 42, '#8cc472'], [1.6, 0, 0]], { seg: 32 }); loft(glow, [[1.7, 47, 39], [1.8, 47, 39], [1.8, 0, 0]], { seg: 32, color: WATER }); loft(land, [[1, 31, 25, '#6f9f58'], [3, 29, 23, '#8cc472'], [3, 0, 0]], { seg: 24 });
      const plan = [[-12, 21], [-26, 9], [-24, -12], [0, -20], [24, -12], [26, 9], [12, 21]];
      rampart(land, [...plan].reverse(), { y: 1.5, h: 12, t: 2, color: BRICK, top: SHADE, r: 3.6, tall: 1.25 });
      // the keep
      const keep = { at: [-9, -2], seg: 20 }, y = tower(land, { ...keep, y: 2, parts: [[3, 9.6, SHADE, 9], [24, 9, BRICK, 8.6], [1.2, 9.8, SHADE], [4, 9.8, BRICK]], roof: { kind: 'crown', h: 1.8, color: SHADE } });
      tower(land, { ...keep, y, parts: [[1.6, 7.8, BRICK]], roof: { h: 13, color: SLATE } });
      for (const [a, v] of [[-0.5, 12], [0.1, 20], [0.5, 27], [-0.3, 27]]) put(glow, { at: [-9 + Math.sin(a) * 8.9, v, -2 + Math.cos(a) * 8.9], turn: a }, (b) => block(b, -0.7, 0, -0.5, 0.7, 2.6, 0.35, LIT));
      // the hall with stepped gables
      put(land, { at: [13, 2, 2], turn: PI / 2 }, (b) => gabled(b, { w: 15, h: 17, d: 20, top: 11, wall: BRICK, roof: SLATE, gable: 'step', floors: 3, panes: LIT }));
      // the gate and the bridge
      block(land, -6, 1.5, 17, 6, 19, 24, BRICK); windows(glow, [[-6, 24], [6, 24]], { n: 1, y: 4.5, w: 5.4, h: 8, round: 'point', color: '#5a2c22' }); windows(glow, [[-6, 24], [6, 24]], { n: 2, y: 14, w: 1.5, h: 2.6, color: LIT });
      block(land, -3.4, 3.6, 24, 3.4, 4.5, 54, '#9a6a44'); for (const s of [-1, 1]) { block(land, s * 3.4 - 0.25, 5.8, 24, s * 3.4 + 0.25, 6.3, 54, '#6b4630'); for (let i = 0; i < 6; i++) block(land, s * 3.4 - 0.4, -0.4, 26 + i * 5, s * 3.4 + 0.4, 6.4, 26.8 + i * 5, '#6b4630'); }
    },
  },

  // Black seats with yellow dots. In the corners a black cat looks over a curtain, and a ball of silk lies behind it
  stands({ tier, pick, size, rail, ribbon, niche, solid, glow }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, rows = pick(4, 6, 6), o = { color: ['#9a84d6', '#846cc4'], edge: GOLD, corner: false, paint: (u, row) => ((Math.round(u / 0.98) + 60 + (row % 2) * 2) % 4 || row % 2 ? VELVET : GOLD) };
    const low = tier({ rows, run: 1, rise: 0.58, sides: all, ...o }); rail(low.d + 0.45, low.y + 0.9, GOLD, { t: 0.4, sides: all });
    const w = pick(3.1, 4.8, 6), h = pick(6, 6.4, 7.2);
    niche([solid, glow], ([b, g]) => {
      block(b, -w, 0, -w * 0.35, w, h - 0.1, -w * 0.33, '#3a2a70'); block(b, -w, 0, -w * 0.33, w, 0.6, w * 0.2, CREAM); yarn(b, 0, 0.6 + w * 0.3, 0, w * 0.3); curtain(b, w, h, [GOLD, AMBER, DEEP]);
      put([b, g], { at: [0, h + w * 0.3, -0.3], scale: w * 0.42 }, ([c, d]) => cat(c, d)); for (const s of [-1, 1]) blob(b, [s * w * 0.6, h + 0.1, w * 0.12], [w * 0.14, w * 0.13, w * 0.16], NIGHT);
    }, { m: pick(1.9, 3.3, 5) });
    if (size < 3) return;
    tier({ at: low.d + 0.9, rows: 5, y: low.y + 2.8, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.8, low.y + 3.4, GOLD, { sides, t: 0.4 }); ribbon(low.d + 0.76, low.y + 1.7, 1, [GOLD, VIOLET, VIOLET], { sides, len: 1.5 });
  },

  room(r) {
    const { pick, X, Z, H } = r, low = pick(1.3, 5.2, 5.2), c = pick(7, 9, 13);
    r.plain({ color: AMBER });
    // silk with buttons: diamonds, light above and darker below
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { for (let j = 0; j * 2.4 < H; j++) for (let i = 0; i * 5 < l; i++) {
      const x = i * 5 + (j % 2 ? 5 : 2.5), y = j * 2.4, e = Math.min(H, y + 2.4); if (x + 2.5 > l || y < 0.1) continue;
      quad(b, [x - 2.4, y, 0.05], [x + 2.4, y, 0.05], [x, e, 0.05], [x, e, 0.05], '#c3a8f2'); quad(b, [x, y - 2.3, 0.05], [x + 2.4, y, 0.05], [x - 2.4, y, 0.05], [x - 2.4, y, 0.05], '#b093e6');
    } });
    r.band(H - 0.6, 1.2, VIOLET, { t: 0.4 }); r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.8, 7.2, 9.4), frame: GOLD, out: 0.5 });
    // folds of silk, a golden ring and warm lamps
    r.shell((u, v) => Math.sin(u * PI) * Math.sin(v * PI) * pick(3, 4, 5), { y: H, nx: 28, nz: 12, color: (i) => ['#6b46b4', '#7f58cc', '#5a3a9c'][i % 3], end: '#5a3a9c' });
    for (const k of pick([1], [1, 0.55], [1, 0.68, 0.36])) r.ring({ x: 2, z: 0, rx: (X - 8) * k, rz: (Z - 6) * k, y: H - 0.4, w: 0.9, color: '#ffe9a8', e: 3 });
    r.pendants({ shape: 'ball', rows: pick([-5, 5], [-9, 0, 9], [-12, -4, 4, 12]), step: pick(12, 11, 10), r: 0.9, y: H - 0.5, color: '#fff2cc' });
  },

  // Cats balance on silk threads over the castle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#5a3fb0', '#ffb98a'); disk('#fff0b8', 180, 60, 30); disk('#6e4cba', 194, 52, 26);
    disk('#4f8a5c', 512, 250, 800, 60); box(WATER, 0, 222, w, 40);
    box(BRICK, 380, 160, 270, 66); for (let i = 0; i < 12; i++) box(BRICK, 380 + i * 23.5, 150, 12, 12); for (const x of [366, 634]) box(SHADE, x, 138, 34, 88);
    box(BRICK, 424, 76, 84, 150); box(SHADE, 490, 76, 18, 150); box(SHADE, 416, 70, 100, 12); poly(SLATE, [[414, 70], [466, 8], [518, 70]]);
    box(BRICK, 540, 122, 86, 104); poly(SLATE, [[532, 122], [556, 78], [610, 78], [634, 122]]); for (const [x, y] of [[440, 100], [462, 130], [556, 136], [580, 136], [604, 136], [580, 166]]) box(LIT, x, y, 10, 16);
    disk('#4a2820', 524, 200, 16, 24); box('#8a5a3a', 510, 214, 28, 42);
    const line = (x) => 104 + Math.sin(x / 163) * 22; for (const [q, c] of [[0, GOLD], [64, '#ff9ad0']]) poly(c, Array.from({ length: 53 }, (_, i) => [i * 20, line(i * 20 + q * 5) + q]), 5);
    const pet = (x, y, s, c) => { const at = (...p) => p.map(([a, e]) => [x + a * s, y + e * s]); for (const a of [-22, -14, 14, 22]) poly(c, at([a, -14], [a, -2]), 7 * s); poly(c, at([-26, -24], [-40, -34], [-38, -54], [-30, -58]), 6 * s); disk(c, x, y - 22 * s, 30 * s, 13 * s); for (const q of [-1, 1]) poly(c, at([32 + q * 13, -36], [32 + q * 12, -60], [32 + q * 1, -46])); disk(c, x + 32 * s, y - 38 * s, 15 * s, 13 * s); for (const q of [-6, 7]) disk(GOLD, x + (33 + q) * s, y - 39 * s, 4 * s); disk(PINK, x + 34 * s, y - 32 * s, 2.5 * s); };
    for (const [x, q, s, c] of [[90, 64, 1, NIGHT], [290, 0, 1.1, '#f0a04a'], [720, 0, 1.15, NIGHT], [880, 64, 1, CREAM]]) pet(x, line(x + q * 5) + q, s, c);
  },
};
