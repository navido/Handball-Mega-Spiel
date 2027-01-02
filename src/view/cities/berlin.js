// Berlin: the Wau-Wau-Arena. The stadium is a giant friendly mixed-breed dog that lies in the park, and the fans walk in between its paws.
// A puppy with one ear up, then a young dog, then a big one with a blanket and a flag on its tail. Inside it is a dog basket of willow with two dog houses.
import { arcade, beast, block, brush, colonnade, copies, disc, extrude, flagpole, gabled, gableRoof, loft, path, post, put, quad, ringOf, road, sheet, spread, statue, temple, tree } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#0f7f48', WHITE = '#ffffff', FUR = '#e3b778', BROWN = '#6e412a', PATCH = '#a5683c', CREAM = '#fff0d2', INK = '#2a2026', GOLD = '#ffc840', PINK = '#f2798a', LIT = '#ffe27a';
const STONE = '#e6c68c', SHADE = '#a88450', PATINA = '#1f8c6c', DARK = '#156650', LAWN = '#7cba5a', SAND = '#ecd9ae', WATER = '#3c9ad6';

// A smooth round body: half sizes [x, y, z], e = 2 an egg, 3 to 4 fuller and boxier. It ends 1 m below the ground
const blob = (b, color, at, half, e = 2, w = 18, h = 12) => {
  const k = b.size * 3; b.ball(1, { color, at: [0, 0, 0] }, w, h);
  for (let i = k; i < b.p.length; i += 3) {
    const v = [0, 1, 2].map((a) => b.p[i + a]), m = v.reduce((s, q) => s + Math.abs(q) ** e, 0) ** (-1 / e), n = v.map((q, a) => Math.sign(q) * Math.abs(q * m) ** (e - 1) / half[a]), l = Math.hypot(...n);
    v.forEach((q, a) => { b.p[i + a] = Math.max(a === 1 ? -1 : -99, at[a] + q * m * half[a]); b.n[i + a] = n[a] / l; });
  }
};
// The two signs of the house: a paw, and a bone of the length l (flat = it lies)
const paw = (b, color, s, d, k) => { for (const [x, y, r] of [[0, 0, 1], [-1.15, 0.75, 0.4], [-0.42, 1.35, 0.4], [0.42, 1.35, 0.4], [1.15, 0.75, 0.4]]) blob(b, color, [x * s, y * s, 0], [(r + k * 0.3 - 0.3) * s, (r + k * 0.4 - 0.45) * s, d], 2, 10, 6); };
const bone = (b, color, l, r, flat, w = 9) => { b.box(l, r * 1.3, r * 1.3, { color, at: [0, 0, 0] }); for (const x of [-l / 2, l / 2]) for (const q of [-r, r]) b.ball(r * 1.2, { color, at: [x, flat ? 0 : q, flat ? q : 0] }, w, w - 2); };
// The squares of the dog's blanket, for his back and for the cushions inside
const paintOf = (a, c) => (a && c ? GOLD : a || c ? WHITE : GREEN);

