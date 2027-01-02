// Balingen: the Himmelbett-Arena. The stadium is a giant bed on a round rug in the night, and the moon himself sleeps in it under a patchwork quilt.
// A children's bed, then a bed with posts and slippers, then a four-poster bed with curtains, and stars that hang from its frame.
// Inside the curtains are closed, the canopy is full of stars, the stands are the quilt, and a little moon sleeps on a pillow in both corners.
import { arcOf, arcade, beam, blob, block, brush, copies, disc, extrude, fir, gabled, gableRoof, hill, loft, onWall, post, put, quad, rampart, ringOf, road, spread, starOf, tower, tube, windows } from '../kit/parts.js';

const PI = Math.PI, PINE = '#2f7a58', SAND = '#b9a684', RED = '#d3263a', INK = '#33303f', CREAM = '#fff0d0', WHITE = '#ffffff', MOON = '#ffd95c', AMBER = '#f5b93e', WOOD = '#8a4f34', DARK = '#6c4036', LIT = '#ffe08a', STONE = '#dccaa6', SLATE = '#434a5c', CAP = '#5f86f0';

// The quilt: squares of red, black and cream, and a yellow one now and then. It is the roof outside and the seats inside
const patch = (i, j) => ((i + j) % 2 ? RED : (i * 3 + j) % 8 === 2 ? MOON : i % 2 ? INK : CREAM);
// A soft cloth: P(i, j) = a point [x, y, z], smooth light over n x m fields
const cloth = (b, P, n, m, color) => {
  const diff = (p, q) => p.map((v, k) => v - q[k]), N = (i, j) => { const [a, c, d] = diff(P(i, j + 0.1), P(i, j - 0.1)), [e, f, g] = diff(P(i + 0.1, j), P(i - 0.1, j)), v = [c * g - d * f, d * e - a * g, a * f - c * e], l = Math.hypot(...v); return v.map((q) => q / l); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const at = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]]; quad(b, ...at.map((q) => P(...q)), color(i, j)); b.n.splice(-12, 12, ...at.flatMap((q) => N(...q))); }
};
// The sleeping moon with his nightcap, radius 1, looks to +z
const moon = ([b, l], seg = 28) => {
  l.ball(1, { color: MOON, at: [0, 0, 0] }, seg, seg * 0.7 | 0); for (const [x, y, z, r] of [[0.72, 0.36, 0.5, 0.17], [-0.3, 0.42, 0.8, 0.13], [-0.7, -0.52, 0.42, 0.18]]) l.ball(r, { color: AMBER, at: [x, y, z] }, 9, 6);
  for (const s of [-1, 1]) { tube(b, arcOf([s * 0.62, 0.14, 0.8], [s * 0.18, 0.14, 1], -0.17, 6), 0.045, INK, { seg: 5 }); b.ball(0.15, { color: '#f2738a', at: [s * 0.6, -0.2, 0.74] }, 9, 6); }
  l.ball(0.14, { color: AMBER, at: [0, 0, 1] }, 9, 6); tube(b, arcOf([-0.22, -0.28, 0.95], [0.22, -0.28, 0.95], -0.14, 6), 0.045, INK, { seg: 5 });
  tube(b, [[0, 0.5, -0.1], [0, 0.95, -0.14], [0.2, 1.3, -0.16], [0.62, 1.42, -0.1], [1, 1.14, 0], [1.14, 0.76, 0.1]], [0.9, 0.68, 0.46, 0.3, 0.2, 0.1], [CAP, WHITE], { seg: seg / 2 });
  blob(b, [0, 0.58, -0.1], [0.95, 0.17, 0.95], CAP, { seg, rows: 8 }); b.ball(0.22, { color: AMBER, at: [1.16, 0.62, 0.1] }, 9, 6);
};

