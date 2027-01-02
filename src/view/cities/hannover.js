// Hannover: the Leinen-Los-Dampfer. The stadium is a big old paddle steamer on the Leine, tied to the quay with thick ropes. One of them is already loose.
// A river boat with one deck and one funnel, then two decks and two funnels, then three decks with lifeboats and strings of flags.
// Inside one stands on deck: planks, a white railing with lifebelts, portholes in white steel walls, and the two funnels in the corners beside the goal.
import { arcade, battlement, blob, block, brush, copies, cutOf, disc, dome, extrude, face, field, gabled, hipRoof, loft, onWall, path, put, quad, road, sidesOf, smoke, spread, tower, tree, tube, wheel, windows, arcOf } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#12894c', WHITE = '#ffffff', INK = '#262a33', BRASS = '#e9b23c', WOOD = '#d29a5c', PLANK = '#c0864a', DARK = '#7a4d2c', ROPE = '#e0bd80', GLASS = '#2c5f88', LIT = '#ffe08a', RED = '#e0403a';
const STONE = '#e8d3a6', SHADE = '#b89b68', SLATE = '#566474', COPPER = '#66a48e', PATINA = '#3d7d6a', LEAF = '#4f9a48', LAWN = '#6db45a', SAND = '#e6d6b0', WATER = '#3c9ad6';
const FLAGS = [GREEN, WHITE, BRASS, INK, WHITE, RED];

const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
// The point of a circle at the angle g, half turns
const spot = (g, r, x = 0, y = 0) => [x + Math.cos(g * PI) * r, y + Math.sin(g * PI) * r];
const round = (r, z, x, y) => seq(14, (i) => [...spot(i / 7, r, x, y), z]);
// A porthole in the coordinates of a wall: a ring of brass and a pane. b, l = Builders of the ring and of the pane
const hole = (b, l, x, y, r, z, pane) => { face(b, round(r * 1.3, z, x, y), [0, 0, 1], BRASS); face(l, round(r, z + 0.05, x, y), [0, 0, 1], pane); };
// A lifebelt that looks to +z
const belt = (b, r) => { for (let i = 0; i < 8; i++) tube(b, [i, i + 1].map((k) => [...spot(k / 4, r), 0]), r * 0.28, i % 2 ? WHITE : RED, { seg: 4 }); };
// A funnel: green, a white ring, a black top. It leans back to +x by `lean`
const funnel = (b, x, y, z, r, h, lean, seg = 18) => {
  const at = (t) => [x + lean * t, y + h * t, z]; tube(b, [0, 0.56, 0.7, 1].map(at), r, [GREEN, WHITE, INK], { seg });
  for (const t of [0.02, 0.56, 0.7, 0.97]) tube(b, [at(t - 0.015), at(t + 0.015)], r * 1.08, t > 0.9 ? INK : BRASS, { seg });
};
// Flags on a line that hangs from p to q
const bunting = (b, p, q, sag, n, s) => { const pts = arcOf(p, q, -sag, n, true); path(b, pts, 0.1, ROPE); pts.slice(1).forEach((e, i) => { const a = pts[i], t = a.map((v, j) => (v + e[j]) / 2 - (j === 1) * s), c = FLAGS[i % 6]; quad(b, t, t, a, e, c); quad(b, t, t, e, a, c); }); };

