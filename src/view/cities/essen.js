// Essen: the Mittagspause. The building IS the lunch pail of a giant miner: an oval can of shiny red enamel with black rims, one to three parts on top of each other,
// held by steel clips, with a wire handle and a wooden grip over the whole roof. The lid is lifted at the front: one sees hot soup with carrots and a sausage, and steam comes out.
// It stands on a checked cloth, the way of the fans is a spoon. Inside one sits in the same pail: soup on the walls, the lid with its steam holes above.
// One more part for every size. The landmark is the winding tower of a coal mine, a simple old form that copies no real one.
import { arcade, arcOf, beam, block, blob, brush, copies, disc, extrude, field, gabled, gableRoof, hill, lattice, loft, path, post, put, ringOf, road, smoke, spread, tree, tube, wheel, windows } from '../kit/parts.js';

const { PI, cos, sin, abs, sign } = Math, RED = '#dc2a35', SHINE = '#ff8a86', BLACK = '#24222b', STEEL = '#b9c4d2', IRON = '#7f8b9c', WOOD = '#b06f3c', CREAM = '#fff3dc', WHITE = '#ffffff';
const SOUP = '#ff9f2e', GLOW = '#ffd978', CARROT = '#ff6f1e', PEA = '#58b83c', BRICK = '#a8543f', FRAME = '#2c4650', SLATE = '#4c4a58';

// a flat round thing that looks to +z: window, slice of carrot, rivet
const coin = (b, r, color, at = [0, 0, 0], d = 0.3, n = 14) => extrude(b, ringOf(n, { x: at[0], z: at[1], rx: r }), { from: at[2], to: at[2] + d, color });
// a flat outline that lies
const slab = (b, pts, from, to, color, edge = color, holes = []) => extrude(b, pts, { axis: 'y', from, to, color, edge, holes });
// an enamel pot, r wide and h high, with a black rim
const pot = (b, r, h, color = RED) => loft(b, [[0, r * 0.9, r * 0.9, BLACK], [h * 0.07, r * 0.97, r * 0.97, color], [h * 0.55, r, r, CREAM], [h * 0.68, r, r, color], [h * 0.92, r * 0.97, r * 0.97, BLACK], [h * 0.92, r * 1.06, r * 1.06, BLACK], [h, r * 1.06, r * 1.06, BLACK], [h, r * 0.92, r * 0.92, BLACK], [h * 0.9, r * 0.92, r * 0.92]], { seg: 22 });
// what swims in the soup: slices of carrot and peas around the middle
const food = (b, r, y, n, s) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * (0.35 + (i % 3) * 0.25), at = [cos(a) * q, y, sin(a) * q]; if (i % 2) b.ball(s * 0.6, { color: PEA, at }, 7, 5); else put(b, { at, rot: [-1.2, 0, 0.2] }, (c) => coin(c, s, CARROT, [0, 0, 0], s * 0.3, 10)); } };

