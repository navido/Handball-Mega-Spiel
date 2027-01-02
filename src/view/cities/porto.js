// Porto: the Briefmarken-Bogen. "Porto" means postage, so the stadium is a letter to the whole world: the roof is an envelope
// with a flap and a red seal, and giant stamps with toothed edges stand around it as its walls. Their pictures are blue like the old tiles of Porto.
// Inside one sits in the letter: the folds of the envelope are lines of light, two letter boxes stand beside the goal.
import { arcade, arcOf, beam, blob, block, boat, brush, clock, dice, disc, dome, extrude, gabled, hill, loft, post, put, ringOf, road, spread, starOf, tower, tree } from '../kit/parts.js';

const BLUE = '#1b5fc4', NAVY = '#123a86', SKY = '#8cc4f2', WHITE = '#ffffff', PAPER = '#fff1d2', RED = '#d8322e', SUN = '#ff9a2e', INK = '#27303f', GREY = '#5c6474', STONE = '#a3957a', SHADE = '#6f6454', LIGHT = '#d8ccb0', ROOF = '#c9603a', IRON = '#4a5a6c';
const HOUSES = ['#f4c64e', '#e8714a', '#5d9fd8', '#fff1d8', '#d8504a', '#8fc2a4'], PI = Math.PI, BOTH = [-1, 1];

// A flat shape from the depth 0 to `to`. Y = the same on the ground or as a level plate
const flat = (b, pts, to, color, from = 0) => extrude(b, pts, { from, to, color });
const level = (b, pts, to, color, from = 0) => extrude(b, pts, { axis: 'y', from, to, color });
const rect = (x, y, a, b) => [[x, y], [a, y], [a, b], [x, b]];
// A line through points [x, y]
const line = (b, p, w, color) => p.slice(1).forEach((q, i) => beam(b, [p[i][0], p[i][1], 0], [q[0], q[1], 0], w, color));

// The outline of a stamp: a rectangle around x = 0 from y = 0 up, with a bite every p metres
const teeth = (w, h, p) => [[-w / 2, 0, 1, 0, w], [w / 2, 0, 0, 1, h], [w / 2, h, -1, 0, w], [-w / 2, h, 0, -1, h]].flatMap(([x, y, a, c, l]) => {
  const n = Math.round(l / p), q = l / n, out = [[x, y]];
  for (let i = 0; i < n; i++) for (const [t, d] of [[0.22, 0], [0.36, 0.35], [0.64, 0.35], [0.78, 0]]) out.push([x + (a * (i + t) - c * d) * q, y + (c * (i + t) + a * d) * q]);
  return out;
});

