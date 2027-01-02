// Aschaffenburg: the Riesenmauer. A giant has piled up huge red rocks to a ring, and now he looks over his wall to watch the match.
// He is made of grey stone with moss as hair, so nobody takes him for a part of the red wall. One more layer of rocks for every size,
// and more of the giant: first only his eyes and fingers, then his nose and hands, at last his shoulders, his arms and his scarf.
// Inside his two hands lie in the corners beside the goal and hold fans, and he looks in above the picture. The landmark is the palace Johannisburg above the Main.
import { arcOf, blob, block, brush, copies, disc, extrude, field, flagpole, gableRoof, gabled, hill, loft, onWall, put, ringOf, road, sidesOf, spread, tower, tree, tube, wallsOf, windows } from '../kit/parts.js';

const PI = Math.PI, NAVY = '#1f2f6e', SKY = '#6cc4f2', WHITE = '#ffffff', STONE = '#b9b6ae', PALE = '#d6d2c6', MOSS = '#5f9a3c', LEAF = '#7cb84a', WOOD = '#7a5236', DARK = '#6e2c22', LAWN = '#7dba58', SAND = '#e2cfa4', RIVER = '#3c9ad6';
const REDS = ['#b9604a', '#9c4a3a', '#cb7c60', '#a95543'], HOOPS = [NAVY, WHITE, NAVY, SKY], BRICK = '#a85343', TRIM = '#dca084', SLATE = '#3d4656';

// n rocks side by side on a wall, h high, some round and some with sharp edges. d = how thick, moss = some of them wear a green cap
const pile = (b, wall, rnd, { n = 1, y = 0, h = 10, d = 7, moss = 0, seg = 10, rows = 6, v = 0.9 }) => onWall(b, wall, (q, len) => {
  for (let i = 0; i < n; i++) {
    const w = len / n, x = (i + 0.5) * w, up = h * rnd(v, 2.14 - v), out = rnd(-0.22, 0.2) * d, color = REDS[Math.floor(rnd(0, 3.99))], rot = [0, 0, rnd(-0.09, 0.09)];
    if (v < 0.9 && rnd() < 0.4) q.box(w * 1.1, up, d * 0.9, { color, at: [x, up / 2 + 0.3, out - d * 0.3], rot }); else blob(q, [x, up / 2 - 0.2, out - d * 0.3], [w * rnd(0.53, 0.6), up / 2, d / 2], color, { e: 3.6, seg, rows, taper: rnd(-0.06, 0.12), rot, low: 0 });
    if (rnd() < moss) blob(q, [x, up - 0.5, out - d * 0.3], [w * 0.5, 0.9, d * 0.47], i % 2 ? MOSS : LEAF, { e: 3, seg: 10, rows: 4 });
  }
}, y);
// the head of the giant, 1 unit from the middle to the edge, looks to +z
const head = (b) => {
  const o = { seg: 12, rows: 8 }; blob(b, [0, 0, 0], [1, 1, 0.85], STONE, { e: 2.8 });
  blob(b, [0, -0.14, 0.92], [0.27, 0.24, 0.3], PALE, o);
  for (const s of [-1, 1]) {
    blob(b, [s * 1.02, -0.02, 0], [0.16, 0.26, 0.2], PALE, { seg: 10, rows: 6 });
    blob(b, [s * 0.4, 0.2, 0.74], [0.25, 0.27, 0.18], WHITE, o); blob(b, [s * 0.37, 0.16, 0.9], [0.13, 0.15, 0.06], '#22305c', { seg: 10, rows: 6 }); blob(b, [s * 0.33, 0.22, 0.95], [0.04, 0.045, 0.03], WHITE, { seg: 6, rows: 4 });
    blob(b, [s * 0.42, 0.56, 0.8], [0.34, 0.12, 0.17], MOSS, { rot: [0, 0, s * -0.16], seg: 10, rows: 6 });
    blob(b, [s * 0.62, -0.28, 0.68], [0.17, 0.12, 0.1], '#dc9a82', { seg: 10, rows: 6 });
  }
  tube(b, arcOf([-0.46, -0.42, 0.75], [0.46, -0.42, 0.75], -0.24, 8), 0.05, DARK, { seg: 5 });
  blob(b, [0, 0.78, -0.1], [0.94, 0.34, 0.82], MOSS, { e: 2.6 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.72 : 0; blob(b, [Math.cos(a) * r, 0.98 - r * 0.2, Math.sin(a) * r * 0.85 - 0.1], [0.3, 0.24, 0.28], i % 2 ? LEAF : MOSS, { seg: 8, rows: 5 }); }
};
// a finger through four points with its nail
const finger = (b, p, r) => { const [x, y, z] = p[3], o = { seg: 7, rows: 5 }; tube(b, p, [r, r, r, r * 0.9], STONE); blob(b, [x, y, z], r * 0.92, STONE, o); blob(b, [x, y + r * 0.15, z + r * 0.78], [r * 0.55, r * 0.7, r * 0.25], '#f6e6d8', o); };
// a hand that hangs over the edge of a wall: origin = the edge, +z = out. r = radius of a finger
const grip = (b, r) => {
  blob(b, [0, r * 0.9, -r * 2.2], [r * 4.3, r * 1.3, r * 2.7], STONE, { e: 3, seg: 10, rows: 6 });
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * r * 2.15, l = r * (i % 3 ? 4 : 3.2); finger(b, [[x, r, -r * 2], [x, r * 1.1, r * 0.6], [x, -r * 0.6, r * 1.5], [x, -l, r * 1.4]], r); }
};

