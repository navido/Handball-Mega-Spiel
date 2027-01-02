// Nantes: the Keksturm of the Keks Kapitaene. The building IS a leaning pile of giant round biscuits with jam and cream between them, and it wears a captain's cap.
// One biscuit stands upright in front: the bite in it is the gate. Another one leans at the long side, and a glass of milk stands behind the pile.
// The hall inside is the lowest biscuits: walls in layers of biscuit, jam and cream, small piles with caps in the corners, and a tea towel as the roof.
// The landmark is the castle of the Dukes of Brittany: dark round towers along a moat, and the white palace behind them.
import { block, boat, brush, copies, disc, extrude, gableRoof, gabled, loft, onWall, path, poplar, put, quad, ringOf, road, sidesOf, spread, tree, tube, wheel, windows } from '../kit/parts.js';

const { PI, cos, sin, abs, hypot, max } = Math, list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const PURPLE = '#7a3fc4', DEEP = '#4d2391', WHITE = '#ffffff', CREAM = '#fff3d6', BISCUIT = '#eab668', CRUST = '#c98538', HOLE = '#8f5520', JAM = '#8f1f86', GOLD = '#ffc93c', INK = '#2a2433', BLUE = '#00a0ea', SLATE = '#4c5364', ROOF = '#5a6b86', STONE = '#f6efdf', GREY = '#a9a79f';

// The wavy outline of a biscuit: n waves, deep = their depth. bite = [angle, radius]: a piece of the edge is missing
const wavy = (rx, rz, n, deep = 0.03, bite) => list(n * 4, (i) => {
  const a = i / n * PI / 2, k = 1 - deep * (1 - abs(sin(i * PI / 4))), x = cos(a) * rx * k, z = sin(a) * rz * k; let f = 1;
  if (bite) while (hypot(x * f - cos(bite[0]) * rx, z * f - sin(bite[0]) * rz) < bite[1] * (0.9 + 0.12 * abs(sin(a * 22)))) f -= 0.015;
  return [x * f, z * f];
});
// A biscuit that lies at the origin, h thick: a golden body and a paler, smaller top and bottom
const biscuit = (b, pts, h, axis = 'y') => {
  extrude(b, pts.map((p) => p.map((v) => v * 0.97)), { axis, to: h, color: BISCUIT, edge: BISCUIT }); extrude(b, pts, { axis, from: h * 0.18, to: h * 0.82, color: BISCUIT, edge: CRUST });
};
// The holes in it, seen from above: a ring of n and one in the middle
const holes = (b, r, h, n, size) => { for (let i = 0; i <= n; i++) { const a = i / (n || 1) * PI * 2, d = i < n ? r : 0; loft(b, [[h, size, size, HOLE], [h + 0.06, 0, 0]], { seg: 9, at: [cos(a) * d, 0, sin(a) * d] }); } };
// The captain's cap, about 24 units wide, looks to +z
const cap = (b) => {
  loft(b, [[0, 10, 10, PURPLE], [2.3, 10.2, 10.2, GOLD], [2.9, 10.3, 10.3, WHITE], [3.9, 11.3, 11.3, WHITE], [5.3, 11.8, 11.8, WHITE], [6.3, 11, 11, WHITE], [6.9, 7, 7, WHITE], [7.1, 0, 0]], { seg: 36 });
  put(b, { rot: [0.05, 0, 0] }, (q) => extrude(q, list(17, (i) => [-cos(i / 16 * PI) * 10, 4 + sin(i / 16 * PI) * 12]), { axis: 'y', from: 0.6, to: 1.3, color: INK }));
  const line = (p, w) => path(b, p.map(([x, y]) => [x, y, 12 - abs(x) * 0.22]), w, GOLD); // the anchor
  line([[0, 1.6], [0, 5.3]], 0.62); line([[-1.3, 4.6], [1.3, 4.6]], 0.5); line([[-2.3, 3], [-1.7, 1.9], [0, 1.3], [1.7, 1.9], [2.3, 3]], 0.62); line([[0, 5.1], [-0.6, 5.7], [0, 6.3], [0.6, 5.7], [0, 5.1]], 0.4);
};
const gull = (b, at, turn, s, up) => put(b, { at, turn, scale: s }, (q) => {
  q.ball(0.5, { color: WHITE, at: [0, 0.5, 0], scale: [0.8, 0.8, 1.7] }, 7, 5); q.ball(0.34, { color: WHITE, at: [0, 1, 0.7] }, 7, 5); q.ball(0.2, { color: '#ff9a2e', at: [0, 0.95, 1.1] }, 5, 4);
  for (const e of [-1, 1]) { const p = [[0, 0.7, 0.4], [0, 0.7, -0.5], [e * 1.5, 0.7 + up, -0.5], [e * 2.8, 0.6 + up * 0.8, -0.9]]; quad(q, ...p, WHITE); quad(q, ...p.reverse(), WHITE); }
});

