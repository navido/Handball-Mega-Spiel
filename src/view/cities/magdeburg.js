// Magdeburg: the Halbe-Halbe-Halle. In 1657 Otto von Guericke pressed two half balls of copper together and pumped the air out. Not even sixteen horses could pull them apart.
// The stadium IS this ball, sunk in the meadow: two halves of riveted copper plates, a thick double ring of brass with bolts between them, and a team of horses on each side.
// The seam runs from the corner beside the entrance over the top to the far corner, so it is seen from the long side and from the front.
// A flat cap with two horses on each side, then four, then almost a whole ball with eight and the air pump. Inside two half balls stand open in the corners.
import { beam, beast, block, brush, copies, disc, extrude, face, gabled, gableRoof, nave, path, post, put, quad, ringOf, road, spread, tower, tree, tube, wheel, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#15924c', RED = '#e0313d', WHITE = '#ffffff', BRASS = '#f2bd45', GOLD = '#c98a24', DARK = '#5a2f1e', LIT = '#ffe27a', IRON = '#3d3540';
const COPPER = ['#bf6638', '#cc7344', '#dc8a5c', '#f0b48e', '#ffe2c8'], ROSE = ['#7a3b28', '#8a4630', '#9e5538', '#bd7450', '#e5aa86'], STONE = '#d6c199', SHADE = '#9c8560', GLASS = '#34506e', SLATE = '#66757f', TILES = '#b4503a', GRASS = '#84b95c', ELBE = '#3c9ad6', SPIRE = '#a08c68', STEP = '#c97a4c', SAND = '#e2cf9f', HORSES = ['#b06a3c', '#d08c50', '#96583a', '#e0ac70'], MANE = '#3a2219';

// Riveted plates on any surface. colors = from dark to bright: the plates that look to the light shine like metal. P(u, v) = a point of it, u and v from 0 to 1, n x m plates. The side that is seen has u to the right and v up.
// q = size of the rivets, hole(i, j) = a round window in this plate, on the Builder l
const plates = (b, P, n, m, colors, { q = 0.35, hole, l } = {}) => {
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => P(u / n, v / m)); if (c.every((p) => p[1] < 0)) continue;
    const sub = (p, e) => p.map((v, k) => v - e[k]), cross = (p, e) => [p[1] * e[2] - p[2] * e[1], p[2] * e[0] - p[0] * e[2], p[0] * e[1] - p[1] * e[0]], unit = (p) => p.map((v) => v / Math.hypot(...p));
    const N = unit(cross(sub(c[2], c[0]), sub(c[3], c[1]))), at = (u, v, off) => [0, 1, 2].map((k) => { const w = (c[0][k] * (1 - u) + c[1][k] * u) * (1 - v) + (c[3][k] * (1 - u) + c[2][k] * u) * v + N[k] * off; return k === 1 ? Math.max(w, 0) : w; });
    const four = (u, v, e, f, off, color, B = b) => quad(B, at(u - e, v - f, off), at(u + e, v - f, off), at(u + e, v + f, off), at(u - e, v + f, off), color), W = Math.hypot(...sub(c[1], c[0])), H = Math.hypot(...sub(c[3], c[0]));
    four(0.5, 0.5, 0.5, 0.5, 0, DARK); four(0.5, 0.5, 0.5 - q * 0.3 / W, 0.5 - q * 0.3 / H, q * 0.3, colors[Math.floor((i * 3 + j * 5 + (i * j) % 3) % 4 * 0.5 + 3 * Math.max(0, N[1] * 0.7 + N[2] * 0.5 - N[0] * 0.5) ** 7)]);
    if (j < m - 1 || m < 4) for (const u of [0.13, 0.5, 0.87]) for (const v of [0.13, 0.87]) four(u, v, q / W, q / H, q * 0.6, BRASS);
    if (hole?.(i, j)) for (const [r, off, color, B] of [[0.36, 0.5, BRASS, b], [0.25, 0.6, LIT, l]]) { const s = Math.min(W, H) * r; face(B, ringOf(12, { rx: s / W, rz: s / H }).map(([u, v]) => at(0.5 + u, 0.5 + v, off)), N, color); }
  }
};
// The brass ring of a half ball, upright, in the plane z = 0: half sizes rx and ry, its middle at the height y, w = width, zs = [from, to] of each ring, cut off at the ground
const ring = (b, rx, ry, y, w, zs, n = 44) => {
  const a = Math.asin(-y / ry), on = (k, m) => { const t = a + (PI - 2 * a) * k / n; return [Math.cos(t) * (rx + m), Math.max(0, y + Math.sin(t) * (ry + m))]; }, all = [...Array(n + 1).keys()];
  zs.forEach(([from, to]) => extrude(b, [...all.map((k) => on(k, w)), ...all.reverse().map((k) => on(k, -w))], { from, to, color: BRASS, edge: '#ffd873' }));
  for (let k = 1; k < n; k += 2) { const [u, v] = on(k, w * 0.45); tube(b, [[u, v, zs[0][0] - w * 0.25], [u, v, zs[zs.length - 1][1] + w * 0.25]], w * 0.3, IRON, { seg: 6 }); }
};
// The ball in the three sizes: x = its middle, y = height of the middle, r = half sizes. K = direction across the seam
const ballOf = (pick) => ({ x: pick(-3, 2, 9), y: pick(0, 5, 11), r: [pick(34, 39, 46), pick(19, 27, 35), pick(24, 27, 36)] }), K = Math.SQRT1_2, reach = (r) => 1 / Math.hypot(K / r[0], K / r[2]);
// A pair of horses, t metres from the ball, s = side of the ball. They lean forward and pull
const pair = (b, { x, r }, s, t) => put(b, { at: [x + s * K * (reach(r) + t), 0, s * K * (reach(r) + t)], turn: s > 0 ? PI / 4 : -PI * 0.75 }, (c) => {
  for (const q of [-1, 1]) {
    put(c, { at: [q * 1.9, 0.1, 0], scale: 3, rot: [0.1, 0, 0] }, (d) => { beast(d, { color: HORSES[Math.round(t + q + s + 9) % 4], dark: '#8a5434', leg: 1.1, fat: 0.4, neck: [0.5, 0.85], head: 0.27, tail: [-0.3, -0.5] }); d.box(0.14, 1.1, 0.3, { color: MANE, at: [0, 2.1, 0.78], rot: [0.53, 0, 0] }); beam(d, [0, 2.3, 1.2], [0, 2.02, 1.66], 0.26, MANE); d.box(0.78, 0.42, 0.8, { color: q * s > 0 ? GREEN : RED, at: [0, 1.56, -0.1] }); d.box(0.62, 0.8, 0.16, { color: BRASS, at: [0, 1.55, 0.66], rot: [-0.3, 0, 0] }); });
    path(c, [[q * 0.6, 4, 2], [q * 0.6, 4, -4]], 0.35, SAND);
  }
});

