// Zagreb: the Kragen-Arena. "Krawatte" comes from "Croat", so the stadium is the collar of a huge shirt that lies on the meadow, freshly ironed.
// The white collar stands around the hall and ends in two long points. Between them the knot of the largest necktie in the world bulges out: the door is in the tie,
// and the tie goes on as the way of the fans. The wind blows its second end over the shoulder, along the long side, so the tie is seen from everywhere.
// The roof is the striped cloth of the shirt. A brown tabby cat with a tie of his own sits on it.
// The landmark is the Lotrscak Tower on the edge of the upper town, with the smoke of the noon cannon and the little blue cable car.
import { beam, blob, block, brush, copies, disc, extrude, gabled, hill, loft, onWall, path, post, put, quad, ringOf, sidesOf, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, { sin, cos, abs, max, min, sign } = Math;
const BLUE = '#1a5fc8', NAVY = '#163a7c', RED = '#d8303c', WHITE = '#ffffff', PALE = '#a9c8ee', SKY = '#dce9fa', PEARL = '#fff1cf', GOLD = '#f4bf45', INK = '#26304a';
const GREY = '#b57a48', DARK = '#7a4a2e', PINK = '#f28fa0', GREEN = '#4f9a48', LEAF = '#63ad52', ROOF = '#b9503c', CREAM = '#f7f0e0', STONE = '#b8ab94';
// Patterns of ties
const SILK = [BLUE, BLUE, BLUE, WHITE, BLUE, BLUE, BLUE, RED], THICK = SILK.flatMap((c) => [c, c]), TIES = [SILK, [RED, RED, GOLD], ['#2f9a5c', '#2f9a5c', WHITE], [GOLD, GOLD, NAVY], ['#8a4fc0', '#8a4fc0', PINK], [WHITE, RED, WHITE, BLUE]];

// Cloth with slanting stripes: fn(t, s) -> [x, y, z], t = -1..1 across, s = 0..1 along. n stripes, k = how much they slant, m = pieces across
const cloth = (b, fn, n, cols, k = 3, m = 2) => {
  const at = (i, j) => max(0, min(1, (j + k * i / m) / n)), P = (i, j) => fn(i / m * 2 - 1, at(i, j));
  for (let j = -k; j < n; j++) for (let i = 0; i < m; i++) if (at(i + 1, j + 1) > 0 && at(i, j) < 1) quad(b, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), cols[(j + k) % cols.length]);
};
// A necktie that hangs down from the origin, w = half width, l = length
const wide = (s) => (s < 0.82 ? 0.42 + 0.7 * s : (1 - s) * 5.5);
const necktie = (b, w, l, cols, z = () => 0) => { cloth(b, (t, s) => [t * w * wide(s), -l * s, z(s)], 14, cols); extrude(b, [[-w * 0.6, w], [w * 0.6, w], [w * 0.36, -w * 0.3], [-w * 0.36, -w * 0.3]], { from: -0.1, to: w * 0.4, color: cols[0] }); };
// A pearl button, looks to +z
const button = (b, r, c = PEARL, n = 18) => { for (const q of [1, 0.66]) extrude(b, ringOf(n, { rx: r * q }), { to: r * (0.5 - q * 0.3), color: c, edge: STONE }); for (const x of [-0.24, 0.24]) for (const y of [-0.24, 0.24]) extrude(b, ringOf(6, { x: x * r, z: y * r, rx: r * 0.13 }), { to: r * 0.34, color: NAVY }); };