export default {
  id: 'balingen',
  name: { de: 'Himmelbett-Arena', en: 'Dream Bed Arena' }, hello: { de: 'TRÄUMT SCHÖN!', en: 'SWEET DREAMS!' }, colors: [RED, INK],
  look: { out: '#34459c', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'night', low: '#5a7cc8', light: '#d4dcff', power: 1.05, fill: 0.8, land: '#b4bcf0', mist: ['#7088c8', 0.004, 7, 0.0003] }, light: 'warm', floor: 'violet',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Meadows below the edge of the Alb, the little town with its lights, and sheep that jump over a fence: count them!
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#6fae62'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), 14, '#7dbb6c');
    road(ground, [[-170, 0], [-40, 0]], 15, '#ead9b4'); road(ground, [[-420, -70], [-170, -88], [-30, -84], [60, -190], [300, -260]], 12, '#4a86d8');
    for (const [x, z] of [[-190, -300], [-20, -330], [330, -200]]) hill(land, x, z, { rx: 150, rz: 70, h: 24, color: '#3f7f5c', flat: 0.4 });
    copies(land, Array.from({ length: 20 }, (_, i) => ({ at: [-176 + (i % 10) * 17, 0, -112 - (i > 9) * 24 - i % 3 * 3] })), (b) => gabled(b, { panes: LIT, beams: WOOD }));
    for (let i = 0; i < 7; i++) {
      const t = i / 6, y = 0.3 + 11 * Math.sin(t * PI) ** 2;
      put(land, { at: [-16 + i * 10, y, 62], turn: -PI / 2, rot: [(0.5 - t) * Math.sin(t * PI) * -1.6, 0, 0], scale: 1.5 }, (b) => {
        for (const [x, w, z] of [[0, 1.6, 0], [-0.9, 2, -1], [0.9, 2, 0.9], [0, 2.4, 1], [0, 2.4, -1]]) b.ball(1.4, { color: CREAM, at: [x * 0.7, w + 0.6, z] }, 8, 6);
        b.ball(0.8, { color: INK, at: [0, 3.5, 2.5], scale: [0.85, 1, 1.2] }, 8, 6); for (const x of [-0.8, 0.8]) { b.ball(0.5, { color: INK, at: [x * 1.2, 3.9, 2.1], scale: [1, 0.4, 0.5] }, 6, 4); for (const z of [-1.1, 1.1]) beam(b, [x, 1.4, z], [x, 0, z * 1.5], 0.4, INK); }
      });
    }
    for (const z of [55, 62, 69]) block(land, 13.3, 0, z - 0.6, 14.7, 7.5, z + 0.6, WHITE); for (const y of [2.4, 5.2]) block(land, 13.6, y, 53, 14.4, y + 1.2, 71, WHITE);
    spread(rnd, 60, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 100, z + 148) > 62 && !(z < -72 && x < 20) && !(z > 44 && z < 90 && x < 90) && !(x < -40 && Math.abs(z) < 26), (x, z) => fir(land, x, z, rnd(1.6, 2.5), PINE));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(34, 43, 53), Z = pick(22, 27, 34), top = pick(12, 15.5, 18.5), y0 = pick(4.5, 5.4, 6.6), R = pick(6.4, 8.2, 10), head = pick(24, 34, 46), cx = (x1 - 37) / 2, W = pick(3, 3.4, 4);
    // the rug
    [WHITE, RED, CREAM, '#e0556a', CREAM].forEach((c, i) => disc(ground, cx, 0, x1 / 2 + 36 - i * 4, Z + 19 - i * 4, c, 0, 48));
    // frame, mattress, and warm light from below the bed
    block(shell, -35, 0, -Z + 2, x1 - 1.2, top - 1, Z - 2, DARK); blob(shell, [cx, (top + y0) / 2, 0], [x1 - cx - 0.6, (top - y0) / 2 + 0.6, Z], WHITE, { e: 9, seg: 48 });
    for (const s of [-1, 1]) {
      const wall = s > 0 ? [[-36, Z - 1.6], [x1 - 0.6, Z - 1.6]] : [[x1 - 0.6, 1.6 - Z], [-36, 1.6 - Z]];
      arcade(shell, wall, { n: pick(7, 8, 9), h: y0, depth: 1, pier: 0.3, color: WOOD, edge: DARK, pane: [lamp, LIT] }); onWall(shell, wall, (b, l) => { block(b, 0, y0, -1, l, y0 + W, 2, WOOD); block(b, 0, y0 + W, -1, l, y0 + W + 0.5, 2.2, AMBER); });
    }
    // the quilt with the sleeper below it: feet, legs and a round belly. u = along the bed, v = across and down at both sides
    const bump = (x, z, h, a, c) => h * Math.exp(-(((x) / a) ** 2) - ((z / c) ** 2)), S = pick(7, 7.6, 8.4), n = Math.round((x1 - R * 1.3 + 34) / S), m = Math.round((Z + top * 0.4) / S) * 2, hang = m * S / 2 - Z, r = 3;
    cloth(shell, (i, j) => {
      const x = -34.5 + i * S / 3, v = (j / 3 - m / 2) * S, a = Math.abs(v), q = Math.sign(v), puff = 1.3 * Math.sqrt(Math.abs(Math.sin(i / 3 * PI) * Math.sin(j / 3 * PI)));
      const hills = pick(0.8, 1, 1.2), up = (bump(x + 26, a - 7, 4, 6, 6) + bump(x - cx - 3, v, 5, 22, 14)) * hills;
      if (a < Z - r) return [x, top + 0.5 + puff + up, v]; const t = Math.min(PI / 2, (a - Z + r) / r), d = Math.max(0, a - Z + r - r * PI / 2);
      return [x, top + 0.5 - r + Math.cos(t) * (r + puff) + up - d + Math.sin(x * 0.5) * d * 0.06, q * (Z - r + 0.8 + Math.sin(t) * (r + puff) + Math.sin(x * 0.7) * d * 0.1)];
    }, n * 3, m * 3, (i, j) => (i > n * 3 - 4 ? WHITE : patch(i / 3 | 0, j / 3 | 0)));
    // foot of the bed with the door, and the headboard. Both have a wave on top
    const board = (x, h, rise, w, d) => { const line = (k) => [[-w + k, 0], ...Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [t * (w - k), h + rise * (Math.cos(t * PI) + 1) / 2 - k]; }), [w - k, 0]]; extrude(shell, line(0), { axis: 'x', from: x, to: x + d, color: WOOD, edge: AMBER }); extrude(shell, line(1.6), { axis: 'x', from: x - 0.25, to: x, color: DARK, edge: AMBER }); };
    board(-37, top - 0.5, pick(2.5, 3, 4), Z, 2.6); board(x1 - 3, head - pick(5, 7, 9), pick(5, 7, 9), Z, 3);
    const star = (x, y, z, k) => extrude(lamp, starOf(5, k).map(([u, v]) => [u + z, v + y]), { axis: 'x', from: x, to: x + 0.6, color: MOON, edge: AMBER });
    for (const s of [-1, 1]) {
      for (const [z, k] of [[0.6, 2.4], [0.84, 1.6]]) star(-37.8, top * (k > 2 ? 0.62 : 0.34), s * Z * z, k * (0.7 + size * 0.15)); star(x1 - 3.8, head - R, s * Z * 0.68, R * 0.3);
      // posts, pillows
      for (const [x, h] of [[-36, pick(14, 21.5, 35)], [x1 - 1.6, pick(18, 30, 35)]]) { post(shell, x, 0, s * Z, W * 0.5, h, WOOD, W * 0.42, 12); if (size > 1) shell.ball(W * 0.72, { color: AMBER, at: [x, h + W * 0.3, s * Z] }, 14, 10); for (const y of [y0, top]) post(shell, x, y, s * Z, W * 0.62, 0.9, AMBER); }
      blob(shell, [x1 - R * 0.85, top + R * 0.62, s * Z * 0.5], [R * 0.42, R * 0.75, Z * 0.46], WHITE, { e: 3, rot: [0, 0, -0.35] });
      if (size > 1) put(shell, { at: [cx + s * 9 - 10, 0, Z + 5.4], turn: PI / 2 + s * 0.12, scale: pick(1, 1, 1.1) }, (b) => { // slippers
        blob(b, [0, 0.5, 0], [2.6, 0.9, 7], CREAM); blob(b, [0, 1.6, 2.6], [2.7, 2.6, 4.4], RED, { low: 0 }); b.ball(1.3, { color: WHITE, at: [0, 3.8, 4] }, 10, 7);
      });
      if (size < 3) continue;
      // the four-poster bed: a frame, curtains that are tied to the posts, stars
      block(shell, -36.6, 34, s * Z - 0.6, x1 - 1.1, 35.2, s * Z + 0.6, WOOD); for (const x of [-36, x1 - 1.6]) loft(shell, [[y0 + 4, 3, 3, RED], [17, 1.9, 1.9, RED], [18, 2.2, 2.2, AMBER], [19, 1.9, 1.9, RED], [34, 4.2, 4.2]], { seg: 14, at: [x, 0, s * Z] });
      for (let i = 0; i < 4 - s; i++) { const x = -24 + i * 12.5, y = 29 - i % 2 * 3; post(shell, x, y, s * Z, 0.1, 34 - y, AMBER, 0.1, 4); put(lamp, { at: [x, y - 1, s * Z] }, (b) => extrude(b, starOf(5, 2.1), { from: -0.4, to: 0.4, color: MOON, edge: AMBER })); }
    }
    if (size > 2) for (const x of [-36, x1 - 1.6]) block(shell, x - 0.55, 34.1, 0.3 - Z, x + 0.55, 35.1, Z - 0.3, WOOD);
    // the moon, and what he says in his sleep
    put([shell, lamp], { at: [x1 - R * 1.75, top + R, 0], turn: 0.5 - PI / 2, scale: R, rot: [-0.18, 0, 0] }, moon);
    [0.24, 0.34, 0.46].forEach((k, i) => put(lamp, { at: [x1 - R * 1.6, top + R * (1.4 + i * 0.4), R * (1.45 + i * 0.5)], turn: 0.5 - PI / 2, scale: R * k }, (b) => extrude(b, [[0, 0], [1, 0], [1, 0.24], [0.4, 0.24], [1, 0.8], [1, 1], [0, 1], [0, 0.76], [0.6, 0.76], [0, 0.2]], { to: 0.25, color: WHITE, edge: '#a8c0ff' })));
    const w = pick(7, 8, 9), h = pick(7, 8.5, 10.5); arcade(shell, [[-37.5, -w], [-37.5, w]], { n: 1, h, depth: 4, pier: 0.3, color: WOOD, edge: AMBER, pane: [lamp, LIT] }); blob(shell, [-39.2, h + 0.6, 0], [3, 1.3, w + 1.4], CREAM, { e: 3 });
    sign({ at: [-41.6, h + pick(2.6, 3, 3.5), 0], w: w * 1.9, h: pick(2.9, 3.2, 3.8), back: RED });
  },

  landmark: {
    name: { de: 'Burg Hohenzollern', en: 'Hohenzollern Castle' }, at: [100, -148], turn: -0.3, scale: 0.97,
    build({ land, glow, rnd }) { // a mountain like a cone, and on top a crown of slim towers
      loft(land, [[-0.5, 48, 46, '#4d8f63'], [9, 34, 33, '#3f7f5c'], [26, 16.5, 14, '#8aa880'], [26, 0, 0]], { seg: 24 });
      spread(rnd, 110, [-46, -46, 46, 46], (x, z) => Math.hypot(x, z) > 20 && Math.hypot(x, z) < 45, (x, z) => fir(land, x, z, rnd(0.9, 1.3), PINE, '', 39 - Math.hypot(x, z) * 0.87));
      rampart(land, ringOf(9, { rx: 17.5, rz: 14 }), { y: 23, h: 6, color: SAND, top: STONE, r: 2.2 });
      const roof = (x0, z0, x1, z1, h, up, axis) => { block(land, x0, 25, z0, x1, h, z1, STONE); gableRoof(land, [x0, z0, x1, z1], { y: h, h: up, axis, over: 0.3, color: SLATE, ends: STONE }); windows(glow, [[x0, z1], [x1, z1]], { n: Math.round((x1 - x0) / 2.6), y: h - 4.4, w: 1, h: 2.6, round: 'point', color: LIT }); };
      roof(-12, -5, 9, 2, 36, 6, 'x'); roof(-12, -2, -6, 8, 34, 6, 'z'); roof(5, -2, 11, 8, 35, 6, 'z');
      for (const [x, z, r, h, up] of [[-13, 7, 2.2, 33, 5], [-8, 3, 1.3, 38, 7], [0, -4, 1.5, 40, 8], [4, 3, 1.4, 43, 8], [12, 7, 2.1, 36, 7], [10, -3, 2, 46, 8], [-12, -4, 1.7, 37, 6]]) { tower(land, { at: [x, z], y: 25, seg: 8, parts: [[h - 27, r, STONE], [2, r * 1.3, SAND]], roof: { h: up, color: SLATE } }); windows(glow, [[x - 1, z + r], [x + 1, z + r]], { n: 1, y: h - 6, w: 0.9, h: 2.6, round: 'point', color: LIT }); }
    },
  },

  // The stands are the quilt: a small pillow for everybody, in squares
  stands({ tier, pick, size, rail, ribbon, solid, X, Z }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, rows = pick(4, 6, 6), o = { run: 1, color: ['#d9ccea', '#c8bae0'], edge: WHITE, corner: false, seat: ([x, y, z], f, p) => solid.box(0.84, 0.6, 0.24, { color: patch((p.u + 48) / 2.94 | 0, p.row / 2 | 0), at: [x - Math.sin(f) * 0.36, y + 0.4, z - Math.cos(f) * 0.36], rot: [0, f, 0] }) };
    const low = tier({ rows, rise: 0.58, sides: all, ...o }); rail(0.12, 0.72, RED, { sides: all, t: 0.2, h: 0.3, gaps: true });
    for (const q of [-1, 1]) extrude(solid, [[25.2, 15.2 * q], [X, 15.2 * q], [X, Z * q], [25.2, Z * q]], { axis: 'y', from: 0, to: 0.5, color: RED });
    if (size < 3) return;
    tier({ at: low.d + 0.8, rows: 4, y: low.y + 2.9, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.5, low.y + 3.1, WHITE, { sides, t: 0.5 }); ribbon(low.d + 0.7, low.y + 1.9, 0.7, [MOON, MOON, RED, WHITE, RED], { sides, len: 1 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, lamps } = r, low = pick(1.3, 4.9, 5), c = pick(5.6, 8.5, 13);
    r.plain({ color: '#a8684a' });
    // the curtains around the bed
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let i = 0; i * 1.6 < l - 1.6; i++) { const x = i * 1.6, k = i % 10 > 5 ? [CREAM, '#e6cfae'] : ['#e2384c', '#b81f36']; quad(b, [x, 0, 0.1], [x + 0.8, 0, 0.8], [x + 0.8, H, 0.8], [x, H, 0.1], k[0]); quad(b, [x + 0.8, 0, 0.8], [x + 1.6, 0, 0.1], [x + 1.6, H, 0.1], [x + 0.8, H, 0.8], k[1]); } });
    r.band(H - 0.6, 1.2, AMBER, { t: 0.95 });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(7.6, 7.6, 9.4), frame: AMBER, out: 0.5 });
    // a moon on a pillow in the corners
    r.niche([walls, glow], ([b, l]) => { blob(b, [0, 1, 0], [4, 1, 2.9], WHITE, { e: 3, low: 0, seg: 16, rows: 8 }); put([b, l], { at: [0, 3.5, 0], scale: 2.9, rot: [0.1, 0, -0.12] }, (q) => moon(q, 20)); }, { scale: pick(0.82, 1, 1.3) });
    // the canopy: dark blue cloth between cords, full of stars
    r.shell((u, v) => 2.6 * Math.sin(v * PI) + 0.5 * Math.abs(Math.sin(u * 7 * PI)), { nx: 28, nz: 12, color: (i) => (i % 4 > 1 ? '#3546a0' : '#2c3b8e'), end: '#2c3b8e' }); r.arches({ color: CREAM, step: 11, foot: H - 0.6, w: 0.35 });
    for (let i = 0, x = -24; x < X - 3; x += pick(7, 6, 5.5), i++) for (const z of pick([-8, 0, 8], [-12, -4, 4, 12], [-17, -8.5, 0, 8.5, 17])) put(lamps, { at: [x + z * 0.1, H - 0.7, z + i % 2 * 2], turn: i + z }, (b) => extrude(b, starOf(5, i % 3 ? 1.1 : 1.7), { axis: 'y', to: 0.15, color: i % 2 ? '#fff6d0' : MOON }));
  },

  // The castle on its cone above a sea of clouds, and sheep that jump over the moon
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#1f2f86', '#a88be0'); for (let i = 0; i < 60; i++) disk('#fff3c0', (i * i * 37) % w, (i * 47) % 150, 1.5 + i % 3);
    disk(MOON, 215, 104, 72); disk(AMBER, 252, 140, 12);
    for (const q of [-26, 26]) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(215 + q, 96, 13, 0.3, 2.84); g.stroke(); } g.beginPath(); g.arc(215, 122, 14, 0.3, 2.84); g.stroke();
    const sheep = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); for (const q of [-18, -10, 12, 20]) poly(INK, [[q * 0.7, 10], [q * 1.3, 30]], 5); for (const [u, v] of [[-18, 0], [0, -8], [18, 0], [-8, 8], [10, 8]]) disk(WHITE, u, v, 15); disk(INK, 36, -8, 12, 9); disk(INK, 27, -14, 7, 4); g.restore(); };
    sheep(92, 128, -0.9); sheep(150, 32, -0.5); sheep(286, 32, 0.5); sheep(345, 120, 0.9);
    poly('#3f7f5c', [[330, h], [556, 146], [796, 146], [1010, h]]); for (let i = 0; i < 30; i++) { const x = 530 + (i * 83) % 300, y = 164 + i % 4 * 14; poly(PINE, [[x - 10, y + 22], [x, y - 16], [x + 10, y + 22]]); }
    // the real one: a long wall with teeth, round towers with flat tops, and slim towers of every height that stand close together on one side
    box(SAND, 600, 92, 160, 60); poly(SLATE, [[594, 94], [612, 72], [744, 72], [766, 94]]);
    for (const [x, y, q, t] of [[596, 84, 8, 20], [634, 62, 6, 20], [690, 50, 7, 26], [716, 30, 10, 30], [742, 66, 7, 22], [552, 104, 15], [786, 112, 17]]) { box(STONE, x - q, y, q * 2, 150 - y); box(LIT, x - 3, y + 11, 5, 11); if (t) poly(SLATE, [[x - q - 3, y + 1], [x, y - t], [x + q + 3, y + 1]]); else for (const k of [-1, 0, 1]) box(STONE, x + k * q * 0.8 - 4, y - 6, 8, 7); }
    box(SAND, 538, 126, 266, 28); for (let i = 0; i < 17; i++) box(STONE, 538 + i * 16, 120, 9, 14);
    for (let i = 0; i < 44; i++) disk(i % 3 ? '#e8dcff' : WHITE, (i * 131) % 1060 - 10, 236 - (i % 4) * 7 + (i * 7) % 20, 44, 17);
  },
};
