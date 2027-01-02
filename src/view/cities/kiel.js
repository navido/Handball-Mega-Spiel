// Kiel: the Klippen-Arena. The building IS a fjord: two steep cliffs of black rock in layers, with snow on top, and the hall between them.
// Its roof is the blue water of the fjord, a white tall ship sails on it, and at the front the water falls down behind the harbour gate.
// Inside one is under the water: the light comes through it, one sees the keel of the ship, and a boat full of fans lies in front of a waterfall in both corners.
// Higher cliffs, one more mast and more waterfalls for every size. The landmark is the tower of the town hall on the shore.
import { arcade, block, boat, brush, clock, copies, disc, extrude, fall, field, fir, gabled, hill, hipRoof, house, loft, onWall, post, put, quad, ringOf, road, ship, spread, tower, tree, wallsOf, windows } from '../kit/parts.js';

const WHITE = '#ffffff', INK = '#2b2b33', ROCK = '#282d3b', SLATE = '#3c4459', LEDGE = '#8796b4', BLUE = '#0092e0', NAVY = '#17417c', RED = '#c8402f', BRICK = '#b04a34', SAND = '#ecd9ae', COPPER = '#5f9c8a', SPIRE = '#55423d', WOOD = '#c99a62', GOLD = '#ffd166';

const noise = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return v - Math.floor(v); };
// A rock with edges and clefts, in layers that step back. rx, rz = half size, h = height, s = number for the variety, lean = metres that its top moves along x.
// peak = with snow, otherwise the top is bare. low = where it begins, n = layers
const crag = (b, x, z, rx, rz, h, s = 1, { lean = 0, peak = true, low = -0.5, n = Math.ceil(h / 4.4) } = {}) => {
  // every layer is smaller than the one below and pushed to another side, so that it is a rock and not the tower of a castle
  for (let k = 0, y = low; k < n; k++) {
    const last = k === n - 1, to = last ? h : (k + 0.7 + noise(k, s) * 0.6) * h / n, snow = peak && k > n * 0.6, f = 1.1 - (peak ? 0.95 : 0.6) * k / n, o = x + lean * k / n + (peak && k ? (noise(k, s * 3) - 0.5) * rx * 0.45 : 0), N = rx > 11 ? 18 : 11;
    const plan = (m) => ringOf(N, { rx: rx * f + m, rz: rz * (0.4 + f * 0.6) + m, e: 3 }).map(([u, v], i) => { const q = (i % 2 ? 0.74 : 0.95) + noise(s, i) * 0.16 - noise(i + k * 3, s) * 0.1; return [o + u * q, z + v * q]; });
    extrude(b, plan(0), { axis: 'y', from: y, to, color: snow ? WHITE : LEDGE, edge: [ROCK, SLATE, '#323a4d'][(k + s) % 3] });
    if (snow) extrude(b, plan(0.3), { axis: 'y', from: to - 0.6, to: to + 0.5, color: WHITE });
    y = to;
  }
};

