// Nuremberg: the Aufzieh-Arena. The city is famous for its toys, so the stadium is a wind-up racing car of painted tin, like a toy of about 1950.
// The fans walk in through the grille between the two headlights. A short car first, then a longer one with a number and exhaust pipes,
// then the big one with a tail fin, flags and two more tin toys. Inside it is the clockwork: cogwheels, springs of brass and ribs of tin.
import { arcade, arcOf, blob, block, brush, copies, disc, extrude, face, field, fir, flagpole, gabled, gableRoof, hill, loft, post, put, rampart, ringOf, spread, tower, tube, windows } from '../kit/parts.js';

const { PI, cos, sin, abs, hypot } = Math, NAVY = '#2b4596', DEEP = '#1c2858', RED = '#e0313d', CREAM = '#fff1d0', TIN = '#c6d2e4', GREY = '#93a0b4', BRASS = '#e6b040', DARK = '#b07a24', INK = '#23263a', LIT = '#ffe89a', WHITE = '#ffffff';
const STONE = '#dcae82', SHADE = '#b47e5a', ROOF = '#b8402f', WOOD = '#7a4a30', LAWN = '#7cba5a', SKIN = '#f2b488', FROG = '#3fae6a';

const BOTH = [-1, 1], LOW = { seg: 8, rows: 6 }, list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const circle = (n, r, x = 0, y = 0) => ringOf(n, { x, z: y, rx: r });
// A cogwheel with n teeth, upright, looks to +z
const cog = (b, x, y, z, r, n, color = BRASS, turn = 0) => {
  extrude(b, list(n * 4, (i) => { const a = (i + (i % 4 === 1 ? 0.3 : i % 4 === 2 ? -0.3 : 0)) / n * PI / 2 + turn, q = i % 4 === 1 || i % 4 === 2 ? r * 1.16 : r * 0.93; return [x + cos(a) * q, y + sin(a) * q]; }), { from: z, to: z + r * 0.16, color, edge: DARK, holes: [1, 3, 5, 7].map((i) => circle(7, r * 0.22, x + cos(i * PI / 4) * r * 0.54, y + sin(i * PI / 4) * r * 0.54)) });
  extrude(b, circle(10, r * 0.18, x, y), { from: z, to: z + r * 0.3, color: RED, edge: CREAM });
};

