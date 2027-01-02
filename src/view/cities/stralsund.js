// Stralsund: the Leuchtfeuer-Arena. The stadium IS the top of a lighthouse, as big as a hall: a short fat tower in white and sky blue,
// a gallery, a lamp room of glass rings and a green cap. Its beams reach over the whole sea, and rocks and foam lie around its foot.
// Inside two great lenses stand in the corners, and the roof is the light itself: rays to all sides from the lamp in the middle.
// Size 1 is a low harbour light with one beam, size 2 has two beams, size 3 two galleries, four beams and small harbour lights around it.
import { arcade, battlement, blob, block, boat, brush, copies, disc, extrude, gabled, gableRoof, loft, nave, onWall, path, post, put, quad, ringOf, road, sidesOf, spread, tower, tree, tube, wheel, windows } from '../kit/parts.js';

const PI = Math.PI, SKY = '#3fa9ee', WHITE = '#ffffff', PALE = '#d4ecfb', NAVY = '#1f4a86', LIGHT = '#fff2a8', GOLD = '#ffc93c', PATINA = '#3fa387', DEEP = '#1f6f60';
const BRICK = '#b4492f', DARK = '#6e2a22', ROCK = '#75839a', SEA = '#2f80c0', SAND = '#e6d3ac', LAWN = '#6fa860';

// The lens of a lighthouse: rings of glass with a bright core and ribs of iron across them, so that it is no target. 1 m in radius, looks to +z
const lens = (b, seg = 24) => {
  const rows = [[-0.25, 0.9, 0.9, SKY], [0, 1, 1, WHITE]]; for (let i = 0; i < 4; i++) { const r = 0.94 - i * 0.19; rows.push([0.02, r, r, i % 2 ? LIGHT : GOLD], [0.15, r - 0.15, r - 0.15, i % 2 ? '#c98a1e' : SKY]); }
  put(b, { rot: [PI / 2, 0, 0] }, (q) => loft(q, [...rows, [0.02, 0.2, 0.2]], { seg })); for (const v of [-0.6, -0.2, 0.2, 0.6]) b.box(1.9 * Math.sqrt(1 - v * v), 0.05, 0.06, { color: NAVY, at: [0, v, 0.13] }); b.ball(0.24, { color: WHITE, at: [0, 0, 0.06] }, 10, 6);
};
// A round window of a ship with its frame, looks to +z
const porthole = ([b, l], r, c = NAVY) => { b.ball(r * 1.35, { color: c, at: [0, 0, 0], scale: [1, 1, 0.25] }, 14, 6); l.ball(r, { color: LIGHT, at: [0, 0, r * 0.2], scale: [1, 1, 0.3] }, 12, 6); };
// A gull that sits and looks around, 1 unit high, looks to +z
const gull = (b) => {
  blob(b, [0, 0.36, 0], [0.3, 0.3, 0.52], WHITE, { seg: 10, rows: 7, rot: [-0.35, 0, 0] }); b.ball(0.2, { color: WHITE, at: [0, 0.8, 0.34] }, 9, 7); for (const q of [-1, 1]) { blob(b, [q * 0.26, 0.42, -0.14], [0.1, 0.22, 0.52], ROCK, { seg: 8, rows: 5, rot: [-0.2, 0, 0] }); b.ball(0.045, { color: '#1c2030', at: [q * 0.15, 0.86, 0.46] }, 5, 4); }
  tube(b, [[0, 0.77, 0.48], [0, 0.75, 0.6]], 0.07, GOLD, { seg: 7, tip: 0.14, point: '#e8662f' });
};

