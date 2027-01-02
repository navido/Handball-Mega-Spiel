// Hagen: the Hagebutten-Hecke. The stadium IS a twig with shiny red rose hips: they grow out of a hedge of large leaves, each with a star crown.
// One hip in size 1, two in size 2, three in size 3, and a green twig with round thorns bends over them. The door is an arch of thorny twigs with a wild rose.
// Inside one sits in the hedge: two hips are cut open in the corners, their seeds are lamps, and the roof is one big leaf. The landmark is Hohenlimburg Castle.
import { arcade, blob, block, brush, cone, copies, disc, extrude, face, gabled, hipRoof, loft, onWall, put, ringOf, road, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#12805c', YELLOW = '#ffd23f', WHITE = '#ffffff', RED = '#ea3a1c', FLESH = '#ff8a3c', THORN = '#8a4a2c', DARK = '#0b5a43', PINK = '#ff8fb4', TWIG = '#4f9a3c', LIT = '#ffe48a', SLATE = '#465470', PANE = '#3a4f74', WALL = '#f6f0e2', SHADE = '#cfc5b0', LAWN = '#8dba55', RIVER = '#2f92d2';
const LEAVES = ['#1a9e70', '#4cc474', '#12805c', '#2fb266'], AUTUMN = [['#e8852c', '#f2a63a'], ['#c8502c', '#de6a30'], ['#6f9f45', '#86b350'], ['#f0b838', '#f7cb58']];

// A leaf of a rose with its teeth and yellow veins, 1 unit high, stands on its stem and looks to +z
const half = [[0.04, 0], [0.05, 0.1], [0.27, 0.18], [0.26, 0.25], [0.4, 0.34], [0.36, 0.42], [0.42, 0.54], [0.33, 0.62], [0.3, 0.75], [0.17, 0.82]], OUTLINE = [...half, [0, 1], ...half.map(([x, y]) => [-x, y]).reverse()];
const leaf = (b, color, o, vein = YELLOW) => put(b, o, (q) => {
  extrude(q, OUTLINE, { from: -0.04, to: 0, color }); const line = (...p) => face(q, p.map(([x, y]) => [x, y, 0.02]), [0, 0, 1], vein);
  line([-0.022, 0], [0.022, 0], [0, 0.92]); for (const s of [-1, 1]) for (const y of [0.24, 0.48]) line([0, y], [0, y + 0.03], [s * 0.3, y + 0.17]);
});
// A wild rose, 1 unit in radius, looks to +z
const rose = (b, o) => put(b, o, (q) => {
  for (let i = 0; i < 5; i++) put(q, { rot: [0, 0, i * PI * 0.4] }, (k) => { for (const [s, c, z] of [[1, PINK, 0.1], [0.55, '#ffe3ea', 0.14]]) face(k, [[0, 0, 0], [0.42, 0.45, z], [0.44, 0.8, z], [0.2, 1, z], [0, 0.86, z], [-0.2, 1, z], [-0.44, 0.8, z], [-0.42, 0.45, z]].map(([x, y, w]) => [x * s, y * s, w]), [0, 0, 1], c); });
  blob(q, [0, 0, 0.1], [0.24, 0.24, 0.16], YELLOW, { seg: 8, rows: 5 });
});
// The crown of five dry leaves on top of a hip, r = size
const crown = (b, y, r) => put(b, { at: [0, y, 0], scale: r }, (q) => {
  for (let i = 0; i < 5; i++) put(q, { turn: i * PI * 0.4 + 0.3 }, (k) => tube(k, [[0, 0, 0], [0.2, 0.1, 0], [0.5, 0.21, 0], [0.8, 0.23, 0]], [0.1, 0.16, 0.13, 0.07], [THORN, '#a8713a'], { seg: 7, tip: 0.3 }));
  blob(q, [0, 0.1, 0], [0.17, 0.14, 0.17], '#6b3a22', { seg: 10, rows: 6 });
});
// A rose hip: y = height of its middle, r = half width, h = half height, with the shine of a ripe fruit
const hip = (b, l, low, [x, y, z], r, h, rot) => put([b, l], { at: [x, y, z], rot }, ([q, g]) => {
  blob(q, [0, 0, 0], [r, h, r], RED, { taper: 0.16, seg: 30, rows: 18, low: 2 - y }); crown(q, h * 0.97, r * 0.66);
  for (let i = 0; i < 9; i++) leaf(q, LEAVES[i % 4], { at: [Math.sin(i * 0.7) * r * 0.8, low - y - 1, Math.cos(i * 0.7) * r * 0.8], turn: i * 0.7, scale: r * 0.8, rot: [0.62 + i % 2 * 0.25, 0, 0] }); // leaves around its foot
  const on = (t, a, m = 1) => { const w = Math.sqrt(1 - t * t) * (1 - 0.16 * t) * r * m; return [Math.cos(a) * w, t * h, Math.sin(a) * w]; };
  tube(g, [0.44, 0.52, 0.62, 0.72, 0.8].map((t) => on(t, 2.25, 0.985)), [0.25, 0.55, 0.65, 0.5, 0.2].map((w) => w * r * 0.1), '#ffd9c8', { seg: 8 }); g.ball(r * 0.055, { color: '#ffd9c8', at: on(0.3, 2.25) }, 8, 6);
});
// A bent line from a to d, n pieces, and a twig along it with thorns
const bend = (p, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [0, 1, 2].map((k) => s ** 3 * p[0][k] + 3 * s * s * t * p[1][k] + 3 * s * t * t * p[2][k] + t ** 3 * p[3][k]); });
const twig = (b, pts, r, top, color = TWIG) => {
  tube(b, pts, r, color, { top });
  pts.slice(1, -1).forEach((p, i) => { const s = i % 2 ? 1 : -1; put(b, { at: p, turn: i * 1.1, rot: [s * 1.2, 0, 0] }, (q) => blob(q, [0, r * 1.3, 0], [r * 0.5, r * 1.3, r * 0.7], THORN, { taper: 0.75, seg: 7, rows: 6 })); });
};

