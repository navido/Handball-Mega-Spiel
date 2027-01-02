// Athens: the Donnerwolke. The stadium is the thundercloud of Zeus: a heavy ring of cloud, and golden bolts of lightning carry it instead of columns.
// They strike into a round base of white marble. Two winged horses guard the gate. Inside it is an open theatre of marble steps.
// The stadium has no roof. In the match `shell` and `lamp` are hidden, so the cloud and most of the bolts belong to the stands. The Parthenon stays far away, older and quieter.
import { block, blob, colonnade, copies, disc, extrude, face, hill, onWall, post, poplar, put, ringOf, road, spread, tube } from '../kit/parts.js';

const PI = Math.PI, GOLD = '#f2a81d', SHINE = '#ffd83a', AMBER = '#e8930f', WHITE = '#ffffff', MARBLE = '#f3efe6', SHADE = '#cfc6bb', BLACK = '#2b2b33', VIOLET = '#5a48a8', HONEY = '#f7c26c', DUST = '#a8743a';

// A bolt of lightning, h metres high, its tip at the origin. m = -1 mirrors it
const bolt = ([b, g], h, m = 1, t = h * 0.05) => {
  const p = [[-6, 100], [13, 100], [4, 68], [15, 68], [2, 36], [12, 36], [-7, 0], [-2, 28], [-12, 28], [-3, 58], [-14, 58]].map(([x, y]) => [(x + 7 * (1 - y / 100)) * m * h / 100, y * h / 100]);
  extrude(b, p, { from: -t, to: t, color: GOLD, edge: AMBER }); for (const q of [-t - 0.06, t]) extrude(g, p, { from: q, to: q + 0.06, color: SHINE });
};
// A friendly sun that looks over the edge of the cloud, 12 m wide. Short, round rays of two lengths: no star, no wreath
const sun = ([b, g]) => {
  for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.14, l = i % 2 ? 6 : 6.7; tube(b, [[Math.cos(a) * 4, Math.sin(a) * 4, 0], [Math.cos(a) * l, Math.sin(a) * l, 0]], 0.75, AMBER, { top: 0.35, seg: 7 }); }
  blob(g, [0, 0, 0], [4.6, 4.6, 1.5], '#ffcf3a', { seg: 16, rows: 10 });
  for (const s of [-1, 1]) { blob(b, [s * 1.6, 0.9, 1.35], [0.5, 0.75, 0.3], BLACK, { seg: 8, rows: 6 }); blob(b, [s * 2.7, -0.6, 1.05], [0.7, 0.5, 0.3], '#f58a4a', { seg: 8, rows: 6 }); }
  tube(b, [[-1.5, -0.9, 1.4], [-0.8, -1.7, 1.45], [0, -2, 1.45], [0.8, -1.7, 1.45], [1.5, -0.9, 1.4]], 0.22, '#a8501e', { seg: 6 });
};
// A ball of cloud: violet below, white above
const puff = (b, x, y, z, r, seg = 10) => {
  const k = b.size * 3; b.ball(r, { color: WHITE, at: [x, y, z], scale: [1.1, 0.95, 1.1] }, seg, seg * 0.7 | 0);
  for (let i = k; i < b.p.length; i += 3) { const t = Math.min(1, Math.max(0, (b.p[i + 1] - y) / r * 0.7 + 0.32)); [[0.07, 1], [0.04, 0.95], [0.28, 1]].forEach(([low, top], a) => { b.c[i + a] = low + (top - low) * t; }); }
};
// The plan: an ellipse around the stands
const ring = (n, m = 0) => ringOf(n, { x: 8, rx: 43 + m, rz: 35 + m });
const out = ([x, z]) => Math.atan2((x - 8) / 1.5, z);
// All bolts that carry the cloud. Those at the front stand over the way of the cameras, so they belong to the building
const carry = (b, front) => ring(32).forEach((p, i) => { if (i % 2 && front === (p[0] < 20 && Math.abs(p[1]) < 9)) put(b, { at: [p[0], 2, p[1] * (front ? 1.4 : 1)], turn: out(p) }, (q) => bolt(q, 25, i % 4 > 1 ? 1 : -1)); });
// A running key pattern, s = size
const key = (b, l, y, s, z = 0.04) => { const n = Math.round(l / s / 6), w = l / n, u = w / 6; for (let i = 0; i < n; i++) for (const [x0, y0, x1, y1] of [[0, 0, 6, 1], [0, 1, 1, 5], [1, 4, 5, 5], [4, 2, 5, 4], [2, 2, 4, 3]]) face(b, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([p, q]) => [i * w + p * u, y + q * s, z]), [0, 0, 1], GOLD); };
// A winged horse of marble, looks to +z
const horse = ([b, g]) => {
  blob(b, [0, 1.5, 0], [0.42, 0.48, 1], WHITE); tube(b, [[0, 1.65, 0.6], [0, 2.3, 1], [0, 2.85, 1.15]], 0.38, WHITE, { top: 0.2 }); blob(b, [0, 2.8, 1.45], [0.17, 0.2, 0.46], WHITE, { rot: [0.5, 0, 0], seg: 10, rows: 7 });
  tube(b, [[0, 3.15, 1.1], [0, 2.6, 0.75], [0, 2, 0.4]], 0.14, SHADE); tube(b, [[0, 1.7, -0.9], [0, 1.8, -1.4], [0, 0.7, -1.6]], 0.2, SHADE, { top: 0.05 });
  for (const s of [-1, 1]) {
    const x = s * 0.24; tube(b, [[x, 1.3, -0.7], [x, 0.7, -0.85], [x, 0, -0.75]], 0.17, WHITE, { top: 0.1 }); tube(b, s > 0 ? [[x, 1.4, 0.7], [x, 1.15, 1.35], [x, 0.6, 1.25]] : [[x, 1.3, 0.7], [x, 0, 0.75]], 0.16, WHITE, { top: 0.1 });
    post(b, s * 0.1, 2.95, 1.2, 0.06, 0.3, WHITE, 0);
    put(g, { at: [s * 0.35, 1.7, 0], rot: [0, 0, -s * 0.35] }, (q) => { extrude(q, [[0.5, 0], [0.45, 0.9], [0, 1.8], [-1.3, 2.5], [-1, 1.85], [-1.6, 1.65], [-1.1, 1.2], [-1.5, 0.9], [-0.8, 0.5], [-0.5, 0]], { axis: 'x', from: -0.07, to: 0.07, color: '#fff4dc', edge: HONEY }); });
  }
};