export default {
  id: 'hannover',
  name: { de: 'Leinen-Los-Dampfer', en: 'Cast-Off Steamer' }, hello: { de: 'SCHIFF AHOI!', en: 'ALL ABOARD!' }, colors: [GREEN, INK],
  look: { out: '#17804a', wood: '#eec58a', area: '#e2663f' },
  mood: { like: 'morning', low: '#bfe2fa', mist: ['#e4f2ff', 0.004, 5, 0.0006] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15.5, 20) }),

  // The Leine, meadows, a row of half-timbered houses, and the quay
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99ca6e' : LAWN);
    for (const [m, c] of [[7, SAND], [0, WATER]]) road(ground, [[460, -40], [220, 10], [40, 20], [0, 50], [-70, 92], [-300, 120]], 44 + m, c);
    road(ground, [[-170, 0], [-60, 0]], 15, SAND); field(ground, -66, -40, -43, 40, '#cfc4b0');
    copies(land, seq(13, (i) => ({ at: [-160 + i * 12.5, 0, -120 - (i % 3)] })), (b) => gabled(b, { w: 12, h: 12, top: 8, wall: '#fff2d8', roof: '#b9503c', beams: DARK }));
    // a family of ducks
    for (const [x, z, s] of [[-26, 66, 1.5], [-34, 70, 1], [-39, 74, 1], [-45, 77, 1]]) put(land, { at: [x, 0, z], turn: 0.5, scale: s }, (b) => { blob(b, [0, 0.6, 0], [2.4, 1.3, 1.5], '#f2e2c4', { seg: 10, rows: 6, low: 0 }); blob(b, [-1.8, 2.5, 0], 0.95, GREEN, { seg: 8, rows: 6 }); block(b, -3.5, 2, -0.5, -2.5, 2.4, 0.5, BRASS); });
    spread(rnd, 40, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 90, z + 110) > 62 && (z < -45 || z > 145) && (x > 20 || z > -96), (x, z) => tree(land, x, z, rnd(1.5, 2.4), [LEAF, LAWN]));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(40, 48, 56), Z = pick(18, 21, 24), h = pick(8, 9.5, 11), rise = pick(6, 6.5, 8);
    field(ground, -43, -Z - 20, x1 + 16, Z + 20, WATER); field(ground, -46, -6, -34, 6, PLANK);
    // the hull: half of its outline from the bow to the stern as [x, half width, 1 at the bow .. 0]. f = 0 at the water, 1 at the rim, which rises to the bow
    const line = [...seq(13, (i) => [44 * i / 12 - 49, Z * (1 - (1 - i / 12) ** 2), 1 - i / 12]), ...seq(7, (i) => [x1 - 14 + 14 * Math.sin(i / 12 * PI), Z * Math.cos(i / 12 * PI) ** 0.7, 0])];
    const at = ([x, w, b], f, s = 1) => [x + (1 - f) * 15 * b, f * (h + rise * b * b), s * w * (0.95 + 0.05 * f)];
    const skin = (lo, hi, color, back) => line.slice(1).forEach((q, i) => { for (const s of [1, -1]) { const four = [at(line[i], lo, s), at(q, lo, s), at(q, hi, s), at(line[i], hi, s)]; quad(shell, ...(s > 0 === !back ? four : four.reverse()), color); } });
    [[0, 0.1, RED], [0.1, 0.56, INK], [0.56, 0.6, BRASS], [0.6, 0.8, GREEN], [0.8, 0.84, BRASS], [0.84, 1, WHITE]].forEach((r) => skin(...r)); skin(0.8, 1, WHITE, true);
    for (const s of [1, -1]) tube(shell, line.map((p) => at(p, 1, s)), 0.35, DARK, { seg: 4 });
    const plan = line.map((p) => at(p, h * 0.84 / (h + rise * p[2] ** 2), 0.97)).map(([x, , z]) => [x, z]); extrude(shell, [...plan, ...plan.slice(1, -1).reverse().map(([x, z]) => [x, -z])], { axis: 'y', from: h * 0.8, to: h * 0.88, color: WOOD });
    // portholes, an anchor and the name. Nobody sees the other side of the bow
    for (const s of [1, -1]) for (let x = -2; x < x1 - 16; x += 5.6) put([shell, lamp], { at: [x, h * 0.34, s * Z * 0.97], turn: s > 0 ? 0 : PI }, ([b, l]) => hole(b, l, 0, 0, pick(0.95, 1.1, 1.3), 0, LIT));
    const on = (i, f, fn) => { const [p, q] = [at(line[i], f), at(line[i + 1], f)]; fn(p, Math.atan2(p[2] - q[2], q[0] - p[0])); };
    on(3, 0.62, (at, turn) => put(shell, { at, turn, scale: pick(0.75, 0.9, 1.1) }, (b) => { hole(b, b, 0, 0, 1.2, 0.4, INK); path(b, [[-2.4, -2.8, 0.9], [0, -4.4, 0.9], [0, 0, 0.9], [0, -4.4, 0.9], [2.4, -2.8, 0.9]], 0.6, BRASS); }));
    on(7, 0.34, ([x, y, z], turn) => sign({ at: [x, y, z + 0.9], turn, w: 16, h: pick(2.6, 3, 3.6), back: INK }));
    // the decks, one above the other, each with a railing
    const up = 5; let y = h * 0.86, a = -20, e = x1 - 9, w = Z - 3.4;
    for (let k = 0; k < size; k++) {
      const p = cutOf(a, e, w, 6), rim = cutOf(a - 2.4, e + 2, w + 2.2, 7); extrude(shell, p, { axis: 'y', from: y, to: y + up, color: WHITE });
      sidesOf(p).forEach((wall, i) => onWall([shell, lamp], wall, ([b, l], len) => { const m = Math.round(len / 5); for (let j = 0; j < m; j++) hole(b, l, (j + 0.5) * len / m, up * 0.5, 1.2, 0.08, (i + j) % 3 ? GLASS : LIT); }, y));
      y += up; extrude(shell, rim, { axis: 'y', from: y - 0.3, to: y + 0.4, color: WOOD, edge: GREEN });
      for (const wall of sidesOf(rim)) { battlement(shell, wall, { y: y - up + 0.3, h: up - 0.65, w: 0.35, gap: 5, d: 0.35, color: WHITE }); battlement(shell, wall, { y: y + 0.4, h: 1.3, w: 0.25, gap: 1.8, d: 0.25, color: WHITE }); onWall(shell, wall, (b, l) => block(b, 0, y + 1.6, -0.35, l, y + 1.95, 0.1, DARK)); }
      if (k > 1) for (const z of [-w, w]) for (const x of [-4, 30]) blob(shell, [x, y + 2.6, z * 1.1], [4.6, 1.7, 1.8], WHITE, { seg: 12, rows: 6 });
      a += 5; e -= 6; w -= pick(3, 3, 3.4);
    }
    // the bridge with its ship's wheel, and the funnels
    const bx = a + 1; block(shell, bx, y, -w - 1, bx + 9, y + 4.6, w + 1, WOOD); for (const wall of [[[bx, -w - 1], [bx, w + 1]], [[bx, w + 1], [bx + 9, w + 1]]]) windows(lamp, wall, { n: 5 - (wall[0][1] > 0) * 3, y: y + 1.7, w: 2, h: 2, color: LIT });
    block(shell, bx - 1.6, y + 4.6, -w - 2.4, bx + 10, y + 5.4, w + 2.4, GREEN); put(shell, { at: [bx + 4, y + 7.6, 0], turn: -PI / 2 }, (b) => wheel(b, { r: 2.6, n: 8, t: 0.45, color: BRASS }));
    const r = pick(3.2, 3.4, 4), tall = pick(9.5, 11, 16), xs = size > 1 ? [bx + 16, bx + pick(0, 31, 33)] : [bx + 17];
    for (const x of xs) { funnel(shell, x, y - 0.5, 0, r, tall, 2.6); smoke(shell, x + 4, y + tall + 0.5, 0, { h: 5, r: pick(3.2, 3.8, 4.2), drift: 13, n: 5 }); }
    // flags from the bow over the funnels to the stern
    const tops = [[-45, h + rise + 1, 0], ...xs.map((x) => [x + 2, y + tall - 2, 0]), [x1 - 2, h + 1, 0]]; if (size > 1) tops.slice(1).forEach((q, i) => bunting(shell, tops[i], q, 2.5, 9, 2));
    // the paddle wheels in their half-round boxes
    const R = pick(6.4, 9, 11.6), cx = pick(8, 12, 15), d = pick(5, 6.5, 8);
    for (const s of [1, -1]) put(shell, { at: [cx, R - 0.9, s * (Z * 0.86)], turn: s > 0 ? 0 : PI }, (b) => {
      const half = (q) => seq(21, (i) => spot(i / 20, q)), D = d + Z * 0.14;
      extrude(b, half(R + 1.6), { to: D, color: GREEN, edge: INK }); extrude(b, [...half(R + 2.2), ...half(R + 0.9).reverse()], { from: D - 0.8, to: D + 0.4, color: BRASS });
      for (let i = 0; i < 9; i++) extrude(b, [[0, 0], ...[0.28, 0.72].map((k) => spot((i + k) / 9, R * 0.86))], { from: D - 0.1, to: D + 0.15, color: WHITE });
      for (let i = 0; i < 9; i++) { const g = -(i + 0.5) / 9; b.box(R * 0.32, 0.4, D - 1.4, { color: WOOD, at: [...spot(g, R * 0.84), D / 2], rot: [0, 0, g * PI] }); }
      extrude(b, half(R * 0.4), { from: D - 0.2, to: D + 0.3, color: BRASS }); put(b, { at: [0, 0, D - 0.8] }, (q) => wheel(q, { r: R - 0.6, n: 12, t: 0.7, color: RED }));
    });
    sign({ at: [cx, R + 0.6, Z + d + 0.5], w: R * 2, h: R * 0.3, turn: 0, back: WHITE, ink: INK });
    // the door in the bow
    block(shell, -40.6, 0, -6.6, -33, 7.6, 6.6, INK); arcade(shell, [[-40.6, -6.6], [-40.6, 6.6]], { n: 1, h: 7.6, depth: 1.4, pier: 0.2, spring: 0.3, color: BRASS, edge: INK, pane: [lamp, LIT] }); block(shell, -42.4, 7.6, -7.2, -33, 8.3, 7.2, GREEN);
    // ropes and bollards. The one on the long side is loose
    for (const s of [-1, 1]) {
      const p = at(line[s < 0 ? 6 : 11], 0.9, s), z = s * 17; for (const [y, r, h, c] of [[0, 1.3, 3, INK], [3, 1.9, 1, BRASS]]) loft(shell, [[0, r, r], [h, r, r], [h, 0, 0]], { seg: 12, color: c, at: [-46.6, y, z] });
      tube(shell, s < 0 ? arcOf(p, [-46.6, 2, z], -2, 8, true) : [p, [p[0] - 1, 5, p[2] + 2], ...seq(12, (i) => [-28 - i * 1.3, 0.5, Z + 4 + Math.sin(i * 0.7) * 3])], 0.6, ROPE);
    }
  },

  landmark: {
    name: { de: 'Neues Rathaus', en: 'New Town Hall' }, at: [92, -124], turn: -0.3, scale: 0.95,
    build({ land }) { // it looks to +z, like everything in a landmark
      const win = (wall, o) => windows(land, wall, { round: true, color: GLASS, ...o }), z = -4, q = 9.4, plan = (r) => cutOf(-r, r, r, r * 0.45).map(([x, v]) => [x, v + z]);
      // the pond with the mirror of the dome
      disc(land, 0, 36, 40, 17, SAND, 0.03); disc(land, 0, 36, 38, 15.5, WATER, 0.06); disc(land, 0, 24, 30, 3, '#7fb4c8', 0.09); disc(land, 0, 32, 9, 15, '#7fb4c8', 0.12);
      // wings, pavilions with gables, the middle with its big gable and round stair towers
      block(land, -36, 0, -12, 36, 1.5, 13, SHADE); block(land, -33, 0, -9, 33, 15, 7, STONE); hipRoof(land, [-33, -9, 33, 7], { y: 15, h: 8, flat: 0.8, color: SLATE });
      for (const s of [-1, 1]) { win([[s * 18 - 7, 7], [s * 18 + 7, 7]], { n: 4, rows: 2, y: 2.6, gap: 6.2, w: 2, h: 4.4 }); for (const [x, h, r] of [[11, 24, 2.7], [23.5, 17, 1.9]]) tower(land, { at: [s * x, 9], seg: 12, parts: [[h, r, STONE], [0.8, r * 1.2, SHADE]], roof: { kind: 'dome', h: r * 1.7, color: COPPER } }); }
      for (const [x, w, h, d] of [[-31, 13, 17, 22], [31, 13, 17, 22], [0, 17, 20, 24]]) put(land, { at: [x, 0, 0] }, (b) => { gabled(b, { w, h, d, top: h * 0.56, gable: x ? 'round' : 'step', wall: STONE, roof: SLATE, floors: 0 }); win([[-w / 2, d / 2], [w / 2, d / 2]], { n: 3, rows: 2, y: 2.4, gap: h * 0.45, w: w * 0.18, h: h * 0.34 }); });
      // the drum with its columns, and the high dome of green copper
      for (const [y0, y1, r, c] of [[14, 23, q + 1.4, STONE], [23, 24, q + 2, SHADE], [24, 35, q - 0.8, STONE], [35, 36.6, q + 1, SHADE]]) extrude(land, plan(r), { axis: 'y', from: y0, to: y1, color: c });
      for (const wall of sidesOf(plan(q - 0.8))) { win(wall, { n: 2, y: 25.5, w: 2, h: 7.5 }); battlement(land, wall, { y: 24, h: 11.3, w: 0.8, gap: 2.6, d: -1, color: WHITE }); }
      dome(land, { at: [0, 36.6, z], r: q, h: 12.4, color: COPPER, ribs: 8, rib: PATINA, width: 0.8, e: 2.5, lantern: 2.2, tip: PATINA });
    },
  },

  // Steps of deck planks, rows of green and white deck chairs. Two funnels stand in the corners
  stands({ tier, pick, size, rail, niche, solid, glow, along, ribbon, front }) {
    const sides = ['left', 'right'], rows = pick(4, 6, 6), all = size > 1 ? 'all' : sides, o = { color: [WOOD, PLANK], edge: WHITE, corner: false, paint: (u, row) => (Math.floor((u + 41) / 1.96) % 2 ? GREEN : WHITE) };
    const belts = (d, y, s, r, m) => along(d, m, (u, side, p, f) => put(solid, { at: p, turn: f }, (b) => belt(b, r)), { sides: s, y });
    const low = tier({ rows, rise: 0.58, ...o, sides: all }); rail(0, 1.5, WHITE, { sides: all, t: 0.12, gaps: true }); belts(0.14, 1.25, all, 0.42, 7);
    niche(solid, (b) => { const r = pick(1.7, 2.5, 3.5), h = pick(9, 11, 14); loft(b, [[0, r * 1.5, r * 1.5], [0.6, r * 1.5, r * 1.5], [0.6, 0, 0]], { seg: 20, color: DARK }); funnel(b, 0, 0.6, 0, r, h, 0, 20); put(b, { at: [0, h * 0.36, r + 0.15] }, (c) => belt(c, r * 0.5)); });
    if (size < 3) return;
    tier({ at: low.d + 0.9, rows: 4, y: low.y + 2.9, rise: 0.72, ...o, sides, float: 1 }); front(low.d + 0.75, low.y + 1.8, low.y + 3.5, WHITE, { sides }); ribbon(low.d + 0.7, low.y + 1.5, 0.35, BRASS, { sides }); belts(low.d + 0.6, low.y + 2.7, sides, 0.6, 5);
  },

  // White steel with portholes, a roof of planks on white ribs, round lamps and flags. Steam rises from the funnels
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, low = pick(1.3, 5.2, 5.3), m = pick(2.2, 3.3, 5), c = pick(6.6, 8.5, 12);
    r.plain({ color: '#e9efe9' }); r.band(0.8, 1.6, DARK); for (const y of [H - 1, H * 0.62]) r.band(y, 0.9, GREEN, { t: 0.1 });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7.2, 9), frame: BRASS, out: 0.5 });
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let i = 0; i < pick(5, 6, 7); i++) hole(b, g, s === 'left' ? l - 9 - i * 7 : 9 + i * 7, H * 0.8 - 0.4, pick(1, 1.2, 1.7), 0.15, '#8fd4f4'); }, [walls, glow]);
    r.arches({ color: WHITE, foot: H * 0.74, w: 0.6, n: 8 }); r.shell((u, v) => Math.sin(v * PI) * 2.4, { nx: 6, nz: 14, color: (i, k) => (k % 2 ? WOOD : '#e0ae72'), end: WHITE });
    for (let x = -21; x < X - 4; x += pick(10, 9, 9)) { for (const z of pick([-6, 6], [-9, 0, 9], [-12, -4, 4, 12])) { lamps.ball(pick(0.7, 0.8, 1), { color: '#fff3c4', at: [x, H - 0.9, z] }, 8, 5); } bunting(beams, [x + 4, H - 0.2, -Z], [x + 4, H - 0.2, Z], pick(0.5, 1.2, 2), 16, 1); }
    for (const s of [-1, 1]) smoke(lamps, 25 + m, pick(10, 11.8, 15), s * (15 + m), { h: pick(3, 3.4, 4.6), r: m * 0.6, drift: m * 0.7, n: 4 });
  },

  // The steamer on the Leine in front of the town hall
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a94e0', '#ffeeda'); disk('#fff0a0', 200, 54, 26); for (const x of [90, 330, 740, 940]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 46, 20 - q * q / 99);
    for (let i = 0; i < 34; i++) disk(i % 2 ? LEAF : LAWN, i * 32, 170, 26, 34);
    // town hall
    box(STONE, 372, 108, 280, 80); poly(SLATE, [[366, 110], [396, 84], [628, 84], [658, 110]]); for (const x of [366, 616]) { box(STONE, x, 96, 42, 92); poly(STONE, [[x, 97], [x + 21, 66], [x + 42, 97]]); }
    for (let i = 0; i < 28; i++) box(GLASS, 378 + i % 14 * 20, i > 13 ? 148 : 118, 9, 18); disk(COPPER, 512, 50, 36, 44); box(SHADE, 472, 50, 80, 8); box(STONE, 480, 56, 64, 60); for (let i = 0; i < 4; i++) box(GLASS, 487 + i * 14, 62, 8, 26); box(PATINA, 505, 1, 14, 9);
    poly(STONE, [[470, 190], [470, 104], [512, 72], [554, 104], [554, 190]]); for (const x of [489, 512, 535]) { box(GLASS, x - 7, 112, 14, 26); disk(GLASS, x, 112, 7); }
    box(WATER, 0, 184, w, 80); for (let i = 0; i < 30; i++) box('#8fcdf0', i * 137 % w, 192 + i * 29 % 60, 46, 3);
    // the steamer, with the bow to the left
    for (let i = 0; i < 4; i++) for (const x of [256, 330]) disk(WHITE, x + i * 15, 76 - i * 9, 8 + i * 3);
    for (const [x, y, k] of [[186, 130, 9], [160, 156, 11]]) { box(WHITE, x + 10, y, k * 22, 40); box(WOOD, x, y, k * 22 + 20, 5); for (let i = 0; i < k; i++) disk(GLASS, x + 22 + i * 22, y + 17, 6); }
    for (const x of [244, 318]) { box(GREEN, x, 92, 24, 38); box(WHITE, x, 100, 24, 8); box(INK, x - 2, 84, 28, 16); }
    poly(INK, [[96, 176], [150, 192], [440, 192], [424, 234], [150, 234]]); poly(GREEN, [[110, 186], [150, 201], [436, 201]], 9); disk(BRASS, 290, 214, 46); disk(GREEN, 290, 214, 40);
    for (let i = 1; i < 8; i++) poly(WHITE, [14, 32].map((q) => spot(1 + i / 8, q, 290, 212)), 5); box(WATER, 90, 228, 360, 30);
  },
};
