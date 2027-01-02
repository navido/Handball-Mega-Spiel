// Paris: the Kronen-Arena. The building IS the crown of His Majesty, and it lies on an island in the Seine: a band of white fur with black
// spots at the foot, a golden wall that grows into eight high points with pearls, jewels that shine as windows, and inside the points a cushion of navy velvet.
// The hall is the inside of the crown: golden walls with jewels, folds of velvet under the roof, fur along the upper tier, and two golden points in the corners.
// European club: only the big size. The landmark is the cathedral Notre-Dame, on the same island.
import { arcade, beam, block, brush, copies, disc, extrude, loft, nave, onWall, path, post, put, quad, ringOf, road, spread, tree, tube, windows } from '../kit/parts.js';

const { PI, cos, sin, abs, round, atan2 } = Math, TAU = PI * 2, NAVY = '#24367f', BLUE = '#3450ae', RED = '#dc2f40', DARK = '#8f1628', GOLD = '#f2b52e', DEEP = '#c98614', SHINE = '#ffdb70', PEARL = '#fff8ee', INK = '#1d1a2a', STONE = '#e6d5b0', SHADE = '#ab9870', LEAD = '#566a86', PANE = '#34466e';
const RUBY = [DARK, RED, '#ff8a8a'], SAPPHIRE = ['#1d3f9c', '#3f78e6', '#a8ccff'], STREET = '#d8c8a4', TREES = ['#4f9048', '#6aa84e'], CARPET = '#c93a46';

const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const pearl = (b, r, at = [0, 0, 0], color = PEARL) => b.ball(r, { color, at }, r > 1 ? 14 : 6, r > 1 ? 9 : 4);
// a skin of n x m fields: at(u, v) = point, u runs around against the clock, v upwards. It looks to the outside, with back to the inside
const skin = (b, n, m, at, color, back) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = [at((i + 1) / n, j / m), at(i / n, j / m), at(i / n, (j + 1) / m), at((i + 1) / n, (j + 1) / m)]; quad(b, ...(back ? p.reverse() : p), color(i, j)); } };
// a jewel in a golden frame with pearls, 1 = its radius, looks to +z
const gem = ([b, l], c = RUBY, n = 8) => put([b, l], { rot: [PI / 2, 0, 0] }, ([q, g]) => {
  loft(q, [[-0.3, 1.4, 1.4, GOLD], [0.3, 1.4, 1.4, SHINE], [0.4, 1, 1]], { seg: 16 }); loft(g, [[0.2, 1.05, 1.05, c[0]], [0.5, 0.82, 0.82, c[1]], [0.62, 0.52, 0.52, c[2]], [0.62, 0, 0]], { seg: 8 });
  for (const [x, z] of ringOf(n, { rx: 1.24 })) pearl(q, 0.17, [x, 0.35, z]);
});
// one point of a crown as a flat outline, w = half width, h = height
const spike = (w, h, x) => [[-1, 0], [1, 0], [0.5, 0.3], [0.2, 0.65], [0, 1], [-0.2, 0.65], [-0.5, 0.3]].map(([u, v]) => [x + u * w, 2.1 + v * h]);
const ermine = (b) => { post(b, 0, -1.4, 0, 0.45, 1.5, INK, 0.05, 5); for (const s of [-1, 0, 1]) pearl(b, 0.27, [s * 0.6, s ? 0.5 : 0.95, 0], INK); };
// the same spot, flat and small, for the fur inside
const spot = (b) => { for (const [x, y, w, h] of [[0, -0.5, 0.3, 0.8], [-0.55, 0.45, 0.24, 0.28], [0, 0.85, 0.24, 0.28], [0.55, 0.45, 0.24, 0.28]]) quad(b, [x - w, y, 0], [x, y - h, 0], [x + w, y, 0], [x, y + h, 0], INK); };

// the crown: middle, half sizes, and a point on it. u = 0..1 around, k = part of the radius
const CX = 4, RX = 44, RZ = 35.5, on = (u, k, y) => [CX + cos(u * TAU) * RX * k, y, sin(u * TAU) * RZ * k];
const place = (u, k, y, scale) => ({ at: on(u, k, y), turn: atan2(cos(u * TAU) * RZ, sin(u * TAU) * RX), scale });
const flare = (y) => 0.93 + 0.11 * ((y - 8) / 26) ** 2;
const top = (u) => { const s = u * 8, d = abs(s - round(s)) * 4; return d < 1 ? 21 + 13 * (1 - d) ** 1.35 : 21 + 5.5 * (d - 1) ** 1.35; };

