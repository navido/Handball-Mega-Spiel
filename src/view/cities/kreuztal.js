// Kreuztal: the Ballon-Bahnhof. The stadium is the basket of a hot-air balloon that wants to fly to faraway places.
// A long woven basket with a thick leather rim, held by ropes and pegs, an old suitcase tied to its side, and a cloud of balloons above it.
// One balloon, then three, then five. Inside one sits in the basket and looks up into the balloon, and suitcases stand in the corners.
import { arcade, beam, blob, block, brush, copies, disc, extrude, face, fir, gabled, hill, loft, onWall, path, post, put, quad, ringOf, road, sidesOf, spread, starOf, tent, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#dc2f3a', WHITE = '#ffffff', TEAL = '#2f8f8a', SUN = '#ff9a33', GOLD = '#ffcf4a', BLUE = '#2f7fd0', LIGHT = '#e0a860', WILLOW = '#c98c48', DARK = '#8a5428', LEATHER = '#6e3820', ROPE = '#f2ddb0', LIT = '#ffe07a';
const STONE = '#a3937c', SHADE = '#6f6354', IRON = '#37505a', LAWN = '#86b854', SAND = '#d5d0c4';

// Woven willow on a wall: n strands in every row, they go over and under. odd = begins with the other strand
const weave = (b, wall, n, rows, y, s, flat = 0.7, odd = 0) => onWall(b, wall, (q, l) => {
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    const over = (i + k + odd) % 2, c = over ? LIGHT : WILLOW, w = l / n, x = i * w, m = x + w / 2, e = x + w, d = over ? flat : flat * 0.2, v = y + k * s, t = v + s;
    quad(q, [x, v, 0], [m, v, d], [m, t, d], [x, t, 0], c); quad(q, [m, v, d], [e, v, 0], [e, t, 0], [m, t, d], c);
  }
});
// The zigzag of the shirt as two thick cords on a wall, h = metres up and down
const zigzag = (b, wall, n, y, h, t, d, odd) => onWall(b, wall, (q, l) => [WHITE, RED].forEach((c, k) => path(q, Array.from({ length: n + 1 }, (_, i) => [i * l / n, y - k * t + ((i + odd) % 2) * h, d - k * 0.12]), t, c)));

// A hot-air balloon, its mouth at [x, y, z]. look(i, k) = the colour of panel i in row k, f = its height compared with a slim one
const FORM = [[0, 0.17], [0.34, 0.44], [0.75, 0.77], [1.15, 0.97], [1.5, 0.98], [1.85, 0.79], [2.1, 0.46], [2.24, 0]];
const LOOKS = [(i) => (i % 4 < 2 ? RED : WHITE), (i, k) => (k === 3 || k === 4 ? ((i + k) % 2 ? WHITE : RED) : SUN), (i, k) => ((i + k) % 4 < 2 ? WHITE : RED), (i, k) => (k % 3 ? RED : GOLD), (i) => (i % 4 < 2 ? SUN : WHITE)];
const balloon = (b, [x, y, z], r, look, f = 1, n = 16) => { for (let i = 0; i < n; i++) loft(b, FORM.map(([h, q], k) => [h * r * f, q * r, q * r, look(i, k)]), { seg: 1, from: i / n * PI * 2, to: (i + 1) / n * PI * 2, at: [x, y, z] }); };

// An old suitcase, its front looks to +z: straps, corners, handle and labels with pictures
const suitcase = (b, w, h, d, color) => {
  block(b, -w / 2, 0, -d / 2, w / 2, h, d / 2, color); const t = h * 0.1;
  for (const s of [-1, 1]) { block(b, s * w * 0.3 - t / 2, -0.01, -d / 2 - t / 3, s * w * 0.3 + t / 2, h + t / 3, d / 2 + t / 3, LEATHER); for (const y of [t, h - t]) b.box(t * 2.2, t * 2.2, d + t * 0.5, { color: ROPE, at: [s * (w / 2 - t), y, 0] }); }
  path(b, [[-h * 0.2, h, 0], [-h * 0.2, h * 1.16, 0], [h * 0.2, h * 1.16, 0], [h * 0.2, h, 0]], t, LEATHER);
  const z = d / 2; b.ball(h * 0.24, { color: GOLD, at: [-w * 0.1, h * 0.58, z], scale: [1, 1, 0.12] }, 12, 6);
  put(b, { at: [w * 0.13, h * 0.38, z], scale: h * 0.24 }, (q) => extrude(q, starOf(), { to: 0.1, color: WHITE }));
};

