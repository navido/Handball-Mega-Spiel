// Braunschweig: the Narrenkappe. The stadium IS the cap of Till Eulenspiegel, the joker: a band of cloth with a zigzag collar,
// and above it thick soft horns in diamonds of blue and yellow that hang over to all sides, each with a golden bell at its tip.
// Two horns, then three and an owl (Eulenspiegel = owl and mirror), then five, and the stick of the jester. Inside two horns hang down in the corners beside the goal.
import { arcade, blob, block, brush, disc, face, gabled, gableRoof, hill, loft, onWall, path, put, ringOf, road, spread, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1f4fd0', YELLOW = '#ffd23f', GOLD = '#f5b21c', RUST = '#a86a10', RED = '#e0343c', WHITE = '#ffffff', INK = '#251f33', LIT = '#fff0a8', SKIN = '#f6c9a0', BROWN = '#8a5a34', CREAM = '#fff0d2';
const BRONZE = '#4c5a46', SHADOW = '#333f33', STONE = '#d8c6a0', WALL = '#c4a982', ROOF = '#9c4a38', DEEP = '#2b3a5c', SAND = '#ecd9ae', SKY = '#3468ee';

// Cloth of diamonds. rings = functions j => [point, normal] with j = 0 .. 2n around it, paint(row, i) = colour of a diamond
const cloth = (b, rings, n, paint) => rings.forEach((_, k) => {
  const at = (r, j) => rings[r]((j + 2 * n) % (2 * n));
  for (let i = 0; i < n; i++) for (const r of [k - 1, k + 1]) if (rings[r]) {
    const j = 2 * i + k % 2, c = paint(k, i), q = c === LIT && b[1] ? b[1] : b[0], t = [at(k, j), at(k, j + 2), at(r, j + 1)];
    face(q, t.map((v) => v[0]), t[2][1], c); q.n.splice(-9, 9, ...t.flatMap((v) => v[1]));
  }
});
// a golden bell with its slit, r = radius
const bell = (b, [x, y, z], r) => {
  b.ball(r, { color: GOLD, at: [x, y, z] }, 14, 10); loft(b, [[-0.12 * r, r, r, RUST], [0, r * 1.12, r * 1.12, YELLOW], [0.12 * r, r, r]], { seg: 14, at: [x, y, z] });
  for (const t of [0, PI / 2]) b.box(r * 1.84, r * 0.5, r * 0.2, { color: INK, at: [x, y - r * 0.5, z], rot: [0, t, 0] });
};
// A horn of the cap: it grows at [x, z] into the direction a. p = four points [metres out, height] of its curve, r0 and r1 = thick and thin end, R = the bell
const horn = (b, [x, z], a, p, r0, r1, R, paint, n = 10, rows = 16) => {
  const c = Math.cos(a), s = Math.sin(a), on = (t, i) => [1, 3, 3, 1].reduce((sum, q, k) => sum + q * (1 - t) ** (3 - k) * t ** k * p[k][i], 0);
  cloth([b], Array.from({ length: rows + 1 }, (_, k) => {
    const t = k / rows, d = on(t, 0), y = on(t, 1), [u, v] = [0, 1].map((i) => on(t + 0.01, i) - on(t - 0.01, i)), l = Math.hypot(u, v), r = r0 + (r1 - r0) * t ** 0.8;
    return (j) => { const q = j / n * PI, e = Math.cos(q), f = Math.sin(q), N = [-v / l * e * c - s * f, u / l * e, -v / l * e * s + c * f]; return [[x + d * c + N[0] * r, y + N[1] * r, z + d * s + N[2] * r], N]; };
  }), n, paint);
  const [d, y] = p[3]; bell(b, [x + d * c, y - R * 0.8, z + d * s], R);
};
// cloth 0 = yellow with blue diamonds, 1 = blue with yellow ones, 2 = red
const suit = (k) => (row) => [[YELLOW, '#ffe27c', BLUE], [BLUE, SKY, YELLOW], [RED, '#ee5a5a', YELLOW]][k][row % 4 === 2 ? 2 : row % 2];
// points of cloth that hang at a wall, with small bells. n = number, h = length
const zigzag = (b, wall, y, n, h, d, r = 0) => onWall(b, wall, (q, l) => { for (let i = 0; i < n; i++) { const u = i * l / n, w = l / n; face(q, [[u, y, d], [u + w, y, d], [u + w / 2, y - h, d]], [0, 0, 1], i % 2 ? YELLOW : RED); if (r) q.ball(r, { color: GOLD, at: [u + w / 2, y - h, d] }, 6, 4); } });
// the head of Till with his cap, 1 = its radius, looks to +z
const till = (b) => {
  blob(b, [0, 0, 0], [0.9, 1, 0.9], SKIN); b.ball(0.16, { color: '#ee9a80', at: [0, -0.02, 0.92] }, 8, 6);
  for (const s of [-1, 1]) { b.ball(0.13, { color: INK, at: [s * 0.34, 0.2, 0.82] }, 8, 6); horn(b, [0, 0], s > 0 ? 0 : PI, [[-0.3, 0.5], [0.3, 2.1], [1.7, 2], [1.75, 0.5]], 0.95, 0.15, 0.3, suit(+(s > 0)), 7, 8); }
  tube(b, [[-0.36, -0.34, 0.77], [0, -0.52, 0.8], [0.36, -0.34, 0.77]], 0.06, INK);
  loft(b, [[-1.4, 1.6, 1.6, RED], [-0.7, 0.6, 0.6]], { seg: 12 });
};

export default {
  id: 'braunschweig',
  name: { de: 'Narrenkappe', en: 'Jester\'s Cap' }, hello: { de: 'REINGELEGT!', en: 'GOT YOU!' }, colors: [BLUE, YELLOW],
  look: { out: BLUE, wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'day', weather: 'confetti' }, light: 'sunny', floor: 'warm',

  // Meadows, the ring of the river Oker, and the old town with its timbered houses
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99ca6e' : '#7cba5a');
    for (const [m, c] of [[6, SAND], [0, '#3c9ad6']]) road(ground, [[-420, -70], [60, -72], [190, -20], [460, 10]], 13 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const x of [240, -130]) hill(land, x, -290, { rx: 170, h: 24, color: '#5f9f50' });
    for (let i = 0; i < 22; i++) put(land, { at: i < 12 ? [i * 13 - 172, 0, -108 - i % 3 * 9] : [i * 11 + 12, 0, i * 5 - 176], turn: i < 12 ? 0.1 : -0.5 }, (b) => gabled(b, { w: 11, h: 9, top: 8, roof: '#b9503c', wall: [CREAM, '#f2c77a', '#e9b09a'][i % 3], beams: i % 2 ? '#5a3a28' : '', panes: DEEP }));
    spread(rnd, 40, [-190, -40, 280, 170], (x, z) => free(x, z, 22), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const rx = pick(35, 40, 44), rz = pick(25, 29.5, 34.5), cx = rx - 37, h = pick(10, 12, 14), n = pick(22, 26, 30);
    const plan = (i, m, x = rx + m, z = rz + m) => ringOf(i, { x: cx, rx: x, rz: z, e: 3 });
    for (const [m, c] of [[15, '#9ccc70'], [9, SAND]]) { const q = plan(40, m); ground.fan([cx, 0], [...q, q[0]], { color: c }); }
    // the band of the cap, and the soft cloth above it
    const ring = (k, y, up) => { const q = plan(2 * n, 0, rx * k, rz * k); return (j) => { const [x, z] = q[j], u = (x - cx) / rx, v = z / rz, l = Math.hypot(u, v, up); return [[x, y, z], [u / l, up / l, v / l]]; }; };
    cloth([shell, lamp], [0, 1, 2, 3, 4].map((i) => ring(1, i * h / 4, 0)), n, (k, i) => (k === 1 && i % 2 ? LIT : k % 2 ? SKY : k ? BLUE : RED));
    // every horn sends its colour down to the brim. A horn: direction in degrees, height, metres out, cloth
    const horns = pick([[122, 29, 30, 1], [284, 29, 28, 0]], [[118, 36, 32, 1], [236, 35, 33, 0], [354, 37, 33, 2]], [[180, 35, 36, 2], [108, 41, 36, 1], [36, 47, 37, 0], [-36, 47, 37, 1], [-108, 41, 36, 0]]), cos = (q) => Math.cos(q / 180 * PI), D = pick(7, 10, 11);
    cloth([shell], [1, 0.92, 0.78, 0.6, 0.42].map((k, i) => ring(k, h + [0, 0.25, 0.5, 0.8, 1.3][i] * D, 1)), n, (k, i) => suit(horns.reduce((a, q) => (cos(q[0] - i / n * 360) > cos(a[0] - i / n * 360) ? q : a))[3])(k));
    // the collar: a red row of points behind, one in blue and yellow in front, each with a bell
    const m = 2 * n, top = plan(m, 0.5), low = [plan(m, 1.6), plan(m, 4)];
    for (let i = 0; i < m; i++) {
      const f = i % 2, [x, z] = low[f][i], y = h * (0.3 + f * 0.12), u = (x - cx) / rx, v = z / rz, up = (k) => { const q = top[(i + k + m) % m]; return [q[0], h + 0.1 + f * 0.4, q[1]]; };
      if (x < -33 && Math.abs(z) < pick(8.5, 9.5, 11)) continue;
      for (const s of [-1, 1]) face(shell, [up(s), up(0), [x, y, z]], [u - s * v * 0.5, 0.5, v + s * u * 0.5], f ? (i % 4 > 1 ? BLUE : YELLOW) : RED);
      if (f) shell.ball(pick(0.8, 0.9, 1.1), { color: GOLD, at: [x, y, z] }, 8, 6);
    }
    // the horns: direction in degrees, height, metres out
    const r0 = pick(12.5, 16, 17), R = pick(2.9, 3.3, 3.8);
    for (const [a, y, d, k] of horns) {
      const up = (y - r0 * 0.58 - h * 0.25) / 0.75; horn(shell, [cx + cos(a) * pick(14, 9, 9), 0], a / 180 * PI, [[pick(3, 6, 8), h], [pick(5, 7, 11), up], [d, up + 2], [d, h + R * 1.9]], r0, 1.1, R, suit(k), 11, 16);
    }
    // the gate between two points of the collar
    const w = pick(8.5, 9.5, 11), g = pick(8.5, 9.5, 11.5);
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h: g, depth: 5, pier: 1 - 5.6 / w, spring: 0.25, point: true, color: YELLOW, edge: GOLD, pane: [lamp, '#ffdc8a'] });
    block(shell, -42.4, g, -w - 0.5, -33, g + 0.9, w + 0.5, RED); sign({ at: [-42.4, g + 2.6, 0], w: w * 1.7, h: 3.2, back: BLUE });
    if (size > 1) put(shell, { at: [-38, 0, rz * 0.86], turn: 0.5 - PI / 2, scale: pick(0, 5, 6.3) }, (b) => { // the owl with the mirror
      blob(b, [0, 1.1, 0], [0.85, 1.25, 0.75], BROWN, { taper: 0.15, low: -0.1 }); blob(b, [0, 0.95, 0.25], [0.6, 0.85, 0.6], CREAM);
      for (const s of [-1, 1]) { b.ball(0.36, { color: WHITE, at: [s * 0.34, 1.72, 0.5], scale: [1, 1, 0.5] }, 12, 8); b.ball(0.17, { color: INK, at: [s * 0.3, 1.7, 0.68], scale: [1, 1, 0.5] }, 8, 6); tube(b, [[s * 0.45, 1.95, 0.1], [s * 0.72, 2.6, 0.1]], [0.24, 0], BROWN); blob(b, [s * 0.85, 1.05, 0], [0.22, 0.8, 0.5], RUST, { rot: [0, 0, s * 0.2] }); }
      tube(b, [[0, 1.6, 0.6], [0, 1.35, 0.9]], [0.16, 0], GOLD);
      tube(b, [[1.3, 0, 0.5], [1.3, 1, 0.5]], 0.1, RUST); for (const [q, z, c] of [[1, 0.45, GOLD], [0.8, 0.52, '#bfe6ff']]) b.ball(0.62 * q, { color: c, at: [1.3, 1.65, z], scale: [1, 1.25, 0.15] }, 16, 10);
    });
    if (size > 2) { tube(shell, [[-40, 0, -34], [-40, 24, -34]], 0.8, [RED, YELLOW, BLUE, YELLOW]); put(shell, { at: [-40, 27, -34], turn: 0.4 - PI / 2, scale: 3.4 }, till); }
  },

  landmark: {
    name: { de: 'Burg Dankwarderode und Löwe', en: 'Castle and Brunswick Lion' }, at: [97, -125], turn: -0.3, scale: 1.1,
    build({ land }) { // it looks to +z, like everything in a landmark
      const panes = (x, z, o) => windows(land, [[-x, z], [x, z]], { round: true, color: DEEP, frame: [land, CREAM], ...o });
      block(land, -33, -0.5, -22, 33, 0.3, 24, '#b8ab94');
      // the long hall: small round windows below, groups of large ones above, a gable in the middle
      block(land, -31, 0, -18, 31, 19, -3, WALL); gableRoof(land, [-31, -18, 31, -3], { y: 19, h: 12, color: ROOF, ends: WALL, rim: STONE });
      panes(30, -3, { n: 20, y: 10.5, w: 1.9, h: 6 }); panes(30, -3, { n: 10, h: 3 });
      block(land, -7, 0, -10, 7, 20, -1, STONE); gableRoof(land, [-7, -10, 7, -1], { y: 20, h: 8, axis: 'z', color: ROOF, ends: STONE }); panes(7, -1, { n: 3, y: 11, w: 2.6, h: 7 });
      // the lion of bronze on his high stone
      for (const [y0, y1, x, z, c] of [[0, 2, 9, 6, STONE], [2, 15, 6.6, 3.8, '#e6d8b6'], [15, 17, 8.6, 5, STONE]]) block(land, -x, y0, 12 - z, x, y1, 12 + z, c);
      put(land, { at: [0.5, 17, 12], scale: 8.6 }, (b) => {
        const fur = (at, half, o) => blob(b, at, half, BRONZE, o);
        fur([0.1, 1.3, 0], [0.98, 0.4, 0.36], { e: 2.5 }); fur([-0.62, 1.42, 0], [0.5, 0.56, 0.44]);
        for (const s of [-1, 1]) {
          for (const [x, k] of [[-0.72, 0], [0.78, 1]]) { tube(b, [[x, 1.3, s * 0.24], [x + k * 0.18, 0.65, s * 0.26], [x + k * 0.05, 0.1, s * 0.26]], [0.25, 0.15, 0.14], BRONZE); fur([x - 0.1, 0.1, s * 0.26], [0.27, 0.12, 0.17], { seg: 10, rows: 6 }); }
          for (let i = 0; i < 4; i++) tube(b, [[i * 0.2 - 0.05, 1.58, s * 0.3], [i * 0.2 + 0.02, 1.3, s * 0.375], [i * 0.2 - 0.05, 1.05, s * 0.32]], 0.03, SHADOW, { seg: 4 });
          b.ball(0.07, { color: '#e8d48a', at: [-1.36, 2.3, s * 0.2] }, 6, 4); fur([-1, 2.52, s * 0.25], [0.1, 0.14, 0.08], { seg: 8, rows: 6 });
        }
        tube(b, [[-0.6, 1.5, 0], [-1, 2.1, 0]], [0.5, 0.36], BRONZE); fur([-1.14, 2.2, 0], [0.36, 0.34, 0.32]);
        fur([-1.5, 2.22, 0], [0.28, 0.14, 0.2]); fur([-1.4, 1.9, 0], [0.26, 0.08, 0.17], { rot: [0, 0, 0.35] }); blob(b, [-1.36, 2.05, 0], [0.24, 0.13, 0.15], '#7a2c24');
        for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const a = (i + k / 2) / 9 * 2 * PI, x = k * 0.17 - 1.05, y = 2.16 - k * 0.2, r = 0.34 + k * 0.045, c = Math.cos(a), s = Math.sin(a); tube(b, [[x + c * r * 0.5, y + c * r * 0.9, s * r], [x + 0.22 + c * r * 0.7, y - 0.12 + c * r * 1.15, s * r * 1.25]], [0.13, 0], k % 2 ? BRONZE : SHADOW, { seg: 5 }); }
        tube(b, [[1, 1.45, 0], [1.3, 1.5, 0], [1.42, 1, 0], [1.34, 0.5, 0], [1.5, 0.25, 0]], 0.08, BRONZE); blob(b, [1.5, 0.28, 0], [0.16, 0.24, 0.13], SHADOW, { seg: 8, rows: 6 });
      });
    },
  },

  // Seats in diamonds like the cloth. In the corners beside the goal two horns of the cap hang down with their bells
  stands({ tier, pick, size, rail, niche, solid, H }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: '#3a60c0', edge: '#ffe9a0', corner: false, paint: (u, row) => (Math.abs((u + 48) % 6 - 3) + Math.abs(row % 6 - 2.5) * 0.9 < 2.3 ? YELLOW : BLUE) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0, 1.5, GOLD, { gaps: true, sides: all });
    const m = pick(2.2, 3.5, 5.5), R = pick(1.4, 1.8, 2.3);
    niche(solid, (b, q) => {
      loft(b, [[0, 1.5, 1.5, RED], [0.5, 1.5, 1.5, YELLOW], [0.5, 0, 0]].map(([y, r, s, c]) => [y, r * R, s * R, c]), { seg: 16 });
      horn(b, [0, 0], PI / 2, [[-m * 0.7, H * 0.45], [-m * 0.7, H * 1.06], [0.6, H * 1.02], [0.2, R * 2.5]], pick(1.6, 2.3, 3.2), 0.9, R, suit(+(q > 0)), 8, 18);
    }, { m });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rail(d, y + 0.9, GOLD, { sides });
    for (const a of [-1, 1]) zigzag(solid, [20.5, -20.5].map((x) => [4.5 + a * x, a * (15.1 + d)]), y - 0.8, 20, 1.5, 0.15, 0.25);
  },

  // Walls of blue cloth with a collar of points and bells. The roof: panels that meet in a golden ring
  room(r) {
    const { pick, X, Z, H, walls, beams, lamps } = r, C = pick(4, 8, 12), low = pick(1.2, 4.9, 5), pts = r.cut(C, { color: '#3a62cc' }), P = pick(5.6, 6.6, 8);
    pts.slice(1).forEach((e, i) => {
      const wall = [pts[i], e], l = Math.hypot(e[0] - pts[i][0], e[1] - pts[i][1]), n = Math.max(1, Math.round(l / 5));
      onWall(walls, wall, (b) => { for (let k = 0; k < n; k++) for (const y of [P / 2, P * 1.5]) { const u = (k + 0.5) * l / n, w = l / n / 2; face(b, [[u - w, y, 0.05], [u, y - P / 2, 0.05], [u + w, y, 0.05], [u, y + P / 2, 0.05]], [0, 0, 1], '#4b78e2'); } });
      zigzag(walls, wall, H, n * 2, pick(2, 2.6, 3.4), 0.3, 0.3);
    });
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + pick(6.6, 7.4, 9), frame: GOLD, out: 0.7 });
    const n = pick(20, 28, 36), x = (X - 45) / 2, out = ringOf(n, { x, rx: X - x + 1, rz: Z + 1, e: 12 }), ring = ringOf(n, { x: 2, rx: 5 }), up = (p, y) => [p[0], H + y, p[1]];
    out.forEach((p, i) => { const k = (i + 1) % n, f = i % 2, q = ring[i]; face(f ? lamps : beams, [up(p, -0.2), up(out[k], -0.2), up(ring[k], 5), up(q, 5)], [0, -1, 0], f ? '#f0b838' : SKY); if (f) lamps.ball(0.9, { color: LIT, at: [(p[0] + q[0]) / 2, H + 1.7, (p[1] + q[1]) / 2] }, 6, 4); });
    path(lamps, ring.map((q) => up(q, 4.8)), 0.8, LIT, true); face(beams, ring.map((q) => up(q, 4.9)), [0, -1, 0], RED);
  },

  // Till walks on a rope above the city, and the lion looks up
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f8fe0', '#d8f2ff'); for (const x of [190, 740]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 46, q ? 13 : 20);
    for (let i = 0; i < 24; i++) { const x = i * 46 - 20, y = 168 + i * 37 % 4 * 8; box([CREAM, '#f2c77a', '#e9b09a'][i % 3], x, y, 44, 90); poly('#b9503c', [[x - 4, y], [x + 22, y - 30], [x + 48, y]]); for (const u of [8, 26]) box(DEEP, x + u, y + 7, 10, 12); }
    // two towers hold the rope
    for (const x of [60, 920]) { box(WALL, x - 24, 84, 48, 180); poly('#4f8a78', [[x - 30, 86], [x, 28], [x + 30, 86]]); for (const q of [-16, 6]) box(DEEP, x + q, 100, 10, 24); }
    poly(INK, [[84, 92], [300, 108], [700, 108], [896, 92]], 3);
    // the castle and the lion
    box(WALL, 380, 150, 264, 110); poly(ROOF, [[370, 152], [396, 118], [628, 118], [654, 152]]); for (let i = 0; i < 13; i++) { const x = 392 + i * 20; box(DEEP, x - 5, 166, 10, 22); disk(DEEP, x, 166, 5); }
    box('#86bd5e', 0, 232, w, 30); box('#e6d8b6', 476, 206, 84, 50); box(STONE, 468, 198, 100, 10);
    for (const x of [488, 496, 534, 544]) poly(BRONZE, [[x, 176], [x, 194]], 8); disk(BRONZE, 516, 170, 36, 13); disk(SHADOW, 490, 156, 19, 23); disk(BRONZE, 480, 146, 13); poly(BRONZE, [[474, 142], [460, 138]], 9); poly(BRONZE, [[474, 152], [463, 154]], 6); poly(BRONZE, [[550, 168], [562, 172], [560, 192]], 5);
    // Till with his long pole
    const x = 400; for (const q of [-1, 1]) { const c = q > 0 ? BLUE : YELLOW, e = q > 0 ? YELLOW : BLUE; poly(c, [[x + q * 3, 78], [x + q * 9, 92], [x + q * 9, 105]], 9); box(e, x - 10 + (q > 0) * 10, 50, 10, 30); poly(c, [[x + q * 8, 54], [x + q * 24, 66]], 7); poly(c, [[x + q * 4, 24], [x + q * 18, 8], [x + q * 30, 26]], 9); disk(GOLD, x + q * 31, 32, 5); }
    poly(BROWN, [[x - 105, 74], [x, 66], [x + 105, 74]], 4); disk(SKIN, x, 36, 14); disk(INK, x - 5, 34, 2.2); disk(INK, x + 5, 34, 2.2); poly(INK, [[x - 5, 41], [x, 44], [x + 5, 41]], 2);
  },
};
