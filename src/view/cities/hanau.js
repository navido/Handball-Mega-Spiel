// Hanau: the Knusperhaus. The building IS the gingerbread house from the fairy tale, built for bears: crooked steep gables with dripping icing,
// a roof of biscuits with round sweets on it, candy canes, a chimney of sugar cubes, and a round biscuit as the door.
// Inside two bears read from books that are as high as the wall, and peppermints shine under beams of wafers.
// More gables for every size, then a tower with a roof of cream. The landmark is the monument of the Brothers Grimm.
import { arcade, arcOf, arch, block, brush, copies, disc, extrude, fir, gabled, hill, loft, onWall, path, post, put, quad, ringOf, road, spread, statue, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, SKY = '#35a8ea', WHITE = '#ffffff', CAKE = '#b8662c', DARK = '#7c3f1c', WAFER = '#eab767', CRUST = '#d99a48', PINK = '#ff6fa6', NAVY = '#1f2f6a', LIT = '#ffd867', BEAR = '#9a5a2c', CREAM = '#ffe9c4', GREEN = '#2f6e48', INK = '#2c2028', STONE = '#b98d7c', IRON = '#3f5a4a';
const SWEETS = [SKY, WHITE, PINK];

const times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); }, both = (fn) => { fn(-1); fn(1); };
// icing along a line f(0..1) -> [x, y], n drops hang down from it
const drip = (b, f, n, m = 1, from = 0, to = 1) => {
  const top = [], low = []; for (let i = 0; i <= n * 4; i++) { const [x, y] = f(i / n / 4); top.push([x, y + m * 0.6]); low.unshift([x, y - m * [0.35, 1, 1.15, 0.95][i % 4] * (0.7 + ((i >> 2) * 7 % 5) * 0.35)]); }
  extrude(b, top.concat(low), { from, to, color: WHITE, edge: '#e6eefc' });
};
// a peppermint, looks to +z
const mint = (b, r, c = PINK) => {
  const p = (q, a) => [Math.cos(a) * q * r, Math.sin(a) * q * r, 0];
  times(12, (i) => { const a = i * PI / 6, o = i % 2 ? WHITE : c; quad(b, [0, 0, 0], p(0.5, a), p(0.5, a + 0.5235), [0, 0, 0], o); quad(b, p(0.5, a), p(1, a + 0.4), p(1, a + 0.9235), p(0.5, a + 0.5235), o); });
};
const coin = (b, r, c) => { extrude(b, ringOf(18, { rx: r * 1.12 }), { from: -0.7, to: -0.04, color: WHITE }); mint(b, r, c); };
// a candy cane, its hook points to +x
const cane = (b, x, z, h, turn, c = PINK) => put(b, { at: [x, 0, z], turn }, (q) => { const w = h * 0.3; tube(q, [0, 1, 2, 3, 4, 5, 6].map((i) => [0, i * h / 7, 0]).concat(arcOf([0, h, 0], [w, h * 0.92, 0], w * 0.6, 6)), h * 0.062, [WHITE, c]); });
const heart = (m, x = 0, y = 0) => Array.from({ length: 20 }, (_, i) => { const a = i / 10 * PI, s = Math.sin(a); return [x + m * s ** 3, y + m * (0.9 * Math.cos(a) - 0.35 * Math.cos(2 * a) - 0.12 * Math.cos(3 * a))]; });
// a window in an arch with icing around it, in the coordinates of a wall
const pane = ([b, l], x, y, w, h) => {
  windows(l, [[x - w, 0], [x + w, 0]], { n: 1, y, w, h, round: true, off: 0.5, color: LIT, frame: [b, WHITE] });
  block(b, x - 0.17, y, 0.4, x + 0.17, y + h, 0.7, WHITE); block(b, x - w / 2, y + h * 0.5, 0.4, x + w / 2, y + h * 0.5 + 0.34, 0.68, WHITE);
};
// a sitting bear, 1 unit high, looks to +z
const bear = (b, c) => {
  const ball = (r, color, x, y, z, scale) => b.ball(r, { color, at: [x, y, z], scale }, 10, 7);
  ball(0.3, c, 0, 0.34, 0, [1, 1.1, 0.9]); ball(0.22, CREAM, 0, 0.29, 0.1, [1, 1.1, 0.9]); ball(0.23, c, 0, 0.74, 0.04, [1.1, 0.95, 1]); ball(0.11, CREAM, 0, 0.68, 0.23, [1.1, 0.8, 1]); ball(0.045, INK, 0, 0.72, 0.33, [1.3, 0.9, 1]);
  both((s) => { ball(0.085, c, s * 0.19, 0.93, 0); ball(0.03, INK, s * 0.09, 0.8, 0.24); ball(0.12, c, s * 0.22, 0.13, 0.27, [1, 1, 1.3]); ball(0.075, CREAM, s * 0.22, 0.14, 0.38); tube(b, [[s * 0.22, 0.52, 0.03], [s * 0.3, 0.38, 0.17], [s * 0.12, 0.34, 0.33]], 0.075, c); });
};

