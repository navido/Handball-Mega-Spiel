// Cologne: the Heinzelhaus. In the old tale little helpers, the Heinzelmaennchen, do all the work in the houses of the city at night.
// The stadium IS their doll's house: a row of tall narrow houses with steep slate roofs, cut open at the long side. In every lit room a helper works.
// Towards the fans the row is closed: timbered houses with the gate. One more house and one more floor for every size.
// Inside the corners beside the goal are such open houses too, and above the court is the attic with the washing. The landmark is the cathedral.
import { arcOf, arcade, beam, block, brush, clock, cone, copies, cutOf, disc, extrude, gableRoof, gabled, lamppost, loft, nave, onWall, path, post, put, ringOf, road, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#e0313d', BLACK = '#2b2b33', WHITE = '#ffffff', CREAM = '#fff0cc', GOLD = '#ffc93c', LIT = '#ffd968', SLATE = '#46587c', OAK = '#7a4a30', WOOD = '#d99a55', SKIN = '#f6bf98', CRUST = '#c8792f', IRON = '#6f9a80', BLUE = '#3f86d8', GREEN = '#4fa66a';
const WALLS = ['#f08a7c', '#fff0cc', '#8fcfa0', '#f2c45c', '#9cc4ee', '#f6b0a8'], GLOW = ['#ffd76a', '#ffbf6a', '#ffe79c', '#ffc98c'];
const COATS = [BLUE, GREEN, '#8a5cc0', '#f0923c'];
const F = 7; // height of a floor

// a helper, 1 unit high with the hat, looks to +z. up = the right hand is in the air
const helper = (b, coat, up) => {
  for (const s of [-1, 1]) {
    b.ball(0.085, { color: OAK, at: [s * 0.1, 0.05, 0.05], scale: [1, 0.7, 1.5] }, 6, 4); b.ball(0.02, { color: BLACK, at: [s * 0.06, 0.58, 0.16] }, 5, 4);
    const hand = [s * 0.3, up && s > 0 ? 0.68 : 0.27, 0.16]; beam(b, [s * 0.13, 0.4, 0], hand, 0.085, coat); b.ball(0.055, { color: SKIN, at: hand }, 6, 4);
  }
  loft(b, [[0.06, 0.2, 0.17, coat], [0.22, 0.19, 0.16, BLACK], [0.26, 0.18, 0.16, coat], [0.46, 0.1, 0.09]], { seg: 9 });
  b.ball(0.17, { color: SKIN, at: [0, 0.55, 0] }, 10, 7); b.ball(0.04, { color: '#f0907c', at: [0, 0.54, 0.17] }, 6, 4);
  b.ball(0.15, { color: WHITE, at: [0, 0.43, 0.08], scale: [0.95, 0.8, 0.7] }, 8, 5);
  tube(b, [[0, 0.62, -0.01], [0, 0.8, -0.03], [0.06, 0.96, -0.05]], [0.19, 0.1, 0.01], RED, { seg: 9 });
};
const shirt = (b, x, y, z, c, s = 1) => extrude(b, [[-0.5, 0], [0.5, 0], [1, -0.5], [0.7, -0.8], [0.5, -0.6], [0.5, -1.6], [-0.5, -1.6], [-0.5, -0.6], [-0.7, -0.8], [-1, -0.5]].map(([u, v]) => [x + u * s, y + v * s]), { from: z, to: z + 0.2, color: c });
const barrel = (b, x, z) => loft(b, [[0, 1, 1, WOOD], [0.7, 1.25, 1.25, BLACK], [1, 1.3, 1.3, WOOD], [2, 1.3, 1.3, BLACK], [2.3, 1.25, 1.25, WOOD], [3, 1, 1, OAK], [3, 0, 0]], { seg: 10, at: [x, 0, z] });
// the work in a room, on its right half
const JOBS = [
  (b, l) => { block(b, 0.6, 0, -5.8, 5, 4, -3, '#c4604a'); block(l, 1.7, 1, -3, 3.9, 2.8, -2.9, '#ff8a2e'); for (const x of [1, 2.8, 4.6]) b.ball(0.9, { color: CRUST, at: [x, 4.6, -3.6], scale: [1, 0.7, 0.8] }, 8, 5); }, // the baker
  (b) => { beam(b, [0, 5.6, -2], [5.6, 5.6, -2], 0.15, OAK); shirt(b, 1.5, 5.5, -2, RED, 1.5); shirt(b, 4.3, 5.5, -2, BLACK, 1.5); }, // the tailor
  (b) => { barrel(b, 1.6, -2.2); barrel(b, 4.3, -3); }, // the cooper
  (b) => { for (const [x, y] of [[1, 1], [3, 1], [5, 1], [2, 2.7], [4, 2.7], [3, 4.4]]) b.ball(1, { color: y === 2.7 ? BLACK : y > 3 ? GOLD : RED, at: [x, y, -2.4] }, 9, 6); }, // the maker of handballs
  (b) => { for (const x of [1, 4.4]) block(b, x, 0, -3, x + 0.4, 2.3, -2, OAK); block(b, 0, 2.3, -3.2, 5.6, 2.8, -1.8, WOOD); extrude(b, [[1.6, 3.4], [4.6, 2.6], [5, 4.2]], { from: -2.6, to: -2.4, color: '#dfe6ee' }); }, // the carpenter
  (b) => { block(b, 0, 0, -5.7, 5.7, 6.1, -5.5, BLUE); post(b, 2.6, 0, -2, 0.9, 1.7, WHITE, 1.15, 9); beam(b, [3, 1.5, -2], [4.2, 3.6, -2.4], 0.3, OAK); }, // the painter
  (b) => { tube(b, [[2, 5, -2.5], [2, 1.5, -2.5]], [1.2, 1], RED); b.ball(1.3, { color: RED, at: [3, 1, -2.5], scale: [1.6, 0.8, 0.9] }, 9, 6); block(b, 0.9, 0, -3.6, 5.1, 0.5, -1.4, BLACK); post(b, 2, 4.7, -2.5, 1.35, 0.6, WHITE, 1.35, 9); }, // the cobbler
];
// A house cut open, its front at z = 0, its middle at x = 0: n rooms above each other and the attic. d = how deep the rooms are
const open = ([b, l], { w = 12, n = 2, top = 9, d = 6, k = 0 }) => {
  const x = w / 2, H = n * F + 0.5, r = x - 0.6, floors = Array.from({ length: n }, (_, i) => i * F + 0.5), c = WALLS[k % 6];
  extrude(b, [[-x, 0], [x, 0], [x, H - 0.4], [0, H + top - 0.4], [-x, H - 0.4]], { from: -d, color: c, edge: WOOD, to: 0, holes: [...floors.map((y) => [[-r, y], [r, y], [r, y + F - 0.6], [-r, y + F - 0.6]]), [[1.4 - x, H + 0.5], [x - 1.4, H + 0.5], [0, H + top - 1.6]]] });
  floors.forEach((y, i) => {
    const j = k * 3 + i * 2; block(l, -r, y, 0.03 - d, r, y + F - 0.6, 0.1 - d, GLOW[j % 4]);
    put([b, l], { at: [0, y, 0], scale: [w / 12, 1, d / 6] }, ([q, m]) => { JOBS[j % 7](q, m); put(q, { at: [-2.6, 0, -2], turn: 0.35, scale: 5.7 }, (g) => helper(g, COATS[(j + k) % 4], j % 2)); });
  });
  extrude(l, [[1 - x, H], [x - 1, H], [0, H + top - 1]], { from: 0.03 - d, to: 0.1 - d, color: LIT });
};

export default {
  id: 'koeln',
  name: { de: 'Heinzelhaus', en: 'The Helper House' }, hello: { de: 'JODE MORJE!', en: 'GOOD MORNING!' }, colors: [RED, BLACK],
  look: { out: '#3d4a78', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'night', top: '#16236a', low: '#5a7cc8', mist: ['#7088c8', 0.003, 7, 0.0006] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The old town on the Rhine at night, and the railway bridge with its three arches
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#5f9a58');
    for (const [w, c] of [[46, '#c8b890'], [40, '#2f78c8']]) road(ground, [[-45, -420], [-45, -160], [-100, -75], [-260, -50]], w, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#e2ba7a');
    put(land, { at: [-93, 0, -172] }, (b) => { // the bridge
      block(b, -4, 6, -5, 100, 7.6, 5, IRON); for (let i = 0; i < 6; i++) { const z = i % 2 ? 4.6 : -4.6, x = (i >> 1) * 32, p = arcOf([x, 7, z], [x + 32, 7, z], 13); path(b, p, 1.3, IRON); for (const q of p) beam(b, [q[0], 6, z], q, 0.4, IRON); block(b, x - 2, 0, -6, x + 2, 7, 6, '#b8a88c'); }
    });
    for (let c = 0; c < 3; c++) copies(land, Array.from({ length: 7 }, (_, i) => ({ at: [72 + i * 27 + c * 9, 0, -90 - i * 6 - c * 7], turn: -0.2 })), (b) => gabled(b, { w: 9, h: 12, top: 8, roof: SLATE, wall: WALLS[c], floors: 3, panes: LIT }));
    for (let i = 0; i < 10; i++) lamppost(land, glow, i * 9 - 138, i % 2 * 20 - 10, 5);
    spread(rnd, 30, [-190, 22, 280, 170], (x, z) => free(x, z, 15) && Math.abs(x - 20) > 65, (x, z) => tree(land, x, z, rnd(1.5, 2.3), ['#3f8a58', '#4a9a60']));
  },

  house({ ground, shell, lamp, glow, pick, size, sign, rnd }) {
    const b = [shell, lamp], Z = pick(28, 33, 39), W = pick(13, 13, 12.6), many = pick(4, 5, 6), x1 = W * many - 27, tall = pick([2, 2, 2, 2], [3, 3, 4, 3, 3], [4, 4, 5, 4, 5, 4]);
    extrude(ground, cutOf(-48, x1 + 8, Z + 8, 6), { axis: 'y', to: 0, color: '#e2ba7a' });
    for (let i = 0; i < 70; i++) { const s = i % 3 ? [rnd(-36, x1), Z + rnd(1, 2.4)] : [rnd(-46, -38), (i % 2 ? 1 : -1) * rnd(9, Z)]; shell.ball(0.6, { color: '#8ad84c', at: [s[0], 0.5, s[1]] }, 6, 4); } // the peas
    // the long side: the houses cut open
    tall.forEach((n, k) => {
      const x = (k + 0.5) * W - 27, H = n * F + 0.5, top = pick(11, 11.5, 13) + (k * 2 % 3) * 1.5 - (n > size + 1 ? 4 : 0);
      put(b, { at: [x, 0, Z] }, (q) => open(q, { w: W, n, top, k })); for (const [y, z0, z1] of [[H, -5, Z], [H - size * 4, -Z, -5]]) { block(shell, x - W / 2, 0, z0, x + W / 2, y, Math.min(z1, Z - 6.1), WALLS[k]); gableRoof(shell, [x - W / 2, z0, x + W / 2, z1], { y, h: top, axis: 'z', color: SLATE, rim: CREAM, over: 0.5 }); } // lower behind, so that the cathedral is seen
     
      // a beam with a rope and a basket
      if (k % 2) { beam(shell, [x, H + top - 2.4, Z - 2], [x, H + top - 2.4, Z + 2.2], 0.5, OAK); beam(shell, [x, H + top - 2.4, Z + 1.6], [x, H - 4, Z + 1.6], 0.15, CREAM); post(shell, x, H - 6, Z + 1.6, 1, 1.8, WOOD, 1.3, 9); shell.ball(1, { color: RED, at: [x, H - 4, Z + 1.6] }, 8, 5); }
    });
    // the front: a closed row of timbered houses
    const m = pick(5, 5, 7), w = 2 * Z / m, n = size + 1, G = pick(6, 6, 5.6);
    for (let i = 0; i < m; i++) {
      const mid = i === m >> 1, h = n * G + (i % 2 ? 0 : 1.5) + (mid ? 2 : 0), z = (i + 0.5) * w - Z;
      put(b, { at: [-37, 0, z], turn: -PI / 2 }, ([q, l]) => {
        put(q, { at: [0, 0, -5 - i % 2 * 0.05] }, (t) => gabled(t, { w, h, d: 9.8, top: pick(7, 8.5, 10) + (i * 2 % 3), wall: WALLS[(i * 2 + 1) % 6], roof: SLATE, beams: OAK, floors: n, panes: LIT }));
        const wall = [[-w / 2, 0], [w / 2, 0]]; windows(l, wall, { n: 2, rows: n, y: h / n * 0.3, gap: h / n, w: w * 0.24, h: h / n * 0.45, off: 0.3, frame: [q, WHITE] }); windows(l, wall, { n: 1, y: h + 1.5, h: 2.4, off: 0.3, round: true });
      });
    }
    onWall(b, [[-37, Z], [-27, Z]], ([q, l], len) => windows(l, [[0, 0], [len, 0]], { n: 2, rows: n, y: 2.5, gap: G, w: 2.4, h: 2.8, frame: [q, WHITE] }));
    // the gate
    arcade(shell, [[-37, -7.5], [-37, 7.5]], { n: 1, h: 9, depth: 4, pier: 0.26, spring: 0.3, color: RED, edge: CREAM, pane: [lamp, LIT] }); gableRoof(shell, [-41.6, -7.5, -37, 7.5], { y: 9, h: 5, color: SLATE, rim: CREAM, ends: RED, axis: 'x' });
    sign({ at: [-42.5, 11, 0], w: 11, h: 2.6, back: RED });
    if (size > 2) clock(shell, { at: [-37.6, 26.5, 0], r: 2.6 });
  },

  landmark: {
    name: { de: 'Kölner Dom', en: 'Cologne Cathedral' }, at: [20, -150], turn: -0.35, scale: 0.95,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const S = '#aba296', D = '#77706c', ROOF = '#4f5f70', o = { w: 13, l: 54, h: 21, rise: 11, n: 9, color: S, shade: D, roof: ROOF, lit: [glow, GOLD] };
      const lancet = (b, wall, n, y, w, h, off, color = GOLD) => windows(b, wall, { n, y, w, h, off, color, round: 'point' });
      block(land, -11, 0, -48, 11, 11, -6, D); nave(land, o); put([land, glow], { at: [19, 0, -32], turn: PI / 2 }, ([b, l]) => nave(b, { ...o, l: 38, n: 6, lit: [l, GOLD] }));
      tower(land, { at: [0, -32], y: 29, seg: 8, parts: [[5, 1.4, D]], roof: { h: 13, color: ROOF } });
      for (const s of [-1, 1]) put([land, glow], { at: [s * 8, 0, -5] }, ([b, l]) => {
        tower(b, { at: [0, 0], parts: [[9, 6.6, S], [0.8, 7, D], [9, 6.1, S], [0.8, 6.5, D], [8, 5.6, S], [0.8, 6, D]] }); tower(b, { at: [0, 0], y: 28.4, seg: 8, parts: [[9, 4.3, S], [0.8, 4.8, D]] });
        for (const x of [-1, 1]) for (const z of [-1, 1]) { block(b, x * 6.2 - 0.9, 0, z * 6.2 - 0.9, x * 6.2 + 0.9, 20, z * 6.2 + 0.9, D); cone(b, x * 4.9, 28, z * 4.9, 1.5, 11, D, 4); }
        for (const wall of [[[-6, 6], [6, 6]], [[6, 6], [6, -6]], [[-6, -6], [-6, 6]]]) for (const [y, h] of [[10.5, 7.4], [20, 7]]) lancet(l, wall, 2, y, 2, h, 0.7);
        ringOf(8, { rx: 4.1 }).forEach(([x, z], i, all) => { const e = all[(i + 1) % 8]; lancet(l, [e, [x, z]], 1, 30, 1.5, 6.6, 0.4); beam(b, [x, 38, z], [0, 55, 0], 1, S); for (const t of [0.22, 0.42, 0.62]) beam(b, [x * (1 - t), 38 + t * 17, z * (1 - t)], [e[0] * (1 - t), 38 + t * 17, e[1] * (1 - t)], 0.6, D); });
        post(b, 0, 54, 0, 0.3, 3, D, 1.3, 4);
      });
      // between the towers: the great window and its gable
      block(land, -3, 0, -6, 3, 27, 1, S); extrude(land, [[-3.4, 27], [3.4, 27], [0, 35]], { to: 1, color: S, edge: D }); lancet(glow, [[-3, 1], [3, 1]], 1, 11, 4, 13);
      for (const x of [-8, 0, 8]) { const w = x ? 3 : 4, h = x ? 6 : 8.5; extrude(land, [[x - w, 0], [x + w, 0], [x + w, h * 0.6], [x, h + 3], [x - w, h * 0.6]], { from: 1, to: 2.4, color: D }); lancet(land, [[x - w, 2.4], [x + w, 2.4]], 1, 0, w * 1.2, h, 0.1, BLACK); }
    },
  },

  // Seats in stripes of red and black. The front edge is a workbench with a ruler. The corners belong to the open houses
  stands({ tier, pick, size, rail, ribbon, along, solid, free }) {
    const sides = ['left', 'right'], paint = (u, row, side) => (side === 'far' ? Math.floor((u + 60) / 1.65) : row) % 2 ? '#3c3c4a' : RED, o = { run: 1, paint, color: [WOOD, '#e6b06e'], edge: CREAM, corner: false }, all = size > 1 ? 'all' : sides;
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all });
    rail(0.12, 1.05, GOLD, { sides: all, t: 0.14, h: 0.5, gaps: true }); along(0.08, 0.55, (u, side, [x, y, z], f, i) => free(u, side) && solid.box(0.1, i % 5 ? 0.2 : 0.4, 0.1, { color: BLACK, at: [x, y, z] }), { y: 1.1, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    ribbon(d - 0.14, y - 0.9, 1, [GOLD, GOLD, GOLD, GOLD, BLACK], { sides, len: 0.35 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(5, 8.5, 13), low = pick(1.2, 4.9, 5), up = pick(4, 5, 6);
    r.cut(C, { color: '#f3cf94' }); r.mural({ from: pick(6.4, 9.4, 14), to: 2 * Z - pick(6.4, 9.4, 14), y0: low, y1: low + pick(6.6, 7.4, 9), frame: OAK, out: 0.7 });
    r.niche([walls, glow], (b, q) => open(b, { w: pick(12, 12, 13), n: 2, top: 7, d: 5, k: q + 1 }), { scale: pick(0.5, 0.64, 0.84) });
    // timber and lit windows on the long walls
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => {
      const n = Math.round(l / 6); for (const y of [H - 7.2, H - 0.3]) block(b, 0, y - 0.3, 0, l, y + 0.3, 0.3, OAK); for (let i = 0; i <= n; i++) block(b, i * l / n - 0.3, 0, 0, i * l / n + 0.3, H, 0.25, OAK);
      windows(g, [[0, 0], [l, 0]], { n, y: H - 5.8, w: 3, h: 4, round: true, off: 0.2, color: LIT, frame: [b, RED] });
    }, [walls, glow]);
    // the attic: boards, rafters, and lines with the washing
    r.shell((u, v) => (1 - Math.abs(2 * v - 1)) * up, { nx: 10, color: (i) => (i % 2 ? '#b8743f' : '#c98550'), end: '#f3cf94' });
    for (let x = -27, k = 0; x < X; x += 9, k++) {
      path(beams, [[x, H, 0.3 - Z], [x, H + up - 0.5, 0], [x, H, Z - 0.3]], 0.6, OAK); block(beams, x - 0.35, H - 0.5, -Z, x + 0.35, H + 0.2, Z, OAK);
      for (const z of [-0.5, 0.5]) { const q = z * Z; beam(beams, [x, H - 0.2, q], [x + 9, H - 0.2, q], 0.08, WHITE); for (let i = 0; i < 3; i++) shirt(lamps, x + 2 + i * 2.6, H - 0.2, q, [RED, WHITE, BLUE, GOLD, WHITE, GREEN][(i * 2 + k) % 6]); }
    }
    r.pendants({ shape: 'drum', rows: pick([-10, 0, 10], [-12, -4, 4, 12], [-18, -9, 0, 9, 18]), r: 0.5, y: Math.max(12.3, H - 2.6) });
  },

  // The helpers carry a goal over the bridge to the cathedral
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g), S = '#8f97b8', pane = (x, y, a, b) => poly(LIT, [[x - a, y + b], [x - a, y + 11], [x, y], [x + a, y + 11], [x + a, y + b]]);
    sky(w, h, '#1f2c7c', '#7f9ae0'); for (let i = 0; i < 46; i++) disk('#fff3c0', (i * 173) % w, (i * 47) % 130, 1.5 + i % 2); disk('#fff3c0', 880, 52, 28);
    for (let i = 0; i < 17; i++) { const x = i * 62, y = 120 + (i * 37) % 40; if (Math.abs(x - 490) < 130) continue; box(WALLS[i % 6], x, y, 54, 120); poly('#33406c', [[x - 4, y], [x + 27, y - 44], [x + 58, y]]); for (let k = 0; k < 4; k++) box(LIT, x + 9 + (k % 2) * 24, y + 12 + (k >> 1) * 28, 12, 16); }
    box(S, 424, 126, 176, 90);
    for (const q of [-1, 1]) { const x = 512 + q * 42; box(S, x - 27, 78, 54, 140); poly('#aab2d0', [[x - 20, 80], [x, 4], [x + 20, 80]]); for (const y of [96, 146]) for (const e of [-11, 11]) pane(x + e, y, 6, 34); }
    poly(S, [[494, 96], [512, 64], [530, 96]]); pane(512, 98, 10, 52);
    box('#2f78c8', 0, 214, w, 42);
    for (let i = 0; i < 3; i++) { const p = Array.from({ length: 13 }, (_, k) => [i * 341 + k * 28.5, 208 - Math.sin(k / 12 * PI) * 62]); poly(IRON, p, 7); for (const [x, y] of p) poly(IRON, [[x, 208], [x, y]], 2); box('#c8b890', i * 341 - 9, 206, 18, 50); } box(IRON, 0, 204, w, 10);
    for (const x of [150, 690]) { poly(WHITE, [[x - 10, 184], [x - 10, 116], [x + 190, 116], [x + 190, 184]], 7);  for (let i = 0; i < 4; i++) { const a = x + i * 60; box(OAK, a - 11, 196, 22, 9); disk(COATS[i], a, 184, 15, 17); disk(SKIN, a, 162, 13); disk(WHITE, a, 172, 11, 8); poly(RED, [[a - 15, 156], [a + 4, 120], [a + 15, 156]]); for (const e of [-5, 5]) disk(BLACK, a + e, 160, 2); } }
  },
};