export default {
  id: 'essen',
  name: { de: 'Mittagspause', en: 'The Lunch Break' }, hello: { de: 'MAHLZEIT!', en: 'LUNCHTIME!' }, colors: [RED, BLACK],
  look: { out: '#64748c', wood: '#f4dcb0', area: '#dd4a38' },
  mood: { like: 'dusk', low: '#ffb890', mist: ['#f0b0a0', 0.003, 7, 0.0006] }, light: 'warm', floor: 'soft',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The green Ruhr area: the river, old spoil heaps with woods, rows of miners' houses. And a sandwich for the giant
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#7fb45e'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#8fc26a' : '#6ea654');
    road(ground, [[-240, -120], [-90, -84], [20, -92], [60, -70], [150, -60], [300, -100]], 15, '#4a90d0');
    for (const [x, h] of [[240, 40], [40, 26], [-130, 36]]) hill(land, x, -315, { rx: 140, h, color: '#5d8f58', cap: '#77a865', flat: 0.3 });
    const at = []; for (let i = 0; i < 9; i++) at.push({ at: [-170 + i * 12, 0, -112 - (i % 2) * 24], turn: 0.1 }, { at: [150 + (i % 2) * 24, 0, 40 - i * 11], turn: -0.5 });
    copies(land, at, (b) => { gabled(b, { w: 10, h: 6, top: 5, wall: BRICK, roof: SLATE, panes: GLOW }); });
    put(land, { at: [22, 0, 66], turn: 0.25 }, (b) => [[CREAM, 1.13, 0.2], [WOOD, 1, 2], [PEA, 1.07, 2.6], [GLOW, 1.02, 3.4], [SHINE, 1.05, 4.2], [WOOD, 1, 6.2]].reduce((y, [c, q, to]) => { slab(b, ringOf(32, { rx: 15 * q, rz: 9.5 * q, e: 3 }), y, to, c === WOOD ? '#f2d3a0' : c, c); return to; }, 0));
    spread(rnd, 50, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 100, z + 138) > 50 && !(z > 40 && x < 50 && z < 96) && abs(z + 84) > 22 && at.every((h) => Math.hypot(x - h.at[0], z - h.at[2]) > 12), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#5f9a56', '#4b8a4e']));
  },

  house({ ground, shell, lamp, pick, size, sign: board }) {
    const rx = pick(33, 38.5, 44), rz = pick(23.5, 29, 35.5), cx = rx - 37, e = 2.5, tops = pick([12], [10.5, 19.5], [10.5, 19, 27]), top = tops[size - 1], both = [shell, lamp];
    // the checked cloth and the spoon
    const N = pick(6, 7, 8); for (let i = -N; i <= N; i++) for (let k = -N + 1; k < N; k++) field(ground, cx + i * 7 - 3.5, k * 7 - 3.5, cx + i * 7 + 3.5, k * 7 + 3.5, (i + k) % 2 ? CREAM : '#e2535a');
    for (const [m, c] of [[1, IRON], [0, '#d5dde8']]) { road(ground, [[-170, 0], [-66, 0]], 11 + m * 2, c); disc(ground, -62, 0, 23 + m, 13 + m, c); } disc(ground, -61, 0, 18, 9.5, '#b3bfce');
    // something on the wall: a = angle, PI / 2 = the long side, PI = the front
    const on = (a, y, off, fn) => { const c = cos(a), s = sin(a), f = (v) => sign(v) * abs(v) ** (2 / e), n = (v) => sign(v) * abs(v) ** (2 - 2 / e); put(both, { at: [cx + f(c) * (rx + off), y, f(s) * (rz + off)], turn: Math.atan2(n(c) / rx, n(s) / rz) }, fn); };
    const body = (rows, o) => loft(shell, rows.map(([y, m, c]) => [y, rx + m, rz + m, c]), { seg: 64, e, at: [cx, 0, 0], ...o });
    tops.forEach((y1, k) => {
      const y0 = k ? tops[k - 1] : 0, h = y1 - y0, mid = (y0 + y1) / 2 + 0.2;
      body([[y0, 0.1, BLACK], [y0 + 1.1, 0.1, BLACK], [y0 + 1.1, -0.9, RED], [y0 + h * 0.35, -0.3, RED], [y0 + h * 0.7, -0.3, RED], [y1 - 1, -0.9, STEEL], [y1 - 0.9, 0.2, BLACK], [y1, 0.2, BLACK], [y1, -4]]);
      for (const [a, w] of [[2.28, 0.1], [2.45, 0.03], [0.5, 0.06]]) body([[y0 + 1.9, -0.65, SHINE], [y0 + h * 0.35, -0.15, SHINE], [y0 + h * 0.7, -0.15, SHINE], [y1 - 1.7, -0.6]], { from: a, to: a + w, seg: 3 });
      // round windows
      const n = pick(22, 24, 26); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI * 2, d = abs(a - PI / 2); if (abs(a - PI) > (k ? 0.1 : 0.42) && (k !== size >> 1 || d > 0.36) && abs(a - 2.38) > 0.14) on(a, mid, -0.5, ([b, l]) => { coin(b, 1.75, BLACK); coin(l, 1.3, GLOW, [0, 0, 0.3], 0.1); }); }
      // steel clips hold the parts together
      for (const a of [0.95, 2.1, -0.95, -2.1]) on(a, y1, 0.2, ([b]) => { block(b, -1.5, -2.8, -1, 1.5, 1.9, 0.6, STEEL); path(b, [[-0.9, 1.2, 0.8], [-0.9, -3.6, 1.5], [0.9, -3.6, 1.5], [0.9, 1.2, 0.8]], 0.4, IRON); });
    });
    // hammer and pick, the old sign of the miners
    on(PI / 2, pick(6.3, 15.2, 14.2), 0, ([b]) => { for (const s of [-1, 1]) put(b, { rot: [0, 0, s * 0.8], scale: pick(0.95, 0.9, 0.85) }, (c) => { block(c, -0.45, -4.6, s * 0.1, 0.45, 3.4, 0.5 + s * 0.1, WHITE); extrude(c, s > 0 ? [[-2.2, 2.3], [2.2, 2.3], [2.2, 4.3], [-2.2, 4.3]] : [[-2.2, 2.3], [1, 2.3], [2.9, 3.3], [1, 4.3], [-2.2, 4.3]], { from: 0, to: 0.8, color: WHITE }); }); });
    // the soup, and the lid that is lifted at the front
    const t = pick(0.055, 0.058, 0.06), up = rx * sin(t), dome = pick(4, 4.6, 5), r = (b, rows) => loft(b, rows.map(([y, m, c]) => [y, rx * m, rz * m, c]), { seg: 48, e });
    loft(lamp, [[top + 0.5, rx - 0.9, rz - 0.9, SOUP], [top + 0.7, rx - 4, rz - 4]], { seg: 48, e, at: [cx, 0, 0] });
    for (let i = 0; i < 13; i++) { const a = PI + (i - 6) * 0.13; on(a, top + 0.9, -1.6, ([b]) => (i % 2 ? b.ball(1, { color: PEA, at: [0, 0, 0] }, 8, 6) : coin(b, 1.7, CARROT, [0, 0.3, 0], 0.6))); }
    on(2.5, top, 0, ([b]) => tube(b, [[2, 1.4, -6], [1, 1.6, -1], [-0.4, 1, 2], [-1.4, -1.2, 3.6]], [1.3, 1.35, 1.35, 1], '#9c4326', { seg: 10, tip: 0.6 }));
    put(both, { at: [cx, top + up, 0], rot: [0, 0, -t] }, ([b, l]) => {
      r(l, [[-2 * up, 0.87, GLOW], [0.3, 0.87]]);
      r(b, [[0, 0.86, BLACK], [0, 1.02, BLACK], [1.3, 1.02, BLACK], [1.3, 0.96, RED], [dome * 0.6, 0.86, RED], [dome * 1.15, 0.3, RED], [dome * 1.2, 0]]);
      loft(b, [[1.5, rx * 0.955, rz * 0.955, SHINE], [dome * 0.6 + 0.15, rx * 0.862, rz * 0.862]], { seg: 6, e, from: 1.95, to: 2.5 });
      if (size < 3) { post(b, 0, dome, 0, 1.6, 2.4, STEEL, 1.3, 12); blob(b, [0, dome + 3.3, 0], [3.4, 1.7, 3.4], BLACK); return; }
      // the lamp of a miner
      loft(b, [[5.6, 4, 4, STEEL], [8, 3.6, 3.6, BLACK], [8.3, 3.6, 3.6]], { seg: 16 }); loft(l, [[8.2, 2.7, 2.7, '#fff0a8'], [12, 2.7, 2.7]], { seg: 14 }); loft(b, [[12, 3.5, 3.5, BLACK], [12.6, 3.5, 3.5, STEEL], [14.6, 1.6, 1.6, STEEL], [15, 0, 0]], { seg: 16 });
      for (let i = 0; i < 6; i++) post(b, cos(i * PI / 3) * 3.1, 8, sin(i * PI / 3) * 3.1, 0.25, 4.2, STEEL);
    });
    for (const z of [-5, 12]) smoke(shell, -35, top + up + 1, z, { h: pick(8, 9, 11), r: 3.2, drift: -5, n: 7 });
    // the handle
    const y = top - pick(1.6, 2.4, 3), arc = arcOf([-37.6, y, 0], [rx * 2 - 36.4, y, 0], pick(14.5, 18.5, 23.2), 20), w = pick(0.75, 0.85, 1);
    tube(shell, arc, w, STEEL); tube(shell, arc.slice(8, 13), w * 1.9, WOOD, { seg: 10 });
    for (const a of [0, PI]) on(a, y, 0, ([b]) => { coin(b, 2.2, STEEL, [0, 0, -0.6], 1.2); coin(b, 1, IRON, [0, 0, 0.6], 0.9, 10); });
    // the door
    const d = pick(8.5, 10, 11.5), g = pick(7.4, 8.4, 9.6), o = 5.6;
    arcade(shell, [[-36.5, -d], [-36.5, d]], { n: 1, h: g, depth: 5, pier: 1 - o / d, spring: 0.2, color: CREAM, edge: BLACK, pane: [lamp, GLOW] });
    block(shell, -42, g, -d - 0.5, -33, g + 0.7, d + 0.5, BLACK); board({ at: [-41.9, g + pick(1.9, 2.2, 2.5), 0], w: d * 1.75, h: pick(2.4, 2.9, 3.4), back: BLACK });
    if (size < 3) return;
    // a spoon and a fork as masts
    for (const s of [-1, 1]) put(shell, { at: [-45, 0, s * 16], turn: -PI / 2 }, (b) => {
      loft(b, [[0, 2, 2, BLACK], [1, 2, 2, BLACK], [1, 0, 0]], { seg: 12 }); tube(b, [[0, 1, 0], [0, 9, 0], [0, 19, 0]], [0.9, 0.6, 0.8], STEEL);
      if (s < 0) { blob(b, [0, 23.5, 0], [3.4, 5.2, 1], STEEL); blob(b, [0, 23.7, 0.5], [2.6, 4.3, 0.8], IRON); } else { blob(b, [0, 21.5, 0], [3.1, 3, 0.7], STEEL, { e: 3 }); for (const u of [-2.5, -0.85, 0.85, 2.5]) tube(b, [[u, 23, 0], [u, 27.5, 0]], 0.5, STEEL, { tip: 1.2 }); }
    });
  },

  landmark: {
    name: { de: 'Förderturm', en: 'Winding tower of a coal mine' }, at: [88, -140], turn: -0.4,
    build({ land, glow }) {
      // the brick hall at its foot and the house of the winding engine
      for (const [x0, x1, z, h] of [[-19, 9, 9, 10], [36, 52, 7, 8]]) {
        block(land, x0, 0, -z, x1, h, z, BRICK); gableRoof(land, [x0, -z, x1, z], { y: h, h: 4.5, color: SLATE, ends: BRICK });
        for (const [p, q, n] of [[[x0, z], [x1, z], (x1 - x0) / 5 | 0], [[x0, -z], [x0, z], 3]]) windows(glow, [p, q], { n, y: 2, w: 2.6, h: 5.4, round: true, color: GLOW, frame: [land, CREAM] });
      }
      lattice(land, { at: [0, 0], h: 40, w: 5.5, top: 5, n: 6, t: 1.1, color: FRAME });
      for (const z of [-1, 1]) { beam(land, [4, 40, z * 5], [31, 0, z * 9], 2, FRAME); coin(land, 1, FRAME, [0, 46, z * 4 - 1.5], 3, 8); for (const x of [-5.5, 5.5]) beam(land, [x, 41, z * 6.6], [0, 46, z * 6.6], 0.9, FRAME); }
      for (let i = 0; i < 5; i++) { const p = (k, s) => [4 + 5.4 * k, 40 - 8 * k, s * (5 + 0.8 * k)], s = i % 2 * 2 - 1; beam(land, p(i, s), p(i + 1, -s), 0.7, FRAME); beam(land, p(i + 0.5, -1), p(i + 0.5, 1), 0.8, FRAME); }
      for (const y of [25, 40]) block(land, -7.5, y, -8, 7.5, y + 1, 8, '#3d5d68');
      for (const z of [-4, 4]) { put(land, { at: [0, 46, z] }, (b) => wheel(b, { r: 8.2, t: 1.3, color: '#22323c', hub: RED })); beam(land, [3, 53.6, z], [44, 9, z * 0.7], 0.35, BLACK); }
    },
  },

  // Blocks of black and red seats, a checked cloth over the front edge. The corners belong to the dishes
  stands({ tier, pick, size, front, ribbon, niche, solid, glow }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#8c8290', '#9a909c'], edge: CREAM, corner: false, paint: (u, row, side) => (Math.floor((u + (side === 'far' ? 2.1 : 1.5)) / 4.2) % 2 ? BLACK : RED) };
    const cloth = (d, y, where, gaps) => { for (const k of [0, 1]) front(d, y + k * 0.42, y + k * 0.42 + 0.42, (i) => ((i + k) % 2 ? RED : WHITE), { sides: where, len: 0.84, gaps, w: 0.1 }); };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); cloth(-0.07, 0.5, all, true);
    niche([solid, glow], ([b, l], q) => {
      if (q > 0) { pot(b, 3, 5.4); loft(l, [[4.9, 2.8, 2.8, SOUP], [5, 0, 0]], { seg: 16 }); food(b, 2.8, 5.1, 7, 0.6); b.box(8, 0.5, 1.2, { color: BLACK, at: [0, 4.2, 0] }); tube(b, [[1.2, 4.6, 0.6], [2.4, 8, -0.4], [2.2, 8.7, 0]], 0.2, STEEL); } else {
        for (let i = 0; i < 6; i++) loft(b, [[0, 1.7, 1.7, WHITE], [0.55, 3, 3, i % 2 ? RED : BLACK], [0.72, 3, 3, WHITE], [0.6, 2, 2]], { seg: 20, at: [0, i * 0.6, 0] });
        put([b, l], { at: [0, 3.5, 0] }, ([c, g]) => { loft(c, [[0, 1.1, 1.1, WHITE], [1, 2.1, 2.1, WHITE], [2, 2.5, 2.5, RED], [2.2, 2.5, 2.5, RED], [2.2, 2.2, 2.2]], { seg: 20 }); loft(g, [[2.05, 2.3, 2.3, SOUP], [2.1, 0, 0]], { seg: 16 }); food(c, 2.2, 2.2, 6, 0.5); });
      }
      smoke(l, 0, 5.8, -0.5, { h: 4, r: 0.8, drift: 0.8, n: 4 });
    }, { scale: pick(0.72, 1, 1.25) });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); cloth(d - 0.15, y, sides);
    ribbon(d - 0.14, y - 0.9, 0.5, [SOUP, GLOW], { sides, len: 2 });
  },

  // The pail from the inside: soup up to the line, cream enamel above it, a red and a black rim, and the lid with round steam holes that shine
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(5, 8, 13), L = pick(6.5, 8.6, 11.5), low = pick(1.2, 4.9, 5);
    const plan = (m) => { const a = [0, 1, 2, 3, 4, 5].map((i) => i * PI / 10).map((t) => [X - C + sin(t) * C - m, C - Z - cos(t) * C + m]); return [[-45, m - Z], ...a, ...a.map(([x, z]) => [x, -z]).reverse(), [-45, Z - m]]; };
    for (const [m, c, y, h] of [[0, CREAM, 0, H], [0.08, SOUP, 0, L], [0.16, GLOW, L - 0.5, 0.5], [0.1, RED, H - 3, 2], [0.2, BLACK, H - 1, 1]]) r.round(plan(m), { color: c, y, h });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let i = 0; i < 16; i++) { const u = C + 1 + i * 2.6, x = s === 'left' ? l - u : u; coin(b, i % 2 ? 0.7 : 1.15, i % 2 ? PEA : CARROT, [x, L - 1.6 - (i * 7 % 5) * 0.35, 0.1], 0.2, 10); } });
    r.mural({ from: C + 0.6, to: 2 * Z - C - 0.6, y0: low, y1: low + pick(6.6, 7.4, 9), frame: BLACK, out: 0.7 });
    // the lid
    const cx = (X - 45) / 2, ring = (k) => ringOf(28, { x: cx, rx: (X + 45) / 2 - 1 - k * 5, rz: Z - 1 - k * pick(4, 4.4, 5), e: 2.6 });
    for (let k = 0; k < 4; k++) {
      const y = H + k * 0.9; slab(beams, k ? ring(k) : plan(-0.1), y, y + 0.9, k % 2 ? CREAM : RED, BLACK, [ring(k + 1)]);
      if (k % 2) ring(k + 0.5).forEach(([x, z]) => { if (x > -30) slab(lamps, ringOf(9, { x, z, rx: 1.2 }), y - 0.12, y - 0.02, '#fff3c4'); });
    }
    r.ceiling(RED, H + 3.6);
  },

  // A long table with a checked cloth, people who eat together, and the winding tower behind them in the evening light
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#ff8f78', '#ffe2a8'); disk('#fff3c0', 760, 82, 34); disk('#7f9a72', 120, 210, 300, 80); disk('#7f9a72', 900, 210, 300, 70); box('#5d8f58', 0, 165, w, 90);
    for (const x of [30, 120, 210, 730, 820, 910]) { box(BRICK, x, 126, 70, 50); poly(SLATE, [[x - 7, 128], [x + 35, 92], [x + 77, 128]]); for (const q of [10, 42]) box(GLOW, x + q, 138, 18, 20); }
    box(BRICK, 400, 128, 120, 50); poly(SLATE, [[392, 130], [412, 108], [508, 108], [528, 130]]);
    for (const [x, to, l] of [[484, 474, 8], [530, 540, 8], [530, 640, 11]]) poly(FRAME, [[x, 48], [to, 170]], l); for (let i = 0; i < 4; i++) { const y = 54 + i * 28; poly(FRAME, [[484, y], [532, y + 28]], 4); poly(FRAME, [[532, y], [482, y + 28]], 4); } box(FRAME, 470, 46, 74, 8);
    for (const x of [486, 530]) { disk(FRAME, x, 32, 29); disk('#ffa484', x, 32, 23); for (let i = 0; i < 4; i++) { const u = cos(i * PI / 4) * 25, v = sin(i * PI / 4) * 25; poly(FRAME, [[x - u, 32 - v], [x + u, 32 + v]], 4); } disk(RED, x, 32, 6); }
    for (let i = 0; i < 13; i++) { const x = 40 + i * 79, skin = ['#f6c9a0', '#8a5a3c', '#e0a878'][i % 3]; disk([RED, '#3f6fc0', '#f0c040', PEA][i % 4], x, 214, 29, 34); disk(skin, x, 166, 18); if (i % 2) { disk(i % 4 > 1 ? WHITE : '#ffd23f', x, 158, 20, 14); disk(GLOW, x, 150, 5); } else disk(['#4a2d20', '#c98a3a', BLACK][i % 3], x, 156, 18, 11); for (const q of [-6, 6]) disk(BLACK, x + q, 168, 2.5); poly(BLACK, [[x - 5, 175], [x, 178], [x + 5, 175]], 2.5); }
    for (let i = 0; i < 64; i++) for (const k of [0, 1, 2]) box((i + k) % 2 ? RED : WHITE, i * 16, 210 + k * 16, 16, 16);
    for (let i = 0; i < 12; i++) { const x = 80 + i * 79; if (i % 2) { disk(WHITE, x, 211, 24, 7); disk(SOUP, x, 209, 17, 4); } else { box(RED, x - 15, 186, 30, 28); box(BLACK, x - 17, 184, 34, 6); } }
  },
};
