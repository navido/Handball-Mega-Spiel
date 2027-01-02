// Aalborg: the Rutsch-Arena. "Aalglatt" = as slippery as an eel, so the stadium IS an eel that is a giant water slide.
// A round white hall nearly disappears under the eel: its head with a bathing cap looks over the gate, the body winds around the hall twice, swims an S through the pool on the roof
// and wraps its tail around the start tower. Where the body is open, children ride down on rings. Three short slides end in the pool on the long side.
// Inside an eel winks out of a tub in both corners, and slides run below a roof of blue light. The landmark is Jens Bang's stone house.
import { arcade, arcOf, beam, blob, block, brush, cone, copies, disc, extrude, fountain, gableRoof, gabled, loft, onWall, post, put, quad, ringOf, road, sidesOf, spread, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, { sin, cos, hypot, abs, min, max } = Math, RED = '#dc2636', WHITE = '#ffffff', EEL = '#35b04c', DARK = '#16804a', BELLY = '#eef59a', FIN = '#c8f070', POOL = '#2fa4e6', WATER = '#00a4f0', PALE = '#c4ebff', INK = '#1d3a3a', SUN = '#ffd23c', BRICK = '#b04030', SAND = '#f4e2b8', PANE = '#2f4f7c', ROOF = '#c8503a', TOWN = ['#f2c04c', '#fff0d8', '#d8705a'], BARS = [RED, RED, WHITE];
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

// A smooth way through points, n pieces between two of them
const way = (p, n = 5) => p.slice(1).flatMap((_, i) => list(n, (k) => { const t = k / n, [a, b, c, d] = [-1, 0, 1, 2].map((j) => p[max(0, min(p.length - 1, i + j))]); return b.map((v, j) => v + t / 2 * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])))); })).concat([p[p.length - 1]]);
// The body of an eel through points, with a light belly and a long pale fin on its back. r = a radius or one for every point
const eel = (b, p, r) => {
  const R = p.map((_, i) => r[i] ?? r); tube(b, p, R, [EEL, EEL, EEL, '#48c25a'], { seg: 10 }); tube(b, p.map(([x, y, z], i) => [x, y - R[i] * 0.2, z]), R.map((q) => q * 0.9), BELLY, { seg: 10 });
  p.slice(1).forEach((_, i) => { const at = (j, m) => [p[j][0], p[j][1] + R[j] * m, p[j][2]], f = [at(i, 0.9), at(i + 1, 0.9), at(i + 1, 1.8 - i % 2 * 0.3), at(i, 1.5 + i % 2 * 0.3)]; quad(b, ...f, FIN); quad(b, ...f.reverse(), FIN); });
};
// An open slide with water in it
const chute = (b, l, p, r, c) => {
  const at = (i, a, m = 1) => { const q = p[max(0, i - 1)], e = p[min(p.length - 1, i + 1)], x = e[0] - q[0], z = e[2] - q[2], d = r * m / hypot(x, z) * cos(a); return [p[i][0] - z * d, p[i][1] + sin(a) * r * m, p[i][2] + x * d]; };
  p.slice(1).forEach((_, i) => {
    const s = (a, e, m) => [at(i, a, m), at(i, e, m), at(i + 1, e, m), at(i + 1, a, m)];
    for (let k = 6; k < 12; k++) { const f = s(k * PI / 6, (k + 1) * PI / 6); quad(b, ...f, c); quad(b, ...f.reverse(), c); }
    quad(l, ...s(3.6, 5.82, 0.9), i % 3 ? WATER : PALE);
  });
  for (const a of [PI, 0]) tube(b, p.map((_, i) => at(i, a)), r * 0.09, c, { seg: 5 });
};
// A ring of rubber or a lifebelt, upright, looks to +z
const belt = (b, r, t, c = BARS) => tube(b, [...ringOf(12, { rx: r }), [r, 0]].map(([x, y]) => [x, y, 0]), t, c);
// A child on a ring, looks to +z, both arms up
const kid = (b, i) => {
  const skin = ['#f6c9a0', '#a86a42', '#e0a878'][i % 3]; put(b, { rot: [PI / 2, 0, 0] }, (q) => belt(q, 1, 0.36, [[RED, WHITE], SUN][i % 2])); blob(b, [0, 0.9, 0], [0.5, 0.8, 0.4], [POOL, RED, '#8a4fc0'][i % 3], { seg: 8, rows: 5 });
  for (const s of [-1, 1]) beam(b, [s * 0.35, 1.3, 0], [s * 0.95, 2.3, 0.1], 0.24, skin);
  b.ball(0.55, { color: skin, at: [0, 2, 0] }, 8, 6); b.ball(0.58, { color: ['#5a3a22', INK, '#e8b84a'][i % 3], at: [0, 2.14, -0.1] }, 8, 5);
};
// The head, looks to +z: a long snout with a smile, goggles, a bathing cap, and the two side fins that no snake has. wink = the eye that is closed
const head = (b, wink) => {
  const o = { e: 2.2, seg: 16, rows: 10 }; blob(b, [0, 0, 0], [0.58, 0.5, 1.15], EEL, o); blob(b, [0, -0.09, 0.02], [0.54, 0.46, 1.14], BELLY, o); blob(b, [0, 0.1, -0.4], [0.62, 0.52, 0.68], RED, o);
  tube(b, list(13, (i) => { const a = (i / 6 - 1) * 1.1; return [sin(a) * 0.59, -0.15 + a * a * 0.14, cos(a) * 1.17]; }), 0.035, INK);
  for (const s of [-1, 1]) {
    put(b, { at: [s * 0.45, -0.1, -0.4], turn: s * 0.6 }, (q) => extrude(q, [[0, 0.2], [0.65, 0.3], [0.55, 0.05], [0.65, -0.2], [0.4, -0.25], [0.35, -0.5], [0, -0.3]].map(([x, y]) => [x * s, y]), { to: 0.06, color: FIN }));
    b.ball(0.035, { color: INK, at: [s * 0.1, 0.12, 1.11] }, 6, 4);
    put(b, { at: [s * 0.42, 0.24, 0.52], turn: s * 0.75 }, (q) => {
      q.ball(0.19, { color: s === wink ? EEL : WHITE }, 14, 10); belt(q, 0.2, 0.05, POOL);
      if (s === wink) tube(q, arcOf([-0.15, -0.04, 0.19], [0.15, -0.04, 0.19], 0.1, 6), 0.035, INK); else { q.ball(0.13, { color: INK, at: [0, 0, 0.1] }, 10, 7); q.ball(0.045, { color: WHITE, at: [-0.05, 0.07, 0.21] }, 6, 4); }
    });
  }
};
// A start tower with red and white stripes, r = half width, h = height of its floor
const start = (b, x, z, r, h) => {
  loft(b, [...list(11, (i) => [i * h / 10, r, r, i % 2 ? WHITE : RED]), [h + 1, r * 1.65, r * 1.65, WHITE], [h + 1.5, r * 1.65, r * 1.65, WHITE], [h + 1.5, 0, 0]], { seg: 16, at: [x, 0, z] });
  for (const [u, v] of ringOf(6, { x, z, rx: r * 1.4 })) post(b, u, h, v, 0.2, 4.3, WHITE); cone(b, x, h + 4.2, z, r * 1.7, r * 1.15, RED, 16);
};
// A curved gable, w = half width at its foot, h = height
const scroll = (w, h) => { const p = [[1, 0], [1, 0.16], [0.72, 0.28], [0.68, 0.44], [0.78, 0.46], [0.56, 0.52], [0.44, 0.66], [0.42, 0.76], [0.5, 0.78], [0.28, 0.88]].map(([x, y]) => [x * w, y * h]); return [...p, [0, h], ...p.reverse().map(([x, y]) => [-x, y])]; };

