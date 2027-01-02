// Trondheim: the Thronsaal. The kings of Norway were crowned here, so the stadium is a throne for a king as tall as a mountain:
// the seat with its cushion is the roof of the hall, the arms end in two carved bears, and behind them rises the back rest with a golden sun. The blue cloak of the king hangs over it down into the snow.
// Inside it is padded like a throne: red velvet with golden buttons, carved beams, crowns as lamps, and a giant chair in both corners.
import { arcade, blob, block, brush, cone, copies, disc, extrude, field, fir, gabled, hill, loft, nave, onWall, post, put, quad, ringOf, road, sheet, spread, starOf, tower, tube, wallsOf, wheel, windows } from '../kit/parts.js';

const PI = Math.PI, RED = '#d42a3a', WINE = '#a81c30', BLUE = '#1f5fc0', GOLD = '#f6b92c', WHITE = '#ffffff', WOOD = '#8a5230', DARK = '#57321f', PINE = '#b87844', INK = '#2a1c1c', LIT = '#ffc45a';
const STONE = '#a4b0a4', SHADE = '#76857c', DEEP = '#3c4a4c', GREEN = '#2f8a6c', SNOW = '#f2f6fd', ICE = '#d6e2f2', RIVER = '#3c8ccc', FIGURE = '#dfe6d8', PALE = '#bcc6b8', HILL = '#8fa4c4', FIR = '#2f6a52', YOLK = '#ffd970', SUN = '#ffe29a', TOWN = ['#c8402f', '#e8b040', '#f2ead8', '#3f7f6a', '#b8603a'];

// The back rest of a throne, 52 m wide and 36 m high, front to +z. The same outside and in the corners of the hall
const edge = (m, up = 0) => [[22, 0], [22, 23], [19, 27], [11, 28.5], [7, 32.5], [0, 35], [-7, 32.5], [-11, 28.5], [-19, 27], [-22, 23], [-22, 0]].map(([x, y]) => [x * (1 - m / 22), 16 + up + (y - 16) * (1 - m / 17)]);
const star = (b, x, y, r, z, n = 5, q = r * 0.45) => extrude(b, starOf(n, r, q).map(([u, v]) => [u + x, v + y]), { from: z - 1, to: z, color: GOLD });
const rest = (b, snow) => {
  if (snow) extrude(b, edge(0.2, 1.2), { from: -4.6, to: -0.6, color: WHITE });
  for (const [m, z, c] of [[0, 0, WOOD], [1.8, 0.5, GOLD], [2.6, 0.9, RED]]) extrude(b, edge(m), { from: -5, to: z, color: c });
  for (const [r, z, c] of [[10, 1.3, GOLD], [9.2, 1.6, BLUE]]) extrude(b, ringOf(24, { z: 18, rx: r }), { from: 0, to: z, color: c });
  star(b, 0, 18, 8, 2.4, 12, 5); b.ball(4, { color: YOLK, at: [0, 18, 2.2], scale: [1, 1, 0.4] }, 14, 8);
  for (const s of [-1, 1]) {
    for (const y of [6, 23]) star(b, s * 14, y, 2.4, 1.6);
    tower(b, { at: [s * 23.5, -2.5], seg: 10, parts: [[13, 2.6, WOOD], [1.4, 3.2, GOLD], [13, 2.2, DARK, 2.6], [1.4, 3.2, GOLD]] }); b.ball(2.9, { color: GOLD, at: [s * 23.5, 31, -2.5] }, 12, 8);
  }
};
// A carved head of a bear, 2 units high, looks to +z
const bear = (b) => {
  blob(b, [0, 0, 0], [1, 0.92, 0.95], WOOD, { e: 2.3 }); blob(b, [0, -0.28, 0.85], [0.5, 0.4, 0.55], PINE); blob(b, [0, -0.06, 1.32], [0.24, 0.17, 0.15], INK);
  for (const s of [-1, 1]) {
    b.ball(0.36, { color: WOOD, at: [s * 0.74, 0.76, 0], scale: [1, 1, 0.6] }, 12, 8); b.ball(0.22, { color: PINE, at: [s * 0.74, 0.76, 0.14], scale: [1, 1, 0.6] }, 8, 6);
    b.ball(0.15, { color: INK, at: [s * 0.42, 0.26, 0.8] }, 9, 7); b.ball(0.055, { color: WHITE, at: [s * 0.42 + 0.04, 0.32, 0.93] }, 5, 4);
  }
};
// Golden tassels in the coordinates of a wall
const fringe = (b, l, y, h, w) => { const n = Math.round(l / w), r = l / n * 0.46; block(b, 0, y - 0.2 * h, 0, l, y, h * 0.16, GOLD); for (let i = 0; i < n; i++) { const u = (i + 0.5) * l / n, d = h * 0.1; quad(b, [u - r / 2, y - h, d], [u + r / 2, y - h, d], [u + r, y, d], [u - r, y, d], i % 2 ? GOLD : YOLK); } };

