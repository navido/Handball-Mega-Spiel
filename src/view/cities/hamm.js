// Hamm: the Amboss-Arena. The stadium is an anvil of black iron, and the biggest hammer in the world lies on it. The horn is the roof over the mouth of the forge.
// First the hammer lies flat, then it stands on its head, then it is lifted over the glowing iron and sparks fly. Inside, two forges burn in the corners beside the goal.
import { arcade, block, brush, copies, cutOf, disc, extrude, face, gabled, hipRoof, loft, onWall, path, poplar, put, quad, road, smoke, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#e0313d', WHITE = '#ffffff', IRON = '#454a5e', DARK = '#2b2e3d', STEEL = '#a3acc2', SHINE = '#626a86', ASH = '#d9ab72', HOT = '#ff8a24', LIT = '#ffd05c';
const BRICK = '#c04a34', DEEP = '#8c3030', STONE = '#f4dfb8', ROOF = '#5c3340', SLATE = '#3f4c66', LAWN = '#6fa35a', POOL = '#4f8fd0', ORANGE = '#f2682c';

// An anvil with its horn to -x: x1 = its heel, z = half of the width of its foot, h = its height
const anvil = (b, x1, z, h, seg = 16) => {
  const rows = [[0, -35, 5, 1], [0.15, -35, 5, 1, IRON], [0.21, -32, 8, 0.9, SHINE], [0.29, -22, 14, 0.62, IRON], [0.38, -14, 18, 0.48, IRON], [0.58, -13, 18, 0.46, IRON], [0.68, -15, 11, 0.52, DARK], [0.75, -19, 0, 0.64, DARK], [0.96, -19, 0, 0.64, IRON], [1, -18, 1, 0.62, STEEL]].map(([y, a, e, q, c]) => [y * h, c, cutOf(a, x1 - e, z * q, z * 0.1)]);
  rows.slice(1).forEach(([y, c, p], k) => { const [v, , q] = rows[k]; p.forEach((a, i) => { const j = (i + 1) % 8; quad(b, [q[j][0], v, q[j][1]], [q[i][0], v, q[i][1]], [a[0], y, a[1]], [p[j][0], y, p[j][1]], c); }); });
  face(b, rows[9][2].map(([x, w]) => [x, h, w]), [0, 1, 0], STEEL);
  const R = [1, 1, 0.84, 0.63, 0.38, 0.06].map((t) => t * z * 0.33); put(b, { at: [0, h * 0.95, 0], scale: [1, 0.62, 1] }, (q) => tube(q, R.map((r, i) => [-15 - i * 6.8, i * i * 0.14 - r, 0]), R, [IRON, IRON, SHINE, SHINE, STEEL], { seg }));
};
// A hammer: its head is 2 high with the middle at the origin, the handle goes l metres to +x
const hammer = (b, l, seg = 8) => {
  loft(b, [[-1, 0, 0, STEEL], [-1, 0.5, 0.5, STEEL], [-0.9, 0.58, 0.58, STEEL], [-0.66, 0.58, 0.58, DARK], [-0.5, 0.44, 0.44, DARK], [0.5, 0.44, 0.44, STEEL], [0.62, 0.52, 0.52, STEEL], [1, 0.46, 0.14, STEEL], [1, 0, 0]], { seg });
  tube(b, Array.from({ length: 8 }, (_, i) => [i * l / 7 - 0.1, 0, 0]), [0.17, 0.17, 0.18, 0.18, 0.19, 0.2, 0.22, 0.2], [ASH, RED, WHITE, RED, WHITE, RED, ASH], { seg });
};
const shoe = (b, r, w) => path(b, Array.from({ length: 11 }, (_, i) => { const a = i * 0.5 + 0.65; return [Math.sin(a) * r, 0, Math.cos(a) * r]; }), w, HOT);

export default {
  id: 'hamm',
  name: { de: 'Amboss-Arena', en: 'Anvil Arena' }, hello: { de: 'HAMMERHART!', en: 'HAMMER TIME!' }, colors: [RED, WHITE],
  look: { out: '#666c86', wood: '#efc48c', area: '#ee5f2e' },
  mood: { like: 'dusk' }, light: 'warm', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The meadows of the Lippe with poplars, and the town with its red roofs
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#7fae62'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#8dba6c' : LAWN);
    for (const [m, c] of [[6, '#a5c47c'], [0, POOL]]) road(ground, [[-420, -130], [-170, -84], [-40, -104], [40, -170], [200, -210], [460, -190]], 20 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#c9a58a');
    copies(land, Array.from({ length: 20 }, (_, i) => ({ at: [(i % 10) * 15 - 180, 0, -150 - (i % 3) * 6 - (i > 9) * 26], light: 0.85 + (i * 3 % 4) * 0.06 })), (b) => gabled(b, { w: 12, h: 9, d: 12, wall: '#f0d8b4', roof: '#a8403a', panes: LIT }));
    for (let i = 0; i < 12; i++) poplar(land, 150 + i * 9, -60 - i * 9, 1.9);
    spread(rnd, 46, [-190, -80, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 90, z + 122) > 72 && x - z < 190 && !(x < -40 && Math.abs(z) < 26), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4b8f4c', '#5ca355']));
  },

  house({ ground, shell, lamp, pick, size, sign, rnd }) {
    const x1 = pick(41, 48, 56), Z = pick(30, 35.5, 41), h = pick(17, 21, 25), both = [shell, lamp];
    for (const [m, c] of [[17, '#8f7f86'], [14, '#5d5a6c'], [6, HOT], [5, '#3d3b4c']]) extrude(ground, cutOf(-35 - m, x1 - 5 + m, Z + m, Z * 0.1 + m * 0.6), { axis: 'y', to: 0, color: c });
    anvil(shell, x1, Z, h);
    // windows like embers in the waist, glowing seams and rivets
    for (const s of [-1, 1]) {
      const w = (x0, x2, z) => (s > 0 ? [[x0, z], [x2, z]] : [[x2, -z], [x0, -z]]), n = pick(6, 8, 10);
      windows(lamp, w(-10, x1 - 20, Z * 0.47), { n, y: h * 0.44, w: h * 0.1, h: h * 0.1, off: 0.3, color: (i) => (i % 3 ? HOT : LIT), frame: [shell, DARK] });
      windows(lamp, w(-28, x1 - 12, Z), { n: n + 2, y: h * 0.05, w: 2.6, h: h * 0.08, off: 0.2, color: (i) => (i % 3 ? HOT : LIT) });
      onWall(both, w(-14, x1 - 4, Z * 0.64), ([b, l], len) => { block(l, 0, h * 0.76, 0, len, h * 0.775, 0.25, HOT); for (let i = 0; i <= n * 2; i++) for (const y of [0.8, 0.92]) b.ball(0.55, { color: STEEL, at: [len * i / n / 2, h * y, 0] }, 6, 4); });
    }
    sign({ at: [x1 / 2 - 9, h * 0.86, Z * 0.64 + 0.4], turn: 0, w: pick(24, 30, 36), h: h * 0.16, back: RED });
    // the hammer, the glowing iron under it, and sparks
    const s = pick(7, 7.4, 7.9), at = pick([-8, h + 4, -3], [4, h + 7.4, 0], [6, h + 11.8, 0]), X = pick(8, -9, 4), Q = pick(11, 0, 0);
    put(shell, { at, scale: s, rot: pick([PI / 2, 0, 0], [0, 0, 0], [0, 0, -0.25]) }, (b) => hammer(b, 4.8, 12));
    put(lamp, { at: [X, h + 0.7, Q], turn: 0.6 }, (b) => shoe(b, pick(4, 5, 8), pick(1.4, 1.7, 2.4)));
    for (let i = 0; i < pick(8, 14, 30); i++) { const a = i * 2.4, r = pick(5, 7, 13) * rnd(0.6, 1.2), y = rnd(0.2, 0.8) * r, p = (t) => [X + Math.cos(a) * r * t, h + 1 + y * t, Q + Math.sin(a) * r * t]; tube(lamp, [p(0.5), p(1)], 0.1, i % 2 ? LIT : HOT, { top: 0.4, seg: 4 }); lamp.ball(0.6, { color: LIT, at: p(1.15) }, 4, 3); }
    // the mouth of the forge
    const w = pick(8.6, 10, 12), g = pick(7.6, 9, 11.5), o = 5.6;
    block(shell, -37, 0, -w, -13, g, w, DEEP);
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h: g, depth: 5, pier: 1 - o / w, spring: 0.3, color: BRICK, edge: DARK, pane: [lamp, LIT] });
    onWall(both, [[-42, -w], [-42, w]], ([b]) => { for (let y = 0; y * 1.3 < g - 1; y++) for (const q of [0, 1]) block(b, q ? w + o + 0.4 : 0, y * 1.3 + 0.9, 0, q ? w * 2 : w - o - 0.4, y * 1.3 + 1.1, 0.08, '#e88a68'); block(b, -0.6, g, -5.4, w * 2 + 0.6, g + 0.7, 0.5, DARK); });
    sign({ at: [-42.6, g + 0.7 + h * 0.06, 0], w: w * 1.6, h: h * 0.12, back: RED });
    if (size < 3) return;
    // a chimney, and tongs that lean at the wall
    tower(shell, { at: [30, -36], seg: 12, parts: [[3, 5, DARK], [33, 4, BRICK, 3], [2, 3.8, STONE], [2, 3, DEEP]] }); lamp.ball(2.6, { color: HOT, at: [30, 40, -36], scale: [1, 0.5, 1] }, 10, 6); smoke(shell, 30, 40, -36, { h: 7, r: 2.6, drift: 5, color: '#e8c8d0' });
    for (const q of [-1, 1]) tube(shell, [[38 + q * 6, 4, 39], [38 - q, 16, 32], [38 - q * 4, 20, 30], [38 - q * 0.8, 25, 28]], 0.9, [RED, STEEL, STEEL], { seg: 8 });
  },

  landmark: {
    name: { de: 'Schloss Oberwerries', en: 'Oberwerries Castle' }, at: [93, -128], turn: -0.3, scale: 1.08,
    build({ land, glow }) { // it looks to +z
      const pool = (rx, rz, y, c) => loft(land, [[0, rx, rz, c], [y, rx, rz, c], [y, 0, 0]], { seg: 32, e: 3, at: [0, 0, 8] }); pool(62, 46, 0.1, '#a5c47c'); pool(58, 42, 0.3, POOL);
      // what the water mirrors
      for (const [x0, x2, z, c] of [[-35, -13, 36, '#a0587c'], [-13, 15, 20, '#8a5a88'], [15, 31, 44, '#a0587c']]) block(land, x0, 0.3, 12, x2, 0.45, z, c);
      const wall = (x0, z0, x2, z2, y, n) => { block(land, x0, 2, z0, x2, y, z2, BRICK); for (const x of [x0, x2]) block(land, x - 0.9, 2, z2 - 1.5, x + 0.9, y, z2 + 0.4, STONE); block(land, x0 - 0.8, y - 1, z0 - 0.8, x2 + 0.8, y + 0.4, z2 + 0.8, STONE); windows(glow, [[x0 + 1, z2], [x2 - 1, z2]], { n, rows: y > 20 ? 3 : 2, y: 5, gap: 7, w: 2, h: 3.6, color: '#ffe08a', frame: [land, STONE] }); };
      block(land, -36, 0, -18, 32, 2.4, 14, '#b59a86');
      wall(-14, -12, 16, 4, 18, 5); hipRoof(land, [-16, -12, 16, 4], { y: 18, h: 11, flat: 0.8, color: ROOF });
      // the wing with its curved gable, seen from the front, and the one behind
      wall(-34, -14, -14, 12, 18, 3); const gable = (m) => { const p = [[10.6, 0], [10.6, 3], [8.6, 4], [7.6, 6.4], [6.4, 8.2], [6.4, 10], [4.4, 11], [3, 13.4], [0, 14.6]].map(([x, y]) => [x + (x && m), y + m]); return [...p, ...p.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
      put([land, glow], { at: [-24, 18, 10] }, ([b, g]) => { extrude(b, gable(1), { to: 1.8, color: STONE }); extrude(b, gable(0), { from: 1, to: 2.2, color: BRICK }); windows(g, [[-4, 2.3], [4, 2.3]], { n: 2, y: 3, w: 1.9, h: 3.4, color: '#ffe08a', frame: [b, STONE] }); b.ball(1.1, { color: STONE, at: [0, 16.5, 1] }); });
      hipRoof(land, [-34, -14, -14, 10], { y: 18, h: 11, flat: 1, color: ROOF });
      // the tower with its bell-shaped roof
      wall(14, -2, 30, 13, 26, 2); loft(land, [[26, 9.6, 9.2, SLATE], [29, 8.6, 8.2, SLATE], [33, 6, 5.8, SLATE], [36, 2.6, 2.6, STONE], [39.5, 2.3, 2.3, SLATE], [39.5, 3.2, 3.2, SLATE], [43, 0.2, 0.2]], { seg: 8, e: 0, at: [22, 0, 5.5] }); land.ball(0.9, { color: LIT, at: [22, 43.6, 5.5] });
      // the bridge
      put(land, { at: [0, 0, 14] }, (b) => { for (const x of [-4, 4]) arcade(b, [[x + 0.5, 32], [x + 0.5, 0]], { n: 4, h: 4, depth: 1, color: BRICK, edge: STONE }); block(b, -3.6, 2.6, 0, 4.4, 3, 32, STONE); }); block(glow, -2.4, 2.4, 4.1, 3.2, 8.5, 4.5, LIT);
    },
  },

  // Red and white checks. In front dark iron with rivets and a thin line that glows
  stands({ tier, pick, size, front, ribbon, along, solid, glow, niche }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#7a7f96', '#8b90a6'], edge: '#ffc07a', corner: false, paint: (u, row) => ((Math.floor((u + 48) / 2.94) + (row >> 1)) % 2 ? RED : WHITE) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }), d = low.d + 0.7, y = low.y + 2.8;
    if (size > 2) {
      tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); front(d - 0.15, y - 1.5, y + 0.5, DARK, { sides }); ribbon(d - 0.3, y - 0.4, 0.22, [HOT, LIT], { sides, len: 2 });
      along(d - 0.2, 1.6, (u, side, [x, , z]) => { for (const v of [0.1, -1.1]) solid.ball(0.17, { color: STEEL, at: [x, y + v, z] }, 5, 3); }, { sides });
    }
    // the forge and its anvil
    niche([solid, glow], ([b, g]) => {
      block(b, -4, 0, -4, 4, 4.2, -1, BRICK); for (const s of [-1, 1]) block(b, s * 3.5 - 0.6, 4.2, -4, s * 3.5 + 0.6, 9, -1, BRICK);
      block(g, -2.9, 4.2, -3.6, 2.9, 9, -3.5, HOT); for (let i = 0; i < 9; i++) g.ball(0.6, { color: i % 2 ? LIT : ORANGE, at: [i * 0.66 - 2.64, 4.6, -1.8 - (i % 3) * 0.6], scale: [1, 2 + (i * 5 % 4), 0.8] }, 6, 4);
      loft(b, [[8.9, 4.5, 2.1, DARK], [9.5, 4.5, 2.1, IRON], [11.8, 1.5, 1.2, IRON], [pick(24, 15.4, 14.4), 1.5, 1.2]], { seg: 8, e: 0, at: [0, 0, -2.6] });
      block(b, -1.6, 0, 0, 2, 4.2, 2, '#a8713f'); for (const y of [2.2, 3.5]) block(b, -1.7, y, 0, 2.1, y + 0.4, 2.1, DARK); put(b, { at: [0.3, 4.2, 1], scale: 0.065 }, (q) => anvil(q, 40, 17, 36, 8)); put(b, { at: [-0.2, 8.2, 1.2], rot: [0, 0, 0.5] }, (q) => hammer(q, 3.6));
    }, { scale: pick(0.6, 1.05, 1.4), m: pick(1.9, 3.3, 5) });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3.5, 7, 12), low = pick(1.2, 4.9, 5);
    r.cut(C, { color: '#767d99' }); for (let y = 2.4; y < H; y += 2.8) r.band(y, 0.16, DARK); r.band(H - 0.6, 1.2, DARK);
    r.mural({ from: C + 1.2, to: 2 * Z - C - 1.2, y0: low, y1: low + pick(6.6, 7.4, 9), frame: DARK, out: 0.3 });
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let k = 0; k < 6; k++) {
      const t = C + 4 + k * 8, x = s === 'left' ? l - t : t; block(b, x - 4.5, 0, 0, x - 3.5, H, 0.7, DARK);
      if (k % 2) { block(b, x - 2, H - 6.6, 0, x + 2, H - 2.6, 0.2, DARK); for (const p of [-0.9, 0.9]) for (const q of [-0.9, 0.9]) block(g, x + p - 0.75, H - 4.6 + q - 0.75, 0.2, x + p + 0.75, H - 4.6 + q + 0.75, 0.3, p * q > 0 ? LIT : HOT); } else for (const q of [-1, 1]) put(b, { at: [x + q * 1.6, H - 3, 0.9 + q * 0.3], rot: [0, 0, -PI / 2 - q * 0.6] }, (c) => hammer(c, 4.2, 6));
    } }, [walls, glow]);
    // black beams, chains and lamps of hot iron
    r.ceiling('#5d6480', H + 1.2); r.trusses({ color: DARK, shade: IRON, step: 7.5, h: 1.1, y: H + 0.6, t: 0.45 }); for (const z of [-Z, Z]) beams.box(X + 45, 1.4, 0.3, { color: DARK, at: [(X - 45) / 2, H + 0.6, z] }); beams.box(0.3, 1.4, Z * 2, { color: DARK, at: [X, H + 0.6, 0] });
    for (let x = -22; x < X - 4; x += 7.5) for (const z of pick([-7, 7], [-10, 0, 10], [-16, -5.5, 5.5, 16])) {
      const y = Math.max(12, H - 1.6); lamps.box(4.6, 0.4, 0.9, { color: '#fff0c8', at: [x, y, z] }); for (const s of [-1, 1]) { lamps.box(0.9, 0.42, 0.92, { color: HOT, at: [x + s * 2.7, y, z] }); for (let i = 0; i * 0.6 < H - y + 1; i++) beams.box(0.2, 0.34, 0.2, { color: DARK, at: [x + s * 1.8, y + 0.4 + i * 0.6, z] }); }
    }
  },

  // Hammers dance around the castle in its water
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, 190, '#3c4fae', '#ffb36c'); disk('#ffe9a0', 740, 120, 30); for (const x of [110, 330, 900]) for (const q of [-26, 0, 26]) disk('#ffd2c0', x + q, 44, 30, 9 + q % 4);
    for (let i = 0; i < 24; i++) disk(i % 2 ? '#3f7f52' : '#54965a', i * 45, 176, 32, 26 + (i % 3) * 8); box(LAWN, 0, 178, w, 90); disk(POOL, 512, 226, 290, 40);
    for (const [x, a, c] of [[374, 74, '#8a5a9c'], [448, 110, '#7a60a4'], [558, 66, '#8a5a9c']]) box(c, x, 200, a, c[1] === '8' ? 44 : 26);
    box(BRICK, 448, 128, 112, 72); poly(ROOF, [[440, 130], [456, 94], [560, 94], [560, 130]]);
    box(BRICK, 374, 126, 74, 74); for (const [c, m] of [[STONE, 4], [BRICK, 0]]) poly(c, [[372, 126], [372, 112], [384, 106], [388, 92], [396, 84], [411, 72 - m], [426, 84], [434, 92], [438, 106], [450, 112], [450, 126]].map(([x, y]) => [x + Math.sign(x - 411) * m, y - m]));
    box(BRICK, 558, 88, 66, 112); poly(SLATE, [[550, 90], [562, 76], [574, 48], [584, 40], [584, 22], [591, 6], [598, 22], [598, 40], [608, 48], [620, 76], [632, 90]]);
    for (const [x, y, a] of [[372, 124, 78], [448, 126, 112], [554, 86, 74], [366, 194, 264]]) box(STONE, x, y, a, 6); for (const x of [374, 442, 558, 617]) box(STONE, x, 126, 7, 70);
    for (const x of [386, 405, 424, 458, 476, 522, 540, 570, 594]) for (const y of x > 560 ? [100, 134, 166] : [140, 168]) box(LIT, x, y, 11, 17); box(DARK, 494, 160, 20, 38); box(STONE, 490, 196, 28, 60);
    const dance = (x, s, a) => {
      g.save(); g.translate(x, 150); g.rotate(a); g.scale(s, s);
      for (const q of [-1, 1]) { poly(DARK, [[0, 62], [q * 16, 74], [q * 14, 90], [q * 24, 90]], 6); poly(DARK, [[0, 10], [q * 26, 6], [q * 36, -18]], 6); disk(WHITE, q * 36, -20, 7); }
      for (let i = 0; i < 6; i++) box(i % 2 ? WHITE : RED, -8, i * 12 - 8, 16, 12);
      box(DARK, -30, -46, 60, 38); box(STEEL, -46, -52, 20, 50); poly(STEEL, [[28, -48], [50, -32], [50, -22], [28, -6]]); for (const q of [-9, 11]) { disk(WHITE, q, -32, 8, 9); disk(DARK, q + 2, -31, 4, 5); } poly(WHITE, [[-9, -18], [1, -13], [12, -18]], 4); g.restore();
    };
    dance(70, 0.9, -0.2); dance(190, 1.05, 0.16); dance(304, 0.8, -0.1); dance(700, 0.85, 0.18); dance(830, 1.05, -0.16); dance(956, 0.9, 0.2);
    for (let i = 0; i < 30; i++) { const x = (i * 97) % w; if (Math.abs(x - 500) > 150) disk(i % 2 ? LIT : HOT, x, 20 + (i * 53) % 90, 4); }
  },
};
