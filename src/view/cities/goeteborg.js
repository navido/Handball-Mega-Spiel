// Gothenburg: the Geweih-Halle. The old quarter Haga is famous for giant cinnamon buns, and the moose love them. So the stadium is their log house:
// its gable is the face of a moose, a cinnamon bun is the nose and the door, and the roof wears the biggest antlers of the north. Only the big size exists.
// Inside it is a warm house of logs, and in both corners beside the goal stands a carved moose with lamps on its antlers.
import { blob, block, brush, copies, disc, extrude, fir, gabled, gableRoof, hill, loft, onWall, post, put, ringOf, road, sheet, sidesOf, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, YELLOW = '#ffd23f', INK = '#2b2b33', WHITE = '#ffffff', CREAM = '#fff0cc', RED = '#a83226', ROSE = '#b53c2c', DARK = '#8a2620', HORN = '#f2d08c', BONE = '#c8975a', DOUGH = '#e9a854', CINNAMON = '#8a4a22';
const FUR = '#9a5c34', SNOUT = '#c98d58', BARK = '#6e452c', PINE = '#dba565', HONEY = '#c98d4c', LIT = '#ffdf80', PANE = '#2f4a70', STONE = '#a3a5a6', SHADE = '#74787e', GOLD = '#ffc21f', RIVER = '#3a86b8', FIR = '#2f6a48', TOWN = ['#f4d98a', '#f6ead0', '#d99a58', '#b8c8b0'], BIRCH = ['#f0b62e', '#ffd04a', '#e0952c'];
const both = [-1, 1];

// The half of the antlers on the side s, a shovel with seven points. It grows from the origin to s * x and up, 17 wide and 13 high. lamp = a Builder for lamps on the points
const antler = (b, s, lamp) => {
  extrude(b, [[2, -0.7], [6, -0.5], [10, 1.2], [13, 4.4], [14, 8.4], [11.4, 8.8], [7.6, 6.2], [4.6, 2.8], [2, 1]].map(([x, y]) => [x * s, y]), { from: -0.6, to: 0.6, color: HORN, edge: BONE });
  tube(b, [[-0.5 * s, -0.8, 0], [3.4 * s, 0.4, 0]], 1, BONE);
  for (const [x, y, u, v] of [[5, 2.6, 4.4, 7.6], [7.4, 5, 6.9, 10.4], [10, 7, 9.9, 12.6], [12.8, 7.6, 13.6, 13.2], [13, 6, 17, 9.4], [12, 3.6, 16.6, 4.8], [9.6, 1.6, 14.2, 0.6]]) {
    tube(b, [[x * s, y, 0], [(x + u) / 2 * s, (y + v) / 2 - 0.3, 0.5], [u * s, v, 1.1]], [0.95, 0.72, 0.2], HORN, { seg: 7 }); if (lamp) lamp.ball(0.62, { color: LIT, at: [u * s, v + 0.3, 1.1] }, 6, 4);
  }
};
// A cinnamon bun, looks to +z: a coil of dough with dark cinnamon between, and pearls of sugar
const bun = (b, r, n = 3) => {
  blob(b, [0, 0, 0], [r, r, r * 0.2], CINNAMON, { e: 2.4, rows: 8 }); const w = r * 0.42 / n;
  tube(b, Array.from({ length: n * 11 + 1 }, (_, i) => { const a = i / 11 * PI * 2, q = (r - w) * (1 - i / (n * 11 + 3)); return [Math.cos(a) * q, Math.sin(a) * q, r * (0.17 + i / n / 110)]; }), w, DOUGH, { seg: 7 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = r * 0.95 * Math.sqrt((i + 1) / 27); b.box(r * 0.055, r * 0.055, r * 0.055, { color: WHITE, at: [Math.cos(a) * q, Math.sin(a) * q, r * 0.2 + w * 0.8]  }); }
};
const ring = (b, x, y, z, r, c, t = 0.3) => extrude(b, ringOf(20, { x, z: y, rx: r }), { from: z, to: z + t, color: c });
// The head of a moose, its middle at a height of 6.6, looks to +z. Then a carved moose from the chest up, about 10 high
const o = { seg: 12, rows: 8 }, head = (b, lamp) => {
  blob(b, [0, 7, 0.5], [1.75, 1.8, 2.1], FUR, o); blob(b, [0, 5.9, 2.7], [1.6, 1.55, 1.9], SNOUT, { ...o, e: 2.5 });
  for (const s of both) {
    blob(b, [s * 0.7, 6.3, 4.45], [0.3, 0.42, 0.2], BARK, { seg: 7, rows: 5 }); blob(b, [s * 1.1, 7.7, 2], [0.5, 0.6, 0.35], WHITE, { seg: 9, rows: 6 }); blob(b, [s * 1.1, 7.7, 2.3], [0.28, 0.38, 0.16], INK, { seg: 8, rows: 5 });
    blob(b, [s * 2.5, 7.6, -0.1], [1.2, 0.55, 0.4], FUR, { seg: 8, rows: 6, rot: [0, 0, s * 0.3] }); put(lamp ? [b, lamp] : [b], { at: [s * 0.9, 8.6, -0.2], turn: -s * 0.25, scale: 0.4 }, ([q, l]) => antler(q, s, l));
  }
};
const moose = (b, lamp) => {
  head(b, lamp); blob(b, [0, 2.4, -0.8], [2.9, 4.6, 2.4], FUR, { ...o, taper: 0.25, low: 0 }); blob(b, [0, 3.7, 1.9], [0.5, 1.1, 0.5], BARK, { seg: 8, rows: 6 });
  tube(b, [...ringOf(14, { z: -0.1, rx: 2.5, rz: 2.3 }), [2.5, -0.1]].map(([x, z]) => [x, 4.3 - z * 0.15, z]), 0.6, [YELLOW, INK], { seg: 7 }); block(b, 1, 1, 2, 2.1, 4, 2.4, YELLOW);
};
// The roof: steep above, flat over the side rooms. Height above the line z = 0
const top = (z) => { const a = Math.abs(z); return a > 20 ? 16.5 - (a - 20) * 0.43 : 36 - a * 0.975; };

export default {
  id: 'goeteborg',
  name: { de: 'Geweih-Halle', en: 'Antler Hall' }, hello: { de: 'HEJ HEJ!', en: 'HEJ HEJ!' }, colors: [YELLOW, INK],
  look: { out: '#4a9468', wood: '#efc88e', area: '#ea8a3a' },
  mood: { like: 'autumn', top: '#3470c4', low: '#cfe2f0', sun: [-0.55, 0.45, 0.55], mist: ['#e6e4dc', 0.005, 7, 0.0008] }, light: 'warm', floor: 'warm',
  hall: () => ({ x: 42, z: 31, h: 17 }),

  // Autumn by the river Goeta: birches and firs, grey rocks, a ferry, and the wooden houses of Haga
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#a4b45a'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#b6c066' : '#8fa850');
    for (const [m, c] of [[35, '#d8cba6'], [30, RIVER]]) road(ground, [[-420, 130], [-40, 78], [60, 74], [150, 30], [420, -110]], m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#e0cc9c');
    for (const x of [230, 20, -190]) hill(land, x, -300, { rx: 180, rz: 70, h: 26 + x % 90 / 9, color: '#7f9450', cap: FIR });
    TOWN.forEach((wall, k) => copies(land, [0, 1, 2].map((i) => ({ at: [-92 + (i * 4 + k) * 12.4, 0, -92 - (i + k) % 2 * 3] })), (b) => { gabled(b, { w: 11.6, h: 12, top: 5, wall, roof: '#a8503a', floors: 3, panes: PANE }); block(b, -5.9, 0, -5, 5.9, 3.9, 5.12, '#b0a79a'); }));
    // the ferry
    put(land, { at: [34, 0, 79], turn: 0.1 }, (b) => { loft(b, [[-0.5, 12, 3.4, INK], [1.6, 13, 4.2, WHITE], [3, 13.4, 4.4, YELLOW], [3.4, 13.4, 4.4, PINE], [3.4, 0, 0]], { e: 3, seg: 20 }); block(b, -8, 3.4, -3, 7, 6.6, 3, WHITE); windows(b, [[-8, 3], [7, 3]], { n: 7, y: 4.4, w: 1.5, h: 1.3, color: PANE }); block(b, -8.5, 6.6, -3.4, 7.5, 7.1, 3.4, YELLOW); post(b, -3, 7, 0, 1.1, 4, INK, 1); });
    spread(rnd, 62, [-190, -210, 280, 150], (x, z) => free(x, z, 17) && Math.hypot(x - 90, z + 125) > 56 && !(z < -70 && z > -108 && x < 64) && !(z > 24 && z < 124), (x, z, i) => (i % 2 ? fir(land, x, z, rnd(1.4, 2.4), FIR) : tree(land, x, z, rnd(1.4, 2.2), BIRCH, '#f4efe4')));
    for (const x of [-58, -77, -96]) for (const s of both) tree(land, x, s * 44, 1.3 - x / 180, BIRCH, '#f4efe4');
  },

  house({ ground, shell, lamp, air, sign }) {
    extrude(ground, ringOf(40, { x: 5, rx: 56, rz: 47, e: 5 }), { axis: 'y', to: 0, color: '#d9c594' });
    // walls of round logs
    block(shell, -36, 0, -32, 46, 12, 32, DARK); extrude(shell, [[-32, 0], [32, 0], ...[32, 20, 0, -20, -32].map((z) => [z, top(z) - 0.3])], { axis: 'x', from: -36.4, to: 46, color: DARK });
    for (let i = 0; i < 23; i++) {
      const y = 0.75 + i * 1.5, w = y > 15.6 ? (35.2 - y) / 0.975 : 33, c = i % 2 ? RED : ROSE; if (w > 1) tube(shell, [[-36.6, y, -w], [-36.6, y, w]], 0.84, c, { seg: 6 });
      if (i < 8) for (const s of both) tube(shell, [[-38, y + 0.3, s * 32], [47, y + 0.3, s * 32]], 0.84, c, { seg: 6 });
    }
    windows(shell, [[-36, 32.9], [46, 32.9]], { n: 13, y: 3.4, w: 2.6, h: 4.4, color: LIT, frame: [shell, WHITE] });
    // shingles
    sheet(shell, [-39, -36, 49, 36], { y: 0, nx: 44, nz: 36, height: (u, v) => top(v * 72 - 36), color: (i, k) => ['#8c5836', '#7a4a2e', '#96613c', '#845232'][(i * i * 7 + k * k * 5 + i * k * 3) % 11 % 4], edge: 1, rim: WHITE });
    block(shell, -39.3, 35.6, -0.6, 49.3, 36.6, 0.6, BARK);
    // three gables on the long side: a moose between two buns
    for (const s of both) for (const x of [-16, 6, 28]) put([shell, lamp], { at: [x, 0, s * 35], turn: s > 0 ? 0 : PI }, ([b, l]) => {
      block(b, -7, 0, -12, 7, 16, 0, RED); for (let i = 0; i < 10; i++) tube(b, [[-7.6, 0.8 + i * 1.5, 0], [7.6, 0.8 + i * 1.5, 0]], 0.8, i % 2 ? RED : ROSE, { seg: 6 });
      gableRoof(b, [-7, -24, 7, 0.6], { y: 15.6, h: 11, axis: 'z', over: 1, color: '#9a623c', ends: RED }); for (const q of both) block(b, q * 7 - 0.5, 0, -0.5, q * 7 + 0.5, 15.4, 1.1, WHITE);
      x === 6 ? put(b, { at: [0, 1.6, 0.6], scale: [2, 2, 1.3] }, head) : put(b, { at: [0, 14.6, 1.2] }, (c) => bun(c, 5)); windows(l, [[-6, 1], [6, 1]], { n: 2, y: 2, w: 3, h: 5, color: LIT, frame: [b, WHITE] });
    });
    // the face: eyes, ears, the muzzle with the bun, and the door in it
    for (const s of both) {
      put([shell, lamp], { at: [-37.4, 22.4, s * 7], turn: -PI / 2 }, ([b, l]) => { ring(b, 0, 0, 0, 3.7, WHITE); ring(b, 0, 0, 0.3, 2.7, INK); ring(l, 0.8, 1, 0.6, 0.9, WHITE, 0.2); });
      blob(shell, [-36, 21.6, s * 17.4], [1.6, 2.5, 5.4], FUR, { rot: [s * 0.35, 0, 0] }); blob(shell, [-37, 21.5, s * 17.8], [1, 1.5, 3.8], SNOUT, { rot: [s * 0.35, 0, 0] });
      put(shell, { at: [-36, 25.5, s * 7.5], turn: -PI / 2 - s * 0.2, rot: [-0.1, 0, 0], scale: [1.95, 0.95, 2] }, (b) => antler(b, s));
    }
    extrude(shell, ringOf(28, { z: 9, rx: 14, rz: 9.6, e: 3 }).map(([z, y]) => [z, Math.max(0, y)]), { axis: 'x', from: -40, to: -36, color: SNOUT, edge: FUR });
    put([shell, lamp], { at: [-40.2, 9.2, 0], turn: -PI / 2 }, ([b, l]) => {
      bun(b, 9); const gate = (m) => [[-4 - m, -9.2], [4 + m, -9.2], ...ringOf(16, { z: -4.6, rx: 4 + m }).slice(0, 9)];
      extrude(b, gate(0.9), { from: 0, to: 2.9, color: BARK }); extrude(l, gate(0), { from: 2.8, to: 3, color: LIT });
    });
    sign({ at: [-39.8, 29, 0], w: 17, h: 3.4, back: YELLOW, ink: INK });
    // the chimney: it smells of cinnamon
    tower(shell, { at: [30, 7], y: 26, parts: [[15, 2.4, STONE], [1.2, 3, SHADE]] }); for (let i = 0; i < 4; i++) shell.ball(1.6 + i * 0.5, { color: WHITE, at: [30 + i * i * 0.7, 42.6 + i * 1.4, 7] }, 9, 7);
  },

  landmark: {
    name: { de: 'Skansen Kronan', en: 'Skansen Kronan' }, at: [90, -125], turn: -0.35,
    build({ land, rnd }) { // a thick tower of granite with eight corners on its hill, and the crown on the roof
      hill(land, 0, 0, { rx: 54, rz: 46, h: 17, color: '#8fa850', cap: '#9aa668', flat: 0.34 });
      for (let i = 0; i < 9; i++) blob(land, [Math.cos(i * 0.9 - 0.4) * 34, 8, Math.sin(i * 0.9 - 0.4) * 29], [6, rnd(4, 8), 5], i % 2 ? '#9a9890' : '#aeaba2', { e: 3, seg: 7, rows: 5 });
      const eight = (r) => ringOf(16, { rx: r }).filter((_, i) => i % 2), wall = (r, y, h, c, to = r) => loft(land, [[0, r, r, c], [h, to, to, c], [h, 0, 0]], { seg: 8, from: PI / 8, to: PI * 2.125, at: [0, y, 0] });
      wall(17, 16, 12, STONE, 15.4); wall(15.2, 28, 6, '#b9b9b4'); wall(17, 34, 1, SHADE);
      for (const [r, n, y] of [[15.3, 3, 30.2], [16.6, 1, 21]]) for (const w of sidesOf(eight(r))) windows(land, w, { n, y, h: 2.6, color: INK });
      loft(land, [[0, 17.6, 17.6, '#4a5660'], [7, 5, 5, '#56646e'], [9, 3, 3]], { seg: 8, from: PI / 8, to: PI * 2.125, at: [0, 35, 0] });
      // the golden crown
      loft(land, [[0, 4, 4, GOLD], [1.6, 4.2, 4.2, '#e0a010'], [2.1, 4.2, 4.2]], { seg: 16, at: [0, 43.4, 0] });
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a); tube(land, [[c * 4, 45, s * 4], [c * 5, 47.6, s * 5], [c * 3, 50, s * 3], [0, 50.4, 0]], 0.5, GOLD); land.ball(0.8, { color: GOLD, at: [c * 4.9, 48, s * 4.9] }, 6, 4); }
      land.ball(1.5, { color: GOLD, at: [0, 51.6, 0] }, 9, 6); block(land, -0.4, 52.6, -0.4, 0.4, 55, 0.4, GOLD);
    },
  },

  // The front rows sit on cinnamon buns, the others on black and yellow stripes. The front edge is a braid of dough
  stands({ tier, rail, along, free, solid, glow, niche }) {
    const sides = ['left', 'right'], o = { run: 1, color: [HONEY, PINE], edge: CREAM, corner: false, paint: (u, row, side) => (Math.floor(((side === 'far' ? u + 1.5 : u) + 60) / 3) % 2 ? YELLOW : INK) };
    const buns = tier({ ...o, rows: 2, rise: 0.58, seat: ([x, y, z]) => loft(solid, [[0.06, 0.4, 0.4, DOUGH], [0.36, 0.3, 0.3, CINNAMON], [0.42, 0, 0]], { seg: 7, at: [x, y, z] }) });
    const low = tier({ ...o, at: buns.d, y: buns.y + 0.58, rows: 4, rise: 0.58 }), d = low.d + 0.7, y = low.y + 2.8;
    along(0.25, 0.7, (u, side, [x, , z], f, i) => free(u, side, 1.2) && solid.ball(0.34, { color: i % 2 ? DOUGH : '#d68f40', at: [x, 0.66, z], scale: [1.45, 0.75, 0.85], rot: [0, f + (i % 2 ? 0.6 : -0.6), 0] }, 6, 3));
    tier({ ...o, at: d, rows: 4, y, rise: 0.72, sides, float: 1 }); rail(d - 0.15, y + 0.7, BARK, { sides, t: 0.2 });
    niche([solid, glow], ([b, g], q) => { post(b, 0, 0, 0, 3.8, 0.7, DOUGH, 3.6, 16); post(b, 0, 0.7, 0, 3, 0.3, CINNAMON, 2.8, 16); put([b, g], { at: [0, 0.8, 0], turn: q * 0.12, scale: 0.88 }, ([c, l]) => moose(c, l)); });
  },

  room(r) {
    const { X, Z, H, walls, glow, beams, lamps } = r, up = (v) => (1 - Math.abs(v * 2 - 1)) * 10;
    r.plain({ color: PINE }); for (let y = 0.7; y < H; y += 1.4) { r.band(y, 0.9, '#e6b474', { t: 0.3 }); }
    r.mural({ from: 15, to: 2 * Z - 15, y0: 5.2, y1: 13.2, frame: WHITE, out: 0.8 });
    // windows: one sees the yellow birches
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let k = 0; k < 6; k++) { const t = 17 + k * 8, x = s === 'left' ? l - t : t; block(b, x - 2.9, 9, 0, x + 2.9, 15, 0.4, WHITE); block(g, x - 2.4, 9.5, 0.3, x + 2.4, 14.5, 0.45, '#bfe2f4'); for (const q of both) { extrude(g, ringOf(9, { x: x + q * 1.1, z: 12 + q * 0.4, rx: 1.2, rz: 1.6 }), { from: 0.4, to: 0.5, color: BIRCH[q + 1] }); } block(b, x - 0.15, 9, 0.4, x + 0.15, 15, 0.7, WHITE); } }, [walls, glow]);
    // the open frame of the roof
    r.shell((u, v) => up(v), { nx: 12, nz: 12, color: (i, k) => (i + k & 1 ? '#c08850' : '#b67e48'), end: PINE });
    for (let x = -24; x < X; x += 11) {
      tube(beams, [[x, H - 0.6, -Z], [x, H - 0.6, Z]], 0.65, RED); tube(beams, [[x, H, 0], [x, H + 9.6, 0]], 0.5, RED, { seg: 5 }); for (const s of both) { tube(beams, [[x, H - 0.2, s * Z], [x, H + 9.5, 0]], 0.6, RED, { seg: 6 }); tube(beams, [[x, H, s * 4], [x, H + 5, s * 15]], 0.4, CREAM, { seg: 5 }); }
      for (const z of [-20, -12, -4, 4, 12, 20]) { lamps.ball(0.85, { color: LIT, at: [x, H - 2.3, z] }, 6, 4); beams.box(0.12, 1.4, 0.12, { color: INK, at: [x, H - 1.5, z] }); }
    }
  },

  // A coffee break: the moose sit at a long table in Haga, below Skansen Kronan
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4a98dc', '#ffe6bc'); for (const x of [90, 400, 690, 930]) disk(WHITE, x, 36, 40, 13);
    disk('#8fa850', 512, 200, 190, 104); for (let i = 0; i < 12; i++) disk(i % 2 ? FIR : BIRCH[i % 3], 350 + i * 29, 172 - Math.sin(i / 11 * PI) * 48, 16, 20);
    poly(STONE, [[456, 116], [462, 74], [562, 74], [568, 116]]); box(SHADE, 454, 70, 116, 7); for (let i = 0; i < 6; i++) box(INK, 470 + i * 16, 82, 7, 10); poly('#4a5660', [[450, 70], [500, 40], [524, 40], [574, 70]]);
    poly(GOLD, [[494, 40], [486, 14], [501, 24], [512, 6], [523, 24], [538, 14], [530, 40]]);
    for (let i = 0; i < 10; i++) { const x = i < 5 ? i * 74 - 10 : 290 + i * 74; box(TOWN[i % 4], x, 92, 75, 120); poly('#a8503a', [[x - 4, 94], [x + 35, 62], [x + 74, 94]]); for (let k = 0; k < 6; k++) box(PANE, x + 9 + k % 3 * 20, k < 3 ? 102 : 130, 12, 18); box('#b0a79a', x, 158, 75, 60); }
    box('#c9bda2', 0, 200, w, 56);
    [90, 235, 380, 644, 789, 934].forEach((x, i) => {
      const y = 148 + i % 2 * 8;
      for (const s of both) { const P = (...p) => p.map(([a, e]) => [x + a * s, y + e]); poly(HORN, P([8, -22], [30, -28], [52, -50], [54, -70], [36, -56], [18, -40])); for (const [a, e, u, v] of [[22, -42, 18, -62], [36, -52, 34, -76], [48, -50, 64, -64], [44, -38, 62, -42]]) poly(HORN, P([a, e], [u, v]), 7); disk(FUR, x + s * 30, y - 14, 15, 7); }
      disk(FUR, x, y + 62, 44, 44); disk(FUR, x, y - 6, 24, 27); disk(SNOUT, x, y + 16, 25, 20); poly(i % 2 ? INK : YELLOW, [[x - 24, y + 42], [x + 24, y + 42]], 13);
      for (const s of both) { disk(BARK, x + s * 9, y + 10, 4, 5); disk(WHITE, x + s * 11, y - 12, 7, 8); disk(INK, x + s * 10, y - 11, 4, 5); } poly(BARK, [[x - 10, y + 23], [x, y + 28], [x + 10, y + 23]], 3);
    });
    box(WHITE, 30, 226, 964, 30); for (let i = 0; i < 24; i++) box(i % 2 ? YELLOW : '#f7e6a8', 30 + i * 40.2, 236, 40.2, 20);
    for (let i = 0; i < 6; i++) { const x = 190 + i * 128; disk(CINNAMON, x, 216, 23, 17); disk(DOUGH, x, 214, 19, 13); disk(CINNAMON, x, 214, 12, 8); disk(DOUGH, x, 214, 7, 5); box(RED, x + 40, 204, 20, 24); disk(WHITE, x + 50, 204, 10, 3); }
  },
};
