// Aue: the Fluegelrad-Halle. The building IS a Christmas pyramid from the Ore Mountains: round wooden floors, each smaller than the one below,
// turned columns, painted wooden figures, tall candles around the foot, and on top the wheel with twelve paddles that the warm air turns.
// The hall inside is the ground floor: two miners with lamps stand in the corners, and the wheel hangs under the roof.
// One more floor, two more candles and a larger wheel for every size. The landmark is the giant candle arch (Schwibbogen) on a snowy hill.
import { arcade, battlement, beam, block, brush, cone, copies, cutOf, disc, extrude, field, fir, gabled, hill, loft, onWall, path, post, put, quad, ringOf, road, sidesOf, spread, windows } from '../kit/parts.js';

const PI = Math.PI, PURPLE = '#7a3fc4', DEEP = '#4b2390', WHITE = '#ffffff', WOOD = '#ecc07c', OAK = '#c98a45', DARK = '#8a5426', GOLD = '#ffc93c', INK = '#2a2433', SKIN = '#f6c9a0', SNOW = '#f4f8ff', ICE = '#d3e2f6', GREEN = '#2c7a50';

// a candle with its flame, r = half width, h = height of the wax
const candle = (b, l, x, y, z, r, h, cup = DARK) => {
  loft(b, [[0, r * 1.3, r * 1.3, cup], [r * 0.5, r * 2, r * 2, cup], [r * 0.9, r * 2, r * 2, cup], [r * 0.9, r, r, WHITE], [h, r, r, WHITE], [h, 0, 0]], { seg: 9, at: [x, y, z] });
  loft(l, [[0, r * 0.3, r * 0.3, '#ff9a2e'], [r, r * 0.85, r * 0.85, GOLD], [r * 2, r * 0.55, r * 0.55, '#ffe27a'], [r * 3.6, 0, 0]], { seg: 8, at: [x, y + h + 0.1, z] });
};
// a turned column
const column = (b, x, y, z, r, h) => loft(b, [[0, 1.5, OAK], [0.1, 0.8, WOOD], [0.3, 1.3, WOOD], [0.46, 0.75, PURPLE], [0.54, 0.75, WOOD], [0.9, 1, OAK], [1, 1.6]].map(([v, q, c]) => [v * h, q * r, q * r, c]), { seg: 7, at: [x, y, z] });
// a wooden figure, 1 unit high, looks to +z: 0 = miner with two lamps, 1 = musician with a horn, 2 = handball player. all = one colour for everything
const doll = (b, l, kind, all) => {
  const c = (q) => all || q, coat = c(['#3a3452', GREEN, PURPLE][kind]);
  for (const s of [-1, 1]) {
    post(b, s * 0.085, 0, 0, 0.075, 0.3, c(WHITE)); b.box(0.13, 0.05, 0.2, { color: c(INK), at: [s * 0.085, 0.025, 0.03] });
    const up = kind > 1 && s > 0, hand = kind === 1 ? [s * 0.07, 0.72, 0.26] : [s * 0.3, up ? 1 : 0.44, 0.16];
    beam(b, [s * 0.15, 0.66, 0], hand, 0.085, coat); b.ball(0.05, { color: c(SKIN), at: hand }, 6, 4); b.ball(0.02, { color: c(INK), at: [s * 0.045, 0.86, 0.11] }, 5, 4);
    if (!kind) { b.box(0.13, 0.03, 0.13, { color: c(GOLD), at: [hand[0], 0.35, 0.16] }); l.ball(0.07, { color: GOLD, at: [hand[0], 0.27, 0.16], scale: [1, 1.2, 1] }, 7, 5); }
    if (up) b.ball(0.11, { color: GOLD, at: [hand[0], 1.1, 0.16] }, 8, 6);
  }
  loft(b, [[0.22, 0.21, 0.18, coat], [0.44, 0.145, 0.12, c(GOLD)], [0.49, 0.145, 0.12, coat], [0.66, 0.17, 0.13, coat], [0.73, 0.06, 0.06]], { seg: 10 });
  b.ball(0.125, { color: c(SKIN), at: [0, 0.83, 0] }, 9, 6);
  if (!all) path(b, [[-0.05, 0.805, 0.1], [0, 0.785, 0.118], [0.05, 0.805, 0.1]], 0.016, '#b8443c');
  if (!all) for (const y of [0.52, 0.58, 0.64]) b.box(0.035, 0.035, 0.03, { color: GOLD, at: [0, y, 0.14] });
  if (kind > 1) b.ball(0.13, { color: DARK, at: [0, 0.87, -0.025] }, 8, 5); else { post(b, 0, 0.9, 0, 0.12, 0.15, c(kind ? DARK : GREEN), 0.1, 9); cone(b, 0, 1.04, 0, 0.05, 0.16, c(WHITE), 6); }
  if (kind === 1) { b.ball(0.11, { color: GOLD, at: [0, 0.7, 0.42], scale: [1, 1, 0.5] }, 9, 6); beam(b, [0, 0.79, 0.1], [0, 0.7, 0.42], 0.045, GOLD); }
};
// the wheel with its twelve slanted paddles, lies flat, hub at the origin
const wings = (b, R, tilt = 0.6) => {
  copies(b, Array.from({ length: 12 }, (_, i) => ({ turn: i * PI / 6 })), (q) => {
    const p = (u, v, t) => [u * R, v * R * tilt + t, v * R * 0.75]; beam(q, [0, 0, 0], [R * 0.5, 0, 0], R * 0.03, DARK);
    for (const [u0, u1, m, c] of [[0.28, 0.93, 0.06, WOOD], [0.93, 1, 0.19, PURPLE]]) { const n = m + (u1 - u0) * 0.2, s = [p(u0, m, 0), p(u1, n, 0), p(u1, -n, 0), p(u0, -m, 0)]; quad(q, ...s, c); quad(q, ...s.reverse().map(([x, y, z]) => [x, y - 0.25, z]), c); }
  });
  loft(b, [[-R * 0.1, 0, 0], [-R * 0.1, R * 0.13, R * 0.13, OAK], [R * 0.05, R * 0.13, R * 0.13, PURPLE], [R * 0.16, 0, 0]], { seg: 12 });
};
const half = (r, y = 0, n = 20) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * PI) * r, y + Math.sin(i / n * PI) * r]);