export default {
  id: 'aschaffenburg',
  name: { de: 'Riesenmauer', en: 'Giant\'s Wall' }, hello: { de: 'HUHU, RIESE!', en: 'HEY, GIANT!' }, colors: [NAVY, SKY],
  look: { out: '#2b6ac0', wood: '#efcb95', area: '#e2653f' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 16, 19.5) }),

  // The Main between the wall and the palace, the town with red roofs, and the woods of the Spessart
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc462'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9bcf6e' : LAWN);
    for (const [m, c] of [[5, SAND], [0, RIVER]]) road(ground, [[-420, -40], [-210, -84], [-60, -76], [60, -74], [170, -62], [420, 30]], 24 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const [x, h] of [[240, 34], [60, 26], [-140, 30]]) hill(land, x, -290, { rx: 170, h, color: '#4f8f48', cap: '#5f9f50' });
    const at = []; for (let i = 0; i < 20; i++) at.push({ at: [i < 12 ? -110 + i * 13 : 174 + (i % 4) * 15, 0, i < 12 ? -112 - (i % 3) * 14 : -74 - (i >> 2) * 14], turn: rnd(-0.4, 0.3), light: rnd(0.9, 1.08) });
    copies(land, at, (b) => gabled(b, { w: 10, h: 7, top: 6, roof: '#c4553c' }));
    spread(rnd, 46, [-190, -210, 280, 170], (x, z) => free(x, z, 14) && Math.abs(z + 72) > 26 && Math.hypot(x - 113, z + 148) > 52 && Math.abs(z) > 12 && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 12), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign, rnd }) {
    const x1 = pick(33, 40, 47), rz = pick(25, 31, 36.5), cx = (x1 - 37) / 2, tops = pick([11], [10, 18.5], [10.5, 19.5, 27]), all = tops[size - 1];
    const ring = (n, m) => ringOf(n, { x: cx, rx: x1 - cx - m, rz: rz - m, e: 4 }), w = pick(9, 10, 11.5), H = pick(9, 10, 12);
    for (const [m, c] of [[-13, LAWN], [-8, SAND]]) extrude(ground, ring(40, m), { axis: 'y', to: 0, color: c }); field(ground, -60, -7.5, -36, 7.5, SAND);
    // the rocks, and behind them a dark core that closes all gaps
    tops.forEach((y1, k) => {
      const y = k ? tops[k - 1] : 0, inset = k * 1.7;
      extrude(shell, ring(32, inset + 3), { axis: 'y', from: y, to: y1 - 0.5, color: DARK });
      sidesOf(ring(pick(24, 27, 30) - k, inset).filter((_, i) => i % 3)).forEach((wall) => { if (k || wall[0][0] > -33 || Math.abs(wall[0][1] + wall[1][1]) > w * 1.4) pile(shell, wall, rnd, { y, v: 0.74, h: y1 - y, moss: k === size - 1 ? 0.5 : 0.25 }); });
    });
    // the roof: trunks of trees over moss
    const e = size * 1.7 + 2.5; extrude(shell, ring(32, e), { axis: 'y', from: all - 0.6, to: all - 0.3, color: MOSS });
    for (let x = x1 - e - 3; x > e - 35; x -= 7) { const z = (rz - e) * (1 - Math.abs((x - cx) / (x1 - cx - e)) ** 4) ** 0.25; tube(shell, [[x, all + 0.2, -z], [x, all + 0.2, z]], 1.1, WOOD); }
    // the giant
    const s = pick(9, 10.5, 11), gx = pick(31, 37.5, 43.5), gy = pick(12, 22.5, 36.4);
    put(shell, { at: [gx, gy, 0], turn: -PI / 4, scale: s }, head);
    for (const q of [-1, 1]) put(shell, { at: [pick(16, 18, 18), all + 0.6, q * (rz - size * 1.7 + 2.4)], turn: q > 0 ? 0 : PI }, (b) => grip(b, pick(1.1, 1.35, 1.6)));
    if (size > 2) {
      blob(shell, [43, 22, 0], [11, 7, 22], STONE, { e: 2.6 }); for (const q of [-1, 1]) tube(shell, [[44, 24, q * 17], [36, 28, q * 27], [22, 29, q * 31]], [5, 4.2, 3.2], STONE);
      tube(shell, ringOf(24, { x: 42.8, rx: 11.4 }).concat([[54.2, 0]]).map(([x, z]) => [x, 27.6, z]), 2, HOOPS);
    }
    ring(12, e - 1).forEach(([x, z], i) => i % 2 && x < 12 && z < -5 && tree(shell, x, z, pick(0.8, 0.9, 1.1), ['#4f9a48', '#63ad52'], WOOD, all - 0.5));
    // the gate: two upright stones and one on top
    for (const q of [-1, 1]) blob(shell, [-39.5, H / 2, q * (w - 2)], [3, H / 2 + 0.6, 2.6], REDS[q + 1], { e: 4, low: 0 });
    blob(shell, [-39.6, H + 1.5, 0], [3.4, 2.1, w + 1.6], REDS[3], { e: 5 }); blob(shell, [-39.4, H + 3.4, 0], [2.6, 0.7, w], MOSS, { e: 3, seg: 12, rows: 5 });
    block(lamp, -37.4, 0, 2 - w, -36, H, w - 2, '#ffdc8a');
    sign({ at: [-43.2, H + 1.5, 0], w: w * 1.5, h: 2.7, back: NAVY });
    for (const [x, z] of [[e - 35, 13], [e - 35, -13], [-14, e - rz], [8, e - rz]].slice(0, size + 1)) flagpole(shell, x, z, { y: all, h: 8, w: 4.5, d: 3, colors: [NAVY, WHITE, SKY] });
  },

  landmark: {
    name: { de: 'Schloss Johannisburg', en: 'Johannisburg Palace' }, at: [113, -148], turn: -0.35,
    build({ land }) { // it looks to +z, over the Main
      loft(land, [[-0.5, 46, 40, LAWN], [3, 40, 35, '#6fae54'], [3, 0, 0]], { seg: 24 });
      block(land, -33, 0, -27, 33, 10, 29, BRICK); block(land, -33.5, 10, -27.5, 33.5, 10.8, 29.5, TRIM); // the terrace
      put(land, { at: [0, 10, 0] }, (b) => {
        for (const [i, wall] of Object.values(wallsOf(-21, -21, 21, 21)).entries()) onWall(b, wall, (q, l) => {
          block(q, 0, 0, -9, l, 17, 0, BRICK); for (const y of [5.6, 11.2, 16.6]) block(q, 0, y, 0, l, y + 0.5, 0.3, TRIM);
          gableRoof(q, [0, -9, l, 0], { y: 17, h: 7.5, color: SLATE, rim: TRIM });
          windows(q, [[5, 0.05], [l - 5, 0.05]], { n: 9, rows: 3, y: 1.8, gap: 5.6, w: 1.5, h: 2.7, color: '#3a3550', frame: [q, TRIM] });
          if (i < 2) { const c = l / 2; extrude(q, [[-5, 16], [-5, 19.5], [-3.6, 20.5], [-3.6, 23], [-2, 24], [-2, 26], [0, 28.5], [2, 26], [2, 24], [3.6, 23], [3.6, 20.5], [5, 19.5], [5, 16]].map(([u, v]) => [c + u, v]), { from: -2, to: 0.5, color: BRICK, edge: TRIM }); windows(q, [[c - 4, 0.5], [c + 4, 0.5]], { n: 2, y: 18, w: 1.4, h: 2.4, color: '#3a3550' }); }
        });
        for (const x of [-21, 21]) for (const z of [-21, 21]) {
          const up = tower(b, { at: [x, z], parts: [[6, 5, BRICK], [0.6, 5.3, TRIM], [5.2, 5, BRICK], [0.6, 5.3, TRIM], [5.2, 5, BRICK], [0.6, 5.3, TRIM], [6.5, 5, BRICK], [1.2, 5.9, TRIM]] });
          for (const wall of Object.values(wallsOf(x - 5, z - 5, x + 5, z + 5)).slice(0, 2)) windows(b, wall, { n: 2, rows: 4, y: 1.8, gap: 5.8, w: 1.5, h: 2.7, color: '#3a3550' });
          // eight corners, a curved hood of slate, a lantern and a small hood
          loft(b, [[0, 4.4, BRICK], [4.4, 4.4, TRIM], [4.4, 5.2, TRIM], [5, 5.2, SLATE], [6.2, 5, SLATE], [7.8, 4.1, SLATE], [9.2, 2.3, SLATE], [10.4, 1.5, TRIM], [13, 1.5, SLATE], [13, 2.1, SLATE], [14.2, 1.7, SLATE], [15.6, 0.5, SLATE], [19, 0.05]].map(([y, r, c]) => [y, r, r, c]), { seg: 8, at: [x, up, z] });
        }
      });
    },
  },

  // Navy seats with hoops of white and sky blue like the shirt, rocks along the front edge, and a hand of the giant full of fans in both corners
  stands({ tier, pick, size, along, free, ribbon, rail, niche, solid, rnd }) {
    const sides = ['left', 'right'], paint = (u, row) => [NAVY, NAVY, WHITE, SKY][row % 4], o = { run: 1, paint, color: ['#a9553f', '#bb6449'], edge: '#f6d9c4', corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides });
    along(0.45, 1.05, (u, side, [x, y, z]) => free(u, side) && solid.ball(rnd(0.34, 0.44), { color: REDS[Math.floor(rnd(0, 3.99))], at: [x, y, z], scale: [1, 1.1, 1] }, 6, 4), { y: 0.55, sides: size > 1 ? 'all' : sides });
    const rows = pick(3, 4, 5), m = pick(2.2, 3.3, 5), R = pick(2.4, 3.8, 4.8), F = m * 1.41;
    niche(solid, (b, q, sit) => {
      for (let i = 0; i < rows; i++) { const d = 1.6 + i, w = Math.min(R, d), y = 0.7 + i * 0.6; block(b, -w, 0, F - d - 1, w, y, F - d, i % 2 ? PALE : STONE); for (let x = 0.4 - w; x < w - 0.3; x += 0.7) sit(x, y, F - d - 0.5); }
      const r = R * 0.2, y = rows * 0.6, z = F - rows - 1.8, h = pick(4, 5.2, 6);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * r * 2.5, l = h * [0.82, 1, 0.96, 0.76][q > 0 ? i : 3 - i]; finger(b, [[x, r, z], [x * 1.1, y + l * 0.6, z - 0.4], [x * 1.2, y + l, z + r * 0.6], [x * 1.25, y + l * 0.9, z + r * 2.4]], r); }
      const t = -q * (R + r * 0.6), f = F - rows; finger(b, [[t, r, f], [t * 1.2, y + h * 0.3, f], [t * 1.2, y + h * 0.6, f + r * 0.6], [t * 1.1, y + h * 0.62, f + r * 2]], r * 1.2);
    }, { m });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 4, y, rise: 0.72, sides, float: 1 });
    rail(d + 0.05, y + 0.9, WHITE, { sides, t: 0.14 }); ribbon(d - 0.14, y - 0.9, 0.9, HOOPS, { sides, len: 1.8 });
  },

  // Walls of red rocks, above the picture the giant looks in, and a roof of trunks with lamps in iron baskets
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps, rnd, size } = r, C = pick(3, 7, 12), low = pick(1.2, 4.9, 5), top = low + pick(6.2, 6, 7), p = r.cut(C, { color: '#a04a36' }), h = pick(3.2, 3.4, 3.6);
    for (let y = pick(3, 4, 8.5), k = 0; y < H - 1; y += h, k++) for (const i of [0, 1, 3, 4]) pile(walls, i % 4 ? [p[i], p[i + 1]] : i ? [p[4], [-20, Z]] : [[-20, -Z], p[1]], rnd, { n: i % 4 ? size : 7, y, h, d: 0.9, seg: 8, rows: 3 });
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: top, frame: WHITE, out: 0.7 });
    if (size > 1) put(walls, { at: [X + 0.4, top + pick(0, 2.9, 4), 0], turn: -PI / 2, scale: size + 1 }, head); // in the small hall the menus would show only his chin
    for (const q of [-1, 1]) put(walls, { at: [X - 0.9, top + 0.3, q * pick(15, 15, 18)], turn: -PI / 2 }, (b) => grip(b, 0.6));
    for (let x = -30, i = 0; x < X; x += pick(8, 7.5, 7), i++) {
      tube(beams, [[x, H - 0.3, -Z], [x, H + 0.5, 0], [x, H - 0.3, Z]], 0.65, WOOD, { seg: 7 });
      for (const z of size > 1 ? [-11, 0, 11] : [-6, 6]) { const y = Math.max(12.4, H - 2); lamps.ball(0.75, { color: '#ffd98a', at: [x + 3.5, y, z] }, 6, 4); beams.box(0.1, H - y + 1, 0.1, { color: '#2b3040', at: [x + 3.5, (H + y + 1) / 2, z] }); for (const v of [-0.3, 0.4]) beams.box(1.5, 0.14, 1.5, { color: '#2b3040', at: [x + 3.5, y + v, z] }); }
    }
    for (let x = -26; x < X - 3; x += pick(8, 7.5, 7)) lamps.box(1.6, 0.1, Z * 1.5, { color: '#9fd8f6', at: [x, H + 1.3, 0] });
    for (const z of [-0.55, 0.55]) tube(beams, [[-45, H + 0.9, z * Z], [X, H + 0.9, z * Z]], 0.5, '#8d6244', { seg: 7 });
    r.shell(() => 1.6, { color: '#74a548', end: '#a04a36', nx: 2, nz: 2 });
  },

  // The palace above the Main, and the giant who throws a ball over it
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9be6', '#dff3ff'); disk('#fff0a0', 900, 44, 24); for (const x of [420, 640, 800]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 40 + x % 7 * 4, q ? 12 : 18);
    disk('#4f8f48', 200, 240, 330, 90); disk('#5f9f50', 850, 240, 340, 84); disk(LAWN, 512, 260, 420, 80);
    for (let i = 0; i < 9; i++) { const x = 660 + i * 42, y = 184 + i % 3 * 9; box('#f6ead2', x, y, 28, 24); poly('#c4553c', [[x - 5, y], [x + 14, y - 20], [x + 33, y]]); }
    // the palace
    box(BRICK, 352, 196, 320, 34); box(TRIM, 348, 192, 328, 6); poly(SLATE, [[400, 122], [420, 92], [604, 92], [624, 122]]); box(BRICK, 392, 122, 240, 72);
    poly(BRICK, [[478, 124], [478, 104], [490, 98], [490, 84], [512, 62], [534, 84], [534, 98], [546, 104], [546, 124]]); for (const y of [144, 168]) box(TRIM, 392, y, 240, 3); for (let i = 0; i < 27; i++) box('#3a3550', 428 + (i % 9) * 19.5, 128 + Math.floor(i / 9) * 24, 9, 13);
    for (const x of [392, 632]) { box(BRICK, x - 24, 84, 48, 110); box(TRIM, x - 28, 80, 56, 6); box(BRICK, x - 18, 62, 36, 18); poly(SLATE, [[x - 23, 62], [x - 20, 46], [x - 7, 34], [x - 5, 20], [x, 4], [x + 5, 20], [x + 7, 34], [x + 20, 46], [x + 23, 62]]); for (let i = 0; i < 8; i++) box('#3a3550', x - 15 + (i % 2) * 19, 92 + (i >> 1) * 25, 10, 14); }
    box(RIVER, 0, 228, w, 28);
    // the giant
    poly(STONE, [[150, 150], [70, 190]], 34); poly(STONE, [[200, 150], [286, 96], [300, 54]], 34); poly(STONE, [[104, 256], [112, 156], [140, 142], [210, 142], [238, 156], [246, 256]]); poly(NAVY, [[118, 152], [232, 152]], 20); for (const x of [136, 176, 216]) box(x === 176 ? SKY : WHITE, x - 7, 142, 14, 20);
    disk(STONE, 175, 92, 58, 56); disk(MOSS, 175, 46, 52, 22); for (let i = 0; i < 5; i++) disk(i % 2 ? LEAF : MOSS, 135 + i * 20, 34, 15);
    for (const x of [156, 200]) { disk(WHITE, x, 84, 13, 14); disk(NAVY, x + 3, 84, 7, 8); poly(MOSS, [[x - 12, 64], [x + 12, 62]], 8); } disk(PALE, 182, 104, 14, 12); poly(DARK, [[152, 120], [166, 129], [186, 130], [204, 120]], 5);
    disk('#ffc93c', 330, 26, 17);
  },
};
