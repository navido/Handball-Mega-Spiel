// Wetzlar: the Knips-Arena. The stadium IS a giant old camera: black leather, silver plates, and a lens of rings through which the fans walk in.
// The long side has a second lens on a strip of film, so that it is a camera from there too. One ring in the small hall, then two, then three.
// Inside: two lenses look out of the corners, and the roof is the shutter with a round lamp. The landmark is the unfinished cathedral above the Lahn.
import { arcade, block, brush, copies, disc, extrude, face, fir, gabled, hill, loft, nave, onWall, path, post, put, quad, ringOf, road, sidesOf, spread, tower, tree, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#1f9d55', WHITE = '#ffffff', INK = '#25262e', SILVER = '#c3cad6', PALE = '#eef2f8', SHADE = '#838d9e', GOLD = '#ffd765', LAWN = '#7fb257', SAND = '#e3d3ae';
const LEATHER = '#2b2c35', GRAIN = '#4a4c59', STEEL = ['#7f899b', '#c3ccd9'], STONE = '#bd8164', LIGHT = '#deb896', BASALT = '#55555f', SLATE = '#586579', PANE = '#2c3550', STRAP = '#a5683c', GLASS = '#4b90ec', RIVER = '#3c8fd0', CREAM = '#fbeed2', ROOF = '#a04a38', WOODS = ['#e0862e', '#c8502e', '#eda83a', '#6f9f48'];

// The blades of a shutter, flat, seen from +y: n blades between the radius R and the opening r. low = nothing below this local x
const iris = (b, y, R, r, n, colors, skip, low = -99) => {
  const at = (a, q, h) => [Math.max(low, Math.cos(a) * q), h, Math.sin(a) * q];
  for (let k = 0; k < n; k++) { const a = (k - 0.5) / n * PI * 2, e = a + PI * 2 / n; if (k !== skip) quad(b, at(e, R, y), at(a, R, y), at(a + 0.55, r, y), at(e + 0.55, r, y), colors[k % colors.length]); }
};
// A lens that looks to +y. rings = radius of every ring, one in front of the other, t = their length, c = height of the middle above the ground (local +x is up)
const lens = (b, l, rings, t, c = 99) => {
  rings.forEach((R, i) => {
    const y = i * t, e = R * 0.035, a = R > c + 0.95 ? Math.acos(-(c + 0.95) / R) : PI, last = i === rings.length - 1, o = { seg: 44, from: -a, to: a };
    loft(b, [[y, R, R, SILVER], [y + t * 0.16, R, R, INK], [y + t * 0.6, R, R, GREEN], [y + t * 0.72, R, R, PALE], [y + t - e, R, R, WHITE], [y + t, R - e, R - e, last ? PALE : SHADE], [y + t, R * 0.89, R * 0.89, INK], ...(last ? [[t * 0.5, R * 0.87, R * 0.87]] : [[y + t, R * 0.8, R * 0.8]])], o);
    for (let k = 0; k < 40; k++) { const q = (k + 0.5) / 40 * PI * 2 - PI; if (Math.abs(q) < a - 0.06) b.box(R * 0.03, t * 0.36, R * 0.07, { color: SHADE, at: [Math.cos(q) * R, y + t * 0.38, Math.sin(q) * R], rot: [0, -q, 0] }); }
  });
  const r = Math.min(c + 0.9, rings[rings.length - 1] * 0.88), g = t * 0.55;
  loft(l, [[g, r, r, '#1b3f96'], [g + r * 0.05, r * 0.82, r * 0.82, '#2c66cc'], [g + r * 0.1, r * 0.6, r * 0.6, GLASS], [g + r * 0.13, r * 0.34, r * 0.34, '#86c2ff'], [g + r * 0.14, 0, 0]], { seg: 32 });
  for (const [u, v, q] of [[0.42, -0.36, 0.17], [0.2, -0.52, 0.08]]) l.ball(r * q, { color: WHITE, at: [u * r, g + r * 0.12, v * r], scale: [1, 0.3, 1] });
};
// A strip of film on a wall: black, with holes at both edges and little bright pictures. n = pictures, i = number of the first one
const film = (b, l, len, y, h, n, i = 0, t = 0.3) => {
  block(b, 0, y, 0, len, y + h, t, INK); const z = t + 0.04, w = len / n, flat = (q, pts, c, d = z) => face(q, pts.map(([u, v]) => [u, y + v * h, d]), [0, 0, 1], c), m = Math.round(len / h * 4.5), e = len / m;
  for (let k = 0; k < m; k++) for (const v of [0.04, 0.88]) flat(b, [[k, v], [k + 0.5, v], [k + 0.5, v + 0.08], [k, v + 0.08]].map(([u, o]) => [(u + 0.25) * e, o]), WHITE);
  for (let k = 0; k < n; k++) {
    const x = (k + 0.07) * w, a = w * 0.86, q = (k + i) % 4, p = (c, d, ...pts) => flat(l, pts.map(([u, v]) => [x + u * a, 0.17 + v * 0.66]), c, z + d);
    p(['#86c2ff', '#ffb26b', '#bfe8ff', GOLD][q], 0, [0, 0], [1, 0], [1, 1], [0, 1]); p(q % 2 ? WHITE : GOLD, 0.04, ...ringOf(10, { x: 0.72, z: 0.66, rx: 0.13, rz: 0.17 }));
    p([GREEN, '#7a4a9c', '#4a7fd8', ROOF][q], 0.07, [0, 0], [0, 0.3], [0.32, 0.5 + q * 0.1], [0.6, 0.28], [0.82, 0.42], [1, 0.2], [1, 0]);
  }
};

export default {
  id: 'wetzlar',
  name: { de: 'Knips-Arena', en: 'Snapshot Arena' }, hello: { de: 'BITTE LÄCHELN!', en: 'SAY CHEESE!' }, colors: [GREEN, WHITE],
  look: { out: '#1f8a52', wood: '#efc88e', area: '#e8713f' },
  mood: { like: 'autumn', sun: [-0.6, 0.48, 0.58], land: '#fff6e4', top: '#3f78c4', low: '#ffe4c4', cloud: '#fff6ea', mist: ['#e6e6e2', 0.003, 6, 0.0004] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // The valley of the Lahn in autumn: meadows, colourful woods, the river with its old bridge, and the strap of the camera in the grass
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, LAWN); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9ccb6c' : '#8cbd60');
    for (const [m, c] of [[24, SAND], [19, RIVER]]) road(ground, [[-420, -150], [-170, -104], [-60, -80], [130, -62], [420, 20]], m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); road(ground, [[20, -130], [-26, -100], [-26, -66]], 7, SAND);
    arcade(land, [[-29.5, -100], [-29.5, -64]].reverse(), { n: 5, h: 6, depth: 7, pier: 0.34, spring: 0.3, color: LIGHT, edge: STONE });
    for (const x of [230, 40, -150]) hill(land, x, -290, { rx: 160, h: 30, color: '#8b9a4a' });
    spread(rnd, 64, [-200, -210, 280, 170], (x, z) => free(x, z, 16) && Math.hypot(x - 32, z + 148) > 56 && Math.abs(z + 80) > 32 && (x > 0 || z < 20 || z > 100), (x, z, i) => (i % 4 ? tree(land, x, z, rnd(1.5, 2.4), [WOODS[i % 3]]) : fir(land, x, z, rnd(1.5, 2.1), '#2f7448')));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const xs = pick(-8, -4, 0), x1 = pick(32, 41, 51), Z = pick(25, 30.5, 36), h = pick(20, 26, 31), low = pick(14, 17, 21), both = [shell, lamp];
    const plan = (a, e, z, m, n = 52) => ringOf(n, { x: (a + e) / 2, rx: (e - a) / 2 + m, rz: z + m, e: 6 });
    extrude(ground, plan(-34, x1, Z, 6), { axis: 'y', to: 0, color: SAND });
    // the body in front, and the lower film box behind it: leather between two plates of silver
    for (const [a, e, z, top, up] of [[xs - 8, x1, Z - 2, low, 2], [-34, xs, Z, h, pick(4, 5, 6)]]) {
      const y1 = top - up, n = Math.round(y1 / 0.8);
      for (const [m, v, u, color, edge] of [[0.7, 0, 2.6, SILVER, SILVER], [0, 2.6, y1, LEATHER, LEATHER], [0.3, y1, y1 + 0.3, SHADE, SHADE], [0.8, y1 + 0.3, top - 0.5, PALE, SILVER], [0.2, top - 0.5, top, SILVER, WHITE]]) extrude(shell, plan(a, e, z, m), { axis: 'y', from: v, to: u, color, edge });
      // the grain of the leather
      sidesOf(plan(a, e, z, 0, 104)).forEach((w, i) => onWall(shell, w, (b, l) => { for (let k = i % 2; k < n; k += 2) { const y = 3.5 + k * (y1 - 4.2) / n; face(b, [[l * 0.1, y, 0.1], [l / 2, y - 0.6, 0.1], [l * 0.9, y, 0.1], [l / 2, y + 0.6, 0.1]], [0, 0, 1], GRAIN); } }));
    }
    // the lens, and the door under its glass
    const rings = pick([10.6], [13.8, 11.9], [17.4, 15.4, 13.5]), t = pick(10, 6.8, 4.8), c = pick(7.2, 9.1, 10.6), r = rings[size - 1] * 0.88;
    put(both, { at: [-34, c, 0], rot: [0, 0, PI / 2] }, ([b, l]) => { lens(b, l, rings, t, c); iris(b, t * 0.55 + r * 0.16, r * 1.08, r * 0.66, 8, STEEL, 4, -c); });
    const gx = -34 - t * 0.55 - r * 0.16, d = pick(4.6, 5, 5.2); arcade(shell, [[gx, -d - 1.4], [gx, d + 1.4]], { n: 1, h: pick(6.6, 7.4, 8), depth: 0.8, pier: 0.22, color: SILVER, edge: SHADE, pane: [lamp, GOLD] });
    for (const s of [-1, 1]) shell.box(t * size, 1.8, 7, { color: SHADE, at: [-33.6 - t * size / 2, 0.4, s * (4.8 + rings[0] * 0.33)] });
    // the hump of the viewfinder with the name
    const w = pick(9.5, 11.5, 14), up = pick(4.8, 6, 7); extrude(shell, [[-w - 2, h - 0.2], [w + 2, h - 0.2], [w, h + up], [-w, h + up]], { axis: 'x', from: -34.6, to: xs - 8, color: SILVER, edge: PALE });
    sign({ at: [-34.75, h + up * 0.5, 0], w: w * 1.8, h: up * 0.66, back: INK });
    // windows with glass in the silver plate
    for (const s of size > 1 ? [-1, 1] : [1]) { const z = s * Z * 0.66, k = pick(2.6, 3.2, 3.8), y = h - pick(2, 2.5, 3); block(shell, -35.5, y - k * 0.62, z - k * 1.2, -32, y + k * 0.62, z + k * 1.2, INK); block(lamp, -35.7, y - k * 0.42, z - k, -33, y + k * 0.42, z + k, GLASS); }
    // on top: shutter button, wheels, and the round flash
    const knob = (x, z, q, v, color, y = h) => { loft(shell, [[0, q, q, SHADE], [0.5, q, q, SILVER], [v, q, q, WHITE], [v + 0.3, q * 0.9, q * 0.9, color], [v + 0.3, 0, 0]], { seg: 24, at: [x, y, z] }); for (let a = 0; a < 6.2; a += 0.314) shell.box(0.4, v - 0.6, 0.5, { color: SHADE, at: [x + Math.cos(a) * q, y + v / 2 + 0.1, z + Math.sin(a) * q], rot: [0, -a, 0] }); };
    const q = pick(4, 5, 6), bx = -28, bz = Z * 0.55, v = pick(4.5, 5.6, 6.8); knob(bx, bz, q, 1.6, PALE); loft(shell, [[1.8, q * 0.7, q * 0.7, GREEN], [v - 0.5, q * 0.7, q * 0.7, GREEN], [v, q * 0.55, q * 0.55, GREEN], [v, 0, 0]], { seg: 24, at: [bx, h, bz] });
    knob(x1 - 14, 0, q * 1.3, 2, GREEN, low);
    put(both, { at: [xs - 7, h, Z * 0.7], turn: -0.5, scale: pick(0.75, 0.9, 1) }, (w) => {
      post(shell, 0, 0, 0, 1, 5, SHADE);
      put(w, { at: [0, 5.4, 0], rot: [PI / 2, 0, 0] }, ([p, g]) => { loft(p, [[-2.5, 2, 2, SHADE], [0, 3, 3, SILVER], [2, 6, 6, INK], [2.6, 6, 6, INK], [2.6, 5.3, 5.3]], { seg: 28 }); loft(g, [[2.3, 5.4, 5.4, CREAM], [0.6, 2.6, 2.6, WHITE], [0.4, 0, 0]], { seg: 28 }); g.ball(1.5, { color: GOLD, at: [0, 1.9, 0] }, 12, 8); });
    });
    // the strap hangs down from its ring and lies in the grass in a large loop
    const sy = h - pick(4, 5, 6), sz = Z + 1.2, far = sz + 3.6; path(shell, ringOf(10, { x: -24, z: sy + 1, rx: 1.6 }).map(([u, v]) => [u, v, sz - 0.4]), 0.7, WHITE, true); path(shell, [[-24, sy, sz], [-24, sy * 0.6, sz + 0.3], [-24, sy * 0.25, sz + 1.3], [-24, 0, far]], 1.4, STRAP);
    const way = [[-24, far], [-25, far + 9]]; for (let i = 0; i < 25; i++) { const a = -0.3 + i * 0.3; way.push([-62 + Math.cos(a) * (38 - i * 0.9), 62 + Math.sin(a) * (20 - i * 0.35)]); } for (const [m, c] of [[4, STRAP], [2.8, CREAM], [2, STRAP]]) road(ground, way, m, c);
    // the long side is a camera too, because the flight sees it first: a second lens on a strip of film
    onWall(both, [[xs + 1, Z - 1.6], [x1 - 6, Z - 1.6]], ([b, l], len) => film(b, l, len, pick(4, 4.6, 5), pick(6, 7.4, 9.5), pick(5, 5, 6)));
    const e = low * 0.47; put(both, { at: [(xs + x1) / 2, e + 0.3, Z - 2], rot: [0, 0, PI / 2], turn: PI / 2 }, ([b, l]) => lens(b, l, [e, e * 0.86], e * 0.38));
  },

  landmark: {
    name: { de: 'Wetzlarer Dom', en: 'Wetzlar Cathedral' }, at: [32, -148], turn: -0.45, scale: 0.92,
    build({ land }) { // looks to +z = west. Left the tower that was never finished, right the tall one, between them the empty gate, and behind it the old dark tower
      loft(land, [[-0.5, 48, 48, LAWN], [4, 32, 32, SAND], [4, 0, 0]], { seg: 24 });
      put(land, { at: [0, 4, 4] }, (b) => {
        const win = (x, z, y, w, h, n = 1, half = 5) => windows(b, [[x - half, z], [x + half, z]], { n, y, w, h, round: 'point', color: PANE, frame: [b, LIGHT] });
        // the long house with its high roof of slate
        for (const [x, z, a, w, l] of [[0, -14, 0, 17, 34], [15, -34, PI / 2, 11, 30]]) put(b, { at: [x, x / -60, z], turn: a }, (q) => nave(q, { w, l, h: 17, rise: w * 0.8, n: 4, color: STONE, shade: LIGHT, roof: SLATE, lit: [q, PANE] }));
        // the old dark front with its tower
        block(b, -8.9, 0.1, -14.5, 9, 17.3, -9, BASALT); tower(b, { at: [-4.2, -11.1], parts: [[19, 4.4, BASALT], [0.8, 4.8, SHADE], [9.8, 4.2, BASALT]], roof: { h: 9, color: PANE } });
        windows(b, [[-8.4, -6.8], [0, -6.8]], { n: 2, y: 22, w: 1.6, h: 5, round: true, color: WHITE });
        // the tall tower
        const x = 11, f = { at: [x, 0] }; tower(b, { ...f, parts: [[15, 6, STONE], [1, 6.5, LIGHT], [13, 5.6, STONE], [1, 6.1, LIGHT], [10, 5.2, STONE], [0.9, 6, LIGHT]], roof: { kind: 'crown', h: 1.6, color: LIGHT } });
        tower(b, { ...f, y: 40.9, seg: 8, parts: [[4, 3.9, STONE], [0.5, 4.3, LIGHT]], roof: { kind: 'tent', h: 9, color: SLATE } });
        win(x, 6.2, 3, 4, 10); for (const a of [0, -PI / 2]) put(b, { at: [x, 0, 0], turn: a }, () => { win(0, 5.8, 18, 2.2, 8.6, 2, 4.4); win(0, 5.4, 31, 2.2, 7, 2, 4); });
        // the tower that stopped: rough stones on top
        tower(b, { at: [-11, 0], parts: [[15, 6, STONE], [1, 6.5, LIGHT]] }); win(-11, 6.2, 3, 4, 10); for (const [u, v, e] of [[-4.6, 4, 3.4], [-1.6, 4.4, 1.8], [-4.8, 0, 2.2]]) block(b, -11 + u - 1.5, 15.9, v - 1.5, -11 + u + 1.5, 16 + e, v + 1.5, STONE);
        for (const [u, e] of [[-16.6, 14], [-5.6, 14], [5.6, 28.5], [16.6, 28.5]]) block(b, u - 0.9, 0, 5.3, u + 0.9, e, 7.3, LIGHT);
        // the big empty gate between them
        arcade(b, [[-5.1, 3.2], [5.1, 3.2]], { n: 1, h: 15.7, depth: 2.6, pier: 0.22, spring: 0.45, point: true, color: LIGHT, edge: STONE });
      });
      copies(land, Array.from({ length: 14 }, (_, i) => { const a = i * 0.28 + (i > 6 ? 0.15 : -0.5), q = 37 + i * 7 % 4 * 2.2; return { at: [Math.cos(a) * q, 0.3 + i / 40, Math.sin(a) * q], turn: i % 3 * 0.3 }; }), (b) => gabled(b, { w: 9, h: 7, d: 8, top: 6, wall: CREAM, beams: '#5a3a28', roof: ROOF }));
    },
  },

  // Green seats with white dots. The corners belong to the lenses, the front of the upper tier is a strip of film
  stands({ tier, pick, size, solid, glow }) {
    const sides = ['left', 'right'], o = { run: 1, color: SHADE, edge: PALE, corner: false, paint: (u, row) => ((Math.round(u / 0.98) + 200 + (row % 2) * 2) % 4 ? GREEN : WHITE) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: size > 1 ? 'all' : sides }); if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 });
    for (const s of [-1, 1]) { const z = s * (15.18 + d - 0.05); onWall([solid, glow], s < 0 ? [[-16, z], [25, z]] : [[25, z], [-16, z]], ([b, l], len) => film(b, l, len, y - 1.5, 2.2, 15, 0, 0.2)); }
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(5, 8, 12), low = pick(1.2, 4.9, 5);
    r.cut(C, { color: '#cfd6e0' }); r.band(H - 0.5, 1, INK); r.band(H - 1.2, 0.3, GREEN);
    r.mural({ from: C + 0.8, to: 2 * Z - C - 0.8, y0: low, y1: low + pick(6.6, 7.4, 9), frame: INK });
    for (const s of ['left', 'right']) r.on(s, ([b, l], len) => film(b, l, len, H - pick(6.4, 7, 7), pick(4, 4.6, 5), pick(14, 13, 12), 1, 0.1), [walls, glow]);
    const R = pick(3, 4.4, 6.4);
    r.niche([walls, glow], ([b, l]) => { put([b, l], { at: [0, R + 0.5, -R * 0.35], rot: [PI / 2, PI / 2, 0] }, ([p, g]) => lens(p, g, [R, R * 0.86], R * 0.28)); });
    // the shutter with its round lamp
    const q = pick(7, 9, 12); put([beams, lamps], { at: [4, H, 0], rot: [PI, 0, 0] }, ([b, l]) => {
      iris(b, 0, 70, q, 10, STEEL); loft(l, [[1.1, GOLD], [0.84, CREAM], [0]].map(([v, k]) => [-0.3, q * v, q * v, k]), { seg: 32 });
      for (let k = 0; k < 10; k++) { const a = (k - 0.5) / 5 * PI; quad(l, ...[[a + 0.02, 70], [a, 70], [a + 0.55, q], [a + 0.55 + 0.3 / q, q]].map(([e, v]) => [Math.cos(e) * v, 0.06, Math.sin(e) * v]), WHITE); }
    });
  },

  // The cathedral above the Lahn with its old bridge. The same picture stands on its head in the lens at the right
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    const view = () => {
      sky(w, h, '#3f8fe0', '#ffe9c4'); for (const x of [120, 300, 700]) for (const q of [-20, 0, 20]) disk(WHITE, x + q, 50, q ? 13 : 21);
      disk(LAWN, 500, 232, 400, 84); for (let i = 0; i < 40; i++) disk(WOODS[i % 4], (i * 173) % w, 190 + (i * 37) % 22, 15);
      // the cathedral
      const door = (c, x, y, a, e) => poly(c, [[x - a, y + e], [x - a, y + a], [x, y], [x + a, y + a], [x + a, y + e]]);
      box(STONE, 500, 96, 120, 90); poly(SLATE, [[494, 98], [520, 54], [606, 54], [630, 98]]); door(INK, 481, 30, 19, 40); box(BASALT, 466, 60, 30, 96); box(WHITE, 478, 70, 6, 20);
      for (const a of [[414, 90, 14, 99], [414, 104, 46, 85], [510, 34, 46, 155]]) box(STONE, ...a); for (const a of [[410, 104, 54, 7], [505, 30, 56, 6], [505, 66, 56, 6], [505, 102, 56, 6], [460, 104, 50, 85]]) box(LIGHT, ...a); poly(SLATE, [[512, 30], [533, 2], [554, 30]]);
      door(INK, 485, 114, 17, 75); for (const [x, y] of [[437, 122], [533, 122], [524, 74], [542, 74], [524, 42], [542, 42]]) door(PANE, x, y, 5, 22);
      // the old town, the river and the bridge
      for (let i = 0; i < 17; i++) { const x = 150 + i * 42; if (i > 5 && i < 10) continue; door(i % 3 ? ROOF : SLATE, x + 18, 142 + i * 7 % 11, 22, 26); box(CREAM, x, 166, 36, 34); box(PANE, x + 6, 172, 24, 9); }
      box(RIVER, 0, 206, w, 50);
      box(LIGHT, 250, 194, 420, 36); for (let i = 0; i < 7; i++) disk('#2c6ca8', 282 + i * 59, 232, 22, 24);
    };
    view(); for (const [c, r] of [[INK, 122], [PALE, 112], [GREEN, 100], [INK, 92]]) disk(c, 880, 128, r);
    g.save(); g.beginPath(); g.arc(880, 128, 84, 0, 7); g.clip(); g.translate(880, 128); g.scale(-0.72, -0.72); g.translate(-490, -118); view(); g.restore(); disk(WHITE, 838, 84, 13, 9);
  },
};