export default {
  id: 'nuernberg',
  name: { de: 'Aufzieh-Arena', en: 'Wind-Up Arena' }, hello: { de: 'TEMPO, TEMPO!', en: 'WIND IT UP!' }, colors: [NAVY, RED],
  look: { out: '#2b4fa6', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'gold', low: '#bfdcf4', mist: ['#dfe4ea', 0.003, 6, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 26, 33), h: pick(13.5, 15, 19) }),

  // A race track around the car, the old town below the castle and the forest
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063');
    disc(ground, 9, 0, 92, 74, WHITE); ringOf(72, { x: 9, rx: 90, rz: 72 }).forEach(([x, z], i) => { if (i % 2) disc(ground, x, z, 3, 3, RED, 0, 8); });
    disc(ground, 9, 0, 89, 71, '#6d7488'); disc(ground, 9, 0, 71, 53, WHITE); disc(ground, 9, 0, 70, 52, '#93c968');
    field(ground, -170, -7.5, -40, 7.5, '#ecd9ae');
    for (let i = 0; i < 24; i++) field(ground, -72 + (i >> 3) * 2.5, (i % 8) * 2.5 - 10, -69.5 + (i >> 3) * 2.5, (i % 8) * 2.5 - 7.5, (i + (i >> 3)) % 2 ? INK : WHITE);
    for (const k of [0, 1]) copies(land, list(13, (i) => ({ at: [-150 + (i * 2 + k) * 12.5, 0, -96 + (i * 5 % 4) * 2 + k]})).filter(({ at: [x] }) => x < 40 || x > 146), (b) => gabled(b, { w: 11, h: 9 + k * 2, d: 12, top: 10, wall: k ? '#f4e2c0' : '#e0a884', roof: ROOF, beams: k ? '#8a3f30' : '' }));
    spread(rnd, 60, [-190, -230, 290, 190], (x, z) => free(x, z, 22) && hypot((x - 9) / 98, z / 80) > 1 && !(z < -76 && z > -215 && x < 175), (x, z, i) => fir(land, x, z, rnd(1.5, 2.5), i % 3 ? '#2f7448' : '#4f9a48'));
  },

  house({ shell, lamp, glass, land, pick, size, sign }) {
    const x1 = pick(38, 47, 55), L = x1 + 37, W = pick(17, 20.5, 25), H = pick(14, 18, 23), out = pick(30.5, 36.5, 42.5), R = pick(8, 10, 12.5);
    // The body: u = 0 nose .. 1 tail, a = 0 right side .. PI / 2 top .. PI left side
    const fat = (u, q) => (u < 0.5 ? 1 - q * (1 - u * 2) ** 2 : 1 - 0.93 * (u * 2 - 1) ** 2.3), P = (u, a) => { const c = cos(a), s = sin(a); return [u * L - 37, fat(u, 0.24) * H * abs(s) ** 0.8 - 0.4, Math.sign(c) * abs(c) ** 0.8 * fat(u, 0.4) * W]; };
    const N = (u, a) => { const [, y, z] = P(u, a), n = [u * 1.4 - 0.7, y / H, z * H / W / W], l = hypot(...n); return n.map((v) => v / l); }; // roughly the way the tin looks
    const on = (u, a, m = 0) => { const n = N(u, a); return P(u, a).map((v, i) => v + n[i] * m); };
    // painted tin: red below, a cream line, navy above and a cream stripe along the middle
    const cuts = [0.02, 0.3, 0.55, 0.63, 0.85, 1.1, 1.42, PI / 2], rim = [...cuts, ...cuts.slice(0, -1).reverse().map((a) => PI - a)], paint = [RED, RED, CREAM, NAVY, NAVY, NAVY, CREAM], n = 28;
    for (let i = 0; i < n; i++) for (let k = 0; k < 14; k++) {
      const four = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([p, q]) => [p / n * 0.998, rim[q]]), at = shell.n.length; face(shell, four.map((q) => P(...q)), N(...four[0]), paint[k < 7 ? k : 13 - k]);
      four.forEach((q, j) => N(...q).forEach((v, a) => { shell.n[at + j * 3 + a] = v; }));
    }
    // seams with bent tabs
    for (const u of [0.13, 0.36, 0.64, 0.86]) { tube(shell, rim.map((a) => on(u, a, 0.05)), 0.32, TIN, { seg: 6 }); for (const a of [0.3, 0.95, PI - 0.95, PI - 0.3]) blob(shell, on(u, a, 0.3), [1.5, 0.9, 0.9], TIN, { e: 4, seg: 8, rows: 4 }); }
    // the grille with the door
    const w0 = 0.6 * W, h0 = 0.76 * H, d = pick(5.6, 7, 8.6), D = pick(5, 5.8, 7);
    const nose = rim.map((a) => P(0, a)); face(shell, nose.map(([, y, z]) => [-37.1, y, z]), [-1, 0, 0], INK); tube(shell, nose.map(([x, y, z]) => [x - 0.4, Math.max(0.4, y), z]), pick(0.9, 1.1, 1.4), TIN);
    for (let i = -6; i <= 6; i++) { const z = i * w0 / 7, top = h0 * (1 - abs(i / 7) ** 2.5) ** 0.4 - 0.6; block(shell, -38.2, abs(z) < D ? d : 0, z - 0.36, -37, top, z + 0.36, TIN); }
    arcade(shell, [[-38, -D], [-38, D]], { n: 1, h: d, depth: 1.6, pier: 0.2, color: RED, edge: CREAM, pane: [lamp, LIT] }); sign({ at: [-39.8, d + 1, 0], w: D * 2.3, h: pick(2.1, 2.5, 3), back: RED });
    for (const s of BOTH) {
      // headlights
      const r = pick(3.2, 4, 5), z = s * (w0 + r * 0.8), y = h0 * 0.7; blob(shell, [-33, y, z], [r * 1.5, r, r], TIN); blob(lamp, [-36.4, y, z], [r * 0.9, r * 0.84, r * 0.84], LIT);
      // wheels with axles
      for (const u of [0.2, 0.76]) {
        const x = u * L - 37, t = pick(5.6, 6.6, 8); tube(shell, [[x, R * 0.9, 0], [x, R * 0.9, s * out * 0.9]], 1.1, TIN);
        put(shell, { at: [x, R - 0.9, s * (out - t)], turn: s > 0 ? 0 : PI, rot: [PI / 2, 0, 0] }, (b) => {
          loft(b, [[0, 0, 0, INK], [0, R * 0.9, R * 0.9, INK], [1, R, R, '#3a3e52'], [t - 1.2, R, R, INK], [t - 0.3, R * 0.9, R * 0.9, CREAM], [t - 0.2, R * 0.66, R * 0.66, RED], [t - 1, R * 0.56, R * 0.56, RED], [t - 1, 0, 0]], { seg: 28 });
          for (let i = 0; i < 10; i++) { const a = i * PI / 5; tube(b, [[0, t - 0.4, 0], [cos(a) * R * 0.6, t - 0.7, sin(a) * R * 0.6]], R * 0.045, TIN, { seg: 5 }); }
          blob(b, [0, t - 0.8, 0], [R * 0.18, 0.9, R * 0.18], TIN, LOW);
        });
      }
      // louvres in the bonnet
      const way = (a) => (s > 0 ? a : PI - a); for (let i = 0; i < pick(4, 6, 7); i++) { const u = 0.17 + i * 0.024; tube(shell, [on(u, way(0.92), 0.1), on(u, way(1.2), 0.1)], 0.42, INK, { seg: 5 }); }
      if (size > 1) {
        // an exhaust pipe, and the number
        tube(shell, [0.25, 0.3, 0.4, 0.55, 0.7, 0.85, 0.97].map((u, i) => on(u, way(i ? 0.25 : 0.5), i && 2)), 1.2, TIN, { top: 1.7 });
        const [x, y, z] = on(0.48, way(0.72), 0.5), k = pick(0, 5.4, 6.8); put(shell, { at: [x, y, z], turn: s > 0 ? 0 : PI, rot: [-0.42, 0, 0], scale: k }, (b) => {
          extrude(b, circle(24, 1), { from: -0.5, to: 0, color: WHITE, edge: RED });
          extrude(b, [[-0.45, 0.6], [0.45, 0.6], [0.45, 0.32], [0.02, -0.62], [-0.3, -0.62], [0.12, 0.32], [-0.45, 0.32]], { to: 0.12, color: INK });
        });
      }
    }
    // cockpit, windscreen and driver
    const k = pick(0.72, 0.9, 1.1), cx = L * 0.5 - 37, top = H - 0.9;
    put([shell, glass], { at: [cx, top, 0], turn: -PI / 2, scale: k }, ([b, g]) => { // looks to +z, to the front
      blob(b, [0, 0.2, 0], [8.4, 1.4, 10], WOOD); tube(b, [...circle(20, 1).map(([x, z]) => [x * 8.2, 1, z * 9.8]), [8.2, 1, 0]], 0.9, TIN);
      const screen = arcOf([-6.6, 0.8, 8], [6.6, 0.8, 8], 7.4, 12).map(([x, y, z]) => [x, y, z - y * 0.3]); tube(b, screen, 0.5, TIN); face(g, screen, [0, 0.3, 1], '#bfe6ff');
      blob(b, [0, 3, -1], [5.2, 4.6, 3.8], CREAM);
      for (const s of BOTH) tube(b, [[s * 4.6, 5.2, -1], [s * 5.6, 3.6, 2], [s * 1.5, 4.4, 5]], 1.2, CREAM);
      const Y = 11.6; tube(b, [[2, 7.2, -2], [5, 7.4, -6], [6, 9, -10], [8, 8, -14]], [1.3, 1.2, 1.3, 0.8], RED); blob(b, [0, 7.4, -0.6], [3.4, 1.2, 3.2], RED);
      blob(b, [0, Y, 0], [4.8, 4.7, 4.6], SKIN); blob(b, [0, Y + 1.3, -0.7], [5.5, 5.2, 5.3], RED); blob(b, [0, Y + 1.5, -0.7], [1.4, 5.3, 5.5], CREAM); blob(b, [0, Y + 2.6, 3.2], [4.6, 0.6, 3.2], RED);
      blob(b, [0, Y - 0.6, 4.8], 0.9, '#e0906a', LOW); tube(b, arcOf([-1.9, Y - 2, 4.2], [1.9, Y - 2, 4.2], -1.3, 8), 0.3, WOOD, { seg: 6 });
      for (const s of BOTH) { blob(b, [s * 1.9, Y + 0.8, 4], [1.8, 1.6, 0.9], TIN, { seg: 12, rows: 8 }); blob(b, [s * 1.9, Y + 0.8, 4.5], [1.35, 1.2, 0.7], WHITE, { seg: 12, rows: 8 }); blob(b, [s * 1.7, Y + 0.7, 5], [0.65, 0.8, 0.4], INK, LOW); }
    });
    // the key
    const u = 0.8, y = P(u, PI / 2)[1], q = pick(0.68, 0.9, 1.16);
    const key = (b) => {
      post(b, 0, -2, 0, 3.6, 3.6, BRASS, 3, 14); post(b, 0, 0, 0, 1.5, 13, TIN, 1.5, 12);
      for (const s of BOTH) extrude(b, circle(24, 7.6, s * 7.4, 18), { from: -1.1, to: 1.1, color: TIN, edge: GREY, holes: [circle(16, 4, s * 8.2, 18)] }); blob(b, [0, 18, 0], [3, 5, 2], TIN, { e: 3 });
    };
    put(shell, { at: [u * L - 37, y, 0], turn: -0.5, scale: q }, key);
    if (size < 3) return;
    // fin, flags, a wind-up frog and a spinning top
    extrude(shell, [[30, 14], [44, 27], [56, 29], [55, 3], [44, 6]], { from: -0.8, to: 0.8, color: NAVY, edge: CREAM });
    put(shell, { at: [-41, 0, 36], turn: -0.9 }, (b) => { blob(b, [0, 4, 0], [4, 3.2, 5], FROG, { rot: [-0.4, 0, 0] }); put(b, { at: [0, 6, -2], scale: 0.3 }, key); for (const s of BOTH) { blob(b, [s * 2, 7.4, 2.6], 1.7, FROG); blob(b, [s * 2.1, 7.7, 3.8], 0.9, INK); blob(b, [s * 4, 2, -2.4], [1.5, 2.4, 3], FROG); } });
    put(shell, { at: [-41, 0, -35], rot: [0.2, 0, 0.2] }, (b) => loft(b, [[0, 0.2, 0.2, TIN], [3, 3, 3, RED], [5, 5.6, 5.6, CREAM], [6.2, 5.6, 5.6, NAVY], [8, 3, 3, BRASS], [9, 0.6, 0.6, TIN], [13, 0.6, 0.6, RED], [13, 1.6, 1.6, RED], [14.4, 1, 1, RED], [14.4, 0, 0]], { seg: 20 }));
    for (const s of BOTH) for (const x of [-26, 33]) flagpole(shell, x, s * 37, { y: 2 * R - 1.2, h: 9, w: 5, d: 3, colors: [NAVY, RED] });
  },

  landmark: {
    name: { de: 'Kaiserburg', en: 'Nuremberg Castle' }, at: [93, -124], turn: -0.34, scale: 0.9,
    build({ land }) { // it looks to +z, like everything in a landmark
      const Y = 11.6, house = (x0, x1, z0, z1, h, r, n) => { block(land, x0, Y - 3, z0, x1, Y + h, z1, STONE); gableRoof(land, [x0, z0, x1, z1], { y: Y + h, h: r, color: ROOF, ends: STONE, rim: SHADE }); windows(land, [[x0, z1], [x1, z1]], { n, rows: 2, y: Y + h * 0.25, gap: h * 0.38, w: 1.3, h: 2, color: DEEP }); };
      hill(land, 0, 0, { rx: 54, rz: 30, h: Y, color: SHADE, cap: LAWN, rough: 0.22, flat: 0.72, seg: 22 });
      rampart(land, [[41, 11], [30, 17], [-30, 17], [-41, 11]], { y: Y - 4, h: 8, color: SHADE, top: STONE, r: 0, closed: false });
      // the palace, the square Heathens' Tower, the stables of the emperor with their dormers, and the tower Luginsland
      house(-37, -17, -6, 7, 10, 9, 6); tower(land, { at: [-13, -3], y: Y, parts: [[21, 3.6, STONE], [1, 4, SHADE]], roof: { kind: 'tent', h: 9, color: ROOF } });
      house(12, 32, -7, 6, 11, 12, 6); for (let r = 0; r < 2; r++) for (let i = 0; i < 5 - r; i++) { const x = 14.6 + i * 3.7 + r * 1.8, y = Y + 12.5 + r * 4, z = 4.6 - r * 2.3; block(land, x - 0.8, y, z - 3, x + 0.8, y + 1.8, z, CREAM); }
      tower(land, { at: [37, 0], y: Y, parts: [[24, 4, STONE], [1, 4.5, SHADE]], roof: { kind: 'spire', h: 14, color: ROOF } }); for (const x of [-4, 4]) for (const z of [-4, 4]) tower(land, { at: [37 + x, z], y: Y + 21, seg: 8, parts: [[5, 1.3, STONE]], roof: { h: 5, color: ROOF } });
      // the thick round Sinwell Tower with its wooden top
      const top = tower(land, { at: [0, 5], y: Y - 3, seg: 18, parts: [[5, 7.2, SHADE, 6.6], [22, 6.4, STONE, 6], [1.2, 7, SHADE], [5, 7, WOOD], [0.6, 7.6, CREAM]], roof: { kind: 'tent', h: 15, color: ROOF } });
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; put(land, { at: [sin(a) * 6.9, top - 4.4, 5 + cos(a) * 6.9], turn: a }, (b) => block(b, -0.9, 0, 0, 0.9, 2.6, 0.3, CREAM)); } for (const y of [10, 17, 24]) block(land, -0.7, Y + y - 4, 10, 0.7, Y + y - 1, 11.7, DEEP);
    },
  },

  // Zigzag in navy and red, a chequered finish line, and the clockwork in the corners
  stands({ tier, pick, size, front, niche, solid }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, color = ['#8b9ab4', '#a3b0c6'], flag = [WHITE, INK];
    const o = { color, edge: TIN, corner: false, rise: 0.58, run: 1, paint: (u, row) => { return (abs(((u + 40) % 8) - 4) + 12 - row) % 5 < 2.5 ? RED : NAVY; } };
    const chequer = (d, y, sides) => { for (const k of [0, 1]) front(d, y + k * 0.5, y + 0.5 + k * 0.5, k ? flag : [INK, WHITE], { sides, len: 0.75 }); };
    const low = tier({ rows: pick(4, 6, 6), sides: all, ...o }); chequer(low.d + 0.3, low.y, all);
    niche(solid, (b, q) => {
      extrude(b, circle(20, 3.9), { axis: 'y', from: 0, to: 0.7, color: NAVY, edge: RED });
      cog(b, 0, 5.2, -2, 3.6, 12); cog(b, -q * 2.5, 2.6, -0.6, 1.9, 8, TIN, 0.2);
      tube(b, list(46, (i) => [cos(i * 0.7) * 1.1 + q * 2.4, 0.8 + i * 0.13, 1.6 + sin(i * 0.7) * 1.1]), 0.22, BRASS, { seg: 5 });
    }, { m: pick(2.9, 3.8, 6), scale: pick(0.68, 1, 1.4) });
    if (size < 3) return;
    tier({ at: low.d + 0.9, rows: 5, y: low.y + 2.9, sides, ...o, rise: 0.72, float: 1 }); chequer(low.d + 0.7, low.y + 2, sides);
  },

  // Sheets of tin with seams, cogwheels on the walls, a round roof with ribs and lamps like headlights
  room(r) {
    const { pick, X, Z, H, lamps } = r, low = pick(1.3, 5.2, 5.2), c = pick(6, 8, 11);
    r.plain({ color: '#f2dfb6' }); r.band(H * 0.2 - 0.2, H * 0.4 - 0.4, NAVY); r.band(H * 0.4, 0.7, RED); r.band(H - 0.55, 1, RED);
    r.pillars({ color: TIN, w: 0.5, step: 8, h: H - 1 });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let i = 0; i < 5; i++) { const t = 7 + i * 9, x = s === 'left' ? l - t : t; cog(b, x, H * (i % 2 ? 0.62 : 0.68), 0.2, H * (i % 2 ? 0.13 : 0.19), 12, i % 2 ? TIN : BRASS); } });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.8, 7.2, 9.4), frame: TIN, out: 0.7 });
    r.arches({ color: TIN, step: pick(7, 6.5, 6), foot: H * 0.7, w: 0.7 }); r.shell((u, v) => sin(v * PI) * 3, { nx: 18, nz: 12, color: (i) => (i % 2 ? TIN : GREY), end: '#f2dfb6' });
    for (let x = -22; x < X - 3; x += pick(11, 9, 8)) for (const z of pick([-6, 6], [-10, 0, 10], [-14, 0, 14])) { lamps.ball(1.5, { color: LIT, at: [x, H - 1, z], scale: [1, 0.5, 1] }, 9, 4); r.beams.box(3.4, 0.4, 3.4, { color: RED, at: [x, H - 0.8, z] }); }
  },

  // Tin cars race around the castle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a8fe0', '#ffe9c0'); disk(LIT, 860, 50, 26); for (const x of [90, 300, 720]) disk(WHITE, x, 46, 44, 14);
    for (let i = 0; i < 20; i++) { const x = i * 54 - 20, y = 132 + (i * 37 % 4) * 8; if (abs(x - 490) < 200) continue; box(i % 2 ? '#f4e2c0' : '#e0a884', x, y, 48, 80); poly(ROOF, [[x - 4, y], [x + 24, y - 40], [x + 52, y]]); }
    poly(SHADE, [[300, 200], [340, 128], [690, 128], [740, 200]]); box(STONE, 336, 112, 358, 30); for (let i = 0; i < 24; i++) box(STONE, 336 + i * 15.2, 104, 8, 9);
    for (const [x, y, a, t, q] of [[350, 84, 92, 40, 46], [446, 50, 26, 22, 13], [576, 80, 78, 30, 39], [656, 44, 28, 8, 14]]) { box(STONE, x, y, a, 112 - y + 12); poly(ROOF, [[x - 4, y], [x + q, t], [x + a + 4, y]]); for (let i = 0; i * 18 < a - 9; i++) box(DEEP, x + 8 + i * 18, y + 10, 7, 12); }
    box(STONE, 488, 52, 56, 78); box(WOOD, 483, 36, 66, 18); for (let i = 0; i < 5; i++) box(CREAM, 488 + i * 12, 40, 7, 9); poly(ROOF, [[478, 36], [516, 0], [554, 36]]); box(DEEP, 512, 66, 8, 14);
    box(LAWN, 0, 186, w, 70); box('#6d7488', 0, 204, w, 52); for (let i = 0; i < 32; i++) box(i % 2 ? RED : WHITE, i * 32, 198, 32, 7);
    [[110, RED, CREAM], [330, FROG, WHITE], [560, NAVY, RED], [780, '#ffc23a', INK], [960, WHITE, RED]].forEach(([x, c, d], i) => {
      const y = 222 + (i % 2) * 8; disk(c, x - 8, y - 4, 70, 18); disk(c, x + 30, y - 2, 50, 12); box(d, x - 66, y - 4, 136, 6); disk(SKIN, x - 14, y - 32, 10); disk(d, x - 15, y - 36, 11, 9);
      poly(GREY, [[x - 50, y - 16], [x - 50, y - 40]], 5); for (const q of [-9, 9]) { disk(GREY, x - 50 + q, y - 46, 10); disk(DEEP, x - 50 + q, y - 46, 4); } for (const q of [-44, 46]) { disk(INK, x + q, y + 10, 17); disk(CREAM, x + q, y + 10, 8); }
    });
  },
};
