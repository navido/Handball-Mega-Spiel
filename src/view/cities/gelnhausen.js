// Gelnhausen: the Bart-Palast. The building IS the old palace of Emperor Barbarossa, and it has grown a long red beard.
// A square palace of pale sandstone with a golden crown as its edge. On the front and on the long side it has a face: two round windows, a bay as a nose,
// a curled moustache, and under it thick strands of red hair. On the front the gate is the mouth. Every size has a longer beard, more braids and a richer crown.
// The landmark is St. Mary's Church above the old town. Inside, two crowned stone heads with beards down to the floor look at the goal.
import { arcade, blob, block, brush, cone, copies, disc, extrude, field, gabled, hill, loft, nave, onWall, put, ringOf, road, spread, tower, tree, tube, wallsOf, windows } from '../kit/parts.js';

const PI = Math.PI, WINE = '#8c1832', WHITE = '#ffffff', STONE = '#ecd5a8', SHADE = '#c8a473', GOLD = '#ffc02e', DEEP = '#2b4a7e', LAWN = '#79b255', RIVER = '#3c9ad6', INK = '#3a2018', ROSE = '#eeb283';
const HAIR = ['#dc4f1c', '#b93812', '#f0702a'], RED = '#a8523c', SLATE = '#4c586c';

// one strand of hair in front of a wall: from the height y1 down to y0, out = how far the beard bulges, k = its curl, foot = metres that it lies on the ground
const lock = (b, u, y1, y0, r, out, k, foot = 0) => tube(b, [0, 1, 2, 3, 4, 5, 6].map((i) => { const t = i / 6; return [u + Math.sin(t * 5 + k * 1.3) * r * 0.8, y1 + (y0 - y1) * t + r * 0.12, r * 0.4 + Math.sin(t * 2) * out + t ** 4 * foot]; }), [0.6, 1, 1.15, 1.1, 0.9, 0.6, 0.1].map((v) => v * r), HAIR[k % 3], { seg: 7 });
// the face, its origin is in the middle of the moustache, 1 unit = 1 m for a wall 24 m high
const mug = (b) => {
  for (const s of [-1, 1]) {
    for (const [r, z, c, x = 6, y = 6.6] of [[3, 0, SHADE], [2.5, 0.35, WHITE], [1.6, 0.75, '#2f8fd0', 5.7, 6.3], [0.95, 1, INK, 5.6, 6.2], [0.35, 1.5, WHITE, 5.2, 6.8]]) b.ball(r, { color: c, at: [s > 0 ? x : x - 12, y, z], scale: [1, 1, 0.3] }, 12, 6);
    tube(b, [[2.6, 9.6], [5, 11], [7.6, 10.8], [9.6, 9]].map(([x, y]) => [s * x, y, 0.7]), [0.6, 1.1, 1, 0.2], HAIR[1]);
    tube(b, [[0, 0.2], [4, -1], [8.5, -1.2], [12, 0.8], [13.2, 3.6], [11.6, 5], [10.4, 3.8]].map(([x, y]) => [s * x, y, 3]), [1.3, 2.1, 1.9, 1.4, 1, 0.7, 0.2], HAIR[2]);
  }
  blob(b, [0, 3.2, 1.6], [1.9, 3, 2.6], ROSE, { taper: 0.35, seg: 12, rows: 8 });
};
// a braid of n pieces, it begins at the origin and runs to +x
const braid = (b, n, r) => { for (let i = 0; i < n; i++) blob(b, [i * r * 1.15, (i % 2 - 0.5) * r * 0.9, 0], [r * 1.2, r * 0.75, r * 0.8], HAIR[i % 2 * 2], { rot: [0, 0, i % 2 ? 0.6 : -0.6], seg: 8, rows: 5 }); };
// a comb, w wide, its teeth hang down h metres from the origin
const comb = (b, w, h, c) => { block(b, -w / 2, 0, 0, w / 2, h * 0.35, 0.8, c); for (let i = 0; i < 8; i++) { const x = (i / 7 - 0.5) * w * 0.92; block(b, x - w * 0.03, -h, 0.1, x + w * 0.03, 0.1, 0.7, c); } };
// a round crown with n points, R = radius, l = Builder of the balls
const crown = (b, l, R, n = 8) => {
  const ring = (q) => ringOf(n, { rx: R * q }); extrude(b, ring(1), { axis: 'y', from: 0, to: R * 0.4, color: GOLD, holes: [ring(0.8)] });
  for (const [x, z] of ring(0.9)) { cone(b, x, R * 0.4, z, R * 0.24, R * 0.6, GOLD, 4); l.ball(R * 0.13, { color: '#fff3c4', at: [x, R, z] }, 6, 4); }
};