export default {
  id: 'stralsund',
  name: { de: 'Leuchtfeuer-Arena', en: 'Beacon Arena' }, hello: { de: 'LICHT AN!', en: 'LIGHTS ON!' }, colors: ['#6cc4f2', WHITE],
  look: { out: '#2b86c8', wood: '#efcb92', area: '#e2683f' },
  mood: { like: 'dusk', top: '#2a3f94', low: '#ffc49a', light: '#ffd9bc', power: 1.08, sky: '#a8b4f4', land: '#e2d8ee', mist: ['#eab4b0', 0.004, 7, 0.0006] }, light: 'sunny', floor: 'cool',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The Strelasund with sails, green meadows, and the old town with its brick gables
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#7cb367'); for (let i = 0; i < 16; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#8abf70' : LAWN);
    for (const [m, c] of [[7, SAND], [0, SEA]]) { disc(ground, -60, 34, 200 + m, 112 + m, c); disc(ground, -300, -210, 330 + m, 150 + m, c); }
    for (const [x, z, s] of [[-150, 66, 2.2], [108, 36, 1.5], [-150, -74, 2.8], [-84, -96, 2.4], [-210, -50, 2.6]]) put(land, { at: [x, 0.3, z], scale: s }, (b) => boat(b, 0, 0, 1.3, BRICK, WHITE));
    copies(land, Array.from({ length: 16 }, (_, i) => ({ at: [i < 9 ? 138 + i * 12 : i * 12 - 120, 0, i < 9 ? -112 + i * 6 : -178 + i % 3], light: 0.85 + i * 3 % 4 * 0.07 })), (b) => gabled(b, { w: 10, h: 10, d: 12, gable: 'step', top: 6, wall: '#c8664a', roof: '#8f3a30', panes: LIGHT }));
    spread(rnd, 50, [-60, -210, 290, 170], (x, z) => free(x, z, 14) && Math.hypot((x + 60) / 212, (z - 34) / 124) > 1 && Math.hypot(x - 84, z + 130) > 62 && (x < 130 || z > -50 || z < -130), (x, z) => tree(land, x, z, rnd(1.4, 2.3), ['#3f8a50', '#56a058']));
  },

  house({ ground, shell, lamp, air, pick, size, sign }) {
    const rx = pick(32, 38, 43), rz = pick(23.5, 29, 34.5), cx = rx - 37, top = pick(12.5, 17, 19), less = pick(0.22, 0.27, 0.27), n = pick(3, 4, 5);
    const at = (k, m, off = 0) => ringOf(m, { x: cx, rx: rx * k + off, rz: rz * k + off }), round = (b, rows, seg = 44) => loft(b, rows.map(([y, k, c, o = 0]) => [y, rx * k + o, rz * k + o, c]), { seg, at: [cx, 0, 0] });
    // water and foam around the foot
    disc(ground, cx, 0, rx + 30, rz + 26, SEA); [[19, 1.1, PALE], [13, 1.6, WHITE], [8, 5, WHITE]].forEach(([o, w, c]) => { const p = at(1, 72, o).map(([x, z], i) => [x + Math.cos(i * PI / 3) * 1.3, z + Math.cos(i * PI / 3) * 1.3]); ground.line([...p, p[0]], w, { color: c }); });
    road(ground, [[-250, 0], [-36, 0]], 15, '#c9a070'); for (let x = -240; x < -44; x += 6) road(ground, [[x, -7.5], [x, 7.5]], 0.6, '#9a7450'); // the pier
    at(1, 30, 3.6).forEach(([x, z], i) => { if (x > -33 || Math.abs(z) > 14) { blob(shell, [x, 0.3, z], [3.2, 2.2 + i * 7 % 5 * 0.4, 2.9], i % 3 ? ROCK : '#8f9cb0', { e: 2.6, seg: 7, rows: 5, rot: [0, i, 0], low: -0.8 }); if (i % 2) shell.ball(1.6, { color: WHITE, at: [x * 1.03, 0.2, z * 1.06], scale: [1.5, 0.6, 1] }, 7, 5); } });
    // the tower with its bands. f(y) = its width at the height y
    const f = (y) => 1 - less * (1 - (1 - y / top) ** 1.25); for (let i = 0; i < n; i++) round(shell, [[i * top / n, f(i * top / n), i % 2 ? WHITE : SKY], [(i + 1) * top / n, f((i + 1) * top / n)]]);
    for (let i = 0; i < n; i++) ringOf(pick(14, 16, 18)).forEach((_, k) => { if (k % 3 !== i % 3) return; const a = (k + 0.5) / pick(7, 8, 9) * PI, y = (i + 0.5) * top / n, c = Math.cos(a), s = Math.sin(a); if (c > -0.9) put([shell, lamp], { at: [cx + c * rx * f(y), y, s * rz * f(y)], turn: Math.atan2(c * rz, s * rx) }, (q) => porthole(q, pick(1.1, 1.3, 1.4))); });
    // a gallery: a floor that hangs over, and a white railing
    const gallery = (y, k) => {
      round(shell, [[y - 2.2, k - 0.02, NAVY], [y - 0.8, k, WHITE, 2.6], [y, k, PALE, 2.6], [y, 0]]);
      for (const w of sidesOf(at(k, 32, 2.3))) { battlement(shell, w, { y, h: 1.9, w: 0.3, gap: 1.5, d: 0.3, color: WHITE }); onWall(shell, w, (b, l) => block(b, -0.1, y + 1.8, -0.5, l + 0.1, y + 2.3, 0.15, WHITE)); }
    };
    gallery(top + 1, 1 - less); let y = top + 1;
    if (size > 2) { round(shell, [[y, 0.56, SKY], [y + 5.5, 0.53]]); at(0.55, 16).forEach(([x, z]) => put([shell, lamp], { at: [x, y + 3.2, z], turn: Math.atan2((x - cx) * rz, z * rx) }, (q) => porthole(q, 1.1))); y += 6; gallery(y, 0.52); }
    // the lamp room: rings of glass around the light
    const k = pick(0.54, 0.5, 0.46), h = pick(7.5, 10, 10), m = pick(5, 6, 7), rows = []; for (let i = 0; i < m; i++) rows.push([y + i * h / m, k, i % 2 ? LIGHT : GOLD, -0.7], [y + (i + 0.5) * h / m, k, i % 2 ? GOLD : '#ffe066', 0.3]);
    round(lamp, [...rows, [y + h, k, GOLD, -0.7]]);
    at(k, 12, 0.5).forEach(([x, z]) => post(shell, x, y, z, 0.35, h, WHITE));
    // lenses at these angles. A beam comes out of every one but the first, which only looks at the viewer. The one to the right goes down to the sea, so that the town hall stays free
    for (const a of [1.2, ...pick([3.5], [0.5, 3.45], [0.5, 2.8, 3.45, 4.4])]) {
      const c = Math.cos(a), s = Math.sin(a), p = [cx + c * rx * k, y + h / 2, s * rz * k], l = a < 1 ? pick(0, 88, 76) : pick(100, 120, 140); put(lamp, { at: p, turn: PI / 2 - a, scale: h * 0.52 }, lens);
      if (a !== 1.2) tube(air, [p, [p[0] + c * l, p[1] + l * (a < 1 ? pick(0, -0.2, -0.33) : pick(0.15, 0.25, 0.25)), p[2] + s * l]], h * (a < 1 ? 0.28 : 0.36), LIGHT, { top: h * (a < 1 ? 0.2 : 0.6), seg: 16 });
    }
    // the green cap with its ball
    y += h; const u = pick(5.5, 6.5, 6.5); round(shell, [[y - 0.3, k, WHITE, 2.4], [y + 0.5, k, PATINA, 2.4], [y + u * 0.35, k * 0.86, PATINA], [y + u * 0.7, k * 0.5, DEEP], [y + u, 0.07, GOLD], [y + u + 0.6, 0.02]], 24);
    shell.ball(pick(1.5, 1.8, 2), { color: GOLD, at: [cx, y + u + 1.5, 0] }, 14, 10);
    // the door of a lighthouse with a round window above it
    const w = pick(9, 10, 11), d = pick(8, 9, 10.5), o = 5.5;
    arcade(shell, [[-37, -w], [-37, w]], { n: 1, h: d, depth: 5, pier: 1 - o / w, spring: 0.3, color: WHITE, edge: SKY, pane: [lamp, '#ffdc8a'] }); block(shell, -42.6, d, -w - 0.6, -32, d + 0.9, w + 0.6, NAVY);
    for (const s of [-1, 1]) put([shell, lamp], { at: [-42.1, d * 0.55, s * (w + o) / 2], turn: -PI / 2 }, (q) => porthole(q, 1));
    sign({ at: [-42.8, d + 2.6, 0], w: w * 1.8, h: 3.2, back: NAVY });
    // gulls on the roof of the gate
    for (const [z, t] of [[-w + 1, -1.9], [w - 1, -1.1], [w - 4, -0.5]]) put(shell, { at: [-39.5, d + 0.8, z], turn: t, scale: pick(2.6, 3, 3.6) }, gull);
    // small harbour lights, green and red
    if (size > 2) for (const a of [0.5, 1.1, 1.75, 2.35]) for (const s of [-1, 1]) { const c = (a > 1 && a < 2) === s > 0 ? '#22c46a' : '#ff4a3a', p = [cx + Math.cos(a) * (rx + 6), s * Math.sin(a) * (rz + 5.5)]; tower(shell, { at: p, seg: 10, parts: [[1.5, 2, ROCK], [5, 1.3, c, 1], [0.5, 1.7, WHITE]] }); lamp.ball(1.2, { color: c, at: [p[0], 8, p[1]] }, 10, 7); }
  },

  landmark: {
    name: { de: 'Stralsunder Rathaus', en: 'Stralsund Town Hall' }, at: [94, -124], turn: -0.3,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const B = 8.4, L = 25.2, hole = (x, y, r) => Array.from({ length: 16 }, (_, i) => [x + Math.cos(i / 8 * PI) * r, y + Math.sin(i / 8 * PI) * r]);
      block(land, -L, 0, -30, L, 17, -1, BRICK); for (const s of [-1, 1]) gableRoof(land, [s * L / 2 - L / 2, -30, s * L / 2 + L / 2, -1], { y: 17, h: 7, axis: 'z', color: '#8f3a30', ends: BRICK, over: 0.2 });
      // the tall front: open arches, pairs of pointed windows, then gables with round holes, through which one sees the sky
      const wall = [[-L, 0], [L, 0]]; arcade(land, wall, { n: 6, h: 9, depth: 1.6, pier: 0.34, spring: 0.4, color: BRICK, edge: DARK, point: true, pane: [land, '#2a2436'] });
      windows(land, [[-L, 1.2], [L, 1.2]], { n: 12, y: 11, w: 2, h: 9, round: 'point', color: '#26354f', frame: [land, '#e8c8a0'] });
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * B, l = x - B / 2, r = x + B / 2; extrude(land, [[l, 9], [r, 9], [r, 32], [x, 42], [l, 32]], { from: 0, to: 1.2, color: BRICK, edge: DARK, holes: [hole(x, 27, 3), hole(x, 34.5, 1.3)] });
        put(land, { at: [x, 27, 0.7] }, (b) => wheel(b, { r: 3, n: 6, t: 0.5, color: DARK })); path(land, [[l, 32.2, 0.8], [x, 42.3, 0.8], [r, 32.2, 0.8]], 0.9, DARK);
        for (const [c, e, t] of [['#f4efe4', 1, 1.5], [i % 2 ? '#d8342c' : GOLD, 0.75, 1.6]]) extrude(land, [[-1, 1], [1, 1], [1, -0.2], [0, -1.3], [-1, -0.2]].map(([a, b]) => [x + a * e, 22.3 + b * e]), { from: 1, to: t, color: c });
      }
      for (let i = 0; i < 7; i++) tower(land, { at: [(i - 3) * B, 1], seg: 8, parts: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [4.6, 1.35, k % 2 ? DARK : BRICK]), roof: { h: 9, color: PATINA, tip: GOLD } });
      // the two towers of St. Nicholas behind it: one with a baroque cap of copper, one with a low roof
      put(land, { at: [-46, 0, -18] }, (b) => {
        put(b, { turn: PI / 2 }, (q) => nave(q, { w: 18, l: 22, h: 17, rise: 12, n: 4, color: '#a8503a', shade: DARK, roof: '#8f3a30' }));
        for (const [z, h] of [[9, 36], [-9, 42]]) tower(b, { at: [4, z], parts: [[h * 0.55, 6, '#a8503a'], [1, 6.4, DARK], [h * 0.45, 5.7, '#a8503a']], roof: z > 0 ? { h: 7, color: PATINA } : { kind: 'dome', h: 8, color: PATINA, tip: PATINA } });
      });
    },
  },

  // Seats in the stripes of the shirt, a white railing, and a band of light in blue, white and yellow on the upper tier
  stands({ tier, pick, size, rail, ribbon }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, corner: false, paint: (u) => (Math.floor((u + 100) / 2) % 2 ? '#4fb6f0' : WHITE), color: ['#7f9cba', '#8fabc6'], edge: LIGHT };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.05, 1.35, WHITE, { gaps: true, t: 0.16, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    rail(d - 0.1, y + 0.9, WHITE, { sides, t: 0.16 }); ribbon(d - 0.14, y - 0.9, 0.9, [GOLD, WHITE, SKY], { sides, len: 0.9 });
  },

  // The tower from inside: bands in white and blue, round windows, a lens in both corners, and the light with its rays as the roof
  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(3.5, 8, 13), low = pick(1.2, 4.9, 5), e = pick(6, 8.8, 13.8), n = 5;
    for (let i = 0; i < n; i++) r.cut(C, { y: i * H / n, h: H / n, color: i % 2 ? '#5fb4ea' : '#e6f1fa' });
    r.mural({ from: e, to: 2 * Z - e, y0: low, y1: low + pick(6.6, 7.4, 9), frame: NAVY });
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let k = 0; k < 6; k++) { const t = C + 6 + k * 8; put(b, { at: [s === 'left' ? l - t : t, H - 4, 0.1] }, (q) => porthole(q, 1.5)); } }, [walls, glow]);
    const R = pick(2.7, 3.5, 5);
    r.niche([walls, glow], ([b, g]) => {
      loft(b, [[0, 1, NAVY], [0.8, 1, WHITE], [0.8, 0.6, SKY], [2, 0.5, WHITE], [pick(2.6, 3.4, 4.6), 0.5]].map(([y, q, c]) => [y, q * R, q * R, c]), { seg: 14 });
      put([b, g], { at: [0, R + pick(2, 3, 4), 0], scale: R }, ([q, l]) => { q.ball(1.1, { color: NAVY, at: [0, 0, -0.65], scale: [1, 1, 0.5] }, 18, 8); lens(l); }); put(b, { at: [0, 2.05 * R + pick(2, 3, 4), -0.35 * R], scale: pick(2, 2.3, 3) }, gull);
    });
    // rays from the lamp in the middle
    const N = 28, a = ringOf(N, { x: (X - 45) / 2, rx: (X + 48) / 2, rz: Z + 1.5, e: 8 }), c = ringOf(N, { x: 4, rx: 7 }), up = H + 4;
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = ([x, z], y) => [x, y, z]; quad(i % 2 ? lamps : beams, p(a[i], H - 0.2), p(a[j], H - 0.2), p(c[j], up), p(c[i], up), i % 2 ? '#ffeaa0' : '#2f7cc0'); }
    put(lamps, { at: [4, up, 0], scale: 7.4, rot: [PI / 2, 0, 0] }, lens);
  },

  // Night on the sea: the beams show the ships the way home, and the town hall stands on the shore
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#1b2a78', '#e08fae'); for (let i = 0; i < 40; i++) disk('#fff3c0', (i * 173) % w, (i * 47) % 90, 1.5 + i % 2);
    poly('#f6dc94', [[150, 62], [w, -40], [w, 40]]); poly('#f6dc94', [[150, 62], [0, 20], [0, 96]]);
    box(SEA, 0, 176, w, 80); for (let i = 0; i < 40; i++) box(i % 3 ? '#63b4ec' : '#f6dc94', (i * 211) % w, 184 + (i * 37) % 70, 46, 3);
    for (let i = 0; i < 7; i++) poly(i % 2 ? WHITE : SKY, [[150 - 34 + i * 2, 220 - i * 18], [150 + 34 - i * 2, 220 - i * 18], [150 + 32 - i * 2, 202 - i * 18], [150 - 32 + i * 2, 202 - i * 18]]);
    box(WHITE, 120, 88, 60, 8); box(GOLD, 134, 50, 32, 38); for (const y of [56, 66, 76]) box(LIGHT, 134, y, 32, 5); poly(PATINA, [[126, 52], [150, 24], [174, 52]]); disk(GOLD, 150, 22, 5); disk(ROCK, 150, 226, 60, 14);
    disk('#4a9a5c', 530, 212, 210, 26);
    for (const [x, t] of [[352, 0], [388, 1]]) { box('#a8503a', x, 84, 28, 120); if (t) { disk(PATINA, x + 14, 80, 17, 16); box(PATINA, x + 9, 46, 10, 22); disk(PATINA, x + 14, 46, 7, 8); } else poly(PATINA, [[x - 2, 86], [x + 14, 64], [x + 30, 86]]); }
    for (let i = 0; i < 6; i++) { const x = 440 + i * 38; poly(BRICK, [[x, 206], [x, 80], [x + 19, 46], [x + 38, 80], [x + 38, 206]]); disk('#3a4a96', x + 19, 98, 12); disk('#3a4a96', x + 19, 72, 5); for (const q of [7, 21]) { disk(LIGHT, x + q + 5, 128, 5, 8); box(LIGHT, x + q, 128, 10, 32); } disk(DARK, x + 19, 184, 12, 12); box(DARK, x + 7, 184, 24, 22); }
    for (let i = 0; i < 7; i++) { const x = 440 + i * 38; box(DARK, x - 4, 54, 8, 152); poly(PATINA, [[x - 6, 56], [x, 22], [x + 6, 56]]); disk(GOLD, x, 20, 3); }
    for (const [x, y, s] of [[292, 226, 0.8], [800, 210, 1], [930, 232, 1.3]]) { poly('#7a3a2c', [[x - 42 * s, y - 14 * s], [x + 42 * s, y - 14 * s], [x + 28 * s, y + 6 * s], [x - 30 * s, y + 6 * s]]); poly(WHITE, [[x - 3, y - 20 * s], [x - 3, y - 88 * s], [x - 38 * s, y - 20 * s]]); poly(PALE, [[x + 4, y - 20 * s], [x + 4, y - 78 * s], [x + 34 * s, y - 20 * s]]); disk(GOLD, x + 36 * s, y - 18 * s, 5 * s); }
  },
};
