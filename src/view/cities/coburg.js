// Coburg: the Konfetti-Burg. The building IS a mighty fortress that celebrates its birthday: thick sloping walls, towers with faces that wear pointed party hats
// and blow paper horns, garlands from tower to tower, balloons on the battlements, a striped carpet over the drawbridge and a dance floor on the roof.
// Size 1 has two towers at the gate. Size 2 has four and a mirror ball. Size 3 has a second, higher ring with a round keep, and the ball on top of its giant hat.
// Inside one stands in the courtyard: two towers with hats blow their horns in the corners, and streamers cross under the roof.
// The landmark is the Veste on its hill: a double wall with round bastions, a long uneven row of buildings with high red roofs, a house with half-timber.
import { arcOf, arcade, battlement, beam, block, brush, copies, disc, field, fir, gabled, gableRoof, hill, hipRoof, loft, onWall, path, post, put, quad, rampart, ringOf, road, spread, timber, tower, tree, tube, wallsOf, windows } from '../kit/parts.js';

const { PI, cos, sin, min, abs } = Math, YELLOW = '#ffd23f', BLACK = '#2b2b33', WHITE = '#ffffff', PINK = '#ff4f93', TEAL = '#1fbfae', ORANGE = '#ff8426', GREEN = '#62c648', VIOLET = '#8c52d8', RED = '#ea3a40';
const SAND = '#ecd09a', STONE = '#e0bf84', SHADE = '#b8935a', DARK = '#7d6040', PANE = '#33405f', LAWN = '#79b954', ROOF = '#b3432c', CREAM = '#fff0cf', WOOD = '#6e3a26', LIT = '#ffe08a';
const PATH = '#ead9b0', FIR = '#2f7448', TREE = ['#4f9a48', '#63ad52'], HILL = '#5f9f50', PARTY = [PINK, YELLOW, TEAL, ORANGE, VIOLET, GREEN], some = (i) => PARTY[i % 6];

