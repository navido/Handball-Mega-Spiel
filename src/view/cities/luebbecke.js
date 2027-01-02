// Luebbecke: the Mehlsack-Halle. The building IS a pile of fat flour sacks, and mice have gnawed a door into the one in front.
// One layer of six sacks, then two layers with a hole where the flour runs out, then three, and a hoist with a wheel lifts the last one.
// Inside the walls are sacks too, a family of mice lives in the corners, and the cogwheel of a mill hangs under the roof.
// The landmark is a post mill (Bockwindmuehle) of the Westphalian mill road: a wooden house on one thick post.
import { beam, blob, block, brush, copies, cutOf, disc, extrude, field, gabled, gableRoof, hill, loft, onWall, path, post, put, road, sails, spread, tent, tree, tube, wheel } from '../kit/parts.js';

const PI = Math.PI, RED = '#d92f3a', INK = '#2b2630', WHITE = '#ffffff', FLOUR = '#fff6e4', LINEN = ['#e3c48e', '#d3ad72', '#efd9ae'], SEAM = '#a47c48', WOOD = '#b57a42', DARK = '#6a4226', GRAIN = '#f0c552', FUR = '#8b8794', PINK = '#f59aa8';

// The stamp of the club: a black mouse from the side with a long tail, about 2 units wide. It looks to -x
const stamp = (b, s, z) => {
  extrude(b, [[-1.1, -0.3], [-0.7, 0.02], [-0.25, 0.32], [0.3, 0.42], [0.72, 0.2], [0.8, -0.2], [0.6, -0.42], [-0.8, -0.42]].map(([x, y]) => [x * s, y * s]), { from: z - 0.3, to: z + 0.2, color: INK });
  b.ball(s * 0.27, { color: INK, at: [-s * 0.3, s * 0.42, z], scale: [0.8, 1, 0.3] }, 10, 6); b.ball(s * 0.07, { color: WHITE, at: [-s * 0.68, -s * 0.12, z + 0.2] }, 6, 4);
  path(b, [[0.7, -0.3], [1.1, -0.34], [1.3, -0.02], [1.15, 0.3], [1.35, 0.5]].map(([x, y]) => [x * s, y * s, z]), s * 0.12, INK);
};
// A full sack, [x, y, z] = its middle, [w, h, d] = half sizes, c = number of its colour. Cloth in folds, tied with a red rope. mark = a cream patch with the mouse in front, sewn on with red thread
const sack = (b, [x, y, z, w, h, d, turn = 0, c = 0, mark], n = 20) => put(b, { at: [x, y, z], turn }, (q) => {
  const r = Math.min(w, d), k = r * 0.44, colors = [LINEN[c], SEAM], o = { seg: n * 0.8, skirt: 0, sag: 0.75 };
  blob(q, [0, 0, 0], [w, h, d], LINEN[c], { e: 2.6, taper: 0.14, seg: n, rows: n * 0.6, low: -h * 0.84 });
  tent(q, { ...o, at: [0, h * 0.8, 0], r: r * 0.66, h: h * 0.42, colors, top: 0.3 });
  post(q, 0, h * 1.15, 0, r * 0.3, h * 0.1, RED, r * 0.3, 12);
  put(q, { at: [0, h * 1.55, 0], rot: [PI, 0, 0] }, (t) => { tent(t, { ...o, at: [0, 0, 0], r: r * 0.56, h: h * 0.36, colors: [FLOUR, LINEN[c]], top: 0.3 }); post(t, 0, h * 0.05, 0, r * 0.5, 0.1, SEAM, 0, 12); });
  if (!mark) return;
  extrude(q, [[-k, -k], [k * 0.94, -k * 1.04], [k, k], [-k * 1.05, k * 0.93]], { from: d * 0.84, to: d + 0.3, color: '#fffaf0', edge: RED }); stamp(q, k * 0.68, d + 0.4);
  for (const u of [-1, -0.33, 0.33, 1]) for (const e of [-k, k]) { q.box(k * 0.1, k * 0.4, 0.5, { color: RED, at: [u * k, e, d + 0.2] }); q.box(k * 0.4, k * 0.1, 0.5, { color: RED, at: [e, u * k, d + 0.2] }); }
});
// A mouse that sits, 1.5 units high, looks to +z: a pointed nose, whiskers, a red scarf. It holds a handball
const mouse = (b) => {
  const o = { seg: 11, rows: 8 }; blob(b, [0, 0.42, 0], [0.36, 0.44, 0.32], FUR, { ...o, taper: 0.25, low: 0 }); blob(b, [0, 0.4, 0.1], [0.25, 0.33, 0.25], FLOUR, o);
  blob(b, [0, 1, 0.02], [0.28, 0.25, 0.27], FUR, o); blob(b, [0, 0.92, 0.26], [0.13, 0.1, 0.26], FLOUR, o); b.ball(0.06, { color: PINK, at: [0, 0.95, 0.52] }, 7, 5); block(b, -0.05, 0.75, 0.36, 0.05, 0.85, 0.42, WHITE);
  loft(b, [[0.72, 0.22, 0.2], [0.76, 0.27, 0.25], [0.83, 0.2, 0.2]], { seg: 12, color: RED });
  tube(b, [[0, 0.1, -0.2], [0.3, 0.06, -0.45], [0.6, 0.08, -0.25], [0.72, 0.3, -0.1], [0.66, 0.5, -0.1]], 0.05, PINK, { top: 0.02, seg: 7 });
  for (const s of [-1, 1]) {
    for (const [r, z, c] of [[1, -0.04, FUR], [0.68, 0, PINK]]) blob(b, [s * 0.27, 1.26, z], [0.19 * r, 0.24 * r, 0.05], c, { seg: 10, rows: 6, rot: [0, 0, -s * 0.35] });
    blob(b, [s * 0.13, 1.08, 0.23], [0.075, 0.1, 0.05], WHITE, { seg: 8, rows: 6 }); b.ball(0.05, { color: INK, at: [s * 0.12, 1.07, 0.27] }, 7, 5);
    for (const v of [-0.05, 0.05]) beam(b, [s * 0.1, 0.92, 0.36], [s * 0.42, 0.92 + v * 1.6, 0.36], 0.018, INK);
    blob(b, [s * 0.2, 0.05, 0.3], [0.1, 0.06, 0.18], PINK, { seg: 8, rows: 5 }); tube(b, [[s * 0.27, 0.66, 0.06], [s * 0.36, 0.48, 0.22], [s * 0.16, 0.5, 0.42]], 0.07, FUR, { seg: 7 });
  }
  b.ball(0.17, { color: GRAIN, at: [0, 0.52, 0.48] }, 10, 7);
};

