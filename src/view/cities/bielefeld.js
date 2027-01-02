// Bielefeld: the Nirgendwo-Halle. Everybody in Germany knows the joke that Bielefeld does not exist. So this stadium is not there:
// somebody has drawn a house with thick black lines into the air, and only its red door, its windows and its chimney are real.
// What the eye sees first is a solid line, what lies behind is dashed, as in a drawing. The fans walk through the door and are gone.
// Inside it is a real hall, painted so that it seems to be not there either: sky above, hills around, and the lines of the house.
import { arcOf, beam, block, brush, clock, copies, disc, extrude, field, fir, flagpole, gableRoof, gabled, hill, loft, path, post, put, quad, road, smoke, spread, tower, tree, windows } from '../kit/parts.js';

const INK = '#1d1e26', RED = '#e02f3c', WHITE = '#ffffff', SKY = '#8fd0f5', LAWN = '#86bd62', WOOD = '#3f8048', STONE = '#e6d2a2', WALL = '#b3a284', SHADE = '#85765c', DARK = '#3c3a44', WARM = '#ffe08a', SAND = '#e6d6b0', GREY = '#c9d4df';

// The line of the drawing from p to q, w thick. dash = length of one dash with its gap, 0 = not dashed
const line = (b, p, q, w = 1, dash = 0, c = INK) => {
  const n = dash ? Math.max(1, Math.round(Math.hypot(...p.map((v, i) => v - q[i])) / dash)) : 1, at = (t) => p.map((v, i) => v + (q[i] - v) * t);
  for (let i = 0; i < n; i++) beam(b, at(i / n), at((i + (dash ? 0.6 : 1)) / n), w, c);
};
// A red window with curtains that hangs in the air, its middle at the origin, w wide and h high. l = Builder that shines
const pane = ([b, l], w, h) => {
  block(l, -w / 2, -h / 2, -0.15, w / 2, h / 2, 0.15, SKY);
  for (const s of [-1, 1]) { block(b, s * w / 2 - 0.3, -h / 2, -0.35, s * w / 2 + 0.3, h / 2, 0.35, RED); extrude(l, [[s * w * 0.46, h * 0.48], [s * w * 0.06, h * 0.48], [s * w * 0.34, -h * 0.05], [s * w * 0.4, -h * 0.48], [s * w * 0.46, -h * 0.48]], { from: -0.25, to: 0.25, color: WHITE }); }
  for (const [y, t, m] of [[-h / 2, 0.45, 0.8], [h / 2, 0.45, 0.6], [0, 0.2, 0]]) block(b, -w / 2 - m, y - t, -0.45, w / 2 + m, y + t, 0.45, RED); block(b, -0.2, -h / 2, -0.4, 0.2, h / 2, 0.4, RED);
};

// A pencil that stands on its tip at the origin and leans to +x, l metres long
const pencil = (b, l, lean) => {
  const S = Math.sin(lean), C = Math.cos(lean), rows = [[0, 0, INK], [0.07, 0.025, '#f0cf98'], [0.22, 0.08, RED], [0.86, 0.08, WHITE], [0.9, 0.08, INK], [1, 0.08, INK], [1, 0]], at = ([t, r], a) => { const u = Math.cos(a) * r, v = [t, u, Math.sin(a) * r].map((q) => q * l); return [v[0] * S + v[1] * C, v[0] * C - v[1] * S, v[2]]; };
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const a = i * 1.0472, e = a + 1.0472; quad(b, at(rows[k], e), at(rows[k], a), at(rows[k + 1], a), at(rows[k + 1], e), k === 2 && i % 2 ? '#b01c2c' : rows[k][2]); }
};