export default {
  id: 'nantes',
  name: { de: 'Keksturm', en: 'Biscuit Tower' }, hello: { de: 'AHOI, NANTES!', en: 'AHOY, NANTES!' }, colors: [PURPLE, WHITE],
  look: { out: '#6a3cae', wood: '#f2cf96', area: '#e8713f' },
  mood: { like: 'morning', top: '#3f86dc', low: '#cfe4f8', mist: ['#dfe8f6', 0.004, 5, 0.0006] }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 43, z: 33, h: 18 }),

  // The Loire with boats, meadows and white houses with roofs of slate
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#98cc70' : '#74b056');
    const river = [[-330, 60], [-190, 84], [-70, 100], [30, 88], [130, 92], [330, 30]]; road(ground, river, 50, '#e6d6a8'); road(ground, river, 42, '#3c9ad6');
    road(ground, [[-170, 0], [-40, 0]], 15, '#e6d6b0');
    for (const [x, z, s, c] of [[62, 96, 1.25, PURPLE], [-30, 88, 1, WHITE], [-128, 98, 1.2, GOLD]]) boat(land, x, z, s, CRUST, c);
    const at = []; for (let i = 0; i < 18; i++) at.push({ at: [i < 9 ? -108 + i * 15 : 146 + (i % 3) * 16, 0, i < 9 ? -122 - (i % 3) * 14 : -76 + (i - 9) * 9], turn: i < 9 ? 0.15 : -0.5 });
    copies(land, at, (b) => gabled(b, { w: 11, h: 8, top: 7, wall: STONE, roof: ROOF }));
    spread(rnd, 46, [-200, -210, 280, 170], (x, z) => free(x, z, 20) && hypot(x - 92, z + 132) > 58 && abs(z - 88) > 36 && abs(z) > 14 && at.every((h) => hypot(x - h.at[0], z - h.at[2]) > 13), (x, z, i) => (i % 2 ? tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']) : poplar(land, x, z, rnd(1.4, 1.9))));
  },

  house({ ground, shell, lamp, glass, sign, rnd }) {
    // the plate
    for (const [m, c] of [[13, '#d5dbea'], [12, WHITE], [8, PURPLE], [6.6, WHITE], [3, '#e4e8f2']]) disc(ground, 4, 0, 41 + m, 38 + m, c, 0, 60);
    // the pile: [middle x, z, half sizes, tilt, bite]. Thickness of a biscuit 4, of jam and cream 3.4
    const T = 4, G = 3.4;
    [[4, 0, 41, 38.5, 0], [7.5, -1.5, 37.5, 36.5, -0.01, 1.05], [8, 1.5, 36, 35, -0.03], [14, 0, 33, 33, -0.05, 1.9], [17, 1, 31, 31, -0.075]].forEach(([x, z, rx, rz, tilt, bite], k) => put([shell, lamp], { at: [x, k * (T + G), z], rot: [0, 0, tilt] }, ([b, l]) => {
      const n = 34 - k * 2; biscuit(b, wavy(rx, rz, n, 0.035, bite && [bite, 8]), T);
      for (let i = 0; i < n; i += 2) { const a = (i + 0.5) / n * 2 * PI; if (!bite || abs(a - bite) > 0.35) b.ball(0.75, { color: HOLE, at: [cos(a) * rx * 0.99, T / 2, sin(a) * rz * 0.99] }, 7, 5); }
      if (k > 3) return;
      // jam that runs over the edge, and cream with round windows
      const p = 0.965 - (bite ? 0.01 : 0), ring = (m, f) => ringOf(m, { rx: rx * f, rz: rz * f });
      loft(b, [[T - 0.2, rx * p, rz * p, JAM], [T + 0.5, rx * 0.985, rz * 0.985, JAM], [T + 1.2, rx * p, rz * p]], { seg: 60 });
      loft(b, [[T + 1.1, rx * 0.91, rz * 0.91, CREAM], [T + 1.9, rx * 0.95, rz * 0.95, WHITE], [T + 3.2, rx * 0.95, rz * 0.95, CREAM], [T + 4.4, rx * 0.9, rz * 0.9]], { seg: 60 });
      ring(26, 0.985).forEach(([u, v], i) => { const h = rnd(1, 2.6); b.ball(1, { color: JAM, at: [u, T + 0.2 - h * 0.4, v], scale: [1.1, h, 1.1] }, 7, 5); });
      for (const w of sidesOf(ring(24 - k, 0.95))) windows(l, w, { n: 1, y: T + 1.3, w: 2.1, h: 2, round: true, off: 0.85, color: '#ffd867', frame: [b, PURPLE] });
    }));
    put(shell, { at: [17, 4 * (T + G) + T - 0.3, 1], rot: [0, 0, -0.075] }, (b) => { holes(b, 27, 0.35, 16, 1.1); put(b, { turn: -0.72, scale: 2.05, rot: [0.05, 0, 0.05] }, cap); });
    // the gate: an upright biscuit with a bite
    const gate = (r) => { const p = list(77, (i) => { const a = -0.85 + i / 76 * (PI + 1.7), k = r * (1 - 0.04 * (1 - abs(sin(i * PI / 4)))); return [cos(a) * k, max(0, 10 + sin(a) * k)]; }); return [...p, ...list(25, (i) => { const a = PI - i / 24 * PI, k = 1 + 0.07 * abs(sin(a * 4)); return [cos(a) * 6 * k, sin(a) * 9 * k]; })]; };
    for (const [m, from, to, color, edge] of [[14, -42.3, -39.6, BISCUIT, CRUST], [13.2, -39.6, -38.4, JAM], [13, -38.4, -36.8, CREAM], [14, -36.8, -33, BISCUIT, CRUST]]) extrude(shell, gate(m), { axis: 'x', from, to, color, edge });
    block(lamp, -36.4, 0, -6.4, -36.2, 9.6, 6.4, '#ffdc8a');
    put(shell, { at: [-42.3, 10, 0], turn: -PI / 2 }, (b) => { for (let i = 0; i < 9; i++) { const a = -0.3 + i / 8 * (PI + 0.6); put(b, { at: [cos(a) * 11.4, sin(a) * 11.4, 0], rot: [PI / 2, 0, 0] }, (q) => holes(q, 0, 0, 0, 0.85)); } });
    sign({ at: [-42.7, 12.4, 0], w: 18, h: 3.2, back: PURPLE });
    put(shell, { at: [-42.8, 18, 0], turn: -PI / 2 }, (b) => { wheel(b, { r: 2.9, n: 8, t: 0.6, color: DEEP, spoke: WHITE }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; path(b, [2.9, 3.9].map((m) => [sin(a) * m, cos(a) * m, 0]), 0.5, DEEP); } });
    // the biscuit that leans at the long side, with a bite
    put(shell, { at: [13, 11.6, 38.7], rot: [PI / 2 - 0.16, 0, 0] }, (b) => { biscuit(b, wavy(12, 12, 20, 0.05, [-0.9, 5.5]), 1.8); holes(b, 7.6, 1.8, 8, 1); });
    // the glass of milk with a straw
    const o = { seg: 28, at: [47.5, 0, 32] };
    loft(shell, [[0, 7, 7, '#dff1fb'], [1.2, 7, 7, WHITE], [17, 8.2, 8.2, WHITE], [17, 0, 0]], o); loft(glass, [[0, 7.3, 7.3, '#cfeaff'], [24, 9, 9]], o);
    tube(shell, list(12, (i) => [44 + i * 0.95, 9 + i * 2.1, 33 - i * 0.35]), 0.85, [PURPLE, WHITE]);
    // crumbs, and gulls that came for them
    for (let i = 0; i < 24; i++) { const a = rnd(2, 2.75), d = rnd(3, 8), s = rnd(0.5, 1.7); shell.ball(s, { color: i % 3 ? BISCUIT : CRUST, at: [4 + cos(a) * (41 + d), s * 0.4, sin(a) * (37 + d)], rot: [i, i, 0] }, 5, 3); }
    for (const [x, y, z, t, s, u] of [[-44, 31, -35, -1, 2.2, 0.8], [48, 41, 12, 0.6, 2.2, 0.8], [43, 24.5, 37, -0.3, 1.8, -0.2], [-24, 0.1, 36.5, 0.3, 1.8, 0.9]]) gull(shell, [x, y, z], t, s, u);
  },

  landmark: {
    name: { de: 'Schloss der Herzöge', en: 'Castle of the Dukes' }, at: [92, -132], turn: -0.35,
    build({ land, glow }) { // it looks to +z
      const pane = '#2f4268';
      extrude(land, ringOf(30, { rx: 52, rz: 34, z: 2, e: 3 }), { axis: 'y', from: -0.5, to: 0.3, color: '#7ab858' }); extrude(glow, ringOf(30, { rx: 48, rz: 30, z: 2, e: 3 }), { axis: 'y', from: 0, to: 0.5, color: '#3c9ad6' });
      // the dark wall with its fat round towers
      block(land, -36, 0, -18, 36, 14, 14, SLATE); block(land, -37, 11.6, -18, 37, 13, 14.9, STONE);
      for (const [x, z, r, h] of [[-38, 10, 8.5, 20], [38, 10, 8.5, 20], [-9.5, 15, 7, 22], [9.5, 15, 7, 22]]) loft(land, [[0, r * 1.14, r * 1.14, SLATE], [h * 0.3, r, r, GREY], [h * 0.34, r, r, SLATE], [h * 0.56, r, r, GREY], [h * 0.6, r, r, SLATE], [h * 0.8, r, r, STONE], [h * 0.9, r * 1.14, r * 1.14, STONE], [h * 0.93, r * 1.14, r * 1.14, SLATE], [h, r * 1.14, r * 1.14, '#6b7284'], [h, 0, 0]], { seg: 16, at: [x, 0, z] });
      block(land, -3.2, 0, 14, 3.2, 9, 15.2, STONE); block(land, -2.2, 0, 15, 2.2, 7.6, 15.5, INK); block(land, -2.4, 0.5, 15, 2.4, 1.4, 37, '#a8764a');
      // the white palace: a steep roof, tall dormers, and a pavilion with an even higher roof
      block(land, -18, 0, -17, 27, 27, -2, STONE); gableRoof(land, [-18, -17, 27, -2], { y: 27, h: 17, color: ROOF, ends: STONE, rim: STONE });
      for (const y of [19.5, 26.4]) block(land, -18.3, y, -17, 27.3, y + 0.7, -1.5, '#d9cdb2');
      for (let i = 0; i < 5; i++) {
        const x = -13.5 + i * 9; block(land, x - 2.5, 27, -6, x + 2.5, 33, -1.4, STONE); extrude(land, [[x - 3.2, 33], [x + 3.2, 33], [x, 42]], { from: -3, to: -1.2, color: STONE });
        for (const y of [14.6, 21, 28]) { block(land, x - 1.6, y, -1.9, x + 1.6, y + 4.3, -1.3, pane); block(land, x - 0.2, y, -1.5, x + 0.2, y + 4.2, -1.1, STONE); block(land, x - 1.6, y + 2.5, -1.5, x + 1.55, y + 2.9, -1.15, STONE); }
      }
      for (const x of [-9, 9, 24]) block(land, x - 1.4, 36, -12, x + 1.4, 47, -9.6, STONE);
      block(land, -29, 0, -16, -17, 34, -1, STONE); loft(land, [[34, 7, 8.6, ROOF], [52, 0.3, 2]], { e: 0, seg: 8, at: [-23, 0, -8.5] }); for (const y of [15, 21, 27]) for (const x of [-25.5, -20.5]) block(land, x - 1.4, y, -2, x + 1.4, y + 4.4, -0.8, pane);
    },
  },

  // Steps of biscuit, cream and jam, purple seats with white dots. The corners belong to the small piles
  stands({ tier, along, rail, ribbon, solid, free, niche }) {
    const sides = ['left', 'right'], dot = (u, row) => { const m = ((Math.round(u) + (row > 2 ? 3 : 0)) % 6 + 6) % 6; return row % 3 < 2 && m < 2; };
    const o = { run: 1, paint: (u, row) => (dot(u, row) ? WHITE : PURPLE), color: [BISCUIT, CREAM, '#a2459c'], edge: CREAM, corner: false, space: 1.04 }, low = tier({ ...o, rows: 6, rise: 0.58 });
    // the wavy edge of a biscuit as the railing
    along(0.25, 1.15, (u, side, at) => free(u, side, 1.3) && solid.ball(0.62, { color: BISCUIT, at, scale: side === 'far' ? [0.3, 0.75, 1] : [1, 0.75, 0.3] }, 9, 5), { y: 0.95 });
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d - 0.05, y + 0.9, WHITE, { sides, t: 0.16 }); ribbon(d - 0.14, y - 0.9, 0.8, [GOLD, PURPLE, WHITE, PURPLE], { sides, len: 1.1 });
    niche(solid, (b) => {
      for (let k = 0; k < 4; k++) put(b, { at: [[0, 0.5, -0.3, 0.3][k], k * 1.9, 0] }, (q) => { biscuit(q, wavy(3.7 - k * 0.15, 3.7 - k * 0.15, 15, 0.06), 1.15); if (k < 3) loft(q, [[1.1, 3.2, 3.2, JAM], [1.5, 3.45, 3.45, WHITE], [1.9, 3.2, 3.2]], { seg: 20 }); });
      put(b, { at: [0.3, 6.8, 0], scale: 0.3 }, cap);
    });
  },

  // Walls in the layers of the pile, round windows, biscuits on the wall, and a checked tea towel as the roof
  room(r) {
    const { X, Z, H, walls, glow } = r, p = r.cut(13, { color: '#f6dca6' }), all = p.slice(1).map((q, i) => [p[i], q]);
    r.mural({ from: 13.8, to: 2 * Z - 13.8, y0: 5, y1: 14, frame: PURPLE, out: 0.7 });
    all.forEach((w, i) => onWall([walls, glow], w, ([b, g], l) => {
      for (const [y, h, c, t] of [[9.4, 2.3, WHITE, 0.3], [8.2, 1.2, JAM, 0.42], [H - 2.2, 2.2, BISCUIT, 0.5]]) if (i !== 2 || y > 12) block(b, 0, y, 0, l, y + h, t, c);
      if (i === 2) return; for (let u = 1.4; u < l; u += 4.2) b.ball(1, { color: JAM, at: [u, 8.2, 0.1], scale: [0.8, 0.9 + (u * 7 % 3) * 0.4, 0.45] }, 6, 4);
      const n = Math.round(l / 8); for (let k = 0; k < n; k++) put([b, g], { at: [(k + 0.5) * l / n, 13, 0.2], rot: [PI / 2, 0, 0] }, ([q, e]) => { if (k % 2) { extrude(q, wavy(2.3, 2.3, 11, 0.07), { axis: 'y', to: 0.4, color: BISCUIT, edge: CRUST }); holes(q, 1.4, 0.4, 6, 0.24); } else { loft(q, [[0, 1.9, 1.9, PURPLE], [0.3, 1.9, 1.9, PURPLE], [0.3, 0, 0]], { seg: 16 }); loft(e, [[0.34, 1.5, 1.5, '#a8dcff'], [0.36, 0, 0]], { seg: 16 }); } });
    }));
    r.shell((u, v) => 0.4 + 2.4 * abs(sin(u * PI * 4)) + 1.6 * sin(v * PI), { nx: 20, nz: 14, color: (i, k) => (i % 2 ? (k % 2 ? PURPLE : '#c3a2ee') : k % 2 ? '#c3a2ee' : WHITE), end: CREAM });
    r.pendants({ rows: [-15, -5, 5, 15], step: 13, r: 1, y: 15, color: ['#fff0c0', WHITE], cable: DEEP });
  },

  // A ship of biscuits sails into the harbour, past the castle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f8fe4', '#ffe6cc'); disk('#fff0a0', 860, 54, 28); for (const x of [90, 330, 700, 970]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 46, q ? 13 : 20);
    disk('#6fb25a', 200, 200, 330, 46); disk('#6fb25a', 830, 200, 330, 50);
    for (const x of [50, 110, 170, 790, 850, 910, 970]) { box(STONE, x, 136, 42, 40); poly(ROOF, [[x - 6, 138], [x + 21, 108], [x + 48, 138]]); }
    // the palace, then the towers
    box(STONE, 480, 84, 215, 90); poly(ROOF, [[470, 86], [490, 42], [680, 42], [704, 86]]); box(STONE, 430, 66, 52, 100); poly(ROOF, [[424, 68], [446, 14], [466, 14], [488, 68]]);
    for (let i = 0; i < 4; i++) { const x = 510 + i * 48; box(STONE, x - 14, 66, 28, 30); poly(STONE, [[x - 18, 68], [x, 32], [x + 18, 68]]); for (const y of [72, 102]) box('#2f4268', x - 8, y, 16, 22); } for (const y of [78, 106]) box('#2f4268', 446, y, 20, 20);
    box(SLATE, 400, 142, 330, 46); box(STONE, 400, 140, 330, 6);
    for (const x of [400, 526, 604, 730]) { box(SLATE, x - 27, 112, 54, 78); disk(SLATE, x, 190, 27, 7); box(STONE, x - 32, 120, 64, 10); box('#7a8296', x - 32, 110, 64, 10); disk('#8d95a8', x, 110, 32, 6); for (const y of [140, 162]) box(GREY, x - 27, y, 54, 4); } box(INK, 556, 156, 18, 32);
    box('#3c9ad6', 0, 186, w, 70); for (let i = 0; i < 40; i++) box('#a8dcff', (i * 173) % w, 194 + (i * 29) % 58, 34, 3);
    // the ship: a hull of biscuit, round biscuits as sails
    const cookie = (x, y, r) => { for (let i = 0; i < 18; i++) disk(CRUST, x + cos(i * PI / 9) * r, y + sin(i * PI / 9) * r, r * 0.17); disk(BISCUIT, x, y, r); for (let i = 0; i < 7; i++) disk(HOLE, x + (i && cos(i * PI / 3) * r * 0.58), y + (i && sin(i * PI / 3) * r * 0.58), r * 0.1); };
    poly(HOLE, [[262, 200], [262, 62]], 8); poly(HOLE, [[178, 200], [178, 104]], 7); cookie(262, 122, 46); cookie(178, 146, 32); poly(PURPLE, [[262, 58], [262, 82], [226, 70]]);
    poly(CRUST, [[110, 186], [348, 178], [312, 236], [142, 236]]); poly(JAM, [[114, 190], [346, 183], [340, 195], [120, 201]]); poly(WHITE, [[120, 201], [340, 195], [334, 205], [126, 210]]); for (const x of [160, 200, 240, 280]) disk(GOLD, x, 221, 7);
  },
};