export default {
  id: 'luebbecke',
  name: { de: 'Mehlsack-Halle', en: 'Flour Sack Hall' }, hello: { de: 'ALLES MEHLIG!', en: 'SQUEAK SQUEAK!' }, colors: [RED, INK],
  look: { out: '#b8303a', wood: '#f0d09a', area: '#e8823f' },
  mood: { like: 'morning', top: '#3f86dc', low: '#a6d3f5', mist: ['#f4ecdc', 0.003, 6, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Fields of grain, farms with timber beams, and behind them the woods of the Wiehengebirge
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8fc464');
    for (const [x0, z0, x1, z1, c] of [[-190, -190, -70, -60, GRAIN], [-60, -210, 40, -75, '#a9cf6c'], [120, -95, 250, 10, GRAIN], [-40, 78, 60, 170, '#e0ad45'], [90, 40, 220, 130, '#a9cf6c']]) {
      field(ground, x0, z0, x1, z1, c); for (let x = x0 + 5; x < x1; x += 10) field(ground, x, z0, x + 1.6, z1, c === GRAIN ? '#d9a63c' : '#98c05c');
    }
    road(ground, [[-170, 0], [-40, 0]], 15, '#ead9b4');
    for (const [x, h] of [[-230, 30], [-60, 24], [110, 27], [270, 32]]) hill(land, x, -290, { rx: 130, rz: 50, h, color: '#4f8f52', cap: '#3f7f48' });
    copies(land, [[-150, -40, 0.3], [-96, -84, 0.2], [20, -92, 0.1], [140, -60, -0.5], [165, -50, -0.4], [-112, 62, 2.8]].map(([x, z, turn]) => ({ at: [x, 0, z], turn })), (b) => gabled(b, { w: 15, h: 7, d: 18, top: 8, wall: FLOUR, beams: DARK, roof: '#b9503c' }));
    spread(rnd, 44, [-190, -200, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 88, z + 124) > 50 && Math.abs(z) > 22, (x, z) => tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(36, 45, 53), Z = pick(29, 35, 41), F = -PI / 2, L = -1.45, w = pick(12.5, 13, 14), h = pick(10.5, 10.5, 11.5);
    extrude(ground, cutOf(-45, x1 + 9, Z + 10, 14), { axis: 'y', to: 0, color: '#ead9b4' });
    const both = (x, y, z, w, h, d, turn, c, mark) => { for (const s of [1, -1]) sack(shell, [x, y, z * s, w, h, d, s > 0 ? turn : PI - turn, c, mark]); }, top = pick(11, 12, 13);
    blob(shell, [x1 / 2 - 18, 0, 0], [x1 / 2 + 13, top, Z - 7], FLOUR, { e: 5, seg: 36, low: -0.5 }); // the flour between the sacks
    sack(shell, [-25, h * 0.84, 0, w, h, pick(12, 12.5, 13.5), F], 28);
    pick(() => {
      both(-3, 9.2, 15, 13, 11, 13.3, -0.1, 1, 1); both(22, 9.2, 15, 13, 11, 13.3, 0.1, 0, 1); sack(shell, [27, 9, 0, 9, 11, 9, 0, 2]);
    }, () => {
      both(-15, 7.6, 22, 11.5, 9, 12.5, -0.2, 1, 1); both(8, 7.8, 22.5, 11.5, 9.3, 12, 0, 0, 1); both(31, 7.6, 22, 12, 9, 12.5, 0.15, 2, 1); sack(shell, [37, 8, 0, 11, 10, 11]);
      both(-4, 21, 9.5, 10, 9, 10, -0.9, 0, 1); both(19.5, 21.5, 10, 11, 9.6, 11, 0, 1);
    }, () => {
      both(-19, 7.8, 27, 12, 9.3, 13, -0.3, 1, 1); both(3, 8, 28, 11.5, 9.6, 12.4, 0, 0, 1); both(25, 7.8, 28, 11.5, 9.3, 12.4, 0.1, 2, 1); both(45, 7.6, 25, 11, 9, 12, 0.3, 1, 1); sack(shell, [46, 8, 0, 10, 10, 11]);
      both(-7, 21, 12, 11, 9, 11.5, -0.7, 0, 1); both(14, 21.5, 15, 10.5, 9.6, 11, 0, 1); both(36, 21, 13, 11.5, 9, 12, 0.2, 2, 1);
      sack(shell, [27, 32, 0, 10, 8, 10, -0.2, 0, 1]);
      // the hoist lifts the last sack
      sack(shell, [5, 31, 0, 6, 4.8, 6, -0.6, 2, 1]); post(shell, 41, 20, 0, 1.2, 24, WOOD); beam(shell, [44, 42.5, 0], [1, 42.5, 0], 1.6, WOOD);
      put(shell, { at: [5, 41.5, 1.5] }, (b) => wheel(b, { r: 2.8, n: 6, t: 0.6, color: RED })); beam(shell, [5, 37, 0], [5, 42, 0], 0.5, DARK);
    })();
    // the door: a hole with gnawed edges, and flour that runs out of it
    const R = pick(6.4, 7, 8), up = R * 0.45, hole = (r, j) => [[r, 0], ...Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI, q = r * (1 + (i % 2) * j); return [Math.cos(a) * q, up + Math.sin(a) * q]; }), [-r, 0]];
    put([shell, lamp], { at: [-40, 0, 0], turn: F }, ([b, l]) => {
      extrude(b, [...hole(R + 1.7, 0.05), ...hole(R, -0.14).reverse()], { from: -7, to: 0.5, color: FLOUR, edge: SEAM }); extrude(l, hole(R, 0), { from: -5, to: -2, color: '#ffd873' });
      for (const s of [-1, 1]) for (const [x, r] of [[2.4, 2.6], [5.6, 1.8], [8, 1.1]]) blob(b, [s * (R + x), 0, 0.2], [r * 1.5, r, r], FLOUR, { seg: 10, rows: 6, low: -0.5 });
      put(b, { at: [R + 6.5, 0, 0.5], scale: pick(4.6, 5.4, 6.4) }, mouse);
    });
    sign({ at: [-41.4, up + R + 3, 0], w: R * 3.1, h: R * 0.5, back: RED });
    // mice look out between the sacks, a ladder leans at the long side, and from size 2 on flour runs out of a hole in a sack
    for (const [x, z, y = top] of pick([[9.5, 23], [-15, 12]], [[-3.5, 31], [-15, 13], [31, 15]], [[-8, 37], [-19, 12], [4, 24, 24], [36, 38]])) put(shell, { at: [x, y, z - 3], turn: -0.3, scale: pick(4.4, 4.6, 5) }, mouse);
    if (size > 1) {
      const f = pick(0, 19.5, 14), q = pick(0, 20.6, 25.6); shell.ball(2.6, { color: DARK, at: [f, 22.6, q], scale: [1, 1, 0.3] }, 9, 6);
      tube(shell, [[f, 22, q - 1], [f, 21, q + 2], [f, 15, q + 6], [f, 3, Z - 3]], 1.3, WHITE, { top: 2.4 }); blob(shell, [f, 0, Z - 3], [7.5, 4, 4.6], WHITE, { low: -0.5 });
    }
    const a = pick(9.5, -3.5, -8); for (const s of [-1.3, 1.3]) beam(shell, [a + s, 0, Z + 1.3], [a + s, top + 1, Z - 6], 0.5, WOOD); for (let i = 1; i < 9; i++) beam(shell, [a - 1.3, top * i / 8, Z + 1.3 - i * 0.84], [a + 1.3, top * i / 8, Z + 1.3 - i * 0.84], 0.4, DARK);
  },

  landmark: {
    name: { de: 'Bockwindmühle', en: 'Post Mill' }, at: [90, -126], turn: -0.75,
    build({ land }) { // it looks to +z, like everything in a landmark
      loft(land, [[-0.5, 46, 46, '#8fc464'], [3, 30, 30, '#a9cf6c'], [6, 17, 17, '#b9d878'], [6, 0, 0]], { seg: 20 });
      put(land, { at: [0, 6, 0] }, (b) => {
        // the trestle: two crossed beams on stones, and slanting bars that hold the one thick post
        post(b, 0, 1, 0, 1.7, 14, DARK, 1.5, 10);
        for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { block(b, x * 9 - 1.5, 0, z * 9 - 1.5, x * 9 + 1.5, 1.6, z * 9 + 1.5, '#b8ae9e'); beam(b, [0, 2.2, 0], [x * 9.5, 2.2, z * 9.5], 1.3, WOOD); beam(b, [x * 9, 2.4, z * 9], [x * 1, 11, z * 1], 1.2, WOOD); }
        // the house that turns on it
        block(b, -6, 12, -8, 6, 28, 8, DARK); for (let i = 0; i < 9; i++) { const z = i * 2 - 8; for (const s of [-1, 1]) block(b, s * 6.1 - 0.1, 12, z - 0.3, s * 6.1 + 0.1, 28, z + 0.3, '#8a5a36'); if (i < 7) for (const s of [-1, 1]) block(b, i * 2 - 6.3, 12, s * 8.1 - 0.1, i * 2 - 5.7, 28, s * 8.1 + 0.1, '#8a5a36'); }
        block(b, -6.6, 11.2, -8.6, 6.6, 12.4, 8.6, WOOD); gableRoof(b, [-6, -8, 6, 8], { y: 28, h: 7, axis: 'z', over: 1, color: '#a9a094', ends: DARK, rim: FLOUR });
        for (const s of [-1, 1]) for (const z of [-3, 4]) block(b, s * 6.4 - 0.2, 18, z - 1.2, s * 6.4 + 0.2, 21.4, z + 1.2, FLOUR);
        // the tail beam and the stairs at the back
        beam(b, [0, 13, -7], [0, 3, -30], 1.2, WOOD); for (const x of [-2.4, 2.4]) beam(b, [x, 13, -8], [x, 0, -22], 0.7, WOOD); for (let i = 1; i < 12; i++) block(b, -2.4, 13 - i * 1.08, -8.6 - i * 1.16, 2.4, 13.4 - i * 1.08, -7.4 - i * 1.16, '#d9a868');
        put(b, { at: [0, 25, 10] }, (q) => { sails(q, { r: 20, turn: 0.6, bars: 8, w: 5.4, color: FLOUR, spar: '#7a3a2a' }); beam(q, [0, 0, -3], [0, 0, 0.5], 1.6, DARK); });
      });
    },
  },

  stands({ tier, pick, size, rail, ribbon, along, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#dfc08a', '#cfa970'], edge: FLOUR, corner: false, paint: (u, row) => ((Math.round(u / 0.98) + row * 2) % 5 ? RED : INK) };
    const wheat = (d, y, where) => along(d, 1.9, (u, side, [x, v, z], f) => { if (!free(u, side)) return; for (const s of [-1, 1]) solid.box(0.85, 0.27, 0.15 + s * 0.02, { color: s > 0 ? GRAIN : '#e0a93a', at: [x, v + s * 0.19, z], rot: [0, f, s * 0.6] }); }, { y, sides: where });
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); wheat(0.02, 1.1, all); rail(0.02, 1.25, WOOD, { sides: all, gaps: true });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 4, y, rise: 0.72, space: 1, sides, float: 1 });
    rail(d, y + 0.5, WOOD, { sides, t: 0.14 }); wheat(d, y + 0.5, sides); ribbon(d - 0.14, y - 0.9, 0.8, [RED, RED, FLOUR], { sides, len: 0.9 });
  },

  room(r) {
    const { pick, X, Z, H, walls, lamps, beams } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), m = pick(6, 8.8, 13.8);
    r.cut(C, { color: '#dcbc86' }); r.band(H - 0.6, 1.2, RED);
    r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.6, 7.4, 9), frame: WOOD });
    // sacks stand along the walls
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 4; k++) { const t = C + 5 + k * 11; put(b, { at: [s === 'left' ? l - t : t, H - 7.4, 0], scale: [1, 1, 0.3] }, (q) => sack(q, [0, 0, 0, 4.6, 5.2, 4.6, 0, k % 3, k % 2], 10)); } });
    // the family in the corners
    r.niche(walls, (b, q) => { sack(b, [-2.1, 1.6, -1, 2, 1.9, 1.8, 0.2, 1], 14); sack(b, [2.1, 1.6, -1, 2, 1.9, 1.8, -0.2, 0], 14); put(b, { at: [0, 0.2, 0.4], scale: 2.6 }, mouse); }, { scale: pick(1, 1.3, 1.8) });
    // mill beams and the cogwheel with its lamps
    r.trusses({ color: WOOD, shade: DARK, step: 9, h: 1.3, t: 0.6 }); r.ceiling('#f0dcb4');
    const R = Z * 0.5; put(beams, { at: [5, H - 0.9, 0], rot: [PI / 2, 0, 0], scale: [1, 1, 0.5] }, (b) => wheel(b, { r: R, n: 8, t: 1.1, color: WOOD, spoke: DARK }));
    for (let i = 0; i < 20; i++) { const a = i * PI / 10, at = (q) => [5 + Math.cos(a) * q, H - 1, Math.sin(a) * q]; beams.box(1.7, 1, 1, { color: '#d9a868', at: at(R + 1), rot: [0, -a, 0] }); if (i % 2) lamps.ball(0.6, { color: '#ffe9b0', at: at(R * 0.8) }, 6, 4); }
    r.strips({ rows: pick([-13, 13], [-17, -14, 14, 17], [-24, -20, 20, 24]), y: H - 0.5 });
  },

  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4a9be0', '#ffeccb'); disk('#fff0a0', 250, 50, 24); for (const x of [90, 370, 690, 960]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 48, q ? 13 : 20);
    for (const [x, c] of [[120, '#4f8f52'], [420, '#5f9f5c'], [760, '#4f8f52'], [1000, '#5f9f5c']]) disk(c, x, 190, 250, 56);
    box(GRAIN, 0, 172, w, h); for (let i = -14; i < 15; i++) poly('#dba63c', [[512 + i * 40, 172], [512 + i * 130, h]], 5);
    const mill = (x, y, s) => {
      const p = (c, l, t) => poly(c, l.map(([a, e]) => [x + a * s, y + e * s]), t && t * s);
      for (const q of [-1, 1]) p(DARK, [[q * 24, 0], [0, -34]], 7); p(DARK, [[-28, 0], [28, 0]], 6); p(WOOD, [[0, 0], [0, -40]], 11); p(WOOD, [[20, -36], [62, 0]], 5);
      p(DARK, [[-22, -32], [22, -32], [22, -82], [-22, -82]]); p('#a9a094', [[-28, -80], [0, -106], [28, -80]]);
      for (let k = 0; k < 4; k++) { const a = 0.5 + k * PI / 2, v = (m, n) => [Math.cos(a) * m - Math.sin(a) * n, -78 + Math.sin(a) * m + Math.cos(a) * n]; p(FLOUR, [v(16, 0), v(62, 0), v(62, 15), v(16, 15)]); p('#7a3a2a', [v(0, 0), v(64, 0)], 4); for (let i = 1; i < 6; i++) p('#7a3a2a', [v(8 + i * 10, 0), v(8 + i * 10, 15)], 1.5); }
    };
    mill(90, 196, 0.7); mill(290, 190, 0.85); mill(740, 190, 0.85); mill(930, 196, 0.7); mill(512, 206, 1.3);
    // two mice play handball in the field
    for (const [x, s] of [[200, 1], [830, -1]]) { const p = (a, e) => [x + a * s * 1.3, 226 + e * 1.3]; poly(FUR, [p(40, 6), p(20, -10), p(-10, -17), p(-34, -4), p(-34, 14), p(34, 14)]); disk(FUR, ...p(8, -20), 13, 16); disk(PINK, ...p(8, -20), 7, 10); disk(INK, ...p(22, -3), 4); disk(PINK, ...p(41, 7), 5); poly(PINK, [p(-34, 8), p(-54, 10), p(-62, -8)], 5); }
    disk(RED, 330, 206, 17); disk(WHITE, 325, 200, 5);
  },
};