// A paper hat, foot at the origin. kind 0 = stripes that wind around it, 1 = zigzag rings, 2 = dots. ball = a bobble of paper strips
const hat = (b, r, h, [c, d, e], kind, ball = 1) => {
  const at = (i, k, m = 1) => { const a = (i + (kind ? 0 : k * 0.8)) / 9 * PI, v = (k + (kind === 1 && i % 2 && k % 8 ? 0.7 : 0)) / 8, q = r * (1 - v * 0.95) * m; return [cos(a) * q, v * h, sin(a) * q]; };
  for (let k = 0; k < 8; k++) for (let i = 0; i < 18; i++) quad(b, at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1), kind > 1 || (kind ? k % 2 : i % 6 > 2) ? c : d);
  if (kind > 1) for (let k = 0; k < 5; k++) for (let i = 0; i < 6 - k; i++) b.ball(r * 0.15, { color: d, at: at((i + k * 0.5) * 18 / (6 - k), k * 1.25 + 0.8) }, 7, 4);
  for (let i = 0; i < 16; i++) {
    b.ball(r * 0.17, { color: i % 2 ? e : WHITE, at: at(i * 1.125, 0, 1.04) }, 6, 4);
    const a = i * 2.4, u = 1 - i / 9, q = Math.sqrt(1 - u * u) * r * 0.45; if (ball) beam(b, [0, h, 0], [cos(a) * q, h + u * r * 0.45, sin(a) * q], r * 0.12, i % 2 ? e : WHITE);
  }
};
// A paper horn that is blown along +z, its end rolls up. l = length
const horn = (b, y, z, l, c) => tube(b, Array.from({ length: 13 }, (_, i) => { const a = Math.max(0, i - 5) * 0.9, q = l * (0.27 - i * 0.012); return [0, y + (a ? l * 0.21 - cos(a) * q : 0), z + min(l, i / 5 * l) + sin(a) * q]; }), l * 0.1, [WHITE, c], { seg: 7 });
// A round tower that looks to +z: eyes are windows, the mouth blows a horn. R = radius, h = height of the stone, up = height of the hat, blow = length of the horn
const turret = (b, R, h, up, colors, kind, blow, ball = 1) => {
  loft(b, [[0, R * 1.3, R * 1.3, STONE], [h * 0.3, R, R, SAND], [h * 0.82, R, R, SHADE], [h * 0.88, R * 1.16, R * 1.16, SAND], [h, R * 1.16, R * 1.16, SHADE], [h, 0, 0]], { seg: 18 });
  for (let i = 0; i < 11; i++) { const a = i / 5.5 * PI; b.box(R * 0.34, R * 0.3, R * 0.24, { color: SAND, at: [sin(a) * R * 1.04, h + R * 0.15, cos(a) * R * 1.04], rot: [0, a, 0] }); }
  put(b, { at: [0, h + R * 0.2, 0], rot: [0.05, 0, 0.07] }, () => hat(b, R * 1.04, up, colors, kind, ball));
  const w = R * 0.4, y = h * 0.55, eyes = [[-R * 0.82, R], [R * 0.82, R]];
  windows(b, eyes, { n: 2, y, w, h: w * 2, round: true, color: BLACK, frame: [b, WHITE] }); windows(b, eyes, { n: 2, y: y + w, w: w * 0.45, h: w * 0.6, round: true, off: 0.16, color: WHITE });
  if (blow) horn(b, h * 0.42, R * 0.9, R * blow, colors[0]);
};
// Little flags on a line between two points
const garland = (b, p, q, sag, n, s, k = 0) => {
  const a = arcOf(p, q, -sag, n, true); path(b, a, s * 0.1, WHITE);
  for (let i = 0; i < n; i++) { const u = a[i], v = a[i + 1], m = u.map((q, j) => (q + v[j]) / 2 - j % 2 * s); quad(b, u, v, m, m, some(i + k)); }
};
const balloons = (b, x, y, z, n, r, k = 0) => { for (let i = 0; i < n; i++) { const a = i * 2.1 + k, p = [x + cos(a) * r * 1.1, y + r * (3 + (i * 7 % 4) * 0.7), z + sin(a) * r * 1.1]; b.ball(r, { color: some(i + k), at: p, scale: [1, 1.2, 1] }, 9, 6); beam(b, [x, y, z], p, 0.09, WHITE); } };
// A ball of mirrors
const mirrors = (b, x, y, z, r) => { const p = (i, k) => { const a = i / 8 * PI, v = k / 9 * PI; return [x + cos(a) * sin(v) * r, y - cos(v) * r, z + sin(a) * sin(v) * r]; }; for (let i = 0; i < 16; i++) for (let k = 0; k < 9; k++) quad(b, p(i + 1, k), p(i, k), p(i, k + 1), p(i + 1, k + 1), [WHITE, '#b9c6e2', '#ffc6de'][(i + k * 2) % 3]); };