export default {
  id: 'aue',
  name: { de: 'Flügelrad-Halle', en: 'Candle Wheel Hall' }, hello: { de: 'GLÜCK AUF!', en: 'GOOD LUCK!' }, colors: [PURPLE, WHITE],
  look: { out: '#6a3cae', wood: '#f0cd98', area: '#e8713f' },
  mood: { like: 'winter', top: '#3f74c8', low: '#bcd6f6', land: '#eaf0ff', mist: ['#cfdef6', 0.004, 7, 0.0007] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Winter in the Ore Mountains: woods on the hills and villages with warm windows
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#d9e6f8'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? SNOW : ICE);
    road(ground, [[-170, 0], [-40, 0]], 15, '#c9a87c'); road(ground, [[-190, -60], [-70, -74], [20, -84], [70, -70], [170, -50]], 9, '#b9d3ee');
    for (const [x, h] of [[230, 34], [60, 24], [-130, 32]]) hill(land, x, -285, { rx: 150, h, color: '#dbe6f7', cap: SNOW });
    const at = []; for (let i = 0; i < 9; i++) at.push({ at: [-176 + i * 15, 0, -104 - (i % 3) * 13], turn: rnd(-0.3, 0.3) }, { at: [146 + (i % 3) * 17, 0, -40 - i * 9], turn: rnd(-0.6, -0.2) });
    copies(land, at, (b) => gabled(b, { w: 10, h: 6, top: 7, roof: SNOW, wall: '#d9a766', beams: DARK, panes: GOLD }));
    spread(rnd, 54, [-200, -210, 280, 170], (x, z) => free(x, z, 14) && Math.hypot(x - 84, z + 124) > 50 && Math.abs(z + 72) > 14 && Math.abs(z) > 12 && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 12), (x, z) => fir(land, x, z, rnd(1.4, 2.4), GREEN, WHITE));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const rx = pick(33, 38, 43), rz = pick(23.5, 29, 34.5), cx = rx - 37, tops = pick([9.5, 19], [10.5, 20, 28.5], [12, 22.5, 31.5, 39]), less = pick(0.42, 0.29, 0.23), last = tops.length - 1;
    const at = (k, n, off = 0) => ringOf(n, { x: cx, rx: rx * k + off, rz: rz * k + off }), round = (b, rows, seg = 44) => loft(b, rows.map(([y, k, c, o = 0]) => [y, rx * k + o, rz * k + o, c]), { seg, at: [cx, 0, 0] });
    disc(ground, cx, 0, rx + 13, rz + 12, '#c9a87c'); disc(ground, cx, 0, rx + 9, rz + 9, SNOW);
    round(shell, [[0, 1, OAK, 1.6], [1, 1, WHITE, 1.6], [1, 0.9]]);
    tops.forEach((y1, k) => {
      const y0 = k ? tops[k - 1] : 1, f = 1 - k * less, h = y1 - y0 - 1.5, core = k ? 0.74 : 0.9, n = Math.round(pick(18, 20, 20) * (1 - k * 0.2));
      // the wall behind the columns with its warm windows
      round(shell, [[y0, f * core, k % 2 ? DEEP : '#d99f58'], [y1 - 1, f * core]]);
      sidesOf(at(f * core, n)).forEach((w) => windows(lamp, w, { n: 1, y: y0 + h * 0.2, w: 2.5, h: h * 0.62, round: true, off: 0.45, color: '#ffd867', frame: [shell, k % 2 ? WOOD : PURPLE] }));
      at(f * 0.95, n).forEach(([x, z]) => column(shell, x, y0, z, 0.62, h + 0.2));
      // the floor above with snow on it and a fence
      round(shell, [[y1 - 1.5, f * 0.9, OAK], [y1 - 1.5, f, WOOD], [y1 - 0.9, f, PURPLE, 0.5], [y1 - 0.3, f, WOOD, 0.5], [y1, f, WHITE, 0.7], [y1 + 0.35, f, WHITE, 0.3], [y1 + 0.35, 0]]);
      if (k === last) return;
      for (const w of sidesOf(at(f, 32, -0.3))) { battlement(shell, w, { y: y1 + 0.3, h: 1.2, w: 0.35, gap: 1.2, d: 0.35, color: WOOD }); onWall(shell, w, (b, l) => block(b, -0.1, y1 + 1.5, -0.5, l + 0.1, y1 + 1.9, 0.1, WHITE)); }
      // the figures
      const m = pick(10, 12, 13) - k * 2, s = pick(6, 6, 6.6) - k * 0.3;
      at(f - less * 0.42, m).forEach(([x, z], i) => put([shell, lamp], { at: [x, y1 + 0.3, z], turn: Math.atan2(x - cx, z * 1.5), scale: s }, ([b, l]) => doll(b, l, i % 3)));
    });
    // the roof, the axle and the wheel
    const top = tops[last], f = 1 - last * less, up = pick(25.6, 33.8, 45.6);
    round(shell, [[top + 0.3, f * 0.72, PURPLE], [top + 1.3, f * 0.72, WHITE], [up - 2, 0.03]], 24); post(shell, cx, top, 0, 0.8, up - top, DARK);
    put(shell, { at: [cx, up, 0] }, (b) => wings(b, pick(14, 17, 21)));
    // the candles around the foot
    for (const g of pick([48, 112], [25, 70, 114], [18, 50, 84, 118])) for (const q of [-1, 1]) candle(shell, lamp, cx + Math.cos(g / 180 * PI) * (rx + 5), 0, q * Math.sin(g / 180 * PI) * (rz + 4.6), pick(1.4, 1.6, 1.9), pick(8.5, 11.5, 15));
    // the gate, and the plaster beside it: ouch!
    const w = pick(9, 10.5, 12), h = pick(8.5, 9.5, 11), o = 5.6;
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h, depth: 5, pier: 1 - o / w, spring: 0.3, color: WOOD, edge: OAK, pane: [lamp, '#ffdc8a'] });
    block(shell, -42.5, h, -w - 0.6, -34, h + 0.8, w + 0.6, PURPLE); block(shell, -42.7, h + 0.8, -w - 0.8, -34, h + 1.3, w + 0.8, WHITE);
    sign({ at: [-42.8, h + 2.9, 0], w: w * 1.7, h: 3, back: PURPLE });
    const a = pick(2.52, 2.5, 2.5), s = pick(0.9, 1, 1.25);
    put(shell, { at: [cx + Math.cos(a) * (rx + 0.9), tops[0] * 0.5, Math.sin(a) * (rz + 0.9)], turn: Math.atan2(Math.cos(a) * rz, Math.sin(a) * rx), scale: s }, (b) => {
      const spin = (u, v) => [u * 0.85 - v * 0.53, u * 0.53 + v * 0.85];
      extrude(b, half(2.2, 0, 8).map(([x, y]) => spin(y + 4, -x)).concat(half(2.2, 0, 8).map(([x, y]) => spin(-y - 4, x))), { to: 0.5, color: PURPLE, edge: WHITE });
      extrude(b, [[-2, -1.7], [2, -1.7], [2, 1.7], [-2, 1.7]].map((p) => spin(...p)), { from: 0.4, to: 0.8, color: WHITE });
      for (const u of [-5, -3.6, 3.6, 5]) for (const v of [-0.9, 0.9]) b.ball(0.3, { color: WHITE, at: [...spin(u, v), 0.5] }, 6, 4);
    });
  },

  landmark: {
    name: { de: 'Großer Schwibbogen', en: 'Giant candle arch' }, at: ({ pick }) => pick([60, -142], [86, -126], [86, -126]), turn: -0.25, scale: 1.12,
    build({ land, glow, rnd }) { // it looks to +z, like everything in a landmark
      loft(land, [[-0.5, 48, 40, '#dbe6f7'], [5, 38, 26, SNOW], [10, 30, 11, WHITE], [10, 0, 0]], { seg: 24 });
      put([land, glow], { at: [0, 10, 0] }, ([b, l]) => {
        block(b, -28, 0, -2.5, 28, 2.4, 2.5, INK); extrude(b, [...half(26, 2), ...half(22.6, 2).reverse()], { from: -1.6, to: 1.6, color: INK });
        extrude(l, half(23, 2), { from: -0.4, to: 0.4, color: '#ffcf57' });
        for (let i = 0; i < 7; i++) { const a = (i * 25 + 15) / 180 * PI; candle(b, l, Math.cos(a) * 26, 1.4 + Math.sin(a) * 26, 0, 1.05, 6, INK); }
        // cut out of black wood: a house and firs between two miners
        const cut = (p) => extrude(b, p, { from: 0.3, to: 1.4, color: INK });
        cut([[-4.6, 2], [4.6, 2], [4.6, 8.5], [6, 8.5], [0, 16], [-6, 8.5], [-4.6, 8.5]]); for (const x of [-2.2, 2.2]) for (const y of [3.6, 6.6]) block(l, x - 1, y, 1, x + 1, y + 1.9, 1.5, '#ffe27a'); block(l, -0.9, 10.2, 1, 0.9, 12, 1.5, '#ffe27a');
        for (const s of [-1, 1]) { put([b, l], { at: [s * 11.4, 2, 1.2], scale: [14, 12, 7] }, ([q, g]) => doll(q, g, 0, INK)); cut([[s * 15.6, 2], [s * 21, 2], [s * 19.4, 5.5], [s * 20, 5.5], [s * 18.3, 10.5], [s * 16.6, 5.5], [s * 17.2, 5.5]]); }
      });
      spread(rnd, 34, [-46, -38, 46, 38], (x, z) => { const d = Math.hypot(x / 48, z / 40); return d > 0.66 && d < 0.98 && (Math.abs(x) > 26 || z < 0); }, (x, z) => fir(land, x, z, rnd(1, 1.6), GREEN, WHITE, (1 - Math.hypot(x / 48, z / 40)) * 18));
    },
  },

  // Steps of pale wood with a turned fence, seats in halves of purple and white like the shirt. The corners belong to the miners
  stands({ tier, pick, size, rail, along, ribbon, solid, free }) {
    const sides = ['left', 'right'], paint = (u, row, side) => ((side === 'far' ? u : u - 4.5) < 0 === (side !== 'right') ? PURPLE : WHITE), color = ['#d9a763', '#e6b97a'], o = { run: 1, paint, color, edge: '#fff4dc', corner: false };
    const fence = (d, y, where) => { for (const u of [[-16, -9.3], [-7.7, 4.7], [6.3, 18.7], [20.3, 25]]) rail(d, y + 0.75, WHITE, { sides, t: 0.16, u: { left: u, right: u } }); if (where === 'all') rail(d, y + 0.75, WHITE, { sides: 'far', t: 0.16 }); along(d, 0.9, (u, side, [x, v, z]) => free(u, side) && solid.box(0.16, 0.75, 0.16, { color: PURPLE, at: [x, v, z] }), { y: y + 0.37, sides: where }); };
    const all = size > 1 ? 'all' : sides, low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); fence(0.05, 0.6, all);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    fence(d + 0.05, y, sides); ribbon(d - 0.14, y - 0.9, 0.8, [GOLD, GOLD, PURPLE, WHITE, PURPLE], { sides, len: 0.9 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps, size } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), pts = [[-45, -Z], [X - C, -Z], [X, C - Z], [X, Z - C], [X - C, Z], [-45, Z]];
    r.round(pts, { color: '#dca866' }); r.band(H - 0.9, 1.8, PURPLE); r.band(H - 2, 0.3, WHITE);
    r.mural({ from: pick(6, 8.8, 13.8), to: 2 * Z - pick(6, 8.8, 13.8), y0: low, y1: low + pick(6.6, 7.4, 9), frame: PURPLE });
    // the miners in front of a bright arch, like the one on the hill
    for (const i of [1, 3]) {
      const s = i - 2; arcade(walls, [pts[i], pts[i + 1]], { n: 1, h: H - 1, depth: 0.7, pier: 0.24, spring: 0.55, color: PURPLE, edge: WHITE, pane: [glow, '#ffcf57'] });
      const m = pick(2.2, 3.3, 5), x = 25.1 + m, z = 15.1 + m, q = pick(2.1, 2.8, 3.4); loft(walls, [[0, q, q, OAK], [0.9, q, q, WHITE], [1.2, q, q, WOOD], [1.2, 0, 0]], { seg: 14, at: [x, 0, s * z] });
      put([walls, glow], { at: [x, 1.2, s * z], turn: -PI / 2 - s * PI / 4, scale: pick(7.6, 7.4, 6.8) }, ([b, l]) => doll(b, l, 0));
    }
    // columns, windows and candles on the long walls
    for (const s of ['left', 'right']) onWall([walls, glow], r.wallOf[s], ([b, g], l) => { for (let k = 0; k < 7; k++) { const t = pick(8, 9.5, 14) + k * 7, q = s === 'left' ? -1 : 1, x = q < 0 ? l - t : t; column(b, x, 0, 0.6, 0.6, H - 2); candle(b, g, x + q * 3.5, H - 9, 0.9, 0.45, 2.6); beam(b, [x + q * 3.5, H - 10, 0], [x + q * 3.5, H - 9, 0.9], 0.3, DARK); } });
    // the wheel from below
    put(beams, { at: [4, H + 1.6, 0] }, (b) => wings(b, Z * 0.95, 0.3));
    copies(lamps, Array.from({ length: 12 }, (_, i) => ({ at: [4, H + 1.2, 0], turn: (i + 0.5) * PI / 6 })), (b) => b.box(Z * 0.55, 0.15, 0.5, { color: '#ffe9b0', at: [Z * 0.62, 0, 0] }));
    r.ring({ rx: Z * 0.25, y: H + 0.9, color: '#fff0c0' }); r.ceiling(DEEP, H + 5); r.round(pts, { color: '#5b2fa8', y: H, h: 5 });
  },

  // A village in the snow, lit windows, the arch in the middle
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#27307e', '#c58fd8'); for (let i = 0; i < 50; i++) disk('#fff3c0', (i * 173) % w, (i * 47) % 120, 1.5 + i % 2); disk('#fff3c0', 890, 48, 24);
    disk('#a9b8ec', 180, 250, 330, 100); disk('#a9b8ec', 860, 250, 340, 90); disk(SNOW, 512, 290, 720, 90);
    const tree = (x, y, s) => { for (let i = 0; i < 3; i++) poly(i > 1 ? WHITE : '#1f6a4c', [[x - s * (1 - i * 0.25), y - i * s * 0.7], [x + s * (1 - i * 0.25), y - i * s * 0.7], [x, y - s * (1.2 + i * 0.7)]]); };
    for (let i = 0; i < 26; i++) { const x = (i * 197) % w; if (Math.abs(x - 512) > 170) tree(x, 190 + (i % 3) * 8, 13 + i % 4 * 2); }
    for (const [x, y, s] of [[70, 226, 1], [190, 236, 1.2], [300, 224, 0.9], [735, 226, 1], [850, 236, 1.2], [965, 226, 1]]) {
      box('#c98a45', x - 34 * s, y - 42 * s, 68 * s, 42 * s); poly(WHITE, [[x - 44 * s, y - 38 * s], [x, y - 82 * s], [x + 44 * s, y - 38 * s]]); for (const q of [-20, 0, 20]) box('#ffd94f', x + q * s - 6 * s, y - 30 * s, 12 * s, 16 * s);
    }
    disk(INK, 512, 214, 150, 150); disk('#ffcf57', 512, 214, 128, 128); disk(SNOW, 512, 282, 320, 68);
    for (let i = 0; i < 7; i++) { const a = (i * 25 + 15) / 180 * PI, x = 512 + Math.cos(a) * 150, y = 214 - Math.sin(a) * 150; box(WHITE, x - 5, y - 26, 10, 26); disk(GOLD, x, y - 36, 6, 11); }
    box(INK, 350, 206, 324, 14); box(INK, 484, 150, 56, 60); poly(INK, [[474, 152], [512, 112], [550, 152]]); for (const x of [492, 520]) for (const y of [160, 182]) box('#ffe27a', x, y, 12, 12);
    for (const q of [-1, 1]) { const x = 512 + q * 70; poly(INK, [[x - 18, 192], [x - 12, 150], [x + 12, 150], [x + 18, 192]]); for (const d of [-7, 7]) box(INK, x + d - 5, 188, 10, 20); disk(INK, x, 140, 11); box(INK, x - 11, 118, 22, 18); poly(INK, [[x - 26, 176], [x, 154], [x + 26, 176]], 7); tree(512 + q * 106, 206, 15); }
  },
};
