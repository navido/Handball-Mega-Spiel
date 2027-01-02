// Kassel: the Kaskaden-Arena. Above the city stands the Hercules, and water runs down from him over long steps of stone.
// The stadium is such a hill of water itself: terraces of stone with eight corners, like the octagon of the Hercules, with hedges and a lake on top.
// Water falls from terrace to terrace, over the gate and down the long side. Inside it comes down in the two corners beside the goal.
// One more terrace, one more cascade and higher fountains for every size.
import { arcade, arch, battlement, block, colonnade, dice, disc, extrude, field, fir, flagpole, gableRoof, hill, loft, onWall, path, post, put, quad, ringOf, road, spread, statue, tower, tree, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#d92f3a', WHITE = '#ffffff', STONE = '#dccba6', SHADE = '#b09c78', DARK = '#857459', LAWN = '#6fae54', SAND = '#e6d6b0';
const BLUE = '#49aeea', PALE = '#bdeaff', DEEP = '#2c6c9c', POOL = '#3c9ad6', COPPER = '#22a074', PATINA = '#156650';

// The plan of everything here: a rectangle without its corners, as points [x, z]. c = length of the cut.
// [p[i + 1], p[i]] is a wall that looks to the outside. i = 2: long side, 3: slanting corner beside the entrance, 4: front
const octo = (x0, x1, z, c) => [[x1, c - z], [x1, z - c], [x1 - c, z], [x0 + c, z], [x0, z - c], [x0, c - z], [x0 + c, -z], [x1 - c, -z]];

// Falling water on a wall, in the coordinates of onWall(), d = metres in front of it: a blue sheet with streaks of different length, white at the top and foam at the foot.
// Even stripes would look like a curtain.
const fall = (b, u0, u1, y0, y1, d, foam) => {
  const w = u1 - u0, n = Math.round(w * 1.6), some = dice(Math.round(w * 91) + 5);
  block(b, u0, y0, d - 0.08, u1, y1, d, BLUE); block(b, u0, y1 - 0.2, d, u1, y1 + 0.02, d + 0.07, WHITE);
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + some(0.25, 0.75)) * w / n, r = some(0.06, 0.1) + (y1 - y0) * 0.012, top = y1 - some(0, 0.35) * (y1 - y0), low = y0 + some(0, 0.3) * (y1 - y0), m = (low + top) / 2, z = d + 0.04 + (i % 3) * 0.01;
    quad(b, [u, low, z], [u + r, m, z], [u, top, z], [u - r, m, z], i % 3 ? WHITE : PALE);
    if (foam && i % 2) b.ball(some(0.8, 1.3) * foam, { color: i % 4 > 1 ? WHITE : PALE, at: [u, y0, d + 0.2] }, 6, 4);
  }
};

// A fountain: a jet, and water that falls down around it
const fountain = (b, x, y, h, r) => {
  post(b, x, y, 0, h * 0.06, h, WHITE, h * 0.03);
  for (let i = 0; i < 8; i++) path(b, [[0, 0.94], [0.25, 1.04], [0.55, 0.9], [0.8, 0.55], [1, 0]].map(([q, v]) => [x + Math.cos(i * PI / 4) * r * q, y + h * v, Math.sin(i * PI / 4) * r * q]), h * 0.032, i % 2 ? BLUE : PALE);
};

