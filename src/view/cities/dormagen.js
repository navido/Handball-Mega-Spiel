// Dormagen: the Schatztruhe. In Zons, a part of the town, ships on the Rhine once had to pay a toll. The building IS the treasure chest of the dwarfs who collect it:
// oak boards, iron bands, jewels in the walls, a curved lid with its hinge at the far end, and the keyhole in the golden plate is the door.
// Small: a closed chest. Middle: the lid opens and gold shines out. Large: wide open, with a mountain of gold, a crown, a cup and a toll bar.
// Inside one sits in the chest: boards, iron bands, lanterns, and a dwarf on a heap of coins in both corners beside the goal.
import { arcOf, battlement, beam, blob, block, brush, cone, copies, disc, extrude, gabled, loft, onWall, path, put, ringOf, road, sails, ship, spread, tower, tree, tube, vaultRoof, wallsOf, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#d0202e', WHITE = '#ffffff', OAK = '#b9763a', BARK = '#9a5c2b', IRON = '#3b3644', GOLD = '#ffc629', DEEP = '#e0971a', SHINE = '#ffe070', GEMS = ['#ff2f4e', '#12c46a'], COATS = ['#2f62b8', '#2c7a50'], INK = '#2a2230', SKIN = '#f3c09a', LIT = '#ffe9a0';
const SLATE = '#4c5668', BRICK = '#a4573f', TUFF = '#d3b88c', BASALT = '#756a66', LAWN = '#86b552', WATER = '#3a8fd0';

// a cut stone, its flat side looks up. r = half width
const gem = (b, at, r, color) => loft(b, [[-r, 0, 0], [0.1 * r, r, r], [r * 0.6, r * 0.62, r * 0.62], [r * 0.6, 0, 0]], { seg: 6, color, at });
const dot = (b, r, at, color) => b.ball(r, { color, at }, 7, 5);
// a jewel in a golden ring on a wall, it looks to +z
const jewel = (both, at, r, color) => put(both, { at, rot: [PI / 2, 0, 0] }, ([b, l]) => { loft(b, [[0, r * 1.4, r * 1.4, DEEP], [r / 4, r * 1.3, r * 1.3, GOLD], [r / 4, 0, 0]], { seg: 14 }); gem(l, [0, r * 0.3, 0], r, color); });
// a heap of gold with n coins on it
const pile = (b, r, h, n, c = 1) => {
  cone(b, 0, 0, 0, r, h, DEEP, 14);
  copies(b, Array.from({ length: n }, (_, i) => { const t = ((i + 0.6) / n) ** 0.6 * 0.8, a = i * 2.4; return { at: [Math.sin(a) * t * r, h * (1 - t), Math.cos(a) * t * r], turn: a, rot: [Math.atan2(h, r) + (i % 3 - 1) * 0.3, 0, 0] }; }), (q) => loft(q, [[0, c, c, DEEP], [c * 0.3, c, c, SHINE], [c * 0.3, c * 0.7, c * 0.7, GOLD], [c * 0.3, 0, 0]], { seg: 9 }));
};
// a dwarf, 1 unit high with his hat, looks to +z. He holds a lantern. sit = his legs hang down in front
const dwarf = (b, l, coat, sit) => {
  for (const s of [-1, 1]) {
    const foot = sit ? [s * 0.1, -0.1, 0.24] : [s * 0.1, 0.05, 0.05], hand = s > 0 ? [0.3, 0.42, 0.16] : [-0.27, 0.24, 0.12];
    beam(b, [s * 0.1, 0.14, sit ? 0.18 : 0], foot, 0.11, INK); b.ball(0.075, { color: INK, at: foot, scale: [1, 0.8, 1.5] }, 7, 5);
    beam(b, [s * 0.15, 0.42, 0], hand, 0.1, coat); dot(b, 0.055, hand, SKIN); dot(b, 0.024, [s * 0.055, 0.6, 0.125], INK);
  }
  blob(b, [0, 0.28, 0], [0.19, 0.2, 0.16], coat, { taper: 0.2, seg: 10, rows: 7 }); blob(b, [0, 0.56, 0], 0.14, SKIN, { seg: 10, rows: 7 }); blob(b, [0, 0.43, 0.1], [0.11, 0.17, 0.07], WHITE, { taper: -0.4, seg: 9, rows: 7 });
  dot(b, 0.045, [0, 0.56, 0.15], '#e89a7c'); loft(b, [[0.62, 0.15, 0.15], [0.65, 0.17, 0.17], [0.82, 0.09, 0.09], [1, 0, 0]], { seg: 10, color: RED });
  l.box(0.1, 0.13, 0.1, { color: LIT, at: [0.3, 0.29, 0.17] }); for (const y of [0.21, 0.37]) b.box(0.13, 0.03, 0.13, { color: GOLD, at: [0.3, y, 0.17] });
};

export default {
  id: 'dormagen',
  name: { de: 'Schatztruhe', en: 'The Treasure Chest' }, hello: { de: 'ZOLL: 1 TOR!', en: 'TOLL: 1 GOAL!' }, colors: [RED, WHITE],
  look: { out: '#a82a34', wood: '#f0c98e', area: '#e8713f' },
  mood: { like: 'gold', top: '#4a86d4', low: '#ffdda6' }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 25, 32), h: pick(13.5, 15, 18) }),

  // The Rhine with its meadows, poplars and villages
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 4 ? '#9cc45e' : '#e8cf52');
    for (const [m, c] of [[8, '#e6d3a0'], [0, WATER]]) road(ground, [[-440, -130], [-150, -92], [30, -74], [200, -74], [460, -150]], 34 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#e2c592');
    put(land, { at: [-74, 0, -92], turn: 0.1 }, (b) => ship(b, { len: 34, hull: RED, masts: 2, rows: 2, sail: WHITE}));
    copies(land, Array.from({ length: 12 }, (_, i) => ({ at: [-190 + i * 15, 0, -134 - (i % 3) * 12], turn: i % 3 })), (b) => gabled(b, { wall: '#f4e6cc' }));
    spread(rnd, 50, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && (z > -46 || z < -172), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#6aae4a']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(34, 41, 49), Z = pick(23.5, 28.5, 35.5), h = pick(12, 15, 18), R = pick(10.5, 12, 13), lift = pick(0, 0.1, 0.17), L = x1 + 37, n = pick(3, 3, 5), both = [shell, lamp];
   
    disc(ground, 6, 0, x1 + 12, Z + 13, '#e2c592');
    // the box: boards, iron bands with golden rivets, and jewels between them
    const rivet = (b, ...at) => dot(b, 0.5, at, GOLD);
    block(shell, -36.5, h - 1, 0.5 - Z, x1 - 0.5, h - 0.2, Z - 0.5, DEEP);
    Object.values(wallsOf(-37, -Z, x1, Z)).forEach((wall, j) => onWall(both, wall, ([b, l], w) => {
      const m = j ? n : 2, k = pick(5, 6, 7), at = (i) => i * w / m;
      for (let i = 0; i < k; i++) block(b, 0, i * h / k, -1, w, (i + 1) * h / k - 0.25, i % 2 ? 0 : 0.2, i % 2 ? BARK : OAK); block(b, 0.2, 0, -0.9, w - 0.2, h - 0.3, -0.2, IRON);
      for (const [y, c] of [[0, IRON], [h - 1.7, IRON], [h, GOLD]]) block(b, -0.5, y, -0.8, w + 0.5, y + (c === GOLD ? 0.6 : 1.7), 0.6, c);
      for (let i = 0; i <= m; i++) { const x = Math.max(1.2, Math.min(w - 1.2, at(i))); block(b, x - 1.5, 0, -0.5, x + 1.5, h, 0.7, IRON); for (let y = 1; y < h; y += (h - 2) / 4) rivet(b, x, y, 0.8); }
      for (let i = 0; i < m; i++) {
        const x = at(i + 0.5), y = h * 0.48, r = pick(2.3, 2.7, 3);
        if (i === (m - 1) / 2) { // the handle
          for (const s of [-1, 1]) block(b, x + s * 5 - 1, y + 1, 0, x + s * 5 + 1, y + 4, 1.2, IRON); tube(b, arcOf([x - 5, y + 2.5, 1.6], [x + 5, y + 2.5, 1.6], -5.5, 10), 0.75, GOLD);
        } else jewel([b, l], [x, y, 0], r, GEMS[i % 2]);
      }
    }));
    // the lid, closed or open. Built around its hinge, the front edge is at x = -L
    put(both, { at: [x1, h + 0.4, 0], rot: [0, 0, -lift] }, ([b, l]) => {
      const arc = (q) => Array.from({ length: 17 }, (_, i) => [-L / 2 + Math.cos(i / 16 * PI) * (L / 2 + q), Math.sin(i / 16 * PI) * (R + q)]);
      vaultRoof(b, [-L, -Z, 0, Z], { y: 0, h: R, n: 16, axis: 'z', over: 0.05, rim: IRON, color: [OAK, BARK], ends: OAK }); block(b, -L - 0.5, -0.5, -Z - 0.5, 0.5, 1.2, Z + 0.5, IRON); block(b, 1 - L, -0.7, 1 - Z, -1, -0.45, Z - 1, RED);
      for (const z of pick([-1, 0, 1], [-1, -0.36, 0.36, 1], [-1, -0.5, 0, 0.5, 1])) { const m = z * (Z - 1); extrude(b, [...arc(0.8), ...arc(-2).reverse()], { from: m - 1.5, to: m + 1.5, color: IRON }); arc(0.8).forEach(([x, y], i) => i % 2 && rivet(b, x, y, m)); }
      jewel([b, l], [-L / 2, R * 0.47, Z], R * 0.27, GEMS[0]);
    });
    // the treasure
    if (size > 1) {
      put(shell, { at: [pick(0, -14, -10), h, 0], scale: [1, 1, 1.25] }, (b) => pile(b, pick(0, 20, 24), pick(0, 4.5, 10), pick(0, 44, 70), 1.7));
      for (const s of [-1, 1]) for (const [x, z, r] of [[-32.5, 8, 1.6], [-33, 21, 2], [-20, 26, 2], [-8, 27, 1.5]]) gem(lamp, [x, h + r, s * z * Z / 35], r * pick(0, 0.7, 1.15), GEMS[x + z + s & 1]);
    }
    if (size > 2) {
      loft(shell, [[0, 2.6], [0.6, 2.4], [1.2, 0.6], [4, 0.6], [5, 2.6], [9.4, 3.3], [9.4, 2.8], [8, 0]].map(([y, r]) => [y, r, r, y === 5 ? SHINE : GOLD]), { seg: 14, at: [-31, h, 15] });
      put(both, { at: [-30, h, -15] }, ([b, l]) => { loft(b, [[0, 4, 4, GOLD], [1, 4, 4, RED], [3.4, 4.3, 4.3, GOLD], [4.4, 4.4, 4.4, DEEP], [0.5, 3.8, 3.8]]); for (const [x, z] of ringOf(8, { rx: 4.1 })) { cone(b, x, 4, z, 1.3, 4, GOLD, 5); dot(l, 0.7, [x, 8, z], GEMS[0]); } });
      // the toll bar beside the way
      block(shell, -47, 0, -12, -45, 4, -10, IRON); for (let i = 0; i < 7; i++) beam(shell, [-46, 3 + i * 2, -11 - i * 0.6], [-46, 5 + i * 2, -11.6 - i * 0.6], 0.9, i % 2 ? WHITE : RED);
    }
    // the door: a keyhole in a golden plate
    const H = pick(14, 15.5, 17), w = pick(9, 10, 11), r = pick(3.8, 4.3, 4.8), y = H - r - 2, hole = [[-6, 0.02], [6, 0.02], ...Array.from({ length: 13 }, (_, i) => { const a = (i * 24 - 54) / 180 * PI; return [Math.cos(a) * r, y + Math.sin(a) * r]; })];
    put(both, { at: [-37, 0, 0], turn: -PI / 2 }, ([b, l]) => {
      const plate = (m) => [[-w - m, 0], [w + m, 0], [w + m, H - 3], [w - 3, H + m], [3 - w, H + m], [-w - m, H - 3]];
      extrude(b, plate(0.9), { from: 0, to: 3.6, color: DEEP, holes: [hole] }); extrude(b, plate(0), { from: 3.6, to: 4.2, color: GOLD, holes: [hole] }); extrude(l, plate(-1), { from: 0.8, to: 1, color: '#fff0b0' });
      for (const s of [-1, 1]) { for (const v of [1.5, H * 0.42, H * 0.74]) rivet(b, s * (w - 1.2), v, 4.3); jewel([b, l], [s * (w - 2), H * 0.58, 4.2], 1, GEMS[s > 0 ? 0 : 1]); put([b, l], { at: [s * (w + 3.7), 0, 5.5], scale: pick(6.5, 7.5, 9) }, ([q, g]) => dwarf(q, g, COATS[s > 0 ? 1 : 0])); if (size > 1) put([b, l], { at: [s * (w + 6.5), h + 0.4, 0.8], scale: pick(0, 7, 9) }, ([q, g]) => dwarf(q, g, '#7a4aa8', 1)); }
    });
    sign({ at: [-41.6, H + 2.2, 0], w: w * 1.7, h: 3.2, back: RED });
  },

  landmark: {
    name: { de: 'Zollfeste Zons', en: 'Zons Customs Fortress' }, at: [130, -113], turn: -0.3,
    build({ land }) { // it looks to +z
      const wall = [[-32, 8], [20, 8]];
      block(land, -32, -0.5, 5.5, 20, 9, 8, BASALT); battlement(land, wall, { y: 9, h: 1.7, w: 1.7, gap: 1.4, d: 1.4, color: TUFF });
      copies(land, Array.from({ length: 9 }, (_, i) => ({ at: [-24 + i * 4.6, 0, i % 2 ? -4 : -14] })), (b) => gabled(b, { w: 7.5, h: 9, top: 6, wall: '#f6ead2' }));
      // the square Rhine tower
      tower(land, { at: [-6, 4], parts: [[10, 7.4, BASALT, 7.1], [15, 7, BRICK], [1, 7.5, TUFF], [9, 6.9, BRICK], [1.2, 7.7, TUFF], [3, 7.7, BRICK]], roof: { kind: 'crown', h: 2, color: TUFF } }); tower(land, { at: [-6, 4], y: 39, parts: [[3, 5, BRICK]], roof: { kind: 'tent', h: 9, color: SLATE } });
      for (const q of [[[-13, 11.1], [1, 11.1]], [[-13.1, -3], [-13.1, 11]]]) windows(land, q, { n: 3, rows: 3, y: 13, gap: 7.6, w: 1.7, h: 4, round: true, color: INK });
      // the round Juddeturm with its curved hood of slate
      tower(land, { at: [16, 6], seg: 16, parts: [[9, 5.4, BASALT, 5], [18, 5, TUFF, 4.6], [1.2, 5.3, BRICK]] }); windows(land, [[12, 11.2], [20, 11.2]], { n: 1, rows: 3, y: 9, gap: 6, w: 1.3, h: 3, color: INK, round: true });
      loft(land, [[0, 5.9], [1.6, 5.7], [4, 4.3], [6, 2.6], [7.4, 1.8], [7.5, 1.5, TUFF], [10, 1.5], [10, 2.3], [11.6, 1.8], [13.4, 0.5], [16.5, 0]].map(([y, r, c = SLATE]) => [y, r, r, c]), { seg: 16, at: [16, 28.2, 6] }); dot(land, 0.8, [16, 44.6, 6], GOLD);
      // the windmill in the corner of the wall
      tower(land, { at: [-30, 6], seg: 12, parts: [[18, 5.6, TUFF, 4.2]], roof: { kind: 'dome', h: 4, color: SLATE } }); put(land, { at: [-30, 19, 11.4] }, (b) => sails(b, { r: 12 }));
    },
  },

  // Seats in cherry and white hoops, a golden band with jewels in front
  stands({ tier, pick, size, front, along, ribbon, solid, glow, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, paint: (u, row) => (row % 2 ? WHITE : RED), color: [OAK, '#cf8d4c'], edge: GOLD, corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all });
    const band = (d, y, where, gaps) => { front(d, y, y + 0.7, GOLD, { sides: where, gaps }); along(d - 0.01, 2, (u, side, p, f, i) => free(u, side) && glow.box(0.5, 0.5, 0.14, { color: GEMS[i % 2], at: p, rot: [0, f, PI / 4] }), { y: y + 0.35, sides: where }); };
    band(0.04, 0.6, all, true);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); band(d - 0.1, y - 0.6, sides);
  },

  // The chest from inside
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, size } = r, low = pick(1.3, 4.9, 5), c = pick(6, 9, 13), up = pick(3, 4, 6), rib = (x) => path(beams, Array.from({ length: 13 }, (_, i) => [x, H - 0.5 + Math.sin(i / 12 * PI) * up, (i / 6 - 1) * (Z - 0.3)]), 0.9, IRON);
    r.plain({ color: '#c98b4c' }); for (let y = 2; y < H; y += 2) r.band(y, 0.14, BARK);
    r.pillars({ color: IRON, w: 1.1, step: 10.6, sides: ['left', 'right'] }); r.band(H - 0.6, 1.2, IRON, { t: 0.5 });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(7, 7.4, 9.4), frame: GOLD, out: 0.3 });
    // jewels on the long walls
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let k = 0; k < 7; k++) { const t = 6 + k * 8, x = s === 'left' ? l - t : t; jewel([b, g], [x, H - 4.5, 0], 1.5, GEMS[k % 2]); } }, [walls, glow]);
    // heaps of gold, and a dwarf with a crown who stands in it up to his belly
    if (size > 1) r.niche(walls, (b) => pile(b, pick(0, 5, 9), pick(0, 4.5, 8.5), pick(0, 20, 24), 0.9), { m: pick(0, 5.4, 10.5) });
    r.niche([walls, glow], ([b, g], q) => { pile(b, pick(2.7, 3.6, 5), pick(3, 3.6, 4.5), 30, 0.55); put([b, g], { at: [0, 0.3, 0], scale: pick(6, 7.3, 9) }, ([k, e]) => { dwarf(k, e, COATS[q > 0 ? 1 : 0]); loft(k, [[0.64, 0.18, 0.18], [0.72, 0.19, 0.19]], { seg: 12, color: GOLD }); for (const [x, z] of ringOf(7, { rx: 0.17 })) cone(k, x, 0.7, z, 0.06, 0.15, GOLD, 4); }); });
    // the lid
    r.shell((u, v) => Math.sin(v * PI) * up, { nx: 1, nz: 16, color: (i, k) => (k % 2 ? '#c98b4c' : '#dba163'), end: '#c98b4c' }); for (let x = -26; x < X; x += pick(9, 8, 8)) rib(x);
    const rows = pick([-7, 7], [-10, 0, 10], [-15, -5, 5, 15]), step = pick(10, 9, 8); r.pendants({ shape: 'box', rows, step, r: 0.8, color: LIT, cable: GOLD, y: H - 1 }); for (let x = -22; x < X - 2; x += step) for (const z of rows) for (const y of [0.5, 1.4]) beams.box(1.6, 0.3, 1.6, { color: IRON, at: [x, H - y, z] });
  },

  // A ship comes to Zons and pays with a handball
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3b97e0', '#ffeec0'); disk('#fff3a8', 300, 50, 26); for (const x of [90, 700, 900]) { disk(WHITE, x, 46, 48, 14); disk(WHITE, x, 38, 24, 20); }
    disk('#7fb356', 512, 200, 700, 50); for (let i = 0; i < 12; i++) { const x = 318 + i * 34; box('#f6ead2', x, 118, 32, 50); poly('#c04a38', [[x - 4, 120], [x + 16, 94], [x + 36, 120]]); }
    box(BASALT, 300, 146, 440, 42);
    box(BRICK, 540, 44, 66, 144); box(TUFF, 532, 38, 82, 9); for (let i = 0; i < 4; i++) box(TUFF, 533 + i * 22, 28, 13, 11); poly(SLATE, [[548, 28], [573, 2], [598, 28]]); for (let i = 0; i < 9; i++) box(INK, 552 + (i % 3) * 17, 56 + (i / 3 | 0) * 40, 7, 16);
    box(TUFF, 400, 70, 42, 118); poly(SLATE, [[393, 72], [404, 50], [416, 38], [416, 24], [421, 8], [426, 24], [426, 38], [438, 50], [449, 72]]); for (const y of [84, 116]) box(INK, 417, y, 8, 15);
    box(WATER, 0, 184, w, 80); for (let i = 0; i < 20; i++) box('#7cc0ee', (i * 173) % w, 192 + (i * 29) % 60, 40, 3);
    const man = (x, y, s, c, d) => { const p = (...q) => q.map(([a, b]) => [x + a * s * d, y + b * s]); poly(c, p([-22, 0], [-16, -44], [16, -44], [22, 0])); poly(c, p([12, -36], [40, -46]), 11 * s); disk(SKIN, x + 42 * s * d, y - 47 * s, 7 * s); disk(SKIN, x, y - 54 * s, 17 * s); poly(WHITE, p([-15, -50], [18, -50], [6, -18])); poly(RED, p([-20, -60], [20, -60], [-4, -104])); disk(BRICK, x + 6 * s * d, y - 52 * s, 4 * s); for (const e of [-5, 11]) disk(INK, x + e * s * d, y - 57 * s, 2.6 * s); };
    // the ship
    poly(BARK, [[196, 40], [196, 190]], 8); poly(WHITE, [[204, 50], [204, 166], [290, 166]]); poly(RED, [[188, 56], [188, 166], [110, 166]]); man(268, 200, 0.9, COATS[0], 1); poly(RED, [[60, 186], [340, 186], [306, 236], [96, 236]]);
    // the landing stage with the chest and the bar
    box(BARK, 700, 212, 324, 14); for (const x of [716, 980]) box(BARK, x, 222, 14, 40); man(770, 212, 1.15, COATS[1], -1);
    box(OAK, 860, 168, 110, 44); disk(OAK, 915, 168, 55, 30); box(IRON, 856, 162, 118, 8); box(GOLD, 903, 158, 24, 26);
    disk(GOLD, 490, 128, 25); poly(COATS[0], [[468, 120], [490, 132], [512, 118]], 7); poly(COATS[0], [[490, 132], [488, 152]], 7);
  },
};