// A crooked house, its front (+z) at z = 0. w, d = size, h = walls, top = roof above them, lean = metres the tip leans to +x, show = what hangs on its front
const hut = ([b, l], { w, d, h, top, lean = 2, show } ) => {
  const R = (q, s, z, m = 0) => { const v = -z / d, S = Math.max(0, s); return [q * ((1 - s) * (w / 2 + 1.2) + m * 0.7) + lean * S ** 1.7 * (1 - 1.5 * v), h + top * S ** 1.35 * (1 - 0.35 * v * (1 - v)) + m, z]; };
  const line = (t, z = 0) => R(t < 0.5 ? -1 : 1, t < 0.5 ? t * 2 : 2 - t * 2, z), n = 7, cols = Math.round(d / 3.7);
  for (const z of [0, 0.6 - d]) extrude(b, [[-w / 2, 0], ...Array.from({ length: 15 }, (_, i) => line(i / 14, z)), [w / 2, 0]], { from: z - 0.6, to: z, color: CAKE });
  both((q) => {
    const side = (c, ...p) => quad(b, ...(q > 0 ? p : p.reverse()), c);
    if (h) { side(CAKE, [q * w / 2, 0, 0], [q * w / 2, 0, -d], R(q, 0, -d), R(q, 0, 0)); put(b, { at: [q * (w / 2 + 1), 0, 0], turn: q * PI / 2 }, (k) => drip(k, (t) => [(t * 0.98 + 0.01 - (1 - q) / 2) * d, h], Math.round(d / 2.8), 0.9)); }
    times(n, (i) => {
      const s0 = i / n, s1 = (i + 1) / n, u = (d + 1) / cols;
      times(cols, (j) => { // the biscuits: round at their lower edge
        const a = 1 - j * u, z = a - (i % 2 ? 0.5 : 0.25) * u, m = u * 0.47, c = [WAFER, CRUST, '#f0c67e', CRUST][(j * 3 + i) % 4], P = (s, e) => R(q, s, z + e, 0.25 + (s1 - s) * n * 0.35);
        side(DARK, R(q, s0, a), R(q, s0, a - u), R(q, s1, a - u), R(q, s1, a)); side(c, P(s0 + 0.05, m), P(s0 + 0.05, -m), P(s1, -m), P(s1, m)); side(c, P(s0 - 0.03, m * 0.55), P(s0 - 0.03, -m * 0.55), P(s0 + 0.05, -m), P(s0 + 0.05, m));
      });
    });
  });
  times(d / 4.6, (i) => { const sweet = (q, s) => b.ball(1.3, { color: SWEETS[(i + q + 1) % 3], at: R(q, s, -2.5 - i * 4.6, 0.5) }, 7, 5); sweet(1, 1); if (i % 2) both((q) => sweet(q, 0.3 + (i % 3) * 0.16)); });
  drip(b, (t) => line(t), Math.round(w * 0.62), 1.15, -0.1, 1.5); show?.();
};

