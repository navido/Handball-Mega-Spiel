// Pforzheim: the Edelstein-Arena. The stadium IS a cut gemstone in a golden ring, made in the city of gold.
// A huge blue stone with the facets of a real brilliant sits in a low ring of gold, and strong claws hold its edge.
// Behind it the ring goes up in a circle: it is the wheel in which the golden hamster runs. Inside one sits in the stone itself.
// Small stone with four claws, larger stone with six, then eight claws and two side stones in red and green. The landmark is the Castle Church.
import { arcade, blob, block, brush, copies, cutOf, disc, extrude, face, fir, gabled, hill, loft, nave, onWall, path, put, quad, ringOf, road, spread, starOf, tower, tube, windows } from '../kit/parts.js';

const PI = Math.PI, GOLD = '#ffc636', SUN = '#ffe07a', AMBER = '#d98f1c', NAVY = '#16306e', SKY = '#6cc4f2', WHITE = '#ffffff', CREAM = '#fff0d4', PINK = '#f58a94', INK = '#2a2030', FUR = '#ffb040';
const BLUES = ['#8fdcff', '#3f9df0', '#c9f1ff', '#2878d8', '#62c2fb', '#1d58b8'], STONE = '#e2a684', SHADE = '#b0705a', ROOF = '#7c3a36', LAWN = '#479a66', WATER = '#2f6fc4', SMALL = { seg: 10, rows: 6 };

// A brilliant. ring = 16 points [x, z] of its widest line, y = heights of foot, widest line, middle and flat top, f = the size there.
// colors = of the facets, [l, w, c] = builder, width and colour of the lines on the edges, flip = seen from the inside
const gem = (b, ring, y, [f0, f2, f3], colors, [l, w, c], flip) => {
  const mx = (ring[0][0] + ring[8][0]) / 2, mz = (ring[4][1] + ring[12][1]) / 2, row = (k, f) => ring.map(([x, z]) => [mx + (x - mx) * f, y[k], mz + (z - mz) * f]), [B, G, S, T] = [row(0, f0), row(1, 1), row(2, f2), row(3, f3)];
  const q = (n, ...p) => quad(b, ...(flip ? p.reverse() : p), colors[n % colors.length]), line = (...p) => path(l, p, w, c);
  for (let i = 0; i < 16; i += 2) {
    const j = (i + 1) % 16, k = (i + 2) % 16, h = (i + 15) % 16;
    q(i * 2, S[j], G[i], S[h], T[i]); q(i / 2 + 2, S[j], S[j], T[i], T[k]); q(i + 1, G[j], G[i], S[j], S[j]); q(i / 2 + 3, G[k], G[j], S[j], S[j]);
    if (f0) { q(i + 3, B[j], B[i], G[i], G[j]); q(i / 2 + 5, B[k], B[j], G[j], G[k]); line(B[i], G[i]); }
    line(G[i], S[j], G[k]); line(S[h], T[i], S[j]); line(G[j], S[j]);
  }
  const top = T.filter((_, i) => i % 2 < 1); face(b, top, [0, flip ? -1 : 1, 0], colors[2]); path(l, top, w, c, true); path(l, G, w * 1.3, c, true);
};
// Eight sharp corners and the middles between them, f = size, corner 0 lies beside +x. For gem()
const eight = (x, z, rx, rz, f = 1) => Array.from({ length: 16 }, (_, i) => { const a = (i + 1) / 8 * PI, q = i % 2 ? 0.924 * f : f; return [x + Math.cos(a) * rx * q, z + Math.sin(a) * rz * q]; });
// A hamster that runs to +z, about 2 units long, its feet at the origin. look = turns the head
const hamster = (b, look) => {
  blob(b, [0, 0.72, -0.1], [0.56, 0.56, 0.85], FUR, { e: 2.3, seg: 12, rows: 8 }); blob(b, [0, 0.56, 0], [0.47, 0.44, 0.78], CREAM, SMALL);
  for (const s of [-1, 1]) for (const [z, e] of [[0.5, s * 0.35], [-0.55, s * -0.35]]) tube(b, [[s * 0.34, 0.45, z], [s * 0.36, 0.06, z + e + 0.1]], 0.13, PINK, { seg: 5 });
  put(b, { at: [0, 1, 0.62], turn: look }, () => {
    blob(b, [0, 0.12, 0.1], [0.58, 0.5, 0.52], FUR, { seg: 14, rows: 9 }); blob(b, [0, -0.1, 0.5], [0.24, 0.17, 0.2], CREAM, SMALL); b.ball(0.08, { color: PINK, at: [0, 0.02, 0.7] }, 6, 4);
    for (const s of [-1, 1]) {
      blob(b, [s * 0.4, -0.12, 0.28], [0.34, 0.3, 0.32], CREAM, SMALL); b.ball(0.18, { color: FUR, at: [s * 0.36, 0.58, 0], scale: [1, 1, 0.5] }, 8, 5); b.ball(0.11, { color: PINK, at: [s * 0.36, 0.58, 0.07], scale: [1, 1, 0.5] }, 6, 4);
      b.ball(0.12, { color: INK, at: [s * 0.24, 0.26, 0.53] }, 7, 5); b.ball(0.045, { color: WHITE, at: [s * 0.24 + 0.04, 0.32, 0.63] }, 5, 3);
    }
  });
};
// The golden wheel with the hamster in it, looks to +z, its middle at the origin. He runs up to s * x
const wheel = (b, r, s) => { const d = r * 0.3, n = 20;
  const at = (i, z) => [Math.sin(i / n * PI * 2) * r, Math.cos(i / n * PI * 2) * r, z], all = [...Array(n).keys()];
  for (const z of [-d, d]) path(b, all.map((i) => at(i, z)), r * 0.11, GOLD, true);
  for (const i of all) path(b, [at(i, -d), at(i, d)], r * 0.06, SUN); for (let i = 0; i < n; i += n / 4) path(b, [at(i + 2, -d), [0, 0, -d]], r * 0.07, AMBER);
  put(b, { rot: [0, 0, s * 0.5] }, () => put(b, { at: [0, r * -0.93, 0], turn: s * PI / 2, scale: r * 0.74 }, () => hamster(b, s * -0.95)));
};
// A sunflower seed on a wall, a = tilt
const seed = (b, x, y, z, s, a) => { for (const [w, c] of [[1, NAVY], [0.3, CREAM]]) face(b, [[0, 1], [0.5, 0.1], [0.36, -0.6], [0, -0.8], [-0.36, -0.6], [-0.5, 0.1]].map(([u, v]) => { const p = u * w * s, q = v * (w + 1) / 2 * s; return [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a), z + 0.05 / w]; }), [0, 0, 1], c); };