// The pictures of the stamps, between -1 and 1. F(colour, points) = an area, O(colour, x, y, rx, ry) = a round one, W(colour, y) = the sea up to y. Each lies on the one before.
// c = the dark colour, l = the light one
const PICS = [
  (F, O, W, c, l) => { F(SUN, starOf(14, 0.95, 0.68)); O(l, 0, 0, 0.58); O(SUN, 0, 0, 0.5); W(c, -0.7); }, // the sun
  (F, O, W, c, l) => { F(c, rect(-0.04, -0.5, 0.04, 0.95)); F(SUN, [[-0.6, -0.1], [0.55, -0.1], [0.7, 0.8], [-0.7, 0.8]]); F(l, rect(-0.62, 0.25, 0.6, 0.45)); F(c, [[-1, -0.1], [-0.6, -0.6], [0.6, -0.6], [1.03, 0], [0.5, -0.28], [-0.5, -0.28]]); W(SKY, -0.6); }, // a boat of the Douro
  (F, O, W, c, l) => { F(SUN, [[0.35, 0], [1, 0.55], [0.85, 0], [1, -0.55]]); F(SUN, [[-0.3, 0.2], [0.3, 0.8], [0.35, 0.2]]); O(l, -0.15, 0, 0.82, 0.5); O(c, -0.15, 0, 0.75, 0.43); O(l, -0.52, 0.1, 0.13); O(INK, -0.54, 0.1, 0.07); W(SKY, -0.8); }, // a fish
  (F, O, W, c, l) => { O(c, 0, 0, 0.9); O(SUN, 0, 0, 0.8); F(c, starOf(5, 0.84, 0.1)); F(c, starOf(5, 0.36, 0.29)); }, // a ball
  (F, O, W, c, l) => { // the pigeon with a letter
    O(SUN, 0.1, 0.1, 0.85); F(c, [[0.1, 0.1], [0.05, 0.98], [0.55, 0.66], [0.6, 0]]); O(l, 0.05, -0.05, 0.56, 0.32); F(l, [[0.4, 0.1], [1, 0.22], [0.9, -0.02], [1, -0.26], [0.45, -0.2]]);
    F(l, [[-0.28, 0.1], [-0.08, 1], [0.28, 0.76], [0.36, 0.45], [0.42, 0]]); O(l, -0.48, 0.2, 0.26); O(INK, -0.54, 0.25, 0.05); F(RED, [[-0.68, 0.26], [-0.95, 0.12], [-0.68, 0.1]]);
    F(c, rect(-1.12, -0.32, -0.5, 0.1)); F(l, rect(-1.08, -0.28, -0.54, 0.06)); F(c, [[-1.08, 0.06], [-0.81, -0.16], [-0.54, 0.06], [-0.81, -0.08]]);
  },
];
// A stamp w x h, standing at the origin with its picture to +z. low = metres at the bottom without a picture
const stamp = (b, w, h, k, dark, low = 0, p = 2.3) => {
  const m = w * 0.11, a = w / 2 - m, v = (h - low) / 2 - m, y = (low + h) / 2, s = Math.min(a, v) * 0.86, e = w * 0.035; let z = 0.8;
  const put2 = (c, pts) => { flat(b, pts, z + 0.05, c, z - 0.03); z += 0.05; }, F = (c, pts) => put2(c, pts.map(([x, q]) => [x * s, y + q * s]));
  extrude(b, teeth(w, h, p), { to: z, color: WHITE, edge: '#d5dbe6' }); put2(dark ? SUN : BLUE, rect(-a, y - v, a, y + v)); put2(dark ? BLUE : '#dcecff', rect(e - a, y - v + e, a - e, y + v - e));
  PICS[k](F, (c, x, q, rx, ry = rx) => F(c, ringOf(18, { x, z: q, rx, rz: ry })), (c, q) => put2(c, [[e - a, y - v + e], [a - e, y - v + e], ...Array.from({ length: 13 }, (_, i) => [(a - e) * (1 - i / 6), y + (q + i % 2 * 0.14) * s])]), dark ? SKY : BLUE, WHITE);
};
const letter = (b) => { block(b, -1.6, -1.1, -0.1, 1.6, 1.1, 0.1, WHITE); for (const s of BOTH) beam(b, [s * 1.6, 1.05, 0.1], [0, -0.1, 0.1], 0.16, BLUE); b.ball(0.34, { color: RED, at: [0, -0.1, 0.1], scale: [1, 1, 0.5] }, 8, 4); };
// A red letter box, 11 m high
const letterBox = (b) => {
  for (const [y, r, h, c] of [[0, 3.6, 1, INK], [1, 3.1, 8, RED], [8.6, 3.6, 0.7, '#a82220']]) post(b, 0, y, 0, r, h, c, r, 20); dome(b, { at: [0, 9.3, 0], r: 3.4, h: 1.7, seg: 20, rows: 4, color: RED });
  block(b, -2, 6.6, 0, 2, 7.6, 3.2, INK); block(b, -2.2, 7.6, 0, 2.2, 7.9, 3.6, WHITE); put(b, { at: [0, 4.2, 3.05] }, letter);
};
const plane = (b) => { level(b, [[0, 3], [-1.9, -2], [1.9, -2]], 0.15, WHITE); extrude(b, [[3, 0], [-2, 0], [-2, -1.1]], { axis: 'x', from: -0.1, to: 0.1, color: SKY }); };
// A wave of a postmark along x
const wavy = (x0, x1, z) => Array.from({ length: 41 }, (_, i) => [x0 + (x1 - x0) * i / 40, z + Math.sin(i * 0.8) * 0.8]);
const home = (b, x, y, z, i, h) => put(b, { at: [x, y, z], turn: 0.2 }, () => gabled(b, { w: 7, h, d: 8, top: 2.8, floors: 3, wall: HOUSES[i % 6], roof: ROOF, panes: NAVY }));

