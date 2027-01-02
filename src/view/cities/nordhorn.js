// Nordhorn: the Nashorn-Halle. A friendly rhino has lain down in the meadow by the Vechte, and the door is under its chin.
// Its body is made of armour plates, one more for every size, and its horn grows. Inside, the roof is made of the same plates with light in the folds,
// and a young rhino looks over the boards in both corners beside the goal.
import { arcade, beam, blob, block, brush, cone, copies, disc, extrude, field, gabled, onWall, poplar, put, quad, ringOf, road, sheet, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#ee4a36', WHITE = '#ffffff', HIDE = '#8492a4', LIGHT = '#a3b0c0', DARK = '#56627a', IVORY = '#fff0cc', INK = '#22283a', PINK = '#f09a9a', LIT = '#ffe08a';
const BRICK = '#b8452f', BAND = '#f0dcb4', DEEP = '#2b4468', POOL = '#3c9ad6', SAND = '#e8d8b0', LAWN = '#7cba5a';

// The head, about 2 units high and wide, looks to +z. horn = length of the front one
const head = (b, horn, seg = 18) => {
  const part = (c, at, half, o) => blob(b, at, half, c, { seg, rows: seg * 0.6 | 0, ...o }), bar = (x, pts, r, c) => tube(b, pts.map(([y, z]) => [x, y, z]), r, c, { seg: 10 });
  part(HIDE, [0, 0.95, 0], [0.88, 0.8, 0.95], { e: 2.5 }); part(LIGHT, [0, 0.55, 0.95], [0.72, 0.55, 0.72], { e: 2.6 }); tube(b, [[-0.52, 0.52, 1.5], [-0.3, 0.36, 1.6], [0, 0.31, 1.63], [0.3, 0.36, 1.6], [0.52, 0.52, 1.5]], 0.045, INK, { seg: 5 });
  part(DARK, [0, 1, 1.27], [0.42, 0.16, 0.36]); part(DARK, [0, 1.52, 0.5], [0.3, 0.16, 0.28]);
  bar(0, [[0.95, 1.25], [1 + horn * 0.35, 1.42], [1 + horn * 0.7, 1.36], [1 + horn, 1.12]], [0.34, 0.24, 0.13, 0.02], IVORY);
  bar(0, [[1.5, 0.5], [1.5 + horn * 0.25, 0.56], [1.5 + horn * 0.5, 0.45]], [0.22, 0.13, 0.02], IVORY);
  for (const s of [-1, 1]) {
    part(WHITE, [s * 0.62, 1.16, 0.68], [0.2, 0.24, 0.2]); part(INK, [s * 0.65, 1.15, 0.79], [0.13, 0.17, 0.12]); part(WHITE, [s * 0.65 + 0.05, 1.23, 0.89], [0.045, 0.05, 0.03]);
    part(DARK, [s * 0.66, 1.46, 0.62], [0.22, 0.05, 0.2]); part(INK, [s * 0.34, 0.68, 1.57], [0.1, 0.07, 0.07]); part(PINK, [s * 0.72, 0.72, 0.98], [0.1, 0.13, 0.2]);
    part(HIDE, [s * 0.72, 1.85, -0.3], [0.24, 0.4, 0.13], { rot: [0, 0, s * -0.4] }); part(PINK, [s * 0.74, 1.85, -0.19], [0.14, 0.28, 0.08], { rot: [0, 0, s * -0.4] });
  }
};
// A white cow with black patches, looks to +x
const cow = (b) => {
  const part = (c, x, y, z, w, h, d) => blob(b, [x, y, z], [w, h, d], c, { seg: 8, rows: 5, e: 2.4 });
  for (const x of [-1, 1]) for (const z of [-0.4, 0.4]) block(b, x - 0.17, 0, z - 0.17, x + 0.17, 1.4, z + 0.17, WHITE);
  part(WHITE, 0, 1.8, 0, 1.6, 0.75, 0.75); part(INK, -0.8, 2, 0, 0.5, 0.6, 0.8); part(INK, 0.5, 2.1, 0, 0.45, 0.5, 0.79);
  part(WHITE, 1.8, 2.5, 0, 0.55, 0.45, 0.4); part(PINK, 2.25, 2.3, 0, 0.26, 0.28, 0.36); for (const s of [-1, 1]) { part(INK, 1.6, 2.75, s * 0.5, 0.15, 0.13, 0.35); part(INK, 1.9, 2.6, s * 0.35, 0.22, 0.2, 0.1); }
  beam(b, [-1.5, 2.2, 0], [-1.8, 1, 0], 0.15, INK);
};
// Red blanket with white stripes, also the pattern of the seats
const cloth = (i) => ((i + 60) % 6 < 2 ? WHITE : RED);

export default {
  id: 'nordhorn',
  name: { de: 'Nashorn-Halle', en: 'Rhino Hall' }, hello: { de: 'HÖRNER HOCH!', en: 'HORNS UP!' }, colors: [RED, WHITE],
  look: { out: '#5d6b82', wood: '#efc88e', area: '#e2603f' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 26, 33), h: pick(13.5, 15.5, 20) }),

  // Green meadows with cows, the Vechte, a canal with poplars and the red brick houses of the town
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86c05c'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#96cc6a' : LAWN);
    for (const [m, c] of [[5, '#a9d47c'], [0, POOL]]) { road(ground, [[-420, -190], [-170, -150], [-20, -185], [180, -205], [460, -170]], 24 + m, c); road(ground, [[-170, 84], [-60, 66], [60, 72], [150, 40], [330, 30]], 12 + m, c); }
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); road(ground, [[50, -40], [86, -104]], 9, SAND);
    copies(land, Array.from({ length: 17 }, (_, i) => ({ at: [i < 10 ? -170 + i * 14 : 30 + i * 14, 0, i < 10 ? -112 - (i % 3) * 5 : -158 + (i % 3) * 4], turn: (i % 3 - 1) * 0.15, light: 0.9 + (i * 3 % 4) * 0.06 })), (b) => gabled(b, { w: 11, h: 7, d: 12, top: 7, wall: '#c25a40', roof: '#8c3a30', panes: WHITE }));
    for (let i = 0; i < 9; i++) poplar(land, 76 + i * 15, 56 - i * 2.6, 1.9);
    copies(land, [[-12, 53, 0.4], [18, 50, 2.8], [46, 51, 0.1]].map(([x, z, turn]) => ({ at: [x, 0, z], turn, scale: 2 })), cow);
    spread(rnd, 34, [-190, -140, 280, 170], (x, z) => free(x, z, 18) && !(z > 24 && z < 130) && z > -96 && Math.hypot(x - 92, z + 120) > 54 && !(x < -40 && Math.abs(z) < 28), (x, z) => tree(land, x, z, rnd(1.5, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 42, 51), Z = pick(22, 27, 33), h = pick(14, 20, 26.5), n = size + 2, x0 = -31, l = (x1 - x0) / n, E = 3.2, cx = (x1 + x0) / 2;
    for (const [m, c] of [[13, '#9ccf70'], [5, SAND]]) extrude(ground, ringOf(40, { x: cx - 4, rx: cx - x0 + 9 + m, rz: Z + 8 + m, e: 3 }), { axis: 'y', to: 0, color: c });
    // the plates: each one ends in a thick light lip over the next one
    for (let i = 0; i < n; i++) {
      const x = x0 + l * (i + 0.5), k = i && i < n - 1 ? 0.95 : 1;
      blob(shell, [x, 0, 0], [l * 0.66, h * k, Z * k], HIDE, { e: E, seg: 28, rows: 16, low: -0.5 }); if (i < n - 1) blob(shell, [x + l * 0.44, 0, 0], [1.7, h + 0.35, Z + 0.35], LIGHT, { e: E, seg: 28, rows: 16, low: -0.5 });
      // knobs on the shoulder, and round windows
      if (!i) for (const s of [-1, 1]) for (const [u, v] of [[-0.3, 0.52], [0, 0.5], [0.3, 0.52], [-0.16, 0.7], [0.16, 0.7], [-0.3, 0.86], [0.05, 0.88]]) shell.ball(pick(0.7, 0.9, 1.1), { color: LIGHT, at: [x + u * l, v * h, s * Z * (1 - Math.abs(u / 0.66) ** E - v ** E) ** (1 / E)] }, 8, 5);
      for (const s of [-1, 1]) for (const q of [-0.19, 0.19]) put([shell, lamp], { at: [x + q * l, h * 0.26, s * Z * k * 0.985] }, ([b, g]) => { const r = pick(1.5, 1.7, 2); blob(b, [0, 0, 0], [r * 1.35, r * 1.35, 0.5], DARK, { seg: 14, rows: 4 }); blob(g, [0, 0, 0], [r, r, 0.9], LIT, { seg: 14, rows: 4 }); });
    }
    // legs with three ivory toes
    const leg = (x, z, a, f) => { blob(shell, [x, f * 0.8, z], [a, f, f], HIDE, { e: 2.8, low: -0.5 }); for (const q of [-0.62, 0, 0.62]) blob(shell, [x - a * 0.93 + Math.abs(q) * 0.8, f * 0.4, z + q * f], [f * 0.3, f * 0.5, f * 0.29], IVORY, { seg: 10, rows: 6, low: -0.5 }); };
    for (const s of [-1, 1]) {
      const f = pick(3.7, 4.5, 5.4); leg(-34, s * (9.6 + f), 13, f); blob(shell, [x1 - 14, h * 0.28, s * (Z - 1)], [12, h * 0.48, pick(6, 7, 8)], HIDE, { e: 2.3, low: -0.5 }); leg(x1 - 25, s * (Z + 3), 11, pick(3.2, 4, 4.8));
    }
    tube(shell, [[x1 - 2, h * 0.7, 0], [x1 + 2, h * 0.75, 1], [x1 + 3.5, h * 0.5, 3], [x1 + 3, h * 0.3, 4]], 0.9, HIDE); blob(shell, [x1 + 3, h * 0.26, 4], [1.5, 2.6, 1.5], DARK);
    // the blanket, and a robin on it
    const a = x0 + l * 1.05, e = x1 - l * 1.05, N = pick(18, 24, 30), y = (v) => (h + 0.9) * (1 - (Math.abs(v) * 0.95) ** E) ** (1 / E), W = 0.95 * (Z + 0.9);
    sheet(shell, [a, -W, e, W], { y: 0, nx: 14, nz: N, height: (u, v) => y(v * 2 - 1), color: (i) => (i % 13 && i % 5 !== 4 ? RED : WHITE), edge: 1, rim: IVORY });
    if (size > 2) for (const s of [-1, 1]) for (let x = a + 0.5; x < e; x += 1.5) beam(shell, [x, y(1), s * W], [x, y(1) - 3, s * (W + 1)], 0.6, IVORY);
    put(shell, { at: [cx - 2, h + 0.4, 3], turn: -0.5, scale: pick(1.6, 2, 2.5) }, (b) => { blob(b, [0, 1, 0], [0.8, 0.9, 1.1], '#7a5638'); blob(b, [0, 1.1, 0.4], [0.68, 0.85, 0.8], '#ff7a2e'); blob(b, [0, 2, 0.5], 0.62, '#7a5638'); blob(b, [0, 1.9, 0.68], 0.5, '#ff7a2e'); for (const s of [-1, 1]) b.ball(0.12, { color: INK, at: [s * 0.3, 2.1, 1.08] }, 6, 5); tube(b, [[0, 1.95, 1.1], [0, 1.9, 1.5]], 0.14, IVORY, { top: 0.02 }); b.box(0.5, 0.15, 1.3, { color: '#5c3e28', at: [0, 1.1, -1.4], rot: [0.5, 0, 0] }); });
    // neck and head
    const R = pick(7.8, 8.8, 10.3), d = pick(8.2, 9.6, 11.4); blob(shell, [-22, d * 0.9, 0], [10, R * 1.45, R * 1.12], HIDE, { e: 2.6, low: -0.5 });
    // turned to the long side, where the flight begins, and tilted, so that the horn stands beside the eyes
    put(shell, { at: [-25, d, 3], turn: pick(1, 0.9, 0.7) - PI / 2, scale: R, rot: [0, 0, 0.25] }, (b) => head(b, pick(0.75, 1.05, 1.3), 24));
    // the door under the chin
    const w = pick(6, 6.8, 7.8), t = d - pick(2.7, 3, 3.4); arcade(shell, [[-36, -w], [-36, w]], { n: 1, h: t, depth: 4, pier: 0.24, color: DARK, edge: LIGHT, pane: [lamp, LIT] }); sign({ at: [-41, t + 1.1, 0], w: w * 2, h: pick(2.2, 2.5, 2.9), back: RED });
    // a little rhino sells the tickets
    if (size > 2) put([shell, lamp], { at: [-41, 0, 32], turn: 0.5 - PI / 2, scale: 2.7 }, ([b, g]) => { blob(b, [0, 1.1, -0.9], [1.3, 1.9, 1.5], HIDE, { e: 2.8, low: -0.1 }); block(b, -0.8, 0.2, 0, 0.8, 1.5, 0.75, RED); block(g, -0.6, 0.6, 0.7, 0.6, 1.3, 0.8, LIT); put(b, { at: [0, 1.6, 0.1] }, () => head(b, 0.5, 14)); });
  },

  landmark: {
    name: { de: 'Povelturm', en: 'Povel Tower' }, at: (k) => k.pick([92, -124], [92, -124], [100, -152]), turn: -0.35,
    build({ land, rnd }) { // it looks to +z
      extrude(land, [[-13, 13], [13, 13], [13, 48], [-13, 48]], { axis: 'y', from: -0.5, to: 0.5, color: SAND }); block(land, -11.5, 0, 14.5, 11.5, 0.6, 46.5, POOL);
      block(land, -11, 0, -11, 11, 1.4, 11, BAND);
      const top = tower(land, { at: [0, 0], y: 1.4, parts: [[9, 9.2, BRICK], [1.2, 9.8, BAND], [27, 8.5, BRICK], [1.2, 9.3, BAND], [7, 8.5, BRICK], [1.4, 10, BAND]], roof: { kind: 'crown', h: 2.4, color: BRICK } });
      for (const turn of [0, PI / 2, -PI / 2]) put(land, { turn }, (b) => {
        const f = [[-8.5, 8.5], [8.5, 8.5]]; for (const x of [-7.5, 7.5]) block(b, x - 1, 11.6, 8.4, x + 1, 38.5, 9.2, '#cf5a3e');
        windows(b, f, { n: 2, rows: 3, y: 13.6, gap: 8.6, w: 4.2, h: 6.4, margin: 2, round: true, color: DEEP, frame: [b, BAND] }); windows(b, f, { n: 4, y: 41.4, w: 2.4, h: 4.4, margin: 1, round: true, color: DEEP, frame: [b, BAND] });
        block(b, -9.6, top + 2.4, 9.4, 9.6, top + 2.9, 10, BAND);
      });
      arcade(land, [[-5, 9], [5, 9]], { n: 1, y: 1.4, h: 8, depth: 1, pier: 0.4, color: BAND, edge: '#c8a878', pane: [land, INK] });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tree(land, s * 19, 14 + i * 11, 1.5, ['#4f9a48', '#63ad52']);
    },
  },

  // Seats like the blanket, toes of ivory along the edge, and a young rhino in each corner
  stands({ tier, pick, size, rail, ribbon, solid, niche, along, X, Z }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { color: ['#7c899b', '#8b98a9'], edge: IVORY, corner: false, paint: (u) => cloth(Math.floor(u / 1.5)) };
    const low = tier({ rows: pick(4, 6, 6), run: 1, rise: 0.58, sides: all, ...o }); rail(low.d + 0.3, low.y + 0.9, IVORY, { t: 0.3, sides: all });
    // a row of little horns above the last seats
    const horns = (d, y) => along(d, 1.6, (u, side, [x, , z]) => cone(solid, x, y, z, 0.34, 1.3, IVORY, 6), { sides });
    for (const q of [-1, 1]) extrude(solid, [[25.2, 15.2 * q], [X, 15.2 * q], [X, Z * q], [25.2, Z * q]], { axis: 'y', from: 0, to: 0.5, color: LAWN });
    niche(solid, (b) => { for (const s of [-1, 1]) { blob(b, [s * 0.45, 0.2, 0.7], [0.27, 0.24, 0.45], HIDE, { seg: 12, rows: 8, low: 0 }); for (const q of [-0.16, 0, 0.16]) blob(b, [s * 0.45 + q, 0.14, 1.1 - Math.abs(q) * 0.4], [0.075, 0.11, 0.08], IVORY, { seg: 8, rows: 5, low: 0 }); } blob(b, [0, 0.6, -0.45], [1, 1.5, 0.65], HIDE, { e: 2.6, low: 0 }); put(b, { at: [0, 0.38, -0.2] }, () => head(b, 1.3, 14)); }, { m: pick(2.6, 4, 5.6), scale: pick(2, 3.1, 4.3), y: 0.3 });
    if (size < 3) return horns(low.d + 0.3, low.y + 0.9);
    const up = tier({ at: low.d + 0.8, rows: 4, run: 1, y: low.y + 2.9, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.75, low.y + 3.7, IVORY, { sides, t: 0.2 }); horns(up.d + 0.3, up.y + 0.2); ribbon(low.d + 0.7, low.y + 1.9, 1, [RED, RED, WHITE], { sides, len: 1.2 });
  },

  // Inside the armour: plates on the walls and under the roof, light in every fold
  room(r) {
    const { pick, X, Z, H, walls, beams, lamps } = r, C = pick(3.5, 6, 9), low = pick(1.3, 5.3, 5.3), n = pick(4, 5, 7), m = 12, rise = pick(3, 4, 5);
    const pts = r.cut(C, { color: '#b9c4d0' }); r.band(H - 1.2, 2.2, RED, { t: 0.3 }); r.band(H - 2.5, 0.4, IVORY, { t: 0.3 });
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + pick(6.8, 7.2, 9), frame: IVORY, out: 0.4 });
    for (const s of ['left', 'right']) r.on(s, ([b, g], len) => { for (let x = 4; x < len - C; x += 7) { const u = s === 'left' ? len - C - x : C + x; blob(b, [u, H * 0.42, 0], [3.3, H * 0.4, 0.7], LIGHT, { e: 4, seg: 12, rows: 6 }); blob(g, [u, H * 0.66, 0.6], [1, 1, 0.3], LIT, { seg: 10, rows: 4 }); } }, [walls, r.glow]);
    for (let k = 0; k < n; k++) {
      const a = -34 + k * (X + 34) / n, e = a + (X + 34) / n, at = (x, j, up) => { const v = j / m * 2 - 1; return [x, H + up + rise * (1 - v * v), v * Z]; };
      for (let j = 0; j < m; j++) { quad(beams, at(a, j, 0), at(e, j, 1.8), at(e, j + 1, 1.8), at(a, j + 1, 0), k % 2 ? '#c2cedb' : '#d8e1ea'); quad(lamps, at(a, j, 0), at(a, j + 1, 0), at(a, j + 1, 1.8), at(a, j, 1.8), '#fff2c4'); }
    }
    r.shell((u, v) => 2 + rise * 4 * v * (1 - v), { y: H, nx: 1, nz: m, color: DARK, end: LIGHT });
  },

  // A rhino swims in the Vechte past the old tower
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a9be8', '#dcf4ff'); disk('#fff0a0', 180, 46, 24); for (const x of [80, 340, 690, 940]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 46, 20 - q * q / 99);
    for (let i = 0; i < 18; i++) { const x = i * 58 - 10, y = 112 + (i * 37 % 4) * 7; if (Math.abs(x - 484) < 70) continue; if (i % 4 === 1) { disk('#3f8a4a', x + 24, 104, 15, 54); continue; } box(i % 2 ? '#c25a40' : '#d07a58', x, y, 50, 80); poly('#8c3a30', [[x - 4, y], [x + 25, y - 30], [x + 54, y]]); for (const q of [8, 29]) box(WHITE, x + q, y + 14, 12, 16); }
    box(LAWN, 0, 160, w, 30); box(POOL, 0, 178, w, 90); for (let i = 0; i < 30; i++) box('#a8dcf8', (i * 173) % w, 186 + (i * 29) % 64, 44, 3);
    box(BRICK, 468, 34, 88, 138); for (const [y, q] of [[24, 8], [62, 5], [144, 6]]) box(BAND, 462, y, 100, q); for (let i = 0; i < 5; i++) box(BRICK, 463 + i * 21, 12, 13, 12);
    for (const [y, q, n] of [[38, 18, 4], [76, 26, 2], [110, 26, 2]]) for (let i = 0; i < n; i++) { const x = 512 + (i - (n - 1) / 2) * 76 / n; disk(BAND, x, y + q / 2, 30 / n + 3, q / 2 + 4); disk(DEEP, x, y + q / 2, 30 / n, q / 2); box(DEEP, x - 30 / n, y + q / 2, 60 / n, q / 2); } poly('#7ab0d8', [[468, 184], [556, 184], [546, 232], [478, 232]]);
    const rhino = (x, y, s) => { const P = (c, p, q) => poly(c, p.map(([a, e]) => [x + a * s, y + e * s]), q && q * s), D = (c, a, e, u, v) => disk(c, x + a * s, y + e * s, u * s, v * s);
      for (const q of [90, 45, 0]) { D(DARK, q, 0, 46, 48); D(HIDE, q + 4, 2, 42, 46); } P(RED, [[30, -42], [84, -42], [92, 10], [22, 10]]); P(WHITE, [[26, -14], [88, -14]], 9); D(HIDE, -48, -16, 44, 36); D(LIGHT, -84, 2, 34, 24); P(IVORY, [[-112, -8], [-116, -76], [-82, -20]]); P(IVORY, [[-76, -36], [-72, -66], [-52, -44]]); D(HIDE, -24, -54, 9, 17); D(PINK, -24, -52, 4, 10); D(WHITE, -60, -24, 9, 10); D(INK, -62, -23, 5, 7); D(INK, -104, 0, 4, 3); P(DARK, [[-106, 14], [-84, 18], [-66, 10]], 4); D(POOL, 20, 52, 160, 24); P(WHITE, [[-124, 28], [-60, 32], [20, 29], [90, 33], [148, 28]], 6); };
    rhino(770, 180, 1.25); rhino(270, 196, 0.75);
  },
};
