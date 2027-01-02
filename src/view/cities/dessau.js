// Dessau: the Biber-Flieger. Beavers have built an aeroplane from tree trunks: logs with gnawed ends, rope, canvas, and their own flat tail as the tail of the plane.
// It stands nose to the fans, who walk in between the two wheels. The pilot waves from the cockpit.
// One wing, then two wings above each other, then three engines. Inside one sits in the same plane: walls of logs, round windows with clouds, ribs and canvas.
import { arcade, blob, block, brush, cone, disc, extrude, hill, hipRoof, loft, path, post, put, quad, ringOf, road, smoke, spread, tree, tube, windows } from '../kit/parts.js';

const { PI, sin, cos } = Math, RED = '#e0313d', BLUE = '#1f45b8', WHITE = '#ffffff', CANVAS = '#fff0cf', WOOD = '#d8954a', HONEY = '#e8ac5c', DARK = '#7a4a28', PALE = '#ffdc9c', INK = '#2a2026', FUR = '#8c5430', LIT = '#ffe27a';
const LAWN = '#7cba5a', SAND = '#ecd9ae', LAKE = '#3c9ad6', STONE = '#9a8672', SHADE = '#6e5d50', SKY = '#7cc8f4', MOSS = '#4f9a48', LEAF = '#63ad52', BOULDER = '#a89078', FIRE = '#ff6a2a', GLASS = '#3a5a86', ROOF = '#b8603e', TAN = '#c98440';
const line = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
// A slice of a tree trunk: a round log along z, from a to e
const roll = (b, x, y, a, e, r, color, seg = 14) => tube(b, [[x, y, a], [x, y, e]], r, color, { seg });

// An engine with its propeller, looks to +z, the hub is at the origin. R = its radius
const engine = (b, R) => {
  tube(b, [[0, 0, -R * 1.2], [0, 0, -R * 0.5], [0, 0, -R * 0.15]], R, [HONEY, BLUE], { seg: 20 }); roll(b, 0, 0, -R * 0.3, -R * 0.1, R * 0.86, DARK);
  for (const [x, y] of ringOf(8, { rx: R * 0.6 })) roll(b, x, y, -R * 0.2, R * 0.02, R * 0.19, PALE, 8);
  for (const a of [0, 2.1, 4.2]) for (const [c, m, l, w] of [[RED, 0.85, 0.85, 0.24], [CANVAS, 1.5, 0.24, 0.2]]) blob(b, [sin(a) * m * R, cos(a) * m * R, R * 0.2], [w * R, l * R, (0.31 - w) * R], c, { rot: [0, 0, -a], e: 2.6, seg: 10, rows: 8 });
  blob(b, [0, 0, R * 0.22], [R * 0.25, R * 0.25, R * 0.36], RED, { seg: 12, rows: 8 });
};

