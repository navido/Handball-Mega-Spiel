// Veszprem: the Sahnewind-Palast. The stadium is a cream puff ("Windbeutel" = wind bag), so light that the wind nearly carries it away:
// a bumpy golden shell, a thick ring of piped cream, and a lid with sugar that the wind has lifted at the front. Three red ropes hold it down.
// Inside one sits in the puff: a pale airy vault, cream that runs down the walls, and two towers of cream in the corners.
// The landmark is the fire tower on the castle hill: in Veszprem either the wind blows or the bells ring.
import { arcade, block, brush, clock, copies, disc, extrude, gabled, hill, loft, onWall, path, post, put, ringOf, road, sidesOf, spread, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, { sin, cos, abs, max, min } = Math, RED = '#dc2d3a', WHITE = '#ffffff', CREAM = '#fff6e2', FOLD = '#e9c997', CRUST = '#c8752c', DOUGH = '#f0b763', DARK = '#7a3c18', LIT = '#ffd35c', GREEN = '#4f9a48', ROOF = '#c9543a', COPPER = '#11684f', STONE = '#a8987c', BLUE = '#2f5f9a';

// A smooth surface: fn(a, v) -> [x, y, z, m], a = angle around it, v = 0 below .. 1 at the top, m = its colour, 0 = the first of the list, 1 = the second, ...
const body = (b, U, V, list, fn) => {
  const k = b.size, cols = list.map((h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)), e = 0.01;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = i / U * PI * 2, v = j / V, w = min(0.98, max(0.02, v)), [x, y, z, m] = fn(a, v), d = (p, q) => p.map((t, n) => t - q[n]), s = d(fn(a + e, w), fn(a - e, w)), t = d(fn(a, w + e), fn(a, w - e));
    const n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], l = Math.hypot(...n) || 1, c = max(0, min(cols.length - 1.001, m)), h = c | 0, [r, g, u] = cols[h].map((q, o) => q + (cols[h + 1][o] - q) * (c - h));
    b._vertex(x, y, z, n[0] / l, n[1] / l, n[2] / l, { r, g, b: u }); if (i < U && j < V) { const o = k + j * (U + 1) + i, p = o + U + 1; b.i.push(o, p, p + 1, o, p + 1, o + 1); }
  }
};
// The bumps of baked dough, 0 = in a fold, 1 = on a bump
const bump = (a, p) => (abs(sin(a * 4 + sin(p * 3 + a * 2) * 1.3)) * abs(sin(p * 2.7 + sin(a * 3) * 1.4))) ** 0.5 * 0.7 + abs(sin(a * 8 + p * 5)) ** 0.6 * 0.3;
// Piped cream, turned like a screw: n edges, tiers of it up to the height h, radius r
const swirl = (b, r, h, n = 7) => body(b, n * 4, 13, [FOLD, CREAM, WHITE], (a, v) => { const q = abs(sin(a * n / 2 + v * 5)), R = r * (1 - v) ** 0.75 * (0.72 + 0.34 * q) * (1 + 0.16 * sin(v * 22)) * min(1, 0.8 + v * 3); return [cos(a) * R, v * h, sin(a) * R, q * 1.7]; });
const cherry = (b, x, y, z, r) => { b.ball(r, { color: RED, at: [x, y, z] }, 12, 8); b.ball(r * 0.25, { color: WHITE, at: [x - r * 0.5, y + r * 0.55, z + r * 0.55] }, 7, 5); tube(b, [[x, y + r * 0.9, z], [x + r * 0.2, y + r * 1.6, z], [x + r * 0.8, y + r * 2.1, z]], r * 0.09, GREEN, { seg: 5 }); };
// A pinwheel of the radius r, looks to +z
const pin = (b, r, c = RED, n = 6) => { for (let i = 0; i < n; i++) put(b, { rot: [0, 0, -i / n * PI * 2] }, (q) => { extrude(q, [[0, 0], [0, r], [r * 0.52, r * 0.72]], { to: 0.16, color: i % 2 ? c : WHITE }); extrude(q, [[0, 0], [0, r], [r * 0.2, r * 0.45]], { from: 0.2, to: 0.45, color: i % 2 ? WHITE : c }); }); b.ball(r * 0.11, { color: LIT, at: [0, 0, 0.5] }, 6, 4); };
const sock = (b, x, y, z, s = 1) => tube(b, [0, 2, 4, 6, 8, 10].map((u) => [x + u * s, y + sin(u * 0.5) * s * 0.6, z - u * 0.1 * s]), [1.5, 1.4, 1.25, 1.1, 0.95, 0.8].map((q) => q * s), [RED, WHITE], { seg: 9 });