// The tomcat, 10 units high, sits and looks to +z. up = he holds a tie over his head, like a fan with his scarf
const cat = (b, up) => {
  const egg = (c, x, y, z, half, seg = 12, o) => blob(b, [x, y, z], half, c, { seg, rows: seg * 0.7 | 0, ...o });
  egg(GREY, 0, 3, 0, [2.7, 3.5, 2.3], 18, { taper: 0.22 }); egg(GREY, 0, 7.1, 0.3, [2.7, 2.1, 2.1], 20, { e: 2.3 });
  tube(b, [[0.5, 0.9, -1.8], [3, 0.7, -2], [4.3, 1.3, -0.6], [4.5, 3, 0], [3.9, 4.3, 0]], 0.55, [GREY, DARK]);
  for (const x of [-0.8, 0, 0.8]) egg(DARK, x, 8.8 - abs(x) * 0.25, 1.35, [0.2, 0.55, 0.45], 7);
  for (const s of [-1, 1]) {
    for (const [q, z, c] of [[1, 0, s > 0 ? DARK : GREY], [0.6, 0.12, PINK]]) extrude(b, [[-0.9, -1], [0.9, -1], [0.35, 1.3]].map(([x, y]) => [s * (1.55 + x * q), 9.1 + y * q]), { from: z - 0.3, to: z + 0.3, color: c });
    egg(INK, s * 1.1, 7.4, 2.15, [0.36, 0.5, 0.25], 10); egg(WHITE, s * 1.1 + 0.12, 7.6, 2.37, [0.12, 0.14, 0.08], 6);
    egg(CREAM, s * 0.55, 6.3, 2.1, [0.75, 0.6, 0.6]);
    for (const y of [-0.3, 0.25]) beam(b, [s * 1.2, 6.4, 2.4], [s * 3.5, 6.4 + y * 1.7, 2], 0.09, WHITE);
    tube(b, up ? [[s * 1.7, 4.8, 0.4], [s * 3.3, 6.6, 0.9], [s * 3.7, 10.4, 1]] : [[s * 1.6, 4.6, 0.8], [s * 1.7, 2.5, 1.9], [s * 1.2, 0.7, 2.2]], 0.72, GREY); if (up) egg(GREY, s * 3.7, 10.7, 1.1, 0.85); egg(GREY, s * 1.2, 0.6, 2.5, [0.95, 0.65, 1.2]);
  }
  egg(DARK, 1.25, 7.5, 1.45, [1.05, 1.15, 0.75]); egg(PINK, 0, 6.75, 2.65, [0.34, 0.24, 0.2], 8); put(b, { at: [0, 4.3, 2.5] }, (q) => necktie(q, 1, 3.4, TIES[3], (s) => sin(s * 2.6) * 0.3));
  if (up) cloth(b, (t, s) => [6.4 - 12.8 * s, 11 + t * 1.5 * wide(s), 1.6 + cos(s * 9) * 0.3], 20, SILK, 3);
};

