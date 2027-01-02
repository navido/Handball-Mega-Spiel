// Hildesheim: the Bluetenkessel. The stadium IS an open rose: large soft petals in rings, deep pink outside, yellow in the bud, on a green cup with long leaves.
// One ring around the bud in size 1, two in size 2, three in size 3, with golden threads that shine, small roses beside it and a ladybird as the kiosk.
// Inside one sits in the blossom: walls and roof are petals, and rose twigs climb in the corners. The landmark is the cathedral with the thousand-year-old rose bush.
import { arcade, block, blob, brush, copies, disc, extrude, face, gabled, gableRoof, hill, loft, onWall, put, ringOf, road, sidesOf, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#1f9d55', YELLOW = '#ffd23f', WHITE = '#ffffff', DEEP = '#e0306e', PINK = '#f2558c', ROSE = '#ff86a8', LEAF = '#3fb55f', DARK = '#14703f', THORN = '#a04a3c', INK = '#33283a', LIT = '#ffe48a', STONE = '#e3d2aa', SHADE = '#b79f74', SLATE = '#5d6f86', PANE = '#34507c', LAWN = '#8cc95e';

const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
// A soft petal: a flat round body that f(s, t, d) bends into its place. s = -1..1 across, t = 0..1 from its foot to its edge, d = -1..1 through it. It gets lighter to the edge
const petal = (to, color, f, seg = 20, rows = 10) => put(to, {}, (b) => { // put() brings the normals to the length 1
  const k = b.size * 3, m = b.i.length; blob(b, [0, 0, 0], 1, color, { e: 2.3, seg, rows }); const { p, n, c, i: tris } = b, all = [0, 1, 2];
  for (let j = k; j < p.length; j += 3) { const t = (p[j + 1] + 1) / 2; f(p[j], t, p[j + 2]).forEach((v, e) => { p[j + e] = v; n[j + e] = 0; c[j + e] = c[j + e] * (0.66 + 0.34 * t) + t ** 4 * 0.27; }); }
  for (let j = m; j < tris.length; j += 3) {
    const q = all.map((e) => tris[j + e] * 3), d = (e, a) => p[q[e] + a % 3] - p[q[0] + a % 3];
    for (const a of all) for (const o of q) n[o + a] += d(1, a + 1) * d(2, a + 2) - d(1, a + 2) * d(2, a + 1);
  }
});
// Rings of petals around the y axis. ring = [petals, angle of the first, wide, foot k, edge k, belly, fold, foot y, edge y, colour], k = part of rx and rz
const bloom = (b, rings, { x = 0, rx = 1, rz = rx, seg, rows } = {}) => {
  for (const [n, a, w, k0, k1, belly, fold, y0, y1, color] of rings) for (let i = 0; i < n; i++) petal(b, color, (s, t, d) => {
    const q = a + (i + s * w / 2) / n * PI * 2, o = t ** 7, k = k0 + (k1 - k0) * t + belly * Math.sin(t * PI) + fold * o + 0.035 * s + 0.012 * d;
    return [x + Math.cos(q) * rx * k, y0 + (y1 - y0) * (1 + 0.07 * Math.sin(i * 2.4 + n)) * (t * (1 - 0.2 * s * s) - o * fold * 2 - d * o * 0.03), Math.sin(q) * rz * k];
  }, seg, rows);
};
// A small rose, 1 unit in radius, opens to +y
const rose = (b, o, seg = 8) => put(b, o, (q) => bloom(q, [[5, 0, 1.3, 0.2, 0.85, 0.1, 0.2, 0, 0.55, PINK], [4, 0.5, 1.4, 0.15, 0.5, 0.15, 0.1, 0, 0.8, ROSE], [3, 0, 1.5, 0.1, 0.12, 0.2, 0, 0.1, 0.95, YELLOW]], { seg, rows: 5 }));
// A leaf, 1 unit long, lies along +z and bends up
const leaf = (b, o, color = LEAF, up = 0.2) => put(b, o, (q) => petal(q, color, (s, t, d) => [s * 0.34 * (1.1 - t * 0.9), up * t * t + Math.abs(s) * 0.09 + d * 0.02, t], 8, 5));
// A twig with thorns
const twig = (b, pts, r, top = r, color = GREEN) => { tube(b, pts, r, color, { top }); pts.slice(1, -1).forEach((p, i) => tube(b, [p, [p[0] + Math.sin(i * 2) * r, p[1] + r * 1.1, p[2] + Math.cos(i * 2) * r]], r * 0.6, THORN, { seg: 5, tip: r * 1.2 })); };
// A bee, 1 unit long, looks to +z
const bee = (b, o) => put(b, o, (q) => {
  [0.25, 0.3, 0.27, 0.2].forEach((r, i) => blob(q, [0, 0, 0.3 - i * 0.2], [r, r, 0.17], i % 2 ? INK : YELLOW, { seg: 10, rows: 6 }));
  for (const s of [-1, 1]) { blob(q, [s * 0.36, 0.38, 0], [0.36, 0.05, 0.19], '#e4f6ff', { seg: 8, rows: 4, rot: [0, 0, s * 0.4] }); q.ball(0.06, { color: INK, at: [s * 0.13, 0.08, 0.46] }, 6, 4); }
});

export default {
  id: 'hildesheim',
  name: { de: 'Blütenkessel', en: 'The Big Blossom' }, hello: { de: 'DUFTE HIER!', en: 'SMELLS GREAT!' }, colors: [GREEN, YELLOW],
  look: { out: '#178a4c', wood: '#f2cf9c', area: '#ee6a4a' },
  mood: { like: 'spring', low: '#b4defc', mist: ['#e6f2fb', 0.004, 6, 0.0005] }, light: 'sunny', floor: 'rose',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Meadows in spring, the river Innerste, half-timbered houses with red roofs, trees in blossom
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN);
    road(ground, [[-300, 96], [-150, 70], [-90, 84], [-10, 76], [70, 90], [300, 60]], 14, '#3c9fdc');
    for (const [x, h] of [[240, 30], [70, 22], [-120, 32]]) hill(land, x, -290, { rx: 160, h, color: '#76b25a' });
    copies(land, list(12, (i) => ({ at: [-176 + i % 6 * 15, 0, i > 5 ? -128 : -104] })), (b) => gabled(b, { beams: '#6a4632' }));
    spread(rnd, 54, [-190, -210, 280, 170], (x, z) => free(x, z, 16) && Math.hypot(x - 90, z + 115) > 62 && !(x < -78 && z < -84 && z > -146) && Math.abs(z) > 12 && Math.abs(z - 80) > 20, (x, z, i) => tree(land, x, z, rnd(1.4, 2.3), i % 3 ? ['#5aab4c', '#74c25a'] : ['#ffc4d6', '#ffe2ea']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const rx = pick(38, 43, 47.5), cx = rx - 40.5, Z = pick(28.3, 33.8, 39.3), top = pick(25, 33, 41), o = { x: cx, rx, rz: Z }, ring = (n, k) => ringOf(n, { x: cx, rx: rx * k, rz: Z * k });
    // five long leaves lie on the ground like roads
    for (const [r, q, c, e] of [[42, 33, LEAF, 0.75], [0, 67, '#a9dc78', 9]]) extrude(ground, list(90, (i) => { const a = i * PI / 45, k = r + q * (1 - Math.abs(Math.sin(a * 2.5))) ** e; return [cx + Math.cos(a) * k, Math.sin(a) * k]; }), { axis: 'y', to: 0, color: c });
    road(ground, [[-170, 0], [-34, 0]], 15, '#f0dcae');
    // the green cup with its warm windows
    loft(shell, [[0, 0.78, DARK], [1, 0.78, GREEN], [6.5, 0.82, DEEP], [top * 0.5, 0.6, PINK], [top * 0.8, 0.22, YELLOW], [top * 0.82, 0]].map(([y, k, c]) => [y, rx * k, Z * k, c]), { seg: 40, at: [cx, 0, 0] });
    for (const w of sidesOf(ring(pick(24, 28, 32), 0.79))) windows(lamp, w, { n: 1, y: 1.4, w: 2.6, h: 3.4, round: true, off: 0.3, color: LIT, frame: [shell, '#9be07a'] });
    bloom(shell, [[10, PI * 1.1, 0.9, 0.8, 0.92, 0, 0.14, 3.6, 10.5, LEAF]], { ...o, seg: 10, rows: 6 });
    // the petals: always the same open ring outside and the same bud, and more rings between them
    const T = PI * 1.2; bloom(shell, [[5, T, 1.2, 0.8, 0.88, 0.08, 0.15, 5, pick(19, 21, 22), DEEP], [5, T + 0.63, 1.2, 0.68, 0.76, 0.08, 0.12, 9, 29, PINK], [5, T, 1.2, 0.52, 0.64, 0.08, 0.1, 15, 36, '#ff6f9c']].slice(0, size).concat([
      [4, T + 0.4, 1.3, pick(0.56, 0.44, 0.38), pick(0.42, 0.36, 0.34), 0.14, 0.07, top * 0.4, top * 0.94, '#ff86a8'], [3, T + 0.5, 1.4, 0.3, 0.1, 0.13, 0, top * 0.5, top, '#ffc21f']]), o);
    // golden threads
    if (size > 1) ring(pick(0, 14, 20), pick(0, 0.5, 0.42)).forEach(([x, z], i) => { const y = top * 0.9 + i % 2 * 2; tube(lamp, [[cx + (x - cx) * 0.5, top * 0.6, z * 0.5], [x, y, z]], 0.22, YELLOW, { seg: 5 }); lamp.ball(0.9, { color: '#fff0a0', at: [x, y, z] }, 8, 6); });
    // the door: a green vault between two petals, under an arch of thorny twigs with roses and bees
    const w = pick(8.5, 9.5, 11), h = pick(8, 9, 10.5);
    arcade(shell, [[-38, -w], [-38, w]], { n: 1, h, depth: 2.5, pier: 1 - 5.6 / w, spring: 0.2, color: LEAF, edge: DARK, pane: [lamp, LIT] }); block(shell, -38, 0, -w, -22, h, w, GREEN);
    for (const k of [0, 1]) twig(shell, list(13, (i) => { const a = i / 12 * PI; return [-41.4 + Math.sin(i * 1.7 + k * 2) * 0.5, Math.sin(a) * (h + 1 + k) - 0.3, Math.cos(a) * (w + k * 0.9)]; }), 0.7, 0.7, k ? LEAF : GREEN);
    sign({ at: [-43.1, h + 3.7, 0], w: w * 1.7, h: 3.1, back: GREEN });
    for (const q of [-1, 1]) { rose(shell, { at: [-41.4, h + 0.6, q * (w + 0.4)], turn: -PI / 2, rot: [1.2, 0, 0], scale: pick(2.4, 2.8, 3.4) }, 14); bee(shell, { at: [-42, h + 7.4 + q * 0.6, q * w * 0.62], turn: -PI / 2 + q * 0.5, scale: pick(2.8, 3.2, 3.8) }); }
    if (size < 2) return;
    // small roses beside it, and the ladybird
    for (const [x, z, s] of pick([], [[-33, 30, 6]], [[-35, 33, 7.5], [-35, -33, 7.5]])) { twig(shell, [[x, -0.5, z], [x + 1, 4, z], [x, 9, z]], 0.9); for (const t of [1, 3, 5]) leaf(shell, { at: [x, 2, z], turn: t, scale: 6 }); rose(shell, { at: [x, 8, z], scale: s, rot: [0.25, 0, 0.3] }, 18); }
    if (size > 2) put(shell, { at: [46, 0, 33.5], turn: -0.2 }, (b) => {
      blob(b, [0, 1.5, 0], [6, 5.5, 6.5], '#e8352e', { low: 0 }); blob(b, [0, 3, 5.4], [3, 2.8, 2.4], INK);
      for (const s of [-1, 1]) { for (const z of [-2.5, 1.5]) b.ball(1.3, { color: INK, at: [s * 3, 5.9, z] }, 8, 5); tube(b, [[s, 4, 6], [s * 1.5, 6.5, 7], [s * 2.5, 7.3, 8]], 0.25, INK); }
    });
  },

  landmark: {
    name: { de: 'Dom mit Rosenstock', en: 'Cathedral and rose bush' }, at: [95, -146], turn: -0.35, scale: 0.98,
    build({ land, rnd }) { // it looks to +z: the round east end, and the bush on its wall
      const R = 13, C = 2, on = (a, y, d = 0) => [Math.sin(a) * (R + d), y, C + Math.cos(a) * (R + d)];
      // choir, transept and the tower over the crossing
      block(land, -13.5, 0, -40, 13.5, 27, C, STONE); gableRoof(land, [-13.5, -40, 13.5, C], { y: 27, h: 11, axis: 'z', color: SLATE, ends: STONE });
      block(land, -30, 0, -34, 30, 25, -14, STONE); gableRoof(land, [-30, -34, 30, -14], { y: 25, h: 9, color: SLATE, ends: STONE });
      windows(land, [[-30, -14], [30, -14]], { n: 8, y: 14, w: 2.4, h: 7, round: true, color: PANE });
      tower(land, { at: [0, -24], y: 30, parts: [[8, 7.5, STONE], [1, 8.2, SHADE]], roof: { kind: 'tent', h: 8, color: SLATE } });
      // the apse with its arches under the roof
      loft(land, [[0, 13, 13, STONE], [22, 13, 13], [22, 14, 14, SHADE], [23.2, 14, 14, SLATE], [31, 0, 0]], { at: [0, 0, C] });
      for (const w of sidesOf(ringOf(20, { z: C, rx: R }))) if (w[0][1] > C - 1) arcade(land, w, { n: 2, y: 18, h: 3.8, depth: 0.5, pier: 0.34, color: '#f2e6c4', edge: SHADE, pane: [land, '#8a7452'] });
      for (const a of [-0.95, 0, 0.95]) { const s = 0.16; windows(land, [on(a - s), on(a + s)].map(([x, , z]) => [x, z]), { n: 1, y: 9.5, w: 3, h: 6.6, round: true, off: 0.4, color: PANE, frame: [land, SHADE] }); }
      // the cloister with two floors
      for (const s of [-1, 1]) { const x = s * 22.5 - 8.5; block(land, x, 0, -8, x + 17, 12, 4, '#efe0bb'); gableRoof(land, [x, -8, x + 17, 4], { y: 12, h: 4, color: '#b4553c' }); for (const y of [0.9, 6.4]) arcade(land, [[x, 4], [x + 17, 4]], { n: 4, y, h: 5.2, depth: 0.6, color: STONE, edge: SHADE, pane: [land, '#6a5a4c'] }); }
      // the rose bush: a fan of old branches, leaves and pink flowers
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3; tube(land, [[a * 2, 0.6, C + R + 2.6], on(a * 0.7, 8, 1), on(a, 19 - Math.abs(i - 4) * 1.6, 0.8)], 0.55, '#7a4a32', { top: 0.2, seg: 6 }); }
      const spots = []; spread(rnd, 92, [-1.4, 3, 1.4, 21], (a, y) => y < 22 - Math.abs(a) * 5, (a, y, i) => { if (i % 4) blob(land, on(a, y, 0.9), [1.7, 1.3, 1], i % 2 ? DARK : LEAF, { seg: 6, rows: 4, rot: [0, a, 0] }); else spots.push({ at: on(a, y, 1.9), turn: a }); });
      copies(land, spots, (b) => { for (let i = 0; i < 5; i++) blob(b, [Math.sin(i * 1.257) * 1.2, Math.cos(i * 1.257) * 1.2, 0], [1.1, 1.1, 0.4], ROSE, { seg: 7, rows: 4 }); b.ball(0.75, { color: YELLOW, at: [0, 0, 0.3] }, 6, 4); });
    },
  },

  // Green seats with one diagonal yellow band, like the shirt, and a row of small leaves along the front edge
  stands({ tier, pick, size, rail, ribbon, along, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#8ccf74', '#a2dc86'], edge: '#f2ffd0', corner: false };
    const band = (n) => (u, row, side) => (Math.abs((side === 'far' ? u : u - 4.5) * (side === 'right' ? -1 : 1) - (row + n) * 1.1 + 4) < 2.8 ? YELLOW : row % 2 ? GREEN : '#26ab60');
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all, paint: band(0) });
    rail(0.1, 1.02, GREEN, { sides: all, t: 0.16, gaps: true });
    along(0.14, 0.95, (u, side, [x, v, z], turn, i) => free(u, side) && put(solid, { at: [x, v, z], turn }, (b) => face(b, [[0, 0, 0], [0.4, 0.3, 0.05], [0, 0.85, 0], [-0.4, 0.3, 0.05]], [0, 0, 1], i % 2 ? LEAF : DARK)), { y: 0.62, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1, paint: band(6) });
    rail(d - 0.1, y + 0.6, PINK, { sides, t: 0.24 }); ribbon(d - 0.14, y - 0.9, 0.9, [DEEP, ROSE], { sides, len: 1.4 });
  },

  // In the blossom: petals as walls, petals as the roof, lighter to the middle, and the golden threads hang down as lamps
  room(r) {
    const { pick, X, Z, H, walls, glow, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), c = C + 1.5, up = pick(4, 5, 6);
    r.cut(C, { color: '#f58cae' });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 7; k++) { const t = C + 3 + k * 8.4, x = s === 'left' ? l - t : t; petal(b, k % 2 ? ROSE : PINK, (u, v, d) => [x + u * 5.8, v * (H - 1), 0.5 + u * 0.35 + d * 0.15 + v * v * 0.5], 12, 7); } });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7.4, 9), frame: LEAF, out: 0.7 });
    // twigs with roses climb in the corners
    r.niche(walls, (b) => {
      for (const s of [-1, 1]) { const p = list(9, (i) => [s * Math.cos(i * 0.9) * 1.5, 0.3 + i / 8 * H / pick(0.9, 1.15, 1.4), Math.sin(i * 0.9) * s * 0.7 - 0.6]); twig(b, p, 0.34, 0.2, s > 0 ? LEAF : GREEN); for (const i of [1, 3, 4, 6]) leaf(b, { at: p[i], turn: s * (0.7 + i % 2), scale: 2.6 }, i % 2 ? LEAF : GREEN, 0.5); }
      rose(b, { at: [0, 2.6, 0.5], scale: 2.5, rot: [1, 0, 0] }); for (const s of [-1, 1]) rose(b, { at: [s * 1.9, 7 + s, 0.2], scale: 1.5, rot: [1.1, 0, 0] });
    }, { scale: pick(0.9, 1.15, 1.4) });
    // the roof
    r.shell((u, v) => Math.sin(v * PI) * up + 1.6, { nx: 10, nz: 10, color: PINK, end: ROSE });
    const cx = X / 2 - 12; for (const [n, k0, k1, color, y] of [[9, 1, 0.5, DEEP, 0], [7, 0.8, 0.3, '#ff7aa4', 0.6], [5, 0.6, 0.08, '#ffb8a8', 1.2]]) for (let i = 0; i < n; i++) petal(lamps, color, (s, t, d) => { const a = (i + s * 0.68) / n * PI * 2, k = k0 + (k1 - k0) * t; return [cx + Math.cos(a) * (X - cx) * k, H + up * Math.cos(Math.sin(a) * k * PI / 2) - 0.5 + y + s * 0.25 + d * 0.1, Math.sin(a) * Z * 0.96 * k]; }, 10, 6);
    ringOf(pick(8, 10, 14), { x: cx, rx: Z * 0.22 }).forEach(([x, z], i) => { const y = H + up - 2.8 - i % 2 * 0.8; tube(lamps, [[cx, H + up - 1.4, 0], [x, y, z]], 0.12, YELLOW, { seg: 4 }); lamps.ball(0.6, { color: '#fff6b8', at: [x, y, z] }, 6, 4); });
  },

  // Children swing on the rose bush in front of the round wall of the cathedral
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4aa4e8', '#e2f6ff'); disk('#fff0a0', 120, 48, 26); for (const x of [250, 800, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 44, q ? 13 : 20);
    disk('#8fce62', 512, 270, 700, 90);
    poly(SLATE, [[370, 84], [512, 10], [654, 84]]); box(STONE, 384, 84, 256, 130);
    box('#f0e2bc', 424, 74, 176, 150); poly(SLATE, [[414, 76], [512, 26], [610, 76]]);
    for (const x of [456, 512, 568]) disk(PANE, x, 138, 12, 24);
    box('#6fb84c', 0, 222, w, 34);
    const flower = (x, y, s) => { for (let k = 0; k < 5; k++) disk(ROSE, x + Math.sin(k * 1.257) * s, y - Math.cos(k * 1.257) * s, s * 0.85); disk(YELLOW, x, y, s * 0.6); };
    for (const q of [-1, 1]) for (const [a, y] of [[40, 90], [150, 60], [320, 80]]) poly('#7a4a32', [[512 + q * 6, 236], [512 + q * a * 0.4, 150], [512 + q * a, y]], 9);
    for (let i = 0; i < 90; i++) { const d = (i * 83 % 340) * (i % 2 ? 1 : -1), y = 74 + (i * 37) % 60 - Math.abs(d) * 0.06; if (Math.abs(d) > 90) disk([DARK, GREEN, LEAF][i % 3], 512 + d, y, 20, 13); }
    for (let i = 0; i < 20; i++) { const d = (i * 2 - 19) * 17; flower(512 + d, 84 + (i * 29) % 46 - Math.abs(d) * 0.05, 8); }
    [['#f6c9a0', '#8a4a26', GREEN], ['#8a5a3a', '#2a2433', YELLOW], ['#f2bf92', '#e0a030', DEEP], ['#c98a5c', '#3a2a24', '#3c9fdc']].forEach(([skin, hair, shirt], i) => {
      const x = [236, 350, 680, 796][i], s = i % 2 ? 1 : -1, y = 196, X = x + s * 16;
      for (const q of [-15, 15]) poly('#6a4632', [[x + q, 92], [X + q, y + 4]], 3); box('#a8713a', X - 20, y + 3, 40, 6);
      poly('#3a4a78', [[X, y], [X + s * 18, y + 4], [X + s * 30, y + 20]], 10); poly(shirt, [[X, y - 22], [X, y - 4]], 21); for (const q of [-1, 1]) poly(skin, [[X + q * 9, y - 22], [X + q * 15, y - 30]], 6);
      disk(hair, X, y - 46, 15); disk(skin, X, y - 42, 13); for (const q of [-5, 5]) disk(INK, X + q, y - 43, 1.8); poly(INK, [[X - 4, y - 36], [X, y - 34], [X + 4, y - 36]], 2);
    });
  },
};
