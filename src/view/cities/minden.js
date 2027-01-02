// Minden: the Schleifen-Arena. The club is called Grün-Weiß Danke, and its stadium is a huge thank-you present with a green bow.
// White paper with hearts, a ribbon over all sides, a door of paper that is folded open, and a golden tag with the name.
// Higher, with curled ribbons and balloons in size 2. In size 3 a pile of three presents, each with its own paper.
// Inside: white paper, hearts of light under the roof, a ribbon across all stands, and piles of presents in the corners.
import { arcade, blob, block, brush, copies, disc, extrude, face, field, gabled, loft, onWall, post, poplar, put, quad, ringOf, road, sidesOf, spread, statue, tree, tube, wallsOf } from '../kit/parts.js';

const PI = Math.PI, WHITE = '#ffffff', GREEN = '#0f9d4c', DARK = '#08733a', LIGHT = '#43c46e', MINT = '#c9efcf', GOLD = '#ffc933', STONE = '#c4ab80', SHADE = '#8f7a56', BLUE = '#3c9ad6', WOOD = '#3c8746';
// patterns of the paper: hearts, dots, diamonds
const HEART = [[0, -1], [0.8, -0.1], [0.98, 0.4], [0.75, 0.82], [0.3, 0.85], [0, 0.5], [-0.3, 0.85], [-0.75, 0.82], [-0.98, 0.4], [-0.8, -0.1]], DOT = ringOf(8, { rx: 0.7 }), DIAMOND = [[0, -1], [0.6, 0], [0, 1], [-0.6, 0]];
const shape = (b, pts, x, y, s, color, z = 0.06) => face(b, pts.map(([u, v]) => [x + u * s, y + v * s, z]), [0, 0, 1], color);

// Satin ribbon: at(t, s) = a point, t 0..1 along it, s -1..1 across it. Seen from both sides, white edges
function satin(b, n, at, back = '#0b8541') {
  const S = [-1, -0.84, -0.25, 0.25, 0.84, 1], c = [WHITE, GREEN, LIGHT, GREEN, WHITE];
  for (let i = 0; i < n; i++) c.forEach((color, k) => { const p = at(i / n, S[k]), q = at((i + 1) / n, S[k]), r = at((i + 1) / n, S[k + 1]), s = at(i / n, S[k + 1]); quad(b, p, q, r, s, color); quad(b, s, r, q, p, color === WHITE ? WHITE : back); });
}
// A bow: loops of the length 1, about 0.7 high. pairs = 1 or 2 pairs of loops
function bow(b, scale, at, turn = 0, pairs = 2, n = 20) {
  put(b, { at, scale, turn }, () => {
    for (let k = 0; k < pairs * 2; k++) put(b, { turn: k * PI + (k > 1 ? PI / 2 : 0), scale: k > 1 ? 0.72 : 1 }, () => satin(b, n, (t, s) => {
      const a = t * PI * 2, x = (1 - Math.cos(a)) / 2, w = Math.sin(a / 2); return [x, 0.06 + x * 0.4 + Math.sin(a) * w * 0.38, s * (0.08 + 0.36 * w)];
    }));
    blob(b, [0, 0.12, 0], [0.15, 0.15, 0.17], LIGHT, { e: 3, seg: 10, rows: 7 });
  });
}
// A present around the origin: half sizes x, z, height h, rib = half width of the ribbon, g = metres between the motifs
function gift(b, x, z, h, { paper = WHITE, ink = GREEN, pts = HEART, rib = 2, g = 5, s = 1 } = {}) {
  block(b, -x, 0, -z, x, h, z, paper);
  const print = (q, w, l, y0) => { const n = Math.floor(w / g), m = Math.floor(l / g); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const u = (i + 0.5 + (k % 2 ? 0.25 : -0.25)) * w / n - w / 2, v = (k + 0.5) * l / m + y0; if (Math.abs(u) > rib + s && (!y0 || Math.abs(v) > rib + s)) shape(q, pts, u, v, s, ink); } };
  for (const wall of Object.values(wallsOf(-x, -z, x, z))) onWall(b, wall, (q, w) => put(q, { at: [w / 2, 0, 0] }, () => { print(q, w, h, 0); for (const [r, c, d] of [[rib, WHITE, 0.3], [rib * 0.84, GREEN, 0.4]]) block(q, -r, 0, -d, r, h + d, d, c); }));
  put(b, { at: [0, h, 0], rot: [-PI / 2, 0, 0] }, () => print(b, x * 2, z * 2, -z));
  for (const [r, c, d] of [[rib, WHITE, 0.3], [rib * 0.84, GREEN, 0.4]]) { block(b, -x, h, -r, x, h + d, r, c); block(b, -r, h, -z, r, h + d + 0.02, z, c); }
}
const river = (z) => 110 - 50 * Math.tanh(z / 70); // the Weser comes through the gap between two hills