// The collar: a round plan, a = angle from the front over the long side to the back, m = metres outwards
const E = 2.6, pow = (v) => sign(v) * abs(v) ** (2 / E), plan = (a, m) => [7 - pow(cos(a)) * (43 + m), pow(sin(a)) * (34 + m)], topAt = (a) => 25 - cos(a) * 3;
// One half of the folded collar: u = 0 at the front edge .. 1 at the back, v = 0 at the fold .. 1 at the lower edge, o = metres in front of it
const leaf = (q) => (u, v, o = 0) => { const m = 0.6 + min(1, v * 7) ** 0.5 * 1.4 + v * 4 + o + 7 * v * max(0, 1 - u * 6), a0 = Math.asin(((7 + 17 * v) / (34 + m)) ** (E / 2)), a = a0 + (PI - a0) * u, [x, z] = plan(a, m), y = topAt(a); return [x, y - (y - 1.2 - 13 * u ** 0.6) * v, q * z]; };
export default {
  id: 'zagreb',
  name: { de: 'Kragen-Arena', en: 'Collar Arena' }, hello: { de: 'BOK! MIAU!', en: 'BOK! MEOW!' }, colors: [BLUE, WHITE],
  look: { out: '#2560b8', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'day', low: '#a8d4f6' }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 43, z: 33, h: 19 }),

  // The shirt lies on a meadow below the long green mountain of Zagreb. Ties hang on a clothes line
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86bd5e'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#95c96a' : LEAF);
    const half = [[60, 0], [54, 50], [14, 112], [-26, 100], [-20, 66], [-148, 66]]; extrude(ground, [...half, ...half.slice(1).reverse().map(([x, z]) => [x, -z])], { axis: 'y', to: 0, color: PALE });
    for (let z = 4; z < 66; z += 8) for (const q of [-1, 1]) ground.line([[-148, z * q], [max(20, 58 - z * 0.7), z * q]], 3.4, { color: WHITE });
    cloth(ground, (t, s) => [-41 - 97 * s, 0, t * (s < 0.86 ? 10 + 5 * s : (1 - s) * 100)], 40, SILK, 5);
    for (const [x, h] of [[300, 40], [120, 56], [-60, 48], [-240, 36]]) hill(land, x, -330, { rx: 150, h, color: GREEN, cap: '#3f7f4c' });
    // the clothes line
    for (let i = 0; i < 4; i++) { const x = i * 32 - 52; post(land, x, 0, 72, 0.5, 15, CREAM, 0.4); if (i < 3) { path(land, [[x, 14.6, 72], [x + 16, 13.6, 72], [x + 32, 14.6, 72]], 0.22, INK); for (let k = 0; k < 3; k++) put(land, { at: [x + 7 + k * 9, 12.6, 72], turn: rnd(-0.3, 0.3) }, (b) => { necktie(b, 2.5, 11, TIES[(i * 3 + k) % 6]); block(b, -0.3, 1, 0, 0.3, 3, 1.2, ROOF); }); } }
    copies(land, [[-150, -120], [-134, -128], [-118, -118], [-100, -126], [-84, -120]].map(([x, z]) => ({ at: [x, 0, z], turn: rnd(-0.3, 0.3) })), (b) => gabled(b, { w: 12, h: 8, top: 6, wall: '#fbe6b4', roof: ROOF }));
    spread(rnd, 44, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 92, z + 150) > 62 && !(x < 70 && abs(z) < 122) && !(x < -70 && z < -100), (x, z) => tree(land, x, z, rnd(1.5, 2.4), [GREEN, LEAF]));
  },

  house({ shell, lamp, sign: write }) {
    // the shirt below the collar with its buttons, which are windows
    cloth(shell, (t, s) => { const [x, z] = plan(s * PI * 2, 0); return [x, t < 0 ? -0.5 : topAt(s * PI * 2), z]; }, 112, [WHITE, '#86b4ec'], 0, 1);
    sidesOf(ringOf(24, { x: 7, rx: 43.3, rz: 34.3, e: E })).forEach((w, i) => { if (w[0][0] > -30 || abs(w[0][1] + w[1][1]) > 40) onWall([shell, lamp], w, ([b, l], n) => { put(b, { at: [n / 2, 5.2, -0.3] }, (c) => extrude(c, ringOf(18, { rx: 3.3 }), { to: 0.6, color: BLUE })); put(l, { at: [n / 2, 5.2, 0.3] }, (c) => button(c, 2.7)); }); });
    // the collar, its piping and its seam
    for (const q of [-1, 1]) {
      const f = leaf(q); cloth(shell, (t, s) => f(s, t / 2 + 0.5), 44, [WHITE], 0, 12);
      tube(shell, Array.from({ length: 49 }, (_, i) => (i < 9 ? f(0, i / 8) : f((i - 8) / 40, 1))), 0.42, BLUE, { seg: 7 });
      for (let i = 0; i < 50; i++) beam(shell, f(0.03 + i * 0.0194, 0.9, 0.1), f(0.042 + i * 0.0194, 0.9, 0.1), 0.42, BLUE); for (let i = 1; i < 11; i++) beam(shell, f(0.03, i * 0.08, 0.1), f(0.03, i * 0.08 + 0.045, 0.1), 0.42, BLUE);
      put(shell, { at: f(0.075, 0.8, 0), turn: -PI / 2 + q * 0.25, rot: [-0.2, 0, 0] }, (b) => button(b, 1.7));
    }
    // the roof: a soft pillow in the striped cloth of the shirt
    cloth(shell, (t, s) => { const z = s * 2 - 1, e = (1 - abs(z) ** E) ** (1 / E), x = t * 42 * e; return [x + 7, 23 + x * 0.065 + 5 * max(0, 1 - abs(x / 42) ** E - abs(z) ** E) ** (1 / E), z * 33.5]; }, 30, [WHITE, '#86b4ec'], 0, 14);
    put(shell, { at: [24, 27.5, 2], turn: -0.3, scale: 1.75 }, (b) => cat(b));
    // the tie: a fat knot, the blade with the door, a golden clip with the name, and the second end in the wind over the shoulder
    cloth(shell, (t, s) => { const r = (1 - (s * 2 - 1) ** 4) ** 0.5; return [-38 - cos(t * 1.8) * 10.5 * r, 26 - s * 12, sin(t * 1.8) * (9.5 - 4 * s) * r]; }, 10, SILK, 3, 10);
    cloth(shell, (t, s) => [-40 - 3 * sin(s * 3), 15.5 * (1 - s), t * (4.6 + 7.4 * s)], 8, SILK, 3, 6);
    const f = leaf(1); cloth(shell, (t, s) => f(s * 0.56, 0.47 - 0.07 * sin(s * 9) + t * 0.36 * wide(s), 1 + sin(s * 14) * 0.7), 44, THICK, 6, 6);
    for (const [q, m, c] of [[shell, 0.8, GOLD], [lamp, 0, '#ffe08a']]) windows(q, [[m / 4 - 43.4, -5], [m / 4 - 43.4, 5]], { n: 1, y: 0, w: 6.8 + m * 2, h: 8 + m, round: true, color: c });
    block(shell, -44.8, 10.2, -10.5, -41, 13.8, 10.5, GOLD); write({ at: [-45, 12, 0], w: 20, h: 2.9, back: NAVY });
  },

  landmark: {
    name: { de: 'Lotrščak-Turm', en: 'Lotrščak Tower' }, at: [92, -150], turn: -0.35,
    build({ land, rnd }) {
      // the edge of the upper town
      loft(land, [[-0.5, 50, 36, GREEN], [7, 44, 29, LEAF], [13, 38, 22, LEAF], [13, 0, 0]], { seg: 24, e: 2.6 });
      tower(land, { at: [0, 4], y: 12.5, parts: [[2, 6.6, STONE], [21, 6, CREAM, 5.8], [0.8, 6.5, STONE]] });
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 8; i++) { const w = i % 2 ? 1.1 : 1.7; land.box(w * 2, 1.9, w * 2, { color: STONE, at: [x * (6.15 - w), 15.6 + i * 2.45, 4 + z * (6.15 - w)] }); }
      tower(land, { at: [0, 4], y: 36.3, parts: [[5, 7.2, ROOF, 2.9], [0.6, 3.3, CREAM], [3.8, 2.5, CREAM], [0.3, 2.9, STONE]], roof: { h: 4.6, color: ROOF } });
      for (const a of [-PI / 2, 0]) put(land, { at: [0, 0, 4], turn: a }, (b) => { const w = [[-5, 6.1], [5, 6.1]]; windows(b, w, { n: 2, rows: 3, y: 17, w: 1.5, h: 2.6, gap: 5, color: INK, show: (i, k) => k < 2 || a }); windows(b, w, { n: 3, y: 29.5, w: 1.8, h: 3.6, round: true, color: INK }); windows(b, [[-2.5, 2.5], [2.5, 2.5]], { n: 3, y: 42.6, w: 1.1, h: 2.3, color: INK }); });
      // the noon cannon
      tube(land, [[0, 31, 9], [0, 31.3, 12.4]], 0.6, INK); for (const [x, y, z, r] of [[0.5, 31.6, 14, 1.7], [2.6, 33, 16, 2.4], [6, 35.5, 17.6, 3.2]]) land.ball(r, { color: WHITE, at: [x, y, z] }, 10, 7);
      // the cable car
      for (const [x, y, z] of [[14.4, 7, 34.8], [19.6, 12.8, 24.7]]) {
        for (const q of [-1, 1]) beam(land, [x + q, 0.4, 42], [x + q, 14, 18], 0.4, DARK); beam(land, [x, 0.5, 42], [x, 13.3, 18], 2.6, STONE);
        for (const i of [-1, 0, 1]) for (const [w, h, d, c, u] of [[3.8, 4, 2.7, BLUE, 0], [3.9, 1.4, 1.9, SKY, 0.6], [3, 1.4, 2.9, SKY, 0.6], [4, 0.4, 3, WHITE, 2]]) land.box(w, h, d, { color: c, at: [x, y + i * 1.5 + u, z - i * 2.6] });
      }
      for (const [x, y, z, c, s] of [[17, 13, 13, '#f4cf74', 1], [17, 0, 46, '#f4cf74', 0.7], [-15, 13, 6, '#f2b98c', 1], [-26, 12.6, 4, '#fbe6b4', 1.1], [29, 12.6, 5, '#e8e0cc', 1]]) put(land, { at: [x, y, z], scale: s }, (b) => gabled(b, { w: 10, h: 8, d: 9, top: 5, wall: c, roof: ROOF, panes: INK }));
      spread(rnd, 20, [-46, -30, 46, 34], (x, z) => { const d = (abs(x) / 50) ** 2.6 + (abs(z) / 36) ** 2.6; return d > 0.45 && d < 0.85 && abs(x - 17) > 8; }, (x, z) => tree(land, x, z, 1.1, [GREEN, LEAF], undefined, 5));
    },
  },

  // Blue seats with slanting stripes of white and red, like a tie. The front edge is a seam with buttons
  stands({ tier, rail, ribbon, along, free, box, solid, niche }) {
    const sides = ['left', 'right'], paint = (u, row, side) => { const m = (u * (side === 'left' ? -1 : 1) + row * 1.3 + 60) % 11; return m < 2.2 ? WHITE : m > 6 && m < 7.1 ? RED : BLUE; }, o = { run: 1, paint, color: ['#b9cdea', '#cbdaf0'], edge: WHITE, corner: false };
    const low = tier({ ...o, rows: 6, rise: 0.58 });
    along(0, 1.5, (u, side) => free(u, side, 1.1) && box(side, u - 0.45, u + 0.45, 0.2, 0.42, 0.02, 0.12, BLUE));
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, space: 1.05, rise: 0.72, sides, float: 1 }); rail(d - 0.1, y + 0.7, BLUE, { sides, t: 0.2 }); ribbon(d - 0.1, y - 0.75, 0.3, [PEARL, NAVY], { sides, len: 1.1 });
    niche(solid, (b) => { loft(b, [[0, 4.6, 4.6, BLUE], [0.9, 4.9, 4.9, WHITE], [1.3, 0, 0]], { seg: 20 }); put(b, { at: [0, 1.2, 0], scale: 0.98 }, (q) => cat(q, 1)); });
  },

  // The inside of the shirt: striped cloth, a rack of ties, soft lengths of cloth under the roof and lamps that are buttons
  room(r) {
    const { X, Z, H, walls, lamps } = r, C = 11, p = r.cut(C, { color: '#eef4fc' });
    for (let i = 0; i < 5; i++) onWall(walls, [p[i], p[i + 1]], (b, l) => { const n = Math.round(l / 2.6); for (let k = 0; k < n; k++) { const u = (k + 0.25) * l / n; quad(b, [u, 0, 0.05], [u + 1.2, 0, 0.05], [u + 1.2, H, 0.05], [u, H, 0.05], PALE); } });
    r.band(H - 0.6, 1.2, BLUE, { t: 0.4 }); r.mural({ from: C + 1, to: 2 * Z - C - 1, y0: 5, y1: 14.2, frame: BLUE, out: 0.5 });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 7; k++) { const t = C + 4 + k * 6.5; put(b, { at: [s === 'left' ? l - t : t, H - 2.4, 0.5] }, (q) => necktie(q, 1.7, 7.4, TIES[k % 6])); } });
    const up = (u, v) => sin(v * PI) * 4 - abs(sin(u * 7 * PI)) * 1.3 + 1.3; for (const k of [1, 3, 5]) cloth(lamps, (t, s) => [(k + s) / 7 * (X + 45) - 45, H - 0.15 + up((k + s) / 7, t / 2 + 0.5), t * Z], 4, [WHITE], 0, 10);
    r.shell(up, { nx: 28, nz: 10, color: (i) => [BLUE, WHITE, RED, WHITE][(i >> 2) % 4], end: '#dce9fa' });
    for (let x = -24; x < X - 4; x += 12) for (const z of [-15, 0, 15]) put(lamps, { at: [x, H + (z ? 0.3 : 1.5), z], rot: [PI / 2, 0, 0] }, (b) => button(b, 2, PEARL, 14));
  },

  // The upper town: cats on the roofs, ties on a line, the tower in the middle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f86e0', '#d4f0ff'); disk(GOLD, 940, 44, 24); for (const [x, y] of [[110, 40], [370, 32], [690, 36]]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, y, q ? 16 : 25, q ? 11 : 17);
    disk(LEAF, 230, 210, 380, 90); disk(GREEN, 840, 214, 360, 96);
    for (let i = 0; i < 11; i++) { const x = i * 98 - 16, y = 176 + (i * 37 % 3) * 9; if (i === 5) continue; box(['#fbe6b4', '#f2b98c', '#e8e0cc', '#cfe0c0'][i % 4], x, y, 80, 90); poly(ROOF, [[x - 8, y], [x + 14, y - 32], [x + 66, y - 32], [x + 88, y]]); for (let k = 0; k < 3; k++) box(INK, x + 10 + k * 23, y + 16, 13, 20); }
    box(LEAF, 0, 240, w, 16);
    box(CREAM, 484, 92, 56, 152); poly(ROOF, [[474, 94], [500, 62], [524, 62], [550, 94]]); box(CREAM, 501, 42, 22, 21); box(INK, 505, 46, 5, 11); box(INK, 514, 46, 5, 11); poly(ROOF, [[496, 43], [512, 20], [528, 43]]);
    for (const y of [112, 146, 184]) for (const x of [500, 517]) box(INK, x, y, 8, 15);
    for (const [x, y, r] of [[556, 114, 7], [570, 108, 10], [588, 100, 13]]) disk(WHITE, x, y, r);
    for (const [x0, x1] of [[20, 440], [620, 1010]]) { poly(INK, [[x0, 70], [(x0 + x1) / 2, 84], [x1, 70]], 3); for (const i of [0, 2, 3, 5]) { const x = x0 + 36 + i * 68, c = TIES[i]; poly(c[0], [[x - 6, 76], [x + 6, 76], [x + 4, 86], [x + 12, 122], [x, 136], [x - 12, 122], [x - 4, 86]]); for (const y of [96, 112]) poly(c[c.length - 1], [[x - 6, y + 7], [x + 6, y]], 5); } }
    const puss = (x, y, c, d, t) => { poly(c, [[x + 14, y + 18], [x + 34, y + 14], [x + 38, y - 8]], 8); disk(c, x, y + 8, 18, 20); disk(c, x, y - 20, 19, 16); for (const s of [-1, 1]) { poly(c, [[x + s * 17, y - 20], [x + s * 15, y - 46], [x + s * 3, y - 33]]); disk(INK, x + s * 7, y - 22, 3, 4); disk(d, x + s * 7, y + 26, 7, 4); } disk(d, x, y - 12, 8, 5); disk(PINK, x, y - 15, 3, 2); poly(t, [[x - 4, y - 4], [x + 4, y - 4], [x + 6, y + 14], [x, y + 21], [x - 6, y + 14]]); };
    puss(122, 124, '#e8934a', CREAM, BLUE); puss(318, 133, '#d0a468', CREAM, RED); puss(706, 124, CREAM, WHITE, RED); puss(905, 133, '#9a6a4a', CREAM, GOLD);
  },
};
