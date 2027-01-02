// Barcelona: the Molch-Mosaik. A giant newt made of coloured tiles sleeps in the sun between the town and the sea.
// Its back is the roof, its chin lies over the entrance, its tail curls up at the far end. Inside two newts climb up the white walls with their sticky toes.
import { arcade, arch, arcOf, battlement, blob, block, brush, cutOf, disc, extrude, field, hill, onWall, palm, path, post, loft, put, quad, ringOf, road, spread, starOf, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, { sin, cos, abs, floor, max, min } = Math;
const TURQ = '#14b8b0', YELLOW = '#ffcb2e', ORANGE = '#ff8a2a', ROYAL = '#2350c8', CHERRY = '#d22444', WHITE = '#ffffff', CREAM = '#fff3da', INK = '#16275e', SAND = '#f0dcae';
const LID = '#0c8fa0', BRICK = '#c05c3a', DARK = '#8e3a28', STONE = '#f2dcb0';
const GAY = [ORANGE, TURQ, YELLOW, CHERRY, ROYAL];
// The colours of the back, from the ridge to the eaves
const BANDS = [CHERRY, ORANGE, YELLOW, TURQ, TURQ, ROYAL, TURQ, TURQ, YELLOW, ORANGE];

const noise = (i, j) => abs(sin(i * 12.9 + j * 78.2) * 4375.8) % 1;
const shade = (c, f) => '#' + [1, 3, 5].map((i) => floor(min(255, parseInt(c.substr(i, 2), 16) * f)).toString(16).padStart(2, 0)).join('');
// Any surface at(u, v), both 0..1, laid with n x m broken tiles: no two have the same form or the same brightness
const tiles = (b, n, m, at, color) => {
  const p = (i, j) => at((i + (i % n && noise(i, j) * 0.5 - 0.25)) / n, (j + (j % m && noise(j, i) * 0.5 - 0.25)) / m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) quad(b, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), shade(color((i + 0.5) / n, (j + 0.5) / m), 0.84 + noise(i + 7, j) * 0.3));
};
// A round tail or leg along the curve at(u), which lies in the plane across the axis k: 0 = x, 2 = z
const snake = (b, n, m, at, radius, k, color) => tiles(b, n, m, (u, v) => {
  const p = at(u), q = at(u + 0.01), i = k ? 0 : 1, x = q[i] - p[i], y = q[i + 1] - p[i + 1], a = v * 2 * PI, r = radius(u), c = cos(a) * r / Math.hypot(x, y);
  p[i] -= y * c; p[i + 1] += x * c; p[k] += sin(a) * r; return p;
}, color);
const pow = (v, e) => Math.sign(v) * abs(v) ** e;

// A newt on a wall, about 14 high: it climbs up and looks at the court
const newt = (b, c, d, q) => {
  const spine = Array.from({ length: 15 }, (_, i) => [q * sin(i * 0.62) * (2.6 - i * 0.13), i * 0.9, 0.7 + min(i, 5) * 0.12]);
  tube(b, spine, spine.map((_, i) => 0.25 + sin(min(1, i / 9) * PI / 2) * 1.35 - max(0, i - 11) * 0.12), [c, c, d]);
  for (const [i, y] of [[6, -1.2], [11, 1.4]]) for (const s of [-1, 1]) {
    const [x, v] = spine[i], e = [x + s * 3.6, v + y, 0.4]; tube(b, [[x, v, 1], [x + s * 2.6, v - y * 0.2, 1.3], e], 0.55, c, { top: 0.4 });
    for (const a of [-1, 0, 1]) b.ball(0.5, { color: d, at: [e[0] + s * (0.9 - abs(a) * 0.3), e[1] + a * 0.95, 0.35] }, 6, 4);
  }
  const [x] = spine[14]; blob(b, [x, 13.6, 1.5], [2.5, 1.9, 1.5], c, { seg: 14, rows: 9 });
  for (const s of [-1, 1]) { b.ball(0.8, { color: WHITE, at: [x + s * 1.3, 14.9, 2.2] }, 9, 6); b.ball(0.45, { color: INK, at: [x + s * 1.3, 14.8, 2.75] }, 7, 5); }
  arch(b, [x - 1.3, 13.3, 2.95], [x + 1.3, 13.3, 2.95], -0.7, 0.2, INK, 6);
};

