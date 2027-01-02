// Goeppingen: the Zwillingslok-Arena. A town of model trains, and a club of twins: the stadium is two toy engines, exactly the same, side by side.
// Everything left of the door is there again on the right. Two tank engines, then two longer ones with signals, then two express engines with tenders and a signal box.
// Behind them stands the Hohenstaufen, the lonely cone with the ruin on its flat top.
import { arch, arcOf, block, brush, clock, copies, disc, dome, extrude, field, flagpole, gabled, gableRoof, hill, hipRoof, loft, post, put, road, smoke, spread, tree, tube, vaultRoof, wheel, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#109463', DEEP = '#0a5f42', WHITE = '#ffffff', BLACK = '#2b3038', BRASS = '#f0b93a', RED = '#d93636', STEEL = '#dfe6ee', LIT = '#ffe9a0', GLASS = '#2c6ea4';
const LAWN = '#8cca62', WOOD = '#3f8a48', WOOD2 = '#56a04e', STONE = '#c9a877', SHADE = '#8f7050', CREAM = '#eef6ee', ROOF = '#bd4f3a', BOTH = [-1, 1];

// The front of an engine with the radius R, it looks to +z: a round door with two lamps for eyes and a handle that smiles. Outside and in the corners of the hall
const front = (b, l, R) => {
  const disk = (q, x, y, z, r, c, seg = 24) => tube(q, [[x * R, y * R, (-0.5 - z) * R], [x * R, y * R, z * R]], r * R, c, { seg });
  disk(b, 0, 0, 0, 1.04, BLACK); disk(b, 0, 0, 0.05, 0.9, BRASS); disk(b, 0, 0, 0.1, 0.82, GREEN);
  for (const s of BOTH) {
    disk(b, s * 0.35, 0.24, 0.26, 0.29, BRASS, 16); disk(l, s * 0.35, 0.24, 0.28, 0.235, '#fffbe6', 16); disk(b, s * 0.31, 0.22, 0.31, 0.13, BLACK, 12); disk(l, s * 0.31 + 0.05, 0.28, 0.33, 0.04, WHITE, 7);
    b.ball(R * 0.1, { color: RED, at: [s * 0.58 * R, -0.16 * R, 0.1 * R], scale: [1, 1, 0.4] }, 10, 6);
  }
  tube(b, arcOf([-0.42 * R, -0.24 * R, 0.13 * R], [0.42 * R, -0.24 * R, 0.13 * R], -0.34 * R, 8), 0.05 * R, BRASS); b.ball(R * 0.09, { color: BRASS, at: [0, -0.05 * R, 0.14 * R] }, 10, 6);
};
// The red beam in front with its two buffers. y = its middle
const buffers = (b, R, y, z) => { block(b, -R, y - R * 0.17, z - 1, R, y + R * 0.17, z + R * 0.06, RED); for (const s of BOTH) tube(b, [[s * R * 0.66, y, z], [s * R * 0.66, y, z + R * 0.2], [s * R * 0.66, y, z + R * 0.21], [s * R * 0.66, y, z + R * 0.28]], [R * 0.07, R * 0.07, R * 0.17, R * 0.17], [STEEL, STEEL, BLACK], { seg: 14 }); };
// Red wheels in a row at the places xs, with the rod that joins them
const wheels = (b, xs, r) => { for (const x of xs) put(b, { at: [x, r, 0] }, (q) => wheel(q, { r: r * 0.93, n: 8, t: r * 0.17, color: RED, hub: BRASS })); block(b, Math.min(...xs) - r * 0.2, r * 0.52, r * 0.12, Math.max(...xs) + r * 0.2, r * 0.76, r * 0.24, STEEL); };

export default {
  id: 'goeppingen',
  name: { de: 'Zwillingslok-Arena', en: 'Twin Train Arena' }, hello: { de: 'HALLO! HALLO!', en: 'HELLO! HELLO!' }, colors: [GREEN, WHITE],
  look: { out: '#13805a', wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'spring', top: '#2f7cd8', low: '#c4e4fb', mist: ['#dcecf8', 0.003, 6, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13, 14, 17) }),

  // Spring below the Swabian Alb: meadows, yellow fields, apple trees in blossom, and the twin of every tree and house on the other side
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), ['#9ad46e', '#7cbc56', '#f2dc58'][i % 3]);
    road(ground, [[-170, 0], [-40, 0]], 11, '#ecd9ae');
    for (const [x, z, rx, h] of [[-190, -300, 190, 26], [300, -310, 170, 30]]) hill(land, x, z, { rx, rz: 60, h, color: '#7fb878', flat: 0.5 });
    copies(land, Array.from({ length: 20 }, (_, i) => ({ at: [-178 + (i >> 1) * 13, 0, (i % 2 ? -1 : 1) * (76 + (i >> 1) % 2 * 9)], light: 0.9 + (i >> 1) % 3 * 0.05 })), (b) => gabled(b, { w: 9, h: 7, top: 6, roof: ROOF }));
    spread(rnd, 26, [-180, 52, 200, 160], (x, z) => free(x, z, 14) && !(z < 100 && x < -40) && z - x * 0.1 < 150, (x, z, i) => { for (const s of BOTH) if (s > 0 || Math.hypot(x - 92, z - 128) > 72) tree(land, x, s * z, 1.5 + i % 3 * 0.3, i % 3 ? ['#ffe3ec', '#ffc9da', WHITE] : [WOOD2, '#6db65a']); });
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const R = pick(8.9, 11.3, 14), x1 = pick(33, 42, 53), N = 37, r = R * 0.36, f = r * 2 + 0.6, y = f + R * 0.62, C = pick(5, 6, 7.5) + R, cab = pick(11, 13, 14), end = pick(33, 42, 37), W = R * 1.05;
    // the two tracks
    for (const s of BOTH) { road(ground, [[-230, s * C], [300, s * C]], R * 1.7, '#c9bda8'); for (let x = -228; x < 300; x += 5) field(ground, x, s * C - R * 0.75, x + 2, s * C + R * 0.75, '#8a6444'); for (const q of BOTH) road(ground, [[-230, s * C + q * R * 0.5], [300, s * C + q * R * 0.5]], 0.9, '#66707e'); }
    field(ground, -60, -5.5, -34, 5.5, '#ecd9ae');
    for (const s of BOTH) {
      // one engine. Its nose looks to +z, and it is the same for both, only the wheels are on the side that one can see
      put([shell, lamp], { at: [0, 0, s * C], turn: -PI / 2 }, ([b, l]) => {
        block(b, -R * 0.8, 0, 0.4 - end, R * 0.8, f, N - 1, BLACK); block(b, -W - 0.3, f - 0.7, 0.2 - end, W + 0.3, f + 0.5, N - 0.3, RED);
        tube(b, [[0, y, 1 - end], [0, y, N - R * 0.4]], R, GREEN, { seg: 28 }); tube(b, [[0, y, N - R * 1.15], [0, y, N - 0.5]], R * 1.03, BLACK, { seg: 28 });
        for (let z = N - R * 1.2; z > cab - end; z -= R * 0.72) tube(b, [[0, y, z], [0, y, z - 0.9]], R * 1.025, BRASS, { seg: 28 });
        put([b, l], { at: [0, y, N] }, ([p, q]) => front(p, q, R)); buffers(b, R, f - R * 0.12, N + 0.8);
        // funnel and domes
        loft(b, [[0, 0.36, 0.36, BLACK], [0.2, 0.25, 0.25, BLACK], [0.56, 0.3, 0.3, BRASS], [0.6, 0.42, 0.42, BRASS], [0.72, 0.42, 0.42, BLACK], [0.72, 0.3, 0.3, BLACK], [0.5, 0, 0]].map(([v, q, w, c]) => [v * R, q * R, w * R, c]), { seg: 20, at: [0, y + R * 0.93, N - R * 0.62] });
        for (let i = 0; i < size; i++) { const z = N - R * 1.9 - i * R * 0.95; post(b, 0, y + R * 0.9, z, R * 0.27, R * 0.24, i % 2 ? DEEP : BRASS, R * 0.24, 14); dome(b, { at: [0, y + R * 1.13, z], r: R * 0.25, seg: 14, rows: 4, color: i % 2 ? DEEP : BRASS }); }
        // the cab, and the water tanks of the small one
        const top = y + R * 0.78; block(b, -W, f, -end, W, top, cab - end, GREEN); vaultRoof(b, [-W, -end, W, cab - end], { y: top, h: R * 0.34, axis: 'z', color: BLACK, ends: GREEN, over: 1.2, rim: BRASS });
        for (const q of BOTH) {
          const wall = [[q * W, q > 0 ? cab - end : -end], [q * W, q > 0 ? -end : cab - end]]; windows(l, wall, { n: 2, y: y - R * 0.05, w: cab * 0.3, h: R * 0.55, round: true, color: LIT, frame: [b, BRASS] });
          block(b, q * W - 0.15, f + R * 0.3, -end - 0.1, q * W + 0.15, f + R * 0.42, cab - end + 0.1, WHITE);
          if (size < 2) { const e = [q * R * 0.6, q * W].sort((i, k) => i - k); block(b, e[0], f, cab - end, e[1], y + R * 0.2, cab - end + 15, DEEP); block(b, q * W - 0.12, f + 2, cab - end + 1.2, q * W + 0.12, f + 2.8, cab - end + 13.8, WHITE); }
        }
        if (size > 2) { // the tender with its coal
          block(b, -R * 0.8, 0, 0.4 - x1, R * 0.8, f, 1 - end, BLACK); block(b, -W, f - 0.5, -x1, W, y + R * 0.35, -end - 1.4, GREEN); for (const q of BOTH) block(b, q * W - 0.15, f + R * 0.3, -x1 - 0.1, q * W + 0.15, f + R * 0.42, -end - 1.5, WHITE);
          for (let i = 0; i < 12; i++) b.ball(3.4, { color: i % 2 ? BLACK : '#454b56', at: [(i % 4 - 1.5) * 6, y + R * 0.35, -end - 4.5 - (i >> 2) * 4] }, 6, 4);
        }
        put(b, { at: [s * R * 0.86, 0, 0], turn: s * PI / 2 }, (p) => { // wheels, cylinder and piston
          const n = pick(3, 4, 4), a = -s * (N - R * 1.5); wheels(p, Array.from({ length: n }, (_, i) => a + s * (i + 0.5) * r * 2.25), r); wheels(p, [s * (end - 4), s * (end - 4 - r * 1.7)], r * 0.7); if (size > 2) wheels(p, [s * (end + 5), s * (end + 12)], r * 0.7);
          tube(p, [[a - s * R * 0.9, r, 0.5], [a - s * R * 0.25, r, 0.5]], R * 0.17, GREEN, { seg: 14 }); block(p, Math.min(a - s * R * 0.3, a + s * r * 1.2), r - 0.3, 0.6, Math.max(a - s * R * 0.3, a + s * r * 1.2), r + 0.3, 1.1, STEEL);
        });
      });
      smoke(shell, R * 0.62 - N, y + R * 1.5, s * C, { h: pick(1, 1.4, 4), r: pick(2, 2.3, 4), drift: R * 2, n: 8 });
      sign({ text: '2', at: [-N - 1.9 - R * 0.06, f - R * 0.12, s * C], w: R * 0.5, h: R * 0.32, back: WHITE, ink: BLACK });
      flagpole(shell, 2 - end + cab, s * C, { y: y + R * 1.1, h: pick(5, 6, 7), w: 4.5, d: 3, colors: [GREEN, WHITE] });
      if (size > 1) { // signals
        const z = s * (C + W + 1.4), h = pick(0, 19, 24); post(shell, -38, 0, z, 0.5, h, STEEL, 0.35, 8); put(shell, { at: [-38.6, h - 1.5, z], turn: -PI / 2, rot: [0, 0, s * 0.5] }, (b) => { for (const [u, c, d] of [[2.6, RED, 5], [3.8, WHITE, 1]]) b.box(d, 1.8, 0.4, { color: c, at: [s * u, 0, c === RED ? 0 : 0.1] }); }); lamp.ball(0.9, { color: '#5cff9a', at: [-38.8, h - 1.5, z] }, 8, 6);
      }
    }
    // the hall of glass between them, with the door in the middle
    const g = C - R * 0.35, h = y + R * 0.15, d = pick(3.9, 4.6, 5.6); block(shell, -33, 0, -C, x1 - 1.5, h, C, CREAM); gableRoof(shell, [-34, -g, x1 - 2.5, g], { y: h, h: R * 0.3, color: '#bfe2f2', ends: CREAM });
    windows(lamp, [[-33, -g], [-33, g]], { n: 8, rows: 4, y: 0.4, gap: h / 4, h: h / 4 - 0.5, w: g / 4 - 0.45, color: (i, k) => ((i < 4 ? i : 7 - i) + k) % 2 ? GLASS : '#3f8cc4' });
    block(lamp, -33.5, 0, -d, -33.2, d * 1.1, d, LIT); arch(shell, [-33.6, 0, -d], [-33.6, 0, d], d * 1.7, 1, BRASS); block(shell, -33.9, 0, -0.25, -33.1, h, 0.25, BRASS);
    sign({ at: [-36.6, y + R * 0.62, 0], w: (C - R * 0.84) * 2, h: pick(2.8, 3.4, 4.2), back: RED }); for (const s of BOTH) block(shell, -36.5, h, s * 2.5 - 0.3, -35.8, y + R * 0.5, s * 2.5 + 0.3, BRASS);
    if (size > 2) { // the signal box, and two clocks over the door
      const a = 25, e = 35, u = y + R * 0.95, c = 13; for (const s of BOTH) block(shell, a + 1, h, s * 6 - 1, e - 1, u, s * 6 + 1, BLACK); block(shell, a, u, -c, e, u + 7, c, CREAM); block(shell, a - 0.4, u - 0.6, -c - 0.4, e + 0.4, u + 0.8, c + 0.4, RED);
      windows(lamp, [[a, c], [e, c]], { n: 3, y: u + 2, w: 2.4, h: 3.4, color: GLASS }); windows(lamp, [[a, -c], [a, c]], { n: 8, y: u + 2, w: 2.4, h: 3.4, color: GLASS }); for (const s of BOTH) clock(shell, { at: [-34.5, 15.5, s * 3.4], r: 2.5 });
      hipRoof(shell, [a, -c, e, c], { y: u + 7, h: 4.5, flat: 0.8, color: ROOF });
    }
  },

  landmark: {
    name: { de: 'Hohenstaufen', en: 'Hohenstaufen Castle Hill' }, at: [118, -112], turn: -0.3, scale: 1.06,
    build({ land, rnd }) {
      const at = [[-0.5, 62], [5, 48], [14, 33], [39, 11.5]], slope = (r) => { for (let i = 1; i < 4; i++) if (r >= at[i][1]) return at[i][0] + (at[i - 1][0] - at[i][0]) * (r - at[i][1]) / (at[i - 1][1] - at[i][1]); return 39; };
      loft(land, [...at.map(([y, r], i) => [y, r, r, ['#9ad46e', '#86c060', WOOD][i]]), [39, 0, 0]], { seg: 24, color: '#a8d878' });
      // the forest up to the top, apple trees and a village below it
      const balls = []; for (let k = 0, r = 35; r > 12; k++, r -= 2.6) for (let i = 0, n = Math.round(r * 1.15); i < n; i++) { const a = (i + k % 2 / 2 + rnd(-0.2, 0.2)) / n * PI * 2; balls.push({ at: [Math.cos(a) * r, slope(r) + 0.6, Math.sin(a) * r], scale: rnd(0.85, 1.2), light: rnd(0.8, 1.15) }); }
      copies(land, balls, (b) => b.ball(2.6, { color: WOOD, at: [0, 0, 0] }, 6, 4));
      for (const [x, z] of [[-22, 42], [-12, 45], [-2, 43], [8, 46], [18, 42], [-16, 52], [4, 54], [14, 53]]) put(land, { at: [x, slope(Math.hypot(x, z)) - 1, z] }, (b) => gabled(b, { w: 7, h: 5, d: 7, top: 4, roof: ROOF, floors: 1 }));
      // the ruin: low walls of pale stone with gaps
      const wall = (x0, z0, x1, z1, h) => block(land, x0, 38.5, z0, x1, 39 + h * 1.3, z1, h > 3 ? STONE : SHADE);
      wall(-9, 5, -3, 7, 3.4); wall(-3, 5, 2, 7, 1.8); wall(5, 5, 9, 7, 2.6); wall(-9, -6, -7, 7, 4.6); wall(7, -6, 9, 7, 2); wall(-9, -7, 9, -5, 4); wall(-1, -5, 1, 2, 2.2); wall(-9, -7, -4, -3, 6.5);
      for (const s of BOTH) for (const [x, y, r] of [[-3.6, 0, 2.6], [0, 1, 3.6], [3.8, 0, 2.5]]) land.ball(r, { color: WHITE, at: [s * 27 + x, 43 + y, 0], scale: [1.2, 0.8, 1] }, 10, 7);
    },
  },

  // Green and white stripes, mirrored at the middle line, and the front of an engine in both corners: twins again
  stands({ tier, pick, size, rail, ribbon, solid, glow, niche }) {
    const sides = ['left', 'right'], o = { rise: 0.58, color: ['#b9c6c0', '#cad5cf'], edge: BRASS, corner: false, paint: (u, row, side) => (Math.floor(Math.abs(side === 'far' ? u : u - 5.5) / 1.96) % 2 ? WHITE : GREEN) };
    const all = size > 1 ? 'all' : sides, low = tier({ rows: pick(4, 6, 6), run: 1, sides: all, ...o }); rail(low.d + 0.3, low.y + 1, RED, { sides: all, t: 0.3 });
    niche([solid, glow], ([b, l]) => {
      const R = pick(3, 3.8, 4.7), y = R + 1.2; block(b, -R * 0.8, 0, -1.6, R * 0.8, 2, -0.1, BLACK); put([b, l], { at: [0, y, 0] }, ([p, q]) => front(p, q, R)); buffers(b, R, 1, 0);
      tube(b, [[0, y, -R * 0.7], [0, y, -R * 0.4]], R, GREEN, { seg: 20 }); loft(b, [[0, 0.3, 0.3, BLACK], [0.5, 0.3, 0.3, BRASS], [0.6, 0.42, 0.42, BLACK], [0.7, 0.42, 0.42, BLACK], [0.7, 0, 0]].map(([v, q, w, c]) => [v * R, q * R, w * R, c]), { seg: 14, at: [0, y + R * 0.94, -R * 0.45] });
    }, { m: pick(2.2, 4, 6) });
    if (size < 3) return;
    tier({ at: low.d + 0.7, rows: 5, y: low.y + 2.8, sides, ...o, rise: 0.72, float: 1 }); rail(low.d + 0.6, low.y + 3.7, BRASS, { sides, t: 0.16 }); ribbon(low.d + 0.56, low.y + 1.6, 1.1, [GREEN, WHITE], { sides, len: 1.96 });
  },

  // Two vaults like two boilers, side by side, with rings of brass and rows of round lamps. Red wheels turn on the side walls
  room(r) {
    const { pick, X, Z, H, beams, lamps, walls, glow } = r, rise = pick(4, 5, 7), low = pick(1.3, 5.2, 5.2), m = pick(7, 9, 12.5);
    r.plain({ color: '#fff0cc', side: '#f8e4b8' }); r.band(0.6, 1.2, DEEP); r.band(H - 0.5, 1, GREEN, { t: 0.3 }); r.band(H - 1.2, 0.3, BRASS, { t: 0.34 });
    r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.4, 6.8, 9), frame: BRASS });
    r.shell((u, v) => Math.sqrt(4 * (v * 2 % 1) * (1 - v * 2 % 1)) * rise, { nx: 8, nz: 24, color: (i, k) => ((k % 12 < 6 ? k % 12 : 11 - k % 12) % 2 ? '#1a9a6a' : '#36b384'), end: '#fff0cc' });
    for (const s of BOTH) for (let x = -21; x < X; x += pick(8, 7, 7)) { arch(beams, [x, H, s * 0.3], [x, H, s * (Z - 0.3)], rise - 0.5, 0.5, BRASS, 12); for (const k of [0.28, 0.5, 0.72]) lamps.ball(pick(0.7, 0.8, 1), { color: '#fff6d2', at: [x + 3.5, H + Math.sin(k * PI) * rise - 1.1, s * Z * k] }, 6, 4); }
    beams.box(X + 45, 0.9, 0.9, { color: DEEP, at: [(X - 45) / 2, H, 0] });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { const q = pick(1.9, 2, 2.2), e = (x) => (s === 'left' ? 45 + x : X - x); put(b, { at: [0, H - 1.6 - q * 2, 0.25] }, (p) => wheels(p, [-12, -6, 0, 6, 12].map((x) => e(x + pick(3, 3, 6))), q)); }, walls);
  },

  // The hill in the middle, and a mirror image of everything left and right of it
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9ae8', '#e2f5ff'); box(LAWN, 0, 196, w, 60); box('#8a6444', 0, 240, w, 16); box(STEEL, 0, 238, w, 4);
    for (const s of BOTH) {
      const X = (x) => 512 + s * x, P = (c, p, l) => poly(c, p.map(([x, y]) => [X(x), y]), l), D = (c, x, y, r, q) => disk(c, X(x), y, r, q), B = (c, x, y, a, b) => box(c, X(x + a / 2) - a / 2, y, a, b);
      for (const x of [130, 400]) for (const q of [-26, 0, 26]) D(WHITE, x + q, 46, q ? 15 : 23);
      P('#a9d6a0', [[230, 198], [300, 150], [430, 136], [512, 150], [512, 198]]); P(WOOD2, [[0, 62], [34, 62], [150, 176], [230, 198], [0, 198]]); P(WOOD, [[0, 78], [30, 78], [110, 160], [0, 170]]);
      for (let i = 0; i < 9; i++) D(i % 2 ? WOOD : WOOD2, 24 + i * 13, 82 + i * 12.5, 13, 10); P(STONE, [[0, 54], [12, 54], [12, 46], [22, 46], [22, 40], [34, 40], [34, 66], [0, 66]]);
      for (const x of [170, 205, 240]) { B('#fff3dc', x, 172, 28, 30); P(ROOF, [[x - 4, 173], [x + 14, 154], [x + 32, 173]]); } for (const x of [60, 110, 490]) { B('#7a5236', x - 3, 196, 6, 18); D('#ffd3e0', x, 188, 20, 16); }
      // an engine that looks to the middle
      B(GREEN, 310, 156, 130, 50); B(BLACK, 296, 152, 32, 56); P(BLACK, [[304, 154], [300, 122], [324, 122], [320, 154]]); B(BRASS, 298, 116, 28, 8); D(BRASS, 365, 156, 13); B(GREEN, 420, 126, 62, 84); B(BLACK, 412, 118, 78, 10); B('#fff0a0', 436, 138, 30, 26); B(RED, 290, 206, 194, 9);
      for (const x of [330, 376, 422, 464]) { D(RED, x, 222, 18); D(WHITE, x, 222, 7); } for (const x of [350, 396]) B(BRASS, x, 156, 6, 50); for (const [x, y, q] of [[312, 100, 12], [326, 82, 16], [346, 64, 20]]) D(WHITE, x, y, q);
    }
  },
};