export default {
  id: 'berlin',
  name: { de: 'Wau-Wau-Arena', en: 'Woof Woof Arena' }, hello: { de: 'SITZ! PLATZ!', en: 'SIT! GOOD DOG!' }, colors: [GREEN, WHITE],
  look: { out: '#1d8a55', wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 26, 33), h: pick(13.5, 15.5, 20) }),

  // The big park of Berlin with the river, rows of town houses and the avenue to the gate.
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99ca6e' : LAWN);
    for (const [m, c] of [[6, SAND], [0, WATER]]) road(ground, [[-420, -215], [-150, -180], [-20, -205], [180, -225], [460, -190]], 26 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); road(ground, [[50, -40], [90, -170]], 20, SAND);
    copies(land, Array.from({ length: 22 }, (_, i) => ({ at: [i < 12 ? -176 + i * 11.5 : 16 + i * 11.5, 0, i < 12 ? -118 - (i % 3) : -168 + (i % 3)], light: 0.88 + (i * 3 % 4) * 0.05 })), (b) => gabled(b, { w: 11, h: 13, d: 12, floors: 3, top: 5, wall: '#f6dfae', roof: '#b9503c' }));
    // his toys: a ball and a bowl
    land.ball(5.5, { color: GOLD, at: [-22, 5, 60] }, 20, 14); for (const q of [-1, 1]) land.ball(4.5, { color: '#2f6fd0', at: [-22 + q * 1.7, 5.5, 61 + q * 0.4] }, 16, 12);
    loft(land, [[0, 8, 8, GREEN], [3.6, 6.2, 6.2, GREEN], [3.6, 5.4, 5.4, WATER], [3, 0, 0]], { seg: 24, at: [26, 0, 60] });
    spread(rnd, 56, [-190, -165, 280, 170], (x, z) => free(x, z, 20) && !(z > 44 && z < 104 && x < 130) && !(z < -84) && !(x < -40 && Math.abs(z) < 26), (x, z) => tree(land, x, z, rnd(1.5, 2.4), ['#4f9a48', '#63ad52', '#58a24c']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(34, 43, 51), Z = pick(23, 28, 33), h = pick(13, 18, 24), x0 = pick(28, 31, 34), cx = (x1 - x0) / 2, rx = (x1 + x0) / 2, E = 2.8, R = pick(9.3, 11, 13.2), top = pick(9.9, 14.2, 18), side = (x, y) => Z * (1 - Math.abs((x - cx) / rx) ** E - (y / h) ** E) ** (1 / E);
    for (const [m, c] of [[13, '#9ccc70'], [6, SAND]]) ground.fan([cx, 0], [...ringOf(40, { x: cx - 4, rx: rx + 6 + m, rz: Z + 8 + m, e: 3 }), [cx + rx + 2 + m, 0]], { color: c });
    // body, chest, the brown patches, and the hind legs at the sides
    blob(shell, FUR, [cx, 0, 0], [rx, h, Z], E, 44, 30); blob(shell, CREAM, [-26, 1, 0], [11, top, 11], 2.4, 20, 14);
    blob(shell, PATCH, size > 2 ? [x1 - 15, h * 0.5, Z] : [cx + 2, h * 0.72, Z * 0.52], size > 2 ? [8, 8, 8.9] : [rx * 0.3, h * 0.37, Z * 0.43], 2, 22, 16);
    for (const s of [-1, 1]) {
      blob(shell, FUR, [x1 - 17, h * 0.3, s * (Z - 1)], [14, h * 0.5, pick(7, 7.6, 9)], 2.2, 24, 16); blob(shell, FUR, [x1 - 27, 2.4, s * (Z + 2)], [12, 3.4, pick(4.4, 5, 6)], 2.6);
      // front legs with toes
      const f = pick(3.8, 4.6, 5.6), z = s * (9.6 + f); blob(shell, FUR, [-32, f * 0.8, z], [14, f, f], 2.8); blob(shell, CREAM, [-43, f * 0.7, z], [6.6, f * 0.95, f * 1.08], 2.4);
      for (const q of [-0.36, 0.36]) path(shell, [[-49, f * 0.5, z + q * f], [-48, f * 1.25, z + q * f], [-45.6, f * 1.62, z + q * f]], 0.45, BROWN);
      // windows are paws
      const n = pick(2, 3, 4); for (let i = 0; i < n; i++) { const x = i * 8.4 - pick(12, 13, 13), y = h * 0.26, w = pick(1.5, 1.7, 1.9); put([shell, lamp], { at: [x, y, s * side(x, y)], turn: s > 0 ? 0 : PI }, ([b, l]) => { paw(b, BROWN, w, 0.3, 1.4); paw(l, LIT, w, 0.8, 1); }); }
    }
    // the tail
    for (let i = 0, n = 14, t; i <= n; i++) { t = i / n; blob(shell, i > 9 ? CREAM : FUR, [x1 - 3 + Math.sin(t * 3) * 3, h * 0.6 + t * pick(9, 15, 20), Math.sin(t * 3.4) * 5], Array(3).fill(pick(2.4, 2.8, 3.4) * (1 - t * 0.45)), 2, 10, 8); }
    if (size > 2) {
      flagpole(shell, x1 - 2.4, -1.3, { y: h * 0.6 + 20, h: 13, w: 6.5, d: 4.4, colors: [GREEN, WHITE] }); // the blanket
      sheet(shell, [-3, -Z * 0.93, 25, Z * 0.93], { y: 0.5, nx: 14, nz: 32, height: (u, v) => h * (1 - Math.abs((28 * u - 3 - cx) / rx) ** E - Math.abs((v * 2 - 1) * 0.93) ** E) ** (1 / E), color: (i, k) => paintOf(i % 4 === 1, k % 4 === 1), edge: 0.8, rim: GOLD });
    }
    // neck, collar and head. The head is 2 units high, looks to +z and turns a little to the side from which the flight comes
    const nx = -21, r = R * 0.86; blob(shell, FUR, [nx, top, 0], [r, R, r]); loft(shell, [[-1.6, r, r], [-1.4, r + 1, r + 1], [1, r + 1, r + 1], [1.2, r, r]], { color: GREEN, at: [nx, top - 0.2, 0] });
    for (const [x, z] of ringOf(16, { x: nx, rx: r + 1 })) shell.ball(0.6, { color: GOLD, at: [x, top - 0.4, z] }, 7, 5);
    put(shell, { at: [nx, top, 0], turn: 0.42 - PI / 2, scale: R }, (b) => {
      blob(b, FUR, [0, 1, 0], [1.06, 0.98, 0.98], 2.2, 30, 20); blob(b, PATCH, [0.44, 1.3, 0.52], [0.44, 0.44, 0.5]);
      blob(b, INK, [0, 0.5, 0.85], [0.42, 0.24, 0.5]); blob(b, CREAM, [0, 0.36, 0.72], [0.42, 0.17, 0.55]); b.ball(0.24, { color: PINK, at: [0, 0.4, 1.2], scale: [0.9, 0.35, 1.3], rot: [0.5, 0, 0] }, 12, 8);
      for (const s of [-1, 1]) {
        blob(b, CREAM, [s * 0.23, 0.74, 0.96], [0.38, 0.3, 0.5]);
        blob(b, WHITE, [s * 0.4, 1.3, 0.86], [0.2, 0.25, 0.16]); blob(b, INK, [s * 0.38, 1.28, 0.96], [0.13, 0.17, 0.1]); blob(b, WHITE, [s * 0.38 + 0.05, 1.35, 1.04], [0.045, 0.05, 0.03]);
        b.ball(0.16, { color: BROWN, at: [s * 0.44, 1.64, 0.8], scale: [1.2, 0.4, 0.5], rot: [0, 0, s * -0.25] }, 10, 6);
        if (s > 0 || size > 1) b.ball(0.5, { color: BROWN, at: [s * 1.12, 0.98, 0], scale: [0.34, 1.35, 0.85], rot: [0, 0, s * 0.2] }, 16, 12); else for (const [q, z, c] of [[1, 0, BROWN], [0.62, 0.1, PINK]]) extrude(b, [[0.42, 0.3], [-0.1, -0.35], [-0.42, -0.06], [-0.56, 0.42], [-0.2, 0.48]].map(([x, y]) => [x * q - 0.84, y * q + 1.62]), { from: z - 0.1, to: z + 0.1, color: c });
      }
      blob(b, INK, [0, 1, 1.4], [0.24, 0.17, 0.16], 2.4, 14, 10);
    });
    // the door between the paws, and the name on a bone
    const w = pick(6.6, 7.2, 8), d = pick(6, 7, 9), l = pick(12, 14, 16); arcade(shell, [[-35, -w], [-35, w]], { n: 1, h: d, depth: 5.4, pier: 0.24, color: BROWN, edge: '#9a6440', pane: [lamp, LIT] });
    put(shell, { at: [-40.6, d + 1.5, 0], turn: -PI / 2 }, (b) => bone(b, CREAM, l, pick(1.6, 1.8, 2.1))); sign({ at: [-42.2, d + 1.5, 0], w: l * 0.96, h: pick(2.3, 2.6, 3), back: CREAM, ink: DARK });
    if (size > 1) for (const s of [-1, 1]) put(shell, { at: [-40, 1.3, s * (Z + 1)], turn: -PI / 2 }, (b) => bone(b, WHITE, 9, 1.1, 1));
  },

  landmark: {
    name: { de: 'Brandenburger Tor', en: 'Brandenburg Gate' }, at: [84, -126], turn: -0.32,
    build({ land }) { // it looks to +z, like everything in a landmark
      const xs = [-22, -13.8, -5.2, 5.2, 13.8, 22];
      block(land, -27, 0, -9, 27, 1, 9, SHADE); for (const x of xs) { block(land, x - 1.2, 1, -5, x + 1.2, 23, 5, '#c9a468'); for (const z of [-6, 6]) colonnade(land, [[x, z], [x, z]], { n: 1, y: 1, h: 22, r: 2.3, top: 1.95, color: STONE, cap: SHADE, seg: 12 }); }
      for (const [y0, y1, x, z, c] of [[23, 25.6, 25, 8.4, STONE], [25.6, 28.6, 24.6, 8, SHADE], [28.6, 30, 26.4, 9.6, STONE], [30, 32.4, 20, 7.6, STONE], [32.4, 35.4, 14, 7, STONE], [35.4, 36.4, 15, 8, SHADE]]) block(land, -x, y0, -z, x, y1, z, c);
      for (let i = 0; i < 15; i++) block(land, -24 + i * 3.3, 25.5, 7.9, -22.2 + i * 3.3, 28.7, 8.3, STONE);
      // the four horses and the chariot of green copper
      for (const x of [-5.7, -1.9, 1.9, 5.7]) put(land, { at: [x, 36.3, 3], scale: [3.5, 4, 4] }, (b) => beast(b, { color: PATINA, dark: DARK, neck: [0.5, 0.7], head: 0.24 }));
      block(land, -2.4, 37.4, -5.4, 2.4, 40, -1.6, PATINA);
      put(land, { at: [0, 39, -3.4], scale: 9.5 }, (b) => { statue(b, { robe: true, color: PATINA, right: [0.28, 0.72, 0.14] }); for (const s of [-1, 1]) loft(b, [[0.45, 0.04, 0.02], [0.8, 0.14, 0.03], [1.08, 0, 0]], { seg: 8, color: PATINA, at: [s * 0.24, 0, -0.12] }); path(b, [[0.28, 0.2, 0.14], [0.28, 1.15, 0.14]], 0.035, DARK); b.ball(0.1, { color: DARK, at: [0.28, 1.15, 0.14] }, 8, 6); });
      for (const s of [-1, 1]) put(land, { at: [s * 35, 0, 4] }, (b) => temple(b, { w: 15, d: 18, h: 10, n: 4, r: 0.9, up: 1, color: STONE, roof: '#b9785a' }));
    },
  },

  // Cushions in the squares of a dog blanket. Two dog houses stand in the corners, and fans look out of them
  stands({ tier, pick, size, rail, ribbon, solid, seat, X, Z }) {
    const sides = ['left', 'right'], rows = pick(4, 6, 6), color = ['#b98850', '#a87842'], o = { color, edge: CREAM, corner: false, seat: ([x, y, z], f, p) => solid.box(0.84, 0.62, 0.24, { color: paintOf(Math.floor((p.u + 48) / 2.9) % 3 === 1, p.row % 3 === 1), at: [x - Math.sin(f) * 0.36, y + 0.4, z - Math.cos(f) * 0.36], rot: [0, f, 0] }) };
    const low = tier({ rows, run: 1, rise: 0.58, sides: size > 1 ? 'all' : sides, ...o }); rail(low.d + 0.45, low.y + 0.9, CREAM, { t: 0.8, sides: size > 1 ? 'all' : sides });
    for (const q of [-1, 1]) {
      const w = pick(5, 7, 8.6), a = w / 2.83 + 0.1, d = pick(2.3, 4.4, 7), k = w * 0.36, t = Math.SQRT1_2, turn = Math.atan2(-1, -q), h = w * 0.78, foot = h * 0.58 - k, hole = Array.from({ length: 18 }, (_, i) => [Math.sin(i / 9 * PI) * k, h * 0.58 + Math.cos(i / 9 * PI) * k]);
      extrude(solid, [[25.2, 15.2 * q], [X, 15.2 * q], [X, Z * q], [25.2, Z * q]], { axis: 'y', from: 0, to: 0.5, color: color[0] });
      put(solid, { at: [25.2 + a, 0.3, (15.2 + a) * q], turn }, (b) => {
        extrude(b, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + w * 0.42], [-w / 2, h]], { from: -0.4, to: 0, color: '#c8402f', edge: BROWN, holes: [hole] });
        for (const s of [-1, 1]) block(b, s * w / 2 - 0.15, 0, -d, s * w / 2 + 0.15, h, -0.4, '#a83428'); block(b, -w / 2, 0, -d, w / 2, h - 0.1, 0.3 - d, '#f0a850'); gableRoof(b, [-w / 2, -d, w / 2, 0], { y: h, h: w * 0.42, axis: 'z', over: 0.2, color: BROWN, rim: CREAM });
        for (let j = 0; j < size; j++) block(b, 0.2 - w / 2, 0.3, 0.3 - d, w / 2 - 0.2, foot + j * 1.3, -0.4 - j * 1.1, color[1]); path(b, hole.map(([x, y]) => [x, y, 0]), 0.35, CREAM, true); put(b, { at: [0, h + w * 0.1, 0.2] }, (c) => bone(c, CREAM, w * 0.3, w * 0.045));
      });
      for (let i = 0, n = pick(3, 5, 7); i < n * size; i++) { const j = Math.floor(i / n), u = (i % n - (n - 1) / 2) * 0.85 * t, v = a + (0.95 + j * 1.1) * t; seat('far', q * (15.2 + v + u), 0.3 + foot + j * 1.3, v - u, turn); }
    }
    if (size < 3) return;
    tier({ at: low.d + 0.9, rows: 4, run: 1, y: low.y + 2.9, rise: 0.72, sides, ...o, float: 1 }); rail(low.d + 0.85, low.y + 3.2, CREAM, { sides, t: 0.7 }); ribbon(low.d + 0.8, low.y + 1.9, 0.8, [GREEN, WHITE], { sides, len: 1.5 });
  },

  // A basket of willow: woven walls, curved ribs and bones of light
  room(r) {
    const { pick, X, Z, H, lamps } = r, low = pick(1.3, 5.3, 5.3), c = pick(6, 8, 11);
    r.plain({ color: '#8a5a34' });
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { for (let y = 0; y * 1.5 < H; y++) for (let i = 0; i * 4 < l - 2; i++) { const x = i * 4, m = x + 2, e = x + 3.9, v = y * 1.5 + 0.1, t = v + 1.3, f = i + y & 1, c = f ? '#edc586' : '#cf9a5c', d = f ? 0.34 : 0.14; quad(b, [x, v, 0.02], [m, v, d], [m, t, d], [x, t, 0.02], c); quad(b, [m, v, d], [e, v, 0.02], [e, t, 0.02], [m, t, d], c); } });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.8, 7.2, 9.4), frame: CREAM, out: 0.4 }); r.band(H - 0.7, 1.3, GREEN, { t: 0.5 });
    r.arches({ color: BROWN, step: pick(7, 6.5, 6), foot: H * 0.72, w: 0.8 }); r.shell((u, v) => Math.sin(v * PI) * 3, { y: H, nx: 20, nz: 16, color: (i, k) => ((i + k) % 2 ? '#f2d6a2' : '#dcb274') });
    for (let x = -22; x < X - 4; x += pick(12, 10, 9)) for (const z of pick([-6, 6], [-9, 0, 9], [-12, 0, 12])) put(lamps, { at: [x, H - 1.1, z], turn: PI / 2 }, (b) => bone(b, '#fff6d8', 4, 0.6, 1, 6));
  },

  // Dogs of all kinds run through the gate after a handball
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a9be8', '#dcf4ff'); disk('#fff0a0', 210, 48, 24); for (const x of [90, 330, 700, 930]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 46, 20 - q * q / 99);
    for (let i = 0; i < 16; i++) { const x = i * 46 + (i > 7 ? 290 : -10), y = 96 + (i * 37 % 4) * 9; box(['#f6dfae', '#f0b98c', '#e9e2d2', '#cfe0b8'][i % 4], x, y, 44, 130); poly('#b9503c', [[x - 3, y], [x + 22, y - 22], [x + 47, y]]); for (let k = 0; k < 6; k++) box('#4a6a94', x + 8 + (k % 2) * 18, y + 12 + (k >> 1) * 24, 10, 14); }
    for (let i = 0; i < 26; i++) { const x = i * 41; if (Math.abs(x - 512) > 170) disk(i % 2 ? '#4f9a48' : '#63ad52', x, 192, 28, 24); } box('#8cc063', 0, 200, w, 60); poly(SAND, [[440, 196], [584, 196], [800, h], [224, h]]);
    for (const [x, y, q] of [[352, 66, 20], [362, 86, 10], [388, 48, 18]]) box(y === 86 ? SHADE : STONE, x, y, 1024 - x * 2, q); for (let i = 0; i < 17; i++) box(STONE, 366 + i * 17.5, 86, 8, 10);
    for (const x of [366, 418, 472, 530, 584, 636]) { box(STONE, x, 96, 22, 106); box(SHADE, x + 15, 96, 7, 106); }
    for (const x of [468, 490, 512, 534]) { disk(PATINA, x + 8, 34, 11, 7); poly(PATINA, [[x + 13, 32], [x + 17, 18], [x + 23, 20]], 7); poly(DARK, [[x + 4, 38], [x + 4, 48]], 4); poly(DARK, [[x + 13, 38], [x + 15, 48]], 4); } poly(PATINA, [[452, 46], [456, 16]], 11); disk(PATINA, 457, 8, 6);
    const dog = (x, y, s, c, d) => { const at = (...p) => p.map(([a, e]) => [x + a * s, y + e * s]); for (const [a, e] of [[-26, -40], [-18, -26], [20, 34], [26, 46]]) poly(c, at([a, 4], [e, 26]), 9 * s); poly(d, at([-32, -6], [-50, -26]), 8 * s); disk(c, x, y, 36 * s, 17 * s); disk(c, x + 42 * s, y - 20 * s, 18 * s, 16 * s); disk(c, x + 58 * s, y - 14 * s, 13 * s, 9 * s); disk(INK, x + 69 * s, y - 18 * s, 5 * s); disk(d, x + 31 * s, y - 16 * s, 8 * s, 17 * s); disk(INK, x + 48 * s, y - 25 * s, 3.5 * s); disk(d, x - 8 * s, y - 6 * s, 14 * s, 8 * s); };
    dog(150, 206, 1.1, '#a8683c', BROWN); dog(300, 222, 0.8, WHITE, INK); dog(430, 204, 1.05, FUR, BROWN); dog(575, 224, 0.75, '#8a8f9c', '#4a4f5c'); dog(700, 206, 1, CREAM, '#d98a3a');
    disk(GOLD, 850, 196, 26); poly('#2f6fd0', [[828, 188], [850, 200], [872, 186]], 8); poly('#2f6fd0', [[850, 200], [848, 221]], 8);
  },
};