export default {
  id: 'kiel',
  name: { de: 'Klippen-Arena', en: 'Cliff Arena' }, hello: { de: 'MOIN!', en: 'AHOY!' }, colors: [WHITE, INK],
  look: { out: '#1f6fb0', wood: '#efd2a2', area: '#e8713f' },
  mood: { like: 'morning', low: '#ffe2cc', mist: ['#f4e6e4', 0.005, 6, 0.0007] }, light: 'cool', floor: 'cool',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The Kiel Fjord: wide water with sails, a beach, green shores and houses of brick
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86bd5e'); for (let i = 0; i < 18; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#95c96a' : '#74b057');
    for (const [m, c] of [[26, SAND], [0, '#2f8fd0']]) { road(ground, [[-460, -60], [-110, -8], [60, -4], [170, -40], [520, -40]], 150 + m, c); disc(ground, 92, -84, 62 + m / 2, 34 + m / 2, c); }
    field(ground, -170, -8, -36, 8, WOOD); for (let x = -168; x < -40; x += 4) field(ground, x, -8, x + 0.5, 8, '#9a6f42');
    for (const [x, h] of [[230, 15], [20, 11], [-170, 17]]) hill(land, x, -290, { rx: 170, h, color: '#6aa860' });
    const at = []; for (let i = 0; i < 9; i++) at.push({ at: [-190 + i * 19, 0, -122 - (i % 3) * 11 - i], turn: rnd(-0.3, 0.3) }, { at: [158 + (i % 5) * 18, 0, -142 - (i % 2) * 16], turn: rnd(-0.4, 0) });
    copies(land, at, (b) => gabled(b, { w: 11, h: 8, wall: BRICK, roof: '#8c3b30', gable: 'step', panes: '#fff3d6' }));
    copies(land, [-64, -52, -38, -26, -10, 6, 20].map((x, i) => ({ at: [x, 0, 73 + (i % 2) * 4], turn: rnd(-0.5, 0.5), scale: 1.7 })), (b) => { block(b, -1.6, 0, -1, 1.6, 1.5, 1, WHITE); block(b, -1.6, 1.5, -1, 1.6, 3.4, 0, '#2f78c8'); for (const u of [-1.7, -0.5, 0.7]) { block(b, u, 3.2, -1.1, u + 0.5, 3.6, 1, '#2f78c8'); block(b, u + 0.5, 3.2, -1.1, u + 1.2, 3.58, 1, WHITE); } });
    for (const [x, z, s] of [[-96, 44, 2], [70, 50, 2.1], [112, 18, 2.4], [-120, -44, 2.2], [-50, -62, 2], [160, -30, 2.6], [30, -62, 1.9]]) boat(land, x, z, s, x % 20 ? NAVY : RED, WHITE);
    spread(rnd, 46, [-200, -220, 280, 170], (x, z) => free(x, z, 16) && Math.hypot(x - 90, z + 110) > 62 && (z > 98 || z < -108) && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 12), (x, z, i) => (i % 3 ? tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']) : fir(land, x, z, rnd(1.4, 2), '#2f7448')));
  },

  house({ shell, lamp, pick, size, sign }) {
    const x1 = pick(25, 34, 45), Z = pick(21, 26, 32), W = pick(12, 16, 21), V = pick(11, 13, 16), P = pick(21, 31, 43.5), r = pick(8, 9, 9.6);
    // the hall, and the fjord on top of it
    block(shell, -35.5, 0, -Z, x1 + 5, W - 0.3, Z, ROCK); block(lamp, -36.5, W - 0.3, -Z, x1 + 5, W, Z, BLUE);
    for (let i = 0; i < 16 * size; i++) { const x = (i * 17.3) % (x1 + 36) - 34, z = (i * 7.7) % (V * 2) - V; quad(lamp, [x - 1, W + 0.1, z], [x, W + 0.1, z + 1.6], [x + 0.5, W + 0.1, z], [x, W + 0.1, z - 1.6], i % 3 ? WHITE : '#bdeaff'); }
    // the near cliff has gaps where the fjord runs over, the far one is higher
    const L = x1 + 33, m = pick(3.6, 4.2, 4.6), gaps = pick([0.5], [0.42], [0.35, 0.67]).map((t) => t * L - 34), ends = [-38 - m, ...gaps, x1 + 4 + m], low = pick([0.74, 0.8], [0.7, 0.82], [0.67, 0.56, 0.84]);
    low.forEach((f, i) => {
      const a = ends[i] + m, e = ends[i + 1] - m, x = (a + e) / 2, l = (e - a) / 2, q = i ? 1 : -1, y = P * 0.3 + i * 0.4;
      crag(shell, x, Z, l, r, P * f * 0.8, i + 1, { lean: q * l * 0.1 }); crag(shell, x + q * l * 0.3, Z + 0.5, l * 0.62, r * 0.8, P * f, i + 4, { lean: (i % 2 ? -0.5 : 0.3) * l });
      crag(shell, x - q * l * 0.3, Z + r * 0.6, l * 0.5, r * 0.5, y, i + 7, { peak: false }); crag(shell, x + q * l * 0.45, Z + r * 0.72, l * 0.34, r * 0.38, y * 0.5, i + 9, { peak: false });
      if (size > 1) house(shell, x - q * l * 0.3, Z + r * 0.66, 4, 3, 4, RED, WHITE, 2.4, y); // a red hut on the ledge
    });
    [[0.14, 0.22, 0.68], [0.38, 0.32, 1], [0.64, 0.18, 0.66], [0.86, 0.2, 0.88]].forEach(([t, l, f], i) => crag(shell, t * L - 34, -Z, l * L, r, P * f, i + 11, { lean: 8 - i * 5 }));
    for (const x of gaps) { const z = Z + 5; block(shell, x - m - 1, 0, Z - 3, x + m + 1, W - 0.3, z, SLATE); block(lamp, x - m, W - 0.2, Z - 3, x + m, W + 0.05, z + 0.4, BLUE); onWall(lamp, [[x - m, z], [x + m, z]], (b, l) => fall(b, 0, l, 0.5, W, 0.5, 1)); }
    crag(shell, x1 + 4, 0, 6, Z, W * 1.2, 20);
    // the end of the fjord: the water falls down over the whole width between two rocks
    for (const q of [-1, 1]) { crag(shell, -33, q * (V + 7.4), 8, 8.6, W * (1.27 + q * 0.03), 2 + q); crag(shell, -22, q * (V + 9), 7, 6, W * (1.13 + q * 0.02), 5 + q); crag(shell, -38, q * (V + 2.8), 4, 3.4, W * (0.5 + q * 0.03), 3 + q, { peak: false }); }
    onWall(lamp, [[-36, -V], [-36, V]], (b, l) => fall(b, 0, l, 0.6, W + 0.1, 0.6, 1.1));
    const len = pick(18, 23, 28); put(shell, { at: [pick(-15, -10, -4), W, -3], turn: Math.PI }, (b) => ship(b, { len, masts: size, hull: RED, trim: GOLD, sail: WHITE, flag: RED }));
    // the harbour gate, with a red light on the left and a green one on the right, as at every harbour
    const w = pick(8, 8.6, 9.4), h = pick(8, 9.5, 11);
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h, depth: 5, pier: 1 - 5.6 / w, spring: 0.25, color: SLATE, edge: WHITE, pane: [lamp, '#ffdc8a'] });
    block(shell, -42.6, h, -w - 0.6, -36, h + 0.8, w + 0.6, WHITE); sign({ at: [-42.7, h + 2.5, 0], w: w * 1.9, h: 3.2, back: NAVY, ink: WHITE });
    for (const q of [-1, 1]) { const c = q < 0 ? '#ff4a3a' : '#35d06a', z = q * 11.5; post(shell, -42, 0, z, 1.3, h - 2, WHITE, 1); post(shell, -42, h * 0.3, z, 1.32, 1.6, c, 1.22); lamp.ball(1.2, { color: c, at: [-42, h - 1.2, z] }, 9, 6); }
    // gulls
    if (size > 2) for (let i = 0; i < 7; i++) put(shell, { at: [-30 + i * 11, 36 + (i * 5) % 9, 6 + (i * 13) % 20], turn: i }, (b) => { for (const s of [-1, 1]) { quad(b, [0, 0, 0.5], [s * 1.8, 1, 0.2], [s * 3.4, 0.3, -0.4], [0, 0, -0.5], WHITE); quad(b, [0, 0, -0.5], [s * 3.4, 0.3, -0.4], [s * 1.8, 1, 0.2], [0, 0, 0.5], WHITE); } });
  },

  landmark: {
    name: { de: 'Kieler Rathausturm', en: 'Kiel Town Hall Tower' }, at: [92, -124], turn: -0.3, scale: 0.94,
    build({ land }) {
      block(land, -30, -0.5, -18, 30, 1, 14, '#c9c2b4');
      // the town hall of pale stone with its dark roof of slate, and a wing of brick
      block(land, -28, 1, -15, 20, 12, 1, SAND); block(land, -28.5, 11.5, -15.5, 20.5, 12.4, 1.5, WHITE); hipRoof(land, [-28, -15, 20, 1], { y: 12.4, h: 9, flat: 0.6, color: SLATE });
      windows(land, [[-28, 1], [9, 1]], { n: 9, rows: 3, y: 2.2, gap: 3.2, w: 1.7, h: 2.1, color: '#3a5578' });
      // the tower: a strong shaft of brick with the clock at its top, above it a slim part with long columns of stone, a green collar and a very steep dark spire
      const R = 4.6, x = 14, z = 3, at = [x, z], T = 3.5;
      tower(land, { at, y: 1, parts: [[3, R + 0.7, SAND], [23, R, BRICK], [1.4, R + 0.7, SAND], [10, T, BRICK], [1, T + 0.6, SAND], [1.4, T, BRICK], [1.8, T + 0.7, COPPER], [0.3, T - 0.8, SPIRE]], roof: { h: 13, color: SPIRE } });
      for (const w of Object.values(wallsOf(x - T, z - T, x + T, z + T))) onWall(land, w, (b, l) => { for (const u of [0, 2, 4, 6]) block(b, u, 28.4, 0, u + 1, 38.4, 0.7, SAND); for (const u of [1.1, 3.1, 5.1]) block(b, u, 30, 0, u + 0.8, 37, 0.1, '#5c2a24'); });
      for (const w of Object.values(wallsOf(x - R, z - R, x + R, z + R))) onWall(land, w, (b, l) => { for (const y of [8, 12, 16]) for (const u of [3.4, 5.1]) block(b, u, y, 0, u + 0.8, y + 1.8, 0.1, INK); block(b, 1.6, 20.2, 0, 7.6, 26.2, 0.1, GOLD); });
      for (const [a, c, t] of [[x, z + R + 0.1, 0], [x - R - 0.1, z, -Math.PI / 2]]) clock(land, { at: [a, 23.2, c], r: 2.7, turn: t });
      put(land, { at: [-14, 0, 24] }, (b) => ship(b, { len: 26, hull: WHITE, trim: GOLD, sail: WHITE, flag: NAVY }));
    },
  },

  // Seats in stripes of black and white like the shirt, the first row is the water line. The corners belong to the boats
  stands({ tier, pick, size, rail, ribbon, niche, solid, glow }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, corner: false, color: ['#8c9ab6', '#a3b0c8'], edge: WHITE }, zebra = (u) => (Math.floor((u + 40) / 2.2) % 2 ? INK : WHITE);
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all, paint: (u, row) => (row ? zebra(u) : BLUE) });
    // a sailing boat with fans, high enough to be seen over the boards
    const L = pick(2.3, 3.2, 4.4), y = pick(1.7, 2.3, 2.9); niche([solid, glow], ([b, l], q, sit) => {
      loft(b, [[0, L, 0.9, RED], [1.1, L * 1.25, 1.5, WHITE], [1.4, L * 1.32, 1.6]], { seg: 14 }); loft(b, [[1.35, L * 1.2, 1.45, WOOD], [1.35, 0, 0]], { seg: 14 });
      const m = L * 1.9; post(b, 0, 1, -0.9, 0.12, m + 1.6, WOOD); extrude(l, [[0.25, 2.9], [L * 1.15, 2.9], [0.25, m + 2.4]], { from: -0.95, to: -0.85, color: WHITE }); extrude(l, [[-0.25, 2.9], [-L, 2.9], [-0.25, m + 1.6]], { from: -0.95, to: -0.85, color: '#d6e6f8' });
      for (let i = 0; i < pick(4, 5, 7); i++) sit((i - pick(1.5, 2, 3)) * 1.1, 1.35, 0.3);
    }, { y });
    if (size < 3) return;
    tier({ ...o, at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, paint: zebra, float: 1 });
    rail(low.d + 0.6, low.y + 3.7, WHITE, { sides, t: 0.14 }); ribbon(low.d + 0.56, low.y + 1.6, 1.2, [BLUE, BLUE, WHITE, INK, WHITE], { sides, len: 0.9 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, lamps, beams } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), pts = r.cut(C, { color: '#6f80a2' });
    for (let y = 2, i = 0; y < H; y += 2.4, i++) { r.band(y, 1.1, i % 2 ? '#5d6c8c' : '#8092b4'); r.band(y + 0.65, 0.14, '#e2ecfa', { t: 0.16 }); }
    r.mural({ from: C + pick(2.4, 3.4, 5), to: 2 * Z - C - pick(2.4, 3.4, 5), y0: low, y1: low + pick(6.6, 7.4, 9), frame: WHITE, out: 0.7 });
    for (const q of [-1, 1]) {
      const [a, e] = q < 0 ? [pts[1], pts[2]] : [pts[3], pts[4]];
      const y = pick(1.7, 2.3, 2.9), plan = [[27.2, 15.3], [X - 0.1, 15.3], [X - 0.1, Z - C], [X - C, Z - 0.1], [25.3, Z - 0.1], [25.3, 17.2]].map(([x, z]) => [x, z * q]); extrude(glow, plan, { axis: 'y', to: y, color: BLUE, edge: '#4a5674' });
      onWall(glow, q < 0 ? [plan[5], plan[0]] : [plan[0], plan[5]], (b, l) => fall(b, 0, l, 0.4, y + 0.05, 0.15, 0.3)); onWall(glow, [a, e], (b, l) => fall(b, l * 0.2, l * 0.8, y, H - 0.5, 0.4, 0.6));
      for (const [x, z] of [a, e]) crag(walls, x - 0.4, z * 0.98, pick(1.9, 2.8, 4.2), pick(1.9, 2.8, 4.2), H * 0.88, Math.round(x), { low: 0, n: 5 });
    }
    // the roof: dark rocks, and between them the water with the light of the sky, and the keel of the ship
    const xs = Array.from({ length: 12 }, (_, i) => i / 11), n = pick(3, 4, 4), strip = (w) => [-1, 1].flatMap((q) => xs.map((_, i) => { const k = q < 0 ? i : 11 - i; return [-44 + (X + 42) * k / 11, q * (w + (k % 2 ? 0.9 : -0.9))]; })), rect = [[-45, -Z], [X, -Z], [X, Z], [-45, Z]];
    for (let k = 0; k < n; k++) extrude(lamps, rect, { axis: 'y', from: H + k, to: H + k + 1, color: k % 2 ? '#4a5570' : '#39435a', edge: '#e4f4ff', holes: [strip(Z * (0.82 - k * 0.14))] });
    lamps.box(X + 45, 0.2, Z * 1.1, { color: '#8fd4ff', at: [(X - 45) / 2, H + n + 0.2, 0] });
    for (let i = 0; i < 20; i++) lamps.box(5, 0.1, 0.5, { color: WHITE, at: [-26 + (i * 13.7) % (X + 20), H + n, ((i * 5.3) % 12 - 6) * Z / 16], rot: [0, 0.3, 0] });
    loft(beams, [[0, 0, 0], [0, 7, 0.7, NAVY], [1.6, 10, 2.6, WHITE], [3, 11, 3]], { seg: 14, at: [6, H + n - 1.6, 0] });
  },

  // The fjord full of white sails, the tower in the middle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f97e4', '#ffeedd'); disk('#fff0a0', 800, 60, 28); for (const x of [120, 330, 690, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 46, q ? 14 : 21);
    disk('#4a9a4c', 180, 190, 330, 52); disk('#5fab55', 850, 190, 330, 46);
    for (let i = 0; i < 18; i++) { const x = i * 58 + 6; if (Math.abs(x - 500) < 130) continue; box(BRICK, x, 140, 38, 36); poly('#8c3b30', [[x - 5, 142], [x + 19, 116], [x + 43, 142]]); for (const q of [6, 22]) box('#fff3d6', x + q, 150, 9, 13); }
    box('#1f78c4', 0, 172, w, 84); for (let i = 0; i < 40; i++) box('#8fd0ff', (i * 181) % w, 180 + (i * 37) % 70, 34, 3);
    box(SAND, 400, 128, 224, 46); poly(SLATE, [[392, 130], [420, 100], [604, 100], [632, 130]]); for (let i = 0; i < 24; i++) box('#3a5578', 408 + (i % 12) * 18, i < 12 ? 136 : 154, 9, 12);
    box(BRICK, 492, 88, 40, 86); box(SAND, 488, 82, 48, 7); box(GOLD, 498, 92, 28, 28); disk(WHITE, 512, 106, 12); poly(INK, [[512, 98], [512, 106], [518, 110]], 3); for (const x of [503, 515]) for (const y of [126, 142]) box(INK, x, y, 6, 9);
    box(BRICK, 498, 44, 28, 38); for (let i = 0; i < 4; i++) box(SAND, 497 + i * 9, 48, 4, 36); box(COPPER, 494, 37, 36, 8); poly(SPIRE, [[500, 38], [512, 1], [524, 38]]);
    for (const [x, y, s, c] of [[90, 214, 1.1, RED], [210, 236, 1.4, NAVY], [330, 206, 1, INK], [430, 240, 1.3, RED], [610, 236, 1.4, NAVY], [710, 208, 1, RED], [820, 238, 1.4, INK], [950, 216, 1.2, NAVY]]) { poly(WHITE, [[x, y - 8], [x, y - 62 * s], [x + 30 * s, y - 8]]); poly('#dbe8f6', [[x - 4, y - 8], [x - 4, y - 50 * s], [x - 22 * s, y - 8]]); poly(c, [[x - 26 * s, y - 5], [x + 32 * s, y - 5], [x + 22 * s, y + 8 * s], [x - 18 * s, y + 8 * s]]); }
  },
};