export default {
  id: 'magdeburg',
  name: { de: 'Halbe-Halbe-Halle', en: 'Half-and-Half Hall' }, hello: { de: 'HAU RUCK!', en: 'PULL! PULL!' }, colors: [GREEN, RED],
  look: { out: '#17804a', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'grey', weather: null, mist: ['#ccd6de', 0.004, 8, 0.0007] }, light: 'warm', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 18) }),

  // Meadows at the Elbe, and the old town beside the cathedral
  ground({ ground, land, rnd, free, pick, size }) {
    disc(ground, 0, 0, 720, 720, '#84b95c'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), '#93c468');
    for (const [m, c] of [[7, SAND], [0, ELBE]]) road(ground, [[-420, -150], [-150, -165], [0, -205], [190, -215], [460, -170]], 34 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    copies(land, Array.from({ length: 18 }, (_, i) => ({ at: [i < 9 ? 128 + i * 12 : -150 + i * 11.5, 0, i < 9 ? -142 + i * 3 : -128 - (i % 3)], turn: -0.1, light: 0.86 + (i * 3 % 4) * 0.06 })), (b) => gabled(b, { w: 10, h: 9, d: 11, top: 7, wall: '#f0dfba', roof: TILES }));
    if (size > 2) for (const s of [-1, 1]) for (const t of [30, 38]) pair(land, ballOf(pick), s, t);
    spread(rnd, 52, [-190, -210, 280, 170], (x, z) => free(x, z, 22) && Math.hypot(x - 88, z + 124) > 46 && !(z < -112) && Math.abs(x - z) > 24, (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const ball = ballOf(pick), { x, y, r } = ball, R = reach(r), w = pick(1.7, 2.1, 2.7), T = pick(1.3, 1.7, 2.2);
    for (const [m, c] of [[9, '#96c86c'], [4, SAND]]) disc(ground, x, 0, r[0] + m, r[2] + m, c);
    // the two halves. Their plates run around the iron ring on each side, like on the real ones
    for (const s of [-1, 1]) {
      const P = (u, v) => { const a = -s * u * PI * 2, t = v * PI / 2, c = Math.cos(a) * Math.cos(t), n = s * Math.sin(t); return [x + (n - c) * K * r[0], y + Math.sin(a) * Math.cos(t) * r[1], (n + c) * K * r[2]]; };
      plates(shell, P, pick(24, 28, 32), pick(5, 6, 7), s > 0 ? COPPER : ROSE, { q: pick(0.34, 0.4, 0.46), l: lamp, hole: (i, j) => size > 1 && j === 1 && i % 2 });
      // the iron ring, the ropes and the horses
      const e = Math.asin((5.5 - y) / r[1]) || 0, d = R * Math.cos(e);
      put(shell, { at: [x + s * K * d, 5.5, s * K * d], turn: s > 0 ? PI / 4 : -PI * 0.75 }, (b) => {
        b.ball(2.4, { color: BRASS, at: [0, 0, 0], scale: [1, 1, 0.6] }, 14, 8); tube(b, [...Array(11).keys()].map((i) => [Math.cos(i * PI / 5) * 1.7, -0.6, 2.2 + Math.sin(i * PI / 5) * 1.7]), 0.4, IRON);
      });
      const at = (t, h) => [x + s * K * t, h, s * K * t]; path(shell, [at(d + 3.4, 4.9), at(R + 3, 4.4)], 0.9, SAND);
      for (const t of pick([7.7], [5.6, 12.4], [5.6, 12.4])) pair(shell, ball, s, t);
    }
    // the seam
    put(shell, { at: [x, 0, 0], turn: PI * 1.25 }, (b) => ring(b, R, r[1], y, w, [[-T, -0.25], [0.25, T]]));
    // the door: a round hatch, its lid stands open. Above it the valve, through which the air went out
    const h = pick(4.6, 5.2, 6), c = h + 0.1; tube(shell, [[-30, c, 0], [-42, c, 0]], h + 1, GOLD, { seg: 24 });
    put([shell, lamp], { at: [-42, 0, 0], turn: -PI / 2 }, ([b, l]) => { ring(b, h + 0.4, h + 0.4, c, 1, [[-1, 0.7]], 32); face(l, ringOf(24, { rx: h }).map(([u, v]) => [u, v + c, 0.1]), [0, 0, 1], '#ffdc8a'); });
    put(shell, { at: [-42.4, c, -h - 1.6], turn: 2.3 }, (b) => put(b, { at: [h * 0.62, 0, 0], scale: [0.62, 0.95, 1] }, (q) => { tube(q, [[0, 0.2, -0.5], [0, 0.2, 0.5]], h, BRASS, { seg: 20 }); for (const z of [-0.7, 0.7]) put(q, { at: [0, 0, z] }, (f) => wheel(f, { r: h * 0.5, n: 6, color: RED })); }));
    const top = c + h + 1; post(shell, -38.5, top - 1, 0, 1.5, 7.4, GOLD, 1.1, 12); put(shell, { at: [-38.5, top + 6.6, 0], turn: -PI / 2 }, (b) => wheel(b, { r: pick(3, 3.5, 4.2), n: 6, t: 0.8, color: RED, hub: BRASS }));
    sign({ at: [-43, top + 1.5, 0], w: pick(14, 15.5, 18), h: pick(2.6, 2.9, 3.4), back: GREEN });
    if (size > 2) { // the air pump
      tower(shell, { at: [-43, 17], seg: 14, parts: [[1, 3.4, IRON], [7, 2.1, BRASS], [1, 2.5, GOLD], [5, 0.5, IRON]] });
      put(shell, { at: [-45.8, 6, 17], turn: -PI / 2 }, (b) => wheel(b, { r: 3.6, n: 6, color: RED, hub: BRASS })); tube(shell, [[-43, 3, 17], [-38, 2, 16], [-33, 4, 14]], 0.8, GOLD);
    }
  },

  landmark: {
    name: { de: 'Magdeburger Dom', en: 'Magdeburg Cathedral' }, at: [92, -126], turn: -0.35,
    build({ land }) { // it looks to +z, like everything in a landmark
      const o = { h: 18, rise: 10, color: STONE, shade: SHADE, roof: SLATE, lit: [land, GLASS] }, glass = (wall, n, y, w, h, c = GLASS, frame) => windows(land, wall, { n, y, w, h, round: 'point', color: c, frame }), gable = (box, y, h, axis) => gableRoof(land, box, { y, h, axis, color: SLATE, ends: STONE, rim: STONE, over: 0.1 });
      for (const s of [-1, 1]) {
        // two equal towers: square below, eight sides above, spires of stone
        const x = s * 8.6; tower(land, { at: [x, 0], parts: [[11, 4.8, STONE], [0.9, 5.2, SHADE], [11, 4.6, STONE], [0.9, 5, SHADE]] });
        tower(land, { at: [x, 0], y: 23.8, seg: 8, parts: [[7.5, 4, STONE], [0.8, 4.4, SHADE], [6, 3.5, STONE], [0.8, 3.8, SHADE]], roof: { h: 13, color: SPIRE, tip: SHADE } });
        for (const q of [-1, 1]) for (const e of [-1, 1]) tower(land, { at: [x + q * 4, e * 4], y: 23.8, parts: [[2.5, 0.6, STONE]], roof: { h: 3, color: SHADE, tip: SHADE } });
        for (const [y, h] of [[2, 8], [13.4, 8.4], [25, 5.6], [33, 4.4]]) { const z = y > 30 ? 3.4 : y > 20 ? 3.85 : 4.85; for (const wall of [[[x - 4, z], [x + 4, z]], [[x + s * z, s * 4], [x + s * z, -s * 4]]]) glass(wall, y > 20 ? 1 : 2, y, 1.7, h); }
        // the side aisle with its row of gables
        for (let i = 0; i < 5; i++) { const z = -9 - i * 6.6, a = s * 9; block(land, a - 3, 0, z - 3.1, a + 3, 9, z + 3.1, STONE); gable([a - 3, z - 3.1, a + 3, z + 3.1], 9, 5, 'x'); glass([[s * 12, z + s * 3], [s * 12, z - s * 3]], 1, 2, 2.6, 8); }
      }
      // the narrow front between the towers with the portal and the large window
      block(land, -3.8, 0, -5, 3.8, 27, 4.6, STONE); gable([-3.8, -5, 3.8, 4.6], 27, 7.5, 'z');
      const front = [[-3.8, 4.6], [3.8, 4.6]]; glass(front, 1, 0, 4.2, 8.5, DARK, [land, SHADE]); glass(front, 1, 11, 4.4, 12, GLASS, [land, SHADE]); glass(front, 3, 24.6, 1.2, 4);
      put(land, { at: [0, 0, -4] }, (b) => nave(b, { w: 13, l: 54, n: 8, ...o }));
      put(land, { at: [-14, 0, -45], turn: -PI / 2 }, (b) => nave(b, { w: 11, l: 28, n: 3, ...o }));
      tower(land, { at: [0, -45], y: 26, seg: 8, parts: [[4, 1.2, SLATE]], roof: { h: 8, color: SLATE } });
    },
  },

  // Steps of copper behind a rail of brass. The seats are half and half, like the shirt and like the ball
  stands({ tier, pick, size, rail, along, ribbon, solid, niche, free, glow }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, rows = pick(4, 6, 6), o = { run: 1, color: ['#b8683e', STEP], edge: BRASS, corner: false, paint: (u, row, side) => { const d = side === 'far' ? u : u - 5; return Math.abs(d) < 1.1 ? BRASS : d < 0 ? GREEN : RED; } };
    const low = tier({ ...o, rows, rise: 0.58, sides: all });
    rail(0.14, 1.15, BRASS, { t: 0.24, sides: all, gaps: true }); along(0.17, 1.9, (u, side, p) => free(u, side, 1.1) && solid.box(0.4, 0.4, 0.4, { color: IRON, at: p }), { y: 1.15, sides: all });
    // two half balls in the corners, open to the court, with fans inside
    const R = pick(3.5, 5.3, 7.6), y = R * 0.8;
    niche([solid, glow], ([b, l], q, sit) => {
      plates(l, (u, v) => { const a = u * PI * 2, t = v * PI / 2; return [Math.cos(a) * Math.cos(t) * R, y + Math.sin(a) * Math.cos(t) * R, -Math.sin(t) * R * 0.85]; }, 16, pick(3, 4, 4), q > 0 ? COPPER : ROSE, { q: 0.14 });
      ring(b, R, R, y, R * 0.1, [[-0.1, 0.5]], 32);
      for (let j = 0; j < size; j++) { const h = pick(0.9, 1.7, 3) + j * 1.2, z = -j * 1.1, W = Math.sqrt(R * R - (h - y) ** 2) * 0.9; block(b, -W, 0, z - 1.5, W, h, z - 0.1, j % 2 ? STEP : GOLD); const n = Math.floor((W * 2 - 0.6) / 0.95); for (let i = 0; i < n; i++) sit((i - (n - 1) / 2) * 0.95, h, z - 0.7); }
    }, { m: pick(2.9, 4.7, 7.2) });
    if (size < 3) return;
    const d = low.d + 0.7, h = low.y + 2.8; tier({ ...o, at: d, rows: 5, y: h, rise: 0.72, sides, float: 1 });
    rail(d - 0.1, h + 0.8, BRASS, { sides, t: 0.13 }); ribbon(d - 0.14, h - 0.9, 0.8, [GREEN, LIT, RED, LIT], { sides, len: 2 });
  },

  // Inside the ball: riveted plates on the walls, and ribs that run up to a ring of light
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3, 6, 10), low = pick(1.2, 4.9, 5), p = [[-45, -Z], [X - C, -Z], [X, C - Z], [X, Z - C], [X - C, Z], [-45, Z]], up = pick(3, 4, 6), cx = 2;
    const roof = (x, z) => up * (1 - (z / Z) ** 2) * (1 - ((x - cx) / (x > cx ? X - cx : 47)) ** 2);
    for (let i = 0; i < 5; i++) { const [a, e] = [p[i], p[i + 1]], d = [e[0] - a[0], e[1] - a[1]]; plates(walls, (u, v) => [a[0] + d[0] * u, v * H, a[1] + d[1] * u], Math.round(Math.hypot(...d) / 5), 3, i < 2 ? ROSE : COPPER, { q: 0.2, l: glow, hole: (_, j) => j > 1 && i !== 2 }); }
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + pick(6.6, 7.4, 9), frame: BRASS, out: 0.7 });
    r.shell((u, v) => roof(-45 + (X + 45) * u, (2 * v - 1) * Z), { nx: 16, nz: 12, color: (i, k) => (k < 6 ? ROSE : COPPER)[1 + i % 2] });
    for (let k = 0; k < 14; k++) { const c = Math.cos(k / 7 * PI), s = Math.sin(k / 7 * PI), R = Math.min((c > 0 ? X - cx : 40) / Math.abs(c), Z / Math.abs(s)); path(beams, [0.18, 0.45, 0.72, 0.99].map((f) => { const x = cx + c * R * f, z = s * R * f; return [x, H + roof(x, z) - 0.4, z]; }), 0.7, BRASS); }
    r.ring({ x: cx, rx: pick(6, 7.5, 10), rz: pick(5, 6, 8), y: H + up - 1.6, w: 1.2, color: '#fff3c4' });
    copies(lamps, Array.from({ length: 14 }, (_, k) => ({ at: [cx, H + up * 0.35, 0], turn: (k + 0.5) * PI / 7 })), (b) => b.box(Z * 0.34, 0.15, 0.7, { color: '#fff0c0', at: [Z * 0.66, 0, 0] }));
  },

  // Two teams of horses pull at the ball, and behind it stands the cathedral
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4f9be0', '#e4f3fb'); for (const x of [80, 300, 730, 950]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 44, 21 - q * q / 99);
    for (let i = 0; i < 24; i++) { const x = i * 45; if (Math.abs(x - 512) > 190) { box('#f0dfba', x, 138, 36, 50); poly(TILES, [[x - 4, 140], [x + 18, 114], [x + 40, 140]]); box(GLASS, x + 13, 150, 10, 14); } }
    box(ELBE, 0, 176, w, 20); box(GRASS, 0, 190, w, 70);
    // the cathedral
    box(SHADE, 560, 90, 150, 100); poly(SLATE, [[545, 92], [560, 56], [700, 56], [716, 92]]); for (const x of [610, 645, 680]) box(GLASS, x, 108, 10, 46);
    box(STONE, 482, 70, 60, 120); poly(STONE, [[486, 72], [512, 36], [538, 72]]); disk(GLASS, 512, 84, 12, 22);
    for (const x of [462, 562]) { box(STONE, x - 24, 84, 48, 110); box(STONE, x - 19, 48, 38, 40); poly(SPIRE, [[x - 19, 47], [x, 4], [x + 19, 47]]); for (const q of [-10, 10]) box(GLASS, x + q - 4, 96, 8, 32); box(GLASS, x - 4, 56, 8, 22); }
    // the ball
    disk(ROSE[1], 512, 186, 66, 58); poly(COPPER[2], ringOf(30, { x: 512, z: 186, rx: 66, rz: 58 }).map(([u, v]) => [Math.max(u, 512), v]));
    box(GOLD, 500, 120, 24, 132); box(BRASS, 503, 120, 8, 132); box(BRASS, 514, 120, 8, 132); for (let i = 0; i < 6; i++) box(IRON, 497, 130 + i * 21, 30, 6);
    for (const q of [-1, 1]) {
      poly(SAND, [[512 + q * 66, 190], [512 + q * 440, 190]], 5);
      for (let i = 0; i < 4; i++) {
        const X = 512 + q * (130 + i * 94), c = HORSES[i], at = (...p) => p.map(([u, v]) => [X + q * u, v]);
        for (const [u, e] of [[-24, -36], [-16, -24], [18, 10], [24, 34]]) poly(MANE, at([u, 200], [e, 240]), 7); poly(MANE, at([-28, 184], [-42, 206]), 7); disk(c, X, 192, 33, 17); poly(c, at([22, 186], [40, 160]), 17); poly(c, at([40, 160], [56, 168]), 13); poly(MANE, at([20, 172], [34, 150]), 7); box(i % 2 ? RED : GREEN, X - 14, 174, 28, 20); disk(IRON, X + q * 43, 158, 2.5);
      }
    }
  },
};
