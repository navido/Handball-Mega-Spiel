// Rostock: the Scheren-Arena. The stadium is a big friendly beach crab on the sand of Warnemuende, and the fans walk in between its raised claws.
// First a small crab, then a bigger one with a fishing net on its back, then a giant that carries a whole fishing cutter and holds a ball and a flag.
// Inside it is the shell from below: orange ribs, nets with buoys as lamps, and two claws in the corners. The landmark is the old lighthouse.
import { arcade, blob, block, brush, copies, disc, extrude, field, fir, flagpole, gabled, loft, path, post, put, ringOf, road, sidesOf, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1f6fd6', YELLOW = '#ffd23f', WHITE = '#ffffff', CRAB = '#f4702c', RED = '#d94f1c', CREAM = '#fff0cf', INK = '#26222e', SAND = '#f0dba6', WOOD = '#a8713f', SEA = '#2f9bd8', NAVY = '#1c3f78', GREEN = '#1d6b52', PINK = '#ff9a86';

// A claw that points up, 2 units high, its flat side looks to +z. The wrist is at the origin. s = side of the thick finger
const claw = (b, s, sit, seg = 12) => {
  blob(b, [0, 0.58, 0], [0.56, 0.66, 0.36], CRAB, { e: 2.3, seg: seg + 4, rows: seg - 2, taper: -0.25, low: 0 });
  for (const [q, l, r] of [[s, 1, 0.33], [-s, 0.84, 0.25]]) tube(b, [[0.3, 0.8], [0.56, 1.16], [0.6, 1.46], [0.46, 1.76], [0.16, 2.02]].map(([x, y]) => [x * q, 0.8 + (y - 0.8) * l, 0]), [r, r, r * 0.84, r * 0.6, 0.03], [CRAB, CRAB, CRAB, CREAM], { seg });
  for (const y of [1.05, 1.3, 1.52]) b.ball(0.09, { color: CREAM, at: [s * (0.24 + (y - 1) * 0.2), y, 0] }, 7, 5);
};
// An eye, 1 = its radius, looks to +z
const eye = (b) => { b.ball(1, { color: WHITE, at: [0, 0, 0] }, 18, 12); blob(b, [0, 0, 0.62], [0.56, 0.64, 0.46], INK); b.ball(0.2, { color: WHITE, at: [0.22, 0.28, 1] }, 8, 6); };
// A small crab that waves, 2 units wide, looks to +z
const crab = (b) => {
  blob(b, [0, 0.55, 0], [1, 0.5, 0.75], CRAB);
  for (const s of [-1, 1]) {
    for (const z of [-0.4, 0, 0.4]) path(b, [[s * 0.8, 0.5, z], [s * 1.35, 0.7, z * 1.4], [s * 1.6, 0, z * 1.6]], 0.16, RED);
    put(b, { at: [s * 0.33, 1.25, 0.4], scale: 0.27 }, eye); post(b, s * 0.33, 0.8, 0.35, 0.09, 0.4, CRAB);
    tube(b, [[s * 0.75, 0.6, 0.4], [s * 1.35, 0.8, 0.5], [s * 1.4, 1.2, 0.5]], 0.15, RED, { seg: 7 }); put(b, { at: [s * 1.4, 1.1, 0.5], scale: 0.62 }, (c) => claw(c, s, 0, 7));
  }
};
// A fishing cutter, 2 units long, bow at -x
const cutter = (b, c = BLUE) => {
  loft(b, [[-0.04, 0.7, 0.16, RED], [0.1, 0.9, 0.3, c], [0.34, 1, 0.34, WHITE], [0.42, 1.02, 0.35], [0.42, 0, 0, WOOD]], { seg: 16, e: 1.6 });
  block(b, -0.5, 0.4, -0.18, -0.08, 0.85, 0.18, WHITE); block(b, -0.56, 0.85, -0.22, -0.02, 0.92, 0.22, CRAB); block(b, -0.52, 0.6, -0.19, -0.2, 0.76, 0.19, NAVY);
  post(b, 0.12, 0.4, 0, 0.03, 1.2, WOOD); for (const s of [-1, 1]) path(b, [[0.12, 0.6, 0], [0.4, 1.35, s * 0.5], [0.12, 1.55, 0]], 0.035, WOOD);
};

export default {
  id: 'rostock',
  name: { de: 'Scheren-Arena', en: 'The Big Claw' }, hello: { de: 'KNEIF, KNEIF!', en: 'SNIP, SNAP!' }, colors: [BLUE, YELLOW],
  look: { out: '#1f78c8', wood: '#f0d29a', area: '#ea6a3a' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15.5, 19.5) }),

  // The beach of Warnemuende: the sea behind it, beach chairs, dunes, and the fishermen's houses with red roofs
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86bd5e'); for (let i = 0; i < 12; i++) disc(ground, rnd(-400, 460), rnd(90, 330), 60, 14, '#99ca6e');
    field(ground, -720, -720, 720, -100, SEA);
    for (const [m, c] of [[5, WHITE], [0, SAND]]) { for (let i = -7; i < 8; i++) disc(ground, i * 52, -96, 38, 12 + (i & 1) * 6 + m, c); disc(ground, 92, -118, 50 + m, 34 + m, c); }
    field(ground, -400, -100, 420, -44, SAND); disc(ground, 0, 0, 128, 74, SAND);
    road(ground, [[-170, 0], [-40, 0]], 15, '#c99a62'); for (let x = -166; x < -44; x += 5) field(ground, x, -7.5, x + 0.7, 7.5, '#a87a48');
    for (const [x, z, s, c] of [[-60, -165, 17, BLUE], [10, -215, 14, GREEN], [170, -185, 18, RED], [-160, -230, 15, YELLOW]]) put(land, { at: [x, 0, z], scale: s, turn: 0.3 }, (b) => cutter(b, c));
    copies(land, Array.from({ length: 11 }, (_, i) => ({ at: [126 + (i % 6) * 15, 0, i < 6 ? -66 : -44], light: 0.9 + (i * 3 % 4) * 0.04 })), (b) => gabled(b, { w: 11, h: 9, d: 12, top: 7, wall: '#fbf0d8', roof: '#b9503c' }));
    for (const x of [-150, -96, -42, 12]) for (let i = 0; i < 14; i++) post(land, x, 0, -88 - i * 4, 0.9, 3.4, WOOD); // groynes
    // beach chairs, and crabs that wave
    for (const c of [BLUE, YELLOW]) {
      const at = []; spread(rnd, 15, [-120, -88, 120, 76], (x, z) => free(x, z, 9) && (z < -48 ? x < 50 : z > 46 && x > -26 && Math.hypot(x / 124, z / 74) < 0.96), (x, z) => at.push({ at: [x, 0, z], turn: rnd(-0.9, 0.3), scale: 1.9 }));
      copies(land, at, (b) => { block(b, -1.2, 0, -0.9, 1.2, 0.9, 1, CREAM); block(b, -1, 0.9, -0.4, 1, 1.1, 0.9, c); extrude(b, [[-0.9, 0.9], [-0.4, 0.9], [-0.4, 2.3], [0.7, 2.7], [0.6, 3.1], [-0.7, 2.9], [-1.1, 2.2]], { axis: 'x', from: -1.2, to: 1.2, color: CREAM, edge: c }); });
    }
    for (const [x, z, t] of [[-76, 48, -0.5], [-42, 62, -0.2], [-96, 30, -0.9]]) put(land, { at: [x, 0, z], turn: t, scale: 3.4 }, crab);
    spread(rnd, 50, [-200, -40, 290, 170], (x, z) => free(x, z, 20) && Math.hypot(x / 140, z / 88) > 1 && !(z < -20 && x < 230) && !(x < -40 && Math.abs(z) < 26), (x, z, i) => (i % 3 ? tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']) : fir(land, x, z, rnd(1.5, 2.2), '#2f7448')));
  },

  house({ shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 41, 50), Z = pick(23, 27.5, 32.5), h = pick(14, 18.5, 24), rim = pick(5.4, 7, 9), rx = (x1 + 36) / 2, cx = (x1 - 36) / 2, E = 2.5, U = pick(1, 1.25, 1.55);
    const inside = (x, z) => 1 - Math.abs((x - cx) / rx) ** E - Math.abs(z / Z) ** E, top = (x, z) => rim + (h - rim) * Math.max(0, inside(x, z)) ** (1 / E), ring = (n, m) => ringOf(n, { x: cx, rx: rx + m, rz: Z + m, e: E });
    // the belly with round windows, the shell above it with its wavy edge and its bumps
    loft(shell, [[0, rx - 1, Z - 1, '#f2cf98'], [rim, rx - 1, Z - 1]], { seg: 44, e: E, at: [cx, 0, 0] });
    sidesOf(ring(24, -1)).forEach((w, i) => { if (Math.abs(i - 11.5) > 1) windows(lamp, w, { n: 1, y: rim * 0.24, w: rim * 0.44, h: rim * 0.44, round: true, off: 0.5, color: NAVY, frame: [shell, WHITE] }); });
    blob(shell, [cx, rim, 0], [rx, h - rim, Z], CRAB, { e: E, seg: 48, rows: 26, low: rim });
    ring(32, -0.4).forEach(([x, z], i) => blob(shell, [x, rim + 0.2, z], [1.9 * U, 1.2 * U, 1.9 * U], i % 2 ? RED : CRAB, { seg: 10, rows: 6 }));
    for (const [u, v, r] of [[-0.42, 0.34, 2], [-0.1, 0.62, 2.4], [0.02, 0.2, 1.7], [0.3, 0.45, 2.6], [0.66, 0.5, 1.9], [0.62, 0.12, 2.2]]) for (const s of [-1, 1]) { const x = cx + u * rx, z = s * v * Z; blob(shell, [x, top(x, z), z], [r * U, 0.9 * U, r * U], CREAM, { seg: 12, rows: 6 }); }
    for (const s of [-1, 1]) {
      // four legs with a knee and a cream tip
      for (let i = 0; i < 4; i++) { const x = cx + rx * (i * 0.38 - 0.42), o = (i - 1.5) * 1.6 * U; tube(shell, [[x, rim - 1, s * (Z - 4)], [x + o, rim + 4.4 * U, s * (Z + 2 * U)], [x + o * 1.5, rim * 0.5, s * (Z + 4.7 * U)], [x + o * 1.7, -0.3, s * (Z + 4.9 * U)]], [1.7 * U, 1.5 * U, 1.1 * U, 0.25], [RED, CRAB, CREAM], { seg: 9 }); }
      // the arms and the claws. The near one stays lower, otherwise it hides the eyes in the flight
      const S = pick(5.8, 7.4, 9.2), y = s > 0 ? pick(6, 8.5, 11) : pick(8, 13, 18), z = s * pick(20, 24.5, 30);
      tube(shell, [[-20, rim - 0.4, s * (Z - 8)], [-34, rim * 0.7, z * 1.08], [-38.5, rim, z * 1.08], [-38, y + 1, z]], [2.6 * U, 2.4 * U, 2.3 * U, 1.6 * U], RED, { seg: 10 });
      put(shell, { at: [-38, y, z], turn: -0.4, scale: S }, (b) => { claw(b, s); if (size > 2 && s > 0) { b.ball(0.36, { color: YELLOW, at: [0, 1.62, 0] }, 14, 10); for (const t of [0, PI / 2]) path(b, ringOf(14, { rx: 0.36 }).map(([a, c]) => [a * Math.cos(t), 1.62 + c, a * Math.sin(t)]), 0.04, BLUE, true); } });
      if (size > 2 && s < 0) flagpole(shell, -38, z, { y: y + 10, h: 17, w: 9, d: 6, colors: [YELLOW, BLUE, YELLOW, BLUE] });
      // the eyes on their stalks look at the fans, and a little to the side from which the flight comes
      const R = pick(2.5, 3.1, 3.8), ex = pick(-27, -25, -23), ez = s * R * 1.7, ey = top(ex, 0) + R * 2.5; tube(shell, [[ex + 2, top(ex, 0) - 2, ez * 0.9], [ex, ey, ez]], R * 0.5, CRAB); put(shell, { at: [ex, ey, ez], turn: -1.1, scale: R }, eye);
      blob(shell, [-34, rim + 1.4 * U, s * 11 * U], [1.4, 1.2 * U, 2 * U], PINK);
    }
    // the door, and the name on a plank. The smile sits above it
    const w = pick(6.6, 7.4, 8.6), d = pick(6, 7.3, 9.3); arcade(shell, [[-35, -w], [-35, w]], { n: 1, h: d, depth: 4.5, pier: 0.26, color: WOOD, edge: '#7c4e2a', pane: [lamp, '#ffe27a'] });
    sign({ at: [-39.9, d + 1.3, 0], w: w * 2.1, h: pick(2.5, 2.9, 3.4), back: BLUE });
    tube(shell, Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1, z = t * 6.4 * U, y = d + pick(3.6, 4.4, 5.6) + t * t * 1.7 * U; let x = -37; while (top(x, z) < y && x < -20) x += 0.2; return [x - 0.2, y, z]; }), 0.42 * U, INK);
    if (size < 2) return;
    // the net over its back
    const a0 = cx + rx * 0.16, a1 = cx + rx, W = Z * 1.1; for (let k = -6; k < 9; k++) for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i < 25; i++) { const t = i / 12 - 1, x = a0 + k * 5.6 + (s * t + 1) * W / 2, z = t * Z; if (x > a0 && inside(x, z) > 0) pts.push([x, top(x, z) + 0.4, z]); }
      if (pts.length > 1) path(shell, pts, 0.42, s > 0 ? BLUE : YELLOW);
    }
    for (let i = -5; i < 6; i++) { const z = i / 5.4 * Z; if (inside(a0, z) > 0) shell.ball(1.1 * U, { color: i % 2 ? WHITE : BLUE, at: [a0, top(a0, z) + 0.5, z] }, 9, 6); }
    if (size > 2) put(shell, { at: [a0 + 17, h - 1.6, 0], turn: -0.35, scale: 12 }, (b) => cutter(b));
  },

  landmark: {
    name: { de: 'Leuchtturm Warnemünde', en: 'Warnemünde lighthouse' }, at: [92, -122], turn: -0.3,
    build({ land, glow }) { // white glazed bricks with thin green bands, two galleries, a dark round top
      const r = (y) => 6.6 - y * 0.066, parts = [[2.6, 8.2, '#8b8f96'], [1, 7.4, GREEN]];
      for (let i = 0, y = 3.6; i < 5; i++) { parts.push([5, r(y), WHITE, r(y + 5)], [0.9, r(y + 5) + 0.12, GREEN]); y += 5.9; }
      tower(land, { at: [0, 0], seg: 24, parts });
      const deck = (y, R, c) => { loft(land, [[y - 2, R - 2.4, R - 2.4, GREEN], [y, R, R, WHITE], [y + 0.6, R, R, c], [y + 0.6, 0, 0]], { seg: 24 }); const p = ringOf(20, { rx: R - 0.2 }); for (const v of [1.2, 2.1]) path(land, p.map(([x, z]) => [x, y + 0.6 + v, z]), 0.24, INK, true); for (const [x, z] of p) post(land, x, y + 0.6, z, 0.12, 2.1, INK, 0.12, 4); };
      deck(33.4, 7.2, GREEN); tower(land, { at: [0, 0], y: 34, seg: 20, parts: [[3.4, 3.7, WHITE], [0.7, 3.85, GREEN], [2.4, 3.6, WHITE]] }); deck(40.6, 5.2, GREEN);
      post(glow, 0, 41.2, 0, 2.5, 4.4, '#fff3b0', 2.5, 12); for (const [x, z] of ringOf(8, { rx: 2.6 })) post(land, x, 41.2, z, 0.2, 4.4, INK, 0.2, 4);
      loft(land, [[45.4, 3.3, 3.3, INK], [46.2, 3.3, 3.3, '#3c4650'], [48, 2.4, 2.4], [49.2, 0.9, 0.9], [49.4, 0.5, 0.5], [50.6, 0.5, 0.5], [51.4, 0, 0]], { seg: 16 });
      for (const y of [11, 17, 23, 29]) for (const q of [-0.5, 0.9]) put(land, { turn: q }, (b) => { block(b, -0.8, y, 0, 0.8, y + 2.7, r(y) + 0.25, GREEN); block(b, -0.5, y + 0.3, 0, 0.5, y + 2.4, r(y) + 0.4, INK); });
      block(land, -2.2, 0, 0, 2.2, 7, 8.7, GREEN); block(land, -1.4, 0, 0, 1.4, 5.6, 8.9, INK);
    },
  },

  // Blue and yellow hoops like the shirt, a rope with floats of cork in front. The corners belong to the claws
  stands({ tier, pick, size, rail, along, ribbon, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#e2bd80', '#edcd96'], edge: CREAM, corner: false, paint: (u, row) => (row % 2 ? YELLOW : BLUE) };
    const rope = (d, y, where) => { rail(d, y, CREAM, { sides: where, t: 0.16, gaps: true }); along(d, 1.3, (u, side, at, f, i) => free(u, side) && solid.ball(0.3, { color: i % 3 ? '#c98a4e' : CRAB, at }, 7, 5), { y, sides: where }); };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rope(0.35, 1.25, all);
    if (size < 3) return;
    tier({ ...o, at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, float: 1 }); rope(low.d + 0.65, low.y + 3.6, sides); ribbon(low.d + 0.56, low.y + 1.9, 0.8, [BLUE, YELLOW], { sides, len: 2 });
  },

  // The shell from below
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), m = pick(6, 8.8, 13.8);
    const p = r.cut(C, { color: '#f6d9a4' }); r.band(1, 2, CRAB); r.band(H - 0.8, 1.6, CRAB); r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.6, 7.4, 9), frame: BLUE });
    for (const i of [1, 3]) arcade(walls, [p[i], p[i + 1]], { n: 1, h: H - 1, depth: 0.7, pier: 0.2, spring: 0.55, color: BLUE, edge: YELLOW, pane: [glow, '#8fd4ff'] });
    r.niche(walls, claw, { scale: pick(4.3, 5, 6.3) });
    for (const s of ['left', 'right']) windows(glow, r.wallOf[s], { n: 10, y: H - 5.8, w: 2.8, h: 3.4, round: true, color: '#8fd4ff', frame: [walls, WHITE] });
    r.arches({ color: RED, step: pick(7, 7, 8), foot: H * 0.8, w: 0.9 }); r.shell((u, v) => Math.sin(v * PI) * 3, { y: H, nx: 20, nz: 14, color: (i) => (i % 2 ? '#ffb27a' : '#ff9c5e'), end: CRAB });
    // the net under the roof
    const n = 7, at = (i, k) => [i * 9 - 32, H + 0.6 - Math.sin(k / n * PI * 3) ** 2 * 1, (k / n * 2 - 1) * (Z - 1)];
    for (let i = 0; i * 9 - 32 < X - 4; i++) for (let k = 0; k < n; k++) for (const s of [0, 1]) path(beams, [at(i + s, k), at(i + 1 - s, k + 1)], 0.16, s ? YELLOW : BLUE);
    for (let x = -22; x < X - 4; x += pick(11, 9, 8)) for (const [i, z] of pick([-7, 0, 7], [-10, -3.4, 3.4, 10], [-15, -7.5, 0, 7.5, 15]).entries()) { lamps.ball(0.75, { color: ['#fff6d8', YELLOW, '#ffb04a'][i % 3], at: [x, H - 1, z] }, 8, 5); beams.box(0.1, 1.4, 0.1, { color: INK, at: [x, H + 0.2, z] }); }
  },

  // The sea with cutters, the lighthouse in the middle, crabs on the beach that wave
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a9be8', '#dcf4ff'); disk('#fff0a0', 230, 48, 24); for (const x of [90, 360, 690, 930]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 44, 20 - q * q / 99);
    box('#1f86cc', 0, 128, w, 128); for (let i = 0; i < 40; i++) poly('#8fd4ff', [[(i * 173) % w, 136 + (i * 29) % 58], [(i * 173) % w + 26, 136 + (i * 29) % 58]], 3);
    for (const [x, y, s, c] of [[130, 158, 1, RED], [345, 148, 0.75, BLUE], [700, 150, 0.8, GREEN], [900, 162, 1.1, BLUE]]) { const f = (...p) => p.map(([a, e]) => [x + a * s, y + e * s]); poly(WOOD, f([10, -4], [10, -74]), 4); poly(WOOD, f([10, -20], [44, -58], [10, -72]), 3); box(WHITE, x - 30 * s, y - 34 * s, 30 * s, 34 * s); box(NAVY, x - 25 * s, y - 28 * s, 20 * s, 10 * s); poly(c, f([-62, -12], [56, -8], [44, 18], [-42, 18])); }
    disk(SAND, 512, 262, 720, 62); disk('#6aa85c', 512, 208, 110, 14);
    poly(WHITE, [[484, 206], [494, 74], [530, 74], [540, 206]]); for (let i = 0; i < 5; i++) box(GREEN, 493 - i * 2, 88 + i * 25, 38 + i * 4, 5); box(GREEN, 482, 68, 60, 7); box(WHITE, 497, 44, 30, 24); box(GREEN, 490, 38, 44, 6); box('#ffe27a', 501, 22, 22, 16); disk(INK, 512, 20, 14, 10); box(INK, 505, 184, 14, 22);
    for (const [x, y, s] of [[70, 222, 1], [240, 232, 1.25], [405, 226, 0.9], [625, 228, 1], [790, 234, 1.3], [955, 224, 1]]) {
      for (const q of [-1, 1]) {
        for (const d of [6, 15]) poly(RED, [[x + q * 20 * s, y], [x + q * 42 * s, y - 2 * s + d / 2], [x + q * 46 * s, y + d * s]], 5 * s);
        poly(RED, [[x + q * 24 * s, y - 6 * s], [x + q * 44 * s, y - 16 * s], [x + q * 42 * s, y - 32 * s]], 7 * s); disk(CRAB, x + q * 42 * s, y - 42 * s, 13 * s, 14 * s); poly(SAND, [[x + q * 42 * s, y - 42 * s], [x + q * 36 * s, y - 62 * s], [x + q * 50 * s, y - 62 * s]]);
      }
      disk(CRAB, x, y, 32 * s, 18 * s); for (const q of [-1, 1]) { poly(CRAB, [[x + q * 10 * s, y - 10 * s], [x + q * 10 * s, y - 24 * s]], 5 * s); disk(WHITE, x + q * 10 * s, y - 27 * s, 8 * s); disk(INK, x + q * 9 * s, y - 27 * s, 4 * s); }
      poly(INK, [[x - 11 * s, y - 2 * s], [x - 5 * s, y + 5 * s], [x + 5 * s, y + 5 * s], [x + 11 * s, y - 2 * s]], 3 * s);
    }
  },
};
