// Ludwigshafen: the Eulenbaum. The building IS a thousand-year-old hollow tree in the Palatinate Forest. Two large knotholes glow like the eyes of an owl,
// a piece of bark between them is the beak, and owls live in the other holes. Its roots reach out to the left and the right of the way.
// A stump with one green branch, then a trunk with four small crowns, then a whole crown with a rope bridge, owl houses and strings of lights.
// Inside: walls of bark, glowing holes, an owl family in both corners, and branches that cross each other in the moonlight.
import { arcade, arcOf, beam, blob, block, brush, cone, disc, extrude, face, fir, gableRoof, hill, loft, onWall, put, quad, ringOf, road, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, { sin, cos } = Math, RED = '#e0313d', WINE = '#8c1c3c', WHITE = '#ffffff', BARK = '#a8683e', LIGHT = '#c98a54', DARK = '#6e402c', TAN = '#e6b878', CREAM = '#fff0d0', INK = '#2c2436', AMBER = '#ffb52e', GLOW = '#ffdf7a', FUR = '#9a6244', LEAF = ['#3f9a4c', '#2f8048', '#58b455'], STONE = '#e2c08a', BRICK = '#b0523f', SLATE = '#44568c', WATER = '#3f8fe0';

// An owl, 2 units high, looks to +z. l = Builder of the shining eyes
const owl = ([b, l], fur = FUR, seg = 12) => {
  blob(b, [0, 1, 0], [0.74, 1, 0.62], fur, { taper: 0.12, seg, rows: 8 }); blob(b, [0, 0.72, 0.2], [0.52, 0.66, 0.5], TAN, { seg, rows: 6 });
  for (const s of [-1, 1]) {
    blob(b, [s * 0.68, 0.85, -0.05], [0.2, 0.66, 0.42], DARK, { rot: [0, 0, s * 0.16], seg: 8, rows: 6 }); cone(b, s * 0.42, 1.68, 0.05, 0.2, 0.55, DARK, 5);
    b.ball(0.35, { color: CREAM, at: [s * 0.3, 1.44, 0.4], scale: [1, 1, 0.5] }, seg, 6); l.ball(0.25, { color: AMBER, at: [s * 0.29, 1.44, 0.54], scale: [1, 1, 0.4] }, seg, 6); b.ball(0.13, { color: INK, at: [s * 0.27, 1.44, 0.63], scale: [1, 1, 0.4] }, 8, 5);
  }
  tube(b, [[0, 1.36, 0.55], [0, 1.24, 0.78], [0, 1.02, 0.78]], [0.1, 0.12, 0.01], AMBER, { seg: 5 });
};
// A hole in the bark with warm light in it, looks to +z
const hole = ([b, l], r, c = LIGHT) => { extrude(l, ringOf(18, { rx: r }), { to: 0.3, color: AMBER }); extrude(l, ringOf(18, { rx: r * 0.8 }), { from: 0.1, to: 0.4, color: GLOW }); tube(b, ringOf(12, { rx: r * 1.1 }).concat([[r * 1.1, 0]]).map(([x, y]) => [x, y, 0.2]), r * 0.2, c, { seg: 6 }); };
// A ball of leaves with points all around it
const bush = (b, rnd, x, y, z, r) => {
  const k = rnd(0, 3) | 0; b.ball(r, { color: LEAF[k], at: [x, y, z], scale: [1, 0.8, 1] }, 9, 6);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, v = 0.9 - i * 0.09, q = Math.sqrt(1 - v * v), c = cos(a) * q, s = sin(a) * q, P = (m, up, t) => [x + (c * m - sin(a) * t) * r, y + (v * 0.8 * m + up) * r, z + (s * m + cos(a) * t) * r];
    face(b, [P(0.96, 0.25, 0), P(1.12, 0, 0.2), P(1.3, -0.3, 0), P(1.12, 0, -0.2)], [c, v + 0.3, s], LEAF[(k + 1 + i % 2) % 3]);
  }
};