export default {
  id: 'paris',
  name: { de: 'Kronen-Arena', en: 'Crown Arena' }, hello: { de: 'SALUT!', en: 'SALUT!' }, colors: [NAVY, RED],
  look: { out: '#2c3f92', wood: '#f0cd94', area: '#d8404a' },
  mood: { like: 'gold', top: '#3a74c8', low: '#ffdcb0', light: '#ffdeb0', mist: ['#ffe2c0', 0.003, 6, 0.0005] }, light: 'warm', floor: 'gold',
  hall: () => ({ x: 43, z: 33, h: 19 }),

  // The Seine with its island, stone quays, boats, and the pale houses of Paris with roofs of zinc
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8dbb62');
    const ring = ringOf(48, { x: 48, z: -118, rx: 150, rz: 204, e: 3 });
    for (const [m, c] of [[10, STREET], [0, '#3f93c4']]) for (const p of [[[-80, 62], [-420, 190]], [...ring, ...ring.slice(0, 2)]]) road(ground, p, 32 + m, c);
    // the bridge of the fans, and one with arches
    for (const z of [-8.6, 8.6]) { block(land, -124, 0, z - 0.6, -80, 1.4, z + 0.6, STONE); for (let x = -124; x < -79; x += 11) { block(land, x - 0.8, 0, z - 0.8, x + 0.8, 4, z + 0.8, SHADE); pearl(glow, 1, [x, 4.8, z], '#fff0b8'); } }
    arcade(land, [[112, 14], [158, 60]], { n: 4, h: 7, depth: 9, spring: 0.15, color: STONE, edge: SHADE });
    // boats with lamps
    [7, 10, 13, 16].forEach((i, k) => onWall([land, glow], [ring[i + 1], ring[i]], ([b, l]) => {
      loft(b, [[-0.3, 9, 2.6, k % 2 ? NAVY : RED], [1.6, 11, 3.3, PEARL], [2, 11, 3.3, '#d9a866'], [2, 0, 0]], { seg: 14 }); block(l, -6, 2, -2, 5, 4, 2, SHINE); block(b, -6.6, 4, -2.4, 5.6, 4.5, 2.4, PEARL);
      for (let q = -4; q < 5; q++) pearl(l, 0.45, [q * 2.3, 5.6 + q * q * 0.07, 0], q % 2 ? GOLD : '#ff6a6a'); for (const q of [-9.4, 9.4]) post(b, q, 1.5, 0, 0.18, 5.2, NAVY);
    }));
    const at = []; for (let i = 0; i < 12; i++) at.push([i * 24 - 130 + (i > 5 ? 110 : 0), -345 - i % 3 * 7, 0]); for (let i = 0; i < 7; i++) at.push([-142 - i * 4, -44 - i * 23, 1.3]);
    copies(land, at.map(([x, z, turn], i) => ({ at: [x, 0, z], turn, scale: [1.15, 1 + i % 3 * 0.15, 1] })), (b) => {
      block(b, -9, 0, -6, 9, 13, 6, '#f2e4c6'); loft(b, [[13, 9.6, 6.6, '#7b8ba0'], [17.5, 7.6, 4.8, '#93a2b4'], [18.2, 0, 0]], { seg: 8, e: 0 });
      windows(b, [[-9, 6], [9, 6]], { n: 5, rows: 4, y: 1, gap: 3.1, w: 1.5, h: 2, color: PANE }); for (const x of [-7, 6]) block(b, x, 15, -1, x + 1.6, 20, 1, '#c96a44');
    });
    spread(rnd, 26, [-90, -190, 190, 70], (x, z) => abs(x - 48) ** 3 + abs(z * 0.74 + 87) ** 3 < 2e6 && free(x, z, 16) && abs(z) > 14 && (z > -150 || abs(x - 120) > 46), (x, z) => tree(land, x, z, rnd(1.3, 2), TREES));
  },

  house({ ground, shell, lamp, sign }) {
    // the garden: flower beds like waves
    disc(ground, CX, 0, RX + 9, RZ + 11, STREET); for (const [k, w, c] of [[7.4, 3.2, '#6fae54'], [7.4, 1.5, RED], [4, 1, BLUE]]) road(ground, list(145, (i) => { const a = i / 72 * PI, m = k + sin(a * 24); return [CX + cos(a) * (RX + m), sin(a) * (RZ + m)]; }), w, c);
    for (const [w, c] of [[17, STREET], [11, CARPET]]) road(ground, [[-180, 0], [-36, 0]], w, c);
        // the fur
    loft(shell, [[0, 0.93, PEARL], [0.8, 0.985, PEARL], [3.5, 1.01, PEARL], [6.5, 0.99, PEARL], [7.9, 0.94, DEEP], [7.9, 0.96, DEEP], [8.3, 0.975, SHINE], [9.8, 0.975, GOLD], [10.2, 0.93]].map(([y, k, c]) => [y, RX * k, RZ * k, c]), { seg: 64, at: [CX, 0, 0] });
    copies(shell, list(46, (i) => place((i + 0.5) / 46, 1.008, i % 2 ? 2.7 : 5.5, 1.5)), ermine);
    // the golden wall with its points, light and dark like polished metal
    
    skin(shell, 128, 6, (u, v) => { const y = 8 + (top(u) - 8) * v; return on(u, flare(y), y); }, (i, j) => [GOLD, '#f9cd5c', '#e8a424'][(i >> 1) % 3]);
    skin(shell, 128, 2, (u, v) => { const y = 16 + (top(u) - 16) * v; return on(u, flare(y) - 0.02, y); }, () => DEEP, true);
    path(shell, list(128, (i) => on(i / 128, flare(top(i / 128)) - 0.008, top(i / 128))), 1, SHINE, true);
    copies(shell, list(64, (i) => place(i / 64, 0.985, 9.1, 1)), (b) => pearl(b, 0.85));
    for (let u = 0; u < 1; u += 1 / 8) {
      const v = u + 1 / 16; pearl(shell, 2.2, on(u, flare(34), 35.4)); pearl(shell, 1.3, on(v, flare(27), 27.6));
      put([shell, lamp], place(u, flare(18) + 0.005, 18, 3), (b) => gem(b, RUBY, 12)); put([shell, lamp], place(v, flare(15.5) + 0.005, 15.5, 2.1), (b) => gem(b, SAPPHIRE));
      put([shell, lamp], place(u, flare(26) + 0.005, 26, 1.1), gem);
    }
    // the velvet, and eight golden bands that meet in a ball
    const puff = (u, v, k, up = 0) => on(u, cos(v * PI / 2) ** 0.8 * k, 18 + 23.5 * sin(v * PI / 2) + up);
    skin(shell, 96, 9, (u, v) => puff(u, v * 0.98, (0.86 + 0.07 * abs(sin(u * 8 * PI))) * (round(u * 96) % 2 ? 0.975 : 1)), (i) => (i % 2 ? NAVY : BLUE));
    for (let u = 0; u < 1; u += 1 / 8) { const p = [0.28, 0.42, 0.56, 0.7, 0.84, 1].map((v) => puff(u, v, 0.92, 0.5)); tube(shell, p, 0.95, GOLD, { seg: 7 }); for (const [x, y, z] of p) pearl(shell, 0.85, [x, y + 0.9, z]); }
    loft(shell, [[40.5, 4.5, 4.5, DEEP], [42, 3.4, 3.4, SHINE], [42.6, 1.5, 1.5]], { seg: 16, at: [CX, 0, 0] }); pearl(shell, 2.5, [CX, 44.4, 0], GOLD); pearl(shell, 1.1, [CX, 47.3, 0]);
    // the gate with its red curtains
    arcade(shell, [[-37, -10], [-37, 10]], { n: 1, h: 11.5, depth: 5.5, pier: 0.42, spring: 0.3, color: GOLD, edge: DEEP });
    block(lamp, -42, 0, -5.9, -41, 9.6, 5.9, SHINE); block(shell, -43, 11.5, -10.6, -34, 12.3, 10.6, SHINE); for (const s of [-1, 1]) {
      post(shell, -41.5, 0, s * 9.4, 1.5, 13.5, SHINE, 1.3, 12); pearl(shell, 1.9, [-41.5, 15, s * 9.4]);
      for (let i = 0; i < 3; i++) tube(shell, [[-42.3, 9.6 - i * 0.2, s * (1 + i * 1.5)], [-42.4, 5.5, s * (4.2 + i * 0.6)], [i * 0.13 - 42.5, 0, s * (4.8 + i * 0.5)]], 0.7, i % 2 ? DARK : RED, { seg: 7 });
    }
    sign({ at: [-43.1, 14.2, 0], w: 15, h: 3.2, back: NAVY });
  },

  landmark: {
    name: { de: 'Notre-Dame', en: 'Notre-Dame Cathedral' }, at: [120, -229], turn: -0.42, scale: 0.96,
    build({ land: b }) { // the front with the two towers looks to +z
      const look = { h: 20, rise: 7.5, color: STONE, shade: SHADE, roof: LEAD, lit: [b, PANE] }, front = [[-16, 0], [16, 0]], pane = { round: 'point', color: PANE, frame: [b, SHADE], off: 0.2 };
      const rose = (r, y) => { for (const [m, to, color] of [[0.6, 0.3, SHADE], [0, 0.4, BLUE]]) extrude(b, ringOf(20, { z: y, rx: r + m }), { to, color }); for (let i = 0; i < 6; i++) { const c = cos(i * PI / 6) * r, s = sin(i * PI / 6) * r; beam(b, [-c, y - s, 0.4], [c, y + s, 0.4], 0.4 - i * 0.01, PEARL); } };
      block(b, -26, -0.5, -50, 26, 0.5, 44, STREET);
      put(b, { at: [0, 0, 24] }, () => {
        // the long house with lower aisles, the cross house and the round end
        block(b, -12, 0, -56, 12, 10, -4, STONE); put(b, { at: [0, 0, -3] }, () => nave(b, { ...look, w: 13, l: 53, n: 9 })); loft(b, [[0, 12, 10, STONE], [10, 12, 10, LEAD], [12, 6.5, 6.5, STONE], [20, 6.5, 6.5, LEAD], [27, 0, 0]], { seg: 16, at: [0, 0, -56] });
        put(b, { at: [16, 0, -34], turn: PI / 2 }, () => { nave(b, { ...look, w: 12, l: 32, n: 3 }); rose(4, 13.5); });
        // the arched supports and the thin spire
        for (const s of [-1, 1]) for (const z of [-15, -21, -45, -51, -57]) { post(b, s * 15.5, 0, z, 1.4, 15, STONE, 1.2, 4); post(b, s * 15.5, 15, z, 1.2, 4, SHADE, 0, 4); path(b, [[s * 15, 12, z], [s * 11, 17, z], [s * 6.3, 18.5, z]], 1, STONE); }
        loft(b, [[25, 2, 2, LEAD], [32, 2.3, 2.3, LEAD], [34, 1.3, 1.3, LEAD], [54, 0, 0]], { seg: 8, at: [0, 0, -34] });
        // the front: three gates, the row of kings, the round window, the open gallery, two towers with flat tops
        block(b, -16, 0, -10, 16, 24, 0, STONE); windows(b, front, { ...pane, n: 3, y: 0.6, w: 5, h: 8.4, color: '#5b3a30' }); rose(4.3, 19);
        for (const y of [11, 14, 24, 28.5]) block(b, -16.5, y - 0.3, -10.5, 16.5, y + 0.3, 0.7, SHADE); arcade(b, front, { n: 20, y: 11.3, h: 2.5, depth: 0.5, pier: 0.5, color: STONE, pane: [b, LEAD] });
        arcade(b, front, { n: 14, y: 24, h: 4.5, depth: 0.6, color: STONE, point: true }); block(b, -15.5, 24, -9.5, 15.5, 28.5, -1, SHADE);
        for (const s of [-1, 1]) {
          const x = s * 10.4, l = x - 5.4, r = x + 5.4; windows(b, [[x - 4, 0], [x + 4, 0]], { ...pane, n: 2, y: 15.2, w: 2.5, h: 7 }); block(b, s * 5.3 - 0.8, 0, -1, s * 5.3 + 0.8, 24, 0.6, STONE);
          block(b, l, 28, -10.5, r, 43.1, 0.3, STONE); for (const y of [41.4, 43]) block(b, l - 0.5, y, -11, r + 0.5, y + 0.6, 0.8, SHADE);
          for (const w of [[[l, 0.3], [r, 0.3]], [[r, 0.3], [r, -10.5]], [[l, -10.5], [l, 0.3]]]) windows(b, w, { ...pane, n: 2, y: 29.6, w: 2.6, h: 11, margin: 1.2, color: INK });
        }
      });
    },
  },

  // Navy seats with single red stars, fur with black spots along the upper tier. The corners belong to the golden points
  stands({ tier, rail, along, solid }) {
    const sides = ['left', 'right'], paint = (u, row) => { const k = round(u / 0.58) + (row > 2 ? 5 : 0), d = abs(((k % 10) + 10) % 10 - 5) + abs(row % 3 - 1); return d ? (d < 2 ? RED : BLUE) : SHINE; };
    const o = { run: 1, paint, color: ['#c9a04c', '#dbb45e'], edge: SHINE, corner: false }, low = tier({ ...o, rows: 6, rise: 0.58 }), d = low.d + 0.7, y = low.y + 2.8;
    const long = [-15.9, 24.9]; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d - 0.3, y - 0.2, PEARL, { sides, t: 0.4, h: 2, u: { left: long, right: long } }); along(d - 0.52, 1.7, (u, side, [x, v, z], f, i) => put(solid, { at: [x, v + (i % 2 ? 0.4 : -0.5), z], turn: f, scale: 0.6 }, spot), { sides, y });
  },

  room(r) {
    const { X, Z, H, walls, glow, beams, lamps } = r, p = r.cut(12, { color: '#e9b548' });
    r.band(H - 1.1, 2.2, PEARL); r.band(H - 2.4, 0.38, DEEP); r.mural({ from: 13.5, to: 2 * Z - 13.5, y0: 5, y1: 13.8, frame: SHINE });
    // the long walls: jewels and pearls between golden ribs, the spots of the fur above them
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let k = 0; k < 9; k++) { const x = s === 'left' ? l - 15 - k * 7 : 15 + k * 7; block(b, x - 3.9, 0, -0.1, x - 3.1, H - 2.5, 0.5, SHINE); put([b, g], { at: [x, 13.2, 0.1], scale: 1.5 }, (q) => gem(q, k % 2 ? SAPPHIRE : RUBY, 0)); for (const q of [0, 2.33, 4.66]) put(b, { at: [x + q, H - 1.1, 0.25], scale: 0.9 }, spot); } }, [walls, glow]);
    for (const w of [[p[1], p[2]], [p[3], p[4]]]) onWall(walls, w, (b, l) => block(b, 0, 0, -0.1, l, H - 2.45, 0.1, NAVY));
    // a golden point with a pearl between red curtains
    r.niche([walls, glow], ([b, g]) => {
      loft(b, [[0, 5.4, 4, PEARL], [1.8, 5.6, 4.2, PEARL], [2.1, 5.2, 3.8, GOLD], [2.1, 0, 0]], { seg: 18 });
      extrude(b, spike(4.4, 12.5, 0), { from: -0.5, to: 0.5, color: GOLD, edge: SHINE }); pearl(b, 1.1, [0, 15, 0]); put([b, g], { at: [0, 5.6, 0.6], scale: 1.5 }, gem);
      for (const s of [-1, 1]) { extrude(b, spike(1.8, 6, s * 3.9), { from: 0.1, to: 0.9, color: SHINE, edge: GOLD }); pearl(b, 0.6, [s * 3.9, 8.4, 0.5]); for (let i = 0; i < 4; i++) tube(b, [[s * (1.5 + i * 1.4), H - 2.6, -3], [s * (5 + i * 0.8), 8, -3], [s * (5 + i * 1.1), 0, -3]], 0.8, i % 2 ? DARK : RED, { seg: 7 }); }
    });
    // the velvet from below with golden ribs, and a crown full of candles as the lamp
    const M = (X - 45) / 2, edge = (u, v) => { const c = cos(u * TAU), s = sin(u * TAU), t = Math.min((X + 45) / 2 / abs(c), Z / abs(s)) * (1 - v); return [M + c * t, H + 7 * sin(v * PI / 2) + (round(u * 72) % 2 ? 0.5 : 0) * (1 - v), s * t]; };
    skin(beams, 72, 3, edge, (i) => (i % 2 ? '#2f459a' : '#4159b8'), true); for (let i = 0; i < 12; i++) path(beams, [0, 0.33, 0.66, 1].map((v) => { const q = edge(i / 12, v); return [q[0], q[1] - 0.4, q[2]]; }), 0.6, GOLD);
    loft(beams, [[0, 11, 8, DEEP], [1.1, 11, 8, SHINE]], { seg: 32, at: [3, H - 1.6, 0] });
    r.ring({ x: 3, rx: 11.4, rz: 8.4, w: 1.3, y: H - 2 }); for (const [x, z] of ringOf(16, { x: 3, rx: 11, rz: 8 })) { post(beams, x, H - 0.6, z, 0.25, 1.4, PEARL, 0.25, 5); pearl(lamps, 0.6, [x, H + 1.3, z], SHINE); }
  },

  // A parade of boats on the Seine, past the cathedral
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g), HOUSE = '#f6e9cc';
    sky(w, 200, '#4f8fe0', '#ffe3b8'); disk(SHINE, 250, 46, 22); for (const x of [90, 350, 700, 920]) disk(PEARL, x, 48, 50, 12);
    for (let i = 0; i < 14; i++) { const x = i * 75 - 10, y = 112 + i % 3 * 9; box(STONE, x, y, 70, 70); poly('#7b8ba0', [[x - 3, y], [x + 8, y - 20], [x + 62, y - 20], [x + 73, y]]); for (let k = 0; k < 8; k++) box(PANE, x + 8 + k % 4 * 15, y + 9 + (k >> 2) * 24, 8, 14); }
    for (let i = 0; i < 24; i++) disk(TREES[i % 2], i * 44 + 6, 168, 20, 17);
    // the cathedral from the front
    poly(LEAD, [[500, 90], [512, 2], [524, 90]]); box(HOUSE, 436, 84, 152, 98);
    for (const x of [436, 532]) { box(HOUSE, x, 30, 56, 70); box(SHADE, x - 3, 26, 62, 7); for (const q of [17, 39]) disk(PANE, x + q, 62, 7, 20); disk(PANE, x + 28, 118, 9, 16); }
    for (const y of [86, 98, 138]) box(SHADE, 432, y, 160, 4); disk(BLUE, 512, 120, 18); disk(HOUSE, 512, 120, 5);
    for (const x of [462, 512, 562]) disk('#5b3a30', x, 178, 15, 32);
    box(STREET, 0, 180, w, 14); box('#3a8cc8', 0, 192, w, 64); for (let i = 0; i < 40; i++) box('#8fcdf0', i * 97 % w, 198 + i * 13 % 54, 34, 3);
    [90, 300, 512, 724, 934].forEach((x, i) => {
      const y = 218 + i % 2 * 8, c = i % 2 ? NAVY : RED; poly(c, [[x - 84, y], [x + 84, y], [x + 62, y + 26], [x - 62, y + 26]]); box(GOLD, x - 84, y, 168, 5);
      if (i !== 2) { box(INK, x - 1, y - 92, 3, 92); poly(c, [[x + 3, y - 92], [x + 62, y - 80], [x + 56, y - 38], [x + 3, y - 34]]); poly(SHINE, [[16, 48], [13, 70], [22, 60], [28, 74], [34, 60], [43, 69], [40, 48]].map(([u, v]) => [x + u, y - v])); }
      for (let k = -3; k < 4; k++) if (k) { const v = x + k * 21, s = ['#f6c9a0', '#8a5636', '#d9a06c'][(k + i + 3) % 3]; box(k % 2 ? PEARL : SHINE, v - 8, y - 15, 16, 15); disk('#4a2e20', v, y - 26, 10); disk(s, v, y - 22, 9); for (const q of [-3, 3]) disk(INK, v + q, y - 23, 1.5); }
    });
  },
};
