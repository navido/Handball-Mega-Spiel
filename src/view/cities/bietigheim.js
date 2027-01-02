// Bietigheim: the Stachel-Arena. The stadium IS a hedgehog that has rolled itself up in a pile of autumn leaves.
// The fans walk in under its nose. Longer spines, a scarf and apples in size 2, a string of lights and two babies in size 3.
// Inside one sits under the leaves: light shines through them, and two hedgehogs watch from the corners. The landmark is the Enz Viaduct.
import { arcade, arcOf, arch, blob, block, brush, copies, disc, extrude, gabled, loft, onWall, post, put, ringOf, road, smoke, spread, tree, tube } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1f45b8', WHITE = '#ffffff', NUT = '#7a4526', DARK = '#4e2b1b', CREAM = '#fff0cc', FUR = '#e9bd84', INK = '#2a2026', PINK = '#f08a86', RED = '#d8402c', ORANGE = '#f07d22', GOLD = '#ffbf35', LIT = '#ffe6a0';
const LEAVES = [ORANGE, GOLD, RED, '#f59a2c', '#c9552a'], STONE = '#e3bf90', SHADE = '#b58a62', LAWN = '#8dbb56', RIVER = '#2f92d2', E = 2.3;

// A maple leaf, 1 unit high, stands on its stem and looks to +z
const half = [[0.03, 0], [0.04, 0.2], [0.34, 0.12], [0.28, 0.27], [0.54, 0.4], [0.42, 0.5], [0.46, 0.68], [0.22, 0.62], [0.15, 0.8]], OUTLINE = [...half, [0, 1], ...half.map(([x, y]) => [-x, y]).reverse()];
const leaf = (b, color, o, d = 0.05) => put(b, o, (q) => { extrude(q, OUTLINE, { from: -d, to: 0, color }); extrude(q, [[0.02, 0.1], [0, 0.85], [-0.02, 0.1]], { from: 0, to: 0.012, color: DARK }); });
// A spine: dark below, cream at the tip
const spine = (b, p, [x, y, z], l, r, i = 0) => tube(b, [p, [p[0] + x * l * 0.66, p[1] + y * l * 0.66, p[2] + z * l * 0.66]], r, i % 2 ? NUT : '#94592f', { top: r * 0.62, seg: 4, tip: l * 0.34, point: CREAM });

// A hedgehog that lies at the origin and looks to +z. half sizes [x, y, z], R = size of the head, hy, hz = its middle, look = it turns the head
const hog = (b, [X, Y, Z], { R, hy, hz, look = 0, rows = 6, n = 26, len, r, scarf = 0, spot }) => {
  blob(b, [0, 0, 0], [X, Y, Z], DARK, { e: E, seg: n, rows: rows + 6, low: 0 });
  for (let k = 0; k < rows; k++) {
    const a = 0.22 + k * 1.3 / rows, m = Math.round(n * Math.cos(a));
    for (let i = 0; i < m; i++) {
      const t = (i + k % 2 / 2) / m * PI * 2, v = [Math.cos(a) * Math.sin(t), Math.sin(a), Math.cos(a) * Math.cos(t)], f = v.reduce((s, q) => s + Math.abs(q) ** E, 0) ** (-1 / E), p = [v[0] * f * X, v[1] * f * Y, v[2] * f * Z];
      if (p[2] > 0 && Math.hypot(p[0], p[1] - hy) < R * 1.02 || p[2] > hz * 0.7 && p[1] < hy && Math.abs(p[0]) < R) continue;
      const g = [v[0] / X, v[1] / Y, v[2] / Z], l = Math.hypot(...g), d = [g[0] / l, g[1] / l + 0.25, g[2] / l - 0.75], w = Math.hypot(...d), e = d.map((q) => q / w); spine(b, p, e, len, r, i + k); spot?.(p.map((q, j) => q + e[j] * len * 0.8), i, k);
    }
  }
  for (const s of [-1, 1]) { blob(b, [s * X * 0.43, R * 0.22, hz + R * 0.35], [R * 0.3, R * 0.3, R * 0.55], FUR, { low: 0, seg: 10, rows: 6 }); }
  if (scarf) put(b, { at: [0, hy, hz - R * 0.1], turn: look * 0.6, rot: [-0.25, 0, 0] }, (q) => {
    tube(q, Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * PI) * R * 1.2, Math.sin(i / 14 * PI) * R * -0.9, R * 0.35]), R * 0.24, [BLUE, BLUE, WHITE]);
    for (let i = 0; i < 7; i++) q.box(R * 0.46, R * 0.19, R * 0.14, { color: i % 3 > 1 ? WHITE : BLUE, at: [R * (1.25 + i * 0.05), R * (-0.1 - i * 0.18), R * 0.6], rot: [0, 0, 0.26] });
  });
  put(b, { at: [0, hy, hz], turn: look, scale: R }, (q) => {
    const on = (x, y) => [x, y, 1.67 - 1.296 * Math.hypot(x, y + 0.05)];
    tube(q, [[0, -0.05, -0.2], [0, -0.05, 0.35], [0, -0.05, 0.7], [0, -0.04, 1.05], [0, 0, 1.35], [0, 0.05, 1.6]], [0.95, 0.9, 0.72, 0.45, 0.26, 0.14], [FUR, FUR, FUR, CREAM], { seg: 16 }); blob(q, [0, 0.09, 1.64], 0.17, INK, { seg: 10, rows: 7 });
    for (const s of [-1, 1]) {
      tube(q, [0.3, 0.37, 0.46, 0.55, 0.62].map((x, i) => on(s * x, 0.24 + Math.sin(i / 4 * PI) * 0.15)), 0.045, INK);
      blob(q, [s * 0.74, 0.62, 0.4], [0.24, 0.26, 0.12], '#c98d55', { seg: 10, rows: 6 }); blob(q, [s * 0.74, 0.62, 0.5], [0.15, 0.17, 0.08], PINK, { seg: 8, rows: 5 }); tube(q, [[0, -0.36, 1.25], [s * 0.18, -0.34, 1.23], [s * 0.34, -0.2, 1.24]], 0.035, INK); blob(q, on(s * 0.64, -0.12), [0.14, 0.1, 0.1], PINK, { seg: 8, rows: 5 });
    }
    // the crown of spines around the face
    for (let i = 0; i < 34; i++) { const a = i / 33 * 4.2 - 0.53, k = i % 2; spine(q, [Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.25 - k * 0.3], [Math.cos(a) * 0.8, Math.sin(a) * 0.8 + 0.1, k * 0.2 - 0.5], 0.62 + k * 0.2, 0.13, i); }
  });
};