export default {
  id: 'ludwigshafen',
  name: { de: 'Eulenbaum', en: 'Owl Tree' }, hello: { de: 'UHU, UHU!', en: 'TWIT-TWOO!' }, colors: [RED, WHITE],
  look: { out: '#2f6a4c', wood: '#efc88e', area: '#e2553f' },
  mood: { like: 'night', low: '#5f84cc', light: '#dce2ff', power: 1.1, fill: 0.85, land: '#b4c0f0', mist: ['#7088c8', 0.004, 7, 0.0003] }, light: 'warm', floor: 'gold',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // A clearing in the Palatinate Forest: rocks of red sandstone, vines, and the Rhine
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#5f9f58'); disc(ground, 40, 150, 120, 40, '#6fb062');
    road(ground, [[-170, 0], [-40, 0]], 15, STONE);
    for (const [m, c] of [[40, CREAM], [34, WATER]]) road(ground, [[-420, -170], [-160, -120], [60, -100], [170, -62], [420, -20]], m, c);
    for (const [x, z] of [[-190, -300], [0, -330], [330, -230]]) hill(land, x, z, { rx: 160, rz: 80, h: 30, color: LEAF[1] });
    for (let i = 0; i < 9; i++) block(land, -150 + i * 9, 0, -84, -147 + i * 9, 3, -42, LEAF[i % 3]);
    for (const [x, z, r] of [[-70, 62, 6], [-60, 67, 4], [84, 52, 7], [93, 58, 5]]) for (const [y, w, h] of [[0.7, 1, 1.1], [1.6, 1.2, 0.35]]) blob(land, [x, r * y, z], [r * w, r * h, r * w], BRICK, { e: 3, seg: 10, rows: 6, low: -0.5 });
    spread(rnd, 76, [-200, -210, 280, 170], (x, z) => free(x, z, 18) && Math.hypot(x - 90, z + 124) > 44 && (z < -150 || z > 84 || (x > 80 && z > -34)), (x, z, i) => (i % 3 ? fir(land, x, z, rnd(1.6, 2.6), LEAF[1]) : tree(land, x, z, 2, LEAF)));
  },

  house({ ground, shell, lamp, pick, size, sign, rnd }) {
    const x1 = pick(32, 40, 50), cx = (x1 - 37) / 2, rx = x1 - cx, rz = pick(23, 28.5, 33), top = pick(19, 23.5, 29), both = [shell, lamp];
    // a point of the trunk: a = angle, y = height, o = metres in front of it. turn = looks to the outside there
    const at = (a, y, o = 0) => { const k = 0.88 + 0.15 * Math.exp(-y / 3); return [cx + cos(a) * (rx * k + o), y, sin(a) * (rz * k + o)]; }, turn = (a) => Math.atan2(cos(a) * rz, sin(a) * rx);
    for (const [m, c] of [[12, LEAF[1]], [7, DARK]]) disc(ground, cx, 0, rx + m, rz + m, c);
    // the trunk: ridges of bark with deep gaps between them, moss at the foot
    const n = pick(26, 30, 34), rows = [-0.5, 1.5, 4, 8, 13, 18, 23, 29].filter((y) => y < top).concat(top), last = rows.length - 1;
    for (let i = 0; i < n; i++) {
      const P = (k, r) => { return at((i + [0, 0.62, 0.8, 1][k]) / n * PI * 2 + sin(r * 1.3 + 1) * 0.03, rows[r] + (r === last && k < 2 ? 1 + sin(i * 7) : 0), k === 2 ? -1.7 : 0); };
      for (let r = 0; r < last; r++) for (let k = 0; k < 3; k++) quad(shell, P(k + 1, r), P(k, r), P(k, r + 1), P(k + 1, r + 1), k ? DARK : BARK);
    }
    loft(shell, [1, 0.84, 0.8, 0.62, 0.58, 0.4, 0.36, 0.2, 0.16, 0].map((k, i) => [top - 0.2, rx * 0.96 * k, rz * 0.96 * k, i % 2 ? LIGHT : TAN]), { seg: 32, at: [cx, 0, 0] });
    // the roots
    for (const [a, l] of [[PI - 0.44, 10], [PI + 0.44, 10], [PI - 0.95, 9], [PI + 0.95, 9], [2, 7], [1.35, 7], [0.85, 7], [0.3, 4], [-0.9, 7], [-1.6, 7]]) tube(shell, [at(a, 7, -1), at(a, 3.4, 2), at(a + 0.03, 1.1, l * 0.6), at(a - 0.02, 0.2, l)], [1.6, 2.5, 1.7, 0.5], BARK, { seg: 8 });

    // the face of the owl: eyes, beak and brows that end in leaves
    const R = pick(3.7, 4.6, 5.6), y = pick(13.8, 16.6, 20.2), q = pick(0.29, 0.29, 0.31), f = at(PI, y)[0];
    for (const s of [-1, 1]) {
      const a = PI - s * q; put(both, { at: at(a, y, 1.6), turn: turn(a), scale: R }, ([b, l]) => {
        for (let i = 0; i < 18; i++) { const t = i * PI / 9; b.box(0.25, 0.62, 0.3, { color: i % 2 ? TAN : LIGHT, at: [sin(t) * 1.34, cos(t) * 1.34, -0.1], rot: [0.25, 0, -t] }); }
        hole([b, l], 1, DARK); b.ball(0.46, { color: INK, at: [-s * 0.12, 0, 0.42], scale: [1, 1, 0.3] }, 14, 8); l.ball(0.13, { color: WHITE, at: [-s * 0.12 + 0.16, 0.2, 0.55] }, 7, 5);
      });
      const e = [f + 1, y + R * 1.8, s * R * 3.1]; tube(shell, [[f - 2, y + R * 1.05, 0], [f - 3, y + R * 1.5, s * R * 1.4], e], [R * 0.3, R * 0.34, R * 0.16], DARK);
      for (const [u, v, w] of [[0, 0, 0], [0.5, 0.8, 0.5], [0.8, -0.1, -0.5]]) bush(shell, rnd, e[0] + u * R, e[1] + v * R, e[2] + w * s * R, R * 0.6);
    }
    tube(shell, [[f - 0.5, y + R * 0.7, 0], [f - 3.6, y - R * 0.1, 0], [f - 3.4, y - R * 1.15, 0]], [R * 0.3, R * 0.4, 0.05], TAN);
    // the door between the roots
    const w = pick(8.6, 9.6, 11), h = pick(7.2, 8.4, 10); arcade(shell, [[-31, -w], [-31, w]], { n: 1, h, depth: 10, pier: 1 - 5.6 / w, color: BARK, edge: DARK }); block(lamp, -38.7, 0, -5.7, -32, h * 0.9, 5.7, GLOW);
    tube(shell, [[-44, 0.3, -w - 2], [-41, h * 0.6, -w], [-41, h + 0.4, -w * 0.5], [-41, h + 0.4, w * 0.5], [-41, h * 0.6, w], [-44, 0.3, w + 2]], 1.3, LIGHT);
    sign({ at: [-42.6, h + pick(0.7, 0.9, 1), 0], w: w * 1.3, h: pick(2.5, 2.9, 3.3), back: WINE });

    // the holes of the long sides, and who lives there
    const S = pick(2.7, 3.2, 3.6);
    for (const [a, v, k, who] of [[2.2, 0.62, 1, 1], [1.82, 0.36, 0.7, 0], [1.5, 0.48, 1.1, 1], [1.16, 0.38, 0.8, 1], [0.86, 0.68, 0.9, 0], [0.5, 0.45, 1, 1]]) put(both, { at: at(a, top * v, 0.3), turn: turn(a), scale: S * k }, (o) => { hole(o, 1); if (who) put(o, { at: [0, -0.95, 0.35], scale: 0.84 }, owl); });

    // the crown
    for (const [x, v, z, r] of pick([[8, 22.4, -6, 5]], [[-18, 29, -14, 6.6], [-10, 29, 15, 6.6], [20, 29, 16, 6.6], [22, 29, -12, 6.6]], [[-3, 37, 0, 9], [18, 37, 0, 10], ...[-2.5, -1.7, -0.8, 0, 0.8, 1.6, 2.4].map((a) => [10 + cos(a) * 28, 32.5, sin(a) * 25, 9.5])])) {
      tube(shell, [[cx + (x - cx) * 0.6, top - 4, z * 0.6], [cx + (x - cx) * 0.9, v - r * 0.7, z * 0.9], [x, v, z]], [r * 0.34, r * 0.25, r * 0.15], BARK);
      for (let i = 0; i < 8; i++) { const k = i ? r * 0.95 : 0; bush(shell, rnd, x + cos(i * 2.4) * k, v + (i % 3 - 0.6) * r * 0.5, z + sin(i * 2.4) * k, r * 0.62); }
    }
    if (size < 2) return;
    // a string of lights, a rope bridge between two owl houses
    for (let i = 0; i < 72; i++) lamp.ball(0.5, { color: i % 3 ? GLOW : RED, at: at(i * PI / 36, top - 1 - 2 * Math.abs(sin(i * PI / 9)), 1.4) }, 6, 4);
    if (size < 3) return;
    const a = [-15, 23, 35], e = [29, 23, 35];
    for (const p of [a, e]) put(both, { at: p }, (o) => { const [b] = o; beam(b, [0, -8, -9], [0, 0, 0], 1.6, BARK); block(b, -4, 0, -3, 4, 0.6, 4, LIGHT); block(b, -2.8, 0.6, -3, 2.8, 5, 1.95, TAN); gableRoof(b, [-2.8, -3, 2.8, 2], { y: 5, h: 3, axis: 'z', color: RED, ends: TAN }); put(o, { at: [0, 3.2, 2.1] }, (q) => hole(q, 1.4)); });
    arcOf(a, e, -3, 26, true).forEach(([x, y, z]) => shell.box(1.2, 0.4, 3.5, { color: TAN, at: [x, y, z + 1] })); tube(shell, arcOf([-12, 26, 38.4], [26, 26, 38.4], -3, 10, true), 0.25, CREAM, { seg: 5 });
  },

  landmark: {
    name: { de: 'Pegeluhr am Rhein', en: 'River Level Clock' }, at: (k) => k.pick([92, -132], [92, -132], [100, -142]), turn: -0.3, scale: 0.93,
    build({ land, glow }) {
      // the quay
      block(land, -22, -0.5, -14, 22, 5, 12, BRICK); block(land, -23, 5, -15, 23, 6, 13, STONE);
      // the tower
      const top = tower(land, { at: [0, 0], y: 6, parts: [[5, 8.6, BRICK, 7.8], [1, 8.4, STONE], [12, 6.9, STONE, 6.7], [1, 7.6, BRICK], [14, 7, STONE], [1.4, 8.4, BRICK]], roof: { kind: 'tent', h: 12, color: SLATE } });
      for (const a of [0, -PI / 2]) put([land, glow], { turn: a }, ([b, l]) => {
        windows(l, [[-6, 6.9], [6, 6.9]], { n: 3, y: 15, w: 1.8, h: 5.5, round: true, color: GLOW });
        for (const s of [-6.3, 6.3]) for (let i = 0; i < 9; i++) block(b, s - 1, 12.4 + i * 3.1, 6, s + 1, 13.9 + i * 3.1, 7.3, BRICK);
        // the dial: ten marks and one hand
        put([b, l], { at: [0, top - 8.4, 7] }, ([c, g]) => {
          extrude(c, ringOf(28, { rx: 7 }), { to: 0.7, color: INK }); extrude(g, ringOf(28, { rx: 6.2 }), { to: 0.9, color: CREAM });
          for (let i = 0; i < 10; i++) { const t = i * PI / 5; c.box(0.7, i % 5 ? 1.3 : 2.1, 0.4, { color: INK, at: [sin(t) * 5, cos(t) * 5, 1], rot: [0, 0, -t] }); }
          beam(c, [-1.2, -1.5, 1.3], [3.2, 4, 1.3], 0.9, RED); c.ball(1, { color: RED, at: [0, 0, 1.2] }, 10, 6);
        });
      });
      // a cargo ship on the Rhine
      put(land, { at: [-22, 0, 29], turn: 0.1 }, (b) => {
        loft(b, [[-0.5, 24, 4, INK], [2.4, 26, 5, RED], [3.4, 26, 5, SLATE], [3.4, 0, 0]], { seg: 20, e: 4 }); for (let i = 0; i < 6; i++) block(b, -12 + i * 5.6, 3.4, -3, -6.8 + i * 5.6, 9 - i % 2 * 3, 3, [AMBER, RED, LEAF[0]][i % 3]);
        block(b, -21, 3.4, -2.6, -16, 10, 2.6, WHITE); 
      });
    },
  },

  // A row of logs, then red seats with stripes of wine red. The front edge is a branch with leaves
  stands({ tier, pick, size, rail, along, ribbon, solid, X, Z }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#c99560', '#d8a670'], edge: CREAM, corner: false, paint: (u) => (((u + 60) / 1.96 | 0) % 3 ? RED : WINE) };
    const leaves = (d, y, sides) => along(d, 1.3, (u, side, [x, v, z], a, i) => face(solid, [[-0.5, 0], [0, 0.45], [0.6, 0], [0, -0.3]].map(([p, t]) => [x + cos(a) * p, v + t, z - sin(a) * p]), [sin(a), 0, cos(a)], LEAF[i % 3]), { y, sides });
    const log = tier({ ...o, rows: 1, rise: 0.58, sides: all, seat: 'log' }), low = tier({ ...o, at: log.d, y: log.y + 0.58, rows: pick(3, 5, 5), rise: 0.58, sides: all });
    rail(0.25, 0.7, BARK, { sides: all, t: 0.3, h: 0.34, gaps: true }); leaves(0.05, 0.75, all);
    block(solid, 25.2, 0, -Z, X, 0.5, -15.2, LEAF[0]); block(solid, 25.2, 0, 15.2, X, 0.5, Z, LEAF[0]);
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 4, y, rise: 0.72, sides, float: 1 }); rail(d, y + 0.3, BARK, { sides, t: 0.5 }); ribbon(d - 0.1, y - 0.8, 0.8, [AMBER, RED, CREAM], { sides, len: 1 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps, rnd } = r, C = pick(3.5, 8, 13), up = H + 3, low = pick(1.3, 4.9, 5), e = pick(6, 9, 14), pts = r.cut(C, { color: DARK, h: up });
    // bark
    for (let i = 0; i < 5; i++) onWall(walls, [pts[i], pts[i + 1]], (b, l) => { const n = Math.round(l / 2.6), s = l / n; for (let k = 0; k < n; k++) { const x = k * s, c = k % 3 ? '#bd7c4c' : LIGHT; quad(b, [x + 0.25, 0, 0.5], [x + s - 0.5, 0, 0.5], [x + s - 0.3, up, 0.5], [x + 0.5, up, 0.5], c); quad(b, [x + s - 0.5, 0, 0.5], [x + s, 0, 0.05], [x + s, up, 0.05], [x + s - 0.3, up, 0.5], DARK); } });
    r.mural({ from: e, to: 2 * Z - e, y0: low, y1: low + pick(6.8, 7.4, 9), frame: LIGHT, out: 0.8 });
    // holes with light and owls
    for (const s of ['left', 'right']) r.on(s, (o, l) => { for (let k = 0; k < 6; k++) { const t = C + 5 + k * 7, x = s === 'left' ? l - t : t; put(o, { at: [x, H - 3, 0.6] }, (q) => hole(q, 1.8 - k % 2)); } }, [walls, glow]);
    // the owl family on a stump
    r.niche([walls, glow], (o) => {
      const [b] = o; loft(b, [[0, 2.9, 2.6, BARK], [0.8, 2.3, 2, BARK], [2, 2.2, 1.9, TAN], [2, 0, 0]], { seg: 12 });       put(o, { at: [0, 2, 0], scale: 3 }, owl); for (const s of [-2.7, 2.7]) put(o, { at: [s, 0.5, 1.5], scale: 1.1 }, (p) => owl(p, LIGHT, 7));
    }, { scale: pick(0.9, 1.05, 1.35) });
    // branches that cross each other, leaves, and the moonlight between them
    r.ceiling('#2f4c94', up - 0.3); extrude(lamps, ringOf(24, { x: 8, rx: pick(4.5, 6, 8) }), { axis: 'y', from: up - 0.6, to: up - 0.4, color: CREAM });
    for (let i = 0; i < 6; i++) { const x = -30 + i * (X + 26) / 5.5; for (const s of [-1, 1]) tube(beams, arcOf([x - s * 7, H - 1, -Z], [x + s * 7, H - 1, Z], 2.4, 6), 0.55, s > 0 ? BARK : LIGHT, { seg: 6 }); for (let k = 0; k < 44; k++) { const s = k / 22 - 1, q = k % 2 * 2 - 1, u = x - q * s * 7, v = s * Z, a = k * 2.4, c = 1.5 * cos(a), d = 1.5 * sin(a), y = H - 1.5 + 2.4 * Math.sqrt(1 - s * s); face(beams, [[u, y, v], [u + c - d * 0.5, y, v + d + c * 0.5], [u + c * 2, y - 0.5, v + d * 2], [u + c + d * 0.5, y, v + d - c * 0.5]], [0, -1, 0], LEAF[k % 3]); } }
    for (const q of pick([-7, 7], [-11, 11], [-18, -6, 6, 18])) for (let i = 0; i < 18; i++) lamps.ball(0.34, { color: i % 3 ? GLOW : AMBER, at: [-28 + i * (X + 26) / 18, H - 0.6 - sin(i % 6 / 6 * PI) * 0.9, q] }, 6, 4);
  },

  // The level clock on the Rhine, vines and the forest in the moonlight
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#1f2f86', '#8f8fe8'); for (let i = 0; i < 50; i++) disk(CREAM, (i * i * 37) % w, (i * 47) % 130, 2); disk('#6f86dc', 800, 62, 52); disk(GLOW, 800, 62, 40);
    for (const x of [160, 880]) disk('#2f6a6c', x, 240, 330, 100);
    for (let i = 0; i < 40; i++) { const x = (i * 211) % w; if (Math.abs(x - 512) > 90) poly(LEAF[i % 2], [[x - 17, 198], [x, 138 - i % 4 * 6], [x + 17, 198]]); }
    for (let i = 0; i < 12; i++) poly(LEAF[2], [[20 + i * 30, 176], [-60 + i * 30, h]], 9);
    poly(WATER, [[330, h], [450, 196], [w, 190], [w, h]]); for (let i = 0; i < 7; i++) box(CREAM, 480 + i * 71, 204 + i * 27 % 46, 46, 2);
    box(BRICK, 440, 186, 144, 20); box(STONE, 472, 62, 80, 128); box(BRICK, 462, 54, 100, 10); poly(SLATE, [[456, 55], [484, 34], [512, 2], [540, 34], [568, 55]]);
    disk(INK, 512, 104, 37); disk(CREAM, 512, 104, 32); for (let i = 0; i < 10; i++) { const a = i * PI / 5; disk(INK, 512 + sin(a) * 25, 104 + cos(a) * 25, 3); } poly(RED, [[506, 112], [526, 84]], 6); for (const x of [485, 507, 529]) box(GLOW, x, 152, 10, 24);
    poly(INK, [[660, 212], [930, 212], [912, 236], [680, 236]]); for (let i = 0; i < 6; i++) box([AMBER, RED, LEAF[2]][i % 3], 730 + i * 30, 194, 27, 18); box(WHITE, 678, 186, 40, 26);
  },
};