export default {
  id: 'aalborg',
  name: { de: 'Rutsch-Arena', en: 'Slide Arena' }, hello: { de: 'HEJ MED DIG!', en: 'HEJ MED DIG!' }, colors: [RED, WHITE],
  look: { out: '#1f8fd0', wood: '#f0cf98', area: '#e8663f' },
  mood: { like: 'day', mist: ['#d8ecf8', 0.002, 7, 0.0003] }, light: 'sunny', floor: 'ice',
  hall: () => ({ x: 43, z: 33, h: 19 }),

  // Flat green Denmark: fields, the wide Limfjord, and the old town
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c25e'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-150, 330), rnd(24, 70), rnd(8, 18), i % 3 ? '#7ab854' : '#e8d45c');
    road(ground, [[-460, -250], [-150, -222], [60, -236], [500, -210]], 78, POOL);
    road(ground, [[-170, 0], [-40, 0]], 15, '#ecdcb4');
    const at = list(21, (i) => ({ at: i < 13 ? [i * 12 - 110, 0, -150 - i % 2 * 13] : [133 + i % 4 * 13, 0, i * 4 - 150], turn: rnd(-0.15, 0.15) }));
    for (const k of [0, 1, 2]) copies(land, at.filter((_, i) => i % 3 === k), (b) => gabled(b, { w: 10, h: 8, wall: TOWN[k], roof: ROOF }));
    spread(rnd, 46, [-190, -170, 280, 170], (x, z) => free(x, z, 20) && hypot(x - 100, z + 150) > 50 && abs(z) > 14 && at.every((h) => hypot(x - h.at[0], z - h.at[2]) > 12), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#66b052']));
  },

  house({ ground, shell, lamp, sign }) {
    const T = [48, -4], rider = (x, y, z, turn, scale, i) => put(shell, { at: [x, y, z], turn, scale }, (b) => kid(b, i));
    // the terrace and the pool on the long side
    disc(ground, 4, 2, 56, 49, '#f0dfb6'); for (const [m, c] of [[2.4, WHITE], [1.2, RED], [0, POOL]]) extrude(ground, ringOf(40, { x: -10, z: 50, rx: 32 + m, rz: 13 + m, e: 4 }), { axis: 'y', to: 0, color: c });
    // the hall, white with blue tiles, and the pool on its roof
    loft(shell, [[0, 1, POOL], [2.2, 1, WHITE], [11, 1, PALE], [12, 1, WHITE], [22, 1.03, RED], [24.4, 1.03, WHITE], [24.4, 0.97, POOL], [26.5, 0.8, '#58bdf0'], [28, 0.6, POOL], [29, 0.38, '#58bdf0'], [29.5, 0]].map(([y, k, c]) => [y, 36 * k, 30 * k, c]), { seg: 48, at: [4, 0, 0] });
    sidesOf(ringOf(24, { x: 4, rx: 36.6, rz: 30.6 })).forEach((w, i) => i !== 11 && i !== 12 && windows(lamp, w, { n: 1, y: 3, w: 4, h: 6, gap: 10, rows: 2, round: true, color: '#1f78c0', frame: [shell, RED] }));
    // the eel: [angle, height, metres away from the wall], then over the roof, then around the tower
    const p = way([...[[3.14, 19.5, 3], [2.65, 16], [2.15, 9], [1.57, 6], [1, 7], [0.4, 10], [-0.3, 12], [-1, 13], [-1.6, 15], [-2.5, 24], [-3.14, 27.6, -1], [-3.7, 25], [-4.2, 20.5], [-4.71, 18.6], [-5.2, 20], [-5.7, 24.5, 1], [-6.1, 28, -3]].map(([a, y, m = 2.9]) => [4 + cos(a) * (36 + m), y, sin(a) * (30 + m)]),
      [29, 30, -11], [15, 31.6, -19], [0, 32, -16], [-12, 31.4, -7], [-13, 31.5, 5], [-3, 32.4, 12], [8, 33, 8], [18, 33.6, 0], [30, 34, -2], ...list(9, (i) => [T[0] + cos(2.84 + i * 0.85) * 5.4, 34.2 + i * 0.95, T[1] + sin(2.84 + i * 0.85) * 5.4])]), last = p.length - 1, R = p.map((_, i) => min(3, 0.6 + (last - i) * 0.08));
    for (const [from, a, e] of [[0, 59, 73], [73, 97, 107], [107, last]]) {
      eel(shell, p.slice(from, a + 1), R.slice(from, a + 1)); if (!e) break;
      chute(shell, lamp, p.slice(a, e + 1), 3, EEL);
      for (const i of [a, e]) tube(shell, [p[i - 1], p[i], p[i + 1]].map((v) => v.map((c, j) => (c + p[i][j] * 2) / 3)), 3.4, RED, { seg: 14 });
      for (let i = a + 2; i < e - 1; i += 3) rider(p[i][0], p[i][1] - 0.9, p[i][2], Math.atan2(p[i - 1][0] - p[i][0], p[i - 1][2] - p[i][2]), 1.5, i >> 1);
    }
    put(shell, { at: [-37.6, 21, 1], turn: -1, scale: 11.4 }, head);
    // the start tower
    start(shell, ...T, 3.1, 42); start(shell, 41.7, 39.6, 1.8, 12.6);
    // three short slides into the pool, with their own start house
    [RED, SUN, '#ff8a3c'].forEach((c, k) => {
      const z = 37.6 + k * 2; chute(shell, lamp, way([[39, 13.6], [34, 13], [28, 8.6], [22, 7.6], [15, 3], [9, 2], [3, 0.9]].map(([x, y]) => [x, y, z]), 3), 0.95, c);
      rider([30, 19, 10][k], [9.8, 5.9, 2.2][k], z, -PI / 2, 0.8, k); rider(k * 9 - 24, 0.3, 39 + k % 2 * 2, k - 1, 1.3, k + 1);
      for (let i = 0; i < 6; i++) shell.ball(0.8, { color: i % 2 ? PALE : WHITE, at: [2 - i * 0.7, 0.4 + i * 3 % 4 * 0.5, z + i % 3 - 1.5] }, 7, 5);
    });
    fountain(lamp, -33, 0, 40, 8, 2.4);
    // the gate, with lifebelts
    const wall = [[-36.5, -11], [-36.5, 11]];
    arcade(shell, wall, { n: 1, h: 10, depth: 5.5, pier: 0.49, spring: 0.25, color: WHITE, pane: [lamp, '#ffe08a'] }); block(shell, -42.4, 10, -11.5, -32, 10.8, 11.5, RED);
    onWall(shell, wall, (b, l) => { for (const x of [2.6, l - 2.6]) put(b, { at: [x, 6, 5.8] }, (q) => belt(q, 1.6, 0.5)); });
    sign({ at: [-42.6, 12.4, 0], w: 19, h: 3, back: RED });
  },

  landmark: {
    name: { de: 'Jens Bangs Steinhaus', en: 'Jens Bang’s Stone House' }, at: [120, -180], turn: -0.35, scale: 1.18,
    build({ land }) { // its long side with the gables looks to +z
      const o = { color: PANE, frame: [land, SAND], off: 0.3 }, band = (x0, x1, y, z) => block(land, x0, y - 0.35, -z, x1, y + 0.35, z, SAND);
      block(land, -23, 0, -8, 23, 25, 8, BRICK); gableRoof(land, [-22.4, -8, 22.4, 8], { y: 25, h: 11.5, color: ROOF });
      for (const y of [0.4, 6, 12, 18, 24.6]) { band(-23.3, 23.3, y, 8.3); if (y > 5) band(-21.9, -14.1, y, 11.4); }
      for (const [w, n] of [[[[-23, 8], [23, 8]], 12], [[[-23, -8], [-23, 8]], 4]]) windows(land, w, { ...o, n, rows: 4, y: 2, gap: 6, h: 3.1, w: 1.9 });
      // curved gables with edges of light stone: three on the long side, one on both ends
      for (const x of [-15, 0, 15, -23, 23]) { const q = abs(x) > 20, w = q ? 8.4 : 6.6, t = q ? 17 : 15; put(land, { at: [x, 25, q ? 0 : 8], turn: q * x / 23 * PI / 2 }, (b) => {
        extrude(b, scroll(w, t), { from: -1.2, to: 0.3, color: SAND }); extrude(b, scroll(w - 0.8, t - 1), { from: 0.2, to: 0.6, color: BRICK });
        for (const [v, n, u] of [[0.16, 2, 0.94], [0.47, 1, 0.72], [0.78, 0, 0.45]]) { block(b, -w * u, t * v - 0.25, 0.3, w * u, t * v + 0.25, 1, SAND); windows(b, [[-w / 2, 0.6], [w / 2, 0.6]], { ...o, frame: [b, SAND], n, y: t * v + 0.8, w: 1.7, h: t * 0.19 }); for (const s of [-u, u]) cone(b, s * w, v * t, -0.4, 0.55, 2.6, SAND, 5); }
        cone(b, 0, t - 0.3, -0.4, 0.55, 2.6, SAND, 5);
      }); }
      // the bay
      block(land, -21.5, 6, 8, -14.5, 24, 11, BRICK); windows(land, [[-21.5, 11], [-14.5, 11]], { ...o, rows: 3, n: 3, y: 7.6, gap: 6, w: 1.4, h: 3.4 }); cone(land, -18, 24.9, 9.4, 4.6, 4, '#3f9c80', 4, 0.6);
    },
  },

  // Seats in a zigzag of cherry and white, waves of water on the edges. The corners belong to the eels
  stands({ tier, along, free, solid, glow, niche }) {
    const sides = ['left', 'right'], o = { run: 1, paint: (u, row) => ((abs(((u + 40) % 7) - 3.5) * 1.3 + row * 1.15) % 4.6 < 2.3 ? RED : WHITE), color: ['#8fd0f0', '#a8dcf6'], edge: WHITE, corner: false };
    const waves = (d, y, r, where) => along(d, r * 2.3, (u, side, at, _, i) => free(u, side, 1.2) && solid.ball(r, { color: i % 2 ? WHITE : POOL, at, scale: [1.1, 1, 1.1] }, 6, 4), { y, sides: where });
    const low = tier({ ...o, rows: 6, rise: 0.58 }), d = low.d + 0.7, y = low.y + 2.8; waves(0.5, 0.55, 0.45, 'all');
    tier({ ...o, at: d, rows: 5, y, space: 1.05, rise: 0.72, sides, float: 1 }); waves(d, y - 0.2, 0.7, sides);
    niche([solid, glow], ([b, l], q) => {
      loft(b, [[0, 4.4, 4.4, RED], [0.9, 4.6, 4.6, WHITE], [1.8, 4.8, 4.8, RED], [2.5, 4.9, 4.9, WHITE], [2.6, 4.2, 4.2]], { seg: 20 }); disc(l, 0, 0, 4.3, 4.3, WATER, 2.4, 20);
      eel(b, way([[q * 3, 1, -1.4], [q * 2.6, 4, -1], [-q * 0.6, 4.4, -0.9], [-q * 1.3, 6, -0.7], [0, 7.6, -0.2]], 3), 1.3); put(b, { at: [0, 7.9, 1], rot: [0.1, 0, 0], scale: 3 }, (h) => head(h, q));
    });
  },

  room(r) {
    const { X, Z, H, walls, beams, lamps } = r, p = r.cut(11, { color: '#dff3ff' });
    for (const y of [3, 6, 9, 12, 15]) r.band(y, 0.14, '#8fd0f0'); r.band(H - 1, 2, RED);
    r.mural({ from: 12, to: 2 * Z - 12, y0: 5, y1: 14, frame: RED, out: 0.5 });
    // tubes come out of the slanting walls and go in again
    for (const i of [1, 3]) onWall(walls, [p[i], p[i + 1]], (b, l) => [[RED, 0.1, 11], [SUN, 0.3, 6]].forEach(([c, a, y]) => tube(b, arcOf([l * a, y, -0.5], [l - l * a, y, -0.5], 5, 8).map(([x, v, z], k) => [x, v, z + sin(k / 8 * PI) * 1.6]), 0.9, [c, c, WHITE])));
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (const t of [17, 35, 53]) { put(b, { at: [s === 'left' ? l - t : t, H - 5.5, 0.4] }, (q) => belt(q, 2.2, 0.6)); } });
    // the pool on the roof from below, and slides under it
    r.shell((u, v) => 1 + sin(v * PI) * 6, { nx: 16, nz: 14, color: (i, k) => ['#3fa8ec', '#6cc8f8', '#a8e2ff', '#6cc8f8'][(i + (k >> 1)) % 4], end: '#8fd0f0' });
    eel(beams, way([[-12, H + 1, -Z], [-4, H + 1.5, -12], [8, H + 2.5, 0], [0, H + 2, 12], [10, H + 1.5, 20], [18, H + 1, Z]], 4), 1.5);
    tube(beams, way([[30, H + 1, -Z], [22, H + 1.5, -14], [26, H + 2, 0], [34, H + 1.5, 12], [43, H, 16]]), 1.2, BARS);
    for (let i = 0; i < 16; i++) lamps.ball(1.1, { color: '#f0fbff', at: [(i >> 2) * 13 - 14, H + 2, i % 4 * 13 - 20] }, 6, 4);
  },

  // Eels slide through the old town into the Limfjord
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a9ae8', '#dcf3ff'); for (const x of [80, 300, 740, 940]) disk(WHITE, x, 36, 48, 13);
    for (let i = 0; i < 14; i++) { const x = i * 76 - 20, t = 130 + i % 3 * 12; box(TOWN[i % 3], x, t, 70, 90); poly(ROOF, [[x - 5, t + 2], [x + 35, t - 44], [x + 75, t + 2]]); for (let k = 0; k < 6; k++) box(PANE, x + 10 + k % 3 * 20, t + 12 + (k > 2 ? 30 : 0), 11, 18); }
    // the stone house
    box(ROOF, 392, 62, 240, 40); box(BRICK, 392, 92, 240, 124); for (const x of [432, 512, 592]) { for (const [m, c] of [[0, SAND], [5, BRICK]]) poly(c, scroll(38 - m, 72 - m * 1.4).map(([u, v]) => [x + u, 96 - v])); box(PANE, x - 6, 49, 12, 18); }
    for (let i = 0; i < 36; i++) { const x = 399 + i % 9 * 26, y = 101 + (i / 9 | 0) * 30; box(SAND, x, y, 18, 20); box(PANE, x + 3, y + 2, 12, 16); }
    box('#2f8fd8', 0, 208, w, 48); for (let i = 0; i < 30; i++) box(PALE, i * 137 % w, 216 + i % 5 * 8, 34, 3);
    // the slides with two eels
    for (const [q, c] of [[1, RED], [-1, SUN]]) {
      const line = (p) => way(p).map(([u, v]) => [512 + q * u, v]), s = line([[500, 60], [420, 76], [340, 150], [270, 146], [200, 196], [150, 222]]), e = line([[400, 78], [345, 128], [270, 128], [215, 166]]), [x, y] = e[15];
      poly(c, s, 24); poly(PALE, s, 9); poly(DARK, e, 30); poly(EEL, e, 25); disk(EEL, x, y, 27, 20); disk(BELLY, x, y + 9, 20, 10); disk(RED, x, y - 11, 22, 12);
      for (const k of [-9, 9]) { disk(WHITE, x + k, y - 4, 7.5); disk(INK, x + k, y - 4, 4); } poly(INK, [[x - 9, y + 8], [x, y + 12], [x + 9, y + 8]], 3); for (let i = 0; i < 6; i++) disk(WHITE, 512 + q * (178 - i * 11), 222 - i % 3 * 8, 8);
    }
  },
};