export default {
  id: 'coburg',
  name: { de: 'Konfetti-Burg', en: 'Confetti Castle' }, hello: { de: 'PARTY, MARSCH!', en: 'PARTY TIME!' }, colors: [YELLOW, BLACK],
  look: { out: '#3a3a48', wood: '#efc88e', area: '#ee5f7c' },
  mood: { like: 'day', weather: 'confetti' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Upper Franconia: meadows, woods, the river Itz and the red roofs of the town
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c05e'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#96cf68' : LAWN);
    road(ground, [[-200, 100], [-60, 74], [60, 92], [230, 60]], 11, '#3c9ad6'); road(ground, [[-170, 0], [-40, 0]], 15, PATH);
    for (const x of [230, 40, -140]) hill(land, x, -280, { rx: 150, h: 26, color: x > 99 ? LAWN : HILL });
    const at = []; for (let i = 0; i < 15; i++) at.push({ at: [-150 + (i % 5) * 16, 0, -84 - (i / 5 | 0) * 19 - (i % 2) * 6], turn: i % 3 * 0.3 });
    copies(land, at, (b) => gabled(b, { h: 7, top: 6, wall: CREAM, roof: ROOF, beams: WOOD }));
    spread(rnd, 64, [-200, -220, 290, 170], (x, z) => free(x, z, 14) && Math.hypot(x - 104, (z + 142) * 1.3) > 68 && abs(z) > 14 && !(x < -62 && z < -66 && z > -150) && !(z > 52 && z < 108), (x, z, i) => (i % 3 ? tree(land, x, z, rnd(1.4, 2.3), TREE) : fir(land, x, z, rnd(1.4, 2.2), FIR)));
  },

  house({ ground, shell, lamp, pick, size, sign, rnd }) {
    const x1 = pick(32, 39, 46), Z = pick(20, 25, 31), h = pick(9, 11.5, 13.5), R = pick(5.4, 5.8, 6.3), th = pick(13, 16.5, 18), up = pick(12.5, 16, 16.5);
    field(ground, -50, -Z - 13, x1 + 13, Z + 13, HILL); field(ground, -46, -Z - 8, x1 + 8, Z + 8, PATH); field(ground, -52, -6.6, -42, 6.6, WOOD);
    for (let i = 0; i < 190; i++) { const a = rnd(0, PI * 2); disc(ground, 4 + cos(a) * (x1 + rnd(8, 34)), sin(a) * (Z + rnd(10, 34)), 0.8, 0.8, some(i), 0, 5); }
    for (let i = 0; i < 9; i++) field(ground, -72, -4.5 + i, -42, -3.5 + i, i % 2 ? WHITE : RED);
    // one ring of walls: it slopes, has layers of stone, a parapet with teeth and a dance floor on top
    const ring = (x0, xe, z, y, H, slope) => {
      const at = [(x0 + xe) / 2, y, 0], rx = (xe - x0) / 2, rows = []; for (let i = 0; i < 7; i++) { const s = slope * (1 - i / 6) ** 1.6; rows.push([i * (H - 1.8) / 6, rx + s, z + s, i % 2 ? SAND : STONE]); }
      loft(shell, [...rows, [H - 1.8, rx + 0.9, z + 0.9, SAND], [H, rx + 0.9, z + 0.9, SHADE], [H, 0, 0]], { e: 0, seg: 8, at });
      for (const w of Object.values(wallsOf(x0 - 0.9, -z - 0.9, xe + 0.9, z + 0.9))) battlement(shell, w, { y: y + H, h: 1.7, w: 1.8, gap: 1.4, color: SAND });
      const k = 4.5; field(lamp, x0, -z, xe, z, YELLOW, y + H + 0.06); for (let u = x0; u < xe; u += k) for (let v = -z, i = (u - x0) / k % 2 * k; v + i < z; v += 2 * k) field(lamp, u, v + i, min(u + k, xe), min(v + i + k, z), BLACK, y + H + 0.1);
    };
    ring(-37, x1, Z, 0, h, 3);
    const on = (x, z) => balloons(shell, x, 23, z, 5, 1.6, x + 30);
    if (size > 2) ring(-22, 39, 20, 13, 9.5, 0.6);
    // towers: x, z, direction, colours, kind of hat, length of the horn
    const list = [[-36, Z, -PI / 4, [PINK, YELLOW, TEAL], 0, 1.25], [-36, -Z, -PI / 2, [TEAL, WHITE, ORANGE], 1, 0.95], [x1, Z, 0.1, [VIOLET, YELLOW, PINK], 2, 0.75], [x1, -Z, PI / 2, [ORANGE, WHITE, GREEN], 0]].slice(0, size > 1 ? 4 : 2);
    list.forEach(([x, z, turn, ...o]) => put(shell, { at: [x, 0, z], turn }, (b) => turret(b, R, th, up, ...o)));
    // garlands from tower to tower and along the walls
    const line = th + 0.4, c = [[-36, Z], [-36, -Z], [x1, Z], [x1, -Z]], hang = ([a, b], [d, e], y, sag, n, k) => garland(shell, [a, line, b], [d, y, e], sag, n, 2.1, k);
    hang([-36, Z - R], [-36, R - Z], line, 1.6, 20, 0); for (const s of [-1, 1]) hang([R - 36, s * Z + 0.3], [x1 - (size > 1 ? R : 0), s * Z + 0.3], size > 1 ? line : h + 3, 2.4, 26, s + 2);
    const n = pick(3, 4, 5), side = Z + 1.4; onWall(shell, [[R - 34, side], [x1 - (size > 1 ? R + 2 : 0), side]], (b, l) => {
      for (let i = 0; i < n; i++) { const a = i * l / n, e = (i + 1) * l / n, m = (a + e) / 2; garland(b, [a, h - 2, 0.2], [e, h - 2, 0.2], 2, 7, 1.9, i); put(b, { at: [m, 0, 0] }, (q) => horn(q, h * 0.42, -0.6, 7.5, some(i * 2 + 2))); balloons(b, a + 1, h + 1, -1.5, 4, 1.35, i); }
    });
    // in the middle: a mirror ball, in size 3 on the hat of the keep
    const mx = pick(0, 4, 5), my = pick(0, 23, 46);
    if (size === 2) { post(shell, mx, h, 0, 3.4, 4, SAND, 3, 12); post(shell, mx, h + 4, 0, 0.5, 6, WHITE); mirrors(lamp, mx, my, 0, 3.8); for (const [x, z] of c) garland(shell, [mx, my - 3, 0], [x, line + 1, z], 2.4, 14, 1.6, 1); }
    if (size > 2) {
      put(shell, { at: [mx, 20, 0], turn: -0.7 }, (b) => turret(b, 9.5, 12, 11.5, [RED, YELLOW, WHITE], 0, 0, 0)); mirrors(lamp, mx, my, 0, 2.9);
      for (const [x, z] of c) garland(shell, [mx + (x - mx) * 0.24, 34, z * 0.24], [x, line + 1, z], 2.5, 14, 1.8, 2);
      on(-21, 20); on(-21, -20); on(12, 20); on(38, 20);
    }
    // the gatehouse with the chains of the drawbridge
    const w = pick(8.5, 9.5, 11), gh = h + pick(3.5, 4, 5), o = 5.4, gate = [[-38, -w], [-38, w]];
    arcade(shell, gate, { n: 1, h: gh, depth: 4.4, pier: 1 - o / w, spring: pick(0.28, 0.26, 0.26), color: SAND, edge: SHADE, pane: [lamp, LIT] });
    onWall(shell, gate, (b, l) => {
      block(b, -0.6, gh - 0.1, -3, l + 0.6, gh + 0.9, 5, STONE); battlement(b, [[-0.6, 5], [l + 0.6, 5]], { y: gh + 0.9, h: 1.7, w: 1.8, gap: 1.4, color: SAND });
      for (const s of [-1, 1]) { beam(b, [w + s * (o + 1.2), gh * 0.6, 4.4], [w + s * (o + 0.8), 0.1, 11.8], 0.25, DARK); balloons(b, w + s * (w - 0.5), gh + 1.5, 3, 5, pick(1.2, 1.4, 1.6), s + 2); }
    });
    sign({ at: [-43.1, gh * 0.84, 0], w: w * 1.7, h: gh * 0.2, back: PINK, ink: WHITE });
  },

  landmark: {
    name: { de: 'Veste Coburg', en: 'Coburg Fortress' }, at: [104, -142], turn: -0.25,
    build({ land, rnd }) { // it looks to +z, like everything in a landmark
      loft(land, [[-0.5, 62, 44, LAWN], [10, 47, 28, HILL], [17, 41, 21, LAWN], [17, 0, 0]], { seg: 24 });
      spread(rnd, 54, [-58, -40, 58, 42], (x, z) => abs(Math.hypot(x / 62, z / 44) - 0.84) < 0.08, (x, z, i) => { const y = (1 - Math.hypot(x / 62, z / 44)) * 38; if (i % 3) tree(land, x, z, rnd(0.9, 1.3), TREE, DARK, y - 1); else fir(land, x, z, rnd(1, 1.5), FIR, '', y - 1); });
      for (const [rx, rz, y, n, r] of [[43, 23, 11, 9, 5], [36, 16, 16, 7, 3.4]]) rampart(land, ringOf(n, { rx, rz, e: 2.6 }), { y, r, h: 7, tall: 1.12, color: '#cda974', top: SHADE });
      put(land, { at: [0, 17, 0] }, (b) => {
        // x0, x1, height, roof, front, half-timber?
        for (const [x0, x1, h, top, z, wood] of [[-18, -6, 11, 9, 3], [-6, 7, 14, 12, 6, 1], [7, 16, 10, 8, 2], [14, 33, 13, 11, 5]]) {
          const f = [[x0, z], [x1, z]]; block(b, x0, 0, -7, x1, h, z, SAND);
          gableRoof(b, [x0, -7, x1, z], { y: h, h: top, axis: wood ? 'z' : 'x', color: ROOF, ends: wood ? CREAM : SAND });
          if (wood) { block(b, x0, h * 0.55, z - 1, x1, h - 0.05, z + 0.4, CREAM); timber(b, [[x0, z + 0.4], [x1, z + 0.4]], { n: 5, y: h * 0.55, h: h * 0.45, color: WOOD, t: 0.6 }); path(b, [[x0, h, z + 0.1], [x1, h, z + 0.1], [(x0 + x1) / 2, h + top, z + 0.1], [x0, h, z + 0.1]], 0.6, WOOD); beam(b, [0.5, h, z + 0.1], [0.5, h + top, z + 0.1], 0.6, WOOD); }
          windows(b, f, { n: Math.round((x1 - x0) / 3), rows: wood ? 1 : 2, y: 5, gap: 4, w: 1.2, h: 2.2, off: 0.2, color: PANE });
        }
        // the High House with its small corner towers, and the towers behind
        block(b, -33, 0, -7, -18, 15, 6, SAND); hipRoof(b, [-33, -7, -18, 6], { y: 15, h: 15, flat: 0.45, color: ROOF }); windows(b, [[-33, 6], [-18, 6]], { n: 5, rows: 2, y: 6, gap: 4.6, w: 1.3, h: 2.4, color: PANE });
        for (const x of [-33, -18]) tower(b, { at: [x, 6], y: 10, seg: 8, parts: [[7, 1.7, STONE]], roof: { h: 6, color: ROOF } });
        tower(b, { at: [10, -8], parts: [[24, 3, STONE], [1, 3.5, SHADE]], roof: { h: 11, color: PANE } });
      });
    },
  },

  // Yellow and black checks like the shirt, in front of them a garland of little flags
  stands({ free, tier, pick, size, rail, along, solid }) {
    const sides = ['left', 'right'], o = { run: 1, color: ['#d8bb84', '#c8a970'], edge: WHITE, corner: false, paint: (u, row) => ((Math.floor((u + 60) / 1.96) + (row >> 1)) % 2 ? YELLOW : BLACK) };
    const flags = (d, y, s, sides) => along(d, 1.05, (u, side, [x, v, z], face, i) => { if (d < 0 && !free(u, side)) return; const a = side === 'far', e = s * 0.5; quad(solid, a ? [x, v, z - e] : [x - e, v, z], a ? [x, v, z + e] : [x + e, v, z], [x, v - s, z], [x, v - s, z], some(i)); }, { sides, y });
    const all = size > 1 ? 'all' : sides, low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all });
    rail(0, 1.5, WHITE, { sides: all, gaps: true, t: 0.08 }); flags(-0.05, 1.5, 0.6, all);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d + 0.05, y + 0.9, WHITE, { sides, t: 0.14 }); flags(d - 0.1, y + 0.9, 1.1, sides);
  },

  // The courtyard: walls of stone with teeth, towers in the corners, a tent of pink and white cloth, streamers and lanterns below it
  room(r) {
    const { pick, X, Z, H, walls, glow, lamps, size } = r, C = pick(2, 8, 13), low = pick(1.2, 4.9, 5), up = pick(6.6, 7.4, 9), pts = r.cut(C, { color: STONE });
    for (let y = 1.4; y < H - 2; y += 1.5) r.band(y, 0.12, SHADE);
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + up, frame: YELLOW });
    pts.slice(1).forEach((q, i) => onWall(walls, [pts[i], q], (b, l) => { block(b, 0, H - 2.4, 0, l, H - 1.2, 0.6, SAND); battlement(b, [[0, 0.6], [l, 0.6]], { y: H - 1.2, h: 1.2, w: 1.5, gap: 1.2, d: 0.6, color: SAND }); }));
    r.niche(walls, (b, q) => turret(b, 2, 6, 4, q < 0 ? [PINK, YELLOW, TEAL] : [TEAL, WHITE, ORANGE], q < 0 ? 0 : 1, pick(0.85, 1.15, 1.3)), { m: pick(2.8, 3.8, 5), scale: pick(0.95, 1.1, 1.35) });
    for (const s of ['left', 'right']) {
      windows(glow, r.wallOf[s], { n: 9, y: H - 6.4, w: 2, h: 3, round: true, off: 0.3, color: LIT, frame: [walls, DARK] });
      r.on(s, (b, l) => { for (let i = 0; i < 8; i++) garland(b, [i * l / 8, H - 2.6, 0.8], [(i + 1) * l / 8, H - 2.6, 0.8], 1, 8, 1, i); });
    }
    r.shell((u, v) => pick(3, 4, 5) * (1 - abs(2 * v - 1)), { nx: 14, nz: 2, color: (i) => (i % 2 ? '#ffb3cf' : WHITE), end: SAND });
    for (let x = -26, i = 0; x < X - 9; x += 7, i++) for (const s of [-1, 1]) path(lamps, arcOf([x, H - 0.4, -s * Z], [x + 9, H - 0.4, s * Z], pick(-1.2, -2, -3.5), 8, true), 0.28, some(i * 2 + (s > 0)));
    r.pendants({ rows: [-13, 0, 13], r: 0.75, step: 10, color: PARTY });
    if (size > 1) mirrors(lamps, 0, H - 0.8, 0, pick(0, 1.5, 2));
  },

  // Confetti rains over the fortress
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a93e0', '#dff3ff'); disk(LIT, 130, 56, 26); for (const x of [270, 770, 950]) disk(WHITE, x, 60, 44, 14);
    for (const x of [120, 900]) disk(LAWN, x, 280, 330, 100); disk(HILL, 512, 300, 480, 130);
    for (let i = 0; i < 40; i++) disk(TREE[i % 2], 90 + i * 22, 212 + abs(i - 19) * 1.6 + (i % 3) * 8, 17);
    box(SHADE, 290, 168, 450, 30); for (const x of [290, 420, 600, 740]) for (let i = 0; i < 3; i++) box(STONE, x - 24 + i * 18, 148, 12, 56), box(STONE, x - 24, 156, 48, 48);
    box(STONE, 566, 60, 32, 99); poly(PANE, [[560, 62], [582, 14], [604, 62]]);
    for (const [x, y, a, t, s] of [[320, 92, 96, 52, 26], [416, 112, 70, 34, 4], [556, 116, 66, 30, 4], [618, 98, 104, 42, 4]]) { box(SAND, x, y, a, 170 - y); poly(ROOF, [[x - 6, y], [x + s, y - t], [x + a - s, y - t], [x + a + 6, y]]); for (let i = 0; i < a / 22 - 1; i++) for (const q of [10, 34]) box(PANE, x + 10 + i * 20, y + q, 8, 13); }
    box(CREAM, 484, 92, 74, 78); poly(CREAM, [[484, 94], [521, 36], [558, 94]]); poly(ROOF, [[478, 96], [521, 32], [564, 96]], 8); for (const p of [[[484, 94], [558, 94]], [[484, 124], [558, 124]], [[521, 40], [521, 124]]]) poly(WOOD, p, 5); for (const x of [494, 516, 538]) box(PANE, x, 130, 9, 14);
    for (const s of [0, 1]) for (let i = 0; i < 12; i++) { const x = s * 512 + i * 42.7, y = (q) => 6 + 26 * (1 - ((x + q - s * 512) / 256 - 1) ** 2); poly(some(i + s), [[x, y(0)], [x + 42, y(42)], [x + 21, y(21) + 26]]); }
    for (let i = 0; i < 130; i++) { const x = (i * 211) % w, y = i * i * 37 % h; poly(some(i), [[x, y], [x + 8, y + 3], [x + 5, y + 10], [x - 3, y + 7]]); }
  },
};