export default {
  id: 'dessau',
  name: { de: 'Biber-Flieger', en: 'Beaver Plane' }, hello: { de: 'PROPELLER AN!', en: 'READY TO FLY!' }, colors: [RED, BLUE],
  look: { out: '#2456c4', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13, 14.5, 18) }),

  // Meadows by the river, a pond with the lodge of the beavers, gnawed stumps, and the lake of Woerlitz
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), LAWN);
    for (const [m, c] of [[5, SAND], [0, LAKE]]) { road(ground, [[-420, -150], [-150, -170], [-60, -150], [60, -160]], 24 + m, c); disc(ground, 86, -158, 62 + m, 42 + m, c); disc(ground, 30, 74, 27 + m, 13 + m, c); }
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    // the lodge
    blob(land, [36, 0, 74], [11, 5, 8], DARK, { low: -0.5 });
    for (let i = 0; i < 30; i++) { const a = i * 2.4, q = i / 30, x = 36 + cos(a) * 10 * q, z = 74 + sin(a) * 7 * q, y = 5.6 - q * q * 4.6, d = rnd(0, 3); tube(land, [[x - cos(d) * 3, y, z - sin(d) * 3], [x + cos(d) * 3, y, z + sin(d) * 3]], 0.5, i % 2 ? WOOD : HONEY, { seg: 5, tip: 1, point: PALE }); }
    for (const [x, z] of [[-4, 58], [-16, 64], [-28, 56], [70, 40], [-62, 42]]) { disc(ground, x, z, 4, 3, PALE); post(land, x, 0, z, 1.7, 1.5, DARK, 1.5, 8); cone(land, x, 1.5, z, 1.5, 2.4, PALE, 8); }
    spread(rnd, 70, [-190, -220, 280, 170], (x, z) => free(x, z, 20) && Math.hypot((x - 86) / 74, (z + 158) / 54) > 1 && (z < 36 || Math.abs(x) > 90) && (x > -40 || z * z > 676) && !(x < 70 && z < -115), (x, z) => tree(land, x, z, rnd(1.4, 2.3), [MOSS, LEAF]));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const W = pick(17.5, 19, 20.5), T = pick(18.5, 21.5, 24.5), L = pick(36, 45, 53), n = pick(10, 11, 12), R = W * 0.145, g = W * 0.33, r = g * 0.76, B = R - 0.8;
    // the body: [x, half width, top, bottom]. t = 0..PI over the roof, below 0 and above PI down the walls
    const S = [[-37, W * 0.74, T - 2, B], [-29, W * 0.95, T - 0.3, B], [-10, W, T, B], [22, W * 0.97, T - 0.5, B], [(L + 24) / 2, W * 0.62, T - 1, T * 0.2], [L, W * 0.16, T - 2, T * 0.6]];
    const at = (x, t, out = 0) => {
      let i = 0; while (i < 4 && x > S[i + 1][0]) i++; const f = (x - S[i][0]) / (S[i + 1][0] - S[i][0]), [w, top, low] = [1, 2, 3].map((k) => S[i][k] + (S[i + 1][k] - S[i][k]) * f), mid = low + (top - low) * 0.42, d = t < 0 ? -t : t - PI, c = cos(t);
      return d > 0 ? [x, mid - d * (mid - low), (t < 0 ? 1 : -1) * ((1 - d ** 5) ** 0.2 * w + out)] : [x, mid + sin(t) ** 0.9 * (top - mid + out), Math.sign(c) * Math.abs(c) ** 0.9 * (w + out)];
    };
    const ts = [-0.95, -0.66, -0.33, ...line(n + 1, (i) => i / n * PI), PI + 0.33, PI + 0.66, PI + 0.95];
    extrude(ground, ringOf(40, { x: 6, rx: L + 4, rz: W + 15, e: 2.6 }), { axis: 'y', from: -0.1, to: 0, color: SAND });
    ts.forEach((t, i) => tube(shell, S.map(([x]) => at(x, t)).reverse(), S.map(([, w]) => R * Math.max(0.4, w / W)).reverse(), i % 3 ? i % 3 > 1 ? HONEY : WOOD : TAN, { seg: 9, tip: R * 1.3, point: PALE }));
    extrude(shell, ts.map((t) => { const p = at(-36, t); return [p[2], p[1]]; }), { axis: 'x', from: -37, to: -30, color: DARK });
    // rope around it
    for (const x of [-27, pick(8, 8, 2), 24]) for (const o of [0, 0.9]) path(shell, ts.map((t) => at(x + o, t, R + 0.1)), 0.7, CANVAS);
    // a wing of logs with canvas around it: x, y = front edge, l = its depth, z = half span
    const wing = (x, y, l, z) => {
      const r = l / 14, p = line(7, (k) => [x + (k * 2 + 1) * r, y + sin((k + 1) / 8 * PI) * r * 1.2]);
      for (const s of [-1, 1]) {
        p.forEach(([u, v], k) => tube(shell, [[u, v, 0], [u, v, s * (z - r * 1.6 - (k - 2.6) ** 2 * r * 0.2)]], r, k % 2 ? HONEY : WOOD, { seg: 8, tip: r * 1.5, point: PALE }));
        [[0.56, 0.68, RED], [0.68, 0.74, CANVAS], [0.74, 0.86, BLUE]].forEach(([a, e, c]) => extrude(shell, [[x - 0.3, y], ...p.map(([u, v]) => [u, v + r * 1.15]), [x + l + 0.4, y], ...p.map(([u, v]) => [u, v - r * 1.15]).reverse()], { from: s * z * a, to: s * z * e, color: c }));
      }
    };
    const l = pick(17, 20, 24), Z = pick(30.5, 36.5, 42.5), y = T - pick(6, 3, 3), x0 = -27;
    wing(x0, y, l, Z); wing(L - 11, T - 3, 10, W * 0.9);
    if (size > 1) wing(x0 + 2, 6, l, Z);
    for (const s of [-1, 1]) {
      for (const u of [x0 + 5, x0 + l - 3]) {
        if (size < 2) tube(shell, [[u, 3, s * W], [u, y, s * Z * 0.8]], 0.6, DARK);
        else for (const q of [0.66, 0.92]) { tube(shell, [[u, 6, s * Z * q], [u, y, s * Z * q]], 0.7, DARK); path(shell, [[u, 7, s * Z * q], [u, y, s * Z * (1.58 - q)]], 0.3, CANVAS); }
      }
      if (size > 2) put(shell, { at: [x0 - 3, y + 0.5, s * 32], turn: -PI / 2 }, (b) => engine(b, 4.6));
      // a wheel is a slice of a tree
      const c = s * 12; [[1, 1.6, DARK], [0.8, 1.7, PALE], [0.56, 1.8, WOOD], [0.3, 2.2, RED]].forEach(([q, d, k]) => roll(shell, -41, r, c - d, c + d, r * q, k, 18));
      // round windows
      for (let i = 0; i < pick(3, 4, 5); i++) { const x = pick(-3, 0, 3) + i * 6, [, v, z] = at(x, s > 0 ? 0 : PI), o = s * R; roll(shell, x, v, z, z + o * 1.15, 2.5, BLUE); roll(lamp, x, v, z + o, z + o * 1.25, 1.8, LIT); }
    }
    // the tail of a beaver, with scales
    const [a, e, tx, ty] = pick([4.6, 7.6, 31, 20], [6, 11, 39.5, 25], [7.2, 14, 46, 32.5]);
    put(shell, { at: [tx, ty, 0], rot: [0, 0, -0.16] }, (b) => {
      const leaf = (m) => line(26, (i) => { const q = i / 13 * PI; return [cos(q) * (a + m) * (1 + 0.24 * sin(q)), sin(q) * (e + m)]; });
      [[0, 1.3, DARK], [1, 1, RED], [2, 0.7, BLUE]].slice(0, 1 + size).forEach(([m, d, c]) => extrude(b, leaf(m), { from: -d, to: d, color: c }));
      for (let i = -4; i < 5; i++) for (let k = -7; k < 8; k++) { const u = i * a / 4, v = k * e / 7, w = e / 8.5; if (i + k & 1 && (u / a / (1 + v / e * 0.24)) ** 2 + (v / e) ** 2 < 0.72) extrude(b, [[u - w, v], [u, v - w], [u + w, v], [u, v + w]], { from: -1.5, to: 1.5, color: WOOD }); }
    });
    // the engine in front, the door below it
    const d = pick(6.6, 7.4, 8);
    put(shell, { at: [-44, T * 0.79, 0], turn: -PI / 2 }, (b) => engine(b, g));
    arcade(shell, [[-37, -7], [-37, 7]], { n: 1, h: d, depth: 3.5, pier: 0.22, color: HONEY, edge: DARK, pane: [lamp, LIT] });
    sign({ at: [-41, d + 1.2, 0], w: pick(12, 13.5, 15), h: 2.4, back: RED });
    // the pilot. His head is 2 units high and looks a little to the side from which the flight comes
    path(shell, ringOf(18, { x: -14, rx: r * 1.3 }).map(([x, z]) => [x, T + R * 0.9, z]), 1.1, BLUE, true);
    put(shell, { at: [-14, T + R * 0.6, 0], turn: 0.75 - PI / 2, scale: r }, (b) => {
      const egg = (c, p, h, o) => blob(b, p, h, c, o);
      egg(FUR, [0, -0.1, 0], [0.95, 0.8, 0.8]); egg(FUR, [0, 1.1, 0], [1, 0.95, 0.92], { e: 2.2, seg: 26, rows: 18 }); egg(RED, [0, 0.3, 0], [0.95, 0.2, 0.9]); egg(RED, [0.5, 0.35, -1.3], [0.22, 0.14, 0.8], { rot: [0.25, -0.2, 0] });
      for (const s of [-1, 1]) {
        egg(PALE, [s * 0.26, 0.78, 0.8], [0.4, 0.3, 0.38]); block(b, s * 0.11 - 0.1, 0.24, 0.95, s * 0.11 + 0.1, 0.62, 1.1, WHITE);
        egg(WHITE, [s * 0.36, 1.27, 0.76], [0.2, 0.24, 0.16]); egg(INK, [s * 0.34, 1.25, 0.86], [0.12, 0.16, 0.1]); egg(WHITE, [s * 0.34 + 0.05, 1.32, 0.94], [0.045, 0.05, 0.03]);
        egg(FUR, [s * 0.82, 1.78, -0.1], [0.24, 0.26, 0.14]);
        tube(b, [[s * 0.37, 1.74, 0.3], [s * 0.37, 1.84, 0.76]], 0.33, RED, { seg: 14 }); tube(b, [[s * 0.37, 1.74, 0.3], [s * 0.37, 1.85, 0.8]], 0.25, SKY, { seg: 14 });
        tube(b, s > 0 ? [[0.8, 0.1, 0.1], [1.45, 0.5, 0.3], [1.6, 1.3, 0.4]] : [[-0.8, 0.1, 0.2], [-1, 0, 0.9]], 0.24, FUR); if (s > 0) b.ball(0.32, { color: PALE, at: [1.6, 1.4, 0.42] }, 10, 7);
      }
      loft(b, [[1.5, 0.96, 0.9], [1.72, 0.84, 0.78]], { color: BLUE, seg: 20 }); egg(INK, [0, 1, 1.08], [0.22, 0.15, 0.15]);
    });
  },

  landmark: {
    name: { de: 'Insel Stein in Wörlitz', en: 'Stone Island of Wörlitz' }, at: [84, -160], turn: -0.3,
    build({ land, glow, rnd }) {
      const rock = (x, y, z, r, c) => land.ball(r, { color: c, at: [x, y, z], scale: [1.15, 0.85, 1], rot: [x, z, 0] }, 6, 4);
      hill(land, 0, 0, { rx: 38, rz: 24, h: 10, color: STONE, cap: LAWN, rough: 0.15, flat: 0.6 });
      ringOf(34, { rx: 37, rz: 23 }).forEach(([x, z], i) => (z < 12 || x > 9) && rock(x, 3, z, rnd(2.4, 3.6), i % 3 ? STONE : SHADE));
      // the volcano: a steep cone of field stones with a round crater
      const X = 12, Y = (t) => 8 + t * 32, Q = (t) => 17 - 11.5 * t ** 0.85;
      loft(land, [0, 0.2, 0.5, 1].map((t) => [Y(t), Q(t), Q(t)]), { seg: 16, color: SHADE, at: [X, 0, -3] });
      for (let k = 0; k < 11; k++) { const t = k / 10, m = Math.round(Q(t) * 1.5); for (let i = 0; i < m; i++) { const a = (i + k % 2 / 2) / m * PI * 2; rock(X + cos(a) * Q(t), Y(t), sin(a) * Q(t) - 3, 2.3 - t * 0.7, [BOULDER, STONE, SHADE][(i * 5 + k) % 3]); } }
      for (const a of [1.2, 2.1]) tube(glow, [1, 0.9, 0.75, 0.6].map((t) => [X + cos(a + t * 9 % 1 * 0.4) * (Q(t) + 1.4), Y(t) + 0.6, sin(a + t * 9 % 1 * 0.4) * (Q(t) + 1.4) - 3]), 0.9, FIRE, { top: 0.3 });
      cone(glow, X, 40.6, -3, 4.4, 0.4, FIRE);
      smoke(land, X, 41, -3, { h: 9, r: 4, drift: 9, color: WHITE });
      // arches of rough stone at the water, and the white villa above them
      arcade(land, [[-30, 20], [6, 20]], { n: 4, h: 9, depth: 3, pier: 0.36, color: STONE, edge: SHADE, pane: [land, INK] });
      block(land, -28, 9, 2, -10, 20, 16, WHITE); hipRoof(land, [-28, 2, -10, 16], { y: 20.6, h: 4, flat: 0.2, color: ROOF });
      windows(land, [[-28, 16], [-10, 16]], { n: 3, y: 10.6, w: 3, h: 6.4, round: true, color: GLASS });
    },
  },

  // Red seats with a blue sash, like the shirt. Two engines stand in the corners
  stands({ tier, pick, size, rail, niche, solid, along }) {
    const sides = ['left', 'right'], rows = pick(4, 6, 6), o = { color: [WOOD, TAN], edge: PALE, corner: false, paint: (u, row) => { const m = (u + 40 - row * 0.98) % 9; return m < 2 ? BLUE : m < 3 ? CANVAS : RED; } };
    const low = tier({ rows, run: 1, rise: 0.58, sides: size > 1 ? 'all' : sides, ...o });
    const r = pick(2.3, 3, 3.5); niche(solid, (b) => { for (const x of [-1, 0, 1]) tube(b, [[x * r * 0.7, r * 0.2, -r * 0.6], [x * r * 0.45, r * 1.2, -r * 0.5]], r * 0.3, WOOD); put(b, { at: [0, r * 1.75, 0] }, (q) => engine(q, r)); });
    if (size < 3) return;
    tier({ at: low.d + 0.8, rows: 5, run: 1, y: low.y + 2.9, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.7, low.y + 3.7, RED, { sides, t: 0.16 });
    along(low.d + 0.8, 2, (u, side, [x, y, z]) => { const s = side === 'left' ? 1 : -1; roll(solid, x, y, z, z + s * 0.5, 0.75, WOOD, 8); roll(solid, x, y, z + s * 0.1, z + s * 0.56, 0.55, PALE, 8); }, { sides, y: low.y + 2.3 });
  },

  // The plane from inside
  room(r) {
    const { pick, X, Z, H, beams, lamps, glow, walls } = r, low = pick(1.3, 5.2, 5.2), c = pick(5, 7.5, 11), up = pick(3, 4, 6);
    r.plain({ color: DARK });
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { for (let y = 0; y < H; y += 1.6) for (const [a, e, c] of [[0, 0.34, TAN], [0.34, 0, HONEY]]) { const v = a ? y + 0.8 : y; quad(b, [0, v, a + 0.03], [l, v, a + 0.03], [l, v + 0.8, e + 0.03], [0, v + 0.8, e + 0.03], c); }; });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.8, 7.2, 9.4), frame: BLUE, out: 0.8 });
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let i = 0; i < 6; i++) { const t = pick(8, 10, 12) + i * 9.5, x = s === 'left' ? l - t : t, y = H - 3.2; for (const [k, q, d, e] of [[BLUE, 2.3, 0.6, b], [SKY, 1.8, 0.7, g]]) roll(e, x, y, 0, d, q, k); for (const m of [-0.5, 0.5]) g.ball(0.7 + m / 5, { color: WHITE, at: [x + m, y - 0.4, 0.7], scale: [1, 1, 0.2] }, 7, 5); } }, [walls, glow]);
    r.shell((u, v) => sin(v * PI) * up, { y: H, nx: 12, nz: 16, color: (i, k) => (k === 4 || k === 11 ? RED : k === 5 || k === 10 ? BLUE : i % 2 ? CANVAS : SAND), end: TAN });
    for (let x = -28; x < X; x += pick(8, 7, 6)) path(beams, line(13, (i) => [x, H + sin(i / 12 * PI) * up - 0.4, (i / 6 - 1) * Z]), 0.8, DARK);
    // lamps like propellers
    for (let x = -20; x < X - 4; x += pick(12, 10.5, 12)) for (const z of pick([-7, 7], [-10, 0, 10], [-14, 0, 14])) put(lamps, { at: [x, H + sin((z / Z + 1) / 2 * PI) * up - 1.4, z] }, (b) => { for (const a of [0, 2.1, 4.2]) b.box(0.7, 0.14, 2.4, { color: WHITE, at: [sin(a) * 1.3, 0, cos(a) * 1.3], rot: [0, a, 0] }); });
  },

  // Beavers in planes of wood over the lake with the smoking island
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f8fe0', '#d8f2ff'); disk(LIT, 250, 50, 24); for (const x of [60, 390, 690, 960]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, x % 4 ? 60 : 40, q ? 14 : 21);
    for (let i = 0; i < 30; i++) disk(i % 2 ? MOSS : LEAF, i * 36, 178, 26, 20 + i % 3 * 7); box(LAKE, 0, 190, w, 70);
    for (let i = 0; i < 4; i++) disk(WHITE, 552 + i * i * 6, 56 - i * 13, 9 + i * 4);
    disk(SHADE, 512, 206, 170, 22); poly(STONE, [[460, 200], [530, 72], [566, 72], [640, 200]]); for (let i = 0; i < 40; i++) { const v = i * 37 % 100; disk(i % 2 ? SHADE : BOULDER, 548 + (i * 53 % 100 / 50 - 1) * (14 + v * 0.66), 84 + v * 1.12, 7, 5); }
    poly(FIRE, [[530, 72], [566, 72], [560, 82], [536, 82]]);
    box(WHITE, 380, 140, 74, 50); poly(ROOF, [[372, 140], [417, 118], [462, 140]]); for (let i = 0; i < 3; i++) { box(GLASS, 390 + i * 22, 154, 11, 24); disk(INK, 392 + i * 34, 206, 11, 12); }
    const plane = (x, y, s, c) => {
      const p = (k, l, m) => poly(k, l.map(([a, e]) => [x + a * s, y + e * s]), m && m * s), o = (k, a, e, q, f = q) => disk(k, x + a * s, y + e * s, q * s, f * s);
      p(DARK, [[62, -2], [84, -30]], 20); for (const e of [-9, 0, 9]) p(e ? WOOD : HONEY, [[-50, e], [56, e * 0.4]], 11); o(FUR, -10, -34, 19, 18); o(FUR, 2, -50, 6); o(PALE, -24, -28, 11, 8); o(INK, -33, -32, 4); box(WHITE, x - 30 * s, y - 22 * s, 8 * s, 9 * s); o(INK, -16, -38, 3.5); p(BLUE, [[-26, -46], [8, -40]], 5); o(SKY, -20, -47, 7);
      p(RED, [[6, -24], [40, -32]], 8); p(c, [[-30, 2], [18, 2], [34, 24], [-14, 24]]); o(BLUE, -56, 0, 8, 17); p(RED, [[-66, -34], [-66, 34]], 7); o(DARK, -24, 32, 9);
    };
    plane(150, 150, 1.15, RED); plane(310, 92, 0.75, BLUE); plane(760, 110, 0.95, BLUE); plane(910, 168, 1.1, RED);
  },
};
