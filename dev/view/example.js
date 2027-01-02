// A finished example of a stadium file. It is not in the game. It shows that a stadium does not have to be a box: a round circus with striped tents.
//   node scripts/stadium-preview.mjs dev/view/example.js
// The contract is in "Stadiums of the clubs" in docs/architecture.md. A real file imports from '../kit/parts.js'.
import { beam, block, boat, copies, disc, extrude, field, flagpole, gabled, lamppost, loft, onWall, path, poplar, post, put, ringOf, road, spread, tent, tree } from '../../src/view/kit/parts.js';

const PI = Math.PI, RED = '#d8342f', CREAM = '#fff1d6', GOLD = '#ffc23a', BLUE = '#27509a', WOOD = '#a86f42';

export default {
  id: 'example',
  name: { de: 'Zirkus-Arena', en: 'Circus Arena' }, hello: { de: 'MANEGE FREI!', en: 'SHOWTIME!' }, colors: [RED, CREAM],
  look: { out: '#27509a', wood: '#f0c98e', area: '#e0584a' },
  mood: { like: 'gold', sun: [-0.66, 0.42, 0.55] }, light: 'gold', floor: { like: 'gold', edge: '#d88a7c' },
  hall: ({ pick }) => ({ x: pick(32, 37, 43), z: pick(23, 27, 33), h: pick(14, 16, 21) }),

  // A fair at a lake
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8dbb62'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 76), rnd(8, 20), i % 2 ? '#9cc870' : '#7fae58');
    disc(ground, 60, -190, 250, 76, '#e6d4a0'); disc(ground, 60, -192, 242, 70, '#3c93c8'); disc(ground, 2, 0, 74, 60, '#ecd3a4'); road(ground, [[-170, 0], [-40, 0]], 15, '#ecd3a4'); road(ground, [[40, -40], [118, -96]], 12, '#ecd3a4');
    for (const [x, z, s] of [[-30, -180, 1.3], [150, -206, 1.6], [20, -214, 1]]) boat(land, x, z, s, BLUE, CREAM);
    // booths with striped roofs and wagons of the circus
    for (let i = 0; i < 9; i++) { const a = -2.5 + i * 0.24, x = Math.cos(a) * 92, z = Math.sin(a) * 72; post(land, x, 0, z, 3, 3, CREAM, 3, 8); tent(land, { at: [x, 3, z], r: 4, h: 4, seg: 8, skirt: 0.6, colors: [[RED, CREAM], [BLUE, CREAM], [GOLD, CREAM]][i % 3] }); }
    copies(land, [[-96, 60, 0.3], [-82, 66, 0.1], [-66, 70, -0.1], [84, 50, 0.9], [92, 36, 1.2]].map(([x, z, turn], i) => ({ at: [x, 0, z], turn, light: 1 - i * 0.05 })), (b) => { block(b, -4, 1, -1.6, 4, 4.4, 1.6, RED); loft(b, [[4.4, 4.4, 2, GOLD], [5.4, 3.8, 1, GOLD], [5.5, 0, 0]], { e: 0, seg: 8 }); for (const x of [-2.6, 2.6]) for (const z of [-1.7, 1.7]) b.ball(0.9, { color: '#5a3a28', at: [x, 0.9, z], scale: [1, 1, 0.2] }, 10, 6); for (const x of [-2, 1]) b.box(1.6, 1.4, 0.1, { color: CREAM, at: [x, 3, 1.66] }); });
    for (let x = -130; x < -56; x += 12) for (const z of [-10, 10]) lamppost(land, glow, x, z, 5, '#8a2a28');
    copies(land, Array.from({ length: 9 }, (_, i) => ({ at: [-190 + i * 13, 0, -96 - (i % 3) * 5], light: 0.9 + (i % 3) * 0.06 })), (b) => gabled(b, { w: 11, h: 8, top: 6, beams: '#6b4630', roof: '#a5533c' }));
    spread(rnd, 60, [-200, -110, 280, 170], (x, z) => free(x, z, 14) && Math.hypot(x / 1.28, z) > 84 && z > -100 && Math.hypot(x - 128, z + 102) > 40 && !(x < -70 && z < -76), (x, z, i) => (i % 5 ? tree(land, x, z, rnd(1.2, 2), ['#5f9f4a', '#76b455', '#4f8c44'], '#7a5236') : poplar(land, x, z, rnd(1.1, 1.6))));
  },

  // Round walls of painted boards. Small: one tent. Middle: a ring of small tents around it. Big: three masts, and towers beside the gate.
  house({ shell, lamp, pick, size, sign }) {
    const X = pick(36, 41, 46), Z = pick(26, 31, 38), h = pick(7, 9, 12), n = pick(36, 44, 52), cx = X - 38, ring = ringOf(n, { x: cx, rx: X, rz: Z, e: 4 });
    ring.forEach((p, i) => onWall([shell, lamp], [ring[(i + 1) % n], p], ([b, l], len) => {
      block(b, -0.15, 0, -0.4, len + 0.15, h, 0.4, i % 2 ? RED : CREAM); block(b, -0.2, h - 0.7, -0.5, len + 0.2, h + 0.1, 0.55, GOLD); if (i % 2 === 0) block(l, len * 0.25, h * 0.32, 0.4, len * 0.75, h * 0.68, 0.5, '#ffe9ae');
    }));
    if (size > 1) ringOf(pick(0, 10, 14), { x: cx, rx: X - 4, rz: Z - 4, e: 4 }).forEach(([x, z]) => { if (x > -28) { tent(shell, { at: [x, h + 1, z], r: 4.6, h: 6, seg: 10, skirt: 1.4, colors: [BLUE, CREAM] }); flagpole(shell, x, z, { y: h + 6.5, h: 3.4, w: 2, d: 1.1, colors: [GOLD] }); } });
    tent(shell, { at: [cx, h, 0], r: X + 0.9, rz: Z + 0.9, e: 4, h: pick(11, 13, 9), seg: n, skirt: 0.9, top: pick(0.05, 0.05, 0.3), colors: [RED, CREAM] });
    const masts = pick([[0, 11]], [[0, 13]], [[-14, 21], [0, 27], [14, 21]]); // the big one has three peaks
    for (const [x, up] of masts) { if (size > 2) tent(shell, { at: [cx + x, h + 7, 0], r: x ? 13 : 16, h: up - 7, seg: 20, skirt: 2, colors: [RED, CREAM] }); flagpole(shell, cx + x, 0, { y: h + up - 1, h: 6, w: 4.4, d: 2.2, colors: [BLUE, GOLD] }); }
    // the gate: an arch with a sun of boards
    const w = pick(8, 10, 13), g = -41, top = pick(7, 8.5, 11), arc = Array.from({ length: 13 }, (_, i) => [-Math.cos(i / 12 * PI) * w, top + Math.sin(i / 12 * PI) * w * 0.55]), hole = arc.map(([u, v]) => [u * 0.74, (v - top) * 0.74 + top * 0.86]);
    extrude(shell, [[-w, 0], ...arc, [w, 0], [w * 0.74, 0], ...hole.slice().reverse(), [-w * 0.74, 0]], { axis: 'x', from: g, to: g + 1.6, color: BLUE, edge: GOLD }); block(lamp, g + 1.2, 0, -w * 0.74, g + 1.4, top * 1.2, w * 0.74, '#ffe3a0');
    for (let i = 0; i <= 12; i++) lamp.ball(0.34, { color: '#fff6c8', at: [g - 0.1, (arc[i][1] - top) * 0.88 + top, arc[i][0] * 0.88] }, 6, 4);
    if (size > 1) for (const s of [-1, 1]) { post(shell, g + 2, 0, s * (w + 4), 3.2, h + 4, CREAM, 3.2, 12); for (const y of [4, h]) post(shell, g + 2, y, s * (w + 4), 3.4, 1, RED, 3.4, 12); tent(shell, { at: [g + 2, h + 4, s * (w + 4)], r: 3.8, h: 7, seg: 12, colors: [BLUE, CREAM] }); lamp.box(0.3, 4, 2, { color: '#ffe3a0', at: [g - 1.2, h * 0.6, s * (w + 4)] }); }
    sign({ at: [g - 0.2, top + w * 0.55 + 1.6, 0], w: w * 1.7, h: pick(2, 2.4, 3), back: GOLD, ink: '#7a1f1c' });
  },

  landmark: {
    name: { de: 'Riesenrad', en: 'Ferris wheel' }, at: [128, -102], turn: -0.45,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const H = 29, R = 25, n = 16, at = (i, r, z) => [Math.sin(i / n * PI * 2) * r, H + Math.cos(i / n * PI * 2) * r, z], paint = [RED, GOLD, BLUE, '#3fae6a'];
      block(land, -16, 0, -6, 16, 1.4, 6, '#c9b48c');
      for (const z of [-4.5, 4.5]) { for (const s of [-1, 1]) beam(land, [s * 12, 1, z * 1.1], [0, H, z * 0.7], 1.3, '#ffffff'); path(land, Array.from({ length: n * 2 }, (_, i) => at(i / 2, R, z * 0.5)), 0.7, CREAM, true); path(land, Array.from({ length: n }, (_, i) => at(i, R * 0.62, z * 0.5)), 0.4, GOLD, true); for (let i = 0; i < n; i++) beam(land, [0, H, z * 0.5], at(i, R, z * 0.5), 0.3, '#dfe6ee'); }
      land.ball(2.4, { color: GOLD, at: [0, H, 0], scale: [1, 1, 1.5] }, 12, 8);
      for (let i = 0; i < n; i++) { const [x, y] = at(i, R, 0); put(land, { at: [x, y - 2.4, 0] }, (b) => { loft(b, [[-1.4, 1.2, 1.4], [-0.9, 1.9, 2], [0.2, 1.9, 2]], { seg: 8, color: paint[i % 4] }); loft(b, [[2, 2.1, 2.2], [3, 0, 0]], { seg: 8, color: paint[i % 4] }); for (const s of [-1, 1]) b.box(0.18, 2, 0.18, { color: CREAM, at: [s * 1.6, 1, 0] }); }); }
      for (let i = 0; i < n * 2; i++) glow.ball(0.42, { color: '#fff3b8', at: at(i / 2, R, 2.8) }, 5, 4);
    },
  },

  // Wooden benches in red and cream around the ring, in the big one a balcony with golden columns on both sides
  stands({ tier, pick, size, rail, along, glow, drape, box }) {
    const low = tier({ rows: pick(3, 6, 6), run: 1, rise: 0.56, seat: 'bench', paint: (u) => (Math.floor((u + 48) / 4) % 2 ? RED : CREAM), color: ['#8a5636', '#9a6440'], edge: GOLD });
    if (size < 3) return;
    const up = tier({ at: low.d + 0.6, rows: 4, run: 1.05, y: low.y + 2.7, rise: 0.75, sides: ['left', 'right'], color: ['#7a4a2e', '#8a5636'], seat: 'bench', paint: BLUE, float: 0.9, edge: GOLD });
    const sides = ['left', 'right']; rail(low.d + 0.5, low.y + 3.6, GOLD, { t: 0.14, sides }); along(low.d + 0.52, 3.4, (u, side, [x, y, z]) => glow.ball(0.24, { color: '#ffe7a0', at: [x, y, z] }, 6, 4), { y: low.y + 1.6, sides });
    along(low.d + 0.55, 5.2, (u, side) => drape(side, u - 1.3, u + 1.3, low.y + 2.72, 0.9, low.d + 0.55, [RED, CREAM, RED]), { sides }); along(up.d - 0.1, 6.8, (u, side) => box(side, u - 0.15, u + 0.15, 0, up.y - 0.5, up.d - 0.4, up.d - 0.1, GOLD), { sides });
  },

  room(r) {
    const { X, Z, H, pick } = r, n = 52, ring = (k) => ringOf(n, { rx: X * k, rz: Z * k, e: 4 }), wall = ring(1), front = ring(0.985), low = pick(3.1, 5.2, 5.4), high = low + pick(6.4, 6.8, 9);
    const pts = [...wall.slice(n / 2), ...wall.slice(0, n / 2)].filter(([x]) => x > -26); r.round([[-45, -Z], ...pts, [-45, Z]], { color: [RED, CREAM], h: H }); // from the left behind the camera around to the right
    // the picture is bent around the far wall: every piece of the wall gets its piece of the picture
    const m = 5; for (let i = -m; i < m; i++) { const [p, q] = [front[(i + n) % n], front[(i + 1 + n) % n]]; r.picture([p[0], low, p[1], q[0], low, q[1], q[0], high, q[1], p[0], high, p[1]], [(i + m) / (2 * m), (i + 1 + m) / (2 * m)]); for (const y of [low, high]) beam(r.walls, [p[0], y, p[1]], [q[0], y, q[1]], 0.4, GOLD); }
    // the tent from below, with strings of lamps to the mast
    r.shell((u, v) => { const d = Math.min(1, Math.hypot((u - 0.55) * 1.5, (v - 0.5) * 2)); return 9 * (1 - d) ** 1.5; }, { y: H - 1, nx: 14, nz: 16, color: (i, k) => (k % 2 ? RED : CREAM) });
    for (let i = 0; i < 12; i++) { const s = i / 12 * PI * 2, foot = [4 + Math.cos(s) * 24, H - 0.8, Math.sin(s) * Z * 0.8], top = [4, H + 4.5, 0]; for (let k = 1; k < 8; k++) { const t = k / 8; r.lamps.ball(0.32, { color: k % 2 ? '#ffe7a0' : '#ffb26a', at: foot.map((v, j) => v + (top[j] - v) * t - (j === 1 ? Math.sin(t * PI) * 1 : 0)) }, 6, 4); } }
    r.ring({ rx: 9, rz: 9, y: H - 1.6, w: 0.9, color: '#fff3cf' });
  },

  mural(g, w, h) {
    const box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, disk = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, poly = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    box('#2f5fae', 0, 0, w, h); for (let i = 0; i < 16; i++) poly(i % 2 ? '#3f72c4' : '#2f5fae', [[512, 150], [512 + Math.cos(i / 16 * 6.283) * 900, 150 + Math.sin(i / 16 * 6.283) * 900], [512 + Math.cos((i + 1) / 16 * 6.283) * 900, 150 + Math.sin((i + 1) / 16 * 6.283) * 900]]);
    for (let i = 0; i < 40; i++) disk('#ffe9a0', (i * 157) % w, (i * 53) % 150, 2 + i % 3);
    for (const x of [150, 860]) { for (let i = 0; i < 8; i++) poly(i % 2 ? RED : CREAM, [[x - 120 + i * 30, 170], [x - 90 + i * 30, 170], [x, 60]]); for (let i = 0; i < 8; i++) box(i % 2 ? RED : CREAM, x - 112 + i * 28, 170, 28, 60); poly(GOLD, [[x, 60], [x, 34], [x + 34, 46]]); }
    g.strokeStyle = CREAM; g.lineWidth = 7; g.beginPath(); g.arc(512, 122, 92, 0, 7); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(512, 122); g.lineTo(512 + Math.cos(a) * 92, 122 + Math.sin(a) * 92); g.stroke(); }
    poly(CREAM, [[505, 122], [519, 122], [566, 236], [550, 236], [512, 140], [474, 236], [458, 236]]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; disk([RED, GOLD, '#3fae6a'][i % 3], 512 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 14); }
    box('#4f8c44', 0, 226, w, 30); for (let x = 330; x < 720; x += 46) if (Math.abs(x - 512) > 70) { disk('#5f9f4a', x, 222, 20); box('#7a5236', x - 3, 222, 6, 14); }
  },
};
