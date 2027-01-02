// Lemgo: the Megafon-Halle. The stadium IS a giant megaphone that lies in front of the town and shouts "TOOOOR!" to the fans: a white rim, a red funnel
// with the door deep inside, a blue body with white rings that gets narrow and low to the back, and there a round mouthpiece, a handle and a trigger.
// A cheering cone, then a megaphone with a handle and a strap, then a huge one with three sound waves and two loudspeakers on masts.
// Inside one sits in the red funnel: loudspeakers in the corners, seats in waves of sound, rings of light that get smaller to the back.
import { arcOf, arcade, block, brush, copies, disc, extrude, gableRoof, gabled, hill, path, post, put, quad, road, sidesOf, spread, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#35a3ea', WHITE = '#ffffff', NAVY = '#20407c', RED = '#e8432f', DEEP = '#b92c26', GOLD = '#ffcf3a', LIT = '#ffe9a0';
const STONE = '#fdfaf2', BRICK = '#7d6252', SHELL = '#cfa65c', SHUT = '#2f6044', ROOF = '#a8402e', GLASS = '#2c4a78', LAWN = '#79b957', SAND = '#ecdcb4';

// A smooth horn around the z axis, its mouth looks to +z. rows = [z, radius, colour, height of the middle], low = nothing of it lies deeper
const horn = (b, rows, seg = 40, low = -99) => {
  const at = ([z, r, , y = 0], a) => [Math.cos(a) * r, Math.max(low, y + Math.sin(a) * r), z];
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < seg; i++) {
    const a = i / seg * PI * 2, e = (i + 1) / seg * PI * 2, n = b.size * 3, [p, q] = [rows[k], rows[k + 1]];
    quad(b, at(p, a), at(p, e), at(q, e), at(q, a), p[2]);
    [a, e, e, a].forEach((v, j) => { const m = n + j * 3, l = Math.hypot(b.n[m], b.n[m + 1]) * (Math.cos((a + e) / 2) * b.n[m] + Math.sin((a + e) / 2) * b.n[m + 1] < 0 ? -1 : 1); b.n[m] = Math.cos(v) * l; b.n[m + 1] = Math.sin(v) * l; });
  }
};
// The loudspeaker of the corners and of the masts, radius 1
const speaker = (b) => horn(b, [[-1.15, 0, NAVY], [-1.15, 0.42, NAVY], [-0.8, 0.42, WHITE], [-0.8, 0.32, BLUE], [-0.35, 0.55, BLUE], [-0.05, 0.9, WHITE], [0, 1, WHITE], [0.16, 1, WHITE], [0.16, 0.86, RED], [-0.3, 0.45, DEEP], [-0.5, 0.3, GOLD], [-0.1, 0, GOLD]], 24);
// The gable of the landmark: four steps with round shoulders, half of its width is 13, it is 27 high
const STEPS = [13, 9.8, 6.6, 3.5, 1.6], GABLE = STEPS.slice(0, 4).flatMap((w, k) => [[w, k * 6], ...[0, 0.25, 0.5, 0.75, 1].map((t) => [STEPS[k + 1] + (w - STEPS[k + 1]) * Math.cos(t * PI / 2), k * 6 + 1 + 3.8 * Math.sin(t * PI / 2)])]).concat([[1.6, 25.4], [0, 27]]);
const FRONT = [...GABLE, ...GABLE.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
// Waves of sound: the seats in rings around the far goal
const wave = (u, row, side) => (Math.hypot(...(side === 'far' ? [row + 9, u] : [34 - u, row + 15])) % 6 < 3 ? BLUE : WHITE);

export default {
  id: 'lemgo',
  name: { de: 'Megafon-Halle', en: 'Megaphone Hall' }, hello: { de: 'LAUT! LAUTER!', en: 'LOUD! LOUDER!' }, colors: ['#6cc4f2', WHITE],
  look: { out: '#2b7fc4', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The land of Lippe: fields, the little river Bega, the old town around the market and the woods of the Teutoburg Forest
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc665'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), ['#a3cf70', LAWN, '#e0d27c'][i % 3]);
    for (const [m, c] of [[5, '#a9d883'], [0, '#3c9ad6']]) road(ground, [[-420, -110], [-150, -84], [-30, -96], [50, -72], [170, -60], [460, -90]], 12 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); disc(ground, 92, -116, 50, 30, SAND);
    for (const [x, h] of [[250, 34], [70, 26], [-130, 32]]) hill(land, x, -290, { rx: 150, h, color: '#4f9450' });
    copies(land, Array.from({ length: 21 }, (_, i) => ({ at: i < 13 ? [-64 + i * 21, 0, -168 - (i % 3) * 5] : [i < 17 ? 8 + (i - 13) * 14 : 134 + (i - 17) * 14, 0, -128 - (i % 2) * 6], light: 0.86 + (i * 3 % 4) * 0.05 })), (b) => gabled(b, { w: 12, h: 10, top: 8, wall: '#fff3dc', roof: ROOF, beams: '#6a4230' }));
    spread(rnd, 54, [-190, -230, 280, 170], (x, z) => free(x, z, 20) && !(z < -50 && z > -190 && x > -80), (x, z) => tree(land, x, z, rnd(1.5, 2.4), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const R = pick(14.5, 18.5, 23), cy = pick(10.5, 12.5, 15), x1 = pick(38, 46, 56), k = R / 23, x0 = pick(-26, -24, -22), foot = pick(4.6, 5.4, 6.4), W = pick(20, 24, 29), end = pick(26, 27, 30), low = pick(5, 5.6, 6.4), r = pick(7.4, 8.4, 9.6);
    for (const [m, c] of [[14, '#a3d37c'], [7, SAND]]) disc(ground, x1 / 2 - 18, 0, x1 / 2 + 22 + m, W + 4 + m, c);
    // the house below the megaphone, white and blue like its foot. It is open where the funnel ends
    const plan = (q) => [[end + q, -W * 0.68], [end + q, W * 0.68], [end - 5, W * 0.8 + q], [-22, W + q], [-25 - q, W - 5], [-25 - q, r + 3 - q * 0.1], [x0 + 1 - q * 0.1, r + 3 - q * 0.1], [x0 + 1 - q * 0.1, q * 0.1 - r - 3], [-25 - q, q * 0.1 - r - 3], [-25 - q, 5 - W], [-22, -W - q], [end - 5, -W * 0.8 - q]];
    extrude(shell, plan(0), { axis: 'y', from: 0, to: foot, edge: BLUE }); extrude(shell, plan(0.7), { axis: 'y', from: foot - 0.8, to: foot + 0.3, color: '#e4f1fa', edge: WHITE });
    windows(lamp, sidesOf(plan(0))[2], { n: pick(6, 8, 10), y: 1, w: 2.6, h: foot - 2.6, round: true, color: NAVY, frame: [shell, WHITE] });
    // the megaphone: z runs to the fans
    put(shell, { turn: -PI / 2 }, (b) => {
      const m = 6.6 * k, back = -x1, y = cy - 1.5 * k, mid = cy - 0.7;
      horn(b, [[back, 0, NAVY, y], [back, m, NAVY, y], [back + 1.5, m * 1.25, NAVY, y], [back + 4, m * 1.1, NAVY, y], [back + 5, m * 0.6, WHITE, y], [back + 8, m * 0.6, WHITE, y], [back + 8, m, WHITE, y], [back + 11, m * 1.06, BLUE, y],
        [-10, R * 0.45, WHITE, mid], [-6.5, R * 0.475, BLUE, mid], [14, R * 0.62, WHITE, cy], [17.5, R * 0.65, BLUE, cy], [23, R * 0.72, BLUE, cy], [28, R * 0.82, BLUE, cy], [33, R * 0.95, WHITE, cy], [34, R * 1.05, WHITE, cy], [37, R * 1.08, WHITE, cy], [39, R * 1.05, WHITE, cy], [39.6, R * 0.98, WHITE, cy], [39, R * 0.9, WHITE, cy]], 48, -0.6);
      const q = (t) => [39 + (-x0 - 39) * t, R * 0.9 + (r - R * 0.9) * t ** 0.7, t * 8 % 2 < 1 ? RED : '#f2604a', cy + (low - cy) * t];
      horn(b, [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => q(t / 8)), [-x0, 0, DEEP, low]], 48, 0.04);
      // the handle with the trigger, and from the second size on the strap
      tube(b, [[0, y - m * 0.8, 12 - x1], [0, m * 0.4, 6 - x1]], m * 0.6, NAVY, { seg: 14 }); tube(b, [[0, y - m, 18 - x1], [0, y - m * 1.5, 17 - x1], [0, y - m * 1.9, 19 - x1]], k, RED);
      if (size > 1) tube(b, arcOf([0, cy + R * 0.62, 15], [0, y + m, 10 - x1], pick(0, 3.6, 4.6), 14), pick(0, 0.8, 1), RED);
    });
    block(shell, -41, 0.05, -5, x0, 0.12, 5, SAND);
    // the door in the throat of the funnel
    const w = pick(5.2, 5.8, 6.6), h = pick(6.6, 7.6, 9); arcade(shell, [[x0 - 0.2, -w], [x0 - 0.2, w]], { n: 1, h, depth: 1.4, pier: 0.16, spring: 0.35, color: WHITE, edge: LIT, pane: [lamp, '#ffdc8a'] });
    sign({ at: [x0 - pick(3, 4, 5), h + pick(2, 2.5, 3), 0], w: pick(11, 14, 18), h: pick(2, 2.6, 3.4), back: NAVY });
    if (size > 1) sign({ at: [0, foot + 1.7, W * 0.9 + 1], w: pick(0, 16, 20), h: pick(0, 2.6, 3.2), turn: -0.09, back: NAVY });
    // waves of sound left and right of the rim
    for (const s of [-1, 1]) for (let j = 0; j < size; j++) { const q = R * 1.08 + 3.4 + j * 4, a = -Math.asin(cy / q); tube(lamp, Array.from({ length: 9 }, (_, i) => { const e = a + (0.7 - a) * i / 8; return [-39.4 - j * 4, cy + Math.sin(e) * q, s * Math.cos(e) * q]; }), pick(0.6, 0.7, 0.8), GOLD); }
    if (size > 2) for (const s of [-1, 1]) { post(shell, 25, 0, s * 35.4, 0.6, 12, WHITE, 0.5); put(shell, { at: [24, 12, s * 35.4], turn: -2.2, scale: [3.8, 3.8, 9] }, speaker); }
  },

  // Built of stone in 1571, the finest front of the old town
  landmark: {
    name: { de: 'Hexenbürgermeisterhaus', en: 'House of the Witches\' Mayor' }, at: [95, -124], turn: -0.35, scale: 1.05,
    build({ land }) { // it looks to +z
      block(land, -13, 0, -30, 13, 19, 0, STONE); gableRoof(land, [-13, -30, 13, -0.6], { y: 19, h: 21, axis: 'z', over: 0.2, color: ROOF, ends: STONE });
      put(land, { at: [0, 19, 0] }, (b) => extrude(b, FRONT, { from: -1, to: 0.3, color: STONE, edge: BRICK }));
      const wall = (w, z = 0.3) => [[-w, z], [w, z]], row = (w, n, y, h, c) => { windows(land, wall(w), { n: n * 3, y, w: 1.2, h, color: GLASS, frame: [land, BRICK] }); if (c) windows(land, wall(w), { n, y: y - 0.3, w: w * 1.5 / n, h: h * 0.55, off: 0.3, color: SHUT }); for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * (w - 0.5); block(land, x - 0.4, y - 1, 0, x + 0.4, y + h + 0.9, 0.9, BRICK); } };
      for (const y of [9.4, 18.6, 25, 31, 37]) { const w = y < 19 ? 13.5 : STEPS[(y - 19) / 6] + 0.6; block(land, -w, y, -1.2, w, y + 0.9, 1.2, BRICK); }
      row(13, 3, 11.4, 5.4); STEPS.slice(0, 4).forEach((w, k) => {
        const a = STEPS[k + 1]; if (k < 3) row(a, 3 - k, 20.6 + k * 6, 3.4, 1);
        // a shell of gold in every round shoulder, and a small pointed stone beside it
        for (const s of [-1, 1]) { post(land, s * (w + 0.1), 19.5 + k * 6, -0.3, 0.75, 4.4, BRICK, 0.05, 6); for (const t of [0.1, 0.45, 0.8, 1.15, 1.5]) path(land, [[s * (a + 0.3), 20.2 + k * 6, 0.4], [s * (a + 0.3 + (w - a - 0.8) * Math.cos(t)), 20.2 + k * 6 + 3 * Math.sin(t), 0.4]], 0.5, SHELL); }
      });
      land.ball(1.3, { color: BRICK, at: [0, 47, -0.3] }, 9, 6);
      // the two bay windows and the door between them
      for (const s of [-1, 1]) put(land, { at: [s * 8.3, 0, 2] }, (b) => { block(b, -3.7, 0, -2, 3.7, 16.5, 2, '#a58a76'); for (const y of [0, 7.8, 15.8]) block(b, -4.1, y, -2, 4.1, y + 1, 2.4, BRICK); windows(b, [[-3.7, 2], [3.7, 2]], { n: 3, rows: 2, y: 2, gap: 7.8, w: 1.6, h: 4.8, color: GLASS }); extrude(b, [[-4, 16.8], [4, 16.8], [2.2, 18.6], [0, 21], [-2.2, 18.6]], { from: -1, to: 2, color: STONE, edge: BRICK }); });
      for (const [x, y, z, l] of [[-8.3, 17, 4.1, 2.6], [8.3, 17, 4.1, 2.6], [0, 38.4, 0.5, 2.6]]) for (let i = 0; i < 5; i++) path(land, [[x, y, z], [x + Math.cos((i + 0.5) / 5 * PI) * l, y + Math.sin((i + 0.5) / 5 * PI) * l, z]], 0.5, SHELL);
      arcade(land, wall(3.4, 0), { n: 1, h: 8.6, depth: 1.6, pier: 0.34, color: BRICK, pane: [land, '#6a3a24'] });
    },
  },

  stands({ tier, pick, size, rail, ribbon, solid, glow, X, Z }) {
    const sides = ['left', 'right'], o = { run: 1, paint: wave, color: ['#4f74b0', '#5a80bb'], edge: WHITE, corner: false }, low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides });
    for (const q of [-1, 1]) { // waves of sound on the floor of the corners
      extrude(solid, [[25.2, 15.2 * q], [X, 15.2 * q], [X, Z * q], [25.2, Z * q]], { axis: 'y', from: 0, to: 0.6, color: NAVY });
      for (let j = 0; j < pick(3, 5, 8); j++) path(glow, Array.from({ length: 7 }, (_, i) => [25.4 + Math.sin(i / 12 * PI) * (j * 1.5 + 1.2), 0.7, (15.4 + Math.cos(i / 12 * PI) * (j * 1.5 + 1.2)) * q]), 0.45, j % 2 ? WHITE : GOLD);
    }
    if (size < 3) return;
    tier({ ...o, at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, float: 1 }); rail(low.d + 0.6, low.y + 3.6, WHITE, { sides, t: 0.16 }); ribbon(low.d + 0.56, low.y + 1.7, 1, [RED, WHITE, GOLD, WHITE], { sides, len: 1.4 });
  },

  // The red funnel from inside
  room(r) {
    const { pick, X, Z, H, size, walls, glow, lamps } = r, C = pick(3.5, 6, 13), low = pick(1.2, 4.9, 5), m = C + pick(1.5, 2, 1), up = (u, v) => (1 - u) * 4 + Math.sin(v * PI) * (2 + (1 - u) * 5);
    r.cut(C, { color: '#e2553f' }); r.band(H - 0.6, 1.2, WHITE); r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.6, 7.4, 9), frame: WHITE, out: 0.3 });
    // the loudspeakers, with a wave of light around them
    const R = pick(2.3, 3.4, 5); r.niche(walls, (b) => { put(b, { at: [0, R + 0.7, 0], scale: R }, speaker); if (size > 1) put(b, { at: [0, R * 2.8, -R * 0.3], scale: R * 0.66, rot: [0.25, 0, 0] }, speaker); });
    // sound on the long walls
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let i = 0; i < 7; i++) { const q = 9 + i * 6; path(b, Array.from({ length: 7 }, (_, j) => { const a = j / 6 * 1.3, x = Math.cos(a) * q + C - 4; return [s === 'left' ? l - x : x, 3 + Math.sin(a) * q, 0.2]; }).filter((p) => p[1] < H - 1), 0.5, i % 2 ? GOLD : WHITE); } }, glow);
    r.shell(up, { y: H, nx: 10, nz: 14, color: (i) => (i % 2 ? '#e2553f' : '#f07058'), end: '#c43a2c' });
    for (let i = 0, n = pick(4, 5, 7); i < n; i++) { const u = 0.36 + 0.6 * i / (n - 1); path(lamps, Array.from({ length: 13 }, (_, j) => { const v = 0.04 + j / 12 * 0.92; return [X * u - 45 + 45 * u, H + up(u, v) - 0.5, (v * 2 - 1) * Z]; }), 0.7, i % 2 ? LIT : WHITE); }
  },

  // The market of Lemgo: everybody shouts and sings
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a9be8', '#dcf4ff'); disk(WHITE, 90, 40, 40, 14); disk(WHITE, 940, 44, 44, 14); disk('#4f9450', 512, 250, 640, 130);
    for (let i = 0; i < 12; i++) { const x = i * 62 + (i > 5 ? 290 : 0), y = 112 + (i * 37 % 4) * 9; box(i % 2 ? '#fff3dc' : '#f4d9a8', x, y, 60, 110); poly(i % 3 ? ROOF : '#c4593c', [[x - 4, y], [x + 30, y - 44], [x + 64, y]]); for (const q of [2, 29, 58]) poly('#6a4230', [[x + q, y], [x + q, 220]], 4); for (const q of [2, 34, 70]) poly('#6a4230', [[x, y + q], [x + 60, y + q]], 4); for (let j = 0; j < 4; j++) box(GLASS, x + 9 + (j % 2) * 28, y + 9 + (j >> 1) * 34, 14, 19); }
    box(SAND, 0, 212, w, 44); for (let i = 0; i < 40; i++) disk('#d8c490', (i * 173) % w, 220 + (i * 7) % 34, 14, 2.5);
    for (let i = 0; i < 34; i++) { const x = 20 + i * 30 + (i * 7) % 11, y = 222 + (i * 5) % 17; box([RED, BLUE, GOLD, '#4f9450'][i % 4], x - 6, y, 12, 18); disk(['#f6c9a0', '#8a5a3c', '#e0a878'][i % 3], x, y - 5, 7); }
    const S = 4.4, X = (x) => 512 + x * S, Y = (y) => 214 - y * S; // the house, drawn from the same outline as the landmark
    box(STONE, X(-13), Y(19), 26 * S, 19 * S); poly(BRICK, FRONT.map(([x, y]) => [X(x * 1.06), Y(y * 1.03 + 19)])); poly(STONE, FRONT.map(([x, y]) => [X(x * 0.95), Y(y * 0.97 + 19)]));
    for (const [y, a, n] of [[9.4, 13.5, 6], [18.6, 13.5, 4], [25, 10.4, 3], [31, 7.2, 2], [37, 4, 0]]) { box(BRICK, X(-a), Y(y + 1), a * 2 * S, S); for (let i = 0; i < n; i++) { const x = X((i + 0.5) / n * 2 * (a - 1) - a + 1) - 5; box(GLASS, x, Y(y + 5.4), 10, 15); if (n < 4) box(SHUT, x, Y(y + 3.6), 10, 8); } }
    for (const q of [-8.3, 8.3]) { box('#a58a76', X(q - 3.9), Y(17), 7.8 * S, 17 * S); for (const y of [1, 8.8, 17]) box(BRICK, X(q - 4.2), Y(y), 8.4 * S, S); for (let i = 0; i < 6; i++) box(GLASS, X(q - 3 + (i % 3) * 2.3), Y(i > 2 ? 15 : 7), 7, 22); }
    box(BRICK, X(-3), Y(8), 6 * S, 8 * S); disk('#6a3a24', 512, 196, 9, 14); box('#6a3a24', 503, 196, 18, 18);
    // notes and speech bubbles without words
    for (const [x, y, c] of [[372, 52, RED], [668, 40, NAVY], [250, 44, GOLD], [800, 50, RED]]) { disk(c, x, y, 9, 7); disk(c, x + 26, y - 5, 9, 7); poly(c, [[x + 7, y], [x + 7, y - 32], [x + 33, y - 37], [x + 33, y - 5]], 5); }
    for (const [x, y, c] of [[160, 60, WHITE], [452, 30, GOLD], [590, 40, WHITE], [880, 70, GOLD]]) { disk(c, x, y, 34, 20); poly(c, [[x - 14, y + 12], [x - 20, y + 36], [x + 6, y + 16]]); for (const q of [-14, 0, 14]) disk(NAVY, x + q, y, 4); }
  },
};