export default {
  id: 'kreuztal',
  name: { de: 'Ballon-Bahnhof', en: 'Balloon Station' }, hello: { de: 'AUF UND DAVON!', en: 'UP AND AWAY!' }, colors: [RED, WHITE],
  look: { out: '#3a8fd0', wood: '#efc88e', area: '#e2603f' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 26, 33), h: pick(13, 15, 19) }),

  // The Siegerland: wooded hills, black and white houses with slate roofs, and small balloons that are already on their way
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const x of [-150, 20, 230]) hill(land, x, -270, { rx: 130, rz: 76, h: 34, color: '#559450' });
    copies(land, Array.from({ length: 9 }, (_, i) => ({ at: [-150 + i * 17, 0, -112 - (i * 5 % 3) * 9] })), (b) => gabled(b, { w: 11, h: 8, d: 12, wall: WHITE, roof: '#56616e', beams: '#3a2c28' }));
    [[-120, 34, -150, 9], [-62, 46, -190, 8], [170, 40, -170, 9]].forEach(([x, y, z, r], i) => { balloon(land, [x, y, z], r, LOOKS[i * 2 % 5], 1, 12); land.box(r * 0.3, r * 0.24, r * 0.3, { color: DARK, at: [x, y - r * 0.4, z] }); });
    spread(rnd, 56, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 98, z + 130) > 62 && !(x < 10 && z < -90 && z > -145), (x, z, i) => (i % 2 ? tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']) : fir(land, x, z, rnd(1.5, 2.2), '#2f7448')));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 41, 49), Z = pick(23, 28, 33.5), rows = pick(6, 9, 11), S = 1.5, F = 0.2, N = 80, h = rows * S, cx = (x1 - 37) / 2, plan = (m, n = N) => ringOf(n, { x: cx, rx: cx + 37 + m, rz: Z + m, e: 6 });
    extrude(ground, plan(8), { axis: 'y', to: 0, color: SAND });
    // the basket: every row a little wider than the one below
    const w = pick(7, 8, 9), d = pick(6.4, 8.6, 9);
    for (let k = 0; k < rows; k++) sidesOf(plan(k * F)).forEach((wall, i) => {
      const gate = wall[0][0] < -33 && Math.abs(wall[0][1] + wall[1][1]) / 2 < w - 1;
      if (!gate || k * S > d - 1) weave(shell, wall, 1, 1, k * S, S * 1.05, 0.9, i + k);
      if (!gate && k === size + 1) zigzag(shell, wall, 1, k * S + 1, S * 1.6, pick(0.8, 1, 1.2), 1.1, i);
    });
    // a striped cloth is stretched over it: the roof of the hall
    const m = rows * F + 0.4, top = plan(m), rim = top.map(([x, z]) => [x, h, z]), R = cx + 37 + m;
    tent(shell, { at: [cx, h, 0], r: R, rz: Z + m, h: pick(1.4, 2, 3), colors: [RED, WHITE], seg: 32, sag: -0.5, skirt: 0, e: 6 });
    tube(shell, [...rim, rim[0]], pick(1, 1.3, 1.5), [LEATHER, LEATHER, LEATHER, RED]);
    // ropes to the pegs in the ground, and sandbags
    plan(pick(5, 6, 6.5), 14).forEach(([x, z], i) => { if (x < -30 && Math.abs(z) < 14) return; const [a, c] = plan(m, 14)[i]; beam(shell, [a, h, c], [x, 0, z], 0.28, ROPE); post(shell, x, 0, z, 0.5, 1.8, RED); });
    if (size > 1) plan(m + 1.8, 22).forEach(([x, z]) => { if (x > -34) { blob(shell, [x, h - 3.4, z], [1.3, 1.8, 1.3], '#e8cf9a', { taper: 0.3, seg: 9, rows: 6 }); post(shell, x, h - 2, z, 0.5, 1.8, RED); } });
    // the balloons: [x, mouth, z, radius, look]
    const all = pick([[0, 10.2, 0, 13.3, 0]], [[2, 15, -2, 10.1, 0], [-22, 15.5, 8, 7.6, 1], [27, 15.5, 7, 8.6, 2]], [[27, 20, -12, 12.4, 0], [-23, 18, 12, 8.4, 1], [3, 19, 2, 10.6, 2], [34, 17.5, 17, 9, 4], [-16, 20, -20, 6.8, 3]]);
    for (const [x, y, z, r, l] of all) {
      balloon(shell, [x, y, z], r, LOOKS[l], size > 1 ? 1 : 0.66, 20);
      for (const [a, c] of ringOf(6, { rx: r })) beam(shell, [x + a * 0.34, h, z + c * 0.34], [x + a * 0.17, y, z + c * 0.17], 0.35, IRON);
      blob(lamp, [x, y - 0.6, z], [r * 0.12, r * 0.26, r * 0.12], LIT, { taper: 0.5, seg: 8, rows: 6 });
    }
    // they carry the basket: a rope from every part of the rim to the next balloon
    for (const [x, z] of plan(m, 16)) { const [u, y, v, r] = all.reduce((p, q) => (Math.hypot(q[0] - x, q[2] - z) - q[3] < Math.hypot(p[0] - x, p[2] - z) - p[3] ? q : p)), l = Math.hypot(x - u, z - v) / r / 0.8; beam(shell, [x, h, z], [u + (x - u) / l, y + r * (size > 1 ? 0.75 : 0.56), v + (z - v) / l], 0.3, ROPE); }
    // the old suitcase on the long side
    const L = pick(11, 14, 17), c = pick(-8, -6, -4); put(shell, { at: [c, 1, Z + m + 2.2] }, (b) => suitcase(b, L, L * 0.56, 3, TEAL));
    for (const s of [-1, 1]) beam(shell, [c + s * L * 0.3, h, Z + m + 1], [c + s * L * 0.3, L * 0.5, Z + m + 3.6], 0.5, ROPE);
    // the gate: a flap of the basket is open
    arcade(shell, [[-36, -w], [-36, w]], { n: 1, h: d, depth: 4, pier: 0.22, color: LEATHER, edge: LIGHT, pane: [lamp, LIT] });
    put(shell, { at: [-40.2, 0, -w], turn: PI - 0.9 }, (b) => { block(b, 0, 0.3, -0.3, w * 1.1, d, 0, LEATHER); weave(b, [[w * 1.1, -0.3], [0, -0.3]], 3, 5, 0.5, d / 5 - 0.1); });
    sign({ at: [-41, d + pick(1.3, 1.6, 2), 0], w: w * 2, h: pick(2.6, 3.2, 4), back: RED });
    // a signpost with arrows to all places of the world
    const P = pick(7.5, 9.5, 11.5); post(shell, -44, 0, 17, 0.4, P, WHITE, 0.35);
    [BLUE, GOLD, RED, '#2f9a5a', SUN].slice(0, size + 2).forEach((c, i) => put(shell, { at: [-44.4, P - 1.4 - i * 1.9, 17], turn: -PI / 2 + (i % 2 ? 0.3 : -0.3), scale: [i % 2 ? 1 : -1, 1, 1] }, (b) => extrude(b, [[-1.5, -0.7], [3, -0.7], [4.2, 0], [3, 0.7], [-1.5, 0.7]], { to: 0.3, color: c })));
    if (size < 3) return;
    // luggage and a telescope at the entrance
    [[9, 5, '#2f6fb0', 0], [7.4, 4, SUN, 5.1], [5.6, 3.2, RED, 9.2]].forEach(([a, c, col, y], i) => put(shell, { at: [-42.6, y, -21], turn: -PI / 2 + (i - 1) * 0.25 + 0.3 }, (b) => suitcase(b, a, c, 3.4, col)));
    for (const [x, z] of ringOf(3, { x: -43, z: 25, rx: 2.4 })) beam(shell, [-43, 6, 25], [x, 0, z], 0.4, DARK); tube(shell, [[-40, 5, 25], [-43, 6.2, 25], [-47, 7.8, 25]], [0.7, 0.9, 1.3], [LEATHER, GOLD]);
  },

  landmark: {
    name: { de: 'Kindelsbergturm', en: 'Kindelsberg Tower' }, at: [98, -130], turn: -0.3,
    build({ land, glow, rnd }) {
      const slope = (r) => 15 * Math.min(1, Math.max(0, (58 - r) / 42));
      loft(land, [[-0.5, 59, 59, '#6fa64c'], [7.5, 37, 37, '#5d9a48'], [15, 16, 16, '#9cc46a'], [15, 0, 0]], { seg: 24 });
      // the path winds up to it
      path(land, Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = 1.9 - t * 5.2 + 3.6, r = 55 - t * 41; return [Math.cos(a) * r, slope(r) + 0.2, Math.sin(a) * r]; }), 2.6, SAND);
      // a covered walk around the foot, the shaft of rough stone, the platform and the iron lantern
      put([land, glow], { at: [0, 15, 0] }, ([b, g]) => {
        block(b, -8, 0, -8, 8, 5, 8, SHADE); for (const wall of sidesOf([[9.5, -9.5], [9.5, 9.5], [-9.5, 9.5], [-9.5, -9.5]])) arcade(b, wall, { n: 3, h: 5, depth: 0.8, pier: 0.34, color: STONE, edge: SHADE });
        loft(b, [[5, 11.2, 11.2, '#4d5965'], [8, 5.5, 5.5]], { e: 0, seg: 8 });
        tower(b, { at: [0, 0], y: 5, parts: [[18, 5.4, STONE], [1, 6, SHADE], [1, 6.6, STONE]], roof: { kind: 'crown', h: 1.6, color: STONE } });
        // stones of two colours, and dark windows above each other
        for (const t of [0, PI / 2, -PI / 2]) put(b, { turn: t }, (q) => {
          windows(q, [[-5.1, 5.4], [5.1, 5.4]], { n: 5, rows: 9, y: 8.4, gap: 1.7, w: 1.3, h: 0.8, color: (i, k) => ((i * 3 + k * 2) % 4 ? '#8c7d68' : '#c2b498'), show: (i, k) => (i * 2 + k) % 3 });
          windows(q, [[-1, 5.5], [1, 5.5]], { n: 1, rows: 2, y: 11, gap: 6, w: 1.7, h: 3.2, round: true, off: 0.2, color: '#26303c' });
        });
        for (const [x, z] of ringOf(8, { rx: 2.8 })) post(b, x, 25, z, 0.3, 5, IRON); loft(b, [[30, 3.6, 3.6], [32, 2.2, 2.2], [33.6, 0, 0]], { seg: 8, color: IRON });
        post(b, 0, 33, 0, 0.2, 6, WHITE); quad(b, [0, 36.4, 0], [5, 36, 0.8], [5, 38.6, 0.8], [0, 39, 0], RED);
      });
      spread(rnd, 60, [-52, -52, 52, 52], (x, z) => { const r = Math.hypot(x, z); return r > 21 && r < 54; }, (x, z, i) => fir(land, x, z, rnd(0.9, 1.35), i % 3 ? '#2f7448' : '#3f8a50', '', slope(Math.hypot(x, z)) - 0.8));
    },
  },

  // Red seats with a white zigzag on steps of willow. A balloon waits above the suitcases in each corner
  stands({ tier, pick, size, rail, ribbon, solid, glow, niche, X, Z }) {
    const sides = ['left', 'right'], rows = pick(4, 6, 6), where = size > 1 ? 'all' : sides;
    const o = { color: [WILLOW, LIGHT], edge: LEATHER, corner: false, paint: (u, row) => (Math.round(Math.abs((u + 42) % 6 - 3)) === row - 1 ? WHITE : RED) };
    const low = tier({ rows, run: 1, rise: 0.58, sides: where, ...o }); rail(low.d + 0.4, low.y + 0.9, LEATHER, { t: 0.7, sides: where });
    for (const q of [-1, 1]) extrude(solid, [[25.2, 15.2 * q], [X, 15.2 * q], [X, Z * q], [25.2, Z * q]], { axis: 'y', from: 0, to: 0.5, color: LIGHT });
    niche([solid, glow], ([b, g], q) => {
      [[5.4, 2.9, TEAL, 0], [4.4, 2.4, SUN, 0.2], [3.4, 1.9, BLUE, -0.15]].reduce((y, [w, h, c, turn]) => { put(b, { at: [0, y, 0], turn: turn * q }, (k) => suitcase(k, w, h, 2, c)); return y + h * 1.02; }, 0.5);
      balloon(b, [0, 9.2, -0.6], 2.6, LOOKS[q > 0 ? 0 : 4], 1, 12); blob(g, [0, 9, -0.6], [0.3, 0.7, 0.3], LIT, { seg: 6, rows: 4 }); for (const s of [-1, 1]) beam(b, [s * 1.4, 7.6, -0.6], [s * 0.4, 9.2, -0.6], 0.1, ROPE);
    }, { scale: pick(0.85, 1, 1.25) });
    if (size < 3) return;
    tier({ at: low.d + 0.8, rows: 5, run: 1, y: low.y + 2.9, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.35, low.y + 3.3, LEATHER, { sides, t: 0.7 }); ribbon(low.d + 0.7, low.y + 1.9, 0.8, [RED, WHITE, SUN, WHITE], { sides, len: 1.2 });
  },

  // The basket from inside, and above it the balloon: red and white panels up to one round opening full of light
  room(r) {
    const { pick, X, Z, H, beams, lamps, walls } = r, C = pick(4, 8, 12), low = pick(1.3, 5.2, 5.2), pts = r.cut(C, { color: DARK }), cx = (X - 45) / 2, rx = X - cx;
    for (let i = 0; i < 5; i++) { const wall = [pts[i], pts[i + 1]], l = Math.hypot(wall[0][0] - wall[1][0], wall[0][1] - wall[1][1]), n = Math.round(l / 2.4); weave(walls, wall, n, pick(9, 10, 12), 0, H / pick(9, 10, 12), 0.45); if (i !== 2) zigzag(walls, wall, Math.round(l / 4), H - 3.6, 1.8, 0.7, 0.5, 1); }
    r.band(H - 0.3, 1.1, LEATHER, { t: 0.9 });
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + pick(6.8, 7.4, 9.4), frame: LEATHER, out: 0.7 });
    // from the top to the edge, so that the panels look down
    const up = pick(4, 5.5, 7), n = 36, rings = [[1, 0.2], [0.94, 0.45], [0.7, 0.75], [0.3, 1], [-0.2, 1.17]].map(([y, q]) => ringOf(n, { x: cx, rx: rx * q, rz: Z * q, e: 4 }).map(([x, z]) => [x, H + y * up, z]));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) { const [a, c] = [rings[k], rings[k + 1]], j = (i + 1) % n; quad(beams, a[i], a[j], c[j], c[i], i % 2 ? WHITE : RED); }
      if (i % 3 < 1) path(lamps, rings.slice(0, 4).map((q) => [q[i][0], q[i][1] - 0.3, q[i][2]]), 0.4, '#fff2c8');
    }
    face(lamps, rings[0], [0, -1, 0], '#bfe8ff');
  },

  // Balloons fly from the green hills with the tower to the sea, and far away are mountains and palms
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f8fe0', '#dff2ff'); disk('#fff0a0', 690, 120, 34);
    for (const x of [60, 420, 620, 960]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 40 + x % 50, q ? 13 : 20);
    for (const [x, y, s] of [[760, 110, 90], [860, 76, 110], [960, 104, 100]]) { poly('#7f8fc8', [[x - s, 200], [x, y], [x + s, 200]]); poly(WHITE, [[x - s * 0.25, y + (200 - y) * 0.25], [x, y], [x + s * 0.25, y + (200 - y) * 0.25]]); }
    box('#2f9ad0', 460, 192, 600, 70); for (let i = 0; i < 14; i++) box('#9adcf4', 540 + (i * 97 % 460), 200 + (i * 13 % 50), 34, 3);
    disk(SAND, 930, 232, 74, 14); for (const x of [905, 950]) { poly('#9a6b42', [[x, 228], [x + 5, 192]], 5); for (const [a, b] of [[-20, 4], [-14, -12], [4, -17], [20, -8], [22, 8]]) poly('#2f9a4e', [[x + 5, 192], [x + 5 + a, 192 + b]], 6); }
    disk('#5d9a48', 330, 290, 280, 96); disk('#79b052', 90, 280, 240, 110); disk('#4f8f4c', 200, 270, 130, 110);
    for (let i = 0; i < 24; i++) { const x = i * 23, y = 196 + Math.abs(x - 200) * 0.12 + (i % 3) * 14; if (Math.abs(x - 200) > 26) poly('#2f7448', [[x - 12, y + 12], [x, y - 26], [x + 12, y + 12]]); }
    poly(STONE, [[178, 172], [222, 172], [217, 84], [183, 84]]); box(SHADE, 174, 78, 52, 8); box(STONE, 168, 156, 64, 20); for (const x of [176, 194, 212]) disk('#26303c', x + 6, 172, 6, 11); disk('#26303c', 200, 112, 5, 9);
    for (const x of [188, 199, 210]) box(IRON, x, 58, 3, 20); poly(IRON, [[182, 60], [200, 42], [219, 60]]); box(WHITE, 199, 22, 2, 22); box(RED, 201, 22, 20, 11);
    for (const [x, y, r, a, c] of [[330, 84, 46, RED, WHITE], [512, 92, 62, RED, WHITE], [640, 62, 30, SUN, WHITE], [758, 66, 36, GOLD, RED], [868, 44, 20, RED, WHITE], [432, 44, 20, SUN, WHITE]]) {
      for (const [q, col] of [[1, a], [0.7, c], [0.36, a]]) { disk(col, x, y, r * q, r); poly(col, [[x - r * q * 0.86, y + r * 0.5], [x + r * q * 0.86, y + r * 0.5], [x + r * 0.2 * q, y + r * 1.4], [x - r * 0.2 * q, y + r * 1.4]]); }
      for (const s of [-1, 1]) poly(LEATHER, [[x + s * r * 0.18, y + r * 1.4], [x + s * r * 0.16, y + r * 1.72]], 2); box(WILLOW, x - r * 0.2, y + r * 1.7, r * 0.4, r * 0.3);
    }
  },
};
