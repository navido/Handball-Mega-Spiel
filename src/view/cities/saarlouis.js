// Saarlouis: the Schwenkgrill. The building IS a schwenker, the swinging grill of the Saarland: three long steel legs meet high above the roof,
// a chain hangs from their top and holds a round grate with sausages, corn and peppers over a bowl of glowing coal. The bowl is the hall.
// A taller tripod, a wider grate and more food for every size. Inside one stands in the bowl and looks up through the grate, and two small schwenkers cook in the corners.
import { arcade, beam, blob, block, brush, copies, disc, extrude, gabled, hill, loft, path, post, put, ringOf, road, sidesOf, smoke, spread, starOf, tent, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#f0442e', BLUE = '#2450c8', WHITE = '#ffffff', STEEL = '#454e60', DARK = '#2b303d', SILVER = '#c9d1de', EMBER = '#ff7a1c', GOLD = '#ffc23c', GREEN = '#5fa04e', LAWN = '#7ab55c', STONE = '#dcc394', SHADE = '#a98c62', BROWN = '#dc6238', CORN = '#ffd23e', LEAF = '#4fae48', NIGHT = '#33406e';

// a chain of links from p to q, s = width of a link
const chain = (b, p, q, s) => {
  const d = q.map((v, i) => v - p[i]), len = Math.hypot(...d), n = Math.round(len / s / 1.35), k = d.map((v) => v / len), m = Math.hypot(k[0], k[1]), u = [k[1] / m, -k[0] / m, 0], v = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]];
  for (let i = 0; i < n; i++) path(b, [[-0.85, 0], [-0.5, 0.5], [0.5, 0.5], [0.85, 0], [0.5, -0.5], [-0.5, -0.5]].map(([a, e]) => p.map((c, j) => c + k[j] * ((i + 0.5) * len / n + a * s) + (i % 2 ? u : v)[j] * e * s)), s * 0.24, SILVER, true);
};
// what lies on the grate, about 12 metres long: 0 = sausage, 1 = corn cob, 2 to 4 = red, yellow and green pepper, 5 = a ring of Lyoner
const food = (b, kind) => {
  if (kind > 4) { tube(b, Array.from({ length: 15 }, (_, i) => [Math.cos(i * 0.42 + 0.2) * 5.6, 1.9, Math.sin(i * 0.42 + 0.2) * 5.6]), 1.9, '#d8563a', { seg: 9 }); for (const s of [-0.4, 0.4]) post(b, 5.5, 1.5, s * 2, 0.9, 1.9, GOLD); } else if (kind > 1) {
    blob(b, [0, 2.9, 0], [3.1, 3, 3.1], [RED, CORN, LEAF][kind - 2], { e: 2.7, seg: 12, rows: 8, taper: -0.2 }); tube(b, [[0, 5.3, 0], [0.2, 6.6, 0], [1, 7.3, 0]], 0.5, '#2f7a3a', { seg: 6 });
  } else {
    const n = kind ? 9 : 6; tube(b, Array.from({ length: n + 1 }, (_, i) => { const t = i / n - 0.5; return [t * 12, 2, kind ? 0 : t * t * 9 - 1]; }), Array.from({ length: n + 1 }, (_, i) => 2.1 * (1 - Math.abs(i / n * 2 - 1) ** 5 * 0.6)), kind ? [CORN, '#f2a91e'] : BROWN, { seg: 9 });
    if (kind) for (const a of [0.5, 2.6, 4.7]) blob(b, [-5.6, 2 + Math.sin(a) * 1.3, Math.cos(a) * 1.3], [4, 0.6, 1.4], LEAF, { seg: 7, rows: 5 }); else for (const x of [-3, 0, 3]) b.box(0.7, 0.5, 3.1, { color: '#4a1c16', at: [x, 3.85, x * x / 16 - 1], rot: [0, 0.4, 0] });
  }
};
// the schwenker without its bowl. Feet at (fx, 0) and (-fx / 2, +-fz) on blocks of the height y0, top of the legs at up, grate at g with the radius r. list = [kind, x, z, turn]
const grill = (b, { fx, fz, y0, up, g, r, t = 1, f = 1, list }) => {
  for (const [x, z] of [[fx, 0], [-fx / 2, -fz], [-fx / 2, fz]]) { post(b, x, -0.1, z, t * 2.3, y0, RED, t * 1.8, 10); tube(b, [0, 0.14, 0.2, 0.74, 0.8, 1.05].map((k) => [x * (1 - k), y0 - 0.3 + (up - y0) * k, z * (1 - k)]), t, [STEEL, SILVER, STEEL, SILVER, STEEL], { seg: 8 }); }
  b.ball(t * 2, { color: RED, at: [0, up - 1, 0] }, 10, 7);
  put(b, { at: [0, up - 2, 0], rot: [0.1, 0, 0.05] }, () => {
    const y = g - up + 2, m = y * 0.36, edge = ringOf(28, { rx: r }).map(([x, z]) => [x, y, z]); chain(b, [0, 0, 0], [0, m, 0], t * 1.9); b.ball(t * 1.4, { color: STEEL, at: [0, m, 0] }, 8, 6);
    tube(b, [...edge, edge[0]], t * 0.75, SILVER, { seg: 7 }); for (let x = -r + r / 7; x < r - 1; x += r / 7) { const e = Math.sqrt(r * r - x * x); beam(b, [x, y, -e], [x, y, e], t * 0.5, SILVER); }
    for (const a of [1, 3, 5]) chain(b, [0, m, 0], [Math.cos(a * PI / 3) * r, y, Math.sin(a * PI / 3) * r], t * 1.7);
    for (const [kind, x, z, turn] of list) put(b, { at: [x * r, y + t * 0.3, z * r], turn, scale: f }, () => food(b, kind));
  });
};
// glowing coal with flames in an oval bowl, top = its height in the middle
const coals = (b, l, rx, rz, y, top, n, s) => {
  loft(l, [[y, rx, rz, '#ff5a14'], [y + (top - y) * 0.7, rx * 0.6, rz * 0.6, EMBER], [top, 0, 0]], { seg: 24 });
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.5) / n) * 0.95, a = i * 2.4, at = [Math.cos(a) * rx * q, y + (top - y) * (1 - q * q) * 0.9, Math.sin(a) * rz * q]; (i % 3 ? b : l).ball(s * (1 + i % 4 * 0.15), { color: i % 3 ? i % 2 ? '#5b3a40' : DARK : i % 2 ? GOLD : '#ff9a2e', at, rot: [i, i, 0] }, 6, 4);
    if (i % 6 === 2) loft(l, [[0, s, s, '#ff4a14'], [s * 1.2, s * 0.9, s * 0.9, EMBER], [s * 3.6, 0, 0]], { seg: 6, at });
  }
};
// food in a circle on the grate, the first piece lies at the long side, the second one over the door
const around = (kinds) => kinds.map((k, i) => { const a = (0.5 + i * 2 / kinds.length) * PI; return [k, Math.cos(a) * 0.72, Math.sin(a) * 0.72, -a - PI / 2]; });
const SMALL = { fx: 16, fz: 14, y0: 1, up: 42, g: 21, r: 11, t: 0.9 };

