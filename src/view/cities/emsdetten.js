// Emsdetten: the Badewanne. The stadium IS a bathtub full of foam, and a huge yellow duck with a scarf swims in it.
// First a low tub of zinc with a small duck, then white enamel on lion feet with taps, then a giant duck with two ducklings, a shower and a sponge.
// Inside one is under the water: tiles, bubbles of light, and the belly and the feet of the duck above the court. The landmark is an old weaving mill of brick.
import { arcOf, block, blob, brush, copies, disc, extrude, field, gableRoof, gabled, loft, post, poplar, put, quad, ringOf, road, spread, tower, tree, tube, windows } from '../kit/parts.js';

const { PI, sin, cos, abs } = Math, BLUE = '#1478d4', DEEP = '#0d4f9c', YELLOW = '#ffcb1f', AMBER = '#f0a013', ORANGE = '#ff7420', INK = '#1d2230', WHITE = '#ffffff', FOAM = '#dff1ff', PALE = '#bfe6fb', WATER = '#00a0ea', BRASS = '#d9a032';
const BRICK = '#b5452f', SHADE = '#8a3022', STONE = '#ecd6ae', LAWN = '#7cba5a', SAND = '#e6d6b0', SLATE = '#4f5a68';

// The duck swims at y = 0 and looks to +z. Half of its body is 1 long, its head ends at 1.8. q = how fine it is
const duck = (b, q = 1) => {
  const egg = (at, half, c, o) => blob(b, at, half, c, { seg: Math.round(18 * q), rows: Math.round(12 * q), ...o }), spot = (at, half, c, rot) => blob(b, at, half, c, { seg: 10, rows: 7, rot });
  egg([0, 0.2, -0.05], [0.74, 0.56, 1], YELLOW, { e: 2.3, low: -0.15 }); tube(b, [[0, 0.3, -0.7], [0, 0.6, -1.02], [0, 1, -1.2]], [0.5, 0.27, 0.03], YELLOW, { seg: 12 });
  egg([0, 0.78, 0.46], [0.46, 0.42, 0.46], YELLOW); egg([0, 1.3, 0.5], [0.53, 0.5, 0.52], YELLOW);
  // the scarf
  tube(b, ringOf(18, { z: 0.47, rx: 0.47 }).concat([[0.47, 0.47]]).map(([x, z]) => [x, 0.84 + (z - 0.47) * -0.1, z]), 0.12, [BLUE, BLUE, WHITE]);
  tube(b, [[0.3, 0.84, 0.9], [0.36, 0.68, 0.98], [0.42, 0.52, 1.02], [0.46, 0.36, 1.03], [0.49, 0.22, 1.03]], 0.13, [BLUE, WHITE]);
  // beak and tuft
  spot([0, 1.1, 1.02], [0.21, 0.06, 0.25], ORANGE, [0.15, 0, 0]); spot([0, 1.23, 1.08], [0.29, 0.085, 0.33], ORANGE, [-0.22, 0, 0]);
  for (const x of [-1, 0, 1]) tube(b, [[x * 0.05, 1.75, 0.45], [x * 0.12, 1.92, 0.36], [x * 0.2, 1.97, 0.2]], [0.07, 0.05, 0.01], YELLOW, { seg: 7 });
  for (const s of [-1, 1]) {
    spot([s * 0.27, 1.42, 0.9], [0.13, 0.17, 0.1], WHITE); spot([s * 0.265, 1.41, 0.97], [0.075, 0.115, 0.06], INK); spot([s * 0.25 + 0.04, 1.47, 1.01], [0.03, 0.035, 0.03], WHITE);
    spot([s * 0.42, 1.18, 0.78], 0.08, '#ff9a5c');
    for (let i = 0; i < 3; i++) egg([s * (0.66 + i * 0.045), 0.28 + i * 0.13, -0.28 + i * 0.13], [0.12, 0.2, 0.55 - i * 0.08], i % 2 ? YELLOW : AMBER, { rot: [0.35, 0, 0], seg: 12, rows: 8 }); // three rows of feathers
  }
};
const suds = (b, x, y, z, r, i, w = 9) => b.ball(r, { color: i % 3 ? WHITE : FOAM, at: [x, y, z] }, w, w - 3);