export default {
  id: 'bielefeld',
  name: { de: 'Nirgendwo-Halle', en: 'Nowhere Hall' }, hello: { de: 'GIBT\'S DOCH!', en: 'IT IS REAL!' }, colors: [INK, RED],
  look: { out: '#4f9fd0', wood: '#f0cf98', area: '#e2553f' },
  mood: { like: 'grey', weather: null, top: '#5f9ad4', low: '#d3e9f7', mist: ['#dbe8f0', 0.006, 7, 0.0009] }, light: 'sunny', floor: 'soft',
  hall: ({ pick }) => ({ x: pick(31, 35, 42), z: pick(21, 25, 32), h: pick(13, 14.5, 18) }),

  // Meadows at the edge of the Teutoburg Forest, with the town below the castle
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#94c86e' : '#78b058');
    road(ground, [[-170, 0], [-44, 0]], 14, SAND);
    for (const [x, z, h] of [[240, -250, 34], [60, -300, 30], [-130, -290, 26]]) hill(land, x, z, { rx: 130, rz: 60, h, color: WOOD, cap: '#4d9152' });
    for (let k = 0; k < 2; k++) copies(land, Array.from({ length: 12 }, (_, i) => ({ at: [-178 + i * 14 + k * 6, 0, -104 - k * 17 - (i % 3) * 5], turn: 0.3, light: 0.9 + (i % 3) * 0.07 })), (b) => gabled(b, { w: 11, h: 8, top: 6.5, wall: WHITE, beams: k ? '' : DARK, roof: '#b04e3c' }));
    spread(rnd, 64, [-200, -210, 280, 170], (x, z) => free(x, z, 16) && Math.hypot(x - 90, z + 122) > 62 && !(x < 20 && z < -84 && z > -150), (x, z, i) => (i % 3 ? tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']) : fir(land, x, z, rnd(1.4, 2), '#2f7448')));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const A = -41, E = pick(26, 36, 47), Z = pick(19, 25, 32), h = pick(11, 14, 18), top = pick(23, 28, 34), w = pick(1, 1.15, 1.35), D = 4.4, 
      // every line is a little too long, as if somebody had drawn it with a ruler
      l = (p, q, dash, t = w, o = 1.5) => { const d = p.map((v, i) => q[i] - v), n = o / Math.hypot(...d), e = (v, s) => v.map((c, i) => (i === 1 ? Math.max(0.3, c + d[i] * n * s) : c + d[i] * n * s)); line(shell, e(p, -1), e(q, 1), dash ? t * 0.8 : t, dash ? D : 0); };
    // the house: two gables, the eaves, the ridge
    for (const [x, d] of [[E, 1], [A, 0]]) { const g = [[0, -Z], [h, -Z], [top, 0], [h, Z], [0, Z]].map(([y, z]) => [x, y, z]); for (let i = 0; i < 4; i++) l(g[i], g[i + 1], d && i !== 3); if (!d) l(g[1], g[3]); }
    for (const [y, z, d] of [[0.3, -Z, 1], [h, -Z, 1], [top, 0, 0], [h, Z, 0], [0.3, Z, 0]]) l([A, y, z], [E, y, z], d); l([E, 0.3, -Z], [E, 0.3, Z], 1);
    for (const s of [-1, 1]) l([A, 0.3, s * Z], [A, 0.3, s * 8]);
    // windows
    const n = pick(3, 4, 5), W = pick(5, 5.4, 6), P = pick(5.6, 6, 7), on = (at, turn, a = W, b = P) => put([shell, lamp], { at, turn }, (q) => pane(q, a, b));
    for (let i = 0; i < n; i++) on([A + (i + (size > 1 ? 1.15 : 0.7)) * (E - A) / (n + (size > 1 ? 0.7 : 0.4)), h * 0.53, Z], 0);
    for (const s of [-1, 1]) on([A, h * 0.53, s * pick(13.2, 13.2, 17)], -Math.PI / 2);
    // the chimney floats over the roof and smokes
    const cx = E - pick(13, 17, 24), cy = (h + top) / 2 + 1.5; block(shell, cx - 2, cy, Z / 2 - 2, cx + 2, cy + pick(5, 6.5, 8), Z / 2 + 2, '#b8402f'); block(shell, cx - 2.5, cy + pick(5, 6.5, 8), Z / 2 - 2.5, cx + 2.5, cy + pick(6, 7.5, 9), Z / 2 + 2.5, INK);
    smoke(shell, cx, cy + pick(6, 7.5, 9), Z / 2, { h: pick(4, 5.5, 9), r: pick(1.6, 2, 2.8), drift: 9, n: 5 });
    // towers
    for (const [x, z, r, H, up, d] of [[A + 5.5, Z - 5.5, 5.5, pick(0, 25, 29), 11, 0], [E - 6.5, 6.5 - Z, 6.5, 32, 13, 1]].slice(0, size - 1)) {
      const c = [[-r, -r], [-r, r], [r, r], [r, -r]].map(([a, b]) => [x + a, z + b]);
      c.forEach(([a, b], i) => { const [e, f] = c[(i + 1) % 4], back = d || i > 1; l([a, 0, b], [a, H, b], d || i === 3, w * 0.8); l([a, H, b], [e, H, f], back, w * 0.8); l([a, H, b], [x, H + up, z], 0, w * 0.8, 0); });
      if (size > 2) path(shell, [[x, H + up - 1, z], [x, H + up + 4.6, z], [x + 9, H + up + 4.2, z], [x + 9, H + up + 0.2, z], [x, H + up + 1, z]], 0.4, RED);
      on([x, H - 5, z + r], 0, 4.6, 5); on([x - r, H - 5, z], -Math.PI / 2, 4.6, 5);
      if (!d) clock(shell, { at: [x, h / 2, z + r + 0.3], r: 3, turn: 0 }), clock(shell, { at: [x - r - 0.3, h / 2, z], r: 3 });
    }
    // the door: open, full of light, and nothing behind it. A doormat in front
    const o = 6.2, y = pick(9, 10, 11.5), x = A - 1.5;
    block(lamp, x + 0.3, 0, -o, x + 0.6, y, o, WARM); for (const s of [-1, 1]) {
      block(shell, x - 0.6, 0, s * (o + 0.6) - 0.6, x + 1, y, s * (o + 0.6) + 0.6, RED);
      put([shell, lamp], { at: [x - 0.6, 0, s * (o + 0.5)], turn: Math.PI + s * 0.5 }, ([b, g]) => { block(b, 0, 0.4, -0.3, 6, y - 0.3, 0.3, RED); for (const v of [0.12, 0.55]) block(b, 1, y * v, -0.4, 5, y * (v + 0.32), 0.4, '#a81e2c'); b.ball(0.5, { color: WARM, at: [5.2, y * 0.48, 0], scale: [1, 1, 1.8] }, 8, 6); });
    }
    block(shell, x - 0.8, y, -o - 1.4, x + 1.1, y + 1.2, o + 1.4, RED);
    field(ground, -52, -5.5, -43, 5.5, RED); field(ground, -51.3, -4.8, -43, 4.8, '#8a5a3a');
    sign({ at: [x - 1, y + 3, 0], w: pick(18, 21, 26), h: pick(2.6, 3, 3.6), back: WHITE, ink: INK });
    // an arrow to nowhere
    const v = -pick(15, 18, 23); post(shell, -46, 0, v, 0.4, 13, INK); extrude(shell, [[6, 1], [-2, 1], [-2, -0.5], [-7, 3], [-2, 6.5], [-2, 5], [6, 5]].map(([a, b]) => [v + a, b + 10]), { axis: 'x', from: -46.9, to: -46.4, color: RED }); sign({ text: '?', at: [-47, 13, v + 1], w: 4, h: 3.8, back: RED });
    // the pencil that is just drawing it
    put(shell, { at: [E, h + 0.6, Z] }, (b) => pencil(b, pick(16, 22, 31), -0.2));
    if (size < 3) return;
    // stairs that lead to nothing
    for (let i = 0; i < 12; i++) block(shell, 2 + i * 2.6, 0.6 + i * 1.5, 36, 4.4 + i * 2.6, 1.3 + i * 1.5, 41.5, i % 2 ? RED : WHITE);
  },

  landmark: {
    name: { de: 'Sparrenburg', en: 'Sparrenburg Castle' }, at: [90, -122], turn: -0.3,
    build({ land, rnd }) { // it looks to +z. A round tower of pale stone, low round bastions, a hill with woods
      loft(land, [[-0.5, 62, 58, LAWN], [6, 46, 42, WOOD], [13, 32, 28, '#8abb64'], [13, 0, 0]], { seg: 24 });
      const plan = [[24, 14], [0, 20], [-25, 12], [-22, -14], [20, -16]]; // the walls between the bastions
      extrude(land, plan, { axis: 'y', from: 8, to: 19.2, color: '#8abb64', edge: WALL });
      for (const [x, z, r, h] of [[26, 13, 10.5, 21.5], [-26, 11, 12, 20], [0, 19, 7, 18], [20, -16, 9, 20.6]]) {
        loft(land, [[7, r * 1.16, r * 1.16, WALL], [h - 2.6, r, r, SHADE], [h - 2, r * 1.04, r * 1.04, WALL], [h, r * 1.04, r * 1.04, SAND], [h, r * 0.84, r * 0.84, SHADE], [h - 1, r * 0.84, r * 0.84, '#7fb35a'], [h - 1, 0, 0]], { seg: 20, at: [x, 0, z] });
        for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.54; land.box(1.3, 1.6, 0.6, { color: DARK, at: [x + Math.cos(a) * r * 1.04, h - 5.4, z + Math.sin(a) * r * 1.04], rot: [0, Math.PI / 2 - a, 0] }); }
      }
      // the tower
      tower(land, { at: [-5, 0], y: 18, seg: 18, parts: [[2, 7, WALL], [20, 6, STONE, 5.6], [1, 5.7, SHADE, 6.7], [2, 6.7, STONE]], roof: { kind: 'crown', h: 1.8, color: STONE } });
      tower(land, { at: [-3.5, -1], y: 42.6, seg: 10, parts: [[4, 2.4, STONE], [0.8, 2.9, SHADE]], roof: { kind: 'crown', h: 1.2, color: STONE } });
      flagpole(land, -3.5, -1, { y: 47, h: 7, w: 5, d: 2.8, colors: [RED, WHITE] });
      for (const [a, y] of [[1.2, 24], [1.9, 30], [1.2, 35]]) land.box(1.1, 2.6, 0.7, { color: DARK, at: [-5 + Math.cos(a) * 5.85, y, Math.sin(a) * 5.85], rot: [0, Math.PI / 2 - a, 0] });
      // the house beside it
      block(land, 2, 18, -7, 17, 27, 2, '#dcc8a0'); gableRoof(land, [2, -7, 17, 2], { y: 27, h: 7, color: '#a5483c', ends: '#dcc8a0', rim: SAND }); windows(land, [[2, 2], [17, 2]], { n: 4, y: 21.5, w: 1.6, h: 3.4, round: 'point', color: DARK });
      spread(rnd, 60, [-60, -56, 60, 56], (x, z) => { const q = Math.hypot(x / 62, z / 58); return q > 0.6 && q < 0.96; }, (x, z, i) => { const y = Math.max(0, 17 * (1 - Math.hypot(x / 62, z / 58)) + 0.5); i % 3 ? tree(land, x, z, rnd(0.9, 1.3), ['#3f8a44', '#57a04c'], '#6b4a34', y) : fir(land, x, z, rnd(0.9, 1.2), '#2f7448', '', y); });
    },
  },

  // Black chairs, red ones at the ends of every block, and every tenth is only an outline. The steps are white paper with a dashed line
  stands({ tier, along, box, pick, size, solid, glow, corners }) {
    let k = 0;
    const seat = ([x, y, z], face, { u }) => put(solid, { at: [x, y, z], turn: face }, (b) => {
      const c = Math.abs(((u + 41) % 10) - 5) > 3.4 ? RED : INK, q = (x0, y0, x1, y1) => quad(b, [x0, y0, -0.2], [x1, y0, -0.2], [x1, y1, -0.27], [x0, y1, -0.27], c);
      if (k++ % 10 === 4) { q(-0.34, 0.3, -0.24, 0.8); q(0.24, 0.3, 0.34, 0.8); q(-0.24, 0.7, 0.24, 0.8); q(-0.24, 0.3, 0.24, 0.4); return; }
      q(-0.34, 0.3, 0.34, 0.8); quad(b, [-0.34, 0.33, 0.2], [0.34, 0.33, 0.2], [0.34, 0.3, -0.2], [-0.34, 0.3, -0.2], c);
    });
    const o = { seat, color: [WHITE, '#e6edf4'], stairs: GREY }, both = ['left', 'right'], rows = pick(4, 6, 6);
    const edge = (d, y, sides) => along(d, 2.6, (u, side) => box(side, u - 0.8, u + 0.8, y - 0.16, y + 0.03, d - 0.05, d + 0.12, INK), { sides });
    const low = tier({ ...o, rows, run: 1, rise: 0.58, sides: size > 1 ? 'all' : both, corner: 'cut', gap: (u, r, side) => side === 'corner' });
    for (let i = 0; i < rows; i++) edge(i, 0.6 + i * 0.58, size > 1 ? 'all' : both);
    if (size > 2) { const at = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at, rows: 5, y, rise: 0.72, sides: both, float: 1 }); for (let i = 0; i < 5; i++) edge(at + i * 0.95, y + i * 0.72, both); }
    // two chairs and a lamp float in the corners
    corners((x, z, q) => put([solid, glow], { at: [x + 3, 3, z + q * 3], turn: -Math.PI / 2 - q * 0.8, scale: pick(0.9, 1.2, 1.3) }, ([b, g]) => {
      for (const s of [-1, 1]) put(b, { at: [s * 2, s * 0.5, 0], turn: -s * 0.3 }, (c) => { block(c, -1, 0.9, -0.9, 1, 1.2, 0.9, RED); block(c, -1, 1.2, -0.9, 1, 3, -0.6, RED); for (const u of [-0.85, 0.85]) for (const v of [-0.75, 0.75]) block(c, u - 0.12, 0, v - 0.12, u + 0.12, 0.9, v + 0.12, INK); });
      post(b, 0, 0, -1, 0.12, 4, INK); post(b, 0, 0, -1, 0.8, 0.2, INK); loft(g, [[3.6, 1.3, 1.3, WARM], [5, 0.7, 0.7]], { seg: 10, at: [0, 0, -1] });
    }));
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps, rnd } = r, low = pick(1.2, 4.9, 5), up = pick(4, 5, 6);
    r.plain({ color: SKY });
    for (const s of ['left', 'far', 'right']) r.on(s, (b, l) => { // hills around the hall, and the lines of the house
      for (let x = 0; x < l; x += 9) extrude(b, arcOf([Math.max(0, x - 5), 0], [Math.min(l, x + 13), 0], pick(5, 6.5, 8) + (x % 4) * 0.6, 8), { from: -0.1, to: 0.06 + (x % 2) * 0.06, color: x % 2 ? '#7fba62' : '#93c972' });
      for (let x = l % 8.5; x < l; x += 8.5) line(b, [x, 0, 0.3], [x, H, 0.3], 0.45);
    });
    r.mural({ from: pick(5, 6, 9), to: 2 * Z - pick(5, 6, 9), y0: low, y1: low + pick(7, 7.6, 9), frame: INK, out: 0.7 });
    for (const s of ['left', 'right']) r.on(s, ([b, l], len) => { for (let x = 21; x < len; x += 8.5) put([b, l], { at: [x - 4.25 + (s === 'left' ? len % 8.5 : 0), H - 4, 0.4] }, (q) => pane(q, 3.6, 4)); }, [walls, glow]);
    r.shell((u, v) => (1 - Math.abs(v * 2 - 1)) * up, { nx: 1, nz: 2, color: '#a4dcff' });
    extrude(beams, [[-Z, H], [0, H + up], [Z, H]], { axis: 'x', from: X, to: X + 0.3, color: SKY }); for (let x = -28; x < X; x += 8.5) path(beams, [[x, H, -Z], [x, H + up - 0.3, 0], [x, H, Z]], 0.5, INK);
    for (let i = 0; i < 15; i++) { const z = rnd(-Z + 3, Z - 3), x = rnd(-24, X - 3); for (const q of [-1, 0, 1]) lamps.ball(q ? 1.3 : 1.9, { color: WHITE, at: [x, H + (1 - Math.abs(z) / Z) * up - 0.4, z + q * 1.9], scale: [1, 0.2, 1] }, 7, 4); }
    r.strips({ rows: pick([-6, 6], [-9, 0, 9], [-13, -5, 5, 13]), step: 5, l: 3.2, w: 0.7, y: H - 0.6, color: WHITE });
  },

  // The castle over the town. Left it has its colours, on the right somebody still has to paint it
  mural(g, w, h) {
    const { box, disk, sky } = brush(g);
    box('#fbf8ef', 0, 0, w, h);
    const scene = (paint) => {
      const p = (c, pts) => { g.beginPath(); pts.forEach((q) => g.lineTo(...q)); g.closePath(); if (paint) { g.fillStyle = c; g.fill(); } else g.stroke(); }, e = (c, x, y, a, b) => p(c, Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * 0.262) * a, y + Math.sin(i * 0.262) * b])), b = (c, x, y, a, d) => p(c, [[x, y], [x + a, y], [x + a, y + d], [x, y + d]]);
      e(WOOD, 512, 262, 420, 112); e('#63ad52', 512, 270, 300, 92);
      for (const [x, a] of [[380, 74], [640, 80]]) { p(WALL, [[x - a, 130], [x + a, 130], [x + a * 1.15, 212], [x - a * 1.15, 212]]); b(SHADE, x - a - 5, 122, a * 2 + 10, 12); for (const q of [-40, 0, 40]) e(DARK, x + q, 168, 8, 11); }
      b(WALL, 440, 146, 130, 62); b('#dcc8a0', 548, 92, 84, 54); p('#a5483c', [[540, 92], [566, 62], [618, 62], [642, 92]]);
      b(STONE, 476, 40, 62, 110); b(SHADE, 468, 34, 78, 10); for (let i = 0; i < 5; i++) b(STONE, 468 + i * 16.5, 22, 11, 13); b(STONE, 500, 8, 22, 26); for (const y of [62, 98]) b(DARK, 502, y, 9, 20);
      for (let i = 0; i < 13; i++) { const x = 14 + i * 82, y = 218 + (i % 2) * 8; b(i % 2 ? WHITE : '#f4dfb8', x, y, 56, 50); p(RED, [[x - 6, y], [x + 28, y - 28], [x + 62, y]]); b(DARK, x + 22, y + 10, 12, 14); }
    };
    g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(560, 0); g.lineTo(480, h); g.lineTo(0, h); g.clip(); sky(w, h, '#3f9ae4', '#d4effd'); disk('#fff0a0', 120, 56, 28); for (const x of [250, 390]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 48, q ? 14 : 21); scene(1); g.restore();
    g.save(); g.beginPath(); g.moveTo(560, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(480, h); g.clip(); g.strokeStyle = INK; g.lineWidth = 4; g.setLineDash([11, 7]); scene(0); g.restore();
  },
};