export default {
  id: 'barcelona',
  name: { de: 'Molch-Mosaik', en: 'Newt Mosaic' }, hello: { de: 'HOLA!', en: 'HOLA!' }, colors: [ROYAL, CHERRY],
  look: { out: '#1a9fa8', wood: '#f0cc90', area: '#f07a3a' },
  mood: { like: 'south', low: '#cfe9f8' }, light: 'sunny', floor: 'warm',
  hall: () => ({ x: 38, z: 27, h: 17 }),

  // The town with its blocks without corners, the hills behind it, and the sea
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#a9c46c'); for (let i = 0; i < 16; i++) disc(ground, rnd(-400, 200), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#b8cf7c' : '#98ba60');
    field(ground, -230, -290, 190, -78, '#dcd2b4'); field(ground, 190, -720, 720, 720, SAND); field(ground, 214, -720, 720, 720, '#2f9fe0');
    road(ground, [[51, -135], [25, -42]], 22, SAND); road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const x of [-230, -60, 110]) hill(land, x, -390, { rx: 150, h: 62, color: '#7fa862', cap: '#6c9a58' });
    for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) {
      const x = i * 35 - 210, z = -100 - k * 35; if (Math.hypot(x - 46, z + 114) < 48 || !free(x, z, 20)) continue;
      const h = 9 + noise(i, k) * 7; put(land, { at: [x, 0, z] }, (b) => { extrude(b, cutOf(-14, 14, 14, 5), { axis: 'y', to: h, color: '#c9694a', edge: ['#f4dfb4', '#eec49a', '#f6ead2'][(i + k) % 3], holes: [cutOf(-6, 6, 6, 2)] }); windows(b, [[-9, 14], [9, 14]], { n: 4, rows: 3, y: 2, gap: h / 3.6, w: 1.8, h: h / 6, color: '#54708c' }); });
    }
    // a pond with two young newts in the sun
    for (const [m, c] of [[5, SAND], [2, YELLOW], [0, '#2fb8dc']]) disc(ground, 14, 76, 17 + m, 10 + m, c);
    for (const [x, z, c, d, q] of [[-16, 80, CHERRY, YELLOW, 1], [44, 84, ORANGE, ROYAL, -1]]) put(land, { at: [x, 0, z], rot: [-PI / 2, 0, 0], scale: 1.3 }, (b) => newt(b, c, d, q));
    spread(rnd, 44, [-190, -80, 186, 170], (x, z) => free(x, z, 20) && !(z > 30 && z < 110 && x < 90), (x, z, i) => (i % 3 ? tree(land, x, z, rnd(1.3, 2), ['#5f9a48', '#7aae52']) : palm(land, x, z, rnd(1.4, 2))));
  },

  house({ ground, land, shell, lamp, sign }) {
    for (const [m, c] of [[19, SAND], [15, TURQ], [12.5, CREAM], [10, YELLOW], [8, SAND]]) ground.fan([6, 0], [...ringOf(48, { x: 6, rx: 46 + m, rz: 35 + m, e: 2.8 }), [52 + m, 0]], { color: c });
    // plan and height of the body at t = 0 (neck) .. 1 (tail)
    const end = (t) => max(0, 1 - max(0, (t - 0.66) / 0.34) ** 2.6) ** 0.45, wide = (t) => (21 + 13 * sin(min(1, t * 1.9) * PI / 2)) * end(t), eave = (t) => 9.5 + 1.5 * cos(t * 38), X = (t) => t * 87 - 35.5;
    const top = (t) => eave(t) + (17 - 4.5 * cos(t * 6 * PI)) * (0.3 + 0.7 * end(t));
    tiles(shell, 46, 44, (t, v) => { const a = v * PI, y = eave(t); return [X(t), y + (top(t) - y) * sin(a) ** 0.8, pow(cos(a), 0.8) * (wide(t) + 1.6)]; }, (t, v) => BANDS[min(9, floor(abs(v - 0.5) * 20 + abs(sin(t * 19)) * 1.6))]);
    // round windows like bubbles
    const bubble = (at, i, front) => put([shell, lamp], { at, turn: front * -PI / 2 }, ([b, l]) => { const r = 1.3 + i % 3 * 0.45; l.ball(r, { color: '#2b6cb0', scale: [1, 1, 0.3], at: [0, 0, 0] }, 14, 8); path(b, ringOf(14, { rx: r * 1.1 }).map(([u, v]) => [u, v, 0]), 0.9, GAY[i % 5], true); });
    for (const s of [-1, 1]) {
      const wall = (t, v) => [X(t), v * (eave(t) + 1), s * (wide(t) + 1.1 * sin(t * 19 + v * 3) - 0.5)];
      tiles(shell, 40, 3, (t, v) => wall(s > 0 ? t : 1 - t, v), () => '#f4efe2');
      for (let i = 0; i < 10; i++) { bubble(wall(0.1 + i * 0.075, 0.45 + i % 2 * 0.12), i, 0); }
      for (let i = 0; i < 3; i++) bubble([-39, 4.5 + i % 2 * 3, s * (10 + i * 3.8)], i, 1);
      // feet with round toes
      for (const x of [-19, 33]) {
        snake(shell, 18, 12, (u) => [x, 20 + 18 * u * (1 - u) - 19 * u * u, s * (18 + 40 * u - 20 * u * u)], (u) => 6.2 - 3 * u, 0, (u) => [TURQ, TURQ, YELLOW, ORANGE, YELLOW, TURQ, ROYAL, TURQ, TURQ][floor(u * 9)]);
        for (let i = -1.5; i < 2; i++) { const e = [x + i * 4.2, 1.3, s * (41.2 - abs(i) * 1.2)]; tube(shell, [[x, 2.6, s * 37], e], 1.5, TURQ, { top: 1 }); shell.ball(1.7, { color: ORANGE, at: e }, 9, 6); }
      }
    }
    // balls along the ridge
    for (let i = 0; i < 13; i++) { const t = 0.16 + i * 0.05; shell.ball(1.7, { color: GAY[i % 5], at: [X(t), top(t) + 0.8, 0] }, 10, 7); }
    // the tail, a spiral
    const coil = (u) => { const a = u * 12.6 - 2.7, R = 12.6 * (1 - u * 0.88); return [41 + cos(a) * R, 33 + sin(a) * R, 0]; };
    snake(shell, 54, 10, coil, (u) => 5 - u * 3.9, 2, (u) => BANDS[floor(u * 27) % 10]);
    for (let i = 3; i < 15; i++) { const u = i * 0.036, a = u * 12.6 - 2.7, [x, y] = coil(u), r = 5.4 - u * 3.9; shell.ball(1.1, { color: GAY[i % 5], at: [x + cos(a) * r, y + sin(a) * r, 0] }, 8, 6); }
    // the head: it sleeps and smiles
    const skin = (y, z) => [-32 - 15.7 * max(0, 1 - abs((y - 21) / 9.5) ** 2.5 - abs(z / 21) ** 2.5) ** 0.4, y, z];
    tiles(shell, 32, 30, (u, v) => { const a = u * 2 * PI, q = v * PI, s = sin(q) ** 0.8; return [-32 - pow(cos(a), 0.8) * s * 15.5, 21 + pow(sin(a), 0.8) * s * 9.5, cos(q) * -21]; }, (u, v) => (u > 0.53 && u < 0.97 ? YELLOW : abs(v - 0.5) < 0.05 ? ORANGE : abs(v - 0.5) < 0.1 ? YELLOW : TURQ));
    tube(shell, Array.from({ length: 17 }, (_, i) => { const z = (i - 8) * 2.1; return skin(17.3 + z * z / 60, z); }), 0.55, INK);
    for (const s of [-1, 1]) {
      tiles(shell, 16, 9, (u, v) => { const a = u * 2 * PI, q = sin(v * PI) * 6.5; return [cos(a) * q - 36, 30 + sin(a) * q, s * 11.5 - cos(v * PI) * 6.5]; }, () => LID); blob(shell, [...skin(20.5, s * 15)], [1.2, 2, 2.6], CHERRY); shell.ball(0.6, { color: DARK, at: skin(21, s * 2) }, 8, 6);
      tube(shell, Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.27; return [-36 - cos(a) * 6.6, 32 - cos(a * 1.1) * 2.6, s * 11.5 + sin(a) * 6.6]; }), 0.5, INK);
      for (const a of [-0.7, 0, 0.7]) tube(shell, [[6.5, 31.6 - cos(a) * 2], [7.9, 27.6]].map(([q, y]) => [-36 - cos(a) * q, y, s * 11.5 + sin(a) * q]), 0.35, INK);
    }
    // the gate under the chin
    arcade(shell, [[-34, -21], [-34, 21]], { n: 1, h: 14, depth: 5, pier: 1 - 6 / 21, spring: 0.3, color: '#f4efe2', pane: [lamp, '#ffdc8a'] });
    arch(shell, [-39.2, 4, -6.6], [-39.2, 4, 6.6], 6.6, 1.1, CHERRY); sign({ at: [-41, 12.1, 0], w: 17, h: 2.7, back: ROYAL });
    // a bench that winds along the way
    for (const s of [-1, 1]) tiles(land, 36, 3, (u, v) => { const x = s > 0 ? -53 - u * 40 : -93 + u * 40, a = v * PI; return [x, sin(a) * 2, s * (11 + sin(x * 0.4) * 2) + cos(a) * s * 1.1 * -s]; }, (u) => GAY[floor(u * 18) % 5]);
  },

  landmark: {
    name: { de: 'Triumphbogen', en: 'Triumphal Arch' }, at: [51, -135], turn: -0.28,
    build({ land }) {
      block(land, -21, 0, -8, -7, 2, 8, STONE); block(land, 7, 0, -8, 21, 2, 8, STONE);
      arcade(land, [[-19, -6], [19, -6]], { n: 1, h: 36, depth: 12, pier: 1 - 15.6 / 38, spring: 0.44, color: BRICK, edge: DARK });
      arch(land, [-8.6, 16, 6], [8.6, 16, 6], 8.6, 1.5, STONE, 14);
      // the light band with people who bring presents
      block(land, -19.3, 27, -6.3, 19.3, 32.4, 6.3, STONE); for (let i = 0; i < 18; i++) { const x = i * 2.05 - 17.4; block(land, x - 0.5, 27.6, 6.3, x + 0.5, 30.4, 6.8, '#b08e5c'); land.ball(0.55, { color: '#b08e5c', at: [x, 31, 6.6] }, 6, 4); }
      for (const [y, h, m, c] of [[26, 1, 0.9, DARK], [32.4, 1, 0.9, DARK], [36, 1.6, 1.3, STONE]]) block(land, -19 - m, y, -6 - m, 19 + m, y + h, 6 + m, c);
      battlement(land, [[-19.5, 6.8], [19.5, 6.8]], { y: 37.6, h: 1.8, w: 0.8, gap: 0.8, d: 0.8, color: BRICK });
      for (const q of [-13.7, 13.7]) for (let k = 0; k < 5; k++) extrude(land, [[0, 0], [2, 2], [0, 4], [-2, 2]].map(([x, y]) => [q + x, y + 4 + k * 4.2]), { from: 6, to: 6.3, color: k % 2 ? STONE : DARK }); // brick patterns
      for (const x of [-19, -8.9, 8.9, 19]) for (const z of [-6, 6]) { // round pillars with crowns
        post(land, x, 2, z, 1.9, 36, '#cc6a44', 1.9, 10); for (const y of [9, 16, 23]) post(land, x, y, z, 2.1, 0.9, STONE, 2.1, 10);
        loft(land, [[0, 1.9, 1.9, STONE], [2.4, 3.2, 3.2, BRICK], [4.2, 3.2, 3.2, STONE], [5, 3.2, 3.2], [5, 0, 0]], { seg: 12, at: [x, 37.6, z] });
        for (let i = 0; i < 8; i++) { const a = i * PI / 4; loft(land, [[0, 0.7, 0.7], [2.4, 0, 0]], { seg: 5, color: STONE, at: [x + cos(a) * 2.5, 42.6, z + sin(a) * 2.5] }); } land.ball(1.7, { color: BRICK, at: [x, 43, z] }, 8, 6);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) palm(land, s * (26 - i * 0.5), 6 + i * 11 - 6, 2);
    },
  },

  // Fields of blue and red tiles with single coloured ones. In front a bench of tiles that goes up and down
  stands({ tier, along, ribbon, solid, free }) {
    const sides = ['left', 'right'], o = { run: 1, color: ['#e8dcc2', '#f6ecd6'], edge: YELLOW, corner: false, paint: (u, row) => { const n = noise(floor(u * 3), row); return n < 0.16 ? GAY[floor(n * 18)] : floor((u + 50) / 3.4 + sin(row * 1.1) * 0.4) % 2 ? ROYAL : CHERRY; } };
    const bench = (d, y, where) => along(d, 0.62, (u, side, [x, v, z], f, i) => free(u, side) && solid.box(0.6, 0.9 + sin(u * 1.1) * 0.25, 0.3, { color: GAY[floor(i / 2) % 5], at: [x, v, z], rot: [0, f, 0] }), { y, sides: where });
    const low = tier({ ...o, rows: 6, rise: 0.58 }); bench(0.1, 0.8, 'all');
    const d = low.d + 0.8, y = low.y + 2.6; tier({ ...o, at: d, rows: 4, y, rise: 0.72, sides, float: 1 });
    bench(d, y + 0.4, sides); ribbon(d - 0.14, y - 0.8, 0.5, GAY, { sides, len: 1.2 });
  },

  // White walls with a wave of tiles, two newts in the corners, and a white vault with stars
  room(r) {
    const { X, Z, H, walls, lamps } = r, C = 10.5, p = r.cut(C, { color: '#f7f2e6' });
    for (const w of [[p[0], p[1]], [p[1], p[2]], [p[3], p[4]], [p[4], p[5]]]) onWall(walls, w, (b, l) => tiles(b, floor(l / 1.5), 5, (u, v) => [u * l, H - 5 + v * 4.6 + sin(u * l * 0.45) * (1 - v) * 1.2, 0.1], (u, v) => [YELLOW, TURQ, TURQ, ROYAL, ROYAL][floor(v * 5)]));
    [[1, 2, TURQ, YELLOW, 1], [3, 4, ORANGE, ROYAL, -1]].forEach(([i, k, c, d, q]) => onWall(walls, [p[i], p[k]], (b, l) => put(b, { at: [l / 2, 1, 0.6], scale: [0.95, 0.77, 1] }, (m) => newt(m, c, d, q))));
    r.mural({ from: C + 0.6, to: 2 * Z - C - 0.6, y0: 4.9, y1: 13, frame: TURQ });
    r.shell((u, v) => sin(v * PI) * (4.5 + cos(u * 19)), { nx: 20, nz: 16, color: (i, k) => (k < 1 || k > 14 ? ROYAL : k < 2 || k > 13 ? TURQ : (i + k) % 2 ? '#fffaf0' : '#f2ead8'), end: '#f7f2e6' });
    for (let i = 0; i < 6; i++) for (const k of [-1, 0, 1]) extrude(lamps, starOf(6, 2.2, 1.2).map(([a, c]) => [i * 10.5 - 24 + k * k * 5 + a, k * 12 + c]), { axis: 'y', from: H + 2.3 - k * k * 1.2, to: H + 2.5 - k * k * 1.2, color: GAY[(i * 2 + k + 1) % 5] });
  },

  // Newts on a beach of tiles between the arch and the sea
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f9be8', '#e2f6ff'); disk('#fff0a0', 860, 46, 28); for (const x of [120, 320, 690]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 44, 20 - q * q / 99);
    box('#1f8fd8', 0, 118, w, 60); for (let i = 0; i < 24; i++) box(WHITE, (i * 173) % w, 126 + i % 5 * 9, 30, 2);
    for (const x of [110, 800, 930]) { poly(WHITE, [[x, 60], [x, 116], [x + 34, 116]]); poly(CHERRY, [[x - 20, 120], [x + 36, 120], [x + 26, 132], [x - 12, 132]]); }
    for (let i = 0; i < 52; i++) for (let k = 0; k < 5; k++) box(shade([SAND, '#ffe08a', CREAM, SAND, '#a8e0d4'][floor(k + 2 + sin(i * 0.4) * 1.1) % 5], 0.9 + noise(i, k) * 0.14), i * 20, 166 + k * 19, 19, 18);
    for (const x of [330, 380, 644, 694]) { poly('#8a5c3a', [[x, 180], [x + 4, 84]], 7); for (const a of [-2.9, -2.3, -1.6, -0.8, -0.2]) poly('#2f9a4e', [[x + 4, 84], [x + 4 + cos(a) * 20, 78 + sin(a) * 20], [x + 4 + cos(a) * 36, 92 + sin(a) * 20]], 7); }
    box(BRICK, 440, 50, 144, 136); disk('#bfe8fb', 512, 120, 30); box('#bfe8fb', 482, 120, 60, 66); box(STONE, 436, 62, 152, 18); box(DARK, 436, 80, 152, 4); for (let i = 0; i < 12; i++) box('#b08e5c', 444 + i * 12, 65, 5, 14);
    for (const x of [440, 478, 546, 584]) { box('#cc6a44', x - 6, 44, 12, 142); box(STONE, x - 10, 36, 20, 10); for (const q of [-8, 0, 8]) poly(STONE, [[x + q - 4, 37], [x + q, 24], [x + q + 4, 37]]); }
    const molch = (x, y, s, c, d) => {
      const at = (p) => p.map(([a, b]) => [x + a * s, y + b * s]);
      for (const a of [-26, 18]) for (const q of [-1, 1]) { poly(c, at([[a, 0], [a + 8, q * 20], [a + 18, q * 24]]), 8 * abs(s)); disk(d, x + (a + 20) * s, y + q * 24 * s, 7 * abs(s)); }
      poly(c, at([[-88, -26], [-74, -32], [-62, -14], [-46, 0]]), 11 * abs(s)); poly(c, at([[-46, 0], [-16, -5], [22, 0]]), 27 * abs(s)); disk(c, x + 48 * s, y - 6 * s, 25 * abs(s), 19 * abs(s)); for (const a of [-44, -22, 0, 20]) disk(d, x + a * s, y - 4 * s, 5 * abs(s));
      disk(WHITE, x + 54 * s, y - 20 * abs(s), 9 * abs(s)); disk(INK, x + 57 * s, y - 20 * abs(s), 5 * abs(s)); poly(INK, at([[48, 2], [58, 5], [68, -2]]), 3);
    };
    molch(150, 200, 1, CHERRY, YELLOW); molch(330, 222, 0.7, ROYAL, WHITE); molch(700, 222, -0.7, ORANGE, ROYAL); molch(890, 200, -1, TURQ, YELLOW);
    disk(WHITE, 250, 186, 17); disk(CHERRY, 250, 186, 7);
  },
};
