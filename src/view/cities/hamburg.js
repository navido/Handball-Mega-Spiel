// Hamburg: the Plunder-Palast. The stadium is a warm franzbroetchen on a blue baking tray: a cinnamon roll that was pressed down in the middle,
// so that it has two fat rolls with a dent between them, and its spirals open to both sides. Inside one sits between layers of dough under a baker's rack.
// A flat little one, then a fat one, then a huge one beside its striped paper bag.
import { arcade, arcOf, beam, blob, block, brush, clock, colonnade, copies, disc, extrude, gabled, gableRoof, loft, onWall, path, put, ringOf, road, sidesOf, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1f45b8', RED = '#e0313d', WHITE = '#ffffff', DOUGH = '#eeb060', CARAMEL = '#d98a3c', CINNAMON = '#672c12', CREAM = '#ffe6b4', LIT = '#ffd97a';
const BRICK = '#b04a38', SAND = '#ecdcc0', COPPER = '#40393a', GOLD = '#ffc840', ROOF = '#4d6f66', LAWN = '#79b85a', WATER = '#3c8fc8';

// A spiral from its outer end at the angle a into the middle: n turns, r = radius outside, dir = 1 or -1. It stands out `deep` metres in the middle
const spiral = (x, y, r, n, a, dir, deep = 0, k = 14) => Array.from({ length: Math.round(n * k) + 1 }, (_, i) => { const t = i / Math.round(n * k), q = r * (1 - t * 0.93), w = a + t * n * PI * 2; return [x + Math.cos(w) * q * dir, y + Math.sin(w) * q, t * deep]; });
// Soft dough lies flat on the tray, and the oven made it browner at the top. h = height of the top
const bake = (b, h, fn) => { let i = b.size * 3; fn(b); for (; i < b.p.length; i += 3) { b.p[i + 1] = Math.max(-0.4, b.p[i + 1]); const k = Math.max(0, b.p[i + 1] / h) ** 2; b.c[i + 1] *= 1 - k * 0.3; b.c[i + 2] *= 1 - k * 0.5; } };
// A snail of dough with a line of cinnamon between its turns, upright, its front looks to +z, with a body `d` metres long behind it
const snail = (b, r, n, dir, d, color = DOUGH) => { const t = r / (n * 2 + 1.2); tube(b, [[0, 0, -d], [0, 0, -t * 0.4], [0, 0, t * 0.7]], [r * 0.97, r * 0.97, t], [CARAMEL, CINNAMON], { seg: 20 }); tube(b, spiral(0, 0, r - t, n, PI / 2, dir, t), t * 0.84, color); tube(b, spiral(0, 0, r - t, n - 0.5, -PI / 2, dir, t, 10).map(([x, y, z]) => [x, y, z + t * 0.62]), t * 0.36, CINNAMON, { seg: 7 }); };

export default {
  id: 'hamburg',
  name: { de: 'Plunder-Palast', en: 'Pastry Palace' }, hello: { de: 'FRISCH & WARM!', en: 'FRESH & WARM!' }, colors: [BLUE, RED],
  look: { out: '#2450b8', wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'morning', mist: ['#ffe0cc', 0.005, 5, 0.0008] }, light: 'warm', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 26, 33), h: pick(13.5, 15.5, 20) }),

  // The harbour: the Elbe with cranes and ships, and the brick warehouses on its bank
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99ca6e' : LAWN);
    for (const [m, c] of [[10, SAND], [0, WATER]]) road(ground, [[-460, -170], [-120, -215], [120, -215], [240, -140], [470, -60]], 62 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    copies(land, Array.from({ length: 13 }, (_, i) => ({ at: [-150 + i * 13, 0, -150 - (i % 2)], light: 0.9 + (i * 3 % 4) * 0.05 })), (b) => gabled(b, { w: 12.6, h: 17, d: 14, floors: 4, top: 6, gable: 'step', wall: BRICK, roof: ROOF, panes: SAND }));
    // cranes with their long arms over the water
    copies(land, [[-95, -250], [-40, -252], [20, -252], [180, -238], [225, -215]].map(([x, z], i) => ({ at: [x, 0, z], turn: i % 2 * 0.3 - 0.1, scale: 1.3 })), (b) => {
      for (const s of [-1, 1]) path(b, [[s * 7, 0, 5], [s * 5, 20, 5], [s * 5, 20, -5], [s * 7, 0, -5]], 1.4, BLUE); block(b, -7, 19, -6, 7, 25, 6, RED);
      path(b, [[0, 24, 0], [0, 38, 0], [-4, 27, 26], [0, 25, 0], [0, 27, -14], [0, 38, 0]], 1.2, BLUE);
    });
    for (const [x, z, c] of [[-60, -218, RED], [70, -212, WHITE], [215, -160, '#2f7a50']]) put(land, { at: [x, 0, z], turn: z > -200 ? -0.6 : 0, scale: 1.5 }, (b) => { loft(b, [[-0.4, 13, 3.4, c], [4, 16, 4.6, WHITE], [4, 0, 0]], { seg: 16, e: 1.7 }); block(b, -9, 4, -3, 6, 7, 3, WHITE); block(b, -7, 7, -2.4, 2, 9.4, 2.4, SAND); tube(b, [[-4, 9, 0], [-4, 14, 0]], 1.2, [RED]); });
    spread(rnd, 50, [-190, -130, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 92, z + 122) > 46 && !(x > 130 && z < -60) && !(x < -40 && Math.abs(z) < 26), (x, z) => tree(land, x, z, rnd(1.5, 2.4), ['#4f9a48', '#63ad52', '#58a24c']));
  },

  house({ ground, shell, lamp, air, pick, size, sign, rnd }) {
    const x1 = pick(34, 42, 46), Z = pick(24, 29.5, 35), h = pick(13, 20.5, 28.5), L = (x1 + 37) / 2, mx = L - 37, A = L * 0.53, B = h / 1.84, y = B * 0.84, turns = pick(1.9, 2.4, 2.9), t = A / (turns * 2 + 0.9), deep = pick(3, 4.5, 6), d = L - A;
    // the tray of blue enamel with a white rim
    const e1 = pick(40, 48, 56.5), rim = pick(2, 2.5, 3.2), ring = (m) => ringOf(52, { x: (e1 - 43) / 2, rx: (e1 + 43) / 2 - m, rz: pick(30.5, 36.5, 42.5) - m, e: 7 });
    extrude(ground, ring(-7), { axis: 'y', to: 0, color: '#a3cf78' }); extrude(shell, ring(0.5), { axis: 'y', from: 0, to: 0.3, color: '#2c5ad8' });
    sidesOf(ring(0)).forEach((w) => { if (w[0][0] > -40 || Math.abs(w[0][1] + w[1][1]) > 20) onWall(shell, w, (b, l) => { block(b, -0.1, 0, -0.7, l + 0.1, rim, 0, BLUE); block(b, -0.2, rim, -1, l + 0.2, rim + 0.5, 0.3, WHITE); }); });
    // the two rolls. From the second size on a wooden spoon has pressed a dent across their middle. At both ends a cone of cinnamon, on which the spirals lie
    const n = pick(1, 2, 2), dent = (z) => pick(0, 3, 5) * Math.exp(-z * z / 30), zs = [[-Z, t * 0.5], [deep - Z, A - t * 1.1]], colors = [CINNAMON];
    for (let i = 0; i < n; i++) { const w = (Z - deep) * 2 / n, a = deep - Z + i * w, k = A - t * 0.1; for (const [u, e] of [[0.05, -0.5], [0.15, 0.2], [0.3, 0.6], [0.5, 0.8], [0.7, 0.6], [0.85, 0.2], [0.95, -0.5]]) { zs.push([a + w * u, k + e - dent(a + w * u)]); colors.push(u < 0.1 ? CINNAMON : DOUGH); } if (i < n - 1) { zs.push([a + w, A - 2 - dent(0)]); colors.push(CINNAMON); } }
    zs.push([Z - deep, A - t * 1.1], [Z, t * 0.5]); colors.push(CINNAMON, CINNAMON);
    bake(shell, h, (b) => {
      for (const s of [-1, 1]) put(b, { at: [mx + s * d, y, 0], scale: [1, B / A, 1] }, (q) => tube(q, zs.map(([z]) => [0, 0, z]), zs.map(([, r]) => r), colors, { seg: 30 }));
      blob(b, [mx, h * 0.3, 0], [A * 0.5, h * 0.32, Z - deep], CARAMEL, { e: 3 });
      // one long strand of dough: out of the one spiral, through the dent, into the other one
      const r = A - t * 0.8, one = spiral(d, 0, r, turns, 2.1, 1, deep, 18), two = one.map(([x, v, z]) => [-x, v, z]).reverse();
      for (const s of [-1, 1]) put(b, { at: [mx, y, s * (Z - deep)], turn: s > 0 ? 0 : PI, scale: [1, B / A, 1] }, (q) => tube(q, [...two, [0, r * 0.52, 0], ...one], t * 0.8, DOUGH, { seg: 10 }));
    });
    // sugar crystals
    for (let i = 0; i < pick(50, 90, 140); i++) { const s = i % 2 * 2 - 1, a = s < 0 ? rnd(0.6, 3.1) : rnd(0.4, 2.5), k = rnd(0.5, 1) * pick(1, 1.1, 1.3); shell.box(k, k, k, { color: WHITE, at: [mx + s * d + Math.cos(a) * A, y + Math.sin(a) * B + 0.3, rnd(deep - Z, Z - deep)], rot: [a, i, 0] }); }
    // the door: a strand of dough that rolls up to a snail on both sides
    const w = pick(5.6, 6.4, 7.4), g = pick(7.4, 9, 11), r = pick(3.8, 5.2, 7.4), c = w + r + 1.4;
    block(shell, -36, 0, -w, -20, g, w, CARAMEL); arcade(shell, [[-36, -w], [-36, w]], { n: 1, h: g, depth: 4, pier: 0.14, color: CINNAMON, pane: [lamp, LIT] });
    put(shell, { at: [-40.2, 0, 0], turn: -PI / 2 }, (b) => { for (const [m, c, z] of [[1.8, CINNAMON, -1], [0.3, CREAM, 0]]) tube(b, arcOf([-w - m, 0, z], [w + m, 0, z], g + m, 16), 1.5, c, { seg: 10 }); for (const s of [-1, 1]) put(b, { at: [s * c, r * 0.94, 0] }, (q) => snail(q, r, 1.9, -s, 12)); });
    sign({ at: [-42.4, g + 3.4, 0], w: pick(15, 18, 23), h: pick(2.8, 3.4, 4.3), back: BLUE }); sign({ at: [mx, rim / 2, pick(30.7, 36.7, 42.7)], w: pick(14, 18, 24), h: rim * 0.8, turn: 0, back: BLUE });
    for (const [x, z] of [[-30, 0.9], [-4, 0.96], [8, 0.95], [25, 0.94]]) blob(shell, [x, 0.8, z * pick(28, 34, 40)], [1.6, 1, 1.2], CARAMEL, { seg: 7, rows: 5 });
    // steam
    for (const s of pick([0], [-1, 1], [-1, 0, 1])) tube(air, Array.from({ length: 9 }, (_, i) => [mx + Math.sin(i * 0.9 + s) * 1.6 + s * d, h * (s ? 1 : 0.7) + i * pick(1.3, 1.5, 1.9), s * 6]), [0.3, 0.9, 1.2, 1.3, 1.3, 1.2, 1, 0.7, 0.2], WHITE);
    if (size < 3) return;
    // the paper bag with another warm one in it
    const bag = [[46, -27], [46, 1], [56.5, 1], [56.5, -27]];
    for (const q of sidesOf(bag.reverse())) onWall(shell, q, (b, l) => { const k = Math.round(l / 2.2), u = l / k; for (let i = 0; i < k; i++) extrude(b, [[0.05, 0], [u, 0], [u, 21], [u / 2, 23], [0.05, 21]].map(([x, v]) => [i * u + x - 0.02, v]), { from: -0.3, to: 0, color: [RED, WHITE, BLUE, WHITE][i % 4] }); });
    put(shell, { at: [50.3, 25, -13], turn: -0.8 }, (b) => snail(b, 6.5, 2, 1, 3));
  },

  landmark: {
    name: { de: 'Michel (St. Michaelis)', en: "St. Michael's Church" }, at: [108, -128], turn: -0.3, scale: 0.95,
    build({ land }) { // the tower stands at the left end of the long brick church
      const x = -16, lit = '#2c3f66', win = (wall, n, y, w, h) => windows(land, wall, { n, y, w, h, round: true, color: lit, frame: [land, SAND] });
      block(land, -12, 0, -10, 27, 15, 10, BRICK); block(land, 1, 0, -14, 17, 15, 14, BRICK);
      for (const [a, z, b] of [[-12, 10, 27], [1, 14, 17]]) block(land, a - 0.6, 15, -z - 0.6, b + 0.6, 16.2, z + 0.6, SAND);
      gableRoof(land, [-12, -10, 27, 10], { y: 16.2, h: 9, color: ROOF, ends: BRICK, rim: SAND }); gableRoof(land, [1, -14, 17, 14], { y: 16.2, h: 8.4, axis: 'z', color: ROOF, ends: BRICK, rim: SAND });
      win([[-9, 10], [1, 10]], 2, 3, 2.6, 9.5); win([[17, 10], [27, 10]], 2, 3, 2.6, 9.5); win([[1, 14], [17, 14]], 3, 3, 2.8, 9.5);
      // the tower: brick, then dark copper with the huge clock, the ring of columns and the bell-shaped top
      tower(land, { at: [x, 0], parts: [[1.5, 8, SAND], [17.05, 6.9, BRICK], [1.15, 7.6, SAND], [3, 6.6, COPPER, 5.9], [10.5, 5.8, COPPER], [1, 6.6, COPPER], [2.6, 5.4, COPPER, 3.8]] });
      for (const s of [-1, 1]) for (const z of [-1, 1]) block(land, x + s * 6.6 - 0.8, 1.5, z * 6.6 - 0.8, x + s * 6.6 + 0.8, 18.5, z * 6.6 + 0.8, SAND);
      win([[x - 3, 7], [x + 3, 7]], 1, 1.5, 3.6, 8); win([[x - 3, 7], [x + 3, 7]], 1, 12, 2.2, 4.4);
      for (const [p, q, turn] of [[0, 1, 0], [-1, 0, -PI / 2], [1, 0, PI / 2]]) clock(land, { at: [x + p * 5.9, 28.5, q * 5.9], r: 4.1, turn, color: '#241f26', ink: GOLD });
      tower(land, { at: [x, 0], y: 36.8, seg: 16, parts: [[0.9, 5, COPPER], [6, 2, '#2c2628'], [1, 4.9, COPPER], [1.6, 4.3, COPPER, 3.4], [1.8, 3.4, COPPER, 1.6], [2.2, 1.3, COPPER], [5, 1.5, COPPER, 0.1]] });
      for (const [a, z] of ringOf(10, { x, rx: 4 })) colonnade(land, [[a, z], [a, z]], { n: 1, y: 37.7, h: 6, r: 0.5, color: '#9a8c80', seg: 6 });
      land.ball(0.8, { color: GOLD, at: [x, 55, 0] }, 10, 7); beam(land, [x, 55, 0], [x, 58, 0], 0.35, GOLD); beam(land, [x - 0.9, 57, 0], [x + 0.9, 57, 0], 0.35, GOLD);
    },
  },

  // Steps of dough, caramel and cinnamon, seats in the blue and red of the club
  stands({ tier, pick, size, rail, ribbon }) {
    const sides = ['left', 'right'], rows = pick(4, 6, 6), all = size > 1 ? 'all' : sides, o = { color: [DOUGH, CARAMEL, CINNAMON], edge: CREAM, corner: false, paint: (u, row) => [BLUE, BLUE, BLUE, RED, RED, WHITE][(Math.floor(u + row + 60)) % 6] };
    const low = tier({ rows, run: 1, rise: 0.58, sides: all, ...o }); rail(low.d + 0.4, low.y + 0.9, DOUGH, { sides: all, t: 0.7 });
    if (size < 3) return;
    tier({ at: low.d + 0.8, rows: 5, y: low.y + 2.9, rise: 0.72, sides, float: 1, ...o }); rail(low.d + 0.7, low.y + 3.3, DOUGH, { sides, t: 0.8 }); ribbon(low.d + 0.7, low.y + 1.9, 0.9, [BLUE, RED, WHITE], { sides, len: 2 });
  },

  room(r) {
    const { pick, X, Z, H, walls, lamps, beams } = r, low = pick(1.3, 5.3, 5.4), c = pick(6.6, 8, 11);
    r.plain({ color: CINNAMON });
    // walls of thick soft layers in waves, with cinnamon between them
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { for (let i = 0; i * 1.9 < H; i++) put(b, { at: [0, 1.25 + i * 1.9, 0], scale: [1, 1, 0.55] }, (q) => tube(q, Array.from({ length: 13 }, (_, k) => [0.1 + k * (l - 0.2) / 12, Math.sin(k * 1.57 + 0.8) * 0.5, 0]), 0.72, i % 2 ? CREAM : DOUGH, { seg: 7 })); });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.8, 7.2, 9.4), frame: BLUE, out: 0.7 });
    r.niche(walls, (b, q) => { const k = pick(4.2, 5.4, 7); put(b, { at: [0, k, 0] }, (e) => snail(e, k, 2.4, q, 2, '#f8c070')); });
    // the roof has the two humps and the dent of the house. Below it hangs the rack of a baker, with round lamps
    r.shell((u) => Math.abs(Math.sin(u * PI * 2)) * 3, { nx: 16, nz: 4, color: (i) => (i % 2 ? '#ffe6ba' : '#f4c685'), end: DOUGH });
    for (let z = -Z + 1.5; z < Z; z += 3) beams.box(X + 45, 0.22, 0.22, { color: '#e6edf4', at: [(X - 45) / 2, H - 0.6, z] }); for (let x = -28; x < X; x += 9) beams.box(0.4, 0.4, Z * 2, { color: '#c5d0dc', at: [x, H - 0.9, 0] });
    for (let x = -23; x < X - 4; x += pick(11, 10, 9)) for (const z of pick([-7, 7], [-9, 0, 9], [-13, 0, 13])) lamps.ball(1, { color: '#fff0c0', at: [x, H - 0.9, z] }, 8, 6);
  },

  // The harbour with the Michel, served on a tray
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4f9ae8', '#ffe6c8'); disk('#fff0a0', 250, 60, 28); for (const x of [110, 380, 690, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 46, 21 - q * q / 99);
    for (let i = 0; i < 17; i++) { const x = i * 62 - 10, y = 124 + (i * 37 % 4) * 9; box(i % 2 ? '#b8523e' : '#c9654c', x, y, 58, 80); poly(ROOF, [[x - 2, y], [x + 29, y - 22], [x + 60, y]]); for (let k = 0; k < 6; k++) box(SAND, x + 9 + (k % 3) * 16, y + 12 + (k >> 1) * 20, 8, 12); }
    for (const x of [70, 215, 800, 930]) { poly(BLUE, [[x - 20, 196], [x - 14, 110], [x + 14, 110], [x + 20, 196]], 8); poly(BLUE, [[x, 110], [x, 62], [x + 62, 92], [x, 108]], 6); box(RED, x - 20, 100, 40, 20); }
    // the Michel
    box(BRICK, 512, 130, 136, 72); poly(ROOF, [[506, 132], [530, 94], [630, 94], [656, 132]]); for (let i = 0; i < 5; i++) { box(SAND, 541 + i * 21, 146, 14, 46); box('#2c3f66', 544 + i * 21, 149, 8, 43); }
    box(BRICK, 462, 110, 60, 92); box(SAND, 458, 106, 68, 7); box(SAND, 462, 113, 7, 90); box(SAND, 515, 113, 7, 90); box(COPPER, 467, 62, 50, 45); disk(GOLD, 492, 84, 20); disk('#241f26', 492, 84, 17); poly(GOLD, [[492, 84], [492, 72]], 3); poly(GOLD, [[492, 84], [501, 88]], 3);
    box(COPPER, 472, 56, 40, 7); for (let i = 0; i < 5; i++) box(COPPER, 475 + i * 7.5, 38, 4, 20); disk(COPPER, 492, 37, 20, 10); poly(COPPER, [[486, 30], [492, 4], [498, 30]]);
    box(WATER, 0, 198, w, 60); for (let i = 0; i < 26; i++) box('#8cc8ee', (i * 167) % w, 206 + (i * 13) % 26, 44, 3);
    for (const [x, c, s] of [[150, RED, 1], [400, '#2f7a50', 0.8], [720, WHITE, 1], [900, RED, 0.8]]) { poly(c, [[x - 62 * s, 204], [x + 70 * s, 204], [x + 50 * s, 228], [x - 50 * s, 228]]); box(CREAM, x - 44 * s, 186, 84 * s, 18); for (let i = 0; i < 5; i++) box('#2c3f66', x + (i * 16 - 38) * s, 190, 9 * s, 8); box(RED, x - 10, 170, 12, 16); }
    for (const [c, q] of [[WHITE, 26], [BLUE, 16]]) { box(c, 0, h - q, w, q); for (const x of [0, w - q]) box(c, x, 0, q, h); }
  },
};