export default {
  id: 'pforzheim',
  name: { de: 'Edelstein-Arena', en: 'Gemstone Arena' }, hello: { de: 'GOLDIG HIER!', en: 'GOLDEN DAYS!' }, colors: [SKY, WHITE],
  look: { out: '#2767b8', wood: '#f0cf9a', area: '#ee8a3c' },
  mood: { like: 'night', power: 1.15, fill: 0.85, mist: ['#7088c8', 0.005, 7, 0.0008] }, light: 'cool', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The gate to the Black Forest: dark woods on the hills, three rivers that meet, and the town with warm windows
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#4a9866' : '#387c54');
    for (const [m, c] of [[5, '#c8b890'], [0, WATER]]) for (const p of [[[-420, 130], [-120, 84], [10, 78], [110, 40], [300, 30]], [[10, 78], [160, 190]], [[110, 40], [330, -90]]]) road(ground, p, 17 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, '#e6cf98');
    for (const [x, h] of [[240, 42], [90, 30], [-120, 44]]) hill(land, x, -290, { rx: 160, h, color: '#2c6a50' });
    const at = Array.from({ length: 18 }, (_, i) => ({ at: [-170 + i * 11, 0, -92 - (i % 3) * 14], turn: rnd(-0.2, 0.2) }));
    copies(land, at, (b) => gabled(b, { roof: '#b9543c' })); copies(glow, at, (b) => windows(b, [[-4.5, 5.2], [4.5, 5.2]], { n: 3, rows: 2, y: 1.4, gap: 4}));
    spread(rnd, 70, [-190, -200, 280, 24], (x, z) => free(x, z, 12) && Math.hypot(x - 96, z + 150) > 50 && !(z < -78 && x < 30) && Math.abs(z) > 14 && !(x > 100 && z > -80), (x, z) => fir(land, x, z, rnd(1.5, 2.5), '#256b4c'));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x = pick(-4, 1, 6), rx = pick(38.5, 44.5, 50), rz = pick(28, 34.5, 41.5), h = pick(6, 7, 8), y = pick(13, 16, 18.5), top = pick(21.5, 27.5, 33), F = pick(0.84, 0.81, 0.78);
    disc(ground, x, 0, rx + 12, rz + 12, '#e6cf98'); disc(ground, x, 0, rx + 8, rz + 8, '#a79cc4');
    // the ring with its seeds
    loft(shell, [[0, 1.5, AMBER], [1, 1.5, GOLD], [1.3, 0, GOLD], [h - 1.3, 0, SUN], [h - 1, 1.3, GOLD], [h, 1.3, GOLD], [h, -3]].map(([v, m, c]) => [v, rx * F + m, rz * F + m, c]), { seg: 48, at: [x, 0, 0] });
    const n = pick(38, 44, 50), p = ringOf(n, { x, rx: rx * F, rz: rz * F }); p.forEach((a, i) => onWall(shell, [p[(i + 1) % n], a], (b, l) => seed(b, l / 2, h / 2, 0.1, h * 0.27, i % 2 ? 0.4 : -0.4)));
    gem(lamp, eight(x, 0, rx, rz), [h - 0.5, y, y + (top - y) * 0.58, top], [F - 0.02, 0.84, 0.58], BLUES, [lamp, pick(0.35, 0.42, 0.5), WHITE]);
    // the claws
    for (const i of [[2, 5, 0, 7], [2, 3, 4, 5, 0, 7], [0, 1, 2, 3, 4, 5, 6, 7]][size - 1]) {
      const at = (f, v) => { const [u, w] = eight(x, 0, rx, rz, f)[i * 2]; return [u, v, w]; }, r = pick(1.5, 1.7, 2), e = at(0.88, y + (top - y) * 0.44);
      tube(shell, [at(F + 0.03, 0), at(F + 0.06, h), at(1.03, y - 1), at(1.01, y + 1.6), e], [r * 1.3, r, r, r, r * 0.8], GOLD); shell.ball(r * 1.15, { color: SUN, at: e }, 10, 7);
    }
    // the wheel, on two feet
    const R = pick(9, 12, 15), cy = pick(20.4, 25.3, 33), wx = pick(24, 30, 36);
    put(shell, { at: [wx, cy, -9], turn: -0.6 }, (b) => { wheel(b, R, -1); for (const s of [-1, 1]) path(b, [[s * R * 0.5, -cy, -R * 0.3], [0, 0, -R * 0.3]], R * 0.1, AMBER); });
    if (size > 2) for (const s of [-1, 1]) { loft(shell, [[0, 7.5, 7.5, AMBER], [3, 7, 7, GOLD], [3.2, 8, 8, SUN], [4, 8, 8]], { seg: 20, at: [-27, 0, s * 33] }); gem(lamp, eight(-27, s * 33, 9.8, 9.8), [3.5, 8, 11.5, 14], [0.75, 0.82, 0.54], s > 0 ? ['#f0485e', '#c01834', '#ff8c98', '#94102c'] : ['#3cc880', '#14904c', '#90f0b8', '#0c6c3c'], [lamp, 0.3, WHITE]); }
    for (const [u, v, w] of [[0.1, y + 3, 0.96], [-0.5, top, 0.3], [0.45, top + 1, 0.2]].slice(0, size)) put(lamp, { at: [x + u * rx, v, w * rz], turn: -0.6 }, (b) => extrude(b, starOf(4, 3.2, 0.6), { to: 0.3, color: WHITE }));
    // the gate
    const w = pick(8.5, 9.5, 11), g = pick(8, 9, 10.5); arcade(shell, [[-35, -w], [-35, w]], { n: 1, h: g, depth: 7.4, pier: 1 - 5.6 / w, spring: 0.3, color: GOLD, edge: AMBER, pane: [lamp, '#ffe9ae'] });
    for (const s of [-1, 1]) onWall(shell, [[-42.4, -w], [-42.4, w]], (b) => seed(b, w + s * (w + 5.6) / 2, 4, 0, 2, s * 0.3));
    block(shell, -43, g, -w - 0.7, -33, g + 3.4, w + 0.7, SUN); sign({ at: [-43.1, g + 1.7, 0], w: w * 1.9, h: 2.9, back: NAVY, ink: SUN });
  },

  landmark: {
    name: { de: 'Schloßkirche St. Michael', en: 'Castle Church of St. Michael' }, at: [96, -150], turn: -0.3, scale: 0.97,
    build({ land, glow, rnd }) { // it looks to +z, like everything in a landmark. The west end with the tower is on the left
      loft(land, [[-0.5, 50, 38, '#4a9866'], [5, 42, 27, '#5aa870'], [10, 34, 18, '#8fb878'], [10, 0, 0]], { seg: 24 });
      put([land, glow], { at: [0, 10, 0] }, ([b, g]) => {
        const lit = [g, '#ffd47a'], west = { turn: -PI / 2 };
        block(b, -12, 0, -10, 8, 7.5, 10, SHADE); put([b, g], { at: [-12, 0, 0], ...west }, ([q]) => nave(q, { w: 11, l: 20, h: 13, rise: 8, n: 4, color: STONE, shade: SHADE, roof: ROOF, lit }));
        loft(b, [[7.5, 10, 10.6, ROOF], [11, 10, 5.4]], { e: 0, seg: 8, at: [-2, 0, 0] });
        put([b, g], { at: [8, 0, 0], ...west }, ([q]) => nave(q, { w: 13, l: 22, h: 17, rise: 12, n: 4, color: '#dba080', shade: SHADE, roof: ROOF, lit })); // the Gothic choir
        // the strong tower in the west, with round arches
        tower(b, { at: [-19, 0], parts: [[1, 9, SHADE], [11, 8.3, STONE], [0.8, 8.8, SHADE], [11, 7.8, STONE], [1, 8.5, SHADE]], roof: { h: 15, color: ROOF } });
        for (const wall of [[[-27, 8], [-11, 8]], [[-27, -8], [-27, 8]]]) windows(g, wall, { n: 2, y: 15.5, w: 2.6, h: 6, round: true, off: 0.6, color: lit[1], frame: [b, CREAM] });
        windows(b, [[-27, -8], [-27, 8]], { n: 1, y: 1, w: 6, h: 8, round: true, off: 0.7, color: INK, frame: [b, CREAM] }); windows(g, [[-27, 8], [-11, 8]], { n: 3, y: 4, w: 1.6, h: 5, round: true, off: 0.5, color: lit[1] });
      });
      spread(rnd, 26, [-48, -36, 48, 36], (x, z) => { const d = Math.hypot(x / 50, z / 38); return d > 0.72 && d < 0.96 && z < 20; }, (x, z) => fir(land, x, z, rnd(0.9, 1.4), '#256b4c', '', (1 - Math.hypot(x / 50, z / 38)) * 18));
    },
  },

  // Sky blue seats with white dots, golden edges and a golden chain. The corners belong to the hamsters
  stands({ tier, pick, size, along, ribbon, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, paint: (u, row) => (row % 2 < 1 && Math.round(u + 60) % 4 === (row % 4 ? 2 : 0) ? WHITE : SKY), color: ['#3a66b0', '#4674c0'], edge: GOLD, corner: false };
    const chain = (d, y, where) => along(d, 1, (u, side, at, f, i) => free(u, side) && put(solid, { at, turn: f }, (b) => (i % 2 ? b.box(1, 0.16, 0.3, { color: AMBER }) : path(b, [[-0.75, 0, 0], [-0.4, 0.34, 0], [0.4, 0.34, 0], [0.75, 0, 0], [0.4, -0.34, 0], [-0.4, -0.34, 0]], 0.2, SUN, true))), { y, sides: where });
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); chain(0.2, 1, all);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    chain(d - 0.1, y + 0.5, sides); ribbon(d - 0.14, y - 0.9, 0.8, [SKY, WHITE, SKY, GOLD], { sides, len: 0.9 });
  },

  // Inside the stone: walls with facets, a golden setting, and the crown of the brilliant as the roof with lines of light
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(4, 8, 13), low = pick(1.2, 4.9, 5), pts = r.cut(C, { color: '#4f8ed8' }), tint = ['#5b9fe6', '#7fbcf2', '#4a86d2', '#9bd0f8', '#3f78c6'];
    for (let i = 0; i < 5; i++) onWall([walls, glow], [pts[i], pts[i + 1]], ([b, g], l) => {
      const n = Math.max(1, Math.round(l / 8)), w = l / n, m = H * 0.55, e = H - 1;
      for (let k = 0; k < n; k++) { const a = k * w, c = a + w / 2, z = a + w, t = (q) => tint[(k * 2 + i + q) % 5]; for (const [q, ...p] of [[0, [a, 0], [z, 0], [c, m]], [1, [a, 0], [c, m], [a, e]], [2, [z, 0], [z, e], [c, m]], [3, [a, e], [c, m], [z, e]]]) face(b, p.map(([u, v]) => [u, v, 0.04]), [0, 0, 1], t(q)); for (const q of [a, z]) path(g, [[q, e, 0.1], [c, m, 0.1], [q, 1, 0.1]], 0.14, '#e8f8ff'); }
      block(b, 0, H - 1.2, 0, l, H, 0.5, GOLD); for (let u = 1; u < l; u += 2.4) seed(b, u, H - 0.6, 0.5, 0.5, 1.2);
    });
    r.mural({ from: pick(6, 8.8, 13.8), to: 2 * Z - pick(6, 8.8, 13.8), y0: low, y1: low + pick(6.6, 7.4, 9), frame: GOLD, out: 0.5 });
    const R = pick(3.6, 4.5, 5.6); r.niche(walls, (b, q) => { put(b, { at: [0, R + 1.1, 0] }, () => wheel(b, R, q)); loft(b, [[0, R * 0.7, R * 0.5, AMBER], [0.8, R * 0.6, R * 0.45, GOLD], [0.8, 0, 0]], { seg: 14 }); });
    const ring = ringOf(16, { x: (X - 30) / 2, rx: (X + 30) / 2 - 1.5, rz: Z - 1.5, e: 3.4 }); r.ceiling(NAVY, H + 8);
    extrude(beams, cutOf(-45, X, Z, 0.1), { axis: 'y', from: H - 0.1, to: H + 0.3, color: GOLD, holes: [ring] });
    gem(beams, ring, [0, H, H + 2.6, H + 5], [0, 0.76, 0.45], BLUES, [lamps, pick(0.3, 0.36, 0.45), WHITE], true);
  },

  // A hamster with full cheeks, the Castle Church, and the window of a goldsmith
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2b6fd0', '#ffd9a0'); disk('#fff3c0', 330, 50, 26); 
    for (let i = 0; i < 30; i++) { const x = i * 36; poly(i % 2 ? '#2c7a54' : '#3a8c60', [[x - 30, 200], [x, 110 + i % 3 * 12], [x + 30, 200]]); }
    disk('#7cc070', 512, 250, 300, 62); box('#5aa860', 0, 214, w, 50);
    // the church
    box(STONE, 486, 126, 66, 72); poly(ROOF, [[480, 128], [492, 100], [556, 100], [556, 128]]); box('#dba080', 548, 108, 86, 90); poly(ROOF, [[542, 110], [556, 64], [626, 64], [640, 110]]);
    for (let i = 0; i < 4; i++) { box(NAVY, 558 + i * 19, 128, 9, 54); disk(NAVY, 562.5 + i * 19, 128, 4.5, 8); box(SHADE, 569 + i * 19, 120, 5, 78); } for (let i = 0; i < 3; i++) box(NAVY, 498 + i * 18, 148, 8, 28);
    box(STONE, 424, 78, 62, 120); for (const y of [76, 136]) box(SHADE, 420, y, 70, 6); poly(ROOF, [[416, 78], [455, 14], [494, 78]]); for (const x of [442, 468]) { box(NAVY, x - 6, 100, 12, 28); disk(NAVY, x, 100, 6); } box(INK, 444, 166, 22, 32); disk(INK, 455, 166, 11);
    // the hamster with a seed
    disk(FUR, 180, 220, 92, 80); disk(CREAM, 180, 236, 60, 62); for (const s of [-1, 1]) { disk(FUR, 180 + s * 62, 52, 26); disk(PINK, 180 + s * 62, 54, 15); }
    disk(FUR, 180, 110, 88, 70); for (const s of [-1, 1]) { disk(CREAM, 180 + s * 50, 134, 46, 38); disk(INK, 180 + s * 34, 92, 11, 13); disk(WHITE, 184 + s * 34, 87, 4); } disk(CREAM, 180, 128, 26, 20); disk(PINK, 180, 114, 10, 7); poly(INK, [[168, 130], [180, 136], [192, 130]], 4);
    disk(NAVY, 180, 196, 15, 28); disk(CREAM, 180, 196, 5, 22); for (const s of [-1, 1]) disk(PINK, 180 + s * 22, 200, 14, 11);
    // the shop
    box(NAVY, 720, 40, 270, 190); box('#fff3cf', 736, 84, 238, 124); box(AMBER, 712, 206, 286, 24); for (let i = 0; i < 9; i++) { box(i % 2 ? WHITE : SKY, 712 + i * 31.8, 36, 31.8, 30); disk(i % 2 ? WHITE : SKY, 728 + i * 31.8, 66, 15.9, 12); }
    for (const [x, c] of [[784, '#e8324c'], [855, SKY], [926, '#1fae68']]) { poly(GOLD, Array.from({ length: 17 }, (_, i) => [x + Math.sin(i / 8 * PI) * 24, 168 + Math.cos(i / 8 * PI) * 24]), 9); poly(c, [[x - 20, 122], [x - 11, 110], [x + 11, 110], [x + 20, 122], [x, 146]]); poly(WHITE, [[x - 20, 122], [x + 20, 122]], 3); }
  },
};
