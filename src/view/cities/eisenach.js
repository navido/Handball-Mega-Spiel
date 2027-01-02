// Eisenach: the Zipfelmuetzen-Halle. The building IS the pointed hat of a giant gnome that stands in the Thuringian Forest: a ring of logs, a rim of white fur,
// and a huge cone of blue felt with thick stitches whose tip hangs to one side with a yellow bobble. Under the rim sticks out his nose, and his beard is the gate.
// Size 2 has a second, yellow hat, size 3 is a family of three with chimneys. Inside one looks up into the hat, and two gnomes cheer in the corners.
// The landmark is the Wartburg on its rock: palace with arches, keep with the cross, half-timbered houses at the gate.
import { arcade, battlement, beam, blob, block, brush, copies, disc, fir, gableRoof, gabled, hill, loft, onWall, path, post, put, quad, ringOf, road, smoke, spread, timber, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1f5fd0', NIGHT = '#173f9c', YELLOW = '#ffcf33', MOSS = '#5f9a3c', WHITE = '#ffffff', FUR = '#e6ebf6', LOG = '#a8713f', BARK = '#87552c', DARK = '#5a3820', SKIN = '#f79c78', RED = '#dd3a2c', LIT = '#ffdf85';
const LEAF = ['#e08a2c', '#c95a26', '#f0b03a'], STONE = '#cdb78f', SHADE = '#a08c6c', ROOF = '#a2452f', GREEN = '#2f6b3c', PANE = '#2c3c5e', CREAM = '#fdf1d8', ROCK = '#8f8674', PATH = '#dcc08c', WALL = '#e6d0a2';

// The middle line of a hat: [to the side, up, radius], 0 to 1
const BEND = [[0, 0, 1], [0, 0.2, 0.81], [0.01, 0.42, 0.59], [0.04, 0.62, 0.41], [0.11, 0.79, 0.28], [0.23, 0.91, 0.2], [0.38, 0.9, 0.15], [0.49, 0.77, 0.11], [0.53, 0.6, 0.07]];
// A hat with its bobble. r = radius, k = its depth compared with its width, h = height, g = direction in which the tip hangs.
// Returns its skin: (t 0..8 from the rim to the tip, angle seen from above, m = 1.01 is a little outside) => [x, y, z]
const hat = (b, at, r, k, h, g, color, tip, seg = 30) => {
  const c = Math.cos(g), s = Math.sin(g), mid = BEND.map(([a, y]) => [a * h * 1.1 * c, y * h, a * h * 1.1 * s]);
  put(b, { at, scale: [1, 1, k] }, (q) => tube(q, mid, BEND.map((p) => p[2] * r), color, { seg }));
  const ring = (i, a, m) => {
    const p = BEND[Math.max(0, i - 1)], q = BEND[Math.min(8, i + 1)], x = (q[0] - p[0]) * h * 1.1, y = (q[1] - p[1]) * h, l = Math.hypot(x, y), R = BEND[i][2] * r * m, u = Math.cos(a - g) * R, v = Math.sin(a - g) * R;
    return [at[0] + mid[i][0] + u * y / l * c - v * s, at[1] + mid[i][1] - u * x / l, at[2] + (mid[i][2] + u * y / l * s + v * c) * k];
  };
  const skin = (t, a, m = 1.01) => { const i = Math.min(7, Math.floor(t)), p = ring(i, a, m), q = ring(i + 1, a, m); return p.map((v, n) => v + (q[n] - v) * (t - i)); };
  b.ball(r * 0.05 + h * 0.07, { color: tip, at: skin(8.3, 0, 0) }, 12, 8);
  return skin;
};
// white fur: a ring of balls
const fur = (b, x, y, z, rx, rz, r, n, seg = 8) => ringOf(n, { x, z, rx, rz }).forEach(([u, w], i) => b.ball(r * (i % 2 ? 1 : 0.86), { color: i % 3 ? WHITE : FUR, at: [u, y, w], scale: [1.1, 0.95, 1.1] }, seg, 5));
// a cheering gnome, 10 high, looks to +z: one sees only nose and beard under the hat
const gnome = (b, color, tip, q) => {
  for (const s of [-1, 1]) { blob(b, [s, 0.5, 0.5], [0.9, 0.7, 1.3], DARK, { seg: 8, rows: 5, low: 0 }); tube(b, [[s * 1.3, 3, 0], [s * 2.8, 3.6, 0.5], [s * 3.2, 5.6, 0.9]], 0.6, color, { seg: 7 }); b.ball(0.75, { color: tip, at: [s * 3.2, 6, 0.9] }, 8, 5); }
  blob(b, [0, 2.4, 0], [2, 2.2, 1.7], color, { seg: 12, rows: 7, low: 0.3 }); blob(b, [0, 3.1, 0.9], [1.7, 2.3, 1.2], WHITE, { seg: 12, rows: 7, taper: -0.5 });
  b.ball(0.75, { color: SKIN, at: [0, 4.5, 2] }, 10, 7); fur(b, 0, 5.1, 0, 2, 2, 0.6, 12, 6); hat(b, [0, 5.1, 0], 2, 1, 5, q, color, tip, 12);
};
const toadstool = (b, x, z, s, y = 0) => put(b, { at: [x, y, z], scale: s }, (q) => {
  post(q, 0, 0, 0, 0.5, 1.7, CREAM, 0.34); blob(q, [0, 1.6, 0], [1.5, 1.1, 1.5], RED, { seg: 12, rows: 8, low: 1.5 });
  for (let i = 0; i < 6; i++) q.ball(0.25, { color: WHITE, at: i ? [Math.cos(i * 1.26) * 1.05, 2.3, Math.sin(i * 1.26) * 1.05] : [0, 2.7, 0] }, 6, 4);
});

export default {
  id: 'eisenach',
  name: { de: 'Zipfelmützen-Halle', en: 'Pointy Hat Hall' }, hello: { de: 'HUTZLI PUTZLI!', en: 'HATS ON!' }, colors: [BLUE, YELLOW],
  look: { out: '#4d8a3a', wood: '#efc68a', area: '#e8713f' },
  mood: { like: 'autumn', mist: ['#f4d8b8', 0.005, 6, 0.0007] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The Thuringian Forest in autumn, and the red roofs of Eisenach
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86ad4e'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#98b955' : MOSS);
    road(ground, [[-170, 0], [-40, 0]], 15, PATH);
    [[240, MOSS], [30, '#b98238'], [-150, MOSS]].forEach(([x, color]) => hill(land, x, -290, { rx: 150, h: 35, color }));
    const at = []; for (let i = 0; i < 12; i++) at.push({ at: [-150 + (i % 6) * 15, 0, -108 - (i % 2) * 7 - (i > 5) * 20], turn: i % 3 * 0.3 - 0.3 });
    copies(land, at, (b) => gabled(b, { h: 6, top: 6, roof: ROOF, beams: DARK }));
    const ok = (x, z) => free(x, z, 14) && Math.hypot(x - 92, (z + 128) * 1.3) > 66 && Math.abs(z) > 14 && !(x < -60 && x > -165 && z < -92 && z > -146);
    spread(rnd, 100, [-210, -230, 290, 170], ok, (x, z, i) => (i % 4 ? fir(land, x, z, rnd(1.5, 2.8), GREEN) : tree(land, x, z, rnd(1.5, 2.4), LEAF)));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x0 = pick(-5, -2, 3), rx = x0 + 37, rz = pick(25, 28.5, 33), y0 = pick(8, 9.5, 11.5);
    disc(ground, x0, 0, rx + 14, rz + 11, PATH); disc(ground, x0, 0, rx + 10, rz + 8, '#79a845');
    // a house under a hat: ring of logs with round windows, fur, felt with seams, patches and lit holes
    const hut = (x, z, r, rz, y, h, g, [color, seam, patch], n, spots) => {
      const k = rz / r, logs = ringOf(n, { x, z, rx: r, rz }), w = Math.hypot(logs[0][0] - logs[1][0], logs[0][1] - logs[1][1]) * 0.53;
      logs.forEach(([u, v], i) => post(shell, u, -0.3, v, w, y + 0.3, i % 3 ? LOG : BARK, w, 7));
      logs.forEach((p, i) => { if (i % 4 === 1) windows(lamp, [logs[(i + 1) % n], p], { n: 1, y: y * 0.36, w: w * 2, h: w * 2, round: true, off: w * 1.15, color: LIT, frame: [shell, YELLOW] }); });
      const f = 1 + r * 0.035; fur(shell, x, y, z, r + f * 0.3, rz + f * 0.3, f * 1.25, Math.round(r * 1.1 + 8));
      const skin = hat(shell, [x, y, z], r * 1.02, k, h, g, color, patch);
      for (let i = 0; i < 9; i++) for (let t = 0.3; t < 6.5; t += 0.36) beam(shell, skin(t, i * PI / 4.5), skin(t + 0.2, i * PI / 4.5), 0.12 + r * 0.013 * (1 - t / 9), seam);
      for (const [t, a, dt, da, hole] of spots) {
        const P = (u, v, m) => skin(t + v * dt, a + u * da, m);
        if (hole) for (const [b, c, m, e] of [[shell, DARK, 1.015, 1.3], [lamp, LIT, 1.03, 1]]) for (let i = 0; i < 12; i++) { const p = (j) => P(-Math.cos(j * PI / 6) * e, Math.sin(j * PI / 6) * e, m); quad(b, P(0, 0, m), p(i), p(i + 1), p(i + 1), c); } else {
          for (const u of [-1, 0]) for (const v of [-1, 0]) quad(shell, P(u + 1, v, 1.02), P(u, v, 1.02), P(u, v + 1, 1.02), P(u + 1, v + 1, 1.02), patch);
          for (const s of [-1, 1]) for (const e of [-0.66, 0, 0.66]) { beam(shell, P(s * 0.8, e, 1.03), P(s * 1.22, e, 1.03), f * 0.2, WHITE); beam(shell, P(e, s * 0.8, 1.03), P(e, s * 1.22, 1.03), f * 0.2, WHITE); }
        }
      }
    };
    // spots: [t, angle, half height, half width, hole?]. Angle PI / 2 = the long side, PI = the entrance
    hut(x0, 0, rx, rz, y0, pick(17, 23.6, 32), 1, [BLUE, YELLOW, YELLOW], 56, [[1.35, 1.95, 0.55, 0.17], [2.6, 0.95, 0.6, 0.24], [3.1, 2.75, 0.5, 0.26], [1, 0.75, 0.26, 0.075, 1], [0.9, 1.35, 0.26, 0.075, 1], [1, 2.5, 0.26, 0.075, 1], [2.3, 1.6, 0.25, 0.1, 1]]);
    const small = [[1.6, 1.9, 0.6, 0.3], [1.2, 1.1, 0.4, 0.15, 1], [1.2, 2.7, 0.4, 0.15, 1]];
    if (size > 1) hut(pick(0, 34, 41), pick(0, 21, 25), pick(0, 11.5, 13.5), pick(0, 11.5, 13.5), pick(0, 7, 9), pick(0, 15, 21), 0.5, [YELLOW, NIGHT, BLUE], 26, small);
    if (size > 2) hut(-22, 29, 10.5, 10.5, 7, 15, 2.2, [MOSS, WHITE, YELLOW], 22, small);
    for (const [x, z, y] of pick([], [[16, -14, 24]], [[30, 2, 32], [35, -10, 25]])) { post(shell, x, y - 10, z, 1.5, 10, '#b5634a', 1.3, 8); post(shell, x, y, z, 1.9, 0.8, DARK, 1.9, 8); smoke(shell, x, y + 1.5, z, { h: 7, r: 2.2 }); }
    for (const [a, s] of [[0.35, 2], [1.1, 1.5], [1.25, 2.3], [2.5, 2.4], [-2.45, 2]]) toadstool(shell, x0 + Math.cos(a) * (rx + 3), Math.sin(a) * (rz + 3), s);
    // the gate: nose, moustache and beard of the gnome
    const h = y0 - 0.6;
    arcade(shell, [[-38.3, -9], [-38.3, 9]], { n: 1, h, depth: 2, pier: 0.4, spring: 0.25, color: LOG, edge: DARK, pane: [lamp, LIT] });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) blob(shell, [-40.2 + i * 0.5, h * (0.52 + i * 0.05), s * (6.9 + i * 1.9)], [1.3, h * (0.52 - i * 0.05), 1.5], i % 2 ? FUR : WHITE, { taper: -0.35, seg: 10, rows: 8, low: 0 });
      tube(shell, [[-41, h - 0.9, 0], [-41.3, h - 0.5, s * 3.5], [-41, h - 1.8, s * 7.5], [-40.4, h - 1.6, s * 11], [-40, h + 0.6, s * 13]], [1.2, 1.7, 1.6, 1, 0.15], WHITE, { seg: 10 });
    }
    blob(shell, [-41.4, h + 1.3, 0], [2.3, 2.5, 3], SKIN);
    for (const s of [-1, 1]) put(shell, { at: [-44.5, 0, s * pick(17, 18, 18)], turn: -PI / 2, scale: pick(0.7, 0.8, 0.9) }, (b) => gnome(b, s < 0 ? YELLOW : MOSS, BLUE, s < 0 ? PI : 0));
    sign({ at: [-39.4, y0 + pick(5, 5.5, 6.3), 0], w: pick(15, 17, 20), h: pick(3.2, 3.6, 4.2), back: YELLOW, ink: NIGHT });
  },

  landmark: {
    name: { de: 'Wartburg', en: 'Wartburg Castle' }, at: [92, -128], turn: -0.25,
    build({ land, rnd }) { // it looks to +z, like everything in a landmark
      loft(land, [[-0.5, 58, 40, '#6f9440'], [8, 47, 27, MOSS], [13, 41, 17, ROCK], [20, 38, 11, '#a39a86'], [21, 37, 10, MOSS], [21, 0, 0]], { seg: 22 });
      for (let i = 0; i < 11; i++) blob(land, [-35 + i * 7, 15.5, 11 + (i % 3)], [4.5, 5.5, 3.5], i % 2 ? SHADE : ROCK, { e: 3, seg: 7, rows: 5 });
      spread(rnd, 62, [-56, -38, 56, 38], (x, z) => Math.abs(Math.hypot(x / 58, z / 40) - 0.85) < 0.11, (x, z, i) => { const y = (1 - Math.hypot(x / 58, z / 40)) * 30, k = rnd(0.9, 1.4); if (i % 3) fir(land, x, z, k, GREEN, '', y); else tree(land, x, z, k, LEAF, DARK, y); });
      put(land, { at: [0, 20, 0] }, (b) => {
        // wall on the rock
        block(b, -36, -2, -7, 36, 4.03, 7, SHADE); battlement(b, [[-36, 7], [36, 7]], { y: 4, color: STONE });
        // south tower, palace with three rows of arches, keep with the cross
        tower(b, { at: [-32, 0], parts: [[13, 3.6, STONE]], roof: { kind: 'crown', h: 1.4, color: SHADE } });
        block(b, -25, 0, -5.5, -3, 15, 6, WALL); gableRoof(b, [-25, -5.5, -3, 6], { y: 15, h: 7, color: ROOF, ends: WALL });
        for (const [y, n] of [[1.5, 7], [6, 9], [10.4, 11]]) arcade(b, [[-25, 6], [-3, 6]], { n, y, h: 4, depth: 0.7, pier: 0.32, color: STONE, edge: SHADE, pane: [b, PANE] });
        tower(b, { at: [3, -1.5], parts: [[25, 5, STONE], [1.2, 5.7, SHADE]], roof: { kind: 'crown', h: 2, color: STONE } });
        windows(b, [[-2, 3.5], [8, 3.5]], { n: 2, rows: 3, y: 9, gap: 5, w: 1.3, h: 2.6, round: true, color: PANE });
        beam(b, [3, 26, -1.5], [3, 35, -1.5], 0.8, YELLOW); beam(b, [0.2, 32, -1.5], [5.8, 32, -1.5], 0.8, YELLOW);
        // half-timbered houses to the gate
        for (const [x0, x1, h, top] of [[9, 19, 11, 6], [19, 28, 8, 5], [28, 36, 12, 7]]) {
          const z = 5 + (h > 11) * 2; block(b, x0, 0, -5, x1, h * 0.5, z, STONE); block(b, x0, h * 0.5, -5, x1, h, z + 0.3, CREAM);
          gableRoof(b, [x0, -5, x1, z + 0.3], { y: h, h: top, axis: 'z', color: ROOF, ends: CREAM }); const wall = [[x0, z + 0.3], [x1, z + 0.3]];
          timber(b, wall, { n: 4, y: h * 0.5, h: h * 0.5, color: DARK, t: 0.5 }); onWall(b, wall, (q, l) => path(q, [[0, h, 0.1], [l / 2, h + top, 0.1], [l, h, 0.1], [l / 2, h, 0.1], [l / 2, h + top, 0.1]], 0.45, DARK));
        }
      });
    },
  },

  // Toadstools in the first two rows, behind them the blue and yellow checks of the shirt. The corners belong to the gnomes
  stands({ tier, pick, size, rail, ribbon, chair, solid }) {
    const seat = (p, face, { u, row }) => (p[1] > 1.5 ? chair(p, face, (Math.floor((u + 60) / 1.96) + (row >> 1)) % 2 ? YELLOW : BLUE) : loft(solid, [[0, 0.16, 0.16, CREAM], [0.16, 0.42, 0.42, RED], [0.34, 0.3, 0.3, RED], [0.42, 0, 0]], { seg: 6, at: p }));
    const sides = ['left', 'right'], color = [LOG, '#98653a'], o = { run: 1, color, edge: FUR, corner: false, seat };
    const all = size > 1 ? 'all' : sides, low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d + 0.05, y + 0.9, WHITE, { sides, t: 0.16 }); ribbon(d - 0.14, y - 0.9, 0.8, [YELLOW, BLUE], { sides, len: 1.6 });
  },

  // Walls of logs, above them the white fur and the hat from inside: felt that runs together in one point, with stitches of light
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), pts = [[-45, -Z], [X - C, -Z], [X, C - Z], [X, Z - C], [X - C, Z], [-45, Z]];
    const line = pts.slice(1).flatMap((q, i) => { const p = pts[i], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
    r.round([...line, pts[5]], { color: ['#c08a50', '#b07a42', '#cb965a', LOG] }); r.band(H - 0.8, 1.6, WHITE, { t: 0.5 });
    r.mural({ from: C + 1, to: 2 * Z - C - 1, y0: low, y1: low + pick(6.6, 7.4, 9), frame: YELLOW });
    for (const i of [1, 3]) arcade(walls, [pts[i], pts[i + 1]], { n: 1, h: H - 1.6, depth: 0.7, pier: 0.3, spring: 0.5, color: BARK, edge: DARK, pane: [glow, '#86bd4e'] });
    r.niche(walls, (b, q) => { gnome(b, q < 0 ? BLUE : YELLOW, q < 0 ? YELLOW : BLUE, q < 0 ? 0 : PI); if (r.size > 1) for (const s of [-1.6, 1.6]) toadstool(b, s, 2.9, 0.9); }, { scale: pick(0.9, 1, 1.2) });
    for (const s of ['left', 'right']) windows(glow, r.wallOf[s], { n: 9, y: H - 5.4, w: 2.2, h: 2.2, round: true, color: LIT, frame: [walls, YELLOW] });
    const up = pick(5, 7, 9), cx = (X - 45) / 2, ring = ringOf(28, { rx: (X + 45) / 2 + 1, rz: Z + 1, e: 12 }), rows = [[1, 0], [0.7, 0.24], [0.4, 0.55], [0, 1]];
    const at = (i, [f, v], m = 0) => { const [x, z] = ring[i % 28]; return [cx + 6 * (1 - f) + x * f, H + v * up - m, z * f]; };
    for (let i = 0; i < 28; i++) for (let k = 0; k < 3; k++) {
      quad(beams, at(i, rows[k]), at(i + 1, rows[k]), at(i + 1, rows[k + 1]), at(i, rows[k + 1]), i % 2 ? BLUE : '#2c74e4');
      const [p, q] = [at(i, rows[k], 0.3), at(i, rows[k + 1], 0.3)], mix = (t) => p.map((v, n) => v + (q[n] - v) * t); for (const t of [0.08, 0.55]) beam(lamps, mix(t), mix(t + 0.28), 0.32, LIT);
    }
    r.pendants({ shape: 'drum', rows: [-12, 0, 12], r: 0.8, step: 13, color: LIT });
  },

  // Gnomes climb up to the castle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4a9ae8', '#ffe2b0'); disk('#fff0a0', 200, 60, 28); for (const x of [90, 330, 760, 930]) disk(WHITE, x, 46, 42, 13);
    disk(LEAF[0], 150, 260, 300, 90); disk(LEAF[1], 900, 260, 300, 100); disk(MOSS, 512, 290, 430, 150);
    for (let i = 0; i < 44; i++) { const x = (i * 211) % w, y = 186 + (i % 4) * 14; if (Math.abs(x - 512) > 250) { if (i % 3) poly(GREEN, [[x - 15, y + 20], [x, y - 30], [x + 15, y + 20]]); else disk(LEAF[i % 2], x, y, 17); } }
    poly(ROCK, [[330, 176], [360, 130], [670, 130], [700, 176]]); box(SHADE, 356, 116, 312, 18);
    box(STONE, 366, 78, 24, 42); box(WALL, 394, 72, 96, 50); poly(ROOF, [[388, 74], [402, 48], [482, 48], [496, 74]]); for (let i = 0; i < 18; i++) disk(PANE, 404 + (i % 9) * 9.6, i < 9 ? 85 : 104, 3, 6);
    box(STONE, 498, 30, 42, 92); for (let i = 0; i < 4; i++) box(STONE, 496 + i * 13, 22, 8, 10); box(YELLOW, 517, 2, 4, 26); box(YELLOW, 510, 8, 18, 4); box(PANE, 514, 52, 9, 24);
    for (const [x, y] of [[548, 78], [588, 88], [626, 72]]) { box(CREAM, x, y, 36, 44); poly(ROOF, [[x - 5, y + 2], [x + 18, y - 28], [x + 41, y + 2]]); for (const q of [2, 18, 34]) box(DARK, x + q - 2, y, 4, 42); box(DARK, x, y + 18, 36, 4); }
    poly(PATH, [[300, 256], [420, 214], [590, 196], [560, 168], [640, 134]], 15);
    for (const [x, y, s, c, t] of [[330, 246, 1.5, BLUE, YELLOW], [430, 222, 1.25, YELLOW, BLUE], [530, 204, 1.05, MOSS, YELLOW], [600, 186, 0.85, RED, WHITE]]) {
      const p = (...q) => q.map(([u, v]) => [x + u * s, y + v * s]); disk(c, x, y - 12 * s, 13 * s, 14 * s); poly(WHITE, p([-12, -24], [12, -24], [0, 2])); poly(c, p([-14, -24], [-4, -56], [12, -66], [22, -56], [8, -50], [14, -24])); disk(t, x + 22 * s, y - 54 * s, 5 * s); poly(WHITE, p([-13, -25], [13, -25]), 7 * s); disk(SKIN, x, y - 19 * s, 5 * s);
    }
  },
};