export default {
  id: 'emsdetten',
  name: { de: 'Badewanne', en: 'The Bathtub' }, hello: { de: 'QUAK, QUAK!', en: 'QUACK, QUACK!' }, colors: [BLUE, '#ffd23f'],
  look: { out: '#1c86cc', wood: '#f0cf98', area: '#e8693c' },
  mood: { like: 'morning', top: '#3f86dc', low: '#b4dcf8', mist: ['#dbe9f4', 0.004, 5, 0.0006] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(32, 36, 43), z: pick(22, 26, 33), h: pick(13.5, 15.5, 19) }),

  // The flat green country on the Ems: meadows with hedges, poplars, farms of red brick and the river
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#99ca6e' : LAWN);
    road(ground, [[-420, -130], [-190, -82], [-70, -92], [40, -72], [130, -64], [240, -40], [460, -50]], 22, '#3c9ad6');
    road(ground, [[-170, 0], [-40, 0]], 15, SAND);
    copies(land, [[-150, -48, 0.5], [-118, -128, 0.2], [-60, -140, -0.2], [6, -150, 0.1], [176, -110, -0.5]].map(([x, z, turn]) => ({ at: [x, 0, z], turn })), (b) => gabled(b, { w: 15, h: 6, d: 20, top: 8, wall: '#c4563c', roof: '#8c3a30', panes: WHITE }));
    for (let i = 0; i < 16; i++) poplar(land, -190 + i * 12, -112 - i % 2 * 4, 1.7 + i % 3 * 0.2);
    spread(rnd, 34, [-190, -28, 290, 170], (x, z) => free(x, z, 16) && Math.hypot(x - 20, z - 50) > 85, (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign, rnd }) {
    const rx = pick(38, 42, 45.8), rz = pick(25, 30, 35.5), cx = rx - 37, h = pick(9.6, 12.4, 14.8), low = pick(0, 2.4, 3), body = size > 1 ? WHITE : '#a9b9c6';
    const k = (y) => 0.85 + 0.15 * sin((y - low) / (h - low) * PI / 2), ring = (n, f, m = 0) => ringOf(n, { x: cx, rx: rx * f + m, rz: rz * f + m, e: 2.8 }), loop = (b, y, f, r, c, m) => { const p = ring(48, f, m).map(([x, z]) => [x, y, z]); tube(b, [...p, p[0]], r, c); };
    // the floor of the bathroom
    for (let x = -60; x < 72; x += 6) for (let z = -48; z < 48; z += 6) if (abs((x + 3 - cx) / (rx + 13)) ** 4 + abs((z + 3) / (rz + 12)) ** 4 < 1) field(ground, x, z, x + 6, z + 6, (x + z) / 6 % 2 ? '#4aa3dc' : '#f4fbff');
    field(ground, -66, -7.5, -36, 7.5, YELLOW);
    // the tub, its thick rim and the water
    loft(shell, [...[0, 0.12, 0.3, 0.6, 1].map((t) => { const y = low + t * (h - low); return [y, rx * k(y), rz * k(y), t === 0.3 ? BLUE : body]; })], { seg: 48, e: 2.8, at: [cx, 0, 0] });
    if (low) loft(shell, [[0, rx * 0.8, rz * 0.8, DEEP], [low + 0.1, rx * 0.85, rz * 0.85]], { seg: 32, e: 2.8, at: [cx, 0, 0] });
    loop(shell, h, 1, pick(0.9, 1.3, 1.6), size > 1 ? WHITE : '#d3dee6', 0.5); lamp.fan([cx, 0], [...ring(48, 0.99), ring(48, 0.99)[0]], { color: WATER, y: h - 0.6 });
    for (let i = 0; i < 4; i++) { // lion feet, or two handles
      const s = i % 2 ? 1 : -1, x = cx + (i < 2 ? -1 : 1) * rx * 0.68, z = s * rz * 0.8;
      if (size > 1) { tube(shell, [[x, low + 3, z - s], [x, low + 1, z + s * 3], [x, 1, z + s * 3]], [2, 1.9, 1.2], BRASS); for (const q of [-1, 0, 1]) blob(shell, [x + q * 1.6, 0.7, z + s * 4.4], [1, 1.1, 2], BRASS, { seg: 10, rows: 7, low: -0.5 }); }
    }
    if (size < 2) { for (const s of [-1, 1]) tube(shell, arcOf([cx - 5, h * 0.9, s * (rz + 0.8)], [cx + 5, h * 0.9, s * (rz + 0.8)], -4, 12), 0.6, '#6c7d8c'); }
    // windows like soap bubbles
    const n = pick(9, 11, 13); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const y = low + (h - low) * (i % 2 ? 0.66 : 0.5), x = cx + (i / (n - 1) - 0.5) * rx * 1.5, f = k(y), z = s * rz * f * (1 - abs((x - cx) / rx / f) ** 2.8) ** (1 / 2.8); lamp.ball((i % 2 ? 2 : 1.4) * pick(0.8, 0.9, 1), { color: i % 2 ? '#2f8fdc' : '#ffe27a', at: [x, y, z], scale: [1, 1, 0.5] }, 12, 8); }
    // foam on the water, over the rim and down the sides
    const N = pick(34, 40, 46), R = pick(0.8, 1, 1.25);
    ring(N, 0.95).forEach(([x, z], i) => { if (x < -25 && abs(z) < 11) return; suds(shell, x, h + 0.6, z, rnd(1.5, 3) * R, i); if (i % 2) suds(shell, cx + (x - cx) * 0.87, h + 0.8, z * 0.87, rnd(2, 3.4) * R, i); if (i % 5 < 2) for (let j = 1; j < 4 - i % 5; j++) suds(shell, x + (x - cx) * 0.05, h - j * 1.7 * R, z * 1.04, (2.2 - j * 0.45) * R, j + i, 8); });
    // the duck
    const S = pick(11.7, 12.6, 14.3), D = pick(0, 2, 4); put(shell, { at: [D, h - pick(2.8, 0.8, 0.8), 0], turn: 0.3 - PI / 2, scale: [S * 1.12, S, S * 1.12] }, (b) => duck(b, 1.4));
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; suds(shell, D + 2 + cos(a) * S * 1.25, h - 0.2, sin(a) * S, rnd(0.9, 1.9) * R, i); }
    // the door is the plug hole. Its plug hangs beside it on a chain
    const r = pick(4.4, 5, 5.6), y = r * 0.72, circle = (q, low) => ringOf(26, { rx: q }).map(([u, v]) => [u, Math.max(low, v + y)]), rim = circle(r + 0.6, 0).map(([u, v]) => [u, v, 5]), p = r + 5.5;
    put([shell, lamp], { at: [-37, 0, 0], turn: -PI / 2 }, ([b, l]) => {
      extrude(b, circle(r + 0.8, -0.6), { from: -10, to: 5, color: body, holes: [circle(r, -0.3)] }); tube(b, [...rim, rim[0]], 0.8, BRASS); extrude(l, circle(r, -0.3), { from: 0, to: 0.3, color: '#ffc845' });
      tube(b, [[p, 3.4, 2.4], [p, 3.4, 3.4], [p, 3.4, 4.4]], [2.1, 2.5, 2.5], '#e0453a', { seg: 18 }); for (let v = 6.4; v < h + 1; v += 0.9) b.ball(0.5, { color: BRASS, at: [p, v, 3] }, 7, 5);
    });
    sign({ at: [-39.4, h + pick(2.4, 2.8, 3.2), 0], w: pick(13, 15, 18), h: pick(3, 3.4, 4), back: BLUE });
    if (size < 2) return;
    const X = cx + rx - 3; for (const s of [-1, 1]) { const z = s * 7; tube(shell, [[X, h, z], [X, h + 8, z], [X - 2, h + 10.5, z], [X - 6, h + 10.5, z], [X - 8, h + 8, z]], 1.5, BRASS); post(shell, X, h + 10.5, z, 0.6, 2, BRASS); shell.ball(1.7, { color: s > 0 ? '#e0453a' : BLUE, at: [X, h + 13, z] }, 10, 7); }
    if (size < 3) return;
    // the shower, two ducklings and a sponge
    tube(shell, [[X, h, 0], [X, 42, 0], [X - 2, 46, 0], [X - 7, 48, 0], [X - 13, 46, 0], [X - 15, 42, 0]], 1, BRASS); loft(shell, [[0, 4.4, 4.4], [0.8, 4.4, 4.4], [3, 1, 1]], { color: BRASS, seg: 18, at: [X - 15, 39.5, 0] });
    for (let i = 0; i < 14; i++) { const q = 1 + i % 4, u = cos(i * 2.4) * q, v = sin(i * 2.4) * q; tube(lamp, [[X - 15 + u, 39.5, v], [X - 15 + u * 1.9, h, v * 1.9]], 0.16, PALE, { seg: 4 }); }
    for (const [x, z, t] of [[30, 24, -0.9], [-20, 25, -1]]) put(shell, { at: [x, h, z], turn: t, scale: 5.4 }, (b) => duck(b, 0.8));
    blob(shell, [48, 3, 38], [8, 3.6, 4.6], '#ff9fb4', { e: 5, seg: 24 }); for (let i = 0; i < 5; i++) blob(shell, [43 + i * 2.4, 2 + i * 3 % 4, 42.3], [0.9, 0.7, 0.4], '#d96f8a', { seg: 8, rows: 6 });
  },

  landmark: {
    name: { de: 'Alte Weberei', en: 'Old Weaving Mill' }, at: [94, -126], turn: -0.35,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const arches = (wall, o) => windows(glow, wall, { w: 2.5, h: 4.6, gap: 7.4, y: 2, round: true, color: '#33507c', off: 0.4, frame: [land, STONE], ...o });
      disc(land, 0, 4, 52, 34, '#cdbfa2', 0.05);
      // the long spinning house with its pillars
      block(land, -36, 0, -10, 20, 17, 8, BRICK); gableRoof(land, [-36, -10, 20, 8], { y: 18, h: 6, color: SLATE, ends: BRICK, rim: STONE }); block(land, -36.6, 16.6, -10.6, 20.6, 18.2, 8.6, STONE);
      arches([[-36, 8], [20, 8]], { n: 12, rows: 2 }); for (let i = 0; i <= 12; i++) block(land, -36.5 + i * 56 / 12, 0, 7.9, -35.5 + i * 56 / 12, 16.7, 8.7, SHADE);
      // the engine house with its great window, the water tower and the chimney
      block(land, 22, 0, -8, 42, 11, 10, BRICK); gableRoof(land, [22, -8, 42, 10], { y: 11, h: 7, axis: 'z', color: SLATE, ends: BRICK, rim: STONE }); arches([[22, 10], [42, 10]], { n: 3, w: 4, h: 8, y: 1.4 });
      tower(land, { at: [-27, -3], parts: [[30, 6, BRICK], [1.2, 7.2, STONE], [8, 7, BRICK], [1, 7.6, STONE]], roof: { h: 7, color: SLATE, tip: STONE } }); arches([[-34, 4], [-20, 4]], { n: 3, y: 32.4, h: 4.8 });
      tower(land, { at: [31, -16], seg: 18, parts: [[9, 4.8, STONE, 4.4], [33, 3.9, BRICK, 2.7], [1.4, 3.3, STONE], [4, 2.7, SHADE], [1.4, 3.3, STONE]] });
    },
  },

  // Blue seats with yellow sides like the shirt, steps of white enamel, and a thick rolled rim with bubbles
  stands({ tier, pick, size, rail, ribbon, solid, along, free, niche }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, paint = (u, row, side) => (side === 'far' ? abs(u) > 11 : abs((u + 15.5) % 14 - 7) > 4.6) ? YELLOW : BLUE, o = { run: 1, paint, color: ['#b4d6ec', '#cde6f6'], edge: WHITE, corner: false };
    const roll = (d, y, where) => { rail(d, y, WHITE, { sides: where, t: 0.42, gaps: true }); along(d, 2, (u, side, [x, v, z], f, i) => free(u, side) && solid.ball(0.2 + i % 3 * 0.07, { color: i % 2 ? PALE : WHITE, at: [x, v, z] }, 6, 4), { y: y + 0.35, sides: where }); };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); roll(0.36, 0.85, all);
    // two ducks in foam
    const Y = pick(1.3, 1.6, 1.3), Q = pick(2.9, 4.2, 4.9);
    niche(solid, (b, q) => {
      put(b, { turn: q * -0.25, scale: [1, 1, 0.8] }, (c) => duck(c, 0.6)); blob(b, [0, -0.1, 0], [1, 0.4, 1], FOAM, { low: -Y / Q });
      for (let i = 0; i < 18; i++) { const a = i / 9 * PI; suds(b, sin(a) * (0.87 - i % 2 * 0.05), i % 2 * 0.15 + 0.29 - Y / Q, cos(a) * 0.87, 0.2 + i * 7 % 5 * 0.02, i, 7); }
    }, { m: pick(3.3, 5, 6.4), y: Y, scale: Q });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1, space: 1.02 });
    roll(d, y + 0.2, sides); ribbon(d - 0.1, y - 0.8, 0.8, [BLUE, BLUE, YELLOW], { sides, len: 1.5 });
  },

  // Under the water: blue tiles, foam along the top, and above it the belly and the feet of the duck between bubbles of light
  room(r) {
    const { pick, X, Z, H, walls, beams, lamps } = r, c = pick(6.5, 9, 13), low = pick(1.3, 4.9, 5);
    r.plain({ color: '#3f9fdc' });
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { for (let y = 0; y * 2.4 < H - 2; y++) for (let x = 0; x * 2.4 < l - 2; x++) { const u = x * 2.4 + 0.1, v = y * 2.4 + 0.1; quad(b, [u, v, 0.06], [u + 2.2, v, 0.06], [u + 2.2, v + 2.2, 0.06], [u, v + 2.2, 0.06], (x + y) % 7 ? (x * 3 + y * 5) % 4 ? '#eaf7ff' : PALE : '#ffdb5c'); } for (let u = 1; u < l; u += 3.5) suds(b, u, H - 0.6, 0.3, 1.7 + (u * 7 % 3) * 0.25, u, 7); });
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7.4, 9.4), frame: BRASS, out: 0.4 });
    r.shell((u, v) => 1.6 + sin(u * 14) * 0.7 + sin(v * 12) * 0.7, { y: H, nx: 20, nz: 18, color: (i, k) => ['#4fb8ee', '#7fd0f6', '#38a4e2'][(i * 2 + k) % 3], end: '#7fd0f6' });
    put(beams, { at: [9, H + 1.6, 0], scale: pick(5, 6, 7.5) }, (b) => {
      blob(b, [0, 0.1, 0], [1.5, 0.42, 1], YELLOW, { seg: 20, rows: 10 });
      for (const s of [-1, 1]) { tube(b, [[0, -0.2, s * 0.4], [-0.1, -0.5, s * 0.45]], 0.09, ORANGE, { seg: 7 }); extrude(b, [[-0.9, -0.4], [-0.9, -0.16], [-1.1, 0], [-0.9, 0.16], [-0.9, 0.4], [0, 0.08], [0, -0.08]].map(([x, z]) => [x, z + s * 0.45]), { axis: 'y', from: -0.55, to: -0.48, color: ORANGE }); }
    });
    for (let i = 0; i < pick(16, 24, 32); i++) { const x = -24 + (i * 37 % 60) / 60 * (X + 18), z = ((i * 23 % 40) / 40 - 0.5) * Z * 1.7; lamps.ball(0.5 + i % 4 * 0.25, { color: i % 3 ? WHITE : PALE, at: [x, H + 0.2 - i % 4 * 0.3, z] }, 7, 5); }
  },

  // Ducks swim in a row on the Ems past the old factory
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9be8', '#dff4ff'); disk('#fff0a0', 150, 54, 26); for (const x of [270, 760, 950]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 46, q ? 15 : 22);
    for (let i = 0; i < 30; i++) { const x = i * 36; if (x < 300 || x > 730) disk(i % 2 ? '#4f9a48' : '#63ad52', x, 168, i % 3 ? 26 : 13, i % 3 ? 24 : 58); } box('#8cc063', 0, 170, w, 40);
    poly(SHADE, [[690, 176], [696, 22], [714, 22], [720, 176]]); for (const y of [20, 38]) box(STONE, 691, y, 28, 7);
    box(BRICK, 330, 52, 62, 130); box(STONE, 324, 84, 74, 6); poly(SLATE, [[320, 54], [361, 24], [402, 54]]); box(BRICK, 392, 100, 270, 82); poly(SLATE, [[386, 102], [404, 78], [650, 78], [668, 102]]); box(STONE, 388, 100, 278, 6);
    for (let i = 0; i < 20; i++) { const x = 412 + i % 10 * 26, y = 118 + (i > 9) * 34; disk(STONE, x, y, 8); disk('#33507c', x, y, 6); box('#33507c', x - 6, y, 12, 17); } for (const x of [347, 375]) for (const y of [68, 108, 146]) { disk('#33507c', x, y, 6); box('#33507c', x - 6, y, 12, 14); }
    box(SAND, 0, 184, w, 8); box('#2f9ade', 0, 190, w, h); for (let i = 0; i < 44; i++) box('#8fd4f8', (i * 197) % w, 198 + i * 31 % 54, 46, 3);
    [[140, 0.72], [265, 0.72], [390, 0.72], [515, 0.72], [640, 0.72], [815, 1.25]].forEach(([x, s]) => {
      const y = 232, at = (p) => p.map(([a, e]) => [x + a * s, y + e * s]); poly(YELLOW, at([[-52, -32], [-20, -14], [-20, 8], [-40, 4]])); disk(YELLOW, x, y, 44 * s, 22 * s); disk(YELLOW, x + 26 * s, y - 32 * s, 22 * s); poly(ORANGE, at([[44, -40], [66, -32], [44, -24]])); poly(BLUE, at([[10, -14], [42, -14]]), 8 * s); disk(AMBER, x - 8 * s, y - 2 * s, 22 * s, 10 * s); disk(INK, x + 32 * s, y - 36 * s, 4 * s); box('#bfe6fb', x - 50 * s, y + 14 * s, 100 * s, 5);
    });
  },
};