export default {
  id: 'gelnhausen',
  name: { de: 'Bart-Palast', en: 'Beard Palace' }, hello: { de: 'SCHÖNER BART!', en: 'HAIR WE GO!' }, colors: [WINE, WHITE],
  look: { out: WINE, wood: '#efc88e', area: '#e8703a' },
  mood: { like: 'day', top: '#3a7ccc', low: '#cfe3f5', mist: ['#dbe7f2', 0.003, 6, 0.0004] }, light: 'warm', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Kinzig: meadows, the river in two arms around the palace, woods on the hills
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8dbd5c'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#a2c964' : LAWN);
    for (const [w, c] of [[16, '#d9cf98'], [12, RIVER]]) { road(ground, [[300, 20], [110, 40], [60, 78], [-60, 84], [-130, 60], [-300, 70]], w, c); road(ground, [[110, 40], [88, -40], [40, -66], [-70, -62], [-130, 60]], w * 0.7, c); }
    road(ground, [[-170, 0], [-40, 0]], 15, '#d6cdbd');
    for (const [x, h] of [[240, 42], [70, 30], [-120, 38]]) hill(land, x, -290, { rx: 160, h, color: '#5f9a4c', cap: '#4c8a48' });
    spread(rnd, 52, [-190, -210, 280, 170], (x, z) => free(x, z, 22) && Math.hypot(x - 104, z + 126) > 58 && Math.abs(z) > 14 && !(z > 28 && z < 96), (x, z, i) => tree(land, x, z, rnd(1.4, 2.3), i % 4 ? ['#4f9a48', '#6bb052'] : ['#d98a34', '#e8a440']));
    // the old town on the slope below the church
    const at = []; for (let i = 0; i < 13; i++) { const a = (i * 13.5 + 8) / 180 * PI, r = i % 2 ? 1 : 0.75; at.push({ at: [Math.cos(a) * 46 * r, i % 2 ? 3.5 : 10, Math.sin(a) * 35 * r], turn: PI / 2 - a, light: rnd(0.9, 1.05) }); }
    put(land, { at: [104, 0, -126], turn: -0.25 }, (q) => copies(q, at, (b) => gabled(b, { w: 7, h: 6, d: 7, top: 5, beams: '#7a4630', roof: '#b04a34' })));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 41, 51), Z = pick(24, 30, 35.5), T = pick(15.5, 20, 25.5), s = T / 24, M = T * 0.48, walls = wallsOf(-37, -Z, x1, Z), out = pick(1.6, 2.1, 2.7);
    field(ground, -46, -Z - 9, x1 + 9, Z + 9, '#c4c5c8');
    block(shell, -37, 0, -Z, x1, T, Z, STONE); 
    // the hipped roof in rows of red tiles, it stands above the crown
    const rx = (x1 + 37) / 2 - 1, rz = Z - 1, up = pick(11, 13, 14); loft(shell, Array.from({ length: 15 }, (_, i) => [T + up * i / 14, rx - rz * i / 15, rz * (1 - i / 14) + 0.05, i % 2 ? '#c2553a' : '#a84330']), { e: 0, seg: 8, at: [(x1 - 37) / 2, 0, 0] });
    for (const k in walls) onWall([shell, lamp], walls[k], ([b, l], len) => {
      const mid = len / 2, front = k === 'front', face = front || k === 'side', wide = 15.5 * s;
      // windows with round arches beside the face
      for (const [a, e] of face ? [[0, mid - wide], [mid + wide, len]] : [[0, len]]) { const n = Math.max(1, Math.round((e - a) / (4.4 * s))); arcade(b, [[a, 0], [e, 0]], { n, y: M + 2.4 * s, h: 7 * s, depth: 0.8, pier: 0.36, color: STONE, edge: SHADE, pane: [l, DEEP] }); }
      for (const y of [M + 1.6 * s, M + 9.4 * s]) block(b, -0.8, y, 0, len + 0.8, y + 0.8 * s, 1.2, SHADE);
      if (face) put(b, { at: [mid, M, 0.8], scale: s }, mug);
      // the beard: two layers of strands, longest below the face
      const step = pick(2.5, 2.7, 3), reach = pick(15, 99, 99);
      for (let j = face ? 2 : 1; j--;) for (let u = step * (0.4 + j * 0.5), i = j; u < len; u += step, i += 1) {
        const d = Math.abs(u - mid), h = Math.max(0, d - pick(9, 14, 18)) * pick(0.3, 0.2, 0.13); if (d > reach || (front && d < 8)) continue;
        lock(b, u, M + (d > wide ? 1.8 : 0.5) * s, Math.min(h + j * M * 0.3, M * 0.7), step * 0.62, out * (face ? 1 : 0.5) + j * 1.2, i * 7 % 5 + i, j || h || !face ? 0 : pick(1, 2, 2.5));
      }
      if (size < 2 && !front) arcade(b, [[0, 0], [len, 0]], { n: 11, h: M - 0.5, depth: 0.7, color: STONE, edge: SHADE, pane: [b, DEEP] });
      // the crown: a golden edge with jewels and points
      const n = Math.round(len / pick(6.5, 7, 7.5)) | 1, w = (len + 2.4) / n, y = T, top = pick(3.4, 4.4, 6);
      extrude(b, [[-1.2, y - 1], [len + 1.2, y - 1], ...Array.from({ length: n * 2 + 1 }, (_, i) => [len + 1.2 - i * w / 2, y + (i % 2 ? top : top * 0.38)])], { from: -0.1, to: 1.3, color: GOLD, edge: '#e89a1c' });
      if (k !== 'rear') for (let i = 0; i < n; i++) { const x = (i + 0.5) * w - 1.2; b.ball(top * 0.15, { color: WHITE, at: [x, y + top, 0.6] }, 7, 5); if (!front || Math.abs(x - mid) > 13 * s) b.ball(top * 0.17, { color: i % 2 ? '#e0313d' : '#2f8fd0', at: [x, y + top * 0.2, 1.3], scale: [1, 1, 0.4] }, 8, 5); }
      // braids with golden rings
      if (face && size > 1) for (const q of front ? [-11.5, 11.5] : size > 2 ? [-9, 0, 9] : [-6, 6]) put(b, { at: [mid + q * s, M - 2.4 * s, out + 3.1], rot: [0, 0, -PI / 2], scale: s }, (p) => { braid(p, 6, 1.25); for (const x of [0, 8]) tube(p, [[x - 0.5, 0, 0], [x + 0.5, 0, 0]], 1.5, GOLD); });
      // the gate is the mouth
      if (front) { const g = M - 1.4 * s; arcade(b, [[mid - 8, 0], [mid + 8, 0]], { n: 1, h: g, depth: 2.2, pier: 0.3, spring: 0.35, color: STONE, edge: SHADE, pane: [l, '#6a1428'] }); put(b, { at: [mid, g - 1.6 * s, 2.3] }, (q) => comb(q, 11, 2.4 * s, GOLD)); }
      if (k === 'side' && size > 1) put(b, { at: [mid - 27 * s, M - 1.5 * s, out + 2.4], rot: [0, 0, 0.2] }, (q) => comb(q, 13 * s, 5 * s, '#2fb5a8'));
    });
    sign({ at: [-38.6, T + pick(0.6, 0.9, 1.2), 0], w: 24 * s, h: 3.4 * s, back: WINE });
    // towers with crowns
    for (const [x, h] of [[], [[x1 - 9, 30.5]], [[x1 - 17, 37.5], [-29, 32.5]]][size - 1]) { const at = [x, Z - 7]; tower(shell, { at, y: T, parts: [[h - T, 5, STONE], [1, 5.6, SHADE]] }); for (const w of Object.values(wallsOf(at[0] - 5, at[1] - 5, at[0] + 5, at[1] + 5))) windows(lamp, w, { n: 2, y: h - 6, w: 2, h: 4, round: true, color: DEEP, frame: [shell, SHADE] }); put(shell, { at: [at[0], h + 1, at[1]] }, (b) => crown(b, b, 5.6)); }
  },

  landmark: {
    name: { de: 'Marienkirche', en: "St. Mary's Church" }, at: [104, -126], turn: -0.25,
    build({ land, glow }) { // seen from the south: the west tower is on the left, the choir on the right
      loft(land, [[-0.5, 56, 46, LAWN], [8, 43, 31, '#8cbb5a'], [16, 32, 15, '#a6c86c'], [16, 0, 0]], { seg: 22 });
      put([land, glow], { at: [0, 16, 0], scale: 1.04 }, ([b, l]) => {
        const o = { color: RED, shade: '#93402f', roof: SLATE, lit: [l, DEEP] };
        put([b, l], { at: [-20, 0, 0], turn: -PI / 2 }, ([q, g]) => nave(q, { ...o, lit: [g, DEEP], w: 11, l: 38, h: 11, n: 7 }));
        put([b, l], { at: [4, 0, 11], turn: 0 }, ([q, g]) => nave(q, { ...o, lit: [g, DEEP], w: 9, l: 22, h: 12, n: 3 }));
        const top = (at, r, h, up, lean = 0) => { // eight corners, windows, a small gable over every side and a steep roof
          tower(b, { at, seg: 8, parts: [[h * 0.66, r, RED], [0.7, r * 1.1, '#e0a27c'], [h * 0.34, r, RED], [0.7, r * 1.1, '#e0a27c']] });
          const p = ringOf(8, { x: at[0], z: at[1], rx: r }); p.forEach((c, i) => windows(l, [p[(i + 1) % 8], c], { n: 1, y: h * 0.72, w: r * 0.42, h: h * 0.22, round: true, color: DEEP, off: 0.3 }));
          put(b, { at: [at[0], h + 1.2, at[1]], rot: [0, 0, lean] }, (q) => { loft(q, [[0, r * 1.1, r * 1.1], [up, 0.05, 0.05]], { seg: 8, color: SLATE }); q.ball(0.6, { color: GOLD, at: [0, up, 0] }, 6, 4); });
        };
        top([4, 0], 5.4, 20, 17); top([13, 6], 2.6, 20, 12, -0.13); top([13, -6], 2.6, 20, 12);
        loft(b, [[0, 6, 5.5, RED], [11, 6, 5.5, SLATE], [19, 0.1, 0.1]], { seg: 8, at: [19, 0, 0] });
        tower(b, { at: [-22, 0], parts: [[13, 4.2, RED], [0.8, 4.7, '#e0a27c'], [8, 4, RED]], roof: { h: 11, color: SLATE } });
        for (const y of [8, 16]) windows(l, [[-26, 4.3], [-18, 4.3]], { n: 2, y, w: 1.5, h: 3.2, round: true, color: DEEP });
      });
    },
  },

  // Wine red seats with white diagonals like the shirt, and a braid that runs around the court
  stands({ tier, pick, size, rail, ribbon, along, solid, free }) {
    const sides = ['left', 'right'], paint = (u, row) => ((u + row * 1.1 + 60) % 9 < 2.4 ? WHITE : WINE), o = { run: 1, paint, color: ['#dcc08e', '#e8d0a0'], edge: GOLD, corner: false }, all = size > 1 ? 'all' : sides;
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all });
    along(0.35, 0.85, (u, side, at, turn, i) => free(u, side) && put(solid, { at, turn }, (b) => blob(b, [0, (i % 2 - 0.5) * 0.3, 0], [0.62, 0.3, 0.26], HAIR[i % 2 * 2], { rot: [0, 0, i % 2 ? 0.5 : -0.5], seg: 7, rows: 3 })), { y: 1.1, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d + 0.05, y + 0.8, GOLD, { sides, t: 0.14 }); ribbon(d - 0.14, y - 0.9, 0.8, [GOLD, WINE, WHITE, WINE], { sides, len: 1.1 });
  },

  // A knights' hall: stone walls with round windows, arches of wood, golden crowns as lamps, and two bearded heads on columns
  room(r) {
    const { pick, X, Z, H, walls, glow, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), m = pick(6, 8.8, 13.8);
    r.cut(C, { color: '#e2c594', h: H + 2.5 }); r.band(H - 0.6, 1.2, GOLD); r.band(H - 1.6, 0.8, WINE);
    r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.6, 7.4, 9), frame: GOLD });
    r.niche([walls, glow], ([b]) => {
      tower(b, { at: [0, 0], seg: 12, parts: [[0.8, 2.6, SHADE], [3, 2, STONE], [0.7, 2.6, GOLD]] });
      put(b, { at: [0, 4, 0.4], scale: 0.27 }, (q) => { blob(q, [0, 7, -6], [10, 11, 8], '#ffe3bd', { e: 2.6, seg: 12, rows: 7 }); mug(q); });
      for (let i = 0; i < 7; i++) lock(b, (i - 3) * 0.75, 4.2, Math.abs(i - 3) * 0.4, 0.62, 2.2 - Math.abs(i - 3) * 0.2, i);
      put(b, { at: [0, 7.9, -1.2] }, (q) => crown(q, q, 2.5, 6));
    }, { scale: pick(0.9, 1, 1.12) });
    for (const q of ['left', 'right']) r.on(q, ([b, g], l) => { const e = l - C - 1, a = 8; const w = q === 'left' ? [[l - e, 0.05], [l - a, 0.05]] : [[a, 0.05], [e, 0.05]]; arcade(b, w, { n: pick(5, 6, 6), y: H - 7.4, h: 5.6, depth: 0.5, color: STONE, edge: SHADE, pane: [g, '#ffdf9a'] }); }, [walls, glow]);
    r.ceiling('#f2cf94', H + 2.5); r.arches({ color: '#8a4f2c', step: pick(7, 7, 7.5), w: 0.8, foot: H * 0.76 });
    for (const x of pick([2, 18], [-4, 10, 24], [-8, 6, 20, 34])) put(lamps, { at: [x, H - 1.6, 0] }, (b) => { const R = pick(2.6, 3.2, 4.2); crown(b, b, R); b.ball(R * 0.72, { color: '#fff3c4', at: [0, R * 0.25, 0], scale: [1, 0.35, 1] }, 10, 4); });
  },

  // The church above the old town. The emperor sleeps at his table, and his beard plays handball
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f8fe0', '#ffe2b4'); disk('#fff0a0', 250, 50, 26);
    for (const x of [90, 360, 700]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 62, q ? 14 : 21);
    disk('#5f9a4c', 150, 250, 330, 90); disk('#5f9a4c', 880, 250, 340, 100); disk('#8cbb5a', 512, 270, 330, 120);
    const roof = (x, y, r, t) => poly(SLATE, [[x - r, y], [t ?? x, y - r * 3], [x + r, y]]);
    box(RED, 420, 118, 190, 44); poly(SLATE, [[420, 120], [440, 84], [600, 84], [616, 120]]);
    for (const [x, y, r, t] of [[424, 78, 15], [590, 76, 9, 596], [556, 76, 9], [522, 68, 19]]) { box(RED, x - r * 0.9, y, r * 1.8, 162 - y); roof(x, y, r * 1.15, t); box(DEEP, x - r * 0.3, y + 10, r * 0.6, 18); }
    for (let i = 0; i < 6; i++) box(DEEP, 446 + i * 27, 130, 8, 20);
    for (let i = 0; i < 11; i++) { const x = 330 + i * 36, y = 176 + Math.abs(i - 5) * 4; box('#fff0d8', x - 13, y, 26, 24); poly('#c05238', [[x - 17, y], [x, y - 18], [x + 17, y]]); poly('#7a4630', [[x - 12, y + 22], [x + 12, y + 2]], 2); box(DEEP, x - 4, y + 8, 8, 8); }
    // the goal, the emperor and the beard with the ball
    box('#d9c08a', 0, 232, w, 24);
    for (const [c, a] of [[WHITE, 9], ['#e0313d', 4]]) poly(c, [[40, 236], [40, 140], [170, 140], [170, 236]], a);
    poly(WINE, [[850, 236], [846, 180], [880, 146], [950, 150], [985, 236]]); disk('#f2c39a', 868, 132, 36, 34);
    for (const [k, c] of HAIR.entries()) { g.strokeStyle = c; g.lineWidth = 20 - k * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(864, 152 + k * 6); g.bezierCurveTo(740, 190 + k * 8, 640, 270, 480, 224 + k * 8); g.bezierCurveTo(380, 200, 300, 260, 236, 150 + k * 4); g.stroke(); }
    box(SHADE, 750, 176, 200, 16); for (const x of [770, 910]) box(SHADE, x, 190, 22, 46); poly(WINE, [[950, 168], [905, 168]], 20); disk('#f2c39a', 890, 168, 11);
    poly(HAIR[2], [[840, 138], [864, 150], [892, 144]], 12); for (const x of [854, 882]) poly(INK, [[x - 8, 124], [x, 129], [x + 8, 124]], 4);
    poly(GOLD, [[834, 108], [828, 70], [848, 88], [868, 62], [888, 88], [908, 70], [902, 108]]);
    disk(WHITE, 228, 128, 20); disk('#e0313d', 228, 128, 16); poly(WHITE, [[214, 122], [228, 130], [242, 122]], 3);
  },
};