export default {
  id: 'trondheim',
  name: { de: 'Thronsaal', en: 'The Throne Hall' }, hello: { de: 'HEI, DU!', en: 'HEI, DU!' }, colors: [RED, BLUE],
  look: { out: '#2460b0', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'winter', top: '#2c54a8', low: '#ffc9a0', mist: ['#e4d8ea', 0.004, 7, 0.0008] }, light: 'warm', floor: 'gold',
  hall: () => ({ x: 42, z: 31, h: 20 }),

  // Snow, the fjord, the river Nidelva around the cathedral, and the coloured wooden warehouses on their stilts
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#e6edf8'); for (let i = 0; i < 24; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), 14, i % 2 ? SNOW : ICE);
    field(ground, -720, -520, 720, -262, RIVER);
    for (const [m, c] of [[5, WHITE], [0, RIVER]]) road(ground, [[-420, -60], [-190, -96], [-60, -88], [30, -66], [110, -62], [160, -96], [160, -170], [60, -270]], 20 + m, c);
    for (const [w, c] of [[16, ICE], [9, GOLD], [7.8, RED]]) road(ground, [[-145, 0], [-34, 0]], w, c);
    for (const x of [-230, -60, 110, 300]) hill(land, x, -380, { rx: 130, rz: 60, h: 26 + x / 15, color: HILL, cap: WHITE });
    TOWN.forEach((wall, k) => copies(land, [0, 1, 2, 3, 4].map((i) => ({ at: [-196 + (i * 5 + (k * 2 + i) % 5) * 9.4, 0, k % 2 - 117 + i * i] })), (b) => { gabled(b, { h: 12, top: 5, wall, roof: SNOW, floors: 3, panes: LIT }); block(b, -4.6, 0, -5.2, 4.6, 2.6, 5.2, DARK); }));
    // the footstool
    put(land, { at: [-64, 0, 44], turn: -0.9 }, (b) => { for (const x of [-6, 6]) for (const z of [-4, 4]) post(b, x, 0, z, 1, 4, GOLD); block(b, -7.4, 3.6, -5.4, 7.4, 5, 5.4, GOLD); blob(b, [0, 5.4, 0], [7.2, 2, 5.2], RED, { e: 4 }); });
    spread(rnd, 80, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && Math.hypot(x - 96, z + 130) > 52 && !(z < -40 && x < 190 && z > -128) && !(x < -40 && Math.abs(z) < 56), (x, z, i) => fir(land, x, z, rnd(1.4, 2.4), i % 3 ? FIR : '#dfeaf4'));
  },

  house({ ground, shell, lamp, sign }) {
    const walls = wallsOf(-37, -31, 24, 31), low = wallsOf(-31, -25, 20, 25);
    extrude(ground, ringOf(40, { x: 6, rx: 62, rz: 51, e: 4 }), { axis: 'y', to: 0, color: ICE });
    // the hall under the seat, with lit arches, and the gate
    for (const k in low) arcade(shell, low[k], { n: 7, h: 8.9, pier: 0.5, color: DARK, pane: [lamp, LIT] });
    arcade(shell, [[-35, -10], [-35, 10]], { n: 1, h: 8.8, pier: 0.34, spring: 0.3, color: RED, edge: GOLD, pane: [lamp, SUN] });
    for (const s of [-1, 1]) {
      // four legs, in front with the paws of a bear
      for (const x of [-32, 19]) tower(shell, { at: [x, s * 27], seg: 12, parts: [[1.6, 4.4, GOLD], [5.4, 2.6, WOOD, 3.6], [2, 4.2, GOLD]] });
      blob(shell, [-36, 1.8, s * 27], [6.4, 3.4, 5.4], WOOD, { e: 2.6, low: -0.5 }); for (const q of [-3.2, 0, 3.2]) blob(shell, [-41, 1.3, s * 27 + q], [2.6, 2.1, 1.6], PINE, { low: -0.5 });
      // the arms: turned bars, a soft pad, and the bear
      for (let x = -32; x < 20; x += 8) tower(shell, { at: [x, s * 28], y: 13, seg: 8, parts: [[3, 1, PINE, 1.6], [1, 2, GOLD], [4, 1.5, PINE]] });
      block(shell, -36, 20, s * 28 - 3.4, 20, 22.4, s * 28 + 3.4, WOOD); blob(shell, [-7, 22.6, s * 28], [25, 1.7, 3], RED, { e: 4 });
      put(shell, { at: [-35, 24, s * 28], turn: -PI / 2 - s * 0.12, scale: 5.8 }, bear);
      // torches beside the gate
      post(shell, -39, 0, s * 13, 0.4, 6.4, DARK, 1.1); cone(lamp, -39, 6.4, s * 13, 1.3, 4, LIT);
    }
    // the seat, its golden tassels and the cushion
    block(shell, -37, 8.5, -31, 24, 13.5, 31, WOOD); for (const k of ['front', 'side']) onWall(shell, walls[k], (b, l) => { for (let u = 4; u < l; u += 6) if (k !== 'front' || Math.abs(u - l / 2) > 15) star(b, u, 10.5, 1.1, 0.3, 4); fringe(b, l, 14.3, 2.2, 1.3); });
    blob(shell, [-8, 15, 0], [27.5, 5.6, 24], RED, { e: 4.5, seg: 40, rows: 16 }); tube(shell, [...ringOf(28, { x: -8, rx: 27.7, rz: 24.2, e: 4.5 }), [19.7, 0]].map(([x, z]) => [x, 15, z]), 0.7, GOLD);
    for (const x of [-24, -10, 4]) for (const z of [-13, 0, 13]) shell.ball(1.3, { color: GOLD, at: [x, 20.4, z], scale: [1, 0.5, 1] }, 9, 5);
    put(shell, { at: [15, 12, 0], turn: -PI / 2, rot: [-0.12, 0, 0], scale: [1, 0.96, 1] }, (b) => rest(b, 1));
    // the cloak of the king hangs over the back rest and lies in the snow
    sheet(shell, [21, -39.7, 56, 39.7], { y: 0.5, nx: 16, nz: 40, height: (u, v) => { const z = Math.abs(v * 80 - 40) / (22 + 13 * u); return Math.max(0, 1 - z ** 5) * (2 + 34 * (1 - u) ** 1.6) + (Math.sin(v * 50 + u * 3) + 1) * Math.min(0.5, u); }, color: (i, k) => i > 14 || k < 2 || k > 37 ? ((i + k) % 4 ? WHITE : INK) : (i + k * 3) % 11 ? BLUE : GOLD });
    sign({ at: [-37.9, 11, 0], w: 27, h: 4.2, back: WINE, ink: SUN });
  },

  landmark: {
    name: { de: 'Nidarosdom', en: 'Nidaros Cathedral' }, at: [96, -130], turn: -0.35,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const o = { w: 15, l: 62, h: 17, rise: 10, n: 8, color: STONE, shade: SHADE, roof: GREEN, lit: [glow, LIT] }, arches = { depth: 1.5, pier: 0.3, color: PALE, edge: SHADE, point: true }; nave(land, o);
      put(land, { at: [-20, 0, -36], turn: -PI / 2 }, (b) => nave(b, { ...o, w: 12, l: 40, n: 5 }));
      // the tower in the middle with its green spire
      const pins = (x, z, r, y, c) => { for (const a of [-r, r]) for (const e of [-r, r]) tower(land, { at: [x + a, z + e], y, parts: [[3, 1, SHADE]], roof: { h: 4, color: c } }); for (const w of Object.values(wallsOf(x - r, z - r, x + r, z + r))) windows(land, w, { n: 2, y: y - 9, h: 7, round: 'point', color: DEEP }); };
      tower(land, { at: [0, -36], parts: [[28, 5, STONE], [1, 5.6, SHADE]], roof: { h: 20, color: GREEN } }); pins(0, -36, 5, 28, GREEN);
      // the wide front: rows of kings and bishops in their niches
      block(land, -19, 0, -4, 19, 21, 2, STONE);
      [[7.6, 6, 15], [14, 6.4, 15]].forEach(([y, h, n]) => {
        block(land, -19.4, y - 0.8, 1, 19.4, y, 3.6, SHADE); arcade(land, [[-19, 2], [19, 2]], { ...arches, n, y, h, depth: 0.9, pane: [land, DEEP] });
        for (let i = 0; i < n; i++) { const x = (i + 0.5) * 38 / n - 19; post(land, x, y, 3, 0.75, 3.5, FIGURE, 0.4, 6); land.ball(0.5, { color: FIGURE, at: [x, y + 4, 3] }, 6, 4); }
      });
      for (const x of [-9, 0, 9]) { const w = x ? 3.2 : 5; arcade(land, [[x - w, 2], [x + w, 2]], { ...arches, n: 1, h: w + 2.6, spring: 0.3, pane: [land, DARK] }); }
      // the round window between two towers, and the gable above it
      extrude(land, [[-7.5, 14], [7.5, 14], [7.5, 25], [0, 34], [-7.5, 25]], { to: 4, color: STONE, edge: SNOW });
      extrude(glow, ringOf(24, { z: 20.2, rx: 5.6 }), { to: 4.3, color: BLUE }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; glow.ball(0.95, { color: i % 2 ? RED : GOLD, at: [Math.sin(a) * 4, 20.2 + Math.cos(a) * 4, 4.3], scale: [1, 1, 0.3] }, 7, 4); }
      put(land, { at: [0, 20.2, 4.4] }, (b) => wheel(b, { r: 5.8, n: 12, t: 0.8, color: FIGURE }));
      for (const s of [-1, 1]) {
        tower(land, { at: [s * 15, -2], parts: [[21, 5, STONE], [1, 5.5, SHADE], [10, 4.7, STONE], [1, 5.3, SHADE]], roof: { h: 7, color: GREEN } });
        pins(s * 15, -2, 4.7, 32, SHADE);
      }
    },
  },

  // Every seat is a small throne: red, with a blue band that runs across
  stands({ tier, rail, solid, niche, chair }) {
    const sides = ['left', 'right'], paint = (u, row, side) => Math.abs((((side === 'far' ? u : u - 4) + row * 1.6 + 40) % 14) - 7) < 1.6 ? BLUE : RED;
    const o = { run: 1, color: ['#9a6440', WOOD], edge: GOLD, corner: false, seat: (p, f, { u, side, row }) => {
      const [x, y, z] = p, s = Math.sin(f), q = Math.cos(f), P = (a, h) => [x + q * a - s * 0.3, y + h, z - s * a - q * 0.3];
      chair(p, f, paint(u, row, side)); quad(solid, P(-0.26, 0.76), P(0.26, 0.76), P(0, 1.14), P(0, 1.14), GOLD);
    } };
    const low = tier({ rows: 6, rise: 0.58, ...o }); rail(low.d + 0.5, low.y + 1, WOOD, { t: 0.8 });
    tier({ at: low.d + 0.9, rows: 4, y: low.y + 3, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.85, low.y + 3.6, GOLD, { sides, t: 0.3 });
    for (const s of sides) onWall(solid, s === 'left' ? [[-16, -22], [25, -22]] : [[25, 22], [-16, 22]], (b, l) => fringe(b, l, low.y + 3, 1.5, 0.75));
    // the two giant thrones beside the goal, each one with five fans on its cushion
    for (const q of [-1, 1]) block(solid, 25.2, 0, q * 23.1 - 7.9, 42, 0.5, q * 23.1 + 7.9, WINE);
    niche(solid, (b, q, sit) => {
      put(b, { at: [0, 2.6, -4.4], scale: 0.2 }, rest);
      for (const s of [-1, 1]) { for (const z of [-4, 1.6]) tower(b, { at: [s * 4.9, z], y: 0.5, seg: 8, parts: [[0.5, 0.9, GOLD], [1.8, 0.6, WOOD, 0.7]] }); block(b, s * 4.9 - 0.6, 3, -4.4, s * 4.9 + 0.6, 5.6, 1.8, WOOD); put(b, { at: [s * 4.9, 5.9, 2], scale: 1.05 }, bear); }
      block(b, -5.4, 2.2, -4.6, 5.4, 3.1, 2.2, WOOD); blob(b, [0, 3.3, -1], [4.2, 0.7, 3.1], RED, { e: 4 }); for (const x of [-3, -1.5, 0, 1.5, 3]) sit(x, 3.95, -0.4);
    }, { m: 6 });
  },

  // Padded walls: velvet with golden buttons above a wooden panel. The cushion of the seat is the ceiling, between dark beams
  room(r) {
    const { X, Z, H, walls, lamps, beams } = r;
    r.plain({ color: WINE });
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => {
      const w = 4, h = 4; for (let y = 0; 4 + y * h < H; y++) for (let i = 0; i * w < Math.min(l - 1, 72); i++) { const x = s === 'left' ? l - i * w - w / 2 : i * w + w / 2, v = 4 + y * h, m = [x, v + h / 2, 0.45], c = [[x - w / 2, v, 0.02], [x + w / 2, v, 0.02], [x + w / 2, v + h, 0.02], [x - w / 2, v + h, 0.02]]; c.forEach((p, k) => quad(b, p, c[(k + 1) % 4], m, m, [WINE, '#d8354a', '#e8505c', RED][k])); b.box(0.36, 0.36, 0.2, { color: GOLD, at: [x + w / 2, v, 0.1], rot: [0, 0, PI / 4] }); }
      block(b, 0, 0, 0, l, 4, 0.5, PINE);
    });
    r.mural({ from: 13, to: 2 * Z - 13, y0: 5.2, y1: 14.2, frame: GOLD, out: 0.8 }); r.band(H - 0.6, 1.2, GOLD, { t: 0.9 });
    r.shell((u, v) => 1.6 - Math.abs(Math.sin(u * 7 * PI)) * 1.2, { y: H, nx: 28, nz: 10, color: (i, k) => (i + k & 1 ? '#c8303c' : '#dc4450'), end: WOOD });
    for (let x = -26; x < X; x += 9) for (const [w, h, y, color] of [[0.9, 1.1, 0.2, WOOD], [1.1, 0.2, 0.8, GOLD]]) beams.box(w, h, Z * 2, { color, at: [x, H - y, 0] });
    // crowns of light
    for (let x = -21.5; x < X - 6; x += 9) for (const z of [-15, 0, 15]) { loft(lamps, [[0, 1.9, 1.9, SUN], [0.8, 2.1, 2.1]], { seg: 10, at: [x, H - 3.4, z] }); for (const [a, e] of ringOf(10, { x, z, rx: 2 })) cone(lamps, a, H - 2.7, e, 0.5, 1.4, SUN, 4); }
  },

  // A king in handball shoes throws the ball past the cathedral
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g), SKIN = '#f0c094';
    sky(w, h, '#3f7fd8', '#ffe2c4'); disk(SUN, 800, 60, 28);
    for (const x of [90, 330, 690, 930]) { const y = 60 + x % 50; poly(HILL, [[x - 200, 210], [x, y], [x + 200, 210]]); poly(WHITE, [[x - 60, y + 42], [x, y], [x + 60, y + 42]]); }
    box(SNOW, 0, 196, w, 60); box(RIVER, 640, 212, w, 30);
    for (let i = 0; i < 9; i++) {
      let x = 20 + i * 47; for (const q of [0, 22]) poly(FIR, [[x - 20, 206 - q], [x, 160 - q], [x + 20, 206 - q]]);
      if (i < 7) { x += 670; box(TOWN[i % 4], x, 150, 44, 62); poly(WHITE, [[x - 3, 150], [x + 22, 124], [x + 47, 150]]); for (const q of [8, 26]) for (const y of [158, 182]) box(DEEP, x + q, y, 10, 13); }
    }
    // the cathedral
    box(STONE, 490, 84, 44, 90); poly(GREEN, [[486, 86], [512, 4], [538, 86]]); box(STONE, 430, 130, 164, 82); for (const x of [426, 560]) { box(STONE, x, 90, 38, 122); poly(GREEN, [[x - 3, 92], [x + 19, 60], [x + 41, 92]]); for (const q of [8, 22]) box(DEEP, x + q, 98, 8, 26); }
    poly(PALE, [[480, 140], [512, 90], [544, 140]]); disk(FIGURE, 512, 134, 21); disk(BLUE, 512, 134, 17); disk(GOLD, 512, 134, 12); disk(RED, 512, 134, 6);
    for (let i = 0; i < 15; i++) { const x = 432 + i * 11.2; box(DEEP, x, 162, 7, 20); box(FIGURE, x + 1.5, 166, 4, 14); } for (const x of [460, 512, 564]) { disk(DARK, x, 198, 10); box(DARK, x - 10, 198, 20, 14); }
    // the king
    poly(BLUE, [[196, 118], [110, 200], [150, 226], [232, 190], [240, 118]]);
    for (const [c, l, ...p] of [[INK, 17, [206, 196], [182, 222], [150, 222]], [INK, 17, [228, 196], [262, 212], [276, 236]], [WHITE, 15, [143, 216], [146, 232]], [WHITE, 15, [272, 240], [298, 240]], [RED, 17, [238, 128], [286, 96]], [RED, 17, [196, 128], [164, 156]]]) poly(c, p, l);
    poly(RED, [[190, 118], [244, 118], [248, 200], [188, 200]]); disk(SKIN, 292, 90, 11); disk(SKIN, 160, 160, 10); disk(GOLD, 312, 66, 20); poly(BLUE, [[296, 58], [312, 70], [330, 62]], 5);
    disk(SKIN, 218, 88, 31); disk(WOOD, 218, 108, 27, 18); disk(SKIN, 222, 96, 15, 9); for (const x of [212, 234]) disk(INK, x, 84, 4, 5); poly(INK, [[214, 98], [223, 103], [232, 98]], 3); poly(GOLD, [[188, 70], [182, 32], [202, 50], [218, 24], [234, 50], [254, 32], [248, 70]]);
  },
};
