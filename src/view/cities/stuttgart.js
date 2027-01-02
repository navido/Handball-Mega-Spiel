// Stuttgart: the Nudelschuessel. The stadium IS a steaming bowl full of spaetzle: white glazed clay with blue hoops on a checked tablecloth,
// a heap of thick, short, uneven noodles with butter and chives. Size 1 is a soup plate, size 2 a bowl with handles and a fork,
// in size 3 a spaetzle press stands over the heap and noodles come out of it, and a small bowl of gravy is the kiosk.
// Inside one sits in the bowl: blue and white hoops, noodles over the edge of the wall, wooden spoons in the corners, and a sieve as the roof.
import { arcOf, blob, block, brush, colonnade, copies, disc, extrude, face, field, fountain, gabled, loft, onWall, post, put, ringOf, road, sidesOf, smoke, spread, statue, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1f62bd', WHITE = '#ffffff', CREAM = '#fff7e6', NOODLE = ['#fbdc78', '#ffeaa4', '#f3ca5c'], DOUGH = '#eeb945', CHIVE = '#46a045', STEEL = '#b4c2d2', WOOD = '#c98a4e', DARK = '#8f5a2e', INK = '#33261c', STONE = '#bbaca2', LAWN = '#6fb350', POOL = '#3fa9e0', LIT = '#ffdc7a', VINE = '#b9c46a', LEAF = '#4f9440', RED = '#df6356', GREY = '#8fa0b4';
const WALL = '#efd9a2', SAND = '#ead9b0', SLATE = '#56657a', PANE = '#34507c', BRONZE = '#eab02f';

// a thick noodle through points, thinner at its ends. i = its colour
const noodle = (b, pts, r, i, seg = 7) => tube(b, pts, pts.map((_, k) => r * (k && k < pts.length - 1 ? 0.78 + ((i + k) % 3) * 0.24 : 0.5)), NOODLE[i % 3], { seg });
// the outline of a door that is round at the top, w = half width, h = height of its straight part
const door = (w, h) => [[-w, 0], ...arcOf([-w, h, 0], [w, h, 0], w, 12), [w, 0]];
// a round plate that looks to +z
const plate = (b, r, z, c, n = 12) => face(b, ringOf(n, { rx: r }).map(([x, y]) => [x, y, z]), [0, 0, 1], c);

export default {
  id: 'stuttgart',
  name: { de: 'Nudelschüssel', en: 'The Noodle Bowl' }, hello: { de: 'SODELE!', en: 'HELLO, NOODLE!' }, colors: [WHITE, '#1478d4'],
  look: { out: '#2a62ac', wood: '#f0cd98', area: '#e8713f' },
  mood: { like: 'morning', top: '#3f86dc', low: '#a4d2f6', mist: ['#dcebf8', 0.003, 6, 0.0006] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The city lies in a valley, and on the hills around it grows wine in long rows
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc262'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9acb6c' : '#7ab556');
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    for (const [x, z, r, h] of [[-150, -235, 110, 42], [40, -300, 130, 46], [225, -270, 130, 52], [290, -60, 90, 34]]) loft(land, Array.from({ length: 15 }, (_, i) => { const t = i / 14, q = r * Math.cos(t * PI / 2) ** 0.8; return [t * h - 0.5, q, q * 0.75, i > 11 ? CHIVE : i % 2 ? VINE : LEAF]; }), { seg: 20, at: [x, 0, z] });
    const at = []; for (let i = 0; i < 30; i++) at.push({ at: [(i < 18 ? -165 : 10) + (i % 9) * 15, 0, -128 - (i / 9 | 0) * 17 + (i % 2) * 5], turn: rnd(-0.3, 0.3) });
    copies(land, at.filter(({ at: [x, , z] }) => Math.hypot(x - 90, z + 148) > 68), (b) => gabled(b, { w: 10, top: 7, roof: '#c4523c', wall: '#fbeed2' }));
    spread(rnd, 44, [-190, -200, 270, 170], (x, z) => free(x, z, 24) && Math.hypot(x - 90, z + 148) > 62 && !(z < -106 && x < 20) && x < 190, (x, z) => tree(land, x, z, rnd(1.4, 2.3), [LEAF, LAWN]));
  },

  house({ ground, shell, lamp, air, pick, size, rnd, sign }) {
    const e = 2.5, cx = pick(-3, 1, 4.5), rx = pick(39.5, 44, 48.5), rz = pick(28, 30.7, 35.5), rim = pick(10, 16, 20), up = pick(8, 11, 11), foot = pick(0.84, 0.76, 0.74);
    const wide = (t) => foot + (1 - foot) * Math.sin(t * PI / 2) ** (size > 1 ? 0.9 : 1.8), round = (b, rows) => loft(b, rows.map(([t, c, m = 0]) => [t * rim, rx * wide(t) + m, rz * wide(t) + m, c]), { seg: 48, e, at: [cx, 0, 0] });
    // the checked tablecloth
    const x0 = -60, z0 = -rz - 18, n = Math.round((cx + rx + 16 - x0) / 8), m = Math.round(-z0 / 4); field(ground, x0 - 1.5, z0 - 1.5, x0 + n * 8 + 1.5, z0 + m * 8 + 1.5, RED);
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) field(ground, x0 + i * 8, z0 + k * 8, x0 + i * 8 + 8, z0 + k * 8 + 8, [WHITE, '#f2aca0', RED][i % 2 + k % 2]);
    // the bowl with its hoops, its rim and a row of round windows
    round(shell, [[0, BLUE, 0.6], [0.06, WHITE, 0.6], [0.06, WHITE], [0.15, WHITE], [0.24, BLUE], [0.31, WHITE], [0.45, WHITE], [0.6, BLUE], [0.67, WHITE], [0.8, BLUE], [0.92, WHITE], [0.94, WHITE, 1], [1.02, WHITE, 1], [1.05, WHITE, 0.3], [0.98, WHITE, -2]]);
    for (const w of sidesOf(ringOf(pick(26, 28, 30), { x: cx, rx: rx * wide(0.45), rz: rz * wide(0.45), e }))) if (w[0][0] + w[1][0] > -64) onWall([shell, lamp], w, ([b, l], len) => put([b, l], { at: [len / 2, rim * 0.45, 0.75], rot: [0.25, 0, 0] }, ([p, q]) => { const r = pick(1.1, 1.5, 1.9); plate(p, r * 1.35, 0, BLUE); plate(q, r, 0.12, LIT); }));
    // the heap: top(x, z) = its height
    const far = (x, z) => (Math.abs((x - cx) / rx) ** e + Math.abs(z / rz) ** e) ** (1 / e), top = (x, z) => rim - 0.6 + up * Math.max(0, 1 - far(x, z) ** 2) ** 0.8;
    loft(shell, [1, 0.9, 0.7, 0.4, 0].map((p) => [top(cx + rx * p, 0) - 0.5, rx * p * 0.98, rz * p * 0.98, DOUGH]), { seg: 32, e, at: [cx, 0, 0] });
    const spot = () => { const a = rnd(0, 2 * PI), p = Math.sqrt(rnd(0, 0.94)); return [cx + Math.cos(a) * p * rx, Math.sin(a) * p * rz]; };
    for (let i = 0; i < pick(190, 215, 240); i++) {
      const [x, z] = spot(), a = rnd(0, PI), l = rnd(2.8, 5), q = rnd(-3.5, 3.5), lift = rnd(0.2, 1.4);
      noodle(shell, [-1, -0.5, 0, 0.5, 1].map((t) => { const w = i % 3 ? q * t * t : Math.sin(t * 5) * 1.5, u = x + Math.cos(a) * t * l - Math.sin(a) * w, v = z + Math.sin(a) * t * l + Math.cos(a) * w; return [u, top(u, v) + lift * (1.2 - t * t), v]; }), rnd(1, 1.35), i);
    }
    // some hang over the rim
    ringOf(pick(17, 21, 26), { x: cx, rx, rz, e }).forEach(([x, z], i) => { const at = (k, y) => [cx + (x - cx) * k, rim + y, z * k], d = [3, 5.5, 2, 4.2][i % 4]; if (x > 0 || z * z > 190) noodle(shell, [at(0.86, 1.8), at(0.95, 2.2), at(1.045, 1.2), at(1.06, -d * 0.5), at(1.045, -d)], 1.2, i); });
    // chives, butter and steam
    for (let i = 0; i < 46; i++) { const [x, z] = spot(), a = rnd(0, PI), y = top(x, z) + 2.2, c = Math.cos(a) * 1.3, s = Math.sin(a) * 1.3; tube(shell, [[x - c, y, z - s], [x + c, y + 0.5, z + s]], 0.42, CHIVE, { seg: 6 }); }
    const bx = cx - pick(4, 6, 20), bz = pick(8, 9, 15); put(shell, { at: [bx, top(bx, bz) + 1.6, bz], rot: [0.3, 0, pick(0.1, 0.1, 0.25)], turn: 0.2 }, (b) => { blob(b, [0, 0, 0], [7, 0.9, 5.5], '#fff0a0', { rows: 6 }); blob(b, [0, 1.5, 0], [4.2, 1.7, 3.2], '#fff3b8', { e: 5 }); });
    for (const [x, z] of [[-14, -6], [12, 8], [26, -10]].slice(0, size)) smoke(air, cx + x, rim + up, z, { h: pick(8, 7, 13), r: 3.6, drift: 6 });
    // the gate: an arch of clay, and a label over it
    const h = pick(3.2, 4.5, 6), W = 8.6;
    extrude(shell, [...door(W, h), ...door(5.8, h).reverse()], { axis: 'x', from: -43, to: -27, color: WHITE }); extrude(shell, [...door(W + 0.5, h), ...door(W - 1.1, h).reverse()], { axis: 'x', from: -43.3, to: -41.5, color: BLUE });
    extrude(lamp, door(5.9, h), { axis: 'x', from: -39, to: -38, color: LIT });
    sign({ at: [-44.7, h + W + 1.9, 0], w: pick(17, 19, 22), h: pick(3, 3.3, 3.8), back: BLUE, turn: -PI / 2 });
    if (size < 2) return;
    for (const s of [-1, 1]) tube(shell, arcOf([cx - 10, rim * 0.82, s * (rz - 1)], [cx + 10, rim * 0.82, s * (rz - 1)], 1, 10).map(([x, , z], i) => [x, rim * 0.82, z + s * Math.sin(i / 10 * PI) * 5.6]), 1.6, BLUE);
    // the fork
    put(shell, { at: pick(0, [26, 20, 8], [33, 23, 13]), rot: [0.35, 0, -0.35], scale: pick(1, 0.8, 1) }, (b) => {
      for (const x of [-3, -1, 1, 3]) tube(b, [[x, 0, 0], [x, 8, 0]], 0.55, STEEL, { seg: 6 }); blob(b, [0, 9.3, 0], [4, 2.6, 0.9], STEEL, { e: 3 }); tube(b, [[0, 10, 0], [0, 16, 0], [0, 24, 0]], [1.1, 0.8, 1.5], STEEL);
    });
    if (size < 3) return;
    // the press, and the bowl of gravy
    put(shell, { at: [cx - 3, 0, 0], turn: 0.5 }, (b) => {
      loft(b, [[35, 0, 0], [35, 6.6, 6.6, STEEL], [42, 7, 7, WHITE], [42, 7.8, 7.8, STEEL], [43, 7.8, 7.8, GREY], [43, 0, 0]], { seg: 24 });
      for (let i = 0; i < 36; i++) put(b, { at: [0, 36.4 + (i % 2) * 1.7, 0], turn: i * PI / 18 }, (q) => plate(q, 0.5, 6.95, PANE, 6));
      for (const [y0, y1, z, c] of [[39, 24, 2.2, STEEL], [43.4, 29, -2.2, GREY]]) tube(b, [[4, y0, z], [22, y0 - 1, z], [46, y1, z]], [1.1, 1.1, 1.7], c);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.45, x = Math.cos(a) * r, z = Math.sin(a) * r; noodle(b, [[x, 35.5, z], [x + 0.4, 33, z], [x * 1.1 - 0.4, 30.5, z * 1.1]], 0.95, i); }
    });
    put([shell, lamp], { at: [-41, 0, 36] }, ([b, l]) => { loft(b, [[0, 4, 4, BLUE], [0.8, 4, 4, WHITE], [4.6, 6, 6, BLUE], [5.6, 6.3, 6.3, WHITE], [6.4, 6.3, 6.3, WHITE], [6, 5.6, 5.6, DARK], [6, 0, 0]], { seg: 20 }); put(l, { at: [0, 2.9, 5.3], rot: [0.25, 0, 0] }, (q) => plate(q, 1.9, 0.3, LIT)); tube(b, [[1, 6, 0], [4, 12, -1]], 0.5, WOOD); });
  },

  landmark: {
    name: { de: 'Neues Schloss', en: 'New Palace' }, at: [90, -150], turn: -0.35,
    build({ land, glow }) { // it looks to +z
      const wing = (x0, z0, x1, z1, h, n, m = 0) => {
        const a = (x1 - x0) / 2, d = (z1 - z0) / 2, at = [x0 + a, 0, z0 + d]; block(land, x0, 0, z0, x1, h, z1, WALL); loft(land, [[h, a + 0.8, d + 0.8, WHITE], [h + 1, a + 0.8, d + 0.8, WHITE], [h + 1, a, d, SLATE], [h + 4.5, a - 1.4, d - 1.4, SLATE], [h + 6, a - 4, d - 4, SLATE], [h + 6, 0, 0]], { seg: 8, e: 0, at });
        for (const [wall, k] of [[[[x0, z1], [x1, z1]], n], [[[x0, z0], [x0, z1]], m], [[[x1, z1], [x1, z0]], m]]) if (k) { windows(land, wall, { n: k, rows: 2, y: 2, gap: h * 0.46, w: 2, h: h * 0.3, round: true, color: PANE }); onWall(land, wall, (b, l) => block(b, 0, h * 0.44, 0, l, h * 0.48, 0.5, WHITE)); }
      };
      extrude(land, ringOf(28, { z: 8, rx: 54, rz: 40, e: 4 }), { axis: 'y', from: -0.5, to: 0.1, color: SAND }); for (const s of [-1, 1]) block(land, s * 30 - 17, 0, 12, s * 30 + 17, 0.3, 42, LAWN);
      wing(-34, -26, 34, -14, 16, 12); for (const s of [-1, 1]) wing(s * 41 - 8, -28, s * 41 + 8, 8, 16, 4, 8);
      // the middle with columns, a curved roof and a golden crown
      wing(-10, -26, 10, -10, 19, 0); windows(land, [[-10, -10], [10, -10]], { n: 5, rows: 2, y: 2, gap: 8.6, w: 2, h: 5.6, round: true, color: PANE }); colonnade(land, [[-10, -9], [10, -9]], { n: 6, h: 18, r: 0.7, color: WHITE });
      loft(land, [[20, 9, 7, SLATE], [25, 8, 6, SLATE], [29, 4.5, 3.5, SLATE], [31, 2.5, 2, BRONZE], [34, 0, 0]], { seg: 12, e: 3, at: [0, 0, -18] });
      // the column with its golden figure
      put(land, { at: [0, 0, 27] }, (b) => {
        loft(b, [[0, 7, 7, STONE], [1, 7, 7, WHITE], [1, 3.8, 3.8, STONE], [9, 3.8, 3.8, WHITE], [10, 4.5, 4.5, WHITE], [10, 0, 0]], { seg: 8, e: 0 });
        loft(b, [[10, 2.5, 2.5, WHITE], [11, 2, 2, STONE], [35, 1.6, 1.6, WHITE], [37, 2.8, 2.8, WHITE], [40, 1.5, 1.5, WHITE], [40, 0, 0]], { seg: 12 });
        put(b, { at: [0, 40, 0], scale: [15, 12, 15] }, (q) => { statue(q, { color: BRONZE, robe: true, right: [0.34, 1.02, 0.12], left: [-0.3, 0.5, 0.15] }); tube(q, ringOf(9, { x: 0.36, z: 1.08, rx: 0.1 }).map(([x, y]) => [x, y, 0.13]), 0.03, BRONZE, { seg: 5 }); });
      });
      for (const s of [-1, 1]) put([land, glow], { at: [s * 27, 0, 27] }, ([b, g]) => { loft(b, [[0, 9, 9, CREAM], [1.8, 9, 9, WHITE], [1.8, 8, 8, POOL], [1.5, 0, 0]], { seg: 20 }); loft(b, [[1.5, 1.2, 1.2, CREAM], [6, 1, 1, CREAM], [7, 4, 4, CREAM], [7.6, 4, 4, POOL], [7.6, 0, 0]], { seg: 14 }); fountain(g, 0, 7.5, 0, 9, 4.5); });
    },
  },

  // Seats in hoops like the shirt, an edge like the rim of a plate. The corners belong to the spoons
  stands({ tier, pick, size, rail, ribbon, niche, solid }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, paint: (u, row) => (row % 3 === 1 ? WHITE : BLUE), color: ['#f2e6cf', '#e6d5b6'], edge: BLUE, corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.2, 1.2, WHITE, { sides: all, t: 0.28, gaps: true });
    // two wooden spoons stand in a heap of noodles
    niche(solid, (b, q) => {
      blob(b, [0, 0, 0], [3.1, 1.9, 2.8], DOUGH, { low: 0, seg: 12, rows: 8 });
      for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.5 + (i % 5) * 0.6, y = 2.2 - r * 0.45, p = (t) => [Math.cos(a) * r + Math.sin(a) * t, y - t * t * 0.25, Math.sin(a) * r - Math.cos(a) * t]; noodle(b, [p(-1.3), p(-0.4), p(0.5), p(1.3)], 0.42, i); }
      put(b, { at: [0, 1, 0], rot: [0.05, 0, q * 0.1] }, (c) => {
        tube(c, [[0, 0, 0], [0, 5.4, 0]], 0.42, WOOD); blob(c, [0, 7, 0], [1.9, 2.5, 0.6], WOOD, { taper: 0.1 }); blob(c, [0, 7.05, 0.32], [1.5, 2.05, 0.4], '#e9b878', { taper: 0.1 });
        for (const s of [-1, 1]) { blob(c, [s * 0.55, 7.5, 0.7], [0.22, 0.32, 0.12], INK, { seg: 8, rows: 6 }); blob(c, [s * 0.95, 6.7, 0.6], [0.28, 0.2, 0.1], '#f08a6a', { seg: 8, rows: 5 }); }
        tube(c, arcOf([-0.55, 6.7, 0.75], [0.55, 6.7, 0.75], -0.5, 6), 0.1, INK, { seg: 5 });
      });
    }, { scale: pick(0.9, 1, 1.1) });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d - 0.1, y + 0.7, WHITE, { sides, t: 0.2 }); ribbon(d - 0.14, y - 0.9, 0.8, [BLUE, WHITE, NOODLE[0]], { sides, len: 0.9 });
  },

  room(r) {
    const { pick, X, Z, H, walls, lamps, beams } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), p = r.cut(C, { color: [CREAM, BLUE], h: H + 0.7 });
    for (const [y, h] of [[2.5, 1], [4, 0.4], [H - 5, 1.6], [H - 7, 0.4]]) r.band(y, h, BLUE);
    r.mural({ from: pick(5, 8.8, 13.8), to: 2 * Z - pick(5, 8.8, 13.8), y0: low, y1: low + pick(6.6, 6.4, 9), frame: BLUE });
    // noodles hang over the edge of the wall
    let i = 0; for (const w of sidesOf(p).slice(0, 5).map(([a, e]) => [e, a])) onWall(walls, w, (b, l) => { for (let u = 0.8; u < l; u += 1.7) { const d = [2.2, 3.5, 1.6, 2.9, 3.2][++i % 5]; noodle(b, [[u, H + 0.5, 0.3], [u + 0.2, H - d * 0.4, 0.7], [u, H - d * 0.7, 0.7], [u + 0.3, H - d, 0.6]], 0.55, i, 6); } });
    // the roof is a wooden sieve: light falls through its round holes, and noodles come out of some
    r.ceiling(WOOD, H + 0.6); loft(beams, [[0, Z * 1.15, Z * 0.93, DARK], [0, Z * 1.15 - 1.2, Z * 0.93 - 1]], { seg: 32, at: [3, H + 0.3, 0] });
    const n = pick(4, 4, 5), gap = Z * 0.84 / n; let k = 0; for (let q = 0; q <= n; q++) for (const [x, z] of ringOf(q * 6 || 1, { rx: q * gap * 1.22, rz: q * gap })) { face(lamps, ringOf(12, { x: x + 3, z, rx: gap * 0.34 }).map(([u, v]) => [u, H + 0.5, v]), [0, -1, 0], '#fff3cf'); if (q === n && ++k % 2) noodle(lamps, [[x + 3, H + 0.5, z], [x + 3.3, H - 0.8, z], [x + 2.9, H - 1.8, z]], 0.5, k, 6); }
  },

  // Noodles fly over the palace square
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    g.lineJoin = 'round'; sky(w, h, '#4a9be8', WHITE); disk('#fff0a0', 110, 50, 28);
    for (const s of [0, 1]) for (let i = 0; i < 8; i++) disk(i % 2 ? VINE : LEAF, s ? 930 : 90, 250, 330 - i * 36, 130 - i * 15);
    box(SAND, 0, 200, w, 56); for (const x of [200, 824]) disk(LAWN, x, 236, 190, 18);
    const wing = (x, y, a, b, n) => { box(WALL, x, y, a, b); poly(SLATE, [[x - 5, y], [x + 8, y - 22], [x + a - 8, y - 22], [x + a + 5, y]]); box(WHITE, x - 5, y - 2, a + 10, 6); for (let i = 0; i < n * 2; i++) box(PANE, x + (i % n + 0.5) * a / n - 5, y + 12 + (i < n ? 0 : b * 0.46), 10, b * 0.28); };
    wing(280, 138, 464, 66, 20); for (const x of [212, 712]) wing(x, 130, 100, 82, 4); wing(440, 124, 144, 80, 6); poly(SLATE, [[456, 104], [474, 74], [550, 74], [568, 104]]);
    for (const x of [330, 694]) { for (const q of [-24, -12, 0, 12, 24]) poly(q % 24 ? '#6cc4f0' : WHITE, [[x, 222], [x + q * 0.6, 168], [x + q, 226]], 5); disk(CREAM, x, 232, 44, 9); disk(POOL, x, 229, 38, 6); }
    box(STONE, 490, 200, 44, 40); box(WHITE, 482, 238, 60, 10); box(WHITE, 486, 194, 52, 8); box(STONE, 502, 74, 20, 120); box(WHITE, 494, 66, 36, 10);
    poly(BRONZE, [[500, 66], [512, 28], [524, 66]]); disk(BRONZE, 512, 24, 7); poly(BRONZE, [[498, 48], [512, 36], [528, 18]], 5);
    for (const [x, y, a] of [[60, 120, 0], [190, 60, 1], [290, 96, 2], [390, 40, 0], [620, 52, 2], [720, 92, 1], [820, 44, 0], [930, 96, 1], [985, 30, 2]]) for (const [c, l] of [[DOUGH, 24], [NOODLE[a], 17]]) { const s = [1, -1, 0.3][a]; poly(c, [[x - 34, y + 14 * s], [x - 14, y - 9], [x + 12, y + 7], [x + 34, y - 12 * s]], l); }
  },
};
