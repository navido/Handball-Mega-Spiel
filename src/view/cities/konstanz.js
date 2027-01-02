// Konstanz: the Riesenboje. The stadium IS the biggest buoy on Lake Constance, and it rocks on the waves: a yellow float with a thick rubber ring,
// on it an open cone of red steel with a red lamp on top, and from size 2 on with rings and a bell. The fans come over a jetty and walk in through a giant lifebelt.
// A higher cone for every size, then lifebelts on the wall, then three small buoys at its side. Inside one sits in the float: two buoys swim in the corners,
// portholes show the fish of the lake, and light from the water dances on the ceiling. The landmark is the council building (Konzil) at the harbour.
import { blob, block, boat, brush, cone, copies, disc, extrude, field, gabled, hipRoof, loft, path, post, put, ringOf, road, spread, tower, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, ORANGE = '#ff8a2a', LEAVES = ['#4f9a48', '#63ad52'], YELLOW = '#ffcb1f', BLUE = '#0a78c2', WHITE = '#ffffff', RED = '#d4231f', RUBBER = '#2a3040', SEA = '#2a9fd8', DEEP = '#1b86c6', PALE = '#bfeaff', LAMP = '#f5301f', LIGHT = '#ffe48a', WOOD = '#b9824c', BARK = '#7d5130', GREEN = '#6fae54', LIME = '#f6eedb', TILE = '#8a4636', STONE = '#c9bda6', NAVY = '#24456e';

const round = (rx, rz, y, n) => { const p = ringOf(n, { rx, rz }).map(([x, z]) => [x, y, z]); return [...p, p[0]]; };
// a ring that stands upright and looks to +z: lifebelt, porthole
const hoop = (b, r, t, colors, n = 16, seg = 7) => tube(b, Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * PI * 2) * r, Math.sin(i / n * PI * 2) * r, 0]), t, colors, { seg });
const BELT = [RED, RED, WHITE, WHITE];
// A buoy. R, Q = half width along x and z, f = height of the float, h = height of the cone, c = its width at the foot, k = number of its rings
const buoy = ([b, l], R, Q, f, h, k, n = 14, c = 0.5) => {
  const y = f * 1.2, up = y + h, t = R * 0.032 + 0.05, at = (i, v) => { const a = (i + 0.5) * PI / 2, r = c - v * (c - 0.12); return [Math.cos(a) * R * r, y + h * v, Math.sin(a) * Q * r]; };
  loft(b, [[0, 0.93, YELLOW], [0.1, 1, YELLOW], [0.56, 1, WHITE], [0.6, 1, BLUE], [0.86, 1, WHITE], [0.9, 1, YELLOW], [1, 0.95, YELLOW], [1.17, c + 0.08, WHITE], [1.2, c + 0.06, BLUE], [1.2, 0, BLUE]].map(([v, q, c]) => [v * f, q * R, q * Q, c]), { seg: n * 2 });
  tube(b, round(R * 1.02, Q * 1.02, f * 0.32, n * 2), f * 0.13, RUBBER, { seg: 7 });
  for (let i = 0; i < 4; i++) tube(b, [at(i, 0), at(i, 1)], t * 1.9, RED, { top: t });
  for (let j = 1; j <= k; j++) { const r = c + 0.01 - j / k * (c - 0.13); tube(b, round(R * r, Q * r, y + h * j / k, n), t, j < k ? WHITE : YELLOW, { seg: 6 }); }
  const q = R * 0.085; post(b, 0, up - t, 0, R * 0.13, t * 2, WHITE, R * 0.13, 12); loft(l, [[0, q * 0.8, q * 0.8, LAMP], [q * 0.5, q, q, '#ff9a7a'], [q * 1.3, q, q, LAMP], [q * 2, 0, 0]], { seg: 12, at: [0, up + t, 0] });
};
// A pedal boat in the form of a swan, looks to +z
const swan = (b) => {
  blob(b, [0, 0.7, 0], [1.5, 1, 2.5], WHITE, { seg: 12, rows: 8, low: -0.5 });
  tube(b, [[0, 1, 1.9], [0, 2.4, 2.7], [0, 3.8, 2.4], [0, 4.6, 2.7]], [0.55, 0.36, 0.32, 0.4], WHITE); blob(b, [0, 4.7, 2.9], [0.45, 0.45, 0.65], WHITE, { seg: 8, rows: 6 }); cone(b, 0, 4.4, 3.4, 0.26, 0.5, ORANGE, 6); block(b, -0.9, 1.5, -1, 0.9, 2, 0.5, RED);
};

