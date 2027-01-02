// Wuerzburg: the Streudosen-Arena. The building IS a set of giant spice shakers on a checked tablecloth: one wide low jar is the hall,
// slim jars with curry, paprika, herbs, pepper and salt stand around it. All have lids of steel with holes, and paprika dust rises from one.
// Inside one sits in the wide jar: waves of spice behind the glass, two shining shakers in the corners, and light that falls through the holes of the lid.
// Two more shakers for every size, and a pepper mill. The landmark is the Marienberg Fortress above its vines, with the Old Main Bridge.
import { arcade, arcOf, beam, block, brush, copies, disc, dome, extrude, field, gableRoof, gabled, hill, loft, onWall, path, post, put, road, spread, statue, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#2f9e4f', WHITE = '#ffffff', CREAM = '#fff3d6', RED = '#d8341f', CURRY = '#f5b81c', HERB = '#4f9a2e', BROWN = '#8a4b26', PEPPER = '#5d5149', SALT = '#f3ecec', ORANGE = '#f07f1e';
const STEEL = '#b4c0cd', IRON = '#7e8c9c', HOLE = '#2f3947', WOOD = '#9c6030', PANE = '#33507c', STONE = '#d8c6a2', MAIN = '#3c9ad6';
const LAYERS = [BROWN, CREAM, RED, CURRY, CREAM, HERB];

// a chilli pepper about 10 long, lies along x, flat side to +z
const chilli = (b) => { tube(b, [[-4, 0.9, 0], [-2.4, 0.9, 0], [0, 0.2, 0], [2.4, -0.3, 0], [4.4, 0.2, 0], [5.6, 1.3, 0]], [1.1, 1.5, 1.45, 1.1, 0.6, 0.1], RED, { seg: 10 }); b.ball(1.25, { color: GREEN, at: [-4, 0.9, 0], scale: [0.7, 1, 1] }, 9, 6); tube(b, [[-4.4, 1, 0], [-5.6, 1.5, 0], [-6.2, 2.5, 0]], 0.35, GREEN); };

// a shaker at the origin. b = lit parts, s = the spice, g = the glass. h = height of the jar, up = of its lid, colors = layers of the spice, n = waves, rings = holes in the lid
const shaker = (b, s, g, { rx, rz = rx, h, up, colors, n = 3, rings = [[0, 1], [0.5, 6]], hole = rx * 0.11, seg = 28, full = 0.87 }) => {
  const k = s.size, m = colors.length, y = (i) => 0.8 + i / m * (h * full - 0.8);
  loft(s, [...colors.map((c, i) => [y(i), rx * 0.95, rz * 0.95, c]), [y(m), rx * 0.95, rz * 0.95, colors[m - 1]], [y(m) + h * 0.05, 0, 0]], { seg });
  for (let i = k * 3; i < s.p.length; i += 3) if (s.p[i + 1] > 1) s.p[i + 1] += Math.sin(Math.atan2(s.p[i + 2] / rz, s.p[i] / rx) * n + 1) * h * 0.045; // the wavy edge
  loft(b, [[0, rx, rz, '#a9cfe0'], [0.9, rx, rz, '#a9cfe0'], [0.9, rx * 0.9, rz * 0.9]], { seg });
  if (g) loft(g, [[0.9, rx, rz], [h, rx, rz]], { seg, color: '#d5effa' });
  for (const a of [0.9, 2.6]) loft(b, [[h * 0.12, rx * 1.005, rz * 1.005], [h * 0.93, rx * 1.005, rz * 1.005]], { seg: 1, color: WHITE, from: a, to: a + 1 / (rx + 5) }); // light on the glass
  // the lid: a rim with grooves, and a dome with holes
  const R = (q, w = 0) => [rx * q + w, rz * q + w], rim = up * 0.32;
  loft(b, [[h - 0.6, ...R(1.05), STEEL], [h + rim, ...R(1.05), WHITE], [h + rim + 0.3, ...R(1), STEEL]], { seg }); loft(b, [[h - 0.2, ...R(1.05, 0.06)], [h + rim - 0.4, ...R(1.05, 0.06)]], { seg: seg * 2, color: IRON, skip: (i) => i % 2 });
  dome(b, { at: [0, h + rim, 0], r: rx, rz, h: up - rim, seg, rows: 6, color: STEEL });
  for (const [q, c] of rings) for (let i = 0; i < c; i++) {
    const a = i / c * PI * 2 + 0.3, x = Math.cos(a) * q, z = Math.sin(a) * q, v = Math.sqrt(1 - q * q), H = up - rim;
    put(b, { at: [x * rx, h + rim + v * H, z * rz], turn: Math.atan2(x / rx, z / rz), rot: [Math.atan2(Math.hypot(x / rx, z / rz), v / H), 0, 0] }, (o) => { loft(o, [[-0.4, hole * 1.25, hole * 1.25, IRON], [0.12, hole * 1.25, hole * 1.25, WHITE], [0.12, hole, hole, HOLE], [0.13, 0, 0]], { seg: 12 }); });
  }
};
// a label on the glass, round with the jar, looks to +z. w = half of its angle
const label = (b, rx, rz, y0, y1, w, seg) => { for (const [m, q, c] of [[0, 1.02, GREEN], [0.5, 1.03, CREAM]]) loft(b, [[y0 + m, rx * q, rz * q], [y1 - m, rx * q, rz * q]], { seg, color: c, from: PI / 2 - w + m / rx, to: PI / 2 + w - m / rx }); };

export default {
  id: 'wuerzburg',
  name: { de: 'Streudosen-Arena', en: 'The Spice Shaker' }, hello: { de: 'PFEFFER DRAUF!', en: 'SPICE IT UP!' }, colors: [WHITE, GREEN],
  look: { out: '#2f8f4d', wood: '#f0cb92', area: '#e8632e' },
  mood: 'day', light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Main: meadows, vines in rows, villages with red roofs. The stadium stands on a tablecloth, and the way to it is a wooden spoon
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#7dbb58'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#90c968' : '#6bab4e');
    for (const [q, c] of [[25, '#cfe3b0'], [21, MAIN]]) road(ground, [[-420, -140], [-200, -100], [-38, -77], [60, -79], [150, -60], [260, -10], [420, 120]], q, c);
    field(ground, -67, -59, 77, 69, GREEN); field(ground, -66, -58, 76, 68, WHITE);
    for (let i = 0; i < 17; i++) for (let j = 0; j < 15; j++) if ((i + j) % 2) field(ground, i * 8 - 63, j * 8 - 55, i * 8 - 55, j * 8 - 47, i % 2 ? '#6cc07f' : '#55b06c');
    for (const [m, c] of [[1, '#8f5a2c'], [0, '#dba766']]) { road(ground, [[-170, 0], [-60, 0]], 10 + m * 2, c); disc(ground, -58, 0, 24 + m, 15 + m, c); } disc(ground, -58, 0, 20, 11.5, '#cf9552');
    put(land, { at: [14, 2.3, 57], turn: 0.8, scale: 1.9 }, chilli); for (const [x, z] of [[-22, 56], [-29, 60], [-25, 64], [48, 58], [54, 54]]) land.ball(2, { color: PEPPER, at: [x, 1.7, z] }, 7, 5);
    for (const x of [240, -60, -230]) hill(land, x, -290, { rx: 150, h: 36, color: '#5f9f50', cap: '#79b455' });
    const at = []; for (let i = 0; i < 9; i++) at.push({ at: [44 + i * 13, 0, -108 - (i % 3) * 13 + i * 2], turn: rnd(-0.3, 0.3) }, { at: [140 + (i % 3) * 16, 0, -24 + i * 8], turn: rnd(-0.6, 0) });
    copies(land, at, (b) => gabled(b, { w: 10, h: 7, top: 6, roof: '#b8492f', wall: '#f6ead0', panes: PANE }));
    spread(rnd, 42, [-200, -230, 280, 170], (x, z) => free(x, z, 22) && Math.abs(z + 80) > 34 && Math.hypot(x + 34, z + 122) > 66 && Math.abs(z) > 24 && !(Math.abs(x) < 82 && z < 76 && z > -66) && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 13), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ shell, lamp, glass, pick, size, sign }) {
    const rx = pick(37, 41, 44), rz = pick(23.5, 28, 32), cx = rx - 37, h = pick(13.5, 17, 21), up = pick(7, 8.5, 9.5);
    put([shell, glass], { at: [cx, 0, 0] }, ([b, g]) => { shaker(b, b, g, { rx, rz, h, up, colors: LAYERS, n: 9, seg: 56, hole: pick(1.5, 1.8, 2), rings: [[0, 1], [0.34, 6], [0.66, 12]], full: 0.86 }); label(b, rx, rz, h * 0.2, h * 0.86, 0.42, 12); });
    sign({ at: [cx, h * 0.36, rz * 1.04 + 0.1], turn: 0, w: rx * 0.62, h: h * 0.18, back: GREEN });
    put(shell, { at: [cx, h * 0.62, rz * 1.04], scale: [h * 0.09, h * 0.07, 0.6] }, chilli);
    // the slim shakers around it
    const r = pick(6, 7, 8), z = pick(23.4, 28.3, 33.2), x1 = pick(28, 36, 41), x0 = -28;
    [[x0, -z, HERB, 0.9], [x1, z, RED, 1], [x0, z, CURRY, 0.88], [x1, -z, PEPPER, 0.9], [-4, -z - 0.5, SALT, 1], [19, -z - 0.5, ORANGE, 0.8]].slice(0, size * 2).forEach(([x, zz, c, k]) => {
      const t = pick(24, 32, 40) * k, lid = r * 0.95;
      put([shell, glass], { at: [x, 0, zz], turn: -0.5 }, ([b, g]) => {
        shaker(b, b, g, { rx: r, h: t - lid, up: lid, colors: [c] }); label(b, r, r, t * 0.16, t * 0.48, 0.75, 8);
        put(b, { at: [0, t * 0.32, r * 1.04], scale: [r * 0.1, r * 0.1, r * 0.05] }, c === RED ? chilli : (q) => { for (const [u, v] of [[-2, -1.3], [2, -1.3], [0, 2]]) q.ball(1.9, { color: c === SALT ? '#8fb4d8' : c, at: [u, v, 0], scale: c === HERB ? [0.8, 1.5, 0.6] : [1, 1, 1] }, 9, 6); });
      });
      if (c === RED) for (let i = 0; i < 6; i++) shell.ball(pick(1, 1.3, 1.5) * (1 + i * 0.25), { color: i % 2 ? '#e8563a' : '#f07a55', at: [x + i * i * 0.3, t + 0.6 + i * pick(0.5, 0.4, 0.8), zz - i * 1.2] }, 8, 6);
    });
    // the pepper mill of turned wood
    if (size > 1) put(shell, { at: [pick(0, 41, 48), 0, 0], scale: pick(1, 0.78, 1) }, (b) => {
      loft(b, [[0, 8.4, BROWN], [3, 8.4, WOOD], [5, 7, WOOD], [16, 4.6, WOOD], [25, 5, BROWN], [26, 6.4, WOOD], [30, 6.6, IRON], [31, 6.6, WOOD], [33, 5, WOOD], [37, 7, WOOD], [41, 6.4, WOOD], [44, 3, STEEL], [45.5, 1.6, STEEL], [46.2, 0]].map(([y, q, c]) => [y, q, q, c]), { seg: 20 });
      if (size > 2) { path(b, [[0, 45.8, 0], [-11, 45.8, 3]], 1, IRON); tube(b, [[-11, 45.6, 3], [-11, 47.2, 3]], 0.8, IRON); b.ball(1.7, { color: RED, at: [-11, 47.9, 3] }, 10, 7); }
    });
    // the entrance is a label too, with a door in it
    const w = pick(9.5, 11, 13), H = h + pick(3, 1.5, 1), o = 5.6, plate = (m) => [[m * 0.1 - o, 0], ...arcOf([m * 0.1 - o, 4], [o - m * 0.1, 4], 4.6 - m * 0.1), [o - m * 0.1, 0], [w - m, 0], [w - m, H - m - 2], [w - m - 2, H - m], [m + 2 - w, H - m], [m - w, H - m - 2], [m - w, 0]];
    extrude(shell, plate(0), { axis: 'x', from: -36, to: -41, color: GREEN }); extrude(shell, plate(0.7), { axis: 'x', from: -40, to: -41.3, color: CREAM });
    block(lamp, -38.4, 0, -o - 0.3, -38, 9, o + 0.3, '#ffdc8a');
    put(shell, { at: [-41.5, H / 2 + 5.3, 0], turn: -PI / 2, scale: H * 0.17 - 1.95 }, chilli);
    sign({ at: [-41.5, 10.3, 0], w: w * 1.7, h: 2.4, back: GREEN });
  },

  landmark: {
    name: { de: 'Festung Marienberg', en: 'Marienberg Fortress' }, at: [-34, -122], turn: -0.1,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const rows = [[-0.5, 58, 34], [9, 46, 26], [18, 35, 17], [22, 31, 12]], wall = '#f4e6c8', slate = '#55606f', tile = '#a5482f';
      loft(land, [...rows.map(([y, x, z], i) => [y, x, z, i > 1 ? '#7fb457' : '#8fbf5c']), [22, 0, 0]], { seg: 28 });
      for (let i = 0; i < 27; i++) { const a = 0.15 + i * 0.1095; path(land, rows.slice(0, 3).map(([y, x, z]) => [Math.cos(a) * x, y + 0.6, Math.sin(a) * z]), 1.5, '#3c7d36'); }
      put([land, glow], { at: [0, 21, 0] }, ([b]) => {
        for (const [x, t, h, c] of [[30, 9, 4, STONE], [25, 5, 13, wall]]) block(b, -x, -3, -t, x, h, t, c);
        gableRoof(b, [-25, -5, 25, 5], { y: 13, h: 5, color: tile, ends: wall, rim: tile }); windows(b, [[-22, 5], [22, 5]], { n: 13, rows: 2, y: 5.4, gap: 3.8, w: 1.5, h: 2.2, color: PANE });
        for (const [x, z, r, h, seg] of [[-26, 3, 4.6, 16, 12], [26, 3, 4.6, 16, 12], [10, -5, 3.4, 21, 4]]) { const y = tower(b, { at: [x, z], y: -3, seg, parts: [[h + 2, r, wall], [1, r * 1.12, STONE]] }); dome(b, { at: [x, y, z], r: r * 1.15, h: 4.4, seg: 12, rows: 4, color: slate }); tower(b, { at: [x, z], y: y + 4, seg: 8, parts: [[2, r * 0.36, wall]], roof: { h: 4.5, color: slate } }); windows(b, [[x - r, z + r], [x + r, z + r]], { n: 1, y: h * 0.68, w: 1.6, h: 2.6, color: PANE }); }
        tower(b, { at: [-7, -5], y: -3, seg: 14, parts: [[26, 3.8, wall], [1, 4.3, STONE], [2, 3.2, wall]], roof: { h: 5, color: slate } });
      });
      // the Old Main Bridge with its row of saints
      onWall(land, [[-34, 62], [14, 31]], (b, len) => {
        arcade(b, [[0, -3.5], [len, -3.5]], { n: 6, h: 6, depth: 7, pier: 0.3, spring: 0.25, color: STONE, edge: '#a08a66' });
        for (const q of [-3.3, 3.3]) { block(b, 0, 6, q - 0.3, len, 7.2, q + 0.3, '#c4ac82'); for (let i = 1; i < 6; i++) put(b, { at: [i * len / 6, 7, q], turn: q > 0 ? PI : 0, scale: 5.5 }, (s) => statue(s, { color: '#b9a683', robe: true })); }
      });
    },
  },

  // Steps like layers of spice, seats in white with green sides like the shirt, and a fence of wooden spoons. The corners belong to the shakers
  stands({ tier, pick, size, along, ribbon, solid, free }) {
    const sides = ['left', 'right'], paint = (u, row, side) => (Math.abs(side === 'far' ? u : u - 4.5) > 9 ? GREEN : WHITE), color = [RED, CURRY, '#e9d3a0', HERB, BROWN, ORANGE], o = { run: 1, paint, color, edge: CREAM, corner: false };
    const spoons = (d, y, where) => along(d, 3.1, (u, side, at, turn) => free(u, side, 1.9) && put(solid, { at, turn }, (b) => { b.box(2, 0.16, 0.13, { color: WOOD, at: [-0.35, 0, 0] }); b.ball(0.34, { color: WOOD, at: [0.95, 0, 0], scale: [1.7, 0.8, 0.4] }, 7, 5); for (const x of [-1.2, 0.5]) b.box(0.1, 0.6, 0.1, { color: WOOD, at: [x, -0.35, 0] }); }), { y: y + 0.8, sides: where });
    const all = size > 1 ? 'all' : sides, low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); spoons(0.25, 0.6, all);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); spoons(d + 0.25, y, sides); ribbon(d - 0.14, y - 0.9, 0.8, [GREEN, WHITE, GREEN, RED], { sides, len: 0.9 });
  },

  // The inside of the wide jar: round corners, waves of spice behind the glass, a lid of steel with holes
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(6, 9, 13), low = pick(1.2, 4.9, 5), pts = [[-45, -Z]];
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (s < 0 ? i : 4 - i) * PI / 8; pts.push([X - C + Math.sin(a) * C, s * (Z - C + Math.cos(a) * C)]); } pts.push([-45, Z]);
    r.round(pts, { color: '#cfeaf5', h: H + 3 });
    let way = 0; pts.slice(1).forEach((e, i) => onWall(walls, [pts[i], e], (b, l) => {
      const n = Math.ceil(l / 2.5), y = (k, j) => H * (0.66 - j * 0.15) + Math.sin((way + k * l / n) * 0.45 + j * 0.5) * 0.7;
      [HERB, CREAM, CURRY, RED, BROWN].forEach((c, j) => { for (let k = 0; k < n; k++) { const u = k * l / n, v = u + l / n, z = 0.04 + j * 0.03, low = (q) => (j > 3 ? 0 : y(q, j + 1) - 0.1); extrude(b, [[u, low(k)], [v, low(k + 1)], [v, y(k + 1, j)], [u, y(k, j)]], { from: z, to: z + 0.02, color: c }); } });
      way += l;
    }));
    r.mural({ from: C, to: 2 * Z - C, y0: low, y1: low + pick(6.6, 7.4, 9), frame: GREEN, out: 0.7 });
    // two shakers that shine, paprika and herbs
    r.niche([walls, glow], ([b, g], q) => { const s = pick(2, 2.9, 3.8); shaker(b, g, null, { rx: s, h: s * 3, up: s, colors: [q < 0 ? RED : '#3fae3c'], full: 0.97, seg: 18 }); label(b, s, s, s * 0.7, s * 2, 0.7, 6); put(b, { at: [0, s * 1.35, s * 1.05], scale: s * 0.11 }, chilli); });
    // the lid from below, and light in its holes
    r.ceiling('#bcd8f2', H + 3);
    for (const [q, n] of [[0, 1], [0.38, 7], [0.78, 13]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = 2 + Math.cos(a) * q * 30, z = Math.sin(a) * q * Z; for (const [b, c, k, y] of [[beams, IRON, 2.9, 2.9], [lamps, '#fff3c4', 2.2, 2.8]]) loft(b, [[0, k, k, c], [0, 0, 0]], { seg: 14, at: [x, H + y, z] }); }
  },

  // The fortress above the vines and the bridge. In front a little dragon that ate the chilli
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9ae8', '#e2f5ff'); disk('#fff0a0', 900, 46, 24); for (const x of [70, 790]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 44, q ? 13 : 19);
    for (const x of [120, 930]) disk('#6aab50', x, 250, 300, 85); disk('#86bb58', 540, 262, 330, 140); for (let i = -9; i < 10; i++) poly('#3c7d36', [[540 + i * 17, 140 + i * i * 0.6], [540 + i * 33, 232]], 6);
    box(STONE, 372, 112, 336, 34); box('#fbeed2', 400, 84, 280, 44); poly('#a5482f', [[394, 86], [414, 62], [666, 62], [686, 86]]); for (let i = 0; i < 24; i++) box(PANE, 424 + i % 12 * 20, i < 12 ? 92 : 110, 8, 10);
    for (const [x, y, q] of [[396, 62, 20], [684, 62, 20], [590, 48, 14], [500, 30, 15]]) { box('#fbeed2', x - q, y, q * 2, 128 - y); poly('#55606f', [[x - q - 4, y], [x - q + 3, y - 15], [x - 4, y - 20], [x, y - 32], [x + 4, y - 20], [x + q - 3, y - 15], [x + q + 4, y]]); box(PANE, x - 4, y + 12, 8, 14); }
    box(MAIN, 0, 214, w, 42); box(STONE, 300, 192, 480, 46); for (let i = 0; i < 7; i++) { disk(MAIN, 336 + i * 68, 238, 24, 30); box('#a08a66', 368 + i * 68, 174, 7, 18); disk('#a08a66', 371 + i * 68, 171, 4); }
    disk('#ff8a1f', 62, 92, 54, 19); disk('#ffd23f', 76, 92, 34, 11);
    poly(GREEN, [[208, 196], [250, 224], [272, 200]], 16); poly('#8fd66a', [[196, 150], [286, 84], [262, 176]]); disk(GREEN, 190, 186, 40, 52); disk('#d8f0a0', 178, 192, 24, 38); disk(GREEN, 168, 92, 36, 34); disk(GREEN, 134, 102, 30, 17); disk(WHITE, 154, 78, 10); disk(HOLE, 151, 79, 5);
    for (const x of [172, 194]) { poly(CREAM, [[x - 7, 66], [x + 9, 40], [x + 9, 72]]); disk(GREEN, x - 2, 236, 16, 10); } poly(GREEN, [[186, 158], [146, 156]], 14); poly(RED, [[146, 150], [120, 160], [98, 150]], 15); poly(GREEN, [[146, 150], [154, 138]], 6);
  },
};