export default {
  id: 'minden',
  name: { de: 'Schleifen-Arena', en: 'Big Bow Arena' }, hello: { de: 'DANKE SCHÖN!', en: 'THANK YOU!' }, colors: ['#1f9d55', WHITE],
  look: { out: '#2aa862', wood: '#efc88e', area: '#ee7a4a' },
  mood: { like: 'day', mist: ['#d8ecf8', 0.002, 7, 0.0003] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The Weser, and the canal that crosses it on a bridge with ships on it
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#a9d672'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#b9df84' : '#9acb66');
    const way = Array.from({ length: 24 }, (_, i) => [river(i * 30 - 400), i * 30 - 400]); road(ground, way, 24, '#e6dcae'); road(ground, way, 18, BLUE);
    road(ground, [[-170, 0], [-40, 0]], 13, '#f6e7bd');
    loft(land, [[-0.5, 62, 75, WOOD], [14, 40, 50, '#4a964e'], [22, 15, 20, '#4a964e'], [24, 0, 0]], { seg: 16, at: [232, 0, -165] });
    onWall([land, glow], [[-260, 64], [260, 98]], ([b, l], w) => {
      const c = 324; // where the river is
      for (const [a, e] of [[0, c - 17], [c + 17, w]]) extrude(b, [[-13, -0.5], [-6.5, 5], [6.5, 5], [13, -0.5]], { axis: 'x', from: a, to: e, color: '#8cc45c' });
      for (const s of [0, 1]) put(b, { at: [c, 0, 0], turn: s * PI }, () => arcade(b, [[-18, 5.3], [18, 5.3]], { n: 3, h: 5.6, depth: 1.4, pier: 0.28, spring: 0.25, color: STONE, edge: SHADE }));
      block(b, c - 18, 4, -5.4, c + 18, 5, 5.4, SHADE); block(l, 0, 4.9, -5, w, 5.2, 5, BLUE);
      for (const [x, c1] of [[c - 62, DARK], [c + 6, '#c8402f'], [c - 190, '#2b5f94']]) put(b, { at: [x, 5, 0] }, () => {
        extrude(b, [[-15, -3], [11, -3], [16, 0], [11, 3], [-15, 3]], { axis: 'y', from: 0, to: 2.2, color: '#d9b482', edge: c1 }); block(b, -14, 2, -2.2, -9, 5.4, 2.2, WHITE); block(b, -14.5, 5.4, -2.6, -8.5, 5.9, 2.6, c1);
        for (let i = 0; i < 3; i++) put(b, { at: [i * 5.4 - 4.5, 2.2, 0] }, () => gift(b, 1.9, 1.9, 2.6, { rib: 0.4, g: 9, paper: [WHITE, GOLD, MINT][i] }));
      });
    });
    // the town
    const homes = []; spread(rnd, 20, [-200, -190, -12, -95], (x, z) => homes.every((h) => Math.hypot(h.at[0] - x, h.at[2] - z) > 15), (x, z) => homes.push({ at: [x, 0, z], turn: rnd(-0.5, 0.2), scale: rnd(0.9, 1.3) }));
    copies(land, homes, (b) => gabled(b, { h: 7 }));
    spread(rnd, 46, [-200, -210, 250, 150], (x, z) => free(x, z, 18) && Math.abs(x - river(z)) > 17 && Math.abs(z - 81 - x * 0.065) > 17 && Math.hypot(x - 62, z + 146) > 62 && Math.hypot(x - 232, z + 165) > 70 && !(x < 20 && z < -80), (x, z, i) => (i % 4 ? tree(land, x, z, rnd(1.3, 2.1), ['#4f9a48', '#63ad52']) : poplar(land, x, z, rnd(1.1, 1.5))));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 41, 52), Z = pick(23, 29, 37), h = pick(12, 16, 13), mid = (x1 - 37) / 2, L = x1 - mid;
    // it stands on a paper doily, with daisies around it
    ringOf(pick(30, 36, 44), { x: mid, rx: L + 9, rz: Z + 8, e: 7 }).forEach(([x, z], i) => { disc(ground, x, z, 4.6, 4.6, '#fff8e6', 0, 14); disc(ground, x, z, 1.5, 1.5, i % 2 ? GREEN : GOLD, 0, 8); });
    extrude(ground, ringOf(40, { x: mid, rx: L + 8, rz: Z + 7, e: 7 }), { axis: 'y', to: 0, color: '#fff8e6' }); field(ground, -60, -6.5, -36, 6.5, '#f6e7bd');
    put(shell, { at: [mid, 0, 0] }, () => gift(shell, L, Z, h, { rib: pick(3, 3.8, 4), g: pick(5.4, 5.6, 6.2), s: 1.3 }));
    let top = h;
    if (size > 2) for (const [x, z, k, turn, o] of [[34, 27, 8.5, 0.1, { paper: LIGHT, ink: WHITE, pts: DOT, s: 1.3 }], [24, 18, 6, -0.12, { paper: '#e9f7a8', ink: GREEN, pts: DIAMOND, s: 1.2 }]]) { put(shell, { at: [mid + 4, top, 0], turn }, () => gift(shell, x, z, k, { rib: 3, g: 4.6, ...o })); top += k; }
    const b = pick(21, 27, 25); bow(shell, [b, b * pick(0.95, 1.05, 0.9), b], [mid + (size > 2 ? 4 : 0), top + 0.3, 0], -0.15);
    // the door: the paper is open and folded to both sides
    const H = pick(8, 9.5, 10), W = pick(6.5, 7, 7.5);
    block(lamp, -37.5, 0, -W, -36, H, W, '#ffe7a0');
    for (const s of [-1, 1]) put(shell, { at: [-37.4, 0, s * W], turn: -s * 2.3 }, () => { extrude(shell, [[0, 0], [5.6, 0], [3, H * 0.5], [5, H * 0.72], [0, H]], { from: -0.15, to: 0.15, color: LIGHT, edge: WHITE }); });
    put(shell, { at: [-37.4, H, 0], turn: -PI / 2, rot: [0.5, 0, 0] }, () => extrude(shell, [[-W, 0], [W, 0], [W * 0.5, 2.6], [0, 1.4], [-W * 0.5, 2.6]], { from: -0.1, to: 0.15, color: LIGHT, edge: WHITE }));
    // the golden tag
    const w = pick(12, 15, 18), t = w * 0.16, y = H + pick(3.6, 4.4, 5);
    onWall(shell, [[-41, -w / 2], [-41, w / 2]], (q) => { extrude(q, [[-1, y - t], [w + 1, y - t], [w + 4, y - t * 0.4], [w + 4, y + t * 0.4], [w + 1, y + t], [-1, y + t]], { from: -0.5, to: 0, color: GOLD, edge: '#d99a1c' }); shape(q, DOT, w + 2.2, y, 0.9, WHITE); });
    tube(shell, [[-41.2, y, w / 2 + 2.2], [-40, h + 1, w / 2 + 1], [-36, h + 1, w / 4], [mid, top + 1, 0]], 0.25, GREEN);
    sign({ at: [-41.1, y, 0], w, h: t * 1.75, back: GOLD, ink: DARK });
    // curled ribbons down the long side
    if (size > 1) for (const x of pick([], [-24, -12, 18, 30], [-26, -14, 27, 39])) satin(shell, 44, (p, s) => { const a = p * PI * 8; return [x + Math.cos(a) * 2, h - p * (h - 2.5) + s * 0.95, Z + 2.4 + Math.sin(a) * 2]; });
    // little presents and balloons beside the front
    for (const s of [-1, 1]) {
      const z = s * (Z + pick(3, 3.5, 1.4)), k = pick(2.2, 2.8, 3.2), c = x1 - 15;
      put(shell, { at: [-37, 0, z], turn: s * 0.3 }, () => { gift(shell, k, k, k * 1.7, { paper: s > 0 ? GOLD : LIGHT, ink: WHITE, pts: DOT, rib: 0.7, g: 1.9, s: 0.5 }); bow(shell, k * 1.3, [0, k * 1.7, 0], 0.6, 1, 10); });
      if (size > 1 && s > 0) for (let i = 0; i < 7; i++) { const a = [c + (i % 3) * 2.6 - 2, h + 7 + i * 1.5, Z - 1 + (i % 2 ? 2 : -2)]; tube(shell, [[c, h, Z - 2], a], 0.09, DARK, { seg: 3 }); blob(shell, a, [1.9, 2.3, 1.9], [GREEN, WHITE, GOLD][i % 3], { taper: -0.2, seg: 10, rows: 7 }); }
    }
  },

  // The monument at the Porta Westfalica: a canopy of stone with a crown, on the edge of a steep wooded hill
  landmark: {
    name: { de: 'Kaiser-Wilhelm-Denkmal', en: 'Emperor William Monument' }, at: [62, -146], turn: -0.25,
    build({ land, rnd }) {
      const slope = (r) => (r > 34 ? (56 - r) * 0.5 : 11 + (34 - r) * 0.7);
      loft(land, [[-0.5, 56, 56, WOOD], [11, 34, 34, '#4a964e'], [20, 21, 21, '#8cb866'], [20, 0, 0]], { seg: 20 });
      spread(rnd, 130, [-54, -54, 54, 54], (x, z) => { const r = Math.hypot(x, z); return r > 24 && r < 53 && (Math.abs(x) > 7 || z < 0); }, (x, z, i) => land.ball(rnd(2.6, 4), { color: ['#2f7a3e', '#3f9149', '#58a550'][i % 3], at: [x, slope(Math.hypot(x, z)) + 1.5, z] }, 6, 4));
      // the round terrace with its arches, and the long stairs
      const ring = (n, r, off = 0) => ringOf(n * 2, { rx: r }).filter((_, i) => i % 2 === off);
      loft(land, [[14, 18, 18, SHADE], [24, 17, 17, STONE], [24, 0, 0]], { seg: 24 }); for (const w of sidesOf(ring(12, 18))) arcade(land, w, { n: 1, y: 15, h: 9.6, depth: 1, pier: 0.4, color: STONE, edge: SHADE, pane: [land, '#5c4c34'] });
      for (let i = 0; i < 12; i++) block(land, -5, Math.max(-0.5, 20 - i * 2), 17 + i * 2.6, 5, 23 - i * 1.75, 20 + i * 2.6, i % 2 ? STONE : '#dcc9a0');
      // the canopy: six arches, six pillars with pointed tops, a steep dome and the crown
      const six = ring(6, 10.5, 1); for (const w of sidesOf(six)) { arcade(land, w, { n: 1, y: 24, h: 13, depth: 1.6, pier: 0.42, spring: 0.52, color: STONE, edge: SHADE }); onWall(land, w, (b, l) => extrude(b, [[l * 0.2, 0], [l * 0.8, 0], [l / 2, 4]], { to: 1.8, color: STONE, edge: SHADE }), 37); }
      for (const [x, z] of ring(6, 12, 1)) { post(land, x, 24, z, 2.9, 14, '#dcc9a0', 2, 6); loft(land, [[0, 2.3, 2.3], [5, 0, 0]], { seg: 6, color: SHADE, at: [x, 38, z] }); }
      loft(land, [[0, 12.2, 12.2, '#dcc9a0'], [1, 11.4, 11.4, SHADE], [4, 10, 10, STONE], [7.4, 7.6, 7.6, SHADE], [10, 4.6, 4.6, STONE], [10.6, 3.6, 3.6]], { seg: 12, at: [0, 37, 0] });
      loft(land, [[0, 3.8, 3.8, '#dcc9a0'], [1, 3.2, 3.2, SHADE], [3, 3.6, 3.6, STONE], [4.6, 2, 2, STONE], [5.2, 0, 0]], { seg: 12, at: [0, 47.4, 0] }); block(land, -0.25, 52, -0.25, 0.25, 54.6, 0.25, SHADE); block(land, -0.9, 53.2, -0.25, 0.9, 53.7, 0.25, SHADE);
      block(land, -2, 24, -2, 2, 26.5, 2, '#dcc9a0'); put(land, { at: [0, 26.5, 0], scale: 8 }, (b) => statue(b, { color: '#3c6b5c', robe: true, right: [0.3, 0.72, 0.2] }));
    },
  },

  // White seats like paper. One green ribbon runs around all stands, a second one comes down behind the goal: together they are the ribbon of a present
  stands({ tier, niche, pick, size, rail, ribbon, solid }) {
    const sides = ['left', 'right'], rows = pick(5, 6, 6), color = ['#a5dbb5', '#b6e5c3'], edge = WHITE, corner = false;
    const paint = (u, row, side) => ((side === 'far' && Math.abs(u) < 1.9) || (row > 1 && row < 4) ? GREEN : WHITE);
    const low = tier({ rows, run: 1, rise: 0.58, sides: size > 1 ? 'all' : sides, corner, paint, color, edge });
    rail(0.2, 1.35, GREEN, { gaps: true, t: 0.2, h: 0.3 });
    niche(solid, (b) => {
      const a = pick(2.1, 2.9, 4.2), k = pick(3.6, 3.8, 4.6), o = { rib: a * 0.17, g: a * 0.55, s: a * 0.13 };
      gift(b, a, a, k, { ...o, paper: GOLD, ink: WHITE, pts: DOT }); put(b, { at: [0, k, 0], turn: 0.3 }, () => gift(b, a * 0.72, a * 0.72, k * 0.75, { ...o, g: a * 0.45 })); bow(b, a * 0.95, [0, k * 1.75, 0], 0.2, 2, 14);
    });
    if (size < 3) return;
    tier({ at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, corner, paint, color, float: 1, edge });
    rail(low.d + 0.6, low.y + 3.7, WHITE, { sides, t: 0.14 }); ribbon(low.d + 0.56, low.y + 1.6, 1.2, [GREEN, GREEN, WHITE, LIGHT, WHITE], { sides, len: 0.9 });
  },

  // White paper with hearts, the ribbon on all walls, and hearts of light
  room(r) {
    const { pick, size, X, Z, H, walls, lamps, beams } = r, y0 = pick(1.2, 5.3, 5.5), y1 = y0 + pick(7, 7.6, 9), band = y0 + pick(3, 3, 7.6);
    r.plain({ color: '#eef6ea' });
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { for (let x = 2; x < l; x += 3.6) for (let k = 0; k * 3 < H - 2; k++) shape(b, HEART, x + (k % 2) * 1.8, k * 3 + 2, 0.75, k % 2 ? LIGHT : '#8edba2', 0.04); });
    r.band(band, 2.1, GREEN, { t: 0.16 }); for (const s of [-1, 1]) r.band(band + s * 1.2, 0.25, WHITE, { t: 0.2 });
    r.mural({ from: pick(6, 8, 11), to: 2 * Z - pick(6, 8, 11), y0, y1, frame: GREEN, out: 0.7 });
    if (size > 1) bow(walls, [5, 4, 2], [X - 1.7, y1 - 0.4, 0], PI / 2, 1, 12);
    r.ceiling('#e2f8e4');
    for (const [q, c, y] of [[2, WHITE, 0.3], [1.5, GREEN, 0.45]]) { block(beams, -45, H - y, -q, X, H, q, c); block(beams, 4 - q, H - y, -Z, 4 + q, H, Z, c); }
    for (let x = -20; x < X - 3; x += 8) for (const z of pick([-9, 9], [-15, -7, 7, 15], [-21, -12, 12, 21])) put(lamps, { at: [x, H - 0.8, z], rot: [PI / 2, 0, 0], turn: PI / 2 }, () => shape(lamps, HEART, 0, 0, 2.2, '#fff8e0'));
  },

  // Two hands make a heart with a handball in it. Far away from them the monument stands on its hill above the river
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4fb0ee', '#e4f7ff'); for (const x of [70, 480, 620, 960]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 46 + (x % 3) * 12, q ? 14 : 22);
    disk(WOOD, 260, 268, 300, 82); disk('#4a964e', 810, 262, 260, 96); box('#9acb66', 0, 226, w, 30);
    poly(BLUE, [[610, 204], [628, 204], [700, h], [560, h]]);
    for (let i = 0; i < 24; i++) disk(i % 2 ? '#2f7a3e' : '#58a550', i * 43 + 10, 214 + (i % 3) * 7, 20, 16);
    g.save(); g.translate(170, -58); g.scale(1.25, 1.25); poly(STONE, [[460, 226], [470, 202], [554, 202], [564, 226]]); box('#5c4c34', 484, 148, 56, 54); for (const x of [484, 512, 540]) { box(STONE, x - 6, 140, 12, 62); poly(SHADE, [[x - 7, 140], [x, 124], [x + 7, 140]]); }
    poly(DARK, [[498, 200], [498, 172]], 7); box(STONE, 476, 136, 72, 14); poly(SHADE, [[480, 136], [498, 106], [526, 106], [544, 136]]); box(STONE, 500, 96, 24, 12); poly(SHADE, [[500, 96], [512, 82], [524, 96]]); g.restore();
    disk(GOLD, 270, 142, 42); disk(DARK, 270, 142, 13); for (let i = 0; i < 5; i++) { const a = i * PI / 2.5 + 0.3; poly(DARK, [[270, 142], [270 + Math.cos(a) * 39, 142 + Math.sin(a) * 39]], 5); }
    for (const [q, c, d] of [[-1, '#f2bd94', '#d99a70'], [1, '#9c6240', '#7c4a2e']]) {
      const at = (p) => p.map(([x, y]) => [270 + q * x, y]), up = [[146, 150], [148, 110], [132, 64], [100, 34], [62, 24], [26, 34], [0, 58]];
      poly(c, at([[146, 140], [112, 178], [58, 212], [12, 234]]), 28); poly(c, at([[150, 158], [148, 110]]), 48); for (const m of [1.1, 0.98, 0.86, 0.74]) { const p = at(up.map(([x, y]) => [Math.max(75 + (x - 75) * m, 11), 134 + (y - 134) * m])); poly(d, p, 20); poly(c, p, 15); }
      poly(GREEN, at([[330, 274], [186, 174]]), 62); poly(WHITE, at([[146, 192], [182, 140]]), 11);
    }
  },
};
