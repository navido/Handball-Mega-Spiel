// Aurich: the Kluntje-Kanne (Kluntje = the big sugar crystals of East Frisian tea). The building IS a giant East Frisian teapot of white porcelain with a blue zigzag and red roses, and it is always teatime.
// Tea runs out of the spout into a cup. The small pot stands on the meadow, the larger ones on a warmer, and the candle light in its arches is the way in.
// A cup with a cloud of cream for every size, and for the big one a spoon and a bowl of sugar crystals. Inside one sits below the lid, between two towers of cups.
import { arcade, beam, beast, blob, block, brush, copies, disc, extrude, gabled, hipRoof, loft, onWall, path, post, put, ringOf, road, sails, sidesOf, smoke, spread, starOf, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1c55c8', WHITE = '#ffffff', CHINA = '#f6f8ff', PALE = '#c9dcfa', GOLD = '#ffc23c', RED = '#e0284c', DEEP = '#a81438', GREEN = '#2f8a4c', TEA = '#c8641c', GLOW = '#ffc25a';
const LAWN = '#7cbc58', BRICK = '#a8452f', INK = '#2c2a30', CANAL = '#3c9ad6';

// The East Frisian rose, radius 1, looks to +z
const rose = (b, k = 0.25, w = 10) => {
  const dot = (c, x, y, r, z) => b.ball(r, { color: c, at: [x, y, z], scale: [1, 1, k / r] }, w, 6);
  for (const a of [0.5, 2.6, 4.4]) b.ball(0.5, { color: GREEN, at: [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0], scale: [1, 0.5, k], rot: [0, 0, a] }, 8, 4);
  for (let i = 0; i < 5; i++) dot(RED, Math.sin(i * PI * 0.4) * 0.55, Math.cos(i * PI * 0.4) * 0.55, 0.45, 0);
  dot(DEEP, 0, 0, 0.5, k * 0.5); dot(GOLD, 0, 0, 0.22, k * 1.4);
};
// A zigzag around something round: at(angle, 0 or 1) = a point below or above
const zig = (b, at, n, r, color = BLUE) => tube(b, Array.from({ length: n * 2 + 1 }, (_, i) => at(i / n * PI, i % 2)), r, color, { seg: 4 });
// A cup on its saucer, r = radius of the cup, it is 1.3 r high. turn = direction of the handle
const cup = (b, x, y, z, r, turn = 0, n = 12) => put(b, { at: [x, y, z], turn, scale: r }, (q) => {
  loft(q, [[0, 0.7, 0.7, BLUE], [0.12, 1.45, 1.45, BLUE], [0.19, 1.45, 1.45, CHINA], [0.1, 0.6, 0.6, CHINA], [0.28, 0.55, 0.55, CHINA], [0.6, 0.88, 0.88, CHINA], [1.2, 1.06, 1.06, GOLD], [1.3, 1.08, 1.08, CHINA], [1.3, 0.98, 0.98, CHINA], [1.1, 0.95, 0.95, TEA], [1.1, 0, 0]], { seg: 24 });
  zig(q, (a, i) => [Math.cos(a) * (0.94 + i * 0.1), 0.7 + i * 0.38, Math.sin(a) * (0.94 + i * 0.1)], n, 0.05);
  tube(q, [[0.95, 1.1, 0], [1.45, 1.15, 0], [1.6, 0.85, 0], [1.3, 0.55, 0], [0.8, 0.55, 0]], 0.1, BLUE, { seg: 7 });
  for (const [u, v, s] of [[0.2, 0.2, 0.3], [-0.2, 0.3, 0.24], [0, -0.1, 0.26]]) q.ball(s, { color: '#ffe9c8', at: [u, 1.1, v], scale: [1, 0.15, 1] }, 8, 4);
});

export default {
  id: 'aurich',
  name: { de: 'Kluntje-Kanne', en: 'Sugar Rock Pot' }, hello: { de: 'MOIN MOIN!', en: 'TEA TIME!' }, colors: [BLUE, WHITE],
  look: { out: '#2a62c8', wood: '#efcb96', area: '#e2553f' },
  mood: { like: 'morning', top: '#3f84dc', low: '#a9d0f6', mist: ['#dcebfa', 0.004, 5, 0.0008] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // East Frisia: flat and green, with straight canals, long farms of brick, cows, and the dyke
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc864'); for (let i = 0; i < 22; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9ad070' : LAWN);
    for (const p of [[[-420, -74], [420, -86]], [[-420, 78], [420, 66]], [[170, -420], [132, 300]]]) road(ground, p, 7, CANAL);
    road(ground, [[-145, 0], [-40, 0]], 15, '#d98a6a');
    onWall(land, [[-420, -290], [420, -290]], (b, l) => extrude(b, [[0, -0.5], [0, 0], [26, 14], [34, 14], [60, 0], [60, -0.5]].map(([u, v]) => [u - 60, v]), { axis: 'x', to: l, color: '#5fa64c' }));
    for (const [x, z, t] of [[-120, -118, 0.3], [-36, -130, 0], [172, -60, -0.5], [-190, 56, 0.9]]) put(land, { at: [x, 0, z], turn: t }, (b) => {
      block(b, -16, 0, -9, 12, 5, 9, BRICK); hipRoof(b, [-16, -9, 12, 9], { y: 5, h: 10, flat: 0.8, color: '#d2583a' }); put(b, { at: [17, 0, 0], turn: PI / 2 }, (q) => gabled(q, { w: 12, h: 7, d: 12, top: 6, wall: BRICK, roof: '#d2583a', panes: WHITE }));
    });
    const cows = []; spread(rnd, 26, [-130, -110, 130, 130], (x, z) => free(x, z, 12) && Math.abs(z + 80) > 9 && Math.abs(z - 72) > 11, (x, z) => cows.push({ at: [x, 0, z], turn: rnd(0, 6), scale: 2.3 }));
    copies(land, cows, (b) => { beast(b, { color: WHITE, dark: INK, neck: [0.5, 0.25] }); for (const [x, z] of [[0.2, 0.3], [-0.2, -0.4]]) b.ball(0.34, { color: INK, at: [x, 1.3, z] }, 7, 5); });
    spread(rnd, 44, [-190, -210, 280, 170], (x, z) => free(x, z, 22) && Math.hypot(x - 95, z + 140) > 40 && Math.abs(z + 80) > 10 && (z < -90 || x > 90 || x < -100), (x, z) => tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const rx = pick(32.5, 36, 39), rz = pick(23, 28, 34), cx = rx - 37.5, foot = pick(1.5, 7.5, 10.5), hh = pick(11.6, 10.5, 13.2), cy = foot + hh * 0.84, E = 2.3;
    // a place on the belly: a = angle from +x to +z, t = height -1 to 1, off = metres in front of it
    const on = (a, t, off = 0) => { const c = Math.cos(a), s = Math.sin(a), m = ((1 - Math.abs(t) ** E) / (Math.abs(c) ** E + Math.abs(s) ** E)) ** (1 / E); return [cx + c * (m * rx + off), cy + t * hh, s * (m * rz + off)]; };
    const round = (rows, e = 3, b = shell, seg = 48) => loft(b, rows.map(([y, k, c]) => [y, rx * k, rz * k, c]), { seg, e, at: [cx, 0, 0] });
    // the saucer below everything
    for (const [n, c, m] of [[0, WHITE, 1.43], [34, BLUE, 1.38], [0, WHITE, 1.2], [0, PALE, 1.16]]) extrude(ground, (n ? starOf(n, m, 1.24) : ringOf(48, { rx: m })).map(([x, z]) => [cx + x * rx, z * rz]), { axis: 'y', to: 0, color: c });
    // the warmer with the light of its candle
    const ring = (k) => ringOf(pick(20, 22, 24), { x: cx, rx: rx * k, rz: rz * k, e: 3 });
    if (size > 1) {
      for (const w of sidesOf(ring(0.9))) arcade(shell, w, { n: 1, h: foot - 1, depth: 1.2, pier: 0.34, color: CHINA, edge: BLUE, pane: [lamp, GLOW] });
      round([[foot - 1.2, 0.9, BLUE], [foot - 1.2, 0.99, BLUE], [foot, 0.99, CHINA], [foot, 0]]);
    } else round([[-0.5, 0.94, BLUE], [foot, 0.94, CHINA], [foot, 0]]);
    // the belly, its pattern, the lid
    blob(shell, [cx, cy, 0], [rx, hh, rz], CHINA, { e: E, seg: 52, rows: 28, low: foot - 0.2 });
    for (const [t, r, c] of [[0.42, 0.5, BLUE], [0.78, 0.5, BLUE], [-0.66, 0.4, GOLD]]) tube(shell, Array.from({ length: 49 }, (_, i) => on(i / 24 * PI, t, 0.1)), r, c, { seg: 5 });
    zig(shell, (a, i) => on(a, 0.49 + i * 0.22, 0.15), pick(16, 18, 20), pick(0.6, 0.7, 0.8));
    const top = cy + hh * 0.9, lid = pick(3.2, 4.2, 4.5); round([[top - 1, 0.56, BLUE], [top + 0.7, 0.56, GOLD], [top + 1, 0.52]], 2);
    blob(shell, [cx, top + 0.5, 0], [rx * 0.52, lid, rz * 0.52], CHINA, { seg: 32, rows: 14 }); const tip = top + lid, R = pick(1.5, 2.5, 2.9);
    post(shell, cx, tip - 0.4, 0, R * 0.6, 1.8, GOLD, R * 0.5, 12); shell.ball(R, { color: BLUE, at: [cx, tip + R + 0.7, 0] }, 18, 12);
    smoke(shell, cx + rx * 0.28, tip - 1, rz * 0.2, { h: pick(3, 6, 6), r: pick(1.6, 2.4, 3), drift: 8 });
    // roses on the belly
    for (const [a, t, s] of [[1.45, -0.1, pick(4.6, 5.4, 7.2)], [0.55, -0.1, pick(3, 3.6, 4.8)], [3.75, 0, pick(3, 3.6, 5)]]) put(shell, { at: on(a, t, -0.1), turn: Math.atan2(Math.cos(a) / rx, Math.sin(a) / rz), scale: s }, (b) => rose(b));
    // the spout to the front right, and the handle at the back
    const [x, z] = pick([-42.4, 25.4], [-42, 29.8], [-41.6, 34]), r = pick(3.7, 4.6, 5.4), y = cy + hh * 0.5, w = pick(2.5, 2, 2.5);
    tube(shell, [[-19, cy - hh * 0.5, z * 0.5], [-25, cy - hh * 0.4, z * 0.63], [-31, cy - hh * 0.1, z * 0.77], [-35, cy + hh * 0.28, z * 0.86], [-38.5, y, z * 0.93]], [w * 2.6, w * 2, w * 1.4, w * 1.1, w * 0.95], [CHINA, CHINA, BLUE, CHINA], { seg: 14 });
    tube(lamp, [[-38, y, z * 0.92], [x + 0.9, y - 0.4, z - 0.5], [x, y - 3, z], [x, r, z]], w * 0.5, TEA);
    const back = cx + rx * 0.84, out = pick(39.2, 47, 54) - back; tube(shell, Array.from({ length: 13 }, (_, i) => [back + out * Math.sin(i / 12 * PI) ** 0.6, cy + hh * (0.12 + 0.56 * Math.cos(i / 12 * PI)), 0]), pick(1.7, 2, 2.6), BLUE, { seg: 12 });
    // the tea table: cups, a spoon, sugar crystals
    cup(shell, x, 0, z, r, 2.4); if (size > 1) { cup(shell, x, 0, -z, r, -2.4); smoke(shell, x, r * 1.3, -z, { h: 7, r: 1.3, drift: 3 }); }
    if (size > 2) {
      tube(shell, [[x, 4, -z], [x + 2, 17, -z - 1]], 0.45, '#b8c4d4'); blob(shell, [x + 2.2, 18.5, -z - 1.2], [1.4, 2.6, 0.6], '#b8c4d4');
      cup(shell, 24, 0, 36.6, 4.3, -0.6); loft(shell, [[0, 4, 4, BLUE], [1, 5, 5, CHINA], [4, 7.4, 7.4, CHINA], [6.6, 7.4, 7.4, BLUE], [7.4, 7.6, 7.6, CHINA], [7.4, 6.8, 6.8, CHINA], [5, 6, 6]], { seg: 24, at: [47, 0, 34] });
      for (let i = 0; i < 12; i++) lamp.box(3.4, 3.4, 3.4, { color: i % 3 ? '#ffd98a' : '#fff0c0', at: [47 + Math.cos(i * 2.4) * (i % 4) * 1.4, 9.5 - (i % 4) * 0.9, 34 + Math.sin(i * 2.4) * (i % 4) * 1.4], rot: [i, i * 2, i * 3] });
    }
    // the door
    const d = pick(8, 9.5, 12), m = pick(8, 9, 10.5); arcade(shell, [[-37, -m], [-37, m]], { n: 1, h: d, depth: 5, pier: 1 - 5.6 / m, spring: 0.3, color: CHINA, edge: BLUE, pane: [lamp, GLOW] });
    block(shell, -42.5, d, -m - 0.6, -32, d + 1, m + 0.6, BLUE); for (const s of [-1, 1]) put(shell, { at: [-42.1, d * 0.5, s * (m - 1.3)], turn: -PI / 2, scale: 1.3 }, (b) => rose(b));
    sign({ at: [-42.6, d + 2.4, 0], w: m * 1.5, h: 3, back: BLUE });
  },

  landmark: {
    name: { de: 'Stiftsmühle', en: 'Monastery Mill' }, at: [95, -140], turn: -0.5,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const TOP = 34, r = (y) => 9.6 - y * 0.115, at = (y, k, i) => [Math.cos(i * PI / 8) * k, y, Math.sin(i * PI / 8) * k];
      disc(land, 0, 0, 30, 30, '#d9b48a', 0.05);
      tower(land, { at: [0, 0], seg: 20, parts: [[16, r(0), BRICK, r(16)], [TOP - 16, r(16), BRICK, r(TOP)], [1.2, 6.3, WHITE]] });
      for (let k = 0; k < 5; k++) for (const a of [-1, 0, 1]) { const y = 2 + k * 6.6, R = r(y + 1.5) + 0.05; windows(glow, [[Math.sin(a) * R - Math.cos(a) * 2, Math.cos(a) * R + Math.sin(a) * 2], [Math.sin(a) * R + Math.cos(a) * 2, Math.cos(a) * R - Math.sin(a) * 2]], { n: 1, y, w: 1.8, h: 3, color: '#3a4c70', frame: [land, WHITE] }); }
      // the gallery
      loft(land, [[16, 6, 6, '#6b4630'], [16, 14, 14, '#8a5a38'], [16.8, 14, 14, '#c99a68'], [16.8, 6, 6]], { seg: 16 });
      for (let i = 0; i < 16; i++) { beam(land, at(10, 8, i), at(16, 13.4, i), 0.6, '#6b4630'); beam(land, at(16.8, 13.7, i), at(19.4, 13.7, i), 0.4, WHITE); beam(land, at(19.4, 13.7, i), at(19.4, 13.7, i + 1), 0.5, WHITE); }
      // the cap, the wind wheel behind it, the sails
      blob(land, [0, TOP + 1, -1], [6.6, 6.4, 8.4], '#4c4f58', { low: TOP + 1 }); for (const x of [-1.6, 1.6]) beam(land, [x, TOP + 3, -7], [0, TOP + 9, -11], 0.5, WHITE);
      put(land, { at: [0, TOP + 9, -11.5], turn: 1.1 }, (b) => sails(b, { r: 5, n: 8, w: 1.7, bars: 0, color: GREEN, spar: WHITE }));
      beam(land, [0, TOP + 3, 0], [0, TOP + 3, 9.5], 1.5, INK); put(land, { at: [0, TOP + 3, 9.6] }, (b) => sails(b, { r: 18, w: 4, turn: 0.55, color: '#fff3dc', spar: '#4a2c20', bars: 7 }));
      for (const s of [-1, 1]) put(land, { at: [s * 19, 0, -3] }, (b) => gabled(b, { w: 14, h: 6, d: 16, top: 6, wall: BRICK, roof: '#d2583a', panes: WHITE }));
    },
  },

  // Seats in a blue and white zigzag, like the shirt. The corners belong to the cups
  stands({ tier, pick, size, rail, front, along, solid }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, paint = (u, row) => ((Math.abs((u + 42) % 6 - 3) * 0.9 + row) % 3 < 1.5 ? BLUE : WHITE), o = { run: 1, paint, color: ['#d3e0f6', '#bcd0f0'], edge: WHITE, corner: false };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.05, 1.3, GOLD, { sides: all, t: 0.14, gaps: true });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rail(d, y + 0.9, GOLD, { sides, t: 0.16 });
    front(d - 0.06, y - 1, y + 0.1, CHINA, { sides });
    let p; along(d - 0.12, 1.3, (u, side, [x, , z], f, i) => { const q = [x, y - 0.8 + i % 2 * 0.7, z]; if (p && Math.hypot(x - p[0], z - p[2]) < 2) beam(solid, p, q, 0.16, BLUE); p = q; }, { sides });
  },

  // White porcelain with a round plan, the lid from below with its warm lamp
  room(r) {
    const { pick, X, Z, H, walls, lamps } = r, C = pick(5, 8.5, 13), low = pick(1.2, 4.9, 5), plan = [[-45, -Z]];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = (s < 0 ? i : 6 - i) / 12 * PI; plan.push([X - C + Math.sin(a) * C, s * (Z - C + Math.cos(a) * C)]); } plan.push([-45, Z]);
    r.round(plan, { color: plan.map((_, i) => (i % 7 ? '#7fa8ee' : '#eef3fd')) }); r.round(plan.map(([x, z]) => [x - 0.05, z * 0.998]), { color: BLUE, h: 1.2 });
    r.mural({ from: C + 0.6, to: 2 * Z - C - 0.6, y0: low, y1: low + pick(6.6, 7.4, 9), frame: BLUE, out: 0.7 });
    const line = []; plan.slice(1).forEach(([x, z], k) => { const [a, c] = plan[k], n = Math.max(1, Math.round(Math.hypot(x - a, z - c) / 2.4)); for (let i = 0; i < n; i++) line.push([(a + (x - a) * i / n) * 0.995, H - 3.2 + line.length % 2 * 2, (c + (z - c) * i / n) * 0.993]); });
    path(walls, line, 0.45, BLUE);
    r.niche(walls, (b, q) => { let y = 0; for (const k of [1, 0.82, 0.66]) { const s = k * pick(2.05, 3, 3.9); cup(b, 0, y, 0, s, q * (k * 9), 9); y += s * 1.25; if (k === 0.82) put(b, { at: [0, y - s * 0.45, s * 0.98], scale: s * 0.36 }, (c) => rose(c, 0.2, 7)); } });
    r.shell((u, v) => Math.max(0, Math.sin(u * PI) * Math.sin(v * PI)) ** 0.5 * pick(4, 5, 7), { y: H, nx: 24, nz: 18, color: '#5b8eea', end: PALE });
    const a = pick(17, 20, 26), y = H + pick(1.6, 2, 3); r.ring({ rx: a, rz: a * 0.64, y, color: BLUE }); loft(lamps, [[0.1, a, a * 0.64, '#e6effc'], [0.1, 0, 0]], { at: [4, y, 0] });
    lamps.ball(3, { color: '#ffd98a', at: [4, y + 1, 0] }, 16, 8); for (let i = 0; i < 6; i++) put(lamps, { at: [4 + Math.cos(i * PI / 3) * a * 0.66, y - 0.1, Math.sin(i * PI / 3) * a * 0.42], rot: [PI / 2, 0, 0], scale: pick(1.8, 2.2, 2.8) }, (b) => rose(b, 0.2, 7));
  },

  // A long tea table on the dyke, behind it the mill
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f94e6', '#e2f4ff'); disk('#fff0a0', 220, 50, 25); for (const x of [90, 370, 690, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 50, 20 - q * q / 99);
    box('#5aa9de', 0, 138, w, 30); disk('#6ab050', 512, 250, 800, 104); for (let i = 0; i < 12; i++) { const x = (i * 283 + 60) % w, y = 166 + i % 3 * 7; if (Math.abs(x - 512) > 80) { disk(WHITE, x, y, 12, 8); disk(INK, x + 12, y - 4, 5); } }
    poly(BRICK, [[476, 190], [492, 62], [532, 62], [548, 190]]); for (let i = 0; i < 6; i++) box(WHITE, 498 + i % 2 * 19, 76 + (i >> 1) * 40, 9, 15); box('#6b4630', 454, 120, 116, 8); disk('#4c4f58', 512, 62, 24, 18);
    for (const [x, y] of [[32, -52], [52, 32], [-32, 52], [-52, -32]]) { poly('#fff3dc', [[512 + x * 0.3, 58 + y * 0.3], [512 + x, 58 + y]], 15); poly('#4a2c20', [[512, 58], [512 + x, 58 + y]], 4); }
    [[298, RED, '#6b4630', '#f2c49c'], [416, GOLD, '#e8b04a', '#ffdcbc'], [608, GREEN, INK, '#a86c44'], [724, BLUE, '#c8602c', '#ffdcbc']].forEach(([x, c, hair, skin]) => { disk(c, x, 212, 26, 34); disk(hair, x, 154, 23); disk(skin, x, 160, 20); disk(INK, x - 7, 157, 2.5); disk(INK, x + 7, 157, 2.5); poly(INK, [[x - 8, 166], [x, 170], [x + 8, 166]], 2); });
    box(WHITE, 0, 212, w, 44); for (let x = 0; x < w; x += 32) poly(BLUE, [[x, 232], [x + 16, 246], [x + 32, 232]], 6);
    for (let i = 0; i < 8; i++) { const x = 64 + i * 128, y = 212; if (i % 5 === 1) { poly(BLUE, [[x + 40, y - 52], [x + 66, y - 40], [x + 36, y - 16]], 7); poly(WHITE, [[x - 30, y - 20], [x - 56, y - 50]], 13); disk(WHITE, x, y - 28, 42, 28); disk(BLUE, x, y - 60, 8); disk(RED, x, y - 28, 14); disk(GOLD, x, y - 28, 5); } else { disk(BLUE, x + 20, y - 18, 12, 9); disk(WHITE, x + 20, y - 18, 6, 4); poly(WHITE, [[x - 24, y - 30], [x + 24, y - 30], [x + 12, y], [x - 12, y]]); disk(TEA, x, y - 30, 24, 5); disk(RED, x, y - 15, 7); } }
  },
};