export default {
  id: 'hanau',
  name: { de: 'Knusperhaus', en: 'Gingerbread House' }, hello: { de: 'ES WAR EINMAL!', en: 'ONCE UPON A...' }, colors: [SKY, WHITE],
  look: { out: SKY, wood: '#efc78c', area: '#f0728f' },
  mood: { like: 'autumn', low: '#c8e4fa', sun: [-0.55, 0.46, 0.56], mist: ['#e6ecee', 0.004, 6, 0.0006] }, light: 'sunny',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 14, 17) }),

  // Autumn on the river Main: meadows, dark firs, trees in red and yellow, a small town with timbered houses
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8ab052'); times(20, (i) => disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#a3ba58' : '#739f48'));
    road(ground, [[-210, -92], [-60, -78], [40, -74], [130, -62], [260, -30]], 19, '#3c9ad6');
    road(ground, [[-170, 0], [-36, 0]], 15, '#b98a58'); times(90, (i) => disc(ground, -168 + i * 1.45, (i % 2 ? 1 : -1) * rnd(4.5, 8.2), rnd(0.5, 1.1), rnd(0.5, 0.9), WHITE, 0, 7));
    for (const x of [210, -120]) hill(land, x, -285, { rx: 170, h: 26, color: '#7d9a48' });
    copies(land, Array.from({ length: 12 }, (_, i) => ({ at: [-130 + i * 13, 0, -112 - (i % 3) * 14] })), (b) => gabled(b, { w: 12, h: 8, top: 8, roof: '#b4492f', wall: '#f6e8cc', beams: '#6a3f28' }));
    spread(rnd, 70, [-180, -190, 260, 150], (x, z) => free(x, z, 15) && Math.hypot(x - 87, z + 142) > 46 && Math.abs(z + 74) > 24 && !(z < -96 && x < 30) && !(z > 45 && Math.abs(x) < 76), (x, z, i) => (i % 3 ? fir(land, x, z, rnd(1.6, 2.7), GREEN) : tree(land, x, z, rnd(1.4, 2), [i % 2 ? '#f0b038' : '#cf4f2c', '#e8892e'])));
  },

  house({ ground, land, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 41, 50), Z = pick(29, 33, 37.5), b = [shell, lamp];
    disc(ground, x1 / 2 - 18, 0, x1 / 2 + 38, Z + 18, '#c9a468');
    const cross = (x, w, h, top, lean, c) => put(b, { at: [x, 0, Z] }, () => hut(b, { w, d: Z * 2, h, top, lean, show: () => {
      both((q) => pane(b, q * w * 0.22, 3, w * 0.2, h * 0.62));
      put(shell, { at: [lean * 0.3, h + top * 0.3, 0.8] }, (q) => coin(q, w * 0.13, c));
      times(7, (i) => shell.ball(0.75, { color: SWEETS[i % 3], at: [(i - 3) * w * 0.14, 1.2, 0.2] }, 8, 5));
    } }));
    // the front house
    const w = pick(42, 45, 48), h = pick(9, 11, 13), top = pick(18.5, 22, 23.5);
    put(b, { at: [-37, 0, 0], turn: -PI / 2 }, () => hut(b, { w, d: x1 + 37, h, top, lean: -4.5, show: () => {
      extrude(lamp, heart(pick(2.5, 3.2, 3.5), -2, h + top * 0.47), { from: -0.2, to: 0.5, color: PINK }); extrude(shell, heart(pick(3.3, 4.1, 4.5), -2, h + top * 0.47), { from: -0.1, to: 0.3, color: WHITE });
      both((q) => pane(b, q * w * 0.38, 2.6, 4.4, h * 0.62));
    } }));
    if (size < 2) onWall(b, [[-37, w / 2 + 0.7], [0, w / 2 + 0.7]], () => { for (const u of [5, 13, 21]) pane(b, u, 2, 3.6, 5); });
    for (const a of pick([[3, 27, 9, 14.5, 2, SKY]], [[-12, 26, 11, 17, -2.5, SKY], [20, 30, 11, 23, 3, PINK]], [[-10.5, 24, 12, 19, 2.5, PINK], [14, 25, 13, 27, -3, SKY], [37.5, 24, 12, 21, 2.5, PINK]])) cross(...a);
    // the porch with the round door, a biscuit that stands half open
    const o = 5.7, p = pick(9, 10, 11.5), y = pick(10.4, 11, 12);
    arcade(shell, [[-37, -p], [-37, p]], { n: 1, h: y, depth: 5, pier: 1 - o / p, spring: 0.4, color: CRUST, edge: DARK, pane: [lamp, LIT] }); arch(shell, [-42.2, 0, -o], [-42.2, 0, o], y * 0.9, 0.9, WHITE);
    put(b, { at: [-42, y, 0], turn: -PI / 2 }, () => hut(b, { w: p * 2, d: 4.5, h: 0, top: pick(7, 8.5, 10), lean: 1.5 }));
    sign({ at: [-43.7, y + 2.2, 0], w: p * 1.1, h: 2.7, back: NAVY });
    put(shell, { at: [-42, 0, -o - 0.5], turn: PI - 1 }, (q) => { extrude(q, ringOf(24, { x: 5, z: 5.2, rx: 5 }), { to: 0.9, color: WAFER, edge: CRUST }); for (const [n, rx] of [[14, 4.1], [6, 1.8]]) for (const [u, v] of ringOf(n, { x: 5, z: 5.2, rx })) q.box(0.5, 0.5, 1.1, { color: DARK, at: [u, v, 0.45] }); });
    // a chimney of sugar cubes
    const cx = pick(22, 4, 20), cy = pick(22, 30, 39); times(9, (i) => shell.box(2.7, 2.7, 2.7, { color: '#eef3fd', at: [cx + (i % 2) * 2.75, cy - 12 + (i >> 1) * 2.75, i % 3 - 7] }));
    times(5, (i) => shell.ball(1.6 + i * 0.45, { color: WHITE, at: [cx + i * i * 0.6, cy + 1 + i * 0.8, -7] }, 8, 5));
    // candy canes, and in the big size two bears of blue sugar, a tower with a roof of cream, and lollipops as trees
    both((q) => (size < 3 ? cane(shell, -41, q * 14, pick(10, 12), q * PI / 2, q > 0 ? PINK : SKY) : put(shell, { at: [-43, 0, q * 17], turn: -PI / 2, scale: 12 }, (k) => bear(k, SKY))));
    for (const x of pick([], [4, 37.5], [2, 26, 49])) cane(shell, x, Z + 1.5, 13, PI, x % 2 ? SKY : PINK);
    if (size < 3) return;
    loft(shell, [[0, 6.5, 6.5, CAKE], [18, 6.5, 6.5, WHITE], [18, 7.6, 7.6, WHITE], ...Array.from({ length: 15 }, (_, i) => { const a = 8.6 * (1 - i / 15) * (i % 3 ? 1 : 0.8); return [19 + i, a, a, i % 3 ? '#fff4f8' : '#ffc4da']; }), [34, 0, 0]], { seg: 16, at: [-30, 0, 31] });
    shell.ball(1.7, { color: '#e8324a', at: [-30, 34.6, 31] }, 10, 7);
    for (const y of [3, 10.5]) for (const turn of [-1.9, -0.8, 0.3]) put(b, { at: [-30, 0, 31], turn }, () => put(b, { at: [0, 0, 5.9] }, () => pane(b, 0, y, 2.6, 4.5)));
    [-46, 2, 26, 56].forEach((x, i) => { post(land, x, 0, 56, 0.5, 9, WHITE); put(land, { at: [x, 11, 56.6] }, (k) => coin(k, 4, i % 2 ? PINK : SKY)); });
  },

  landmark: {
    name: { de: 'Brüder-Grimm-Denkmal', en: 'Brothers Grimm Monument' }, at: [87, -142], turn: -0.35,
    build({ land }) { // it looks to +z, like everything in a landmark
      const SHADE = '#2c4238'; disc(land, 0, 0, 34, 30, CREAM, 0.1);
      [[15, 2.6], [11, 6], [8.6, 18], [10.2, 19.2], [9.4, 20.4]].reduce((y, [r, up], i) => { block(land, -r, y, -r * 0.8, r, up, r * 0.8, i % 2 ? '#d8b9a8' : STONE); return up; }, 0); block(land, -6.2, 9, 6, 6.2, 15.6, 7.1, IRON);
      put(land, { at: [0, 20.4, 0], scale: 25 }, (b) => {
        // Jacob stands and leans on the chair
        put(b, { at: [0.2, 0, -0.04] }, (q) => { statue(q, { color: IRON, shade: SHADE, left: [-0.24, 0.66, 0.06], right: [0.16, 0.5, 0.13] }); loft(q, [[0.28, 0.16, 0.13], [0.5, 0.125, 0.1], [0.77, 0.155, 0.1], [0.83, 0.05, 0.05]], { seg: 10, color: IRON }); q.ball(0.088, { color: SHADE, at: [0, 0.93, -0.02] }, 9, 6); });
        // Wilhelm sits with the large open book on his knees
        put(b, { at: [-0.14, 0, 0] }, (q) => {
          block(q, -0.17, 0, -0.2, 0.17, 0.3, 0.08, SHADE); block(q, -0.17, 0.3, -0.2, 0.17, 0.72, -0.14, SHADE);
          loft(q, [[0.28, 0.15, 0.12], [0.45, 0.12, 0.1], [0.62, 0.155, 0.1], [0.68, 0.05, 0.05]], { seg: 10, color: IRON }); q.ball(0.078, { color: IRON, at: [0, 0.77, 0.02] }, 9, 6); q.ball(0.088, { color: SHADE, at: [0, 0.79, -0.015] }, 9, 6);
          both((s) => { tube(q, [[s * 0.08, 0.35, 0], [s * 0.1, 0.35, 0.26], [s * 0.1, 0, 0.28]], 0.058, IRON); tube(q, [[s * 0.15, 0.6, 0], [s * 0.21, 0.44, 0.08], [s * 0.15, 0.45, 0.2]], 0.04, IRON); q.box(0.2, 0.025, 0.24, { color: '#f4e2ac', at: [s * 0.095, 0.49, 0.22], rot: [0.5, 0, s * 0.25] }); });
        });
      });
    },
  },

  // Steps of gingerbread with icing on every edge, seats in squares of sky blue and white. The corners belong to the bears
  stands({ tier, pick, size, solid }) {
    const sides = ['left', 'right'], o = { run: 1, color: CRUST, edge: WHITE, corner: false, paint: (u, row) => ((Math.floor((u + 40) / 2.94) + (row >> 1)) % 2 ? WHITE : SKY) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides }); if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    both((s) => onWall(solid, [1, -1].map((e) => [4.5 + 20.5 * e * s, s * (15.1 + d)]), (b) => drip(b, (t) => [t * 41, y - 0.3], 20, 0.6, 0, 0.25)));
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(4, 8, 13), low = pick(1.2, 4.9, 5), up = pick(6, 7, 8);
    r.cut(C, { color: CRUST });
    r.mural({ from: C + 2.5, to: 2 * Z - C - 2.5, y0: low, y1: low + pick(6.6, 7.2, 8.6), out: 0.7, frame: WHITE });
    // the books and the bears
    r.niche(walls, (b) => {
      const t = pick(3.5, 5.4, 7), h = pick(8.6, 9.6, 12.5);
      both((s) => put(b, { at: [0, 0.3, pick(-1.8, -2.4, -4)], turn: -s * 0.35 }, (k) => {
        const page = (x, y, z, c) => block(k, Math.min(0, s * x), y, z - 0.3, Math.max(0, s * x), h - y, z, c); page(t + 0.4, -0.3, -0.1, NAVY); page(t, 0.2, 0.3, '#fff8e6');
        extrude(k, heart(t * 0.3, s * t * 0.5, h * 0.72), { from: 0.3, to: 0.4, color: s > 0 ? PINK : SKY });
      }));
      put(b, { at: [0, 0, pick(-0.3, 0.5, 0)], scale: pick(5, 6, 8) }, (k) => { bear(k, BEAR); both((s) => k.box(0.25, 0.34, 0.03, { color: SKY, at: [s * 0.115, 0.42, 0.42], rot: [-0.35, s * 0.3, 0] })); });
    });
    // windows and canes on the long walls
    for (const s of ['left', 'right']) onWall([walls, glow], r.wallOf[s], (b, l) => {
      const at = (t) => (s === 'left' ? l - t : t); 
      times(6, (k) => { const x = at(C + 5 + k * 8.4); pane(b, x, H - 7, 3, 4.6); cane(walls, at(C + 1 + k * 8.4), 0.8, H - 4.5, 0, k % 2 ? SKY : PINK); });
    });
    // the roof from below: gingerbread, beams of wafers and peppermints as lamps
    const rise = (v) => up * (1 - Math.abs(v * 2 - 1)) ** 1.2;
    r.shell((u, v) => rise(v), { nx: 10, nz: 12, color: CAKE, end: CRUST });
    for (let x = -26; x < X; x += 7.4) path(beams, Array.from({ length: 9 }, (_, i) => [x, H + rise(i / 8) - 0.5, (i / 4 - 1) * (Z - 0.4)]), 0.9, WAFER);
    for (let x = -22.3, i = 0; x < X - 2; x += 7.4, i++) for (const z of [-0.62, -0.22, 0.22, 0.62]) put(lamps, { at: [x, H + rise((1 + z) / 2) - 1.4, z * Z], rot: [PI / 2, 0, 0] }, (b) => mint(b, pick(1.3, 1.5, 1.9), (i + (z > 0)) % 2 ? PINK : SKY));
  },

  // In the forest: wolf, frog king and cat in boots meet the bears with their ball at the monument
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#58b8f0', '#fff0c8'); disk('#8fbf5a', 512, 300, 760, 130);
    times(34, (i) => { const x = (i * 197) % w, y = 190 + (i % 3) * 8; if (Math.abs(x - 512) > 90) for (const k of [0, 42, 84]) poly(i % 2 ? GREEN : '#3d8a58', [[x - 32, y - k], [x + 32, y - k], [x, y - 72 - k]]); });
    poly('#f0d8a0', [[490, 180], [534, 180], [700, h], [324, h]]);
    [[140, '#8b93a6', WHITE, 0], [275, '#4fae4a', '#c9ee9a', 1], [395, CREAM, WHITE, 2], [630], [750], [875]].forEach(([x, c = BEAR, belly = SKY, kind = 3]) => {
      both((q) => { disk(kind === 2 ? '#d8323c' : c, x + q * 15, 234, 14, 20); if (kind % 2) disk(c, x + q * 22, 120, 13); else poly(c, [[x + q * 30, 140], [x + q * 24, 98], [x + q * 4, 122]]); });
      disk(c, x, 200, 27, 38); disk(belly, x, 202, 19, 30); disk(c, x, 142, 32, 28); disk(CREAM, x, 153, 15, 10); disk(INK, x, 147, 5, 4);
      for (const q of [-12, 12]) disk(INK, x + q, 132, 4);
      if (kind === 1) poly('#ffd23c', [[x - 14, 116], [x - 18, 90], [x, 104], [x + 18, 90], [x + 14, 116]]);
    });
    disk('#ffd23c', 682, 226, 18); box(STONE, 478, 98, 68, 90);
    for (const [x, y] of [[494, 42], [528, 26]]) { disk(IRON, x, y, 11, 13); poly(IRON, [[x - 12, y + 12], [x + 12, y + 12], [x + 17, 98], [x - 17, 98]]); } box('#f4e2ac', 476, 70, 36, 14);
  },
};
