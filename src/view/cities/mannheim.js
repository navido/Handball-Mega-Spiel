// Mannheim: the Kratzbaum-Arena. The centre of Mannheim is a grid of squares instead of streets with names, and here the squares are
// the plush boxes of the largest cat tree in the world: each one has another height, with round cat doors, thick posts of sisal rope, a hammock and balls on strings.
// In front of the long side stand two thick posts that carry a box and a large cat each; the walls of the house stay calm, so that these are seen first.
// Four squares, then nine, then twelve with a basket on top, where a cat sleeps. Inside two cats sit on drums of rope in the corners beside the goal.
import { arcOf, beam, blob, block, brush, cone, copies, disc, extrude, face, field, fountain, hipRoof, loft, path, post, put, ringOf, road, sheet, spread, statue, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, YELLOW = '#ffc928', BLUE = '#1f4fc4', NAVY = '#17307c', CREAM = '#fff0cf', ROPE = '#dcb273', CORD = '#b98848', WHITE = '#ffffff', PINK = '#ff7f8e', INK = '#2a2433', LIT = '#ffe694', ORANGE = '#f2913a', RUST = '#c9622a', GREY = '#6d768c', SLATE = '#3f465c';
const STONE = '#e2b878', SHADE = '#a87c48', ROOF = '#3d5560', DARK = '#3b3550', PATINA = '#2f9a7c', LAWN = '#7db85a', SAND = '#ecd9ae', POOL = '#3c9ad6', WALL = '#f3dcae', TILE = '#c05a40';

// a thick post with rope around it, or with q a whole box
const rope = (b, x, y, z, r, h, coil = 1, seg = 12, q = r, e = 2) => { const n = Math.round(h / coil); loft(b, Array.from({ length: n * 2 + 1 }, (_, i) => { const d = i % 2 * 0.28; return [i * h / n / 2, r - d, q - d, i % 2 ? CORD : ROPE]; }).concat([[h, 0, 0]]), { seg, e, at: [x, y, z] }); };
// a box of plush with round edges: middle, half sizes, height
const soft = (b, x, y, z, p, q, h, color, m = 0.8) => loft(b, [[0, -m], [m, 0], [h - m, 0], [h, -m]].map(([v, o]) => [v, p + o, q + o]).concat([[h, 0, 0]]), { seg: 24, e: 7, color, at: [x, y, z] });
const ring = (r, n = 18) => ringOf(n, { rx: r });
// a round cat door, looks to +z. who = the shadow of a cat looks out
const hatch = ([b, l], r, color, who) => {
  extrude(b, ring(r * 1.22), { from: -0.3, to: 0.7, color, holes: [ring(r)] }); face(l, ring(r).map(([x, y]) => [x, y, 0.15]), [0, 0, 1], LIT);
  if (!who) return;
  face(b, [0, 0.58, 0.4, 0.56, 0.5, 0.2, -0.2, -0.5, -0.56, -0.4, -0.58].map((x, i) => [x * r, [-0.85, -0.72, -0.3, 0.06, 0.68, 0.4][i < 6 ? i : 11 - i] * r, 0.3]), [0, 0, 1], NAVY);
  for (const s of [-1, 1]) l.ball(r * 0.13, { color: YELLOW, at: [s * r * 0.24, r * 0.08, 0.3] }, 6, 4);
};
// a soft egg: middle, half sizes
const egg = (b, c, x, y, z, p, q, s) => blob(b, [x, y, z], [p, q, s], c, { seg: p > 0.2 ? 14 : 9, rows: p > 0.2 ? 10 : 6 });
// A cat, sits 1 unit high, looks to +z. nap = curled up and asleep. a = fur, c = its stripes
const cat = (b, a, c, nap) => {
  if (nap) { egg(b, a, 0, 0.2, 0, 0.5, 0.25, 0.36); for (const x of [-0.3, -0.1, 0.1]) egg(b, c, x, 0.24, -0.02, 0.05, 0.225, 0.33); } else {
    egg(b, a, 0, 0.35, -0.02, 0.23, 0.36, 0.22); egg(b, WHITE, 0, 0.42, 0.1, 0.14, 0.2, 0.12);
    for (const s of [-1, 1]) { egg(b, a, s * 0.2, 0.15, 0.04, 0.12, 0.16, 0.2); egg(b, a, s * 0.09, 0.2, 0.19, 0.06, 0.2, 0.07); egg(b, WHITE, s * 0.09, 0.04, 0.24, 0.075, 0.05, 0.09); }
  }
  tube(b, nap ? [[-0.42, 0.14, -0.1], [-0.5, 0.1, 0.18], [-0.24, 0.08, 0.4], [0, 0.08, 0.44]] : [[0.1, 0.07, -0.2], [0.34, 0.07, -0.2], [0.46, 0.2, -0.1], [0.42, 0.42, -0.1], [0.52, 0.56, -0.1]], 0.055, [a, a, a, c]);
  put(b, { at: nap ? [0.3, 0.24, 0.24] : [0, 0.8, 0.07], turn: nap ? 0.3 : 0 }, () => {
    egg(b, a, 0, 0, 0, 0.27, 0.21, 0.21); egg(b, c, 0, 0.14, 0.03, 0.04, 0.085, 0.17); egg(b, PINK, 0, -0.035, 0.235, 0.035, 0.025, 0.02);
    for (const s of [-1, 1]) {
      cone(b, s * 0.17, 0.11, 0, 0.1, 0.22, a, 5, 0.6); cone(b, s * 0.17, 0.12, 0.04, 0.06, 0.15, PINK, 4, 0.5); egg(b, WHITE, s * 0.055, -0.07, 0.19, 0.075, 0.055, 0.05);
      if (nap) path(b, [[s * 0.06, 0.02, 0.21], [s * 0.11, -0.01, 0.205], [s * 0.16, 0.02, 0.18]], 0.022, INK); else { egg(b, '#b8f060', s * 0.11, 0.035, 0.17, 0.058, 0.065, 0.04); egg(b, INK, s * 0.108, 0.035, 0.205, 0.025, 0.05, 0.015); }
    }
  });
};
const TOM = [ORANGE, RUST], MIEZE = [GREY, SLATE];

export default {
  id: 'mannheim',
  name: { de: 'Kratzbaum-Arena', en: 'Cat Tree Arena' }, hello: { de: 'MIAU, IHR DA!', en: 'MEOW THERE!' }, colors: [YELLOW, BLUE],
  look: { out: BLUE, wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'gold', top: '#3a6cc0', low: '#ffd2a0', mist: ['#ffd8b0', 0.003, 6, 0.0004] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The squares of the town behind the stadium, and the Neckar in front of it
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99ca6e' : LAWN);
    for (const [m, c] of [[6, SAND], [0, POOL]]) road(ground, [[420, 40], [150, 66], [60, 84], [-60, 82], [-180, 110], [-400, 90]], 22 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); field(ground, -196, -226, 32, -84, SAND);
    const at = []; for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) at.push({ at: [i * 28 - 180, 0, k * 28 - 211], scale: [1, 0.8 + (i * 3 + k * 2) % 4 * 0.14, 1] });
    copies(land, at, (b) => { block(b, -10, 0, -10, 10, 11, 10, WALL); hipRoof(b, [-10, -10, 10, 10], { y: 11, h: 6, flat: 0.4, color: TILE }); for (const w of [[[-10, 10], [10, 10]], [[-10, -10], [-10, 10]]]) windows(b, w, { n: 5, rows: 2, y: 2, gap: 4.4, w: 1.9, h: 2.6, color: NAVY }); });
    spread(rnd, 50, [-190, -200, 280, 170], (x, z) => free(x, z, 18) && !(x < 44 && z < -72) && Math.hypot(x - 92, z + 110) > 62 && !(z > 40 && z < 122) && Math.abs(z) > 12, (x, z) => tree(land, x, z, rnd(1.5, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const xs = pick([-37, 0, 37], [-37, -11, 16, 44], [-37, -15, 8, 31, 53]), zs = pick([-26, -3, 18], [-33, -11, 11, 25], [-39, -13, 13, 31]), both = [shell, lamp], last = zs.length - 2;
    const tall = pick([[10, 15], [8.4, 9]], [[12, 14, 18], [15, 19, 27], [12, 9, 14]], [[14, 13, 20, 30], [17, 27, 22, 34], [12, 20, 10, 16]]), X1 = xs[size + 1], Z = zs[last + 1], mx = (X1 - 37) / 2, mid = (a, i) => (a[i] + a[i + 1]) / 2;
    for (const [m, c] of [[11, YELLOW], [8, SAND]]) extrude(ground, ringOf(44, { x: mx, rx: mx + 37 + m, rz: 7 - zs[0] + m, e: 7 }), { axis: 'y', from: -0.1, to: 0, color: c });
    block(shell, -32, 0, 5 - Z, X1 - 5, 7, Z - 5, NAVY);
    tall.forEach((row, k) => row.forEach((h, i) => {
      const x = mid(xs, i), z = mid(zs, k), p = (xs[i + 1] - xs[i]) / 2 - 0.9, q = (zs[k + 1] - zs[k]) / 2 - 0.9, c = (i + k * 2) % 3, trim = c === 1 ? YELLOW : BLUE;
      if (c > 1) rope(shell, x, 0, z, p, h - 1, 1.5, 24, q, 7); else soft(shell, x, 0, z, p, q, h - 1, c ? BLUE : CREAM); soft(shell, x, h - 1.3, z, p + 0.8, q + 0.8, 1.3, trim, 0.4);
      // cat doors where the box is higher than its neighbour
      for (const [low, at, turn] of [[tall[k + 1]?.[i] ?? 0, [x, 0, z + q], 0], [i ? row[i - 1] : 0, [x - p, 0, z], -PI / 2]]) {
        const r = Math.min(3.9, (h - low) / 2 - 1.6); if (r > 1.9 && (!turn || i || size > 1)) put(both, { at: [at[0], (low + h - 1) / 2, at[2]], turn }, (b) => hatch(b, r, trim, (i + k) % 2));
      }
    }));
    // what stands on the boxes: the foot [x, y, z], height of the post, 0 = a plate, 1 = a box, 2 = a basket, and the cat on top
    const sit = (x, y, z, who, scale, nap) => put(shell, { at: [x, y, z], turn: -0.75, scale }, (b) => cat(b, ...who, nap));
    const stand = (x, y, z, h, kind, who, s) => {
      const t = y + h; rope(shell, x, y, z, 2.7, h);
      if (kind === 1) {
        soft(shell, x, t, z, 7, 7, 8.4, YELLOW); soft(shell, x, t + 7.6, z, 7.8, 7.8, 1.2, BLUE, 0.4); for (const k of [0, 1]) put(both, { at: [x - 7 * k, t + 3.9, z + 7 - 7 * k], turn: -k * PI / 2 }, (b) => hatch(b, 2.5, BLUE, !k));
        for (const [q, l] of [[-7, 9], [7, 11]]) { beam(shell, [x + q, t + 8, z + 7.5], [x + q, t + 8 - l, z + 7.5], 0.2, WHITE); shell.ball(1.4, { color: PINK, at: [x + q, t + 7 - l, z + 7.5] }, 10, 7); }
      } else if (kind) { rope(shell, x, t, z, 6.5, 3.6, 0.9, 20); soft(shell, x, t + 2, z, 6, 6, 1.4, BLUE); } else soft(shell, x, t, z, 6, 6, 1.3, YELLOW, 0.4);
      if (who) sit(x, t + [1.2, 8.7, 3.1][kind], z, who, s, kind > 1);
    };
    const swing = (x0, x1, y, z, h) => { for (const x of [x0, x1]) rope(shell, x, y, z, 1.6, h); sheet(shell, [x0 + 1, z - 4, x1 - 1, z + 4], { y: y + h - 1, nx: 10, nz: 4, height: (u) => -18 * u * (1 - u), color: (i) => (i % 2 ? WHITE : PINK) }); };
    if (size < 2) { stand(-21, 0, 22.2, 11, 1, TOM, 9); stand(17, 0, 22.2, 17, 0, MIEZE, 10); }
    if (size === 2) { stand(-25, 0, 28.2, 16, 1, TOM, 10); stand(2.5, 0, 28.2, 18, 1); stand(-31, 11.9, -28, 10, 0, MIEZE, 8); swing(21, 40, 13.9, 21, 10); }
    if (size > 2) {
      stand(-26, 0, 34.2, 17, 1, TOM, 9.5); stand(19.5, 0, 34.2, 19, 1); stand(-30, 13.9, -31, 12, 0, MIEZE, 8); stand(42, 33.9, 0, 5, 2, TOM, 9.5); swing(33, 50, 15.9, 28, 11);
      // the bridge of rope
      for (const z of [32, 37]) path(shell, arcOf([-19, 27, z], [12, 29, z], -3.5, 12, true), 0.5, ROPE);
      for (const [x, y] of arcOf([-19, 25.3], [12, 27.3], -3.5, 24, true)) block(shell, x - 0.5, y, 32, x + 0.5, y + 0.3, 37, YELLOW);
    }
    // the gate: the largest cat door, in a box with ears
    const w = pick(8.5, 9.5, 11), h = pick(11.6, 13.5, 15.5), r = pick(4.3, 4.8, 5.4);
    soft(shell, -37, 0, 0, 5.4, w, h, CREAM); for (const s of [-1, 1]) { put(shell, { at: [-39, h - 0.6, s * w * 0.66], turn: -PI / 2 }, (b) => { for (const [k, to, color] of [[1, 1, CREAM], [0.65, 1.2, PINK]]) extrude(b, [[-3 * k, 0], [3 * k, 0], [s * k, 5.4 * k]], { from: -k, to, color }); }); rope(shell, -40, 0, s * (w + 2.6), 2, h - 2.5); }
    put(both, { at: [-42.4, r + 0.2, 0], turn: -PI / 2 }, (b) => hatch(b, r, BLUE)); sign({ at: [-42.9, r * 2 + pick(1.9, 2.2, 2.9), 0], w: w * 1.7, h: pick(2.4, 2.6, 3.2), back: BLUE });
  },

  landmark: {
    name: { de: 'Wasserturm', en: 'Water Tower' }, at: [94, -128], turn: -0.3,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const round = (rows, a, e) => loft(land, rows.map(([y, r], i) => [y, r, r, i % 2 ? a : e]), { seg: 24 });
      // the square with lawns and two long pools
      extrude(land, ringOf(36, { z: 20, rx: 34, rz: 48, e: 4 }), { axis: 'y', from: -0.5, to: 0.3, color: SAND });
      for (const s of [-1, 1]) for (const [m, h, c] of [[7, 0.8, LAWN], [2, 3.4, '#3f8446']]) block(land, s * 23 - m, 0, 25 - m, s * 23 + m, h, 55 + m, c);
      for (const z of [25, 45]) { block(land, -10, 0, z, 10, 1.4, z + 18, STONE); block(glow, -8.8, 1, z + 1, 8.8, 1.6, z + 17, '#00a0ea'); for (const x of [-4.5, 4.5]) fountain(glow, x, 1.4, z + 9, 7, 3); }
      // wide foot, rough lower part, columns around the upper one
      round([[0, 18], [2.4, 17], [2.4, 14], [5, 13], [5, 11.6], [9, 10.6], [9.7, 10.4], [13, 10.1], [13.7, 10.1], [17, 9.9], [17.7, 9.9], [20.5, 9.8], [20.5, 11], [21.7, 11], [21.7, 9.2], [32, 9.2], [32, 11.6], [34, 11.6], [34, 11], [35.4, 11]], SHADE, STONE);
      for (let i = 0; i < 12; i++) put(land, { turn: i * PI / 6 }, (b) => { windows(b, [[-1.5, 9.25], [1.5, 9.25]], { n: 1, y: 23, w: 2.5, h: 7.2, round: true, color: DARK }); for (const x of [-2, 2]) post(b, x, 21.7, 9.5, 0.62, 10.3, CREAM); });
      // the bell of the roof with small windows, and the goddess of the sea with her trident
      round([[35.4, 11.2], [36.4, 10.8], [39, 9.5], [41.4, 7], [43.2, 4.6], [45, 3.3], [47, 2.8], [48, 1]], ROOF, ROOF);
      for (let i = 0; i < 8; i++) put(land, { at: [0, 38.4, 0], turn: i * PI / 4 }, (b) => { for (const [r, color] of [[1.4, STONE], [1, DARK]]) b.ball(r, { color, at: [0, 0, 10.7 - r] }, 8, 6); });
      put(land, { at: [0, 47.5, 0], scale: 6.6 }, (b) => { statue(b, { robe: true, color: PATINA, right: [0.27, 0.72, 0.1] }); beam(b, [0.27, 0.1, 0.1], [0.27, 1.15, 0.1], 0.035, PATINA); b.box(0.2, 0.1, 0.03, { color: PATINA, at: [0.27, 1, 0.1] }); });
      // the gate with its stairs
      block(land, -5, 0, 8, 5, 12, 14, STONE); extrude(land, [[-6, 12], [6, 12], [0, 16]], { from: 8, to: 14.6, color: CREAM, edge: ROOF }); windows(land, [[-5, 14], [5, 14]], { n: 1, y: 3, w: 3.4, h: 7, round: true, color: DARK });
      for (let i = 0; i < 4; i++) block(land, -6.5, 0, 14, 6.5, 3 - i * 0.7, 16 + i * 1.5, i % 2 ? STONE : SAND);
    },
  },

  // Soft cushions in the squares of Mannheim, yellow and blue. In the corners sit the cats
  stands({ tier, pick, size, rail, ribbon, solid, niche, X, Z }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, paint = (u, row) => ((Math.floor((u + 48) / 3) + Math.floor(row / 2)) % 2 ? YELLOW : BLUE), o = { run: 1, seat: ([x, y, z], f, p) => solid.box(0.84, 0.6, 0.26, { color: paint(p.u, p.row), at: [x - Math.sin(f) * 0.36, y + 0.38, z - Math.cos(f) * 0.36], rot: [0, f, 0] }), color: [ROPE, STONE], edge: CREAM, corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.15, 1, BLUE, { gaps: true, t: 0.2, sides: all });
    niche(solid, (b, q) => {
      const r = pick(2.2, 3, 4), h = pick(2, 2.2, 2.4); rope(b, 0, 0, 0, r, h, 0.65, 18); soft(b, 0, h, 0, r + 0.5, r + 0.5, 0.7, q < 0 ? BLUE : YELLOW, 0.25);
      put(b, { at: [0, h + 0.65, 0], scale: pick(5, 6, 6.3) }, (c) => cat(c, ...(q < 0 ? TOM : MIEZE)));
    });
    if (size < 3) return;
    tier({ ...o, at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, float: 1 }); rail(low.d + 0.6, low.y + 3.6, BLUE, { sides, t: 0.12 }); ribbon(low.d + 0.56, low.y + 1.6, 1, [YELLOW, BLUE, WHITE], { sides, len: 1.4 });
  },

  // Walls of plush squares with cat doors, posts of rope, a grid of wood and lamps like balls of wool
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), s = H / 4, p = r.cut(C, { color: SAND });
    r.mural({ from: C + 1.6, to: 2 * Z - C - 1.6, y0: low, y1: low + pick(6.8, 7.4, 9), frame: BLUE, out: 0.4 });
    for (const side of ['left', 'right']) r.on(side, ([b, l], len) => {
      for (let i = 0; i < 14; i++) for (let k = 1; k < 4; k++) {
        const at = C + 0.3 + i * s, x = side === 'left' ? len - at - s : at, y = k * s; if (at > 60) continue;
        block(b, x + 0.1, y + 0.1, -0.1, x + s - 0.1, y + s - 0.1, 0.06, [YELLOW, '#5b86e0', CREAM][(i + k * 2) % 3]);
        if (k === 3 && i % 2) put([b, l], { at: [x + s / 2, y + s / 2, 0.1] }, (h) => hatch(h, s * 0.3, BLUE, i % 4 > 1));
      }
    }, [walls, glow]);
    for (const q of [-1, 1]) { const x = (p[1][0] + X) / 2 - 1.2, z = q * (Z - C / 2 - 1.2); rope(walls, x, 0, z, pick(0.8, 1.1, 1.5), H, 1.1, 10); }
    for (let x = -28; x < X; x += 7) block(beams, x, H - 0.9, -Z, x + 0.7, H, Z, SHADE); for (let z = pick(-14, -21, -28); z < Z; z += 7) block(beams, -45, H - 0.8, z - 0.35, X, H, z + 0.35, CORD);
    r.ceiling(SAND, H);
    let i = 0; for (let x = -18; x < X - 5; x += 14) for (const z of pick([-7, 7], [-12, 0, 12], [-14, 0, 14])) { const c = ['#ffe27a', '#9cc4ff', '#ffc0c8'][i++ % 3], R = pick(0.85, 1.2, 1.4), y = H - R - 0.3; lamps.ball(R, { color: c, at: [x, y, z] }, 8, 6); lamps.ball(R * 1.06, { color: WHITE, at: [x, y, z], scale: [1, 0.2, 1], rot: [0.5, 0, 0.5] }, 8, 4); }
  },

  // Cats on the roofs around the water tower
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4a7fd8', '#ffd9a0'); disk('#fff0a0', 250, 70, 34);
    disk(LAWN, 512, 270, 300, 50);
    // the tower
    box(SHADE, 452, 214, 120, 20); poly(STONE, [[468, 216], [476, 140], [548, 140], [556, 216]]); box(STONE, 478, 84, 68, 54); for (let i = 0; i < 4; i++) { box(DARK, 484 + i * 15, 98, 9, 36); disk(DARK, 488.5 + i * 15, 98, 4.5); }
    for (const y of [78, 134, 170, 196]) box(y < 150 ? WHITE : SHADE, 468, y, 88, 7); poly(ROOF, [[470, 78], [476, 60], [496, 46], [502, 32], [522, 32], [528, 46], [548, 60], [554, 78]]); poly(PATINA, [[512, 32], [512, 14]], 8); disk(PATINA, 512, 9, 5); disk(DARK, 512, 200, 12, 20);
    disk(POOL, 512, 244, 90, 10); for (const q of [-50, 50]) poly(WHITE, [[500 + q, 244], [512 + q, 212], [524 + q, 244]], 4);
    for (const [x, y, c, d] of [[55, 160, ORANGE, RUST], [205, 190, INK, INK], [340, 175, GREY, SLATE], [690, 180, CREAM, ORANGE], [820, 165, RUST, INK], [965, 190, ORANGE, RUST]]) {
      box(WALL, x - 58, y, 116, 99); poly(TILE, [[x - 66, y], [x - 44, y - 34], [x + 44, y - 34], [x + 66, y]]); for (let i = 0; i < 4; i++) box(NAVY, x - 46 + i * 26, y + 18, 15, 24);
      const at = (...p) => p.map(([a, e]) => [x + a, y - 30 + e]), dot = (k, a, e, ...q) => disk(k, x + a, y - 30 + e, ...q);
      poly(d, at([14, -6], [34, -8], [38, -30], [46, -38]), 7); dot(c, 0, -20, 19, 24); dot(WHITE, 0, -18, 9, 15); dot(c, 0, -52, 22, 17); dot(PINK, 0, -46, 3);
      for (const q of [-1, 1]) { poly(c, at([q * 20, -52], [q * 18, -78], [q * 3, -62])); dot('#d8ff80', q * 9, -54, 5, 6); dot(INK, q * 9, -54, 2, 5); }
    }
  },
};