export default {
  id: 'porto',
  name: { de: 'Briefmarken-Bogen', en: 'The Stamp Sheet' }, hello: { de: 'OLÁ, PORTO!', en: 'OLÁ, PORTO!' }, colors: ['#1478d4', WHITE],
  look: { out: '#2466c0', wood: '#f0cd92', area: '#f08a3c' },
  mood: { like: 'south', low: '#b4dcf8', sun: [-0.6, 0.5, 0.56], mist: ['#d8ecf8', 0.0015, 6, 0.0004] }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 41, z: 32, h: 20 }),

  // The green hills of the Douro, the river with its boats, the iron bridge and houses in all colours
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#9cbc62'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#a9c76e' : '#8bb058');
    for (const [w, c] of [[39, '#e2cf9c'], [30, '#2f86cc']]) road(ground, [[420, -190], [170, -66], [104, 10], [58, 72], [-50, 92], [-240, 130]], w, c);
    for (const x of [250, -120]) hill(land, x, -330, { rx: 160, h: 36, color: '#7fa653', cap: '#94b560' });
    // the bridge: a high arch of iron with one road on top and one below
    put(land, { at: [142, 0, -30], turn: -0.86 }, (b) => {
      for (const z of [-3, 3]) put(b, { at: [0, 0, z] }, () => { for (const r of [20, 16]) line(b, arcOf([-29, 1, 0], [29, 1, 0], r, 14, true), 1.1, IRON); for (let i = -4; i < 5; i++) line(b, [[i * 7, Math.max(1, 17 - i * i * 1.2)], [i * 7, 22]], 0.5, IRON); });
      block(b, -46, 21.5, -4, 46, 23, 4, IRON); block(b, -32, 5, -4, 32, 6, 4, IRON); for (const s of BOTH) block(b, s * 33 - 3, 0, -5, s * 33 + 3, 21.4, 5, STONE);
    });
    for (const [x, z] of [[74, 50], [20, 80], [-60, 95]]) boat(land, x, z, 1.5, '#6b4128', WHITE);
    spread(rnd, 40, [80, -170, 230, 60], (x, z) => free(x, z, 12) && Math.abs(z + 1.25 * (x - 104) - 10) > 42 && (x < 125 || z > 0), (x, z, i) => home(land, x, 0, z, i, rnd(9, 15)));
    spread(rnd, 34, [-200, -200, 30, 40], (x, z) => free(x, z, 20), (x, z) => tree(land, x, z, rnd(1.3, 2.2), ['#5b9a45', '#6fae50']));
  },

  house({ ground, shell, lamp, sign }) {
    const x0 = -36, x1 = 46, Z = 33, low = 22, top = 37, W = 41, L = Math.hypot(Z * 2, top - low);
    // it stands on a stamp too, and the way of the fans is a postmark
    level(ground, teeth(W * 2 + 26, Z * 2 + 26, 5).map(([x, y]) => [x + 5, y - Z - 13]), 0, WHITE, -0.1); for (const [m, c] of [[9, '#3f86dc'], [6, '#dcecff']]) level(ground, rect(x0 - m, -Z - m, x1 + m, Z + m), 0, c, -0.1);
    for (const [r, c] of [[19, INK], [17.6, PAPER], [13, INK], [12, PAPER]]) disc(ground, -112, 0, r, r, c); for (const [r, q] of [[12.5, 1.3], [5.4, 4.4]]) level(ground, starOf(5, r, q).map(([x, z]) => [z - 112, x]), 0, INK, -0.1); // the postmark is a ball
    for (let i = -3; i < 4; i++) road(ground, wavy(-92, -50, i * 2.4), 0.8, INK);
    // the envelope: b lies on the slanting roof, y runs up to the rear edge
    extrude(shell, [[-Z, 0], [Z, 0], [Z, low], [-Z, top]], { axis: 'x', from: x0, to: x1, color: BLUE, edge: '#f6e3b8' });
    put(shell, { at: [5, low, Z], rot: [Math.atan2(top - low, Z * 2) - PI / 2, 0, 0] }, (b) => {
      flat(b, [[-W, L], [0, L * 0.17], [W, L]], 0.25, BLUE); for (const s of BOTH) beam(b, [s * W, 0, 0.1], [0, L * 0.5, 0.1], 0.8, '#cdb27c');
      for (let i = 0; i < 20; i++) flat(b, [[i * 4.1 - W, 0], [i * 4.1 - W + 2.6, 0], [i * 4.1 - W + 4, 3.6], [i * 4.1 - W + 1.4, 3.6]], 0.4, i % 2 ? RED : BLUE);
      put(b, { at: [0, L, 0.4], rot: [-0.03, 0, 0] }, () => { const q = -L * 0.72; flat(b, [[-W * 0.96, 0], [0, q], [W * 0.96, 0]], 0.9, WHITE); blob(b, [0, q + 8, 1.2], [8, 8, 1.6], RED, { e: 2.4, rows: 8 }); });
    });
    // the stamps, and a postmark that runs over them
    [20, 23, 19, 22, 20].forEach((h, i) => { for (const s of BOTH) put(shell, { at: [x0 + 8.2 + i * 16.4, 0, s * (Z + 0.3)], turn: s > 0 ? 0 : PI }, (b) => stamp(b, 15.4, h, [1, 0, 3, 2, 1][i], i % 2)); });
    for (const s of BOTH) { put(shell, { at: [x0 - 0.3, 0, s * 24.6], turn: -PI / 2 }, (b) => stamp(b, 15.4, 21, s > 0 ? 3 : 2, 1)); put(shell, { at: [x1 + 0.3, 0, s * 17], turn: PI / 2 }, (b) => stamp(b, 18, 22, s > 0 ? 0 : 1, s > 0)); }
    put(shell, { at: [-37, 0, 0], turn: -PI / 2 }, (b) => { stamp(b, 31, 41, 4, 1, 15, 3); for (const m of [1, 2]) flat(b, rect(1.4 * m - 15, 2, 15 - 1.4 * m, 41 - 1.4 * m), m * -0.06, m > 1 ? PAPER : BLUE, 0.2 * m); });
    put(shell, { at: [0, 16, Z + 1.62] }, (b) => { for (const r of [5, 3.6]) extrude(b, ringOf(26, { x: -3, rx: r }), { to: 0.05, color: GREY, holes: [ringOf(26, { x: -3, rx: r - 0.3 })] }); for (const y of [-2.4, 0, 2.4]) flat(b, [...wavy(2.5, 24, y), ...wavy(2.5, 24, y - 0.3).reverse()], 0.05, GREY); });
    // the gate, letter boxes, paper planes
    arcade(shell, [[-37.5, -9], [-37.5, 9]], { n: 1, h: 11.5, depth: 4.5, pier: 0.34, spring: 0.45, color: BLUE, edge: NAVY, pane: [lamp, '#ffd98a'] });
    sign({ at: [-39.2, 14.2, 0], w: 24, h: 4, back: RED });
    for (const s of BOTH) put(shell, { at: [-43, 0, s * 14], turn: -PI / 2, scale: 0.85 }, letterBox);
    for (const [x, y, z, t] of [[-26, 45, 12, -1.9], [22, 46, 20, 0.6], [8, 45, -12, 1.2], [-8, 41, 34, -0.8]]) put(shell, { at: [x, y, z], turn: t, scale: 1.7, rot: [-0.25, 0, 0.2] }, plane);
  },

  landmark: {
    name: { de: 'Clérigos-Turm', en: 'Clérigos Tower' }, at: [70, -190], turn: -0.15,
    build({ land, rnd }) {
      const up = (x, z) => Math.hypot(x / 46, z / 40);
      loft(land, [[-0.5, 46, 40, '#8bb058'], [6, 24, 20, '#c9b88c'], [6, 0, 0]], { seg: 20 });
      // the church behind the tower
      block(land, -6, 6, -30, 6, 16.3, -4, '#efe6d2'); blob(land, [0, 16, -17], [6.6, 4, 13], ROOF, { seg: 14, rows: 6 });
      // very slim, in floors that get smaller, each with a balcony, little balls on its corners and dark openings on all sides
      let y = 6; for (const [r, h] of [[4.8, 11], [4.5, 10], [4.2, 9], [3.2, 7], [2.3, 4.5]]) {
        const e = y + h; tower(land, { at: [0, 0], y, parts: [[h - 1.4, r, STONE], [0.6, r + 0.9, SHADE], [0.8, r + 0.6, LIGHT]] });
        for (let t = 0; t < 4; t++) put(land, { turn: t * PI / 2 }, (b) => {
          const q = r + 0.3; block(b, r - 0.6, y, r - 0.6, q, e - 1.45, q, LIGHT); post(b, q, e, q, 0.4, 1.2, SHADE); b.ball(0.7, { color: LIGHT, at: [q, e + 1.5, q] }, 6, 4);
          if (h === 7) clock(b, { at: [0, y + 2.8, 3.3], r: 2, turn: 0 }); else arcade(b, [[-r * 0.62, r], [r * 0.62, r]], { n: 1, y: y + h * 0.16, h: h * 0.62, depth: 0.4, pier: 0.34, spring: 0.6, color: LIGHT, edge: SHADE, pane: [b, INK] });
        });
        y = e;
      }
      dome(land, { at: [0, y, 0], r: 1.9, h: 2.8, seg: 12, rows: 4, color: SHADE, lantern: 0.7, tip: STONE }); post(land, 0, y + 5, 0, 0.2, 2.6, INK); block(land, -0.8, y + 6.4, -0.15, 0.8, y + 6.8, 0.15, INK);
      spread(rnd, 34, [-42, -24, 42, 38], (x, z) => up(x, z) > 0.5 && up(x, z) < 0.95 && (z > 0 || Math.abs(x) > 24), (x, z, i) => home(land, x, 12 - 12 * up(x, z), z, i, rnd(7, 10)));
    },
  },

  // Every block is a stamp: blue with white dots and a white frame
  stands({ tier, rail, ribbon, niche, solid }) {
    const sides = ['left', 'right'], color = ['#c9d8ec', '#dfe9f6'];
    const paint = (u, row, side) => { const c = Math.abs((u + (side === 'far' ? 21 : 36.5)) % 14 - 7); return row < 1 || row > 5 || c > 5.6 || (row % 2 < 1 && Math.round(c) % 3 < 1) ? WHITE : BLUE; };
    const e = tier({ rows: 7, corner: false, paint, color, edge: BLUE });
    tier({ at: e.d + 0.7, rows: 3, y: e.y + 2.8, rise: 0.72, sides, corner: false, paint: (u) => (Math.floor((u + 40) / 3) % 2 ? BLUE : WHITE), color, float: 1, edge: BLUE });
    rail(e.d + 0.6, e.y + 3.7, WHITE, { sides, t: 0.14 }); ribbon(e.d + 0.56, e.y + 1.7, 1.1, [BLUE, WHITE, RED, WHITE], { sides, len: 1.3 });
    niche(solid, (b, q) => {
      letterBox(b); // letters fly out of it
      [[2.6, 9.5, 4.4], [-3, 11.6, 3.6], [0.4, 13.4, 2.6], [4.6, 13, 1], [-5, 8.4, 3]].forEach(([x, y, z], i) => put(b, { at: [x * q, y, z], rot: [0.3 - i * 0.2, 0, i - 1.6] }, letter));
    });
  },

  // White paper over a wall of blue tiles, stamps on it, and the envelope from inside
  room(r) {
    const { X, Z, H, lamps, beams } = r, m = [(X - 45) / 2, H + 4.1, 0];
    r.plain({ color: '#3f86dc', side: PAPER, band: BLUE, y: 3.4, h: 6.8 }); r.band(H - 0.5, 1, BLUE, { t: 0.1 });
    r.mural({ from: 19, to: 45, y0: 6, y1: 17, out: 1.05 }); r.on('far', (b) => put(b, { at: [32, 4.6, 0] }, () => flat(b, teeth(29.4, 13.8, 1.8), 0.9, WHITE)));
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let i = 0; i < 5; i++) put(b, { at: [s === 'left' ? l - 7 - i * 11 : 7 + i * 11, 11, 0] }, () => stamp(b, 8, 8, [3, 0, 1, 2, 3][i], i % 2, 0, 1.6)); });
    // the lining with its pattern, the folds as lines of light, the seal in the middle
    r.shell((u, v) => 10 * Math.min(u, 1 - u, v, 1 - v), { nx: 14, nz: 14, color: (i, k) => ((i + k) % 2 ? BLUE : (i - k) % 4 ? '#2f78da' : SKY) });
    for (const x of [-44, X - 0.4]) for (const z of [-Z, Z]) beam(lamps, [x, H - 0.5, z * 0.99], m, 0.7, '#fff6dc');
    blob(beams, m, [4.6, 0.8, 4.6], RED, { rows: 6 });
    for (const x of [-24, -11, 9, 22]) for (const z of [-15, 0, 15]) put(lamps, { at: [x, H - 1.6, z], turn: PI / 2 + z * 0.02 }, plane);
  },

  // The evening on the river: houses in all colours, the tower, the bridge and the boats
  art: [1024, 512],
  mural(g) {
    const { box, disk, poly, sky } = brush(g), rnd = dice(7), w = 1024; g.scale(1, 512 / 432); // it hangs 26 x 11 m
    sky(w, 432, '#ff8a3c', '#ffe9a8'); disk('#fff3c0', 250, 180, 92); disk(SUN, 250, 180, 74); disk('#7fae62', 60, 420, 420, 210); disk('#8fba66', 900, 420, 420, 190);
    for (let i = 0; i < 88; i++) { const k = i / 24 | 0, x = (i % 24) * 45 - k * 17, y = 222 + k * 26 + rnd(0, 16); if (x > 640 && k < 2) continue; box(HOUSES[(i * 5 + k) % 6], x, y, 40, 140); poly(ROOF, [[x - 4, y], [x + 20, y - 18], [x + 44, y]]); for (const q of [7, 24]) box(NAVY, x + q, y + 9, 9, 13); }
    let y = 318; for (const [r, t] of [[36, 62], [33, 53], [29, 45], [21, 34], [14, 19]]) { box(STONE, 512 - r, y -= t, r * 2, t); box(LIGHT, 506 - r, y, r * 2 + 12, 7); box(INK, 503, y + 16, 18, t * 0.5); } disk(SHADE, 512, 99, 12, 16); box(INK, 510, 66, 4, 20); box(INK, 504, 71, 16, 4);
    box('#2f86cc', 0, 352, w, 80); for (let i = 0; i < 30; i++) box(SKY, rnd(0, w), rnd(360, 426), rnd(20, 60), 4);
    poly(IRON, arcOf([650, 356, 0], [960, 356, 0], -112, 16, true), 12); for (const q of [226, 330]) box(IRON, 620, q, 404, 10); for (let x = 650; x < w; x += 31) box(IRON, x, 232, 4, Math.min(112, 8 + (x - 805) ** 2 / 200));
    for (const x of [170, 390, 800]) { box(INK, x - 2, 288, 5, 92); poly(WHITE, [[x - 34, 366], [x + 34, 366], [x + 42, 300], [x - 42, 300]]); box(SUN, x - 38, 326, 76, 14); poly('#6b4128', [[x - 78, 368], [x - 46, 398], [x + 46, 398], [x + 82, 362], [x + 40, 378], [x - 40, 378]]); }
  },
};