export default {
  id: 'athen', open: true,
  name: { de: 'Donnerwolke', en: 'The Thundercloud' }, hello: { de: 'YASSAS!', en: 'YASSAS!' }, colors: [SHINE, BLACK],
  look: { out: VIOLET, wood: '#f3dfb8', area: '#ee7440', steps: [MARBLE, SHADE] },
  mood: { like: 'dusk', top: '#3a4aa4', low: '#a99cee', cloud: '#ffc9b8', land: '#ffffff', light: '#ffe0b4', power: 1.2, mist: ['#c4b4f0', 0.003, 6, 0.0002] }, light: 'sunny', floor: 'warm',

  // Attica in the evening: olive trees, cypresses, white houses below the rock, and blue hills far away
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8fb56a'); for (let i = 0; i < 18; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9dc077' : '#82a95f');
    road(ground, [[-170, 0], [-40, 0]], 15, MARBLE); for (const [x, h] of [[-120, 42], [250, 50]]) hill(land, x, -310, { rx: 150, rz: 60, h, color: '#8f92c0', seed: h });
    const at = []; for (let i = 0; i < 34; i++) { const a = i * 0.1 - 0.1, r = 66 + i % 3 * 11; at.push({ at: [78 + Math.cos(a) * r * 1.05, 0, -160 + Math.sin(a) * r], turn: PI / 2 - a, light: 1 - i % 4 * 0.04 }); }
    copies(land, at.filter(({ at: [x, , z] }) => free(x, z, 12)), (b) => { block(b, -4, 0, -4, 4, 6, 4, WHITE); block(b, -4.4, 6, -4.4, 4.4, 7.2, 4.4, '#cf7a50'); face(b, [[-1, 0, 4.05], [1, 0, 4.05], [1, 3, 4.05], [-1, 3, 4.05]], [0, 0, 1], '#3f6fb0'); });
    spread(rnd, 30, [-190, -190, 190, 96], (x, z) => free(x, z, 14) && Math.abs(z) > 30 && Math.hypot(x - 78, z + 160) > 100, (x, z, i) => {
      if (i % 3 > 1) return poplar(land, x, z, 1.7, '#3f7348'); post(land, x, 0, z, 0.9, 4, '#8a7058', 0.6, 5); land.ball(3.6, { color: '#8fa873', at: [x, 5.6, z], scale: [1.2, 0.7, 1] }, 7, 5); land.ball(2.4, { color: '#a3b888', at: [x + 2, 7.2, z] }, 6, 4);
    });
  },

  house({ ground, shell, lamp, sign: text }) {
    for (const [m, c] of [[13, MARBLE], [11, '#e7c26a'], [10, MARBLE]]) disc(ground, 8, 0, 43 + m, 35 + m, c); disc(ground, 8, 0, 43, 35, '#e9e2d6');
    for (let i = 0; i < 3; i++) extrude(shell, ring(48, 4.6 - i * 1.2), { axis: 'y', from: 0, to: (i + 1) * 0.7, color: i % 2 ? MARBLE : WHITE, edge: i % 2 ? SHADE : MARBLE, holes: [ring(48, -3)] });
    carry([shell, lamp], true);
    // the gate between two bolts, and the horses beside it
    for (const s of [-1, 1]) { post(shell, -36.5, 2, s * 7, 1.1, 10, MARBLE, 0.95, 12); put([shell, lamp], { at: [-42, 0, s * 16.5], turn: -PI / 2 }, (b) => { block(b[0], -2.2, 0, -5, 2.2, 3, 5, MARBLE); put(b, { at: [0, 3, 0], scale: 3.9 }, horse); }); }
    block(shell, -38.5, 12, -10.5, -34.5, 16, 10.5, MARBLE); block(shell, -39, 16, -11, -34, 16.8, 11, WHITE);
    text({ at: [-38.7, 14, 0], w: 18, h: 3, back: VIOLET });
    put([shell, lamp], { at: [-41.6, 31, 0], turn: -PI / 2 }, sun);
    // a hall of columns under the last row
    for (const s of [-1, 1]) onWall([shell, lamp], s > 0 ? [[-16, 25.5], [25, 25.5]] : [[25, -25.5], [-16, -25.5]], ([b, g], l) => { block(b, 0, 2, -0.4, l, 5.6, 0, VIOLET); colonnade(b, [[0.8, 1], [l - 0.8, 1]], { n: 13, h: 5.6, r: 0.55, color: WHITE }); block(b, 0, 5.6, -0.3, l, 7.9, 1.6, MARBLE); key(g, l, 6, 0.33, 1.66); });
    // old columns, some of them broken
    for (const [x, z, h] of [[-33, 36, 9], [-28, 39.5, 5], [43, 37, 9], [48, 33, 3.4], [-34, -36, 8], [-29, -39.5, 4]]) {
      block(shell, x - 1.9, 0, z - 1.9, x + 1.9, 0.8, z + 1.9, MARBLE); tube(shell, [[x, 0.8, z], [x, h, z], [x + 0.3, h + 0.7, z]], 1.35, [WHITE, SHADE], { top: 1.1, seg: 6 }); if (h > 7) { block(shell, x - 1.8, h + 0.4, z - 1.8, x + 1.8, h + 1.3, z + 1.8, WHITE); tube(shell, [[x + 3, 1.2, z + 3.4], [x + 7.5, 1.2, z + 4.4]].map(([a, y, c]) => [a, y, Math.sign(z) * Math.min(Math.abs(c), 41.5)]), 1.2, SHADE, { seg: 10 }); }
    }
    text({ at: [8, 30.5, 40], turn: 0, w: 23, h: 5, back: SHINE, ink: BLACK });
  },

  // The Parthenon on its steep rock: 8 columns in front, 17 on the long side, no roof, and the broken gables
  landmark: {
    name: { de: 'Parthenon', en: 'Parthenon' }, at: [78, -160], turn: -0.65, scale: 1.08,
    build({ land: b }) {
      hill(b, 0, 0, { rx: 50, rz: 54, h: 27, color: '#b99c80', cap: '#cdbf94', rough: 0.3, flat: 0.74, seg: 15, seed: 3 });
      for (let i = 0; i < 3; i++) block(b, i - 18, 26 + i * 0.8, i - 31, 18 - i, 26.8 + i * 0.8, 31 - i, i % 2 ? DUST : HONEY);
      const col = (x, z) => { post(b, x, 28.4, z, 1.1, 13, HONEY, 0.85, 8); b.box(2.5, 0.9, 2.5, { color: HONEY, at: [x, 41.3, z] }); };
      for (const s of [-1, 1]) {
        for (let i = 0; i < 8; i++) col(i * 4 - 14, s * 28); for (let i = 1; i < 16; i++) col(s * 14, i * 3.5 - 28);
        block(b, -15.3, 41.7, s * 28 - 1.3, 15.3, 45, s * 28 + 1.3, HONEY); block(b, s * 14 - 1.3, 41.7, -26.7, s * 14 + 1.3, 44.99, 26.7, HONEY);
        for (let i = 0; i < 15; i++) b.box(1, 1.5, 0.3, { color: DUST, at: [i * 2.1 - 14.7, 44, s * 29.35] }); for (let i = 0; i < 27; i++) b.box(0.3, 1.5, 1, { color: DUST, at: [s * 15.35, 44, i * 2.15 - 28] });
        extrude(b, [[-16, 45], [16, 45], [7, 47.5], [5.6, 47], [4, 48.6], [-1, 49.4], [-4, 48.4], [-5, 46.6], [-8.5, 47.3]], { from: s * 28 - 1, to: s * 28 + 1, color: HONEY, edge: DUST });
        block(b, s * 8 - 0.7, 28, -19, s * 8 + 0.7, s > 0 ? 38 : 36, 19, DUST);
      }
    },
  },

  // Steps of white marble. The seats carry zigzags of lightning in yellow and black
  stands({ tier, solid, glow, front, niche, rnd, at }) {
    const paint = (u, row) => (Math.abs(row - Math.abs(((u + 60) % 10) - 5)) < 1.1 ? VIOLET : SHINE), o = { paint, color: [WHITE, MARBLE], edge: GOLD, corner: false }, sides = ['left', 'right'];
    const low = tier({ ...o, rows: 6, rise: 0.6 }), d = low.d + 0.5, y = low.y + 1.9; tier({ ...o, at: d, rows: 4, y, rise: 0.66, sides });
    front(low.d + 0.3, 0, y, WHITE, { sides });
    for (const s of [-1, 1]) onWall(glow, s < 0 ? [[-16, -15.48 - low.d + 0.32], [25, -15.48 - low.d + 0.32]] : [[25, 15.48 + low.d - 0.32], [-16, 15.48 + low.d - 0.32]], (b, l) => key(b, l, low.y + 0.7, 0.2));
    // the cloud
    ring(22, -2.5).forEach(([x, z], i) => puff(solid, x, 30 + i % 2, z, [7.2, 5.4, 6.4][i % 3], i % 3 === 1 ? 10 : 12)); ring(17, -3.5).forEach(([x, z], i) => puff(solid, x, 34 + i % 2, z, [5.6, 3.4, 4.4][i % 3]));
    ring(20, 4.5).forEach(([x, z], i) => x > -30 && !(z > 0 && Math.abs(x - 8) < 14) && puff(solid, x, [27, 33.5, 30][i % 3], z, [2.6, 3.2, 2.2][i % 3], 7));
    carry([solid, glow], false);
    for (let i = 0; i < 11; i += 1) { const z = i * 3 - 15, h = 6.2 + 1.6 * Math.sin(i / 10 * PI); puff(solid, 34.5 + i % 2, h - 2, z, 2.6); }
    put([solid, glow], { at: [32, 9, 0], turn: -PI / 2, scale: 0.46 }, sun);
    // thin bolts shoot out of it
    ring(32, 1).forEach((p, i) => { if (i % 4 < 1 && p[0] > -30) put(glow, { at: [p[0], 15, p[1]], turn: out(p), rot: [-0.2, 0, i % 8 ? 0.25 : -0.25] }, (q) => bolt([q, q], 13, i % 8 ? 1 : -1, 0.2)); });
    // a small thundercloud in both corners: its bolt strikes the marble
    niche([solid, glow], (b) => {
      for (const [r, h, c] of [[5, 0.6, WHITE], [4, 1.2, MARBLE]]) extrude(b[0], ringOf(18, { rx: r }), { axis: 'y', from: 0, to: h, color: c, edge: SHADE });
      put(b, { at: [0, 1.1, 0] }, (q) => bolt(q, 7.2, 1, 0.5)); for (const [x, v, z, r] of [[-3, 8.3, 0, 2.2], [0, 9, 0, 3], [3, 8.3, 0, 2.2], [0, 8, 2, 2]]) puff(b[0], x, v, z, r);
    }, { m: 5.5 });
  },
};
