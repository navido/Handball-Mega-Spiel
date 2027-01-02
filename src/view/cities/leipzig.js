// Leipzig: the Traellerhalle. The city of music gets a giant organ that sings like a lark.
// Round towers of silver pipes, flat rows of pipes between them, ranks of pipes as the roof, and huge keyboards as steps all around the foot.
// The front pipes sing with open mouths, larks sit on top. One more keyboard and more towers for every size; the small one is a street organ with a crank.
import { arcade, beam, blob, block, brush, cone, copies, disc, extrude, face, field, gabled, gableRoof, loft, onWall, path, put, road, spread, starOf, tower, tree, windows } from '../kit/parts.js';

const PI = Math.PI, LIME = '#8fd14a', GREEN = '#3f9a45', WHITE = '#ffffff', CREAM = '#f6e7c6', WOOD = '#d9a968', OAK = '#a8713c', SILVER = '#a9bdd4', TIN = '#7f93b0', GOLD = '#ffc53a', INK = '#23263a', RED = '#c9434a', STONE = '#6a5a50', DARK = '#473b38', SHADE = '#8a7768', BROWN = '#9a6534';

// One pipe with its foot, its mouth and a golden lip, looks to +z. sing = it has a face, bare = only the tube
const pipe = (b, x, y, z, r, h, { sing, bare, turn = 0, seg = 9, color = SILVER } = {}) => put(b, { at: [x, y, z], turn }, () => {
  const s = (q) => q * r, plate = (p, c, z = 1.02) => face(b, p.map(([u, v]) => [s(u), s(v), s(z)]), [0, 0, 1], c), top = h / r;
  loft(b, [...(bare ? [] : [[0, 0.4, TIN]]), [bare ? 0 : 1.6, 1, color], [top - 0.25, 1, color], [top - 0.25, 1.06, bare ? WHITE : GOLD], [top, 1.06, WHITE], [top, 0.75, INK], [top, 0]].map(([v, q, c]) => [s(v), s(q), s(q), c]), { seg });
  if (bare) return;
  plate([[-0.62, 1.9], [-0.4, 1.9], [-0.4, top - 0.8], [-0.62, top - 0.8]], '#eaf3ff', 0.94);
  if (!sing) { plate([[-0.55, 2], [0.55, 2], [0.55, 2.7], [-0.55, 2.7]], INK); plate([[-0.55, 2.7], [0.55, 2.7], [0, 4]], GOLD); return; }
  b.ball(s(0.52), { color: '#8c2438', at: [0, s(2.9), s(0.8)], scale: [1.15, 0.95, 0.6] }, 10, 6); b.ball(s(0.34), { color: '#ff8a96', at: [0, s(2.62), s(0.98)], scale: [1, 0.5, 0.5] }, 8, 4);
  for (const q of [-1, 1]) { b.ball(s(0.2), { color: INK, at: [s(q * 0.42), s(4), s(0.9)], scale: [1, 1.5, 0.6] }, 8, 6); b.ball(s(0.08), { color: WHITE, at: [s(q * 0.42 + 0.06), s(4.14), s(1.02)] }, 5, 4); b.ball(s(0.22), { color: '#ff9c98', at: [s(q * 0.74), s(3.3), s(0.66)], scale: [1, 0.7, 0.5] }, 6, 4); }
});
// A round tower: six pipes around one that is higher, on a turned foot, held by a belt. The singing one looks to +z
const bundle = (b, R, h, up) => {
  const r = R / 2, e = R * 1.5, hoop = (rows, y) => loft(b, rows.map(([v, q, c]) => [y + v, e * q, e * q, c]), { seg: 16 });
  hoop([[0, 1, WOOD], [1, 1.06, LIME], [1.6, 1.06, WOOD], [1.6, 0]], 0); hoop([[0, 1.02, GOLD], [0.5, 1.02, LIME], [1.3, 1.02], [1.3, 0.8]], Math.max(h * 0.8 - r, 1.6 + r * 5));
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; pipe(b, Math.sin(a) * R, 1.6, Math.cos(a) * R, r, h - 1.6 - Math.min(i, 6 - i) * r * 0.8, { turn: a, sing: !i }); }
  pipe(b, 0, h * 0.5, 0, r * 1.1, h * 0.5 + up, { bare: 1 });
};
// A row of pipes on a wall. way(t) = their height from the left to the right end
const row = (b, wall, y, r, way) => onWall(b, wall, (_, l) => { const n = Math.round(l / r / 2.1); for (let i = 0; i < n; i++) pipe(b, (i + 0.5) * l / n, 0, -r * 0.55, r, way((i + 0.5) / n), { color: i % 2 ? SILVER : '#c3d3e6' }); }, y);
// A keyboard from u0 to u1, it lies at the height y. w = width of a key, d = its length
const keys = (b, u0, u1, y, w, d) => { const n = Math.round((u1 - u0) / w), k = (u1 - u0) / n; for (let i = 0; i < n; i++) { block(b, u0 + i * k + 0.06, y - 0.5, 0, u0 + (i + 1) * k - 0.06, y, d, WHITE); if (i && ![0, 3].includes(i % 7)) block(b, u0 + (i - 0.3) * k, y, 0, u0 + (i + 0.3) * k, y + w * 0.3, d * 0.6, INK); } };
// A note, 1 unit high, flat to +z
const note = (b, color) => { b.ball(0.2, { color, at: [0, 0.16, 0], scale: [1.2, 0.85, 0.5], rot: [0, 0, 0.4] }, 9, 6); b.box(0.07, 0.85, 0.1, { color, at: [0.19, 0.58, 0] }); b.box(0.36, 0.13, 0.1, { color, at: [0.33, 0.9, 0], rot: [0, 0, -0.5] }); };
// A lark, 1 unit high, looks to +z, its beak is wide open
const lark = (b) => {
  const o = { seg: 10, rows: 6 }; blob(b, [0, 0.42, 0], [0.27, 0.3, 0.42], BROWN, { ...o, rot: [-0.5, 0, 0] }); blob(b, [0, 0.4, 0.13], [0.23, 0.27, 0.33], CREAM, { ...o, rot: [-0.5, 0, 0] }); blob(b, [0, 0.8, 0.2], 0.21, BROWN, o);
  put(b, { at: [0, 0.95, 0.12], rot: [-0.5, 0, 0] }, () => cone(b, 0, 0, 0, 0.1, 0.25, BROWN, 5)); beam(b, [0, 0.3, -0.3], [0, 0.12, -0.75], 0.16, BROWN);
  for (const s of [-1, 1]) { blob(b, [s * 0.36, 0.55, -0.05], [0.26, 0.07, 0.2], OAK, { ...o, rot: [0, 0, s * 0.6] }); b.ball(0.04, { color: INK, at: [s * 0.13, 0.86, 0.36] }, 6, 4); beam(b, [0, 0.8, 0.36], [0, 0.8 + s * 0.09, 0.6], 0.07, GOLD); beam(b, [s * 0.1, 0, 0.05], [s * 0.1, 0.25, 0], 0.05, GOLD); }
  put(b, { at: [-0.1, 0.7, 0.85], scale: 0.7 }, () => note(b, GREEN));
};
export default {
  id: 'leipzig',
  name: { de: 'Trällerhalle', en: 'Warble Hall' }, hello: { de: 'TIRILI!', en: 'TWEET TWEET!' }, colors: [LIME, WHITE],
  look: { out: '#4fa045', wood: '#f0cb92', area: '#e8713f' },
  mood: { like: 'morning', top: '#2f78d4', low: '#a4d2f8', mist: ['#d8ecf8', 0.003, 6, 0.0005] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Flat green land with the riverside wood, the old town, and lines of music that run to the door
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86bd5e'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#95c96a' : '#6fae54');
    road(ground, [[-170, 0], [-40, 0]], 15, CREAM); road(ground, [[-200, -64], [-60, -84], [56, -59], [70, -30], [88, 14], [250, 50]], 10, '#3c9ad6');
    const wave = (x) => 68 + Math.sin(x / 26) * 5, line = (d) => Array.from({ length: 31 }, (_, i) => [i * 8 - 130, wave(i * 8 - 130) + d]);
    road(ground, line(0), 26, '#fff8e6'); for (let i = -2; i < 3; i++) road(ground, line(i * 4), 0.7, INK);
    for (let i = 0; i < 13; i++) { const x = i * 15 - 104, z = wave(x) + [4, 0, -4, 2, 6, -2][i % 6]; disc(ground, x, z, 2.7, 2, i % 3 ? INK : GREEN); road(ground, [[x + 2.3, z], [x + 2.3, z - 11], [x + 6, z - 8]], 0.9, i % 3 ? INK : GREEN); }
    const at = []; for (let i = 0; i < 22; i++) at.push({ at: [(i % 11) * 14 - 170, 0, -124 - (i % 2) * 22 - (i % 3) * 4], turn: rnd(-0.2, 0.2) });
    copies(land, at, (b) => gabled(b, { w: 11, h: 9, wall: CREAM, roof: '#b8523e' }));
    // the Old Town Hall: a long arcade, a row of gables, and the tower that is not in the middle
    put(land, { at: [44, 0, -150], turn: -0.3 }, (b) => {
      const Y = '#f2c46a', f = [[-36, 8], [36, 8]]; block(b, -36, 0, -8, 36, 15, 8, Y); arcade(b, f, { n: 14, h: 6, color: CREAM, edge: SHADE, pane: [b, DARK] }); windows(b, f, { n: 16, rows: 2, y: 7.4, gap: 3.8, w: 1.8, h: 2.4, color: INK });
      gableRoof(b, [-36, -8, 36, 8], { y: 15, h: 9, color: RED, ends: Y }); for (let i = 0; i < 6; i++) put(b, { at: [i * 12.6 - 31.5, 14, 4] }, () => gabled(b, { w: 8, h: 3, top: 5, floors: 1, wall: Y, roof: RED }));
      tower(b, { at: [-12, 9], parts: [[27, 4, Y], [1, 4.8, WHITE], [5, 3, Y]], roof: { kind: 'onion', color: '#4f9c86' } });
    });
    spread(rnd, 46, [-200, -210, 280, 170], (x, z) => free(x, z, 18) && Math.hypot(x - 126, z + 100) > 66 && Math.hypot(x - 44, z + 150) > 42 && !(x > 50 && x < 150 && z < 20) && !(z > 40 && z < 92 && x < 125) && !(z < 0 && z > -160 && x < 40), (x, z) => tree(land, x, z, rnd(1.5, 2.4), ['#4f9a48', '#63ad52']));
  },

  house({ shell, lamp, ground, pick, size, sign }) {
    const b = shell, x1 = pick(32, 41, 49), Z = pick(23, 28, 33.5), T = pick(14.5, 16.5, 20), n = size, up = 2.6, foot = n * up + 0.8, deep = pick(4.6, 3.6, 3), r = pick(1.9, 2, 2.1), gate = pick(8.5, 10, 11.5);
    field(ground, -37 - n * deep - 4, -Z - n * deep - 4, x1 + 5, Z + n * deep + 4, CREAM);
    block(b, -37, 0, -Z, x1, T, Z, CREAM); block(b, -37, T, -Z, x1, T + 0.62, Z, GREEN);
    const front = [[-37, -Z], [-37, Z]], side = [[-37, Z], [x1, Z]], far = [[x1, -Z], [-37, -Z]];
    // the keyboards: steps around the foot, open at the door
    for (const wall of [front, side, far]) onWall(b, wall, (_, l) => { for (const [a, e] of wall === front ? [[0.05, Z - 7], [Z + 7, l - 0.05]] : [[0, l]]) for (let k = 0; k < n; k++) {
      const y = (k + 1) * up, d = (n - k) * deep; block(b, a + 0.1, 0, -0.1 - k / 9, e - 0.1, y - 0.55, d - 0.3, k % 2 ? LIME : WOOD); put(b, { at: [0, 0, d - deep] }, () => keys(b, a + 0.6, e - 0.6, y, 2.8, deep)); for (const u of [a, e - 0.6]) block(b, u, 0, 0, u + 0.6, y + 0.8, d + 0.2, OAK);
    } });
    // rows and towers of pipes
    const marks = pick([], [0, 0.5, 1], [0, 0.25, 0.5, 0.75, 1]), R = pick(3, 3.8, 4.4), tops = pick([], [24, 30], [29, 34, 39.7]), low = T - foot + 1;
    const fill = (wall, at) => { const [[x, z], [p, q]] = wall, l = Math.hypot(p - x, q - z), m = at.length ? R * 1.3 / l : 0, go = (t) => [x + (p - x) * t, z + (q - z) * t]; (at.length ? at : [0, 1]).slice(1).forEach((t, i) => row(b, [go((at[i] || 0) + m), go(t - m)], foot, r, (v) => low + (at.length ? (2 * v - 1) ** 2 * 5 : Math.sin(v * PI) * 9))); };
    fill(front, size > 1 ? [0, 0.5, 1] : []); fill(side, marks); fill(far, marks);
    for (const s of [-1, 1]) marks.forEach((t, i) => put(b, { at: [-37 + t * (x1 + 37), 0, s * Z], turn: t ? (s > 0 ? 0 : PI) : -PI / 2 + s * PI / 4 }, () => { const h = s < 0 ? tops[0] - 2 : tops[Math.min(i, marks.length - 1 - i)]; bundle(b, R, h, 3); if (size > 2) put(b, { at: [0, h * 0.8 - 1.5, R * 1.5] }, () => extrude(b, starOf(5, 2.4), { to: 0.5, color: GOLD, edge: WOOD })); if (i % 2 < 1 && s > 0) put(b, { at: [0, h + 3, 0], scale: 5 }, lark); }));
    // ranks of pipes as the roof, the highest in the middle
    const c = (x1 - 37) / 2, w = pick(4, 4.6, 5), A = pick(9, 14, 21); for (let i = -7; i < 8; i++) for (let k = -2; k < 3; k++) { const x = c + i * w, z = k * Z / 3.1, v = Math.cos(i / 7.5 * PI / 2) * Math.cos(k / 3.1 * PI / 2); if (v > 0.1) pipe(b, x, T, z, w * 0.42, 2 + A * v, { seg: 8, bare: 1 }); }
    // the door, the middle tower over it, and the name on a sheet of music
    arcade(b, [[-37.04, -9], [-37.04, 9]], { n: 1, h: gate, depth: 6, pier: 0.38, spring: 0.3, color: WOOD, edge: OAK, pane: [lamp, '#ffdc8a'] }); block(b, -43.6, gate, -9.6, -33, gate + 0.9, 9.6, GREEN);
    put(b, { at: [-35.5, gate, 0], turn: -PI / 2 }, () => { const h = pick(13.2, 17, 18.5); bundle(b, pick(3.9, 4.8, 5.2), h, 2); put(b, { at: [0, h + 2, 0], scale: pick(4.4, 5.2, 5.6) }, lark); });
    sign({ at: [-43.4, gate + 2.9, 0], w: 18, h: 3.4, back: GREEN });
    if (size < 2) put(b, { at: [0, 9, Z + 2] }, () => { b.ball(4, { color: GOLD, at: [0, 0, 0], scale: [1, 1, 0.5] }); path(b, [[0, 0, 0], [0, 0, 3], [7, 5, 3], [7, 5, 5.6]], 1.5, RED); });
  },

  landmark: {
    name: { de: 'Völkerschlachtdenkmal', en: 'Monument to the Battle of the Nations' }, at: [130, -112], scale: 1.06, turn: -0.45,
    build({ land, glow }) {
      const b = land, box = (x, y0, y1, z, c) => block(b, -x, y0, -z, x, y1, z, c);
      box(32, 5, 6, 17, SHADE); box(31, 0, 5.1, 16, STONE); box(24, 5.9, 11, 14, STONE); box(25, 10.9, 12, 15, SHADE);
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) block(b, s * 20 - 7, 0, 14, s * 20 + 7, 5.7 - i * 0.7, 18 + i * 1.6, i % 2 ? SHADE : STONE);
      // the mighty block with slanting walls and one great arch on every side
      loft(b, [[12, 15, 15, STONE], [29, 12, 12, SHADE], [30.5, 12.8, 12.8, SHADE], [30.5, 0, 0]], { e: 0, seg: 8 });
      for (let i = 0; i < 4; i++) put(b, { turn: i * PI / 2 }, () => { arcade(b, [[-9, 12], [9, 12]], { n: 1, y: 12, h: 16, depth: 3.4, pier: 0.3, spring: 0.5, color: STONE, edge: SHADE, pane: [b, DARK] }); for (let k = 0; k < 4; k++) block(b, k * 5 - 9, 30, 8, k * 5 - 6, 41, 10.6, SHADE); });
      // the hall with its pillars and the round top in steps
      tower(b, { at: [0, 0], y: 30, seg: 16, parts: [[11.05, 9, DARK], [1.6, 12, SHADE], [3, 10.6, STONE, 10], [3, 8.6, STONE, 7.6], [2.4, 6, STONE, 5], [1, 5.6, SHADE]] });
      // the long pool
      block(b, -15, 0, 30, 15, 0.8, 76, SHADE); block(glow, -13, 0.8, 32, 13, 0.9, 74, '#3f86b8');
      for (const s of [-1, 1]) { block(b, s * 24 - 5, 0, 30, s * 24 + 5, 2.5, 76, '#5f9f50'); for (let i = 0; i < 6; i++) tree(b, s * 24, 34 + i * 8, 1, ['#3f8446']); }
    },
  },

  // Seats like keys in green, and a keyboard along the front of the upper tier
  stands({ tier, pick, size, rail, ribbon }) {
    const sides = ['left', 'right'], paint = (u, k) => (Math.round(u / 0.98 + 40) % 8 ? [LIME, GREEN, '#b9e67e'][k % 3] : INK), o = { run: 1, paint, color: [WOOD, '#e6bd82'], edge: WHITE, corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); ribbon(d - 0.06, y - 0.5, 0.9, [WHITE, INK, WHITE, INK, WHITE, WHITE, INK, WHITE], { sides, len: 0.7 }); rail(d, y + 0.9, GOLD, { sides, t: 0.14 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, m = pick(2.3, 4, 6.2), low = pick(1.2, 4.9, 5), q = pick(6, 9, 14);
    r.plain({ color: CREAM, side: WOOD, band: GREEN, y: H - 0.6, h: 1.2 });
    r.mural({ from: q, to: 2 * Z - q, y0: low, y1: low + pick(6.6, 7.4, 9), frame: OAK, out: 0.7 });
    r.niche(walls, (b) => bundle(b, m * 0.54, H - 3, 2), { m });
    for (const s of ['left', 'right']) r.on(s, (b, l) => {
      put(b, { at: [0, pick(7, 9, 11.5), 0.1], rot: [PI / 2, 0, 0] }, () => keys(b, 15, l, 0.5, 1.9, 2.4));
      const t = pick(7.2, 9.2, 11.7); row(b, [[18, 0.2], [l - 4, 0.2]], t, 1.25, (v) => H - t - 1.2 - Math.sin(v * PI) * 2);
    });
    // a roof of bent wood like the inside of a violin, and five lines of light with notes
    r.shell((u, v) => Math.sin(v * PI) * 4, { color: (i, k) => (k % 2 ? '#c98a4a' : '#d9a05c'), end: CREAM }); r.arches({ color: OAK, foot: H - 1, w: 0.5, step: 8 });
    for (let i = -2; i < 3; i++) lamps.box(66, 0.14, 0.4, { color: '#fff6dc', at: [X - 35, H - 0.6, i * 3.2] });
    for (let i = 0; i < 9; i++) put(lamps, { at: [i * 7 - 26, H - 0.8, (i * 3 % 5 - 2) * 3.2], rot: [PI / 2, 0, 0], scale: 4 }, (b) => note(b, i % 2 ? LIME : GOLD));
  },

  // Larks on lines of music over the roofs of the city
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9be8', '#fff0cc'); disk('#ffe27a', 880, 60, 30);
    for (let i = 0; i < 5; i++) poly(WHITE, Array.from({ length: 33 }, (_, k) => [k * 32, 26 + i * 15 + Math.sin(k / 4) * 12]), 3);
    for (let i = 0; i < 8; i++) { const x = 60 + i * 128, y = 56 + Math.sin(x / 128) * 12 + (i % 3 - 1) * 15; if (Math.abs(x - 512) < 70) continue; if (i % 2) { disk(INK, x, y, 12, 9); poly(INK, [[x + 10, y], [x + 10, y - 42], [x + 26, y - 30]], 5); } else { disk(BROWN, x, y - 14, 22, 14); disk(CREAM, x + 5, y - 9, 15, 9); disk(BROWN, x + 18, y - 28, 11); poly(BROWN, [[x - 16, y - 16], [x - 40, y - 26]], 9); poly(GOLD, [[x + 40, y - 38], [x + 27, y - 28], [x + 40, y - 22]], 4); disk(INK, x + 21, y - 31, 2.5); } }
    disk('#6fae54', 512, 300, 760, 90);
    for (let i = 0; i < 24; i++) { const x = (i * 173) % w, y = 214 + i % 3 * 7; if (Math.abs(x - 512) > 130) { box(i % 2 ? CREAM : '#f2c46a', x - 20, y, 40, 40); poly(RED, [[x - 26, y + 2], [x, y - 26], [x + 26, y + 2]]); box(INK, x - 10, y + 10, 7, 11); box(INK, x + 4, y + 10, 7, 11); } }
    box('#f2c46a', 150, 186, 200, 56); poly(RED, [[142, 188], [160, 160], [340, 160], [358, 188]]); for (let i = 0; i < 9; i++) { disk(INK, 162 + i * 22, 234, 7, 12); box(INK, 158 + i * 22, 196, 8, 14); } for (let i = 0; i < 5; i++) poly('#f2c46a', [[160 + i * 40, 186], [175 + i * 40, 152], [190 + i * 40, 186]]); box('#f2c46a', 212, 124, 28, 70); poly('#4f9c86', [[208, 126], [226, 92], [244, 126]]);
    for (const [c, x, y, k] of [[STONE, 110, 220, 40], [SHADE, 116, 214, 7], [STONE, 84, 194, 22], [SHADE, 90, 188, 7]]) box(c, 512 - x, y, x * 2, k);
    poly(STONE, [[454, 190], [466, 124], [558, 124], [570, 190]]); disk(DARK, 512, 156, 24, 22); box(DARK, 488, 156, 48, 32); box(DARK, 478, 84, 68, 40); for (let i = 0; i < 6; i++) box(SHADE, 474 + i * 13, 84, 8, 40); box(SHADE, 462, 120, 100, 8); box(SHADE, 466, 78, 92, 8); box(STONE, 474, 64, 76, 14); box(STONE, 484, 52, 56, 13); box(STONE, 494, 42, 36, 11);
    poly('#3f86b8', [[480, 228], [544, 228], [580, h], [444, h]]);
  },
};
