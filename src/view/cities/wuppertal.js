// Wuppertal: the Schafwolke. The suspension railway hangs over the river Wupper, and a sheep as big as a hall hangs from a rail like one of its cars.
// A short lamb on two pairs of legs of green steel, then a longer sheep with a station, then a giant with its own lamb behind.
// Inside it is a railway car of wool: round clouds along the walls, windows, a green rail under the roof, and a small sheep that hangs in both corners.
import { beam, blob, block, brush, arcade, copies, cutOf, disc, extrude, gabled, hipRoof, loft, path, put, road, spread, tree, tube, wheel, windows } from '../kit/parts.js';

const PI = Math.PI, WHITE = '#ffffff', WOOL = [WHITE, '#f1f5fb', '#fffaf0'], SHADE = '#cfdcea', BLUE = '#1593c6', NAVY = '#14506e', GREEN = '#2f9470', DARK = '#1c6650', SKIN = '#f2b48c', PALE = '#ffdfc6', INK = '#2a2530', PINK = '#f0788a', LIT = '#ffe9a0', HOOF = '#4a3a3c';
const RED = '#c0302c', CREAM = '#fff0cc', LAWN = '#74b457', POOL = '#3c96c4', STONE = '#b8ab98';

// Steel: two bars through the points, s = half the way between them, and a zigzag of n pieces
const truss = (b, pts, s, t, n, c = GREEN) => {
  const at = (p, q) => p.map((v, a) => v + s[a] * q);
  for (const q of [-1, 1]) path(b, pts.map((p) => at(p, q)), t, c);
  pts.slice(1).forEach((p, i) => { const on = (f, q) => at(p.map((v, a) => pts[i][a] + (v - pts[i][a]) * f), q); for (let k = 0; k < n; k++) { const q = k % 2 ? 1 : -1; beam(b, on(k / n, q), on((k + 1) / n, -q), t * 0.55, DARK); } });
};
// A body of wool, long along z, its middle at the origin: half sizes, r = size of the balls, n rings of m balls
const wool = (b, [w, h, l], r, n, m, seg = 8) => {
  blob(b, [0, 0, 0], [w - r * 0.5, h - r * 0.5, l - r * 0.5], SHADE, { e: 3, seg: 14, rows: 8 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n * 2 - 1, f = (1 - Math.abs(t) ** 3) ** (1 / 3);
    for (let k = 0; k < m; k++) { const a = (k + i % 2 / 2) / m * PI * 2, y = Math.cos(a), q = (1 - Math.abs(y) ** 3) ** (1 / 3); b.ball(r * (1 + (i * 7 + k * 5) % 4 * 0.06), { color: y < -0.35 ? SHADE : WOOL[(i + k * 2) % 3], at: [Math.sign(Math.sin(a)) * q * (w * f - r * 0.75), y * (h * f - r * 0.75), t * (l - r * 0.6)] }, seg, seg - 2); }
  }
};
// The head, 2 units high, looks to +z
const head = (b, s = 16) => {
  const o = { seg: s, rows: s * 0.6 | 0 };
  blob(b, [0, 0, 0.3], [0.8, 1, 0.75], SKIN, { ...o, taper: -0.16 }); blob(b, [0, -0.5, 0.82], [0.56, 0.42, 0.5], PALE, o); blob(b, [0, -0.28, 1.28], [0.2, 0.13, 0.1], PINK, o);
  tube(b, [[-0.32, -0.46, 1.23], [-0.17, -0.6, 1.3], [0, -0.64, 1.31], [0.17, -0.6, 1.3], [0.32, -0.46, 1.23]], 0.04, INK, { seg: 4 });
  for (const q of [-1, 1]) {
    blob(b, [q * 0.36, 0.26, 0.9], [0.24, 0.3, 0.16], WHITE, o); blob(b, [q * 0.33, 0.24, 1.02], [0.15, 0.2, 0.09], INK, o); blob(b, [q * 0.33 + 0.06, 0.33, 1.1], 0.055, WHITE, { seg: 6, rows: 4 });
    blob(b, [q * 1.2, 0.18, 0.15], [0.56, 0.24, 0.3], BLUE, { ...o, rot: [0, 0, q * -0.4] }); blob(b, [q * 1.22, 0.16, 0.34], [0.38, 0.13, 0.16], PINK, { ...o, rot: [0, 0, q * -0.4] });
  }
  for (const [x, y, z, r] of [[0, 1, 0.45, 0.5], [-0.5, 0.9, 0.3, 0.44], [0.5, 0.9, 0.3, 0.44], [0, 1.15, -0.1, 0.5], [-0.8, 0.5, -0.2, 0.42], [0.8, 0.5, -0.2, 0.42]]) b.ball(r, { color: WHITE, at: [x, y, z] }, s * 0.6 | 0, 6);
};
const leg = (b, at, r, l) => { const [x, y, z] = at; tube(b, [at, [x, y - l, z]], r, SKIN); tube(b, [[x, y - l, z], [x, y - l - r * 1.1, z]], r * 1.12, HOOF); };
// A lamb that hangs, about 3 units long, looks to +z
const lamb = (b) => { wool(b, [0.95, 0.85, 1.25], 0.42, 5, 7, 6); put(b, { at: [0, 0.4, 1.3], scale: 0.62 }, (q) => head(q, 10)); for (const x of [-0.5, 0.5]) for (const z of [-0.7, 0.6]) leg(b, [x, -0.6, z], 0.16, 0.55); };
// Wheels on the rail at the height y, and the yoke that carries what hangs below it at y1
const yoke = (b, x, y, y1, r, w) => { for (const q of [-1, 1]) { put(b, { at: [x, y + r, q * 0.9] }, (c) => { wheel(c, { r, n: 6, t: r * 0.28, color: NAVY, hub: CREAM }); }); tube(b, [[x, y + r, q * 1], [x, y + r, q * w], [x, y - 1, q * w * 1.15], [x, y1, q * w * 0.8]], r * 0.2, DARK, { seg: 6 }); } };

export default {
  id: 'wuppertal',
  name: { de: 'Schafwolke', en: 'Sheep Cloud' }, hello: { de: 'MÄH-HALLO!', en: 'BAA-HELLO!' }, colors: [BLUE, WHITE],
  look: { out: '#1379a4', wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'grey', top: '#3f6a9c', low: '#a9c2d8', mist: ['#ccd6de', 0.004, 8, 0.0008] }, light: 'soft', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 42), z: pick(21, 25, 31), h: pick(13.5, 15, 18) }),

  // The narrow valley of the Wupper: the river runs below the railway, makes a bend and comes back below the sheep. Houses climb up the hills
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86bd5e'); for (let i = 0; i < 18; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#95c96a' : LAWN);
    for (const [m, c] of [[7, STONE], [0, POOL]]) { road(ground, [[-420, -150], [60, -150], [140, -138], [178, -80], [150, -10], [90, 10], [0, 10], [-16, 40], [-50, 66], [-420, 110]], 24 + m, c); }
    road(ground, [[-170, 0], [-40, 0]], 15, '#e6d6b0');
    for (const [x, z, R, h] of [[-120, -300, 190, 44], [130, -310, 210, 56], [330, -150, 130, 40]]) {
      loft(land, [[-0.5, R, R * 0.6, '#6aa957'], [h, R * 0.35, R * 0.2, '#4f9350'], [h * 1.12, 0, 0]], { seg: 24, at: [x, 0, z] });
      const at = []; for (let i = 0; i < 26; i++) { const f = 0.9 - (i % 3) * 0.17, a = 0.25 + (i + (i % 3) * 0.3) / 26 * 2.7; at.push({ at: [x + Math.cos(a) * R * f, h * (1 - f) / 0.65 - 2, z + Math.sin(a) * R * 0.6 * f], turn: PI / 2 - a }); }
      [[CREAM, '#a8483c'], ['#4b5766', '#39424e'], ['#f0c890', '#5a6470']].forEach(([wall, roof], k) => copies(land, at.filter((_, i) => i % 3 === k), (b) => gabled(b, { w: 11, h: 11, d: 10, top: 6, wall, roof, panes: k === 1 ? WHITE : '#4a5a74' })));
    }
    spread(rnd, 44, [-190, -180, 270, 170], (x, z) => free(x, z, 18) && !(z > -190 && z < -110) && !(x > 110 && z < 40) && !(z > -10 && z < 35 && x > 0) && !(z > 20 && z < 130 && x < 20), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52', '#58a24c']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    // half width, half height and middle of the body, its end, the lower edge of the rail, size of the wheels and of the head
    const W = pick(23, 27, 32), h = pick(7.6, 9.4, 11.6), y = pick(12, 14.8, 17.6), x1 = pick(24, 37, 37), rail = pick(20, 24.6, 30), r = pick(1.8, 2.1, 2.5), S = pick(5.6, 7, 8.8), g = pick(1, 1.2, 1.5), foot = pick(28.6, 34.4, 40.6), end = pick(28, 44, 56), mid = (x1 - 35) / 2;
    // the river below the sheep, and a dark quay that carries the court
    extrude(ground, cutOf(-35, x1 + 4, W + 3, 9), { axis: 'y', to: 0, color: STONE }); extrude(ground, cutOf(-32, x1 + 1, W, 8), { axis: 'y', to: 0, color: '#2f86b4' });
    extrude(shell, cutOf(-27, x1 - 7, W - pick(7, 8, 10), 8), { axis: 'y', from: 0, to: y - h + 3.5, color: '#14384a' });
    put(shell, { at: [mid, y, 0], turn: -PI / 2 }, (b) => wool(b, [W, h, (x1 + 35) / 2], pick(4.6, 5.2, 6), pick(7, 9, 10), pick(12, 13, 14), 9));
    for (const q of [-1, 1]) {
      // the car: a band of windows in the wool
      put(shell, { at: [0, y - 0.5, 0] }, (b) => extrude(b, cutOf(-21, x1 - 8, pick(2.7, 3.1, 3.7), 1.5), { from: q * (W - 4), to: q * (W + 1.8), color: BLUE, edge: WHITE }));
      const wall = [-20, x1 - 9].map((x) => [x, q * (W + 1.8)]); if (q < 0) wall.reverse();
      windows(lamp, wall, { n: pick(7, 10, 10), y: y - pick(1.7, 2, 2.3), w: pick(3.4, 3.2, 3.4), h: pick(2.6, 3.1, 3.8), color: LIT, frame: [shell, WHITE] });
      // thick wool over the windows, and short legs that dangle high above the water
      for (let i = 0, n = pick(7, 10, 9); i < n; i++) shell.ball(pick(3, 3.5, 4.2) * (1 + i * 3 % 4 * 0.06), { color: WOOL[i % 3], at: [-19 + i * (x1 + 9) / (n - 1), y + pick(4.7, 5.6, 6.8) + i % 2 * 0.5, q * (W - 0.4)] }, 9, 7);
      const k = pick(1.5, 1.8, 2.2); for (const x of [-30, x1 - 9]) leg(shell, [x, y - h * 0.5, q * (x < 0 ? pick(13, 15.5, 19) : W - 4)], k, h * 0.5 + 1.6 - k * 1.1);
    }
    // the legs of green steel, the rail on top of them and the wheels
    for (let i = 0, n = pick(2, 3, 3); i < n; i++) { const x = -19 + i * (end + 15) / (n - 1); for (const q of [-1, 1]) truss(shell, [[x, 0, q * foot], [x, rail * 0.78, q * (foot - 3)], [x, rail + g, q * 1.6]], [g, 0, 0], g * 0.72, 5); }
    truss(shell, [[-36, rail + g, 0], [end, rail + g, 0]], [0, g, 0], g * 1.1, 8 * size); const top = rail + g * 2.5;
    for (let i = 0; i < 4; i++) yoke(shell, mid + (i - 1.5) * pick(11, 15, 15), top, y + h - 1.5, r, pick(3, 3.5, 4.2));
    put(shell, { at: [-36.5, y + h * pick(0.44, 0.44, 0.46), 0], turn: 0.45 - PI / 2, scale: S }, (b) => head(b, 20));
    if (size > 2) { put(shell, { at: [48.5, 18.5, 1], scale: 5 }, lamb); yoke(shell, 48.5, top, 21, r, 3); }
    // the station: a stair along the long side and a platform with a roof
    if (size > 1) {
      const z = W + 2, e = z + 4, top = y - 3.4; for (let i = 0; i < 8; i++) block(shell, i * 1.5 - 17, 0, z, i * 1.5 - 15.5, (i + 1) * top / 8, e, i % 2 ? STONE : '#d8cfc0');
      block(shell, -5, top - 0.9, z, 11, top, e, GREEN); for (const x of [-4.4, 3, 10.4]) block(shell, x - 0.4, 0, e - 0.9, x + 0.4, top + 6, e + 0.1, DARK); hipRoof(shell, [-6, z - 1, 12, e], { y: top + 6, h: 2.4, color: RED });
    }
    // the gate of the station
    const w = pick(6.8, 7.6, 8.8), d = pick(5.4, 6.6, 8); arcade(shell, [[-34, -w], [-34, w]], { n: 1, h: d, depth: 6, pier: 0.2, color: GREEN, edge: DARK, pane: [lamp, LIT] }); block(shell, -40.6, d, -w - 0.5, -34, d + 0.5, w + 0.5, WHITE);
    sign({ at: [-41, d + pick(1.7, 1.9, 2.1), 0], w: w * 1.8, h: pick(2.2, 2.5, 2.9), back: BLUE });
  },

  landmark: {
    name: { de: 'Schwebebahn', en: 'Suspension Railway' }, at: [84, -148], turn: 0.1, scale: 1.2,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      for (const x of [-54, -29, 25, 54]) { for (const q of [-1, 1]) { truss(land, [[x, 0, q * 19], [x, 31, q * 5]], [1.6, 0, 0], 1.2, 6); block(land, x - 3, 0, q * 19 - 2.5, x + 3, 1.6, q * 19 + 2.5, STONE); } beam(land, [x, 30.4, -6], [x, 30.4, 6], 1.9, GREEN); beam(land, [x, 37, -5], [x, 37, 5], 1.4, GREEN); }
      for (const q of [-1, 1]) { truss(land, [[-58, 34, q * 4.4], [58, 34, q * 4.4]], [0, 3, 0], 1.1, 24); block(land, -58, 31, q * 6 - 0.5, 58, 32, q * 6 + 0.5, DARK); }
      // the old car in red and cream, it hangs from one side
      for (const s of [-1, 1]) put([land, glow], { at: [s * 11.4 - 2, 14, 6] }, ([b, l]) => {
        block(b, -11, 0, -3.6, 11, 4.4, 3.6, RED); block(b, -11, 4.4, -3.6, 11, 10, 3.6, CREAM); block(b, -11.3, 10, -3.9, 11.3, 11, 3.9, '#5d6a74'); block(b, -11.1, 4.1, -3.7, 11.1, 4.7, 3.7, '#e8b83a');
        windows(b, [[-11, 3.6], [11, 3.6]], { n: 6, y: 5.4, w: 2.5, h: 3.6, color: NAVY }); windows(b, s > 0 ? [[11, 3.6], [11, -3.6]] : [[-11, -3.6], [-11, 3.6]], { n: 2, y: 5.4, w: 2.5, h: 3.6, color: NAVY }); l.ball(0.8, { color: LIT, at: [s * 11.2, 2.4, 0] }, 8, 6);
        for (const x of [-6, 6]) { tube(b, [[x, 11, 0], [x, 13, 3.4], [x, 19.6, 3.4], [x, 19.6, 0]], 0.7, INK, { seg: 6 }); for (const t of [-1.8, 1.8]) put(b, { at: [x + t, 19.7, 0.4] }, (c) => wheel(c, { r: 1.7, n: 5, t: 0.6, color: NAVY, spoke: CREAM })); }
      });
    },
  },

  // Blue seats with white sheep on them, balls of wool on the railings. In both corners a sheep hangs below legs of green steel
  stands({ tier, pick, size, rail, along, ribbon, solid, niche, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides;
    const paint = (u, row, side) => { const m = Math.abs((u + (side === 'far' ? 40 : 43.6)) % 8 - 4); return (row % 5 ? m < [0, 2.9, 2.9, 2.2, 0][row % 5] : Math.abs(m - 1.6) < 0.6) ? WHITE : BLUE; };
    const o = { paint, color: ['#dfe8ee', '#cddae2'], edge: GREEN, corner: false }, fluff = (d, y, where, r = 0.62) => along(d, r * 1.75, (u, side, at, f, i) => free(u, side, 1.5) && solid.ball(r + i % 3 * 0.05, { color: WOOL[i % 3], at }, 6, 4), { y, sides: where });
    const low = tier({ ...o, rows: pick(4, 6, 6), run: 1, rise: 0.58, sides: all }); fluff(low.d + 0.3, low.y + 0.6, all); fluff(0.5, 0.75, 'all', 0.42);
    niche(solid, (b) => {
      const H = pick(9, 10, 12), w = pick(3, 3.9, 5); for (const q of [-1, 1]) truss(b, [[q * w, 0.4, 0], [q * w * 0.9, H * 0.6, 0], [q * 0.8, H, 0]], [0, 0, 0.45], 0.34, 4);
      for (const q of [-1, 1]) block(b, q * w - 0.8, 0, -0.8, q * w + 0.8, 0.9, 0.8, STONE);
      blob(b, [0, 0, 0], [pick(2.1, 3.2, 4.8), 1.4, pick(2.1, 3.2, 4.8)], LAWN, { low: 0.02, rows: 8 }); truss(b, [[0, H, -3], [0, H, 2.4]], [0, 0.45, 0], 0.34, 4); tube(b, [[0, H, 0], [0, H * 0.6, 0]], 0.14, DARK, { seg: 6 }); put(b, { at: [0, H * 0.46, pick(-0.6, 0, 0)], scale: pick(1.6, 2.1, 2.7) }, lamb);
    });
    if (size < 3) return;
    const d = low.d + 0.9, y = low.y + 2.9; tier({ ...o, at: d, rows: 4, y, rise: 0.72, sides, float: 1 }); fluff(d, y - 0.2, sides); ribbon(d - 0.1, y - 1.9, 0.8, [BLUE, BLUE, WHITE], { sides, len: 1.5 });
  },

  // A railway car of wool: windows to the sky, humps of wool above them, a green rail under the roof with clouds as lamps
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps, rnd } = r, low = pick(1.3, 4.9, 5), c = pick(6, 8, 11), y = H - pick(6, 6, 6.6);
    r.plain({ color: '#e9eef2' }); r.band(y - 1, 0.5, GREEN); r.band(1, 2, BLUE);
    for (const s of ['left', 'right']) { windows(glow, r.wallOf[s], { n: 13, y, w: 4, h: 3.4, color: '#9fd4f2', frame: [walls, GREEN] }); }
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { const n = Math.round(l / 3); for (let i = 0; i < n; i++) b.ball(2 + i % 3 * 0.2, { color: WOOL[i % 3], at: [(i + 0.5) * l / n, H - 0.3, 0.1] }, 6, 4); });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7, 9), frame: GREEN, out: 0.5 });
    r.shell((u, v) => Math.sin(v * PI) * 3, { y: H, nx: 8, nz: 12, color: (i, k) => (k % 2 ? '#a4d2ff' : '#e6f2ff'), end: '#a4d2ff' }); r.arches({ color: GREEN, step: 7, foot: H - 1.2, w: 0.5, n: 6 });
    truss(beams, [[-45, H + 0.6, 0], [X, H + 0.6, 0]], [0, 0.7, 0], 0.6, 30);
    for (let x = -24, i = 0; x < X - 5; x += pick(9, 8, 7), i++) for (const z of pick([-6, 6], [-9, 9], [-12, 12])) for (const [a, e, q] of [[0, 0, 1.3], [-1.7, 0.2, 0.9], [1.7, -0.2, 1]]) lamps.ball(q * pick(1, 1.1, 1.5), { color: '#fff8e6', at: [x + a + i % 2 * 2, H - 0.2, z + e] }, 7, 4);
  },

  // Sheep float like clouds over the hills of the city, and the old railway rides above the river
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3c9be6', '#d9f2ff'); disk('#fff0a0', 940, 44, 24); disk('#5fa858', 200, 268, 380, 130); disk('#4f9a50', 820, 272, 420, 140);
    for (let i = 0; i < 24; i++) { const x = (i * 173) % w, d = Math.abs(x - 512), y = 166 + (i % 3) * 14; if (d > 90) { box([CREAM, '#4b5766', '#f0c890'][i % 3], x, y, 30, 26); poly(i % 3 ? '#39424e' : '#a8483c', [[x - 4, y], [x + 15, y - 16], [x + 34, y]]); for (const k of [6, 18]) box(i % 3 === 1 ? WHITE : NAVY, x + k, y + 7, 7, 9); } }
    box(LAWN, 0, 214, w, 42); poly(POOL, [[440, 214], [584, 214], [760, h], [264, h]]);
    for (const x of [90, 300, 724, 934]) for (const q of [-1, 1]) poly(DARK, [[x + q * 44, 236], [x + q * 9, 108]], 9);
    box(GREEN, 0, 96, w, 7); box(GREEN, 0, 116, w, 7); for (let i = 0; i < 44; i++) poly(GREEN, [[i * 24, i % 2 ? 98 : 120], [i * 24 + 24, i % 2 ? 120 : 98]], 4);
    for (const x of [392, 518]) { for (const q of [28, 86]) { poly(INK, [[x + q, 92], [x + q, 142]], 7); disk(NAVY, x + q, 92, 10); disk(CREAM, x + q, 92, 4); } box(CREAM, x, 142, 116, 34); box(RED, x, 174, 116, 28); box('#5d6a74', x - 3, 136, 122, 8); for (let k = 0; k < 5; k++) box(NAVY, x + 8 + k * 21, 148, 15, 20); }
    for (const [x, y, s] of [[150, 56, 1.15], [360, 44, 0.8], [560, 48, 1], [770, 56, 1.2]]) {
      for (const q of [-20, -9, 12, 22]) poly(HOOF, [[x + q * s, y + 10 * s], [x + q * s, y + 32 * s]], 5 * s);
      for (const [a, e, q] of [[-28, 2, 16], [-12, -10, 18], [8, -11, 18], [24, 0, 17], [0, 6, 22], [-16, 8, 15], [18, 9, 15]]) disk(WHITE, x + a * s, y + e * s, q * s);
      disk(SKIN, x + 42 * s, y - 6 * s, 12 * s, 15 * s); disk(BLUE, x + 28 * s, y - 8 * s, 10 * s, 5 * s); disk(WHITE, x + 40 * s, y - 20 * s, 11 * s, 7 * s); disk(INK, x + 45 * s, y - 8 * s, 2.6 * s); disk(PINK, x + 53 * s, y - 1 * s, 3 * s);
    }
  },
};