export default {
  id: 'veszprem',
  name: { de: 'Sahnewind-Palast', en: 'Cream Puff Palace' }, hello: { de: 'SZIA!', en: 'SZIA!' }, colors: [RED, WHITE],
  look: { out: '#c8323f', wood: '#f2d09a', area: '#e8713f' },
  mood: { like: 'spring', top: '#2f7cd6', low: '#bfe0f8', mist: ['#dcecf8', 0.003, 5, 0.0006] }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 43, z: 33, h: 19 }),

  // Green hills of the Bakony, yellow fields of rape, a stream, villages with red roofs, and kites in the wind
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c05c'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99cc6c' : '#74b454');
    for (const [x, z] of [[-150, -130], [-10, -170], [190, -70], [-170, 90], [90, 84]]) extrude(ground, [[x - 34, z - 12], [x + 26, z - 16], [x + 36, z + 12], [x - 26, z + 15]], { axis: 'y', to: 0, color: '#f4d83c' });
    for (const [m, c] of [[4, '#cfe0a0'], [0, '#3c9ad6']]) road(ground, [[-240, -60], [-120, -76], [-20, -70], [50, -74], [130, -62], [300, -90]], 9 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#f0dcb0');
    for (const [x, h] of [[250, 40], [110, 30], [-40, 36], [-190, 30]]) hill(land, x, -300, { rx: 130, h, color: '#5fa352', cap: '#78b85e' });
    const at = [[-120, -104], [-104, -112], [-88, -102], [-70, -110], [150, -24], [164, -36], [150, -44]].map(([x, z]) => ({ at: [x, 0, z], turn: rnd(-0.4, 0.3) })); copies(land, at, (b) => gabled(b, { w: 10, h: 6, top: 6, wall: '#fbf0d8', roof: ROOF }));
    spread(rnd, 46, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 94, z + 150) > 46 && abs(z + 68) > 16 && abs(z) > 14 && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 13), (x, z, i) => tree(land, x, z, rnd(1.4, 2.3), i % 4 ? [GREEN, '#66b052'] : ['#f4b0c4', '#fbd5de']));
    // kites
    for (const [x, y, z, c, s] of [[-30, 50, -130, RED, 8], [14, 62, -170, LIT, 8], [150, 46, -110, BLUE, 7], [-90, 44, -110, RED, 7]]) put(land, { at: [x, y, z], turn: 0.1, rot: [0, 0, 0.5], scale: s }, (b) => {
      for (const q of [-1, 1]) for (const v of [-1.3, 0.8]) extrude(b, [[0, 0], [q * 0.75, 0], [0, v]], { to: 0.08, color: q * v > 0 ? c : WHITE }); tube(b, [0, 1, 2, 3, 4].map((i) => [sin(i * 1.7) * 0.25, -1.3 - i * 0.55, 0]), 0.06, c, { seg: 4 });
    });
  },

  house({ ground, shell, lamp, air, sign, rnd }) {
    const cx = 8, rx = 45, rz = 34, ring = (n, m) => ringOf(n, { x: cx, rx: rx + m, rz: rz + m });
    // a doily of paper lace lies under it
    for (const [x, z] of ring(40, 9)) disc(ground, x, z, 4, 4, WHITE, 0, 12); disc(ground, cx, 0, rx + 9, rz + 9, WHITE); for (const [x, z] of ring(40, 9)) disc(ground, x, z, 1.5, 1.5, RED, 0, 10); disc(ground, cx, 0, rx + 5, rz + 5, '#f3c9c4');
    extrude(ground, [[-62, -7.5], [-34, -7.5], [-34, 7.5], [-62, 7.5]], { axis: 'y', to: 0, color: '#f0dcb0' });
    // the lower half
    body(shell, 110, 16, [DARK, DOUGH, CRUST, '#a85a20'], (a, v) => { const p = v * 2.5 - 0.75, q = bump(a, p), R = (cos(p) ** 0.45 || 0) * (0.88 + 0.14 * q); return [cx + cos(a) * rx * R, max(-0.5, 7 + sin(p) * 10), sin(a) * rz * R, 0.3 + q * 2 + v * 0.3]; });
    // two rings of cream
    for (const [y, h, f, n, o] of [[18.5, 6, 1, 22, 4.5], [26, 5, 0.86, 18, 3.5]]) body(shell, n * 7, 14, [FOLD, CREAM, WHITE], (a, v) => { const p = (v - 0.5) * PI, q = abs(sin(a * n / 2 + p * 0.8)) ** 0.8, c = cos(p); return [cx + cos(a) * (rx * f * (0.75 + 0.2 * c) + o * c * q), y + sin(p) * h * (0.82 + 0.25 * q), sin(a) * (rz * f * (0.75 + 0.2 * c) + o * c * q), q * 1.8]; });
    // the lid, lifted by the wind at the front, with sugar on top
        put(shell, { at: [9, 25.5, 0], rot: [0, 0, -0.15] }, (b) => body(b, 110, 26, [DARK, DOUGH, CRUST, WHITE, WHITE], (a, v) => { const p = (v - 0.5) * PI, q = bump(a + 1, p), R = cos(p) ** 0.7 * (0.88 + 0.15 * q), s = sin(a * 9 + p * 7) * sin(a * 5 - p * 11); return [cos(a) * 42 * R, sin(p) * (p > 0 ? 12.5 : 4) * (0.86 + 0.17 * q), sin(a) * 32 * R, p > 0.5 + s * 0.3 ? 2.5 + q * 0.6 : 0.4 + q * (p < 0 ? 0.9 : 1.6)]; }));
    cherry(shell, cx + 3, 39.5, 0, 3);
    // two ropes hold it: straight from a thick peg up to the lid and over it
    for (const [x, t] of [[-15, 1], [34, 19]]) { tube(shell, [[x, 1.8, 42], ...[30, 24, 16, 8, 0, -12].map((z) => [t, 25.5 - (t - 9) * 0.15 + 12.5 * Math.sqrt(1 - ((t - 9) / 42) ** 2 - (z / 32) ** 2) + 0.9, z])], 0.55, RED, { seg: 7 }); post(shell, x, 0, 42, 0.9, 4, DARK, 0.7); }
    // windows in the dough
    for (const [i, w] of sidesOf(ring(30, 1.1)).entries()) if (i < 13 || i > 16) windows(lamp, w, { n: 1, y: 3.4, w: 2.7, h: 5, round: true, off: 0.3, color: LIT, frame: [shell, DARK] });
    // pinwheels stuck into the cream and around the house
    ring(12, 1).forEach(([x, z], i) => { const y = 31 + i % 2 * 3, f = 0.97; if (i === 6) return; tube(shell, [[x * 0.9, 17, z * 0.9], [x * f, y, z * f]], 0.3, WHITE, { seg: 5 }); put(shell, { at: [x * f, y, z * f], turn: x < 0 ? -0.8 : 0.1, rot: [0, 0, i * 0.4] }, (b) => pin(b, 4.4)); });
    // sugar blows away
    for (let i = 0; i < 80; i++) { const t = rnd(), u = t * t; air.ball(rnd(0.25, 0.8) * (1 + t), { color: WHITE, at: [cx + 8 + u * 36, 38 + sin(t * 5) * 3 + u * 5 + rnd(-3, 3) * (0.4 + t), rnd(-8, 8) - u * 12] }, 5, 4); }
    // the gate: a shop front with a striped awning, and cream around it
    const w = 11, h = 10.5, o = 5.6, wall = [[-36, -w], [-36, w]];
    arcade(shell, wall, { n: 1, h, depth: 6, pier: 1 - o / w, spring: 0.25, color: CREAM, edge: FOLD, pane: [lamp, LIT] }); block(shell, -42.4, h, -w - 0.5, -30, h + 0.8, w + 0.5, DARK);
    onWall(shell, wall, (b) => { for (let i = 0; i < 11; i++) { const u = i * 2 + 1, c = i % 2 ? WHITE : RED; extrude(b, ringOf(10, { x: u, z: h - 1.6, rx: 1 }), { from: 6.1, to: 6.5, color: c }); block(b, u - 1, h - 1.6, 6.1, u + 1, h, 6.5, c); } });
    sign({ at: [-43, h + 2.5, 0], w: 21, h: 3.3, back: RED });
    for (const s of [-1, 1]) { put(shell, { at: [-41, 0, s * 15] }, (b) => { loft(b, [[0, 2.6, 2.6, RED], [3.4, 3.4, 3.4, WHITE], [3.6, 0, 0]], { seg: 12 }); put(b, { at: [0, 3.2, 0] }, (q) => swirl(q, 3.5, 8)); cherry(b, 0, 11, 0, 1.1); }); post(shell, -32, 0, s * 41, 0.3, 17, WHITE); sock(shell, -32, 16, s * 41, 0.9); }
  },

  landmark: {
    name: { de: 'Feuerturm', en: 'Fire Tower' }, at: [94, -150], turn: -0.3, scale: 0.96,
    build({ land, rnd }) {
      // the castle hill: a long rock with the old town
      hill(land, 0, 0, { rx: 52, rz: 25, h: 13, color: STONE, cap: '#7cb45a', rough: 0.16, flat: 0.72 });
      const at = [[-25, 4], [-16, 8], [-8, 9], [9, 9], [18, 7], [26, 3], [-21, -6], [13, -5], [22, -5]].map(([x, z], i) => ({ at: [x, 12.5 - i * 0.03, z], turn: rnd(-0.25, 0.25) })); copies(land, at, (b) => gabled(b, { w: 8, h: 5, d: 8, top: 4.6, wall: '#fbeccb', roof: ROOF }));
      spread(rnd, 16, [-38, -22, 38, 22], (x, z) => { const d = Math.hypot(x / 52, z / 25); return d > 0.85 && d < 0.96; }, (x, z) => tree(land, x, z, 1, [GREEN, '#66b052'], 2));
      // the round tower: old stone below, white above, a gallery, and a hood of green copper
      const p = (rows, seg = 20) => loft(land, rows.map(([y, r, c]) => [y, r * 1.2, r * 1.2, c]), { seg, at: [0, 12, 0] });
      p([[0, 5.2, STONE], [9, 4.7, WHITE], [9.5, 4.5, CREAM], [21, 4.3, STONE], [22.4, 6, WHITE], [23.2, 6, STONE], [23.2, 0]]);
      for (const y of [24.1, 25]) path(land, ringOf(20, { rx: 5.7 }).map(([x, z]) => [x, 12 + y, z]), 0.3, '#3f4650', true); for (const [x, z] of ringOf(20, { rx: 5.7 })) post(land, x, 35, z, 0.13, 2, '#3f4650');
      p([[23.2, 3.9, CREAM], [30.6, 3.9, WHITE], [30.9, 4.7, WHITE], [31.5, 4.7, COPPER], [33, 4.6, COPPER], [35.5, 3.6, COPPER], [37.4, 1.7, COPPER], [38, 1.3, CREAM], [40, 1.3, COPPER], [40.3, 1.9, COPPER], [41.6, 1.1, COPPER], [42.6, 0.2, LIT], [45, 0.1]]);
      for (const a of [-0.9, 0, 0.9]) put(land, { at: [0, 12, 0], turn: a, scale: [1.2, 1, 1.2] }, (b) => { windows(b, [[-1, 3.9], [1, 3.9]], { n: 1, y: 24, w: 1.4, h: 3, round: true, color: BLUE }); for (const y of [4, 11.5, 16.5]) windows(b, [[-1, 4.9 - y * 0.02], [1, 4.9 - y * 0.02]], { n: 1, y, w: 0.9, h: 2, round: true, color: BLUE }); clock(b, { at: [0, 29, 4], r: 1.15, turn: 0 }); });
    },
  },

  // Seats in halves of red and white, and waves of cream on every edge. The corners belong to the towers of cream
  stands({ tier, along, free, ribbon, solid, niche }) {
    const sides = ['left', 'right'], paint = (u, row, side) => ((side === 'far' ? u : (u - 4.5) * (side === 'left' ? 1 : -1)) + sin(row * 1.2) * 1.3 < 0 ? RED : WHITE), o = { run: 1, paint, color: ['#dd9a4c', '#e8ac60'], edge: CREAM, corner: false };
    const waves = (d, y, r, where) => along(d, r * 2.5, (u, side, at) => free(u, side, 1.2) && solid.ball(r, { color: CREAM, at, scale: side === 'far' ? [0.7, 1, 1.35] : [1.35, 1, 0.7] }, 6, 4), { y, sides: where });
    const low = tier({ ...o, rows: 6, rise: 0.58 }); waves(0.32, 0.5, 0.42, 'all');
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, space: 1.05, rise: 0.72, sides, float: 1 }); waves(d, y - 0.3, 0.75, sides); ribbon(d - 0.1, y - 1.5, 0.5, [LIT, RED, WHITE, RED], { sides, len: 0.9 });
    niche(solid, (b) => { loft(b, [[0, 3.2, 3.2, RED], [3.8, 4.3, 4.3, WHITE], [4.3, 4.3, 4.3, CREAM], [4.3, 0, 0]], { seg: 18 }); put(b, { at: [0, 4, 0] }, (q) => swirl(q, 4.3, 5)); cherry(b, 0, 9.1, 0, 0.9); });
  },

  room(r) {
    const { X, Z, H, walls, lamps } = r, C = 11, p = r.cut(C, { color: '#f0c27c' });
    r.mural({ from: C + 1, to: 2 * Z - C - 1, y0: 5, y1: 14, frame: RED, out: 0.5 });
    // cream runs down from the roof
    r.band(H - 1, 2, CREAM); for (let i = 0; i < 5; i++) onWall(walls, [p[i], p[i + 1]], (b, l) => { const n = Math.round(l / 3.2); for (let k = 0; k < n; k++) { const q = abs(sin(k * 2.3 + i)); if (i ? i < 4 || k < n - 8 : k > 7) b.ball(1.3 + q * 1.3, { color: CREAM, at: [(k + 0.5) * l / n, H - 1.8, 0], scale: [1, 0.6 + q, 0.3] }, 6, 5); } if (i % 2) block(b, 0, H - 2, 0, l, H, 0.1, CREAM); });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 5; k++) { const t = C + 6 + k * 9; put(b, { at: [s === 'left' ? l - t : t, H - 6, 0.3], rot: [0, 0, k] }, (q) => pin(q, 2.9)); } });
    // the airy inside of the puff
    r.shell((u, v) => sin(v * PI) * 7 + sin(u * 22) * sin(v * 19) * 0.5, { nx: 14, nz: 14, color: '#fff8e4', end: '#f0c27c' });
    // under it a great turned rosette of cream that shines, round lamps and wind socks
    body(lamps, 48, 6, ['#e0a860', CREAM, WHITE], (a, v) => { const q = abs(sin(a * 4 + v * 5)), R = (1 - v) * (0.82 + 0.18 * q); return [4 + cos(a) * 25 * R, H + 2 + v * 3, -sin(a) * 19 * R, q * 1.7]; });
    for (let i = 0; i < 8; i++) for (const z of [-24, 24]) i % 2 ? sock(lamps, i * 8 - 24, H - 0.5, z, 0.9) : lamps.ball(1.3, { color: '#fff3cc', at: [i * 8 - 20, H + 0.5, z] }, 6, 4);
  },

  // Kites and pinwheels above the castle hill
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f86e0', '#d4f0ff'); disk('#ffe680', 930, 46, 26); for (const [x, y] of [[90, 60], [330, 40], [700, 70], [850, 110]]) for (const q of [-30, 0, 30]) disk(WHITE, x + q, y, q ? 18 : 28, q ? 12 : 19);
    disk('#8fca6a', 160, 262, 330, 80); disk('#7cbc5a', 880, 264, 340, 84);
    poly(STONE, [[310, h], [345, 190], [420, 172], [620, 172], [690, 194], [720, h]]); disk('#6fae50', 512, 178, 130, 12);
    for (let i = 0; i < 8; i++) { const x = 346 + i * 40 + (i > 3 ? 34 : 0), y = 186 + (i % 2) * 8 + (i < 1 || i > 6 ? 10 : 0); box('#fbeccb', x, y - 22, 30, 28); poly(ROOF, [[x - 5, y - 20], [x + 15, y - 42], [x + 35, y - 20]]); box(BLUE, x + 6, y - 14, 6, 9); box(BLUE, x + 18, y - 14, 6, 9); }
    box(STONE, 492, 146, 40, 50); box(CREAM, 494, 84, 36, 64); poly(STONE, [[494, 88], [486, 78], [538, 78], [530, 88]]); box(DARK, 484, 70, 56, 4); box(CREAM, 497, 44, 30, 34);
    disk(DARK, 512, 53, 8); disk(WHITE, 512, 53, 6); for (const [x, y] of [[508, 62], [508, 100], [508, 126]]) box(BLUE, x, y, 8, 13);
    disk(COPPER, 512, 40, 19, 15); box(COPPER, 493, 40, 38, 5); box(CREAM, 508, 18, 8, 9); poly(COPPER, [[504, 18], [512, 4], [520, 18]]);
    const wheel = (x, y, r, c) => { box(WHITE, x - 2, y, 5, h - y); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + x, at = (q, s) => [x + cos(a + q) * r * s, y + sin(a + q) * r * s]; poly(i % 2 ? WHITE : c, [[x, y], at(0, 1), at(0.62, 0.9)]); poly(i % 2 ? c : WHITE, [[x, y], at(0, 1), at(0.42, 0.5)]); } disk(LIT, x, y, r * 0.14); };
    for (const [x, y, r] of [[60, 190, 34], [215, 176, 42], [800, 172, 42], [965, 184, 36]]) wheel(x, y, r, RED);
    for (const [x, y, c] of [[190, 70, RED], [400, 96, LIT], [620, 52, RED], [790, 70, '#3a9a5a']]) { poly(c, [[x, y - 30], [x + 22, y], [x, y + 40], [x - 22, y]]); poly(WHITE, [[x, y - 30], [x + 22, y], [x, y]]); poly(WHITE, [[x, y + 40], [x - 22, y], [x, y]]); }
  },
};