export default {
  id: 'hagen',
  name: { de: 'Hagebutten-Hecke', en: 'Rose Hip Hedge' }, hello: { de: 'JUCKT\'S SCHON?', en: 'ITCHY? GOOD!' }, colors: [GREEN, YELLOW],
  look: { out: '#0f7a58', wood: '#f0cf96', area: '#e8603a' },
  mood: { like: 'autumn', top: '#3f86cc', low: '#a8d4f8', sun: [-0.55, 0.48, 0.6], mist: ['#dcebf6', 0.003, 6, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Lenne: meadows, woods in autumn, a small town with slate roofs
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9cc763' : '#a8b84c');
    for (const [m, c] of [[6, '#d9c98a'], [0, RIVER]]) road(ground, [[-300, -60], [-180, -84], [-60, -68], [40, -66], [120, -54], [190, -20], [330, 10]], 15 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#ecd6a4');
    for (const [x, h, c] of [[250, 34, '#a89a48'], [90, 26, '#8fa84c'], [-110, 36, '#b59444']]) loft(land, [[-0.5, 170, 80, c], [h * 0.6, 110, 50, c], [h * 0.92, 50, 22, c], [h, 0, 0]], { seg: 22, at: [x, 0, -290] });
    copies(land, Array.from({ length: 12 }, (_, i) => ({ at: [-180 + i % 6 * 16 + (i > 5 ? 7 : 0), 0, i > 5 ? -136 : -112]})), (b) => gabled(b, { h: 8, roof: SLATE, wall: WALL }));
    spread(rnd, 60, [-190, -230, 280, 170], (x, z) => free(x, z, 14) && Math.hypot(x - 92, z + 126) > 64 && Math.abs(z + 62) > 26 && !(x < -76 && z < -84 && z > -150) && Math.abs(z) > 12, (x, z, i) => tree(land, x, z, rnd(1.5, 2.4), AUTUMN[i % 4]));
  },

  house({ ground, shell, lamp, pick, size, rnd, sign }) {
    const x1 = pick(33, 41, 49), cx = (x1 - 37) / 2, rx = (x1 + 37) / 2, Z = pick(23.5, 29, 35), h = pick(7, 8, 9.5), E = 3, ring = (n, off) => ringOf(n, { x: cx, rx: rx + off, rz: Z + off, e: E });
    disc(ground, cx, 0, rx + 9, Z + 7, '#c79a5c'); road(ground, [[-60, 0], [-36, 0]], 15, '#ecd6a4');
    // the hedge: a green body, and two rows of large leaves around it
    loft(shell, [[0, 1, DARK], [h * 0.75, 1, DARK], [h, 0.93, GREEN], [h + 1.5, 0.7, GREEN], [h + 2, 0]].map(([y, k, c]) => [y, rx * k, Z * k, c]), { seg: 40, e: E, at: [cx, 0, 0] });
    const w = pick(8.5, 9.5, 11), door = pick(7.5, 8.5, 10), n = pick(20, 22, 24);
    for (const [q, off, s, y] of [[0, 0.9, 1.4, 0], [1, 2.2, 1.05, 0], [1, -2, 0.9, h * 0.8]]) ring(n * 2, off).forEach(([x, z], i) => {
      if (i % 2 !== q || x < -28 && Math.abs(z) < w + (y ? -1 : 1.5)) return; const turn = Math.atan2((x - cx) / rx ** 2, z / Z ** 2);
      leaf(shell, LEAVES[(i * 3 + q) % 4], { at: [x, y - 0.3, z], turn, scale: [h * s * 1.25, h * s * rnd(0.92, 1.08), h], rot: [y ? -0.35 : q * 0.18, 0, rnd(-0.16, 0.16)] });
      if (size > 1 && !y && q && i % 8 === 1) rose(shell, { at: [x + (x - cx) * 0.06, h * 0.85, z * 1.06], turn, scale: pick(0, 2.6, 3.2), rot: [-0.2, 0, i] });
      if (size > 2 && q && i % 4 === 3) lamp.ball(0.7, { color: '#dff6ff', at: [x + (x - cx) * 0.03, h * 0.5, z * 1.03], scale: [1, 1.25, 1] }, 8, 6);
    });
    // the hips
    for (const [at, r, up, rot] of pick([[[-1, 13, 1], 13.5, 14, [0, 0, 0.06]]], [[[15, 17.5, 6], 15, 16, [0.05, 0, -0.06]], [[-14, 15, -11], 11.5, 13, [-0.1, 0, 0.12]]], [[[21, 20.5, -2], 18, 20.5, [0, 0, -0.06]], [[-9, 17.5, 17], 13.5, 16, [0.14, 0, 0.08]], [[-13, 16, -15], 12, 14, [-0.14, 0, 0.12]]])) hip(shell, lamp, h + 1.5, at, r, up, rot);
    // the twig comes out of the ground behind them and bends over them
    const T = pick([[32, -0.5, -15], [42, 30, -20], [14, 32, -19], [-24, 21, -12]], [[41, -0.5, -17], [48, 39, -24], [10, 39, -20], [-27, 33, -6]], [[49, -0.5, -20], [58, 52, -30], [12, 53, -20], [-28, 35, -6]]), pts = bend(T), r = pick(1.3, 1.7, 2.3);
    twig(shell, pts, r, r * 0.45);
    for (const i of [5, 8, 11]) for (const s of [-1, 1]) leaf(shell, LEAVES[(i + s + 4) % 4], { at: pts[i], turn: s > 0 ? PI : 0, scale: pick(7, 9.5, 12), rot: [-2.2, 0, s * 0.35] });
    leaf(shell, LEAVES[3], { at: pts[14], turn: PI / 2, scale: pick(6.5, 8.5, 11), rot: [-2, 0, 0] });
    // the door: an arch of two thorny twigs with a wild rose
    arcade(shell, [[-37.4, -w], [-37.4, w]], { n: 1, h: door, depth: 3, pier: 1 - 5.6 / w, spring: 0.2, color: '#a8713a', edge: THORN, pane: [lamp, LIT] });
    const R = w - 0.6; for (const [x, k] of [[-40.6, 1], [-41.2, 1.13]]) twig(shell, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [x + Math.sin(i * 1.6) * 0.5, Math.sin(a) * (door + 1.4) * k - 0.3, Math.cos(a) * R * k]; }), 0.75, 0.75, k > 1 ? TWIG : GREEN);
    sign({ at: [-43, door + 4, 0], w: w * 1.9, h: 3.2, back: RED }); for (const q of [-1, 1]) rose(shell, { at: [-42.6, door + 1.2, q * w * 1.02], turn: -PI / 2, scale: pick(2.8, 3.2, 3.8), rot: [0, 0, q * 0.4] });
  },

  landmark: {
    name: { de: 'Schloss Hohenlimburg', en: 'Hohenlimburg Castle' }, at: [92, -126], turn: -0.3,
    build({ land, glow, rnd }) { // it looks to +z, like everything in a landmark
      const top = 20, H = (d) => (d < 0.62 ? top : top * (1 - d) / 0.38), box = (x0, z0, x1, z1, y, h, roof, n, rows) => {
        block(land, x0, top - 2, z0, x1, top + y, z1, WALL); hipRoof(land, [x0, z0, x1, z1], { y: top + y, h, color: SLATE }); windows(land, [[x0, z1], [x1, z1]], { n, rows, y: top + y - rows * 3.8, gap: 3.6, w: 1.3, h: 2.1, color: PANE });
      };
      loft(land, [[0, 58, 46, '#7a9a44'], [top * 0.5, 47, 36, '#8a8f40'], [top, 36, 28, LAWN], [top, 0, 0]], { seg: 26 });
      // the long white wall on the edge of the spur, with a roof over its walk
      const line = [[-34, 10], [-12, 19], [14, 19], [34, 9], [30, -14], [-30, -14]];
      for (const p of line.map((a, i) => [a, line[(i + 1) % 6]])) onWall(land, p, (b, l) => { block(b, 0, top - 5, -1.6, l, top + 6.5, 0, WALL); block(b, 0, top - 5, 0, l, top - 2, 0.6, SHADE); for (let u = 2; u < l - 1; u += 3.4) block(b, u, top + 3.4, 0, u + 1, top + 4.8, 0.12, PANE); face(b, [[-0.5, top + 6.3, 0.7], [l + 0.5, top + 6.3, 0.7], [l, top + 8.4, -0.9], [0, top + 8.4, -0.9]], [0, 0.6, 0.8], SLATE); });
      box(-28, -11, -4, 0, 15, 8, 0, 7, 3); box(6, -10, 28, 2, 12, 7, 0, 6, 2);
      tower(land, { at: [1, -5], y: top, parts: [[22, 5.4, WALL], [1, 5.9, SHADE]], roof: { kind: 'tent', h: 8, color: SLATE } });
      // the square gate tower at the front
      tower(land, { at: [-12, 19], y: top - 6, parts: [[21, 5, WALL], [0.9, 5.5, SHADE]], roof: { kind: 'spire', h: 9, color: SLATE } });
      const gate = [[-16, 24.1], [-8, 24.1]]; windows(land, gate, { n: 1, y: top - 5.6, w: 4, h: 6.4, round: true, color: '#3a2c2a', frame: [land, SHADE] }); windows(land, gate, { n: 2, rows: 2, y: top + 4, gap: 4.6, w: 1.3, h: 2.2, color: PANE });
      spread(rnd, 120, [-56, -44, 56, 44], (x, z) => { const d = Math.hypot(x / 58, z / 46); return d > 0.68 && d < 0.97 && !(Math.abs(x + 12) < 5 && z > 0); }, (x, z, i) => land.ball(rnd(3, 4.4), { color: AUTUMN[i % 4][i & 1], at: [x, H(Math.hypot(x / 58, z / 46)) + 3, z] }, 7, 5));
    },
  },

  // Emerald and yellow stripes like the shirt, and a green twig with thorns along the front edge. The corners belong to the hips
  stands({ tier, pick, size, rail, ribbon, along, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: '#86b864', edge: '#e6f2b0', corner: false, paint: (u) => (Math.floor((u + 40) / 1.96) % 2 ? YELLOW : GREEN) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.16, 1.1, TWIG, { sides: all, t: 0.26, gaps: true }); along(0.16, 1.3, (u, side, [x, v, z]) => free(u, side) && cone(solid, x, v, z, 0.17, 0.5, THORN, 6), { y: 1.2, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d - 0.1, y + 0.6, TWIG, { sides, t: 0.26 }); ribbon(d - 0.14, y - 0.9, 0.9, [GREEN, YELLOW, GREEN, RED, FLESH, RED], { sides, len: 1.4 });
  },

  // In the hedge: leaves on the walls, a big leaf as the roof, green light between its veins
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), c = pick(7.2, 8.8, 13.8);
    r.cut(C, { color: '#5cbf7c' }); r.band(H - 0.5, 1, TWIG);
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 9; k++) { const t = C + 2 + k * 6.6; leaf(b, LEAVES[k % 4], { at: [s === 'left' ? l - t : t, pick(1, 1, 3), 0.5 + k % 2 * 0.2], scale: [10, H - pick(1.5, 1.5, 4), 4], rot: [0, 0, (k % 3 - 1) * 0.08] }); } });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7.4, 9), frame: TWIG, out: 0.7 });
    // two hips, cut open: the seeds are lamps
    const egg = (k) => ringOf(22, { rx: 2.9 * k, rz: 3.9 * k }).map(([x, y]) => [x * (1 - y * 0.03), y]);
    r.niche([walls, glow], ([b, g]) => {
      for (const s of [-1, 1]) for (const i of [0, 1]) leaf(b, LEAVES[i + 1], { at: [s * (1.6 + i * 1.2), 0.5, -0.6 - i * 0.4], scale: 5.4 - i, rot: [0.1, 0, s * (-0.5 - i * 0.35)] });
      put([b, g], { at: [0, 4.6, 0], rot: [-0.08, 0, 0] }, ([q, l]) => {
        blob(q, [0, 0, 0], [2.95, 3.95, 0.9], RED, { taper: 0.1, seg: 20, rows: 12 }); crown(q, 3.8, 2.3);
        extrude(q, egg(1), { from: 0, to: 1, color: RED }); extrude(q, egg(0.9), { from: 0.9, to: 1.06, color: FLESH }); extrude(q, egg(0.66), { from: 0.9, to: 1.12, color: '#a8301a' });
        for (const [x, y] of [[0, 1.75], [-0.8, 0.85], [0.8, 0.85], [0, 0.2], [-1, -0.5], [1, -0.5], [0, -1.2], [-0.75, -1.75], [0.75, -1.75]]) l.ball(0.42, { color: '#fff4a8', at: [x, y, 1.2], scale: [0.8, 1.2, 0.7] }, 8, 5);
      });
    }, { scale: pick(0.9, 1.15, 1.4) });
    // the leaf
    r.shell((u, v) => Math.sin(v * PI) * pick(3, 4, 5), { nx: 12, nz: 12, color: (i, k) => (i + k & 1 ? '#3cc07a' : '#4ccc86'), end: GREEN });
    const y = (z) => H + Math.cos(z / Z * PI / 2) * pick(3, 4, 5) - 0.5; tube(beams, [[-45, y(0), 0], [X, y(0), 0]], 0.6, TWIG);
    for (let x = -30; x < X; x += pick(9, 8, 7)) for (const s of [-1, 1]) { const p = [0, 0.33, 0.66, 1].map((t) => [x + t * Z * 0.5, y(t * Z * 0.97) - 0.1, s * t * Z * 0.97]); tube(lamps, p, 0.32, '#f6ffb0', { top: 0.15, seg: 5 }); }
  },

  // A hedge of wild roses, and behind it the castle above the valley
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f8fdc', '#ffe9bc'); disk('#fff0a0', 180, 50, 24); for (const x of [320, 800]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 42, q ? 13 : 20);
    disk('#c98a3c', 120, 230, 260, 80); disk('#a8a04a', 900, 236, 280, 90); disk('#6f9a48', 512, 250, 300, 128);
    for (let i = 0; i < 54; i++) { const x = (i * 211) % w, d = (x - 512) / 300, y = Math.abs(d) < 0.95 ? 262 - 128 * Math.sqrt(1 - d * d) + 26 + i % 3 * 12 : 186 + i % 3 * 8; disk(AUTUMN[i % 4][i >> 2 & 1], x, y, 17, 15); }
    for (const [x, y, a, b] of [[400, 78, 110, 60], [556, 88, 90, 50]]) { box(WALL, x, y, a, b); poly(SLATE, [[x - 7, y], [x + 18, y - 28], [x + a - 18, y - 28], [x + a + 7, y]]); for (let i = 0; i < 10; i++) box(PANE, x + 8 + i % 5 * (a - 14) / 5, y + 8 + (i > 4 ? 18 : 0), 7, 11); }
    box(WALL, 516, 46, 34, 90); poly(SLATE, [[510, 46], [533, 8], [556, 46]]);
    box(WALL, 352, 122, 330, 32); box(SLATE, 346, 116, 342, 8); for (let i = 0; i < 20; i++) box(PANE, 362 + i * 16, 130, 6, 8);
    box(WALL, 436, 78, 42, 80); poly(SLATE, [[428, 78], [457, 38], [486, 78]]); disk('#3a2c2a', 457, 142, 11, 12); box('#3a2c2a', 446, 142, 22, 16); for (const x of [444, 462]) box(PANE, x, 92, 8, 12);
    for (let i = 0; i < 90; i++) { const x = (i * 97) % w, y = 214 + (i * 37) % 44, s = i % 2 * 2 - 1; poly(LEAVES[i % 4], [[x, y + 12], [x + s * 24, y + 6], [x + s * 34, y - 16], [x + s * 8, y - 10]]); poly(YELLOW, [[x, y + 12], [x + s * 30, y - 13]], 1.5); }
    for (let i = 0; i < 15; i++) { const x = 30 + i * 69, y = 226 + (i * 5 % 3) * 9 - 6; if (i % 3 === 1) { disk(RED, x, y, 11, 15); disk('#ffc0a8', x - 4, y - 5, 2.5, 5); for (const q of [-9, 0, 9]) poly(THORN, [[x, y - 14], [x + q, y - 23]], 4); } else { for (let k = 0; k < 5; k++) disk(PINK, x + Math.sin(k * 1.257) * 11, y - Math.cos(k * 1.257) * 11, 9); disk(YELLOW, x, y, 6); } }
  },
};