export default {
  id: 'saarlouis',
  name: { de: 'Schwenkgrill', en: 'The Swing Grill' }, hello: { de: 'UNN? GUDD?', en: 'TIME TO GRILL!' }, colors: [RED, BLUE],
  look: { out: '#2c4cac', wood: '#efc58c', area: '#e8582f' },
  mood: { like: 'dusk', top: '#3a4fc0', low: '#a9a4ee', light: '#ffdcb8', power: 1.1, land: '#eee6f2', mist: ['#ffc896', 0.004, 7, 0.0005] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Saar in the evening: the river makes a bend, villages with lit windows, and tables for a garden party
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#8cc468' : GREEN);
    const saar = Array.from({ length: 15 }, (_, i) => [-190 + i * 34, -70 - Math.sin(i * 0.62) * 22]); road(ground, saar, 24, '#a9c878'); road(ground, saar, 17, '#2f8fd8');
    road(ground, [[-170, 0], [-40, 0]], 15, '#e0bd94');
    for (const [x, h] of [[230, 34], [40, 24], [-150, 30]]) hill(land, x, -300, { rx: 150, h, color: '#5a9450' });
    const at = []; for (let i = 0; i < 9; i++) at.push({ at: [-180 + i * 14, 0, -118 - (i % 3) * 13], turn: rnd(-0.3, 0.3) }, { at: [172 + (i % 3) * 17, 0, -8 - i * 6], turn: rnd(-0.6, -0.2) });
    copies(land, at, (b) => gabled(b, { w: 10, h: 6, panes: GOLD }));
    for (let i = 0; i < 8; i++) put(land, { at: [-22 + i % 4 * 24, 0, 62 + (i >> 2) * 17], turn: 0.2 }, (b) => { block(b, -5, 1.9, -1.2, 5, 2.3, 1.2, '#e0a050'); for (const z of [-2.3, 2.3]) block(b, -5, 0, z - 0.4, 5, 1.1, z + 0.4, '#b87438'); post(b, 0, 0, 0, 0.2, 7, WHITE); tent(b, { at: [0, 6, 0], r: 5, h: 2.4, seg: 8, colors: [i % 2 ? RED : BLUE, WHITE], sag: 0, skirt: 0.5 }); });
    spread(rnd, 44, [-190, -210, 280, 170], (x, z) => free(x, z, 14) && Math.hypot(x - 86, z + 130) > 76 && Math.abs(z + 70) > 40 && Math.abs(z) > 12 && !(z > 48 && z < 92 && x > -40 && x < 75) && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 13), (x, z) => tree(land, x, z, rnd(1.3, 2.2), [GREEN, '#4f9148']));
  },

  house({ ground, shell, lamp, air, pick, size, sign }) {
    const rx = pick(33, 37.5, 42), rz = pick(24.5, 30, 35.5), cx = rx - 37, h = pick(8.5, 10.5, 13), round = (b, rows) => loft(b, rows.map(([y, k, c]) => [y, rx * k, rz * k, c]), { seg: 48, at: [cx, 0, 0] });
    disc(ground, cx, 0, rx + 15, rz + 13, '#c79a80'); disc(ground, cx, 0, rx + 11, rz + 9, '#8d6f78'); disc(ground, cx, 0, rx + 5, rz + 4, '#ffa04a');
    // the bowl of dark steel with glowing slots
    round(shell, [[0, 0.96, DARK], [1.6, 1, STEEL], [h - 2.4, 1, SILVER], [h - 2.2, 1.03, RED], [h - 0.6, 1.03, SILVER], [h, 1.05, SILVER], [h, 0.95, DARK], [h - 1.6, 0.93]]);
    sidesOf(ringOf(pick(24, 28, 32), { x: cx, rx, rz })).forEach((w, i) => windows(lamp, w, { n: 1, rows: size + 1, y: 2.4, gap: 2, w: 5.4, h: 0.9, off: 0.2, color: (_, k) => ((i + k) % 2 ? GOLD : EMBER), frame: [shell, DARK] }));
    put([shell, lamp], { at: [cx, 0, 0] }, ([b, l]) => {
      coals(b, l, rx * 0.94, rz * 0.94, h - 1.4, h + 1, pick(80, 100, 120), 1.7);
      grill(b, { fx: pick(42, 45, 48.5), fz: pick(28.5, 34, 40), y0: pick(2, 2.5, 3), up: pick(28, 35.5, 43), g: pick(14.5, 19, 23), r: pick(16.5, 19.5, 22), t: pick(0.95, 1.1, 1.3), f: pick([2.3, 1.6, 1.6], 1.1, 1.2),
        list: (size < 2 ? [[0, 0, 0.3, 0.1], [1, 0.05, -0.42, 0.2]] : around(pick(0, [0, 0, 1, 2, 0, 3], [0, 0, 1, 2, 3, 0, 4]))).concat(size > 2 ? [[5, 0, 0, 2], [4, 0, 0, 0]] : []) });
      smoke(air, 3, pick(17, 22, 30), 0, { h: 10, r: 3.6, drift: 14, color: '#ffe6de' });
    });
    // the door is the ash flap of the bowl
    const w = pick(9, 10.5, 12), y = pick(8.8, 9.7, 11), o = 5.6;
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h: y, depth: 5, pier: 1 - o / w, spring: 0.3, color: STEEL, edge: EMBER, pane: [lamp, '#ffd27a'] });
    block(shell, -42.6, y, -w - 0.6, -34, y + 0.8, w + 0.6, SILVER); sign({ at: [-42.6, y + 2.5, 0], w: w * 1.7, h: 3.2, back: RED });
    // a bottle of ketchup and one of mustard
    if (size > 1) for (const s of size > 2 ? [-1, 1] : [1]) { const c = s > 0 ? RED : CORN, k = pick(1, 1, 1.2); loft(shell, [[0, 4, c], [1, 4.8, c], [4, 5, WHITE], [10, 5, c], [13, 4.4, c], [15, 2.8, WHITE], [16.6, 2.8, c], [16.6, 1.4, c], [21, 0.5, c], [21, 0]].map(([v, q, e]) => [v * k, q * k, q * k, e]), { seg: 18, at: [s > 0 ? pick(0, 41, 48) : -36, 0, s * pick(0, 27, 31)] }); }
  },

  landmark: {
    name: { de: 'Deutsches Tor', en: 'German Gate' }, at: [88, -132], turn: -0.3, scale: 1.2,
    build({ land, rnd }) { // the old gate of the star-shaped fortress, it looks to +z
      for (const [r, y, c] of [[58, 5, LAWN], [48, 9, GREEN]]) { extrude(land, starOf(6, r, r * 0.76), { axis: 'y', from: y - 5.5, to: y, color: c, edge: SHADE }); extrude(land, starOf(6, r + 0.7, r * 0.76 + 0.7), { axis: 'y', from: y - 0.9, to: y - 0.1, color: c, edge: STONE }); }
      put(land, { at: [0, 9, 8] }, (b) => {
        block(b, -36, 0, -14, 36, 15, 0, STONE); block(b, -8.5, 0, -14, 8.5, 21, 1, STONE); block(b, -7, 0, -9, 7, 0.2, 52, '#e0bd94');
        for (const s of [-1, 1]) { arcade(b, s < 0 ? [[-36, 0], [-9, 0]] : [[9, 0], [36, 0]], { n: 4, h: 13, depth: 1.4, pier: 0.36, spring: 0.35, color: STONE, edge: SHADE, pane: [b, NIGHT] }); block(b, Math.min(s * 8, s * 37), 13, -15, Math.max(s * 8, s * 37), 14.3, 2.2, '#f0deb4'); block(b, Math.min(s * 8, s * 36.5), 14.3, -14.5, Math.max(s * 8, s * 36.5), 16.5, 1.4, GREEN); }
        arcade(b, [[-9, 1], [9, 1]], { n: 1, h: 18, depth: 2, pier: 0.34, spring: 0.4, color: '#e8d2a4', edge: SHADE, pane: [b, NIGHT] }); block(b, -10, 18, -15, 10, 19.5, 4, '#f0deb4'); block(b, -9, 19.5, -14, 9, 23, 3, STONE); block(b, -10, 23, -15, 10, 24.2, 4, '#f0deb4'); block(b, -9, 24.2, -14, 9, 25.6, 3, GREEN);
        for (const x of [-31, -23, -15, 15, 23, 31]) tree(b, x, -8, rnd(0.9, 1.2), [GREEN, '#4f9148'], '#7a5236', 16);
      });
    },
  },

  // Seats in halves of tomato and royal blue like the shirt, a line of ember on every step. The corners belong to two small schwenkers
  stands({ tier, pick, size, rail, ribbon, solid, glow, niche }) {
    const sides = ['left', 'right'], paint = (u, row, side) => ((side === 'far' ? u : u - 4.5) < 0 === (side !== 'right') ? RED : BLUE), o = { run: 1, paint, color: ['#7d879a', '#8c96a8'], edge: '#ffa03c', corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides });
    niche([solid, glow], ([b, l]) => put([b, l], { turn: PI / 2 }, () => {
      loft(b, [[0, 7, 7, DARK], [5, 12, 12, STEEL], [11, 13, 13, RED], [13, 13, 13, SILVER], [13, 11, 11, DARK], [12, 11, 11]], { seg: 16 }); loft(l, [[6, 12.4, 12.4, EMBER], [9.5, 13, 13]], { seg: 16 }); coals(b, l, 11.5, 11.5, 12, 14, 16, 1.5);
      grill(b, { ...SMALL, list: [[0, -0.3, 0, 1.4], [3, 0.5, -0.2, 0]] });
    }), { scale: pick(0.2, 0.25, 0.33) });
    if (size < 2) put([solid, glow], { at: [28.2, 0, 0] }, ([b, l]) => coals(b, l, 2.4, 9, 0.5, 0.9, 40, 0.45)); // a bed of coal behind the goal
    if (size < 3) return;
    tier({ ...o, at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, float: 1 });
    rail(low.d + 0.6, low.y + 3.7, SILVER, { sides, t: 0.16 }); ribbon(low.d + 0.56, low.y + 1.6, 1.2, [EMBER, GOLD, EMBER, RED], { sides, len: 0.9 });
  },

  // Inside the bowl: walls of steel with glowing slots, above them the grate with the sausages from below, and bars of light between its bars
  room(r) {
    const { pick, X, Z, H, glow, walls, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), p = r.cut(C, { color: '#98a2b8' });
    r.band(H - 0.8, 1.6, RED); r.band(H - 1.8, 0.3, SILVER); r.mural({ from: C + 2, to: 2 * Z - C - 2, y0: low, y1: low + pick(6.6, 7.4, 9), frame: SILVER, out: 0.5 });
    for (const [w, n] of [[[p[0], p[1]], 13], [[p[1], p[2]], pick(1, 3, 4)], [[p[3], p[4]], pick(1, 3, 4)], [[p[4], p[5]], 13]]) windows(glow, w, { n, y: pick(5, 6, 10.5), w: 1.7, h: H - pick(8, 9, 13.5), round: true, color: (i) => (i % 2 ? GOLD : EMBER), frame: [walls, DARK] });
    // the grate
    const R = Z - 2, edge = (k, y) => ringOf(28, { x: 4, rx: R * 1.25 * k, rz: R * k }).map(([x, z]) => [x, y, z]);
    path(beams, edge(1, H + 0.3), 0.9, SILVER, true); path(beams, edge(0.97, H + 0.3).map(([x, y, z]) => [x, y + 3, z]), 0.3, EMBER, true);
    for (let i = -6; i < 7; i++) { const z = i / 7 * R, e = Math.sqrt(1 - i * i / 49) * R * 1.25; beam(beams, [4 - e, H + 0.3, z], [4 + e, H + 0.3, z], 0.55, SILVER); if (i % 2) lamps.box(e * 1.8, 0.15, 0.7, { color: '#ffe0a0', at: [4, H - 0.3, z + R / 14] }); }
    for (const [k, x, z, t] of [[0, -6, 0.4, 0.3], [0, 12, -0.45, -0.4], [1, 14, 0.4, 0.5], [0, -3, -0.35, 2.8]]) put(beams, { at: [x, H + 0.6, z * R], turn: t, scale: 0.9 }, (b) => food(b, k));
    r.ceiling('#4450a8', H + 6); r.shell(() => 6, { color: '#4450a8', end: '#5b4a78' });
  },

  // A garden party in front of the gate, behind it the bend of the Saar
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a6fd0', '#ffd0a0'); disk('#fff0b0', 850, 62, 28); for (const x of [120, 330, 690, 960]) for (const q of [-26, 0, 26]) disk('#ffeede', x + q, 46, q ? 12 : 19);
    disk('#5a9450', 180, 200, 330, 74); disk('#68a65a', 860, 204, 340, 80); box(LAWN, 0, 172, w, 90);
    poly('#2f8fd8', [[0, 182], [150, 170], [270, 184], [200, 202], [60, 208]], 15); poly('#2f8fd8', [[w, 178], [880, 170], [760, 184], [840, 200], [w, 204]], 15);
    box(STONE, 322, 104, 380, 84); box(GREEN, 318, 92, 388, 14); box('#f0deb4', 316, 104, 392, 7); for (let i = 0; i < 8; i++) { const x = 352 + i * 34 + (i > 3 ? 82 : 0); disk(NIGHT, x, 146, 12, 14); box(NIGHT, x - 12, 146, 24, 42); }
    box('#e8d2a4', 462, 70, 100, 118); box('#f0deb4', 454, 62, 116, 10); box(GREEN, 460, 52, 104, 10); disk(NIGHT, 512, 134, 29, 32); box(NIGHT, 483, 134, 58, 54); poly('#e0bd94', [[484, 188], [540, 188], [590, h], [434, h]]);
    for (let i = 0; i < 26; i++) { const x = i * 41, y = 12 + Math.abs(i % 13 - 6) * -3 + 20; poly([RED, WHITE, BLUE][i % 3], [[x, y], [x + 32, y], [x + 16, y + 26]]); }
    for (const x of [230, 794]) { for (const q of [-44, 0, 44]) poly(DARK, [[x + q, 246], [x, 118]], 5); poly(SILVER, [[x, 124], [x - 30, 186], [x + 30, 186], [x, 124]], 3); disk(EMBER, x, 226, 38, 11); box(STEEL, x - 38, 226, 76, 14); box(SILVER, x - 34, 185, 68, 5); for (const q of [-17, 15]) disk(BROWN, x + q, 180, 14, 6); }
    ['#f2c49a', '#8a5432', '#f6d2ae', '#c98a58', '#5e3a26', '#f2c49a', '#a86a42', '#f6d2ae'].forEach((c, i) => {
      const x = [48, 112, 172, 300, 716, 866, 926, 986][i], y = 190 + i % 2 * 8; box([RED, BLUE, WHITE, GOLD][i % 4], x - 17, y + 18, 34, 60); disk(['#4a2c1c', '#241a18', '#e0a840'][i % 3], x, y - 5, 21, 20); disk(c, x, y, 18); for (const q of [-7, 7]) disk(DARK, x + q, y - 2, 2.6); poly(DARK, [[x - 7, y + 7], [x, y + 10], [x + 7, y + 7]], 2.5);
    });
  },
};
