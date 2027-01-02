// Gummersbach: the Gummistiefel-Arena. The stadium is a giant blue rubber boot with white dots that stands in a stream, just after the rain.
// The foot is the hall, the shaft is a tower at the far end: a low garden boot, then a high one with a strap, then a giant with handles, out of which the water splashes.
// Inside it is the yellow lining of the boot, with two boots in the corners and drops of water as lamps. The stream comes from the Aggertalsperre.
import { arcOf, arcade, arch, block, brush, copies, disc, extrude, face, fall, fir, gabled, hill, loft, onWall, put, quad, ringOf, road, sidesOf, spread, tree, tube } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1672e0', NAVY = '#0c3f94', SHINE = '#7cc0ff', WHITE = '#ffffff', RIB = '#cfdbe8', YELLOW = '#ffc928', AMBER = '#f0ac1c', POOL = '#3c9ad6', PALE = '#bdeaff', FLOW = '#00a0ea';
const LAWN = '#6fb84f', SAND = '#e6d6b0', WALL = '#69747c', JOINT = '#465058', WOOD = '#4f9648', MOSS = '#5fa84e', FIR = '#2f7448', BANK = '#a8d878', CREST = '#dcdcd4', DEEP = '#2c6c9c', INK = '#2c2c34';

// A rubber boot as one smooth skin. The toe is at x0, the heel at x1, xs = front of the shaft. W = half width, V = that of the shaft, s = height of the sole, h = of the foot, T = of the shaft.
// It returns on(a, v, fn): a = angle around it (PI = toe, PI / 2 = +z), v = 0 at the sole, 0.4 on top of the toe, 0.62 to 1 the shaft. fn(u, w, d) = a point beside it on the skin
const boot = (b, { x0, x1, xs, W, V, s, h, T, color = BLUE, lining = YELLOW, seg = 40, rows = 26 }) => {
  const P = (a, v) => {
    const i = v < 0.4 ? 0 : v < 0.62 ? 1 : 2, t = [v / 0.4, (v - 0.4) / 0.22, (v - 0.62) / 0.38][i], S = Math.sin(t * PI / 2), C = 1 - Math.cos(t * PI / 2), k = x0 + (xs - x0) * 0.5, m = h + (T - h) * 0.3;
    const [l, y, w] = [[x0 + (k - x0) * C, s + (h - s) * S, W * (1 - 0.2 * C)], [k + (xs - k) * S, h + (m - h) * C, W * 0.8 + (V - W * 0.8) * S], [xs - t * t * (xs - x0) * 0.03, m + (T - m) * t, V * (1 + t * t * 0.07)]][i];
    const r = (x1 - l) / 2, c = Math.cos(a), q = Math.sin(a); return [x1 - r + Math.sign(c) * Math.abs(c) ** 0.8 * r, y, Math.sign(q) * Math.abs(q) ** 0.8 * w];
  };
  const less = (p, q) => { const d = p.map((c, i) => c - q[i]), l = Math.hypot(...d) || 1; return d.map((c) => c / l); }, cross = ([a, c, d], [e, f, g]) => less([c * g - d * f, d * e - a * g, a * f - c * e], [0, 0, 0]);
  const at = (a, v) => { const e = 0.004, t = less(P(a + e, v), P(a - e, v)), n = cross(less(P(a, Math.min(1, v + e)), P(a, Math.max(0, v - e))), t); return [P(a, v), n, t, cross(t, n)]; };
  const k = b.size; b.ball(1, { color }, seg, rows);
  for (let i = 0; k + i < b.size; i++) { const [p, n] = at(PI - (i % (seg + 1)) / seg * PI * 2, Math.min(1, Math.max(0, (rows - 1 - Math.floor(i / (seg + 1))) / (rows - 2)))); p.forEach((q, j) => { b.p[(k + i) * 3 + j] = q; b.n[(k + i) * 3 + j] = n[j]; }); }
  // the rim with the lining that is turned to the outside, and the inside of the shaft
  const mid = (xs - (xs - x0) * 0.03 + x1) / 2, r = x1 - mid, w = V * 1.07, H = T - s, rim = (y, m, c) => [y, r + m * H, w + m * H, c];
  loft(b, [rim(-0.13 * H, 0, lining), rim(-0.13 * H, 0.03, lining), rim(0, 0.03, WHITE), rim(0.02 * H, 0, lining), rim(0, -0.03, AMBER), rim(-0.3 * H, -0.08, AMBER), [-0.3 * H, 0, 0]], { seg, e: 2.5, at: [mid, T, 0] });
  return (a, v, fn) => { const [p, n, t, up] = at(a, v); return fn((x, y, d = 0.2) => p.map((q, i) => q + t[i] * x + up[i] * y + n[i] * d), n); };
};
// A small boot with its sole and its dots, for the meadow and for the corners
const small = (b, o) => { extrude(b, ringOf(28, { x: 0.9, rx: 2.65, rz: 1.85, e: 2.5 }), { axis: 'y', to: 0.62, color: WHITE, edge: RIB }); dots(b, boot(b, { x0: -1.6, x1: 3.4, xs: 0.8, W: 1.7, V: 1.3, s: 0.6, h: 2, T: 5.2, seg: 28, rows: 20, ...o }), [[0.15, 11], [0.42, 8, 0.5], [0.66, 7], [0.8, 7, 0.5]], 0.22); };
const dots = (b, on, list, r) => { for (const [v, n, o = 0] of list) for (let i = 0; i < n; i++) on((i + 0.5 + o) / n * PI * 2, v, (p, n) => face(b, ringOf(12, { rx: r }).map(([x, y]) => p(x, y, r * 0.11)), n, WHITE)); };
// A drop of water, tip up
const drop = (b, r, color, at, seg = 6) => loft(b, [[-r, r * 0.55, r * 0.55], [-r * 0.5, r, r], [r * 0.3, r * 0.85, r * 0.85], [r * 2, 0, 0]], { seg, color, at });