export default {
  id: 'kassel',
  name: { de: 'Kaskaden-Arena', en: 'Cascade Arena' }, hello: { de: 'WASSER MARSCH!', en: 'MAKE A SPLASH!' }, colors: [RED, WHITE],
  look: { out: '#2b86b8', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'day', low: '#8fcbf6' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The Bergpark: lawns, woods, the palace, and a canal that brings the water from the Hercules to the stadium and on to a pond
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86bd5e'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#95c96a' : LAWN);
    for (const [m, c] of [[3, SAND], [0, POOL]]) { road(ground, [[66, -70], [52, -62], [7, -62]], 10 + m, c); road(ground, [[17, 62], [-20, 66], [-104, 46]], 10 + m, c); disc(ground, -112, 46, 33 + m, 17 + m, c); }
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const x of [210, -110]) hill(land, x, -270, { rx: 160, h: 24, color: '#5f9f50' });
    put(land, { at: [160, 0, -106], turn: -0.5, scale: 0.85 }, (b) => { // the palace Wilhelmshoehe
      block(b, -36, 0, -7, 36, 13, 7, '#dcb88c'); block(b, -37, 13, -8, 37, 14, 8, WHITE); windows(b, [[-36, 7], [36, 7]], { n: 16, rows: 3, y: 1.6, gap: 3.8, w: 1.7, h: 2.4, color: DEEP });
      colonnade(b, [[-9, 9.5], [9, 9.5]], { n: 6, h: 14, r: 0.8, color: '#f0d8b0', seg: 8 }); gableRoof(b, [-11, 2, 11, 11], { y: 14.5, h: 5, axis: 'z', color: '#8a9aa8', ends: '#f0d8b0' });
    });
    spread(rnd, 56, [-190, -210, 280, 170], (x, z) => free(x, z, 22) && Math.hypot(x - 82, z + 122) > 66 && Math.hypot(x - 160, z + 106) > 42 && !(z > 20 && z < 84 && x < 20), (x, z, i) => (i % 3 ? tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']) : fir(land, x, z, rnd(1.4, 2), '#2f7448')));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 41, 52), Z = pick(24, 30, 38), levels = pick([7, 13], [7.5, 14, 20], [8, 15.5, 22.5, 29]), inset = pick(7, 6.5, 6.5), last = size;
    // around it: a garden, a path and a pool
    for (const [m, c] of [[15, '#8fc96a'], [8, SAND], [4, POOL]]) extrude(ground, octo(-37 - m, x1 + m, Z + m, 11 + m * 0.8), { axis: 'y', to: 0, color: c });
    ringOf(44, { x: x1 / 2 - 18.5, rx: x1 / 2 + 30, rz: Z + 11.5, e: 5 }).forEach(([x, z], i) => disc(ground, x, z, 1.5, 1.5, i % 2 ? RED : WHITE, 0, 7));
    field(ground, -60, -7.5, -36, 7.5, SAND); for (const z of [-63, Z]) field(ground, 7, z, 17, z + 63 - Z, POOL);
    levels.forEach((y1, k) => {
      const y0 = k ? levels[k - 1] : 0, q = k * inset, plan = (m) => octo(-37 + q - m, x1 - q + m, Z - q + m, 11 - k * 1.5), pts = plan(0), rim = plan(0.9);
      extrude(shell, pts, { axis: 'y', from: y0, to: y1 - 0.3, color: LAWN, edge: SHADE }); extrude(shell, rim, { axis: 'y', from: y1 - 1.3, to: y1 - 0.2, color: LAWN, edge: RED });
      for (let i = 1; i < 7; i++) {
        const wall = [pts[i + 1], pts[i]], out = [rim[i + 1], rim[i]], n = Math.round(Math.hypot(wall[0][0] - wall[1][0], wall[0][1] - wall[1][1]) / 5.4);
        arcade(shell, wall, { n, y: y0, h: y1 - y0 - 1, depth: 0.8, pier: 0.34, color: STONE, edge: DARK, pane: [lamp, DEEP] });
        battlement(shell, out, { y: y1 - 0.2, h: 0.9, w: 0.3, gap: 1.9, d: 0.35, color: WHITE }); onWall(shell, out, (b, w) => block(b, 0, y1 + 0.65, -0.5, w, y1 + 0.95, 0.05, WHITE));
      }
      // one step of a cascade: the water comes over the rim between two pillars. mid = its place on the wall, w = half width
      const step = (i, mid, w) => onWall([shell, lamp], [pts[i + 1], pts[i]], ([b, l], len) => {
        const c = len * mid; for (const s of [-1, 1]) block(b, c + s * (w + 0.5) - 0.5, y0, -0.1, c + s * (w + 0.5) + 0.5, y1 + 1.5, 2.3, STONE); block(b, c - w, y0, -0.1, c + w, y1 + 0.9, 1.8, SHADE);
        fall(l, c - w, c + w, k ? y0 + 0.6 : 0.2, y1 + 1, 1.86, 0.6); block(l, c - w + 0.03, y1 + 0.9, k === last ? -1.5 : 2 - inset, c + w - 0.03, y1 + 1, 1.78, BLUE);
      });
      if (k) step(4, 0.5, pick(5, 5.6, 6.2)); for (const m of pick([0.5], [0.27, 0.73], [0.2, 0.5, 0.8])) step(2, m, 3.15);
      // round trees and flags at the corners
      for (const i of [2, 3, 4, 5]) {
        const [x, z] = pts[i], a = x * 0.92, e = z * 0.9; if (k < last) { post(shell, a, y1 - 0.3, e, 0.2, 1.6, '#7a5236'); shell.ball(1.7, { color: '#3f8446', at: [a, y1 + 2.3, e] }, 7, 5); }
        if (k === last || size > 2) flagpole(shell, x, z + (i > 4 ? 0.8 : -0.8), { y: y1, h: 6.5, w: 3.6, colors: [RED, WHITE] });
      }
    });
    // the lake on top with its fountains
    const top = levels[last], q = last * inset, mid = (x1 - 37) / 2;
    extrude(lamp, octo(q - 35, x1 - q - 2, Z - q - 2, 7), { axis: 'y', from: top - 0.3, to: top + 0.2, color: BLUE });
    fountain(lamp, mid, top, pick(8, 13, 19.5), pick(3, 4, 6)); if (size > 1) for (const s of [-1, 1]) fountain(lamp, mid + s * 13, top, pick(0, 7, 11), 3);
    // the gate: a grotto behind the water, which falls to the left and to the right of the way
    const w = pick(11, 13, 16), h = pick(8.5, 10, 12), o = 5.6, wall = [[-37, -w], [-37, w]];
    arcade(shell, wall, { n: 1, h, depth: 5, pier: 1 - o / w, spring: 0.2, color: STONE, edge: DARK, pane: [lamp, '#ffdc8a'] });
    onWall([shell, lamp], wall, ([b, l]) => {
      arch(b, [w - o - 0.4, h * 0.2, 5], [w + o + 0.4, h * 0.2, 5], 5.9, 0.9, WHITE); block(b, -0.5, h, 0, w * 2 + 0.5, h + 1, 5.5, RED);
      for (const u of [0.6, w + o + 1]) fall(l, u, u + w - o - 1.6, 0.2, h - 0.2, 5.1, 0.8);
    });
    sign({ at: [-42.6, h + 2.4, 0], w: w * 1.55, h: h * 0.27, back: RED });
  },

  landmark: {
    name: { de: 'Herkules', en: 'Hercules Monument' }, at: [82, -122], turn: -0.3,
    build({ land, glow, rnd }) { // it looks to +z, like everything in a landmark
      const slope = (r) => 10 * (58 - r) / 38; // height of the hill, r metres from the middle
      loft(land, [[-0.5, 60, 60, LAWN], [5, 39, 39, '#5f9f4c'], [10, 20, 20, '#8fbf68'], [10, 0, 0]], { seg: 20 });
      for (let i = 0; i < 9; i++) { // the cascades
        const z = 15 + i * 5, y = slope(Math.max(20, z)) + 1, next = slope(z + 5) + 1;
        block(land, -8, y - 6, z, 8, y, z + 5, STONE); for (const x of [-9, 9]) block(land, x - 1.2, y - 6, z, x + 1.2, y + 1.3, z + 5, SAND);
        block(glow, -7.8, y, z, 7.8, y + 0.1, z + 5, BLUE); put(glow, { at: [0, 0, z + 5] }, (b) => fall(b, -7.8, 7.8, next, y + 0.1, 0.1, 0.5));
      }
      // the octagon: rough dark stone below, large arches above
      const eight = (r) => ringOf(16, { rx: r }).filter((_, i) => i % 2);
      for (const [r, y, h, c] of [[16, 10, 4.8, SHADE], [14.6, 15.6, 6, STONE]]) {
        const p = eight(r * 0.94); extrude(land, eight(r - 1.6), { axis: 'y', from: y, to: y + h, edge: '#4a4238' }); extrude(land, eight(r + 0.8), { axis: 'y', from: y + h, to: y + h + 0.8, color: SAND });
        p.forEach((a, i) => arcade(land, [p[(i + 1) % 8], a], { n: 2, y, h, depth: 0.9, pier: 0.4, color: c, edge: SHADE }));
      }
      // the pyramid and the giant of copper: he leans on his club, holds the other hand behind his back and looks down
      tower(land, { at: [0, 5], y: 22.4, parts: [[1.5, 5.4, SHADE], [13, 4.2, STONE, 1.7], [1.2, 2.5, PATINA]] });
      put(land, { at: [0, 38.1, 5], scale: [19, 13.5, 17] }, (b) => {
        statue(b, { color: COPPER, left: [-0.27, 0.6, -0.04], right: [0.28, 0.45, 0.1] }); path(b, [[-0.27, 0.6, -0.04], [-0.08, 0.5, -0.12]], 0.06, COPPER);
        b.ball(0.085, { color: PATINA, at: [0, 0.95, -0.01] }, 8, 5); b.ball(0.055, { color: PATINA, at: [0.01, 0.86, 0.06] }, 6, 4);
        post(b, 0.23, 0, 0.03, 0.13, 0.16, PATINA, 0.1); post(b, 0.23, 0.16, 0.03, 0.085, 0.56, PATINA, 0.045);
      });
      spread(rnd, 42, [-50, -50, 50, 50], (x, z) => Math.hypot(x, z) > 25 && Math.hypot(x, z) < 52 && (Math.abs(x) > 13 || z < 0), (x, z, i) => fir(land, x, z, rnd(0.9, 1.4), '#2f7448', '', slope(Math.hypot(x, z)) - 0.8));
    },
  },

  // Red seats, and between them white and blue ones that run down like water. The corners belong to the cascades
  stands({ tier, pick, size, rail, ribbon, solid, glow, X, Z }) {
    // C = length of the cut corners, the same as in room()
    const sides = ['left', 'right'], rows = pick(4, 6, 6), rise = 0.58, C = pick(6, 8.5, 12), color = ['#a89878', '#b7a684'], edge = '#eef8ff';
    const paint = (u, row, side) => { const m = Math.abs(side === 'far' ? u : ((u + 20) % 12) - 6) - (rows - row) * 0.3; return m < 0.4 ? '#63c4f4' : m < 1.3 ? WHITE : RED; };
    const low = tier({ rows, run: 1, rise, sides: size > 1 ? 'all' : sides, corner: 'cut', gap: (u, row, side) => side === 'corner', paint, color, edge });
    for (const q of [-1, 1]) for (let i = 0; i < rows; i++) {
      const y = 0.6 + i * rise, d = i + 0.3, a = [25.2 + d, 15.2 * q], e = [25.2, (15.2 + d) * q];
      if (size < 2) extrude(solid, [a, [X, 15.2 * q], [X, (Z - C) * q], [X - C, Z * q], [25.2, Z * q], e], { axis: 'y', from: 0, to: y, color: STONE });
      onWall(glow, q > 0 ? [a, e] : [e, a], (b, l) => { block(b, l * 0.06, y - 0.1, -0.7, l * 0.94, y + 0.05, 0, BLUE); fall(b, l * 0.06, l * 0.94, y - rise, y + 0.05, 0.05); });
    }
    if (size < 3) return;
    tier({ at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, paint, color, float: 1, edge });
    rail(low.d + 0.6, low.y + 3.7, WHITE, { sides, t: 0.14 });
    ribbon(low.d + 0.56, low.y + 1.6, 1.2, [RED, RED, RED, BLUE, WHITE, PALE, BLUE], { sides, len: 0.9 });
  },

  // Walls of stone with eight corners. A waterfall in an arch on both slanting walls, the picture between them, and a roof of steps with light in them
  room(r) {
    const { pick, X, Z, H, walls, glow, lamps } = r, C = pick(6, 8.5, 12), low = pick(1.2, 4.9, 5), pts = [[-45, -Z], [X - C, -Z], [X, C - Z], [X, Z - C], [X - C, Z], [-45, Z]];
    r.round(pts, { color: '#cdbb98' }); for (let y = 1.4; y < H - 2; y += 1.5) r.band(y, 0.12, SHADE);
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + pick(6.6, 7.4, 9), frame: WHITE });
    for (const i of [1, 3]) { const w = [pts[i], pts[i + 1]]; onWall(glow, w, (b, l) => fall(b, l * 0.16, l * 0.84, 0.5, H - 1.6, 0.1)); arcade(walls, w, { n: 1, h: H - 1.4, depth: 0.7, pier: 0.36, spring: 0.62, color: STONE, edge: DARK }); }
    // long red flags with a drop of water
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 6; k++) {
      const t = C + 5 + k * 8.5, x = s === 'left' ? l - t : t, y = H - 2; extrude(b, [[x - 2.3, y], [x - 2.3, y - 7], [x, y - 5.6], [x + 2.3, y - 7], [x + 2.3, y]], { from: 0.08, to: 0.25, color: RED });
      b.ball(1.1, { color: WHITE, at: [x, y - 3.6, 0.25], scale: [1, 1, 0.1] }, 10, 6); loft(b, [[0, 0.95, 0.1], [2, 0, 0]], { seg: 8, at: [x, y - 3.1, 0.25] });
    } });
    for (let k = 0; k < pick(3, 4, 5); k++) {
      const ring = (m) => octo(m * 4 - 45, X - m * 3.5, Z - m * 3.5, C - m * 0.8), y = H + k * 1.1; extrude(lamps, ring(k), { axis: 'y', from: y, to: y + 1.1, color: k % 2 ? '#a08468' : '#8a7862', edge: k % 2 ? PALE : '#fff6dc', holes: [ring(k + 1)] });
    }
    r.ceiling('#8fc4e8', H + pick(3.3, 4.4, 5.5));
  },

  // The Hercules with his cascades between the palace and the great fountain
  mural(g, w, h) {
    const box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, disk = (c, x, y, r, q = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, q, 0, 0, 7); g.fill(); };
    const poly = (c, p, x) => { g.fillStyle = g.strokeStyle = c; g.lineWidth = x; g.lineCap = 'round'; g.beginPath(); p.forEach((q) => g.lineTo(...q)); if (x) g.stroke(); else g.fill(); }; // x = width of a line, without it a filled area
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2f8fe0'); sky.addColorStop(1, '#d8f2ff'); box(sky, 0, 0, w, h); disk('#fff0a0', 250, 52, 26);
    for (const x of [90, 370, 660, 950]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 50, q ? 14 : 21);
    disk('#4a9a4c', 512, 262, 680, 112);
    for (let i = 0; i < 46; i++) { const x = (i * 211) % w, d = Math.abs(x - 512), y = 176 + d * d / 3600 + (i % 3) * 14; if (d > 62) poly(i % 2 ? '#2f7448' : '#3a8c50', [[x - 15, y + 12], [x, y - 32], [x + 15, y + 12]]); }
    box('#e8c496', 70, 172, 240, 52); for (let i = 0; i < 24; i++) box(DEEP, 82 + (i % 12) * 19, i < 12 ? 180 : 202, 8, 13); for (let i = 0; i < 5; i++) box('#fff3da', 152 + i * 16, 152, 11, 72); poly(RED, [[142, 152], [190, 126], [238, 152]]);
    box('#5f9f50', 0, 222, w, 34); disk(POOL, 810, 238, 130, 15); for (const q of [-74, -40, 40, 74, 0]) poly(q ? PALE : WHITE, [[810, 234], [810 + q * 0.3, 110], [810 + q * 0.7, 128], [810 + q, 234]], q ? 7 : 12);
    for (const [c, a] of [[SAND, 0], [BLUE, 9]]) poly(c, [[478 + a, 158], [546 - a, 158], [608 - a * 1.6, h], [416 + a * 1.6, h]]); for (let i = 0; i < 8; i++) { const y = 162 + i * i * 1.5 + i * 2; box(WHITE, 581 - y * 0.59, y, y * 1.18 - 138, 3 + i * 0.8); }
    for (const [x, y, c] of [[462, 136, SHADE], [468, 112, STONE]]) { box(c, x, y, 1024 - 2 * x, 24); box(SAND, x - 5, y - 4, 1034 - 2 * x, 6); for (let i = 0; i < 5; i++) disk(DARK, 478 + i * 17, y + 14, 6, 8); }
    poly(STONE, [[492, 109], [532, 109], [519, 68], [505, 68]]); box(PATINA, 498, 62, 28, 7);
    poly(PATINA, [[526, 58], [523, 38]], 9); for (const [x, ...p] of [[7, [506, 58], [512, 30], [517, 58]], [14, [512, 30], [512, 38]], [5, [504, 40], [494, 35], [502, 25], [522, 25], [529, 34], [528, 42]]]) poly(COPPER, p, x);
    disk(PATINA, 512, 14, 8); disk(COPPER, 514, 17, 6);
  },
};