export default {
  id: 'konstanz',
  name: { de: 'Riesenboje', en: 'The Giant Buoy' }, hello: { de: 'AHOI, BOJE!', en: 'STAY AFLOAT!' }, colors: [BLUE, YELLOW],
  look: { out: '#0a86b4', wood: '#f0d29a', area: '#ea6a3a' },
  mood: { like: 'south', low: '#9ad6f8', mist: ['#bfe4fa', 0.002, 7, 0.0003] }, light: 'sunny', floor: 'soft',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Lake Constance: the harbour with the old town and the minster, the Alps with snow behind the water, a white ferry, sails and swans
  ground({ ground, land, rnd }) {
    disc(ground, 0, 0, 720, 720, SEA);
    for (const [m, c] of [[5, PALE], [0, GREEN]]) { disc(ground, 190, -190, 150 + m, 92 + m, c); disc(ground, 330, 40, 130 + m, 190 + m, c); }
    for (const [x, z, h] of [[-250, -350, 46], [-120, -370, 62], [0, -365, 50], [110, -380, 66], [400, -40, 48], [390, 110, 58]]) for (const q of [0, 1, 2]) loft(land, [[0, 80, 60, '#6f93c4'], [0.6, 28, 21, WHITE], [1, 0, 0]].map(([y, ...v]) => [y * (h - q * 12), ...v]), { seg: 6, at: [x + q * 46, 0, z + q * 9], from: q, to: q + PI * 2 });
    road(ground, [[-170, 0], [-36, 0]], 15, WOOD); for (let x = -168; x < -40; x += 4) field(ground, x, -7.5, x + 0.5, 7.5, BARK);
    for (const z of [-8.2, 8.2]) { for (let x = -166; x < -52; x += 9) post(land, x, -0.5, z, 0.6, 3.6, BARK); block(land, -168, 2, z - 0.15, -56, 2.3, z + 0.15, WHITE); }
    copies(land, Array.from({ length: 18 }, (_, i) => ({ at: [126 + (i % 9) * 15, 0, i < 9 ? -128 : -152], turn: -0.2 })), (b) => gabled(b, { w: 12, h: 9, d: 12, top: 7, wall: LIME, roof: '#b8503a' }));
    put(land, { at: [134, 0, -184], turn: -0.3 }, (b) => { block(b, -10, 0, -44, 10, 20, 0, STONE); hipRoof(b, [-10, -44, 10, 0], { y: 20, h: 10, color: '#6f7f78' }); block(b, -14, 0, 0, 14, 30, 9, STONE); tower(b, { at: [0, 4.5], y: 30, seg: 8, parts: [[10, 5, STONE]], roof: { h: 20, color: '#a89c86' } }); });
    put(land, { at: [-96, 0, -130], turn: 0.25, scale: 1.5 }, (b) => { // the white ferry
      loft(b, [[-0.3, 19, 4, NAVY], [1.4, 21, 5, WHITE], [4, 22, 5.5, WHITE], [4, 0, 0]], { seg: 16, e: 2.6 }); for (const [x, y] of [[15, 4], [10, 6.6]]) { block(b, -x, y, -4, x, y + 2.3, 4, WHITE); windows(b, [[-x, 4], [x, 4]], { n: 10, y: y + 0.7, w: 1.8, h: 1, color: NAVY }); }
      post(b, -2, 9, 0, 1.3, 4, YELLOW);
    });
    for (const [x, z, c] of [[-44, -92, RED], [-150, -66, WHITE], [-26, 78, WHITE]]) boat(land, x, z, 1.5, c, c === WHITE ? ORANGE : WHITE);
    for (const [x, z, t] of [[18, 66, -0.6], [34, 74, -0.9], [-66, 58, -0.4], [74, 34, 0.3]]) put(land, { at: [x, 0, z], turn: t, scale: 1.5 }, swan);
    spread(rnd, 34, [60, -210, 300, 120], (x, z) => Math.hypot((x - 190) / 146, (z + 190) / 88) < 1 && z < -164 || Math.hypot((x - 330) / 126, (z - 40) / 186) < 1, (x, z) => tree(land, x, z, rnd(1.5, 2.4), LEAVES));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const R = pick(33, 37, 42), Q = pick(26, 31, 34.2), cx = R - 37, f = pick(5.6, 10.5, 13), h = pick(14.4, 15.1, 17.8), low = pick(2, 2.4, 2.8), both = [shell, lamp];
    for (const [m, c] of [[16, WHITE], [14.8, SEA], [9.5, WHITE], [8, DEEP]]) disc(ground, cx, 0, R + m, Q + m, c); field(ground, -60, -7.5, -36, 7.5, WOOD);
    loft(shell, [[-0.5, R * 0.95, Q * 0.95, '#3f9a5c'], [1.4, R * 0.95, Q * 0.95, YELLOW], [low + 5, R * 0.95, Q * 0.95]], { seg: 32, at: [cx, 0, 0] });
    put(both, { at: [cx, low, 0], rot: [0.05, 0, -0.065] }, () => {
      buoy(both, R, Q, f, h, pick(2, 2, 3), 18, pick(0.66, 0.5, 0.5));
      const n = pick(18, 22, 26); ringOf(n, { rx: R, rz: Q }).forEach(([x, z], i) => put(both, { at: [x, f * 0.73, z], turn: Math.atan2(x / R / R, z / Q / Q), scale: f * 0.088 }, () => {
        if (size > 1 && i % 2) return hoop(shell, 1, 0.3, BELT); hoop(shell, 1, 0.16, WHITE, 12, 5); extrude(lamp, ringOf(12, { rx: 1 }), { to: 0.1, color: LIGHT });
      }));
      // the bell in the cone
      const s = pick(0, 2.6, 3.6); if (s) loft(shell, [[-1.1, 1, 1, ORANGE], [-0.8, 0.8, 0.8, YELLOW], [0.2, 0.6, 0.6, YELLOW], [0.6, 0, 0]].map(([y, a, e, c]) => [y * s, a * s, e * s, c]), { seg: 14, at: [0, f * 1.2 + h * 0.42, 0] });
    });
    if (size < 2) sign({ text: '1', at: [cx, 17, Q * 0.33], turn: 0, w: 7, h: 7, back: WHITE, ink: NAVY }); // the number of the buoy
    // three little buoys
    if (size > 2) for (const [x, z] of [[40, 30], [-12, 34.6], [-20, -34.6]]) put(both, { at: [x, 0, z], rot: [-0.05, 0, 0.07] }, () => buoy(both, 7, 7, 7, 11, 2));
    // the gate: a lifebelt in front of a round tunnel
    const r = pick(7, 7.6, 8.4), t = pick(1.4, 1.6, 1.9), y = 3.4, a0 = -Math.asin(3.1 / r), arc = (m, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (PI - 2 * a0) * i / n; return [Math.cos(a) * m, y + Math.sin(a) * m]; });
    extrude(shell, arc(r, 16), { axis: 'x', from: -40.6, to: -28, color: BLUE }); extrude(lamp, arc(r - 1, 16), { axis: 'x', from: -40.9, to: -40.5, color: LIGHT });
    tube(shell, arc(r, 24).map(([z, v]) => [-41.2, v, z]), t, BELT, { seg: 12 });
    sign({ at: [-42.6, y + r + t + 1.3, 0], w: pick(13, 15, 18), h: pick(2.6, 3, 3.6), back: BLUE });
  },

  landmark: {
    name: { de: 'Konzil am Hafen', en: 'Council Building' }, at: [96, -128], turn: -0.35, scale: 1.1,
    build({ land }) { // it looks to +z, like everything in a landmark
      block(land, -40, -0.5, -18, 40, 2, 22, STONE); block(land, -40.4, 2, 21, 40.4, 2.6, 22.4, '#8f8470'); for (let i = -4; i < 5; i++) post(land, i * 9, -0.5, 23, 0.6, 4, BARK);
      put(land, { at: [0, 2, 0] }, (b) => {
        block(b, -25, 0, -13, 25, 17, 11, LIME); hipRoof(b, [-25, -13, 25, 11], { y: 17, h: 18, flat: 0.55, over: 1.8, color: TILE, shade: '#713729' });
        for (const [x0, z0, x1, z1, n, m] of [[-25, 11, 25, 11, 9, 5], [-25, -13, -25, 11, 4, 2]]) {
          const wall = [[x0, z0], [x1, z1]]; windows(b, wall, { n: m, y: 0, w: 3.4, h: 5, round: true, color: BARK, frame: [b, STONE] }); windows(b, wall, { n, rows: 2, y: 7, gap: 4.8, w: 1.7, h: 2.3, color: NAVY, frame: [b, STONE] });
        }
        // wooden bays below the roof, small windows in the roof, the turret
        for (const x of [-16.5, 0, 16.5]) { block(b, x - 3, 10.5, 11, x + 3, 17, 14, WOOD); block(b, x - 3.3, 10.2, 11, x + 3.3, 10.8, 14.3, BARK); for (const u of [-1.4, 1.4]) block(b, x + u - 0.8, 14, 13, x + u + 0.8, 16, 14.1, NAVY); }
        for (const [v, n] of [[0.25, 6], [0.55, 4]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 6.6, y = 17 + v * 18, z = 12.8 - v * 13.8; block(b, x - 0.9, y - 0.4, z - 2, x + 0.9, y + 1.3, z + 0.5, LIME); block(b, x - 1.2, y + 1.3, z - 3, x + 1.2, y + 1.7, z + 0.8, TILE); block(b, x - 0.5, y, z, x + 0.5, y + 0.9, z + 0.6, NAVY); }
        tower(b, { at: [0, -1], y: 33.5, parts: [[4.5, 1.6, LIME]], roof: { h: 5, color: TILE } });
      });
      for (const x of [-33, 33]) tree(land, x, 4, 2, LEAVES, BARK, 2);
    },
  },

  // The seats show the lake: blue below, yellow above, and a white wave between them. In front a rubber ring with a rope
  stands({ tier, pick, size, rail, along, ribbon, solid, free }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, rows = pick(4, 6, 6), o = { run: 1, corner: false, color: ['#86b4cc', '#9cc6da'], edge: WHITE };
    const wave = (m) => (u, row) => { const v = row - m - Math.sin(u * 0.62) * 1.3; return v < -0.5 ? BLUE : v < 0.5 ? WHITE : YELLOW; };
    const low = tier({ ...o, rows, rise: 0.58, sides: all, paint: wave(rows / 2 - 0.4) });
    rail(0.15, 0.72, RUBBER, { sides: all, t: 0.34, gaps: true }); along(0.15, 1.6, (u, side, [x, y, z]) => free(u, side, 1.2) && solid.box(0.4, 0.4, 0.4, { color: YELLOW, at: [x, y, z] }), { y: 0.72, sides: all });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1, paint: wave(1.8) });
    rail(d, y + 0.8, YELLOW, { sides, t: 0.22 }); ribbon(d - 0.14, y - 0.9, 0.8, [BLUE, WHITE, YELLOW], { sides, len: 1.2 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps, rnd } = r, C = pick(4, 8, 13), low = pick(1.2, 4.9, 5), both = [walls, glow], turn = (s) => Array.from({ length: 6 }, (_, i) => { const a = i / 5 * PI / 2; return [X - C + Math.sin(a) * C, s * (Z - C + Math.cos(a) * C)]; });
    // the float from inside: yellow steel, blue up to the line of the water
    const pts = [[-45, -Z], ...turn(-1), ...turn(1).reverse(), [-45, Z]]; r.round(pts, { color: '#ffd657' }); r.round(pts.map(([x, z]) => [x - 0.1, z * 0.996]), { color: BLUE, h: 4.8 });
    r.mural({ from: C + 0.6, to: 2 * Z - C - 0.6, y0: low, y1: low + pick(6.6, 7.4, 9), frame: WHITE, out: 0.4 });
    // portholes with fish, and lifebelts
    for (const s of ['left', 'right']) r.on(s, ([b, g], l) => { for (let k = 0; k < 7; k++) {
      const t = C + 4 + k * 6.4, x = s === 'left' ? l - t : t, y = H - 4; if (k % 2) { put(b, { at: [x, y, 0.4], scale: 1.7 }, (q) => hoop(q, 1, 0.3, BELT, 12)); continue; }
      put([b, g], { at: [x, y, 0.1], scale: 2.5 }, ([q, e]) => { extrude(e, ringOf(16, { rx: 1 }), { to: 0.04, color: '#38a8e0' }); hoop(q, 1, 0.13, WHITE, 16, 6); blob(e, [0, -0.05, 0.1], [0.5, 0.27, 0.05], ORANGE, { seg: 10, rows: 6 }); extrude(e, [[-0.4, -0.05], [-0.78, 0.2], [-0.78, -0.3]], { from: 0.05, to: 0.12, color: ORANGE }); e.ball(0.06, { color: RUBBER, at: [0.26, 0.02, 0.16] }, 6, 4); });
    } }, both);
    // the corners: water with waves, and a buoy that leans to the court
    const m = pick(2.6, 3.8, 5.6), up = pick(1.1, 3, 3), R = pick(2, 2.7, 3.6);
    for (const q of [-1, 1]) { extrude(glow, [[25.2, 15.2], [X, 15.2], [X, Z], [25.2, Z]].map(([x, z]) => [x, z * q]), { axis: 'y', from: 0, to: up, color: '#0a94dc' }); }
    r.niche(both, (b) => { path(glow, round(R * 1.24, R * 1.24, 0.1, 20), 0.2, WHITE); put(b, { rot: [0.06, 0, 0.07] }, () => buoy(b, R, R, R * 0.8, R * 1.35, 2)); }, { m, y: up });
    // the ceiling: closed rings of light from the water, and in the middle one looks up into the red cone
    const cx = 6, q = Z * 0.42, hole = ringOf(24, { x: cx, rx: q }); extrude(beams, [[-45, -Z], [X, -Z], [X, Z], [-45, Z]], { axis: 'y', from: H, to: H + 0.3, color: '#86d8fa', holes: [hole] });
    loft(beams, [[0, q, q, YELLOW], [1.5, q, q, BLUE], [11, q * 0.3, q * 0.3, BLUE], [11, 0, 0]], { seg: 24, at: [cx, H, 0] }); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * PI / 2, p = (k, y) => [cx + Math.cos(a) * q * k, H + y, Math.sin(a) * q * k]; tube(beams, [p(0.95, 1), p(0.27, 10.6)], 0.5, RED); }
    r.ring({ x: cx, rx: q, y: H - 0.2, w: 1, color: '#fff8dc', seg: 24 }); lamps.ball(q * 0.22, { color: LAMP, at: [cx, H + 9.5, 0] }, 10, 6);
    for (let i = 0; i < 45; i++) { const s = Z / 2.6, x = (i % 9 + (i / 9 & 1) / 2) * s * 1.15 - 30, z = ((i / 9 | 0) - 2) * s; if (Math.hypot(x - cx, z) > q + s / 2 && x < X - s / 2) path(lamps, ringOf(9, { x, z, rx: s * 0.5, rz: s * 0.44 }).map(([u, v]) => [u + rnd(-0.5, 0.5), H - 0.12, v + rnd(-0.5, 0.5)]), 0.3, WHITE, true); }
    copies(lamps, [-16, -6, 18, 28].flatMap((x) => [-0.62, 0.62].map((z) => ({ at: [Math.min(x, X - 6), Math.max(H - 2.4, 11.9), z * Z] }))), (b) => loft(b, [[0, 0, 0], [0, 1.1, 1.1, LIGHT], [0.5, 1.1, 1.1, YELLOW], [0.7, 0.6, 0.6, YELLOW], [1.9, 0.14, 0.14, LAMP], [2.5, 0, 0]], { seg: 10 }));
  },

  // The council building between the white ferry and the sails, behind the lake the Alps
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#2f8fe0', '#dff4ff'); disk('#fff0a0', 900, 46, 24); for (const [x, y] of [[120, 40], [330, 62], [760, 44]]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, y, q ? 13 : 20);
    for (let i = 0; i < 9; i++) { const x = i * 128, y = 82 + (i * 37) % 34; poly('#7d9cc8', [[x - 110, 180], [x, y], [x + 110, 180]]); poly(WHITE, [[x - 34, y + 30], [x, y], [x + 34, y + 30], [x + 14, y + 24], [x, y + 38], [x - 14, y + 24]]); }
    disk('#5fa858', 512, 184, 470, 24); box(SEA, 0, 184, w, 72); for (let i = 0; i < 40; i++) box(i % 2 ? PALE : '#5cc0ea', (i * 211) % w, 192 + (i * 29) % 60, 34, 3);
    for (const x of [300, 340, 380, 640, 680, 720]) { box(LIME, x - 17, 150, 34, 40); poly(TILE, [[x - 21, 152], [x, 124], [x + 21, 152]]); box(NAVY, x - 4, 160, 8, 10); }
    box(STONE, 380, 196, 264, 14); box(LIME, 420, 108, 184, 90); poly(TILE, [[408, 110], [462, 40], [562, 40], [616, 110]]); box(LIME, 504, 22, 16, 20); poly(TILE, [[500, 24], [512, 2], [524, 24]]);
    for (let i = 0; i < 8; i++) { for (const y of [126, 150]) box(NAVY, 430 + i * 22, y, 9, 13); if (i < 6) box(LIME, 454 + i * 21, 86, 9, 8); } for (const x of [450, 512, 574]) { box(WOOD, x - 14, 112, 28, 30); box(NAVY, x - 8, 120, 6, 10); box(NAVY, x + 3, 120, 6, 10); } for (let i = 0; i < 5; i++) { disk(BARK, 440 + i * 36, 180, 9); box(BARK, 431 + i * 36, 180, 18, 17); }
    poly(WHITE, [[60, 200], [270, 200], [250, 228], [84, 228]]); box(NAVY, 76, 221, 180, 8); box(WHITE, 96, 178, 136, 22); box(WHITE, 124, 160, 80, 20); for (let i = 0; i < 9; i++) box(NAVY, 102 + i * 14, 184, 9, 8); box(YELLOW, 154, 142, 16, 20);
    for (const [x, c] of [[790, RED], [930, YELLOW]]) { poly(c, [[x + 4, 214], [x + 4, 130], [x + 54, 210]]); poly(WHITE, [[x - 4, 210], [x - 4, 144], [x - 36, 210]]); poly(NAVY, [[x - 42, 218], [x + 56, 218], [x + 40, 234], [x - 28, 234]]); }
  },
};