export default {
  id: 'gummersbach',
  name: { de: 'Gummistiefel-Arena', en: 'Rubber Boot Arena' }, hello: { de: 'PITSCH PATSCH!', en: 'SPLISH SPLASH!' }, colors: [BLUE, WHITE],
  look: { out: '#0f8fd0', wood: '#efc88e', area: '#e8693c' },
  mood: { like: 'spring', low: '#cfeaff', weather: null, mist: ['#e4f2fb', 0.003, 5, 0.0006] }, light: 'sunny', floor: 'sunny',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The hills and woods of the Bergisches Land, half-timbered houses with roofs of slate, puddles, and the stream from the dam with boats of paper
  ground({ ground, land, air, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c95e'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#97d36c' : LAWN);
    for (const [m, c] of [[5, BANK], [0, POOL]]) road(ground, [[90, -110], [80, -70], [72, -20], [70, 24], [52, 54], [14, 66], [-30, 62], [-76, 44], [-130, 58], [-210, 120]], 17 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const [x, z, r] of [[-84, 22, 7], [-112, -24, 9], [-66, -28, 6], [8, 92, 9], [-60, 78, 7], [84, 50, 8]]) { disc(ground, x, z, r + 1.2, r * 0.6 + 1.2, '#b5a678'); disc(ground, x, z, r, r * 0.6, POOL); disc(ground, x - 1, z, r * 0.5, r * 0.26, PALE); }
    for (const [x, z, rx, h] of [[-120, -250, 150, 30], [250, -230, 110, 40], [20, -270, 120, 34]]) hill(land, x, z, { rx, h, color: MOSS, cap: WOOD });
    for (const [x, z, t, c] of [[-30, 62, 0.3, WHITE], [20, 66, -0.2, YELLOW], [69, 36, 1, WHITE]]) put(land, { at: [x, 0.5, z], turn: t, scale: 1.5 }, (b) => extrude(b, [[-4, 2], [-1.6, 1.6], [0, 4.6], [1.6, 1.6], [4, 2], [2.4, -0.4], [-2.4, -0.4]], { from: -0.9, to: 0.9, color: c, edge: c === WHITE ? RIB : AMBER }));
    copies(land, [[-96, -62, 0.5], [-76, -74, 0.2], [-112, -84, 0.6], [-54, -84, 0], [-88, -102, 0.3], [-30, -92, -0.1]].map(([x, z, turn]) => ({ at: [x, 0, z], turn })), (b) => gabled(b, { w: 12, h: 9, d: 13, top: 7, wall: '#fbf7ee', roof: '#4c5866', beams: INK, panes: '#2f8f58' }));
    ['#f2545b', '#ff9c3c', '#ffe04a', '#55c96a', '#3c8cf0'].forEach((c, i) => arch(air, [i * 5 - 165, -5, -215], [35 - i * 5, -5, -235], 84 - i * 5, 5, c, 20));
    spread(rnd, 62, [-200, -215, 270, 160], (x, z) => free(x, z, 20) && Math.hypot(x - 94, z + 140) > 88 && !(x < -14 && x > -126 && z < -46 && z > -116) && !(z > 30 && z < 82 && x < 90)  && Math.abs(x - 76) > 20, (x, z, i) => (i % 3 ? fir(land, x, z, rnd(1.4, 2.2), i % 2 ? FIR : WOOD) : tree(land, x, z, rnd(1.4, 2.2), ['#58ab4a', '#74c05a'])));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x0 = -36.5, x1 = pick(36, 44, 53), W = pick(20, 24.5, 29.5), s = pick(5, 6, 7.4), h = pick(11.5, 13.5, 16.5), T = pick(24, 32, 41), xs = pick(9, 10, 13), V = pick(12.5, 15.5, 19), mid = (x0 + x1) / 2, rx = (x1 - x0) / 2, plan = (n, m) => ringOf(n, { x: mid, rx: rx + m, rz: W + m, e: 2.5 });
    // the stream around it, rings on the water and stones to step on
    for (const [m, c] of [[16, BANK], [12.5, POOL], [8, PALE], [7, POOL], [4, PALE]]) extrude(ground, plan(48, m), { axis: 'y', from: -0.01, to: 0, color: c });
    for (let i = 0; i < 4; i++) { const x = -42 - i * 5.5; disc(ground, x, 0, 2.9, 7.6, '#8e9aa6'); disc(ground, x, 0, 2.3, 7, CREST); }
    // the thick sole with its ribs and windows
    extrude(shell, plan(44, 0.6), { axis: 'y', from: -0.4, to: s, color: WHITE, edge: RIB }); for (const y of [0, s - 1]) extrude(shell, plan(44, 1.9), { axis: 'y', from: y - 0.4, to: y + 1, color: WHITE });
    sidesOf(plan(pick(34, 40, 46), 0.6)).forEach((wall, i) => onWall([shell, lamp], wall, ([b, l], w) => { block(b, -0.5, 0, -0.6, 0.5, s, 1.1, WHITE); if (i % 2) block(l, 1.1, s * 0.3, -0.3, w - 1.1, s * 0.72, 0.15, i % 4 > 1 ? '#ffe27a' : DEEP); }));
    // the boot, its dots, a seam over the sole and the light on the rubber
    const o = { x0, x1, xs, W, V, s: s - 0.2, h, T }, on = boot(shell, { ...o, seg: 56, rows: 34 }), line = (pts, r, c) => tube(shell, pts.map(([a, v]) => on(a, v, (p) => p(0, 0, 0))), r, c, { seg: 5 });
    dots(shell, on, [[0.1, 22], [0.24, 20, 0.5], [0.42, 15], [0.5, 13, 0.5], [0.6, 12], ...pick([[0.74, 11, 0.5]], [[0.7, 11, 0.5], [0.8, 11]], [[0.68, 11, 0.5], [0.76, 11], [0.84, 11, 0.5]])], pick(1.35, 1.6, 1.9));
    line(Array.from({ length: 41 }, (_, i) => [i / 20 * PI, 0.03]), 0.8, NAVY);
    line([0.68, 0.74, 0.8, 0.86, 0.91].map((v) => [2.33, v]), [0.2, 0.7, 0.8, 0.7, 0.2], PALE); line([2.75, 2.6, 2.45, 2.3, 2.15, 2].map((a) => [a, 0.17]), [0.1, 0.5, 0.7, 0.7, 0.5, 0.1], PALE);
    // a strap at the heel, then a handle on both sides, and water that splashes out
    const c = (xs + x1) / 2; if (size > 1) tube(shell, arcOf([x1 + 0.5, T - 5, -3.5], [x1 + 0.5, T - 5, 3.5], 10), 0.9, YELLOW);
    if (size > 2) { for (const q of [-1, 1]) tube(shell, arcOf([c - 5, T - 4, q * (V + 2)], [c + 5, T - 4, q * (V + 2)], 9), 1, YELLOW); extrude(lamp, ringOf(28, { x: c, rx: 17, rz: V - 1, e: 2.5 }), { axis: 'y', from: T - 2, to: T - 1.5, color: FLOW }); for (let i = 0; i < 12; i++) { const a = i * PI / 6, q = i % 2, R = 9 + q * 5; tube(lamp, arcOf([c, T - 2, 0], [c + Math.cos(a) * R, T - 2, Math.sin(a) * R], 9.3 - q * 2, 7), 0.5, q ? FLOW : WHITE, { top: 1, seg: 5 }); }
      put(shell, { at: [-38, 0, 36], turn: 0.7, scale: 2.2 }, (b) => small(b, { color: YELLOW, lining: BLUE })); }
    // the gate in the sole, with the name above it on the toe
    const w = pick(7.5, 8.5, 10), d = s + pick(2.6, 2.8, 3); arcade(shell, [[-37, -w], [-37, w]], { n: 1, h: d, depth: 5, pier: 0.3, spring: 0.3, color: YELLOW, edge: AMBER, pane: [lamp, '#fff0b0'] });
    block(shell, -42.8, d, -w - 0.6, -34, d + 0.8, w + 0.6, WHITE); sign({ at: [-42.4, d + pick(2.4, 2.7, 3.1), 0], w: w * 1.9, h: pick(3, 3.5, 4.3), back: WHITE, ink: NAVY });
  },

  landmark: {
    name: { de: 'Aggertalsperre', en: 'Agger Dam' }, at: [102, -148], turn: -0.3,
    build({ land, glow, rnd }) { // the wall looks to +z, the lake lies behind it
      const n = 16, L = 68, H = 36, at = (u, y) => [u * L, y, (1 - u * u) * 15 + (H - y) * 0.42 + 2];
      for (const q of [-1, 1]) hill(land, q * 88, -6, { rx: 36, rz: 48, h: 50, color: MOSS, cap: WOOD, seed: q + 2 }); hill(land, 0, -70, { rx: 104, rz: 34, h: 50, color: MOSS, cap: WOOD, seed: 7 });
      for (const [x, z] of [[68, 1], [46, 8]]) block(glow, -x, 30, -50, x, 32 + z / 20, z, '#3f9fe0');
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = i / n * 2 - 1, e = a + 1.96 / n, y = k * 12, c = ['#5c676e', WALL, '#77828a'][k]; quad(land, at(a, y), at(e, y), at(e, y + 11.6), at(a, y + 11.6), c); quad(land, at(a, y + 11.6), at(e, y + 11.6), at(e, y + 12), at(a, y + 12), JOINT); quad(land, at(e, y), at(a + 2 / n, y), at(a + 2 / n, y + 12), at(e, y + 12), JOINT); }
      for (let i = 0; i < n; i++) { const p = at(i / n * 2 - 1, H), e = at((i + 1) / n * 2 - 1, H), wall = [[p[0], p[2]], [e[0], e[2]]]; arcade(land, wall, { n: 2, y: H - 3.6, h: 4.6, color: CREST, edge: JOINT, pane: [land, '#4c5a66'] }); onWall(land, wall, (b, l) => { block(b, 0, H + 1, -5, l, H + 1.5, 1.8, CREST); block(b, 0, H + 1.5, 1.3, l, H + 2.8, 1.8, CREST); }); }
      // the water comes over the crest in the middle and shoots out at the foot
      put(glow, { at: [0, 0, 32.9], rot: [-0.398, 0, 0] }, (b) => { for (const x of [-11, 0, 11]) fall(b, x - 4.6, x + 4.6, 1.5, 35.5, 0.5, 1.6, FLOW); }); for (const x of [-26, 26]) put([land, glow], { at: [x, 0, 27] }, ([b, l]) => { block(b, -4, 0, -6, 4, 9, 4, CREST); tube(l, arcOf([0, 6, 4], [0, 4, 22], 3, 6, true), 1.6, PALE, { top: 3 }); });
      disc(glow, 0, 49, 30, 12, FLOW, 0.1); for (let i = 0; i < 70; i++) { const a = rnd(0, PI * 2), q = i % 2 ? 1 : -1, f = rnd(0.35, 0.9), y = 50 * (1 - f ** 1.6) - 4; fir(land, q * 88 + Math.cos(a) * 36 * f, Math.sin(a) * 48 * f - 6, rnd(1, 1.6), i % 3 ? FIR : WOOD, '', Math.max(0, y)); }
    },
  },

  stands({ tier, pick, size, rail, ribbon, solid, niche, X, Z }) {
    const sides = size > 1 ? 'all' : ['left', 'right'], two = ['left', 'right'], rows = pick(4, 6, 6), color = ['#2a7fe0', '#1c6ccc'];
    const paint = (u, row) => { const k = Math.floor((u + 60) / 0.98), i = k % 6, j = row % 4; return (i < 2 && j < 2) || (i > 2 && i < 5 && j > 1) ? WHITE : NAVY; }, o = { color, paint, edge: WHITE, corner: false };
    const low = tier({ rows, run: 1, rise: 0.58, sides, ...o }); rail(low.d + 0.3, low.y + 0.8, YELLOW, { sides, t: 0.5 });
    // a boot in both corners, with fans in the shaft
    const k = pick(1, 1.55, 2.3); for (const q of [-1, 1]) extrude(solid, [[25.2, 15.2 * q], [X, 15.2 * q], [X, Z * q], [25.2, Z * q]], { axis: 'y', from: 0, to: 0.3, color: SHINE });
    niche(solid, (b, q, sit) => {
      put(b, { turn: PI / 2 }, small);
      for (let i = 0; i <= size; i++) sit((i - size / 2) * 0.8 / k, pick(4.3, 4.5, 4.75), -1.9);
    }, { scale: [k, pick(1, 1.3, 1.4), k] });
    if (size < 3) return;
    tier({ at: low.d + 0.8, rows: 5, run: 1, y: low.y + 2.9, rise: 0.72, sides: two, ...o, float: 1 }); rail(low.d + 0.4, low.y + 2.85, WHITE, { sides: two, t: 0.6 }); ribbon(low.d + 0.72, low.y + 2, 0.8, [FLOW, PALE, WHITE], { sides: two, len: 1.4 });
  },

  room(r) {
    const { pick, X, Z, H, glow, lamps } = r, C = pick(2, 5, 12), low = pick(1.3, 5.2, 5.2); r.cut(C, { color: YELLOW });
    r.pillars({ color: AMBER, w: 0.5, step: 4, from: -24 }); r.band(H - 1.05, 2, BLUE, { t: 0.6 });
    r.mural({ from: C + pick(4, 5, 1), to: 2 * Z - C - pick(4, 5, 1), y0: low, y1: low + pick(6.6, 7.4, 9), frame: WHITE, out: 0.75 });
    // rain runs down the lining, and drops of light hang under the blue rubber
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let i = 0; i < 9; i++) { const x = 8 + i * 8; put(b, { at: [x, H * (i % 2 ? 0.62 : 0.74), 0.5], scale: [1, 1, 0.2] }, (c) => drop(c, pick(0.9, 1.1, 1.4), FLOW, [0, 0, 0], 8)); } }, glow);
    r.shell((u, v) => Math.sin(v * PI) * 3, { nx: 10, nz: 12, color: (i, k) => ((i + k) % 2 ? BLUE : '#1f7de8'), end: YELLOW }); r.arches({ color: SHINE, step: pick(9, 8, 7), foot: H * 0.8 });
    for (let x = -22, i = 0; x < X - 4; x += pick(12, 10, 9), i++) for (const z of pick([-6, 6], [-9, 0, 9], [-12, -4, 4, 12])) drop(lamps, 0.9, '#d4f1ff', [x, H - 0.6 - i % 2 * 0.4, z], 8);
  },

  // The dam with its lake between the woods, and children with boots and umbrellas who jump into the puddles
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f8fe0', '#d8f2ff'); ['#f2545b', '#ffb03c', '#ffe96a', '#55c96a', '#3c8cf0'].forEach((c, i) => poly(c, Array.from({ length: 25 }, (_, k) => [512 - Math.cos(k / 24 * PI) * (470 - i * 9), 190 - Math.sin(k / 24 * PI) * (176 - i * 9)]), 10));
    for (const x of [60, 960]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 44, q ? 14 : 21);
    disk('#4a8c46', 512, 120, 420, 62); box('#3f9fe0', 250, 84, 524, 40); for (const x of [150, 874]) disk('#5fa84e', x, 190, 190, 130);
    for (let i = 0; i < 40; i++) { const x = (i * 83) % 300 + (i % 2 ? 0 : 730), y = 118 + (i * 37) % 80; poly(i % 3 ? FIR : WOOD, [[x - 14, y + 16], [x, y - 28], [x + 14, y + 16]]); }
    poly(WALL, [[290, 96], [734, 96], [690, 210], [334, 210]]); for (let i = 1; i < 11; i++) poly(JOINT, [[290 + i * 40.4, 100], [334 + i * 32.4, 208]], 2); for (const y of [134, 172]) box(JOINT, 302, y, 420, 3);
    box(CREST, 282, 86, 460, 14); for (const x of [452, 496, 540]) { box('#4c5a66', x, 100, 32, 12); poly(FLOW, [[x + 2, 108], [x + 30, 108], [x + 32, 210], [x, 210]]); for (const q of [7, 16, 25]) poly(WHITE, [[x + q, 114], [x + q, 204]], 3); }
    box('#7cc05c', 0, 204, w, 60); disk(POOL, 512, 226, 200, 20); for (let i = 0; i < 9; i++) disk(WHITE, 440 + i * 18, 212, 13);
    for (const [x, c, k] of [[90, '#e8433c', '#a8703f'], [250, YELLOW, '#f0c090'], [770, '#55b96a', '#8a5836'], [930, '#f27aa0', '#f0c090']]) {
      disk(POOL, x, 240, 62, 12); for (const q of [-1, 1]) { poly(PALE, [[x + q * 30, 236], [x + q * 50, 206]], 7); poly(NAVY, [[x + q * 8, 196], [x + q * 15, 212]], 9); poly(BLUE, [[x + q * 15, 212], [x + q * 16, 226], [x + q * 25, 227]], 13); poly(c, [[x, 166], [x + q * 32, 146]], 9); }
      poly(c, [[x - 11, 158], [x + 11, 158], [x + 19, 198], [x - 19, 198]]); disk(k, x, 142, 16); disk(c, x, 133, 18, 11); for (const q of [-6, 6]) disk(INK, x + q, 143, 2.5); poly(INK, [[x - 5, 150], [x, 153], [x + 5, 150]], 2.5);
    }
  },
};