export default {
  id: 'bietigheim',
  name: { de: 'Stachel-Arena', en: 'Prickly Arena' }, hello: { de: 'ZUSAMMENROLLEN', en: 'ROLL UP!' }, colors: [BLUE, WHITE],
  look: { out: '#2450b4', wood: '#efc88e', area: '#e8713a' },
  mood: { like: 'autumn', top: '#3a7fd0', low: '#a9d6f8', sun: [-0.6, 0.45, 0.6], mist: ['#c8def0', 0.003, 6, 0.0005] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Enz: meadows, woods in autumn, and a small town with half-timbered houses
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9cc763' : '#7fae4c');
    for (const [m, c] of [[6, '#d9c98a'], [0, RIVER]]) road(ground, [[40, -330], [70, -210], [94, -120], [112, -50], [100, 20], [70, 72], [10, 96], [-90, 112], [-230, 100]], 19 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#ecd6a4');
    copies(land, Array.from({ length: 13 }, (_, i) => ({ at: [-192 + i % 7 * 15 + (i > 6 ? 7 : 0), 0, i > 6 ? -122 : -98], turn: (i * 7 % 5 - 2) * 0.08, light: 0.9 + i % 3 * 0.06 })), (b) => gabled(b, { h: 8, beams: NUT }));
    spread(rnd, 52, [-190, -210, 280, 170], (x, z) => free(x, z, 14) && !(x > 62 && x < 130 && z > -130 && z < 60) && !(z > 50 && z < 130 && x < 100) && !(x < -80 && z < -84 && z > -136) && !(z < -84 && z > -210 && x > -74 && x < 240) && Math.abs(z) > 12, (x, z, i) => tree(land, x, z, rnd(1.5, 2.4), [['#e8852c', '#f2a63a'], ['#c8502c', '#de6a30'], ['#6f9f45', '#86b350'], ['#f0b838', '#f7cb58']][i % 4]));
  },

  house({ ground, shell, lamp, pick, size, rnd, sign }) {
    const back = pick(34, 41, 47), cx = (back - 36) / 2, rx = (back + 36) / 2, Z = pick(24, 29.5, 33.5), h = pick(21, 27, 34), R = pick(7.6, 9.4, 11.4), w = pick(8, 9, 10.5), door = pick(6.4, 7.2, 8.4);
    ringOf(70, { x: cx, rx: rx + 8, rz: Z + 8, e: E }).forEach(([x, z], i) => disc(ground, x + rnd(-3, 3), z + rnd(-3, 3), rnd(3, 7), rnd(2, 5), LEAVES[i % 5], 0, 7)); road(ground, [[-60, 0], [-36, 0]], 15, '#ecd6a4');
    put([shell, lamp], { at: [cx, 0, 0], turn: -PI / 2 }, ([b, l]) => hog(b, [Z, h, rx], {
      R, hy: door + 3 + R * 0.78, hz: rx - pick(5, 6.5, 8), look: 0.4, rows: pick(8, 9, 10), n: pick(40, 46, 54), len: pick(6.5, 8.5, 10.5), r: pick(1, 1.15, 1.25), scarf: size > 1,
      spot(p, i, k) {
        if (size > 2 && k % 3 === 1) l.ball(1, { color: '#ffd84a', at: p }, 6, 4);
        if (size > 1 && (i * 5 + k * 3) % 17 === 1) { if (i % 2) leaf(b, LEAVES[i % 5], { at: p, scale: 5.5, turn: Math.atan2(p[0], p[2]), rot: [-0.5, 0, i] }); else { b.ball(1.7, { color: '#e02a2a', at: p }, 10, 8); post(b, p[0], p[1] + 1.4, p[2], 0.15, 1.1, DARK); } }
      },
    }));
    // the pile of leaves around its foot
    const n = pick(26, 28, 30);
    for (const [q, off, s] of [[0, 1.2, 1.25], [0.5, 3, 0.9]]) ringOf(n, { x: cx, rx: rx + off, rz: Z + off, e: E }).forEach(([x, z], i) => {
      const a = (i + q) / n * PI * 2; if (q) { const t = ringOf(n * 2, { x: cx, rx: rx + off, rz: Z + off, e: E })[i * 2 + 1]; [x, z] = t; }
      if (x < -28 && Math.abs(z) < w + 2) return;
      leaf(shell, LEAVES[(i * 3 + q * 4) % 5], { at: [x, -0.5, z], turn: Math.atan2((x - cx) / rx ** 2, z / Z ** 2), scale: pick(9.5, 11.5, 13.5) * s * rnd(0.9, 1.1), rot: [q ? 0.3 : 0.12, 0, rnd(-0.35, 0.35)] });
    });
    // the door under its chin
    arcade(shell, [[-35, -w], [-35, w]], { n: 1, h: door, depth: 5, pier: 1 - 5.6 / w, spring: 0.2, color: NUT, edge: DARK, pane: [lamp, '#ffdc8a'] });
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) leaf(shell, LEAVES[i + (q > 0)], { at: [-40.4 - i * 0.3, -0.4, q * (w - 1.2 + i * 2.2)], turn: -PI / 2, scale: door * (1.25 - i * 0.15), rot: [0.08, 0, q * (0.1 - i * 0.28)] });
    sign({ at: [-41, door + 1.5, 0], w: w * 1.9, h: 3.1, back: BLUE });
    if (size > 2) for (const q of [-1, 1]) put(shell, { at: [-32, 0, q * 33], turn: q > 0 ? -0.9 : -PI / 2 - 0.3 }, (b) => hog(b, [6.5, 9.5, 8], { R: 4, hy: 4.4, hz: 6, rows: 6, n: 20, len: 3.2, r: 0.6 }));
  },

  landmark: {
    name: { de: 'Enzviadukt', en: 'Enz Viaduct' }, at: [88, -124], turn: -0.28,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const n = 13, L = 71, w = 2 * L / n, wall = [[-L, -3.5], [L, -3.5]], top = 36;
      arcade(land, wall, { n, h: top - 3, depth: 7, pier: 0.27, spring: 0.84, color: STONE, edge: SHADE });
      arcade(land, [[-L, -1.5], [L, -1.5]], { n, y: 13, h: 6, depth: 3, pier: 0.2, spring: 0.25, color: '#cfa577', edge: SHADE }); // the thin arches between the piers
      block(land, -L - 6, top - 3, -4.2, L + 6, top - 1.8, 4.2, '#f2d6ab'); block(land, -L - 6, top - 1.8, -3.6, L + 6, top - 0.6, 3.6, STONE);
      for (const z of [-3.9, 3.9]) block(land, -L - 6, top - 0.6, z - 0.2, L + 6, top + 0.5, z + 0.2, '#f2d6ab');
      for (let i = 0; i <= n; i++) { const x = i * w - L; block(land, x - 2.1, 0, -4.6, x + 2.1, 7, 4.6, '#cfa577'); block(land, x - 1.8, 26, -3.9, x + 1.8, 27, 3.9, '#f2d6ab'); }
      // the slopes of the valley at both ends
      for (const s of [-1, 1]) loft(land, [[-0.5, 56, 58, '#7fae4c'], [14, 41, 36, LAWN], [top - 6, 30, 17, '#9cc763'], [top - 3, 22, 9, '#9cc763'], [top - 2, 0, 0]], { seg: 22, at: [s * (L + 24), 0, 0] });
      for (let i = 0; i < 10; i++) tree(land, (i % 2 * 2 - 1) * (L + 24 - Math.cos(i * 0.15) * 46), 12 + Math.sin(i * 0.15) * 36, 1.7, [LEAVES[i % 5], LEAVES[(i + 1) % 5]], DARK, 5.5);
      // an old steam train
      put([land, glow], { at: [-4, top - 0.4, 0], scale: 1.15 }, ([b, l]) => {
        for (let i = 0; i < 4; i++) { const x = 9 + i * 9.6; block(b, x - 4.5, 1, -1.7, x + 4.5, 4.4, 1.7, i % 2 ? '#b8322c' : '#1f6a44'); block(b, x - 4.8, 4.4, -2, x + 4.8, 5, 2, '#5a5560'); for (let k = 0; k < 4; k++) block(l, x - 3.9 + k * 2.1, 2.5, 1.6, x - 2.5 + k * 2.1, 3.8, 1.8, LIT); for (const d of [-3, 3]) tube(b, [[x + d, 0.8, -1.5], [x + d, 0.8, 1.5]], 0.8, INK); }
        tube(b, [[-9, 2.7, 0], [0, 2.7, 0]], 1.5, INK); block(b, -2, 1, -1.8, 2.6, 5.6, 1.8, INK); block(b, -2.4, 5.6, -2.1, 3.2, 6.1, 2.1, RED); block(b, -9.6, 0.9, -1.6, 2, 1.5, 1.6, RED); post(b, -7.4, 4, 0, 0.5, 2.6, INK, 0.9); b.ball(0.8, { color: GOLD, at: [-4.6, 4.3, 0] }, 8, 6);
        for (const x of [-7.6, -5, -2.4, 0.6]) tube(b, [[x, 1, -1.8], [x, 1, 1.8]], 1.1, RED, { seg: 10 }); smoke(b, -7.4, 6.8, 0, { h: 4, r: 2.3, drift: 15 });
      });
    },
  },

  // Blue and white seats in a zigzag like spines, and a fence of spines behind the last row
  stands({ tier, pick, size, rail, ribbon, along, solid }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#9a6238', '#8a5530'], edge: '#c98d55', corner: false, paint: (u, row) => (Math.abs(Math.round(u / 0.98 + 60) % 8 - 4) + row) % 5 < 2 ? WHITE : BLUE };
    const fence = (d, y, l, where) => along(d, 1.1, (u, side, p, f, i) => spine(solid, p, [side === 'far' ? 0.15 : 0, 1, side === 'right' ? 0.15 : side === 'left' ? -0.15 : 0], l * (i % 2 ? 1 : 0.78), 0.42, i), { y, sides: where });
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0, 1.1, CREAM, { gaps: true, sides: all });
    if (size > 1) fence(low.d + 0.5, low.y - 0.6, 2.4, 'far'); if (size < 3) { fence(low.d + 0.6, low.y - 0.6, pick(5.5, 6.5), sides); return; }
    const d = low.d + 0.7, y = low.y + 2.8, top = tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d - 0.1, y + 0.9, CREAM, { sides, t: 0.14 }); ribbon(d - 0.14, y - 0.9, 0.9, [GOLD, ORANGE, BLUE, WHITE, BLUE, ORANGE], { sides, len: 1.4 }); fence(top.d + 0.6, top.y - 0.6, 6.5, sides);
  },

  // Under the leaves: branches carry a roof of leaves, and the sun shines through it
  room(r) {
    const { pick, X, Z, H, walls, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), c = pick(6, 8.8, 13.8);
    r.cut(C, { color: '#e0a15c' }); r.band(H - 0.6, 1.2, NUT);
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7.4, 9), frame: NUT, out: 0.3 });
    // two hedgehogs in a pile of leaves
    r.niche(walls, (b, q) => {
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.46; leaf(b, LEAVES[i % 5], { at: [Math.sin(a) * 3.2, 0, Math.cos(a) * 2 - 0.6], turn: a, scale: 2.3 + i % 2 * 0.5, rot: [0.25, 0, (i % 3 - 1) * 0.3] }); }
      put(b, { at: [0, 0, -2.2] }, (k) => hog(k, [3.4, 5.8, 3.4], { R: 2.3, hy: 3.6, hz: 2, look: q * 0.15, rows: 5, n: 18, len: 2.2, r: 0.4 }));
    }, { scale: pick(0.7, 1, 1.35) });
    r.shell((u, v) => Math.sin(v * PI) * pick(3, 4, 5), { y: H, nx: 16, nz: 12, color: (i, k) => ((i + k) % 2 ? '#f6b65c' : '#f0a548'), end: '#c9552a' });
    for (let i = 0; i < pick(8, 11, 12); i++) leaf(lamps, LEAVES[[2, 1, 4, 0][i % 4]], { at: [i * pick(6.5, 5, 5.4) - 24, H + 0.9, (i % 3 - 1) * Z * 0.5 - 4], scale: pick(7, 8, 9), turn: i * 2, rot: [PI / 2, 0, 0] });
    r.arches({ color: DARK, step: pick(8, 7.5, 7), foot: H * 0.7, w: 0.7 });
    r.pendants({ shape: 'ball', rows: pick([-7, 7], [-10, 0, 10], [-14, 0, 14]), step: pick(11, 9, 8), r: 0.7, y: H - 0.6, color: LIT });
  },

  // The viaduct with its train, and a family of hedgehogs that waits at the crossing
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3b8fdc', '#ffe6bc'); disk('#fff0a0', 130, 40, 22); for (const x of [260, 900]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 34, q ? 14 : 20);
    for (let i = 0; i < 30; i++) disk(LEAVES[i % 5], i * 36, 168 + i % 3 * 6, 28, 24); box(LAWN, 0, 176, w, 80);
    poly(RIVER, [[500, 176], [548, 176], [640, 212], [470, 212]]);
    for (let i = 0; i < 17; i++) { const x = i * 62 - 14; box(STONE, x, 72, 16, 122); box(SHADE, x + 12, 82, 5, 112); g.fillStyle = STONE; g.beginPath(); g.rect(x + 16, 72, 46, 30); g.ellipse(x + 39, 102, 23, 22, 0, 0, PI, true); g.fill('evenodd'); poly(SHADE, [[x + 16, 146], [x + 28, 136], [x + 50, 136], [x + 62, 146]], 6); }
    box('#f6dcb4', 0, 66, w, 8);
    for (let i = 0; i < 4; i++) { const x = 500 + i * 74; box(i % 2 ? RED : '#1f6a44', x, 34, 68, 28); for (let k = 0; k < 4; k++) box(LIT, x + 6 + k * 15, 40, 10, 10); }
    box(INK, 400, 36, 72, 22); box(INK, 454, 22, 36, 38); box(INK, 410, 18, 12, 20); for (const x of [410, 432, 454, 478]) disk(RED, x, 58, 9); for (let i = 0; i < 5; i++) disk(WHITE, 424 + i * 26, 14 - i, 12 + i * 2);
    box('#8a8790', 0, 212, w, 44); for (let i = 0; i < 12; i++) box(WHITE, i * 92, 232, 46, 5);
    const igel = (x, y, s) => {
      for (let i = 0; i < 13; i++) { const a = PI * (0.02 + i / 15), c = Math.cos(a), d = Math.sin(a); poly(i % 2 ? NUT : DARK, [[x - c * 30 * s - d * 9 * s, y - d * 26 * s], [x - c * 30 * s + d * 9 * s, y - d * 26 * s + 6 * s], [x - c * 46 * s - 8 * s, y - d * 46 * s]]); }
      disk(DARK, x, y - 8 * s, 34 * s, 26 * s); disk(FUR, x + 26 * s, y - 4 * s, 20 * s, 17 * s); poly(CREAM, [[x + 32 * s, y - 14 * s], [x + 60 * s, y - 4 * s], [x + 32 * s, y + 10 * s]]); disk(INK, x + 60 * s, y - 5 * s, 5 * s); disk(INK, x + 32 * s, y - 11 * s, 3.5 * s); for (const q of [-16, 14]) disk(FUR, x + q * s, y + 18 * s, 9 * s, 5 * s);
    };
    igel(560, 218, 1.1); igel(440, 226, 0.8); igel(355, 232, 0.55); igel(290, 234, 0.5);
    box(WHITE, 690, 150, 9, 100); for (let i = 0; i < 6; i++) box(i % 2 ? WHITE : RED, 690 + i * 36, 176, 36, 11); poly(RED, [[694, 104], [664, 154], [724, 154]]); poly(WHITE, [[694, 118], [676, 148], [712, 148]]); disk(INK, 694, 140, 10, 7);
  },
};
