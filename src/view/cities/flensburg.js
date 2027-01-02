// Flensburg: the Ampel-Arena. The club collects points, and Flensburg is the city where the points of all drivers are counted.
// The building IS a giant toy car park: a road with red and white kerbs winds around it up to the roof, where a roundabout with a tree waits.
// Traffic lights stand at its corners, outside and inside. The roof inside is a play mat with roads, and the dashes of the road are the lamps.
// One more turn of the road for every size. The landmark is the Nordertor, the old gate of brick.
import { arcade, arcOf, beam, blob, block, boat, brush, copies, disc, extrude, field, gabled, gableRoof, lattice, loft, onWall, path, post, put, quad, ringOf, road, spread, tree, windows } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#2450c8', RED = '#e5283a', AMBER = '#ffb11c', GREEN = '#1fd06a', WHITE = '#ffffff', STONE = '#d3d8e2', SHADE = '#9aa4b6', TAR = '#68728a', INK = '#232b45', LIT = '#ffd66b', LAWN = '#62b04f', BRICK = '#b8452f', TILE = '#9c3a30', SAND = '#e9dcc4', LEAF = ['#3f9a4c', '#58b45c'];
const CARS = [RED, '#ffcf24', BLUE, '#22b565', '#ff7f2a', WHITE, '#9a4fd8'], KERB = (i) => (i % 2 ? WHITE : RED);

// a toy car, 7 m long, it drives to its +x. bs = [Builder, Builder for its lights]
const car = (bs, at, turn, c, scale = 1) => put(bs, { at, turn, scale }, ([b, l]) => {
  extrude(b, [[-3.5, 0.7], [3.4, 0.7], [3.6, 1.5], [3.1, 2.1], [-3.3, 2.2], [-3.7, 1.5]], { from: -1.6, to: 1.6, color: c }); extrude(b, [[-2.6, 2.1], [1.9, 2.1], [0.8, 3.5], [-1.9, 3.5]], { from: -1.35, to: 1.35, color: '#2c4a78', edge: '#a8dcff' }); block(b, -2, 3.45, -1.4, 0.9, 3.75, 1.4, c);
  for (const z of [-1, 1]) { for (const x of [-2.1, 2.1]) for (const [q, k, e] of [[0.95, INK, 1.5], [0.45, WHITE, 1.8]]) b.ball(q, { color: k, at: [x, 0.95, z * e], scale: [1, 1, 0.5] }, 7, 4); l.ball(0.45, { color: '#fff6c8', at: [3.5, 1.5, z] }, 5, 3); l.ball(0.4, { color: RED, at: [-3.6, 1.6, z] }, 5, 3); }
});
// a traffic light: h = height, s = radius of a lamp, sides = where it looks to, as `turn` of put()
const ampel = (bs, at, h, s, sides = [0]) => put(bs, { at }, ([b, l]) => {
  const w = s * 1.35, y = h - s * 7.6; post(b, 0, 0, 0, s * 0.5, y, SHADE, s * 0.5, 10);
  block(b, -w, y, -w, w, h, w, INK); block(b, -w * 1.1, h, -w * 1.1, w * 1.1, h + s * 0.3, w * 1.1, WHITE); block(b, -w * 1.1, y - s * 0.3, -w * 1.1, w * 1.1, y, w * 1.1, WHITE);
  for (const turn of sides) put([b, l], { turn }, ([q, g]) => [GREEN, AMBER, RED].forEach((c, i) => {
    const at = [0, y + s * (1.4 + i * 2.4), w], ring = (r) => arcOf([-r, 0], [r, 0], r, 8).map(([u, v]) => [u, at[1] + v]);
    g.ball(s, { color: c, at, scale: [1, 1, 0.35] }, 14, 8); extrude(q, [...ring(s * 1.2), ...ring(s * 1.02).reverse()], { from: w, to: w + s * 0.95, color: INK });
  }));
});

export default {
  id: 'flensburg',
  name: { de: 'Ampel-Arena', en: 'Traffic Light Arena' }, hello: { de: 'FREIE FAHRT!', en: 'GREEN LIGHT!' }, colors: [BLUE, WHITE],
  look: { out: '#3a5fc4', wood: '#efc88e', area: '#e8643c' },
  mood: { like: 'dusk', sun: [-0.5, 0.45, 0.62], power: 1.15, fill: 0.9, land: '#ece4f0', mist: ['#e8a8b4', 0.004, 7, 0.0007] }, light: 'warm', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 15, 19) }),

  // Meadows at the fjord, roads with roundabouts, and houses of brick around the old gate
  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#74b45c'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#86c26a' : LAWN);
    road(ground, [[-330, -190], [-60, -232], [330, -236]], 74, '#3c86d6'); for (const x of [-150, -40, 50, 190]) boat(land, x, -222, 2.6, x % 4 ? RED : BLUE, WHITE);
    const rounds = [[-92, 78], [112, 62], [-104, -66]], ways = [[rounds[0], [-40, 52], [0, 20]], [rounds[1], [20, 0]], [rounds[2], [-20, -20]], [rounds[0], [-190, 110]], [rounds[1], [250, 90]], [rounds[2], [-230, -90]]];
    for (const [m, c] of [[3, STONE], [0, TAR]]) { for (const w of ways) road(ground, w, 11 + m, c, m ? '' : WHITE); for (const [x, z] of rounds) disc(ground, x, z, 18 + m / 2, 18 + m / 2, c); }
    for (const [x, z] of rounds) { ringOf(12, { x, z, rx: 13 }).forEach(([u, v]) => disc(ground, u, v, 1, 1, WHITE, 0, 7)); disc(ground, x, z, 8.5, 8.5, WHITE); disc(ground, x, z, 7.5, 7.5, LAWN); tree(land, x, z, 1.5, LEAF); }
    ways.forEach(([a, e], i) => car([land, glow], [a[0] * 0.55 + e[0] * 0.45, 0, a[1] * 0.55 + e[1] * 0.45], Math.atan2(a[1] - e[1], e[0] - a[0]), CARS[i]));
    road(ground, [[-170, 0], [-40, 0]], 15, STONE);
    const at = Array.from({ length: 20 }, (_, i) => ({ at: i < 12 ? [-176 + i * 15, 0, -152 - i % 3 * 9] : [136 + i % 2 * 17, 0, i * 13 - 282], turn: i < 12 ? 0 : -0.5 }));
    copies(land, at, (b) => gabled(b, { w: 11, h: 9, top: 7, wall: '#c8644a', roof: TILE, gable: 'step', panes: LIT }));
    spread(rnd, 34, [-190, -100, 280, 170], (x, z) => free(x, z, 16) && (x < 90 || z > -20) && Math.abs(z) > 14 && ways.flat().every((p) => Math.hypot(x - p[0], z - p[1]) > 24), (x, z) => tree(land, x, z, rnd(1.4, 2.2), LEAF));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const rx = pick(34, 39, 44), rz = pick(25, 31, 37), cx = rx - 37, W = pick(7, 7.5, 8), rise = pick(10.4, 10, 10), less = pick(3, 3, 3.2), N = 60, all = [shell, lamp], top = size * rise, A = 2.2;
    // a place on the road: t = turns from its beginning, m = metres from its inner edge, d = metres above it. It begins at the long side and runs to the rear, so it is high enough at the door
    const P = (t, m, d = 0) => { const a = A - t * 2 * PI, q = m - W - less * t; return [cx + Math.cos(a) * (rx + q), t * rise + d, Math.sin(a) * (rz + q)]; };
    const at = (y, o = 0) => [rx - W - less * y / rise + o, rz - W - less * y / rise + o];
    // a street around it with crossings for the fans
    for (const [m, c] of [[15, STONE], [13.5, TAR], [4.5, WHITE], [3.5, STONE]]) disc(ground, cx, 0, rx + m, rz + m, c, 0, 56);
    ringOf(44, { x: cx, rx: rx + 9, rz: rz + 9 }).forEach(([x, z], i) => Math.abs(z) > 9 && disc(ground, x, z, 1, 0.6, WHITE, 0, 8));
    for (let i = -3; i < 4; i++) field(ground, -50, i * 2.2 - 0.6, -42, i * 2.2 + 0.6, WHITE);
    // the round house: one cone, and lit parking decks between the turns of the road
    loft(shell, [[0, ...at(0), STONE], [top, ...at(top), STONE]], { seg: 60, at: [cx, 0, 0] });
    for (let i = -N; i < size * N; i++) {
      const t = i / N, y0 = Math.max(1, t * rise + 2.4), y1 = Math.min(t * rise + rise, top) - 2.4; if (y1 - y0 < 2 || i % 4 === 3) continue;
      const w = (k, y, o) => { const a = A - k / N * 2 * PI, [u, v] = at(y, o); return [cx + Math.cos(a) * u, y, Math.sin(a) * v]; }; for (const [b, c, e, o] of [[shell, INK, 0.35, 0.1], [lamp, i % 12 < 3 ? '#3a5a9c' : LIT, 0, 0.2]]) quad(b, w(i, y0 - e, o), w(i + 1, y0 - e, o), w(i + 1, y1 + e, o), w(i, y1 + e, o), c);
      if (i % 12 === 5 && y1 - y0 > 4) car(all, P((i + 0.5) / N, -1, 2.3), (i + 0.5) / N * 2 * PI - A, CARS[(i + 60) / 12 % 7 | 0], 0.95); // it looks out of its parking place
    }
    // the road
    for (let i = 0; i < size * N; i++) {
      const a = i / N, e = (i + 1) / N, strip = (m0, d0, m1, d1, c) => quad(shell, P(a, m0, d0), P(e, m0, d0), P(e, m1, d1), P(a, m1, d1), c);
      strip(W, 0, 0, 0, TAR); strip(W, -0.9, W, 0, STONE); strip(0, -0.9, W, -0.9, SHADE); strip(W, 0, W, 1.1, KERB(i)); strip(W, 1.1, W - 0.7, 1.1, KERB(i)); strip(W - 0.7, 1.1, W - 0.7, 0, KERB(i)); if (i % 3) strip(W / 2 + 0.05, 0.05, W / 2 - 0.35, 0.05, WHITE);
      if (i < N && i % 5 === 2 && i > 12 && (i < 46 || i > 56)) { const [x, y, z] = P(a, W - 0.8); post(shell, x, 0, z, 0.55, y - 1, WHITE); }
    }
    const n = pick(7, 15, 24); for (let i = 0; i < n; i++) { const t = (i + 0.45) / n * size, p = P(t, W * 0.48), q = P(t + 0.01, W * 0.48); car(all, p, Math.atan2(p[2] - q[2], q[0] - p[0]), CARS[i % 7]); }
    // the roundabout on the roof
    const [u, v] = at(top), deck = (k, y, c, b = shell) => loft(b, [[0, u * k, v * k, c], [y, u * k, v * k, c], [y, 0, 0]], { seg: 40, at: [cx, top, 0] }), h = pick(1, 1.1, 1.1);
    deck(1, 0.1, TAR); deck(0.5, 0.9, WHITE); deck(0.46, 1.3, LAWN);
    const edge = ringOf(48, { x: cx, rx: u - 0.4, rz: v - 0.4 }); edge.forEach((p, i) => { const [x, z] = edge[(i + 1) % 48]; if (i < 16 || i > 21) onWall(shell, [[x, z], p], (b, l) => block(b, 0, top, -0.3, l, top + 1.5, 0.3, i % 2 ? WHITE : BLUE)); });
    post(shell, cx, top + 1, 0, 1.1 * h, 5 * h, '#7a5236', 0.8 * h); for (const [x, y, z, r, c] of [[0, 7, 0, 4.6, '#3f9a4c'], [-2.6, 5.4, 2, 3, '#58b45c'], [2.8, 5.8, 1.2, 3, '#4aa853']]) blob(shell, [cx + x * h, top + y * h, z * h], r * h, c, { seg: 12, rows: 8 });
    for (const a of [0.9, 2.5, 4.1]) car(all, [cx + Math.cos(a) * u * 0.74, top + 0.1, Math.sin(a) * v * 0.74], -a - PI / 2, CARS[a | 0]);
    // the traffic lights
    for (const [x, z, k] of [[-35, rz - 1, 0.9], [-35, 1 - rz, 0.9], [2 * cx + 32, rz, 1.15], [2 * cx + 32, -rz, 1.15]].slice(0, size > 1 ? 4 : 2)) ampel(all, [x, 0, z], pick(21, 28, 36) * k, pick(1.5, 1.8, 2.2), [-PI / 2, 0]);
    // the garage gate under the road, and the sign over it
    const g = pick(7, 7.5, 8), s = pick(10, 11.5, 13.5), y = pick(11.4, 11.2, 11.2), sh = pick(3, 3.4, 4);
    put(all, { at: [-36.4, 0, 0], turn: -PI / 2 }, ([b, l]) => {
      for (const q of [-1, 1]) { block(b, q * (g + 0.7) - 0.7, 0, -9, q * (g + 0.7) + 0.7, 7.3, 0, BLUE); block(b, q * s - 0.6, 0, 3, q * s + 0.6, y + sh + 0.5, 4.2, WHITE); }
      block(l, -g, 0, -3, g, 7.2, -2.8, LIT); for (let i = 0; i < 4; i++) block(b, -g, 7.3 - i * 0.65, -1.4, g, 6.7 - i * 0.65, -0.9, KERB(i)); block(b, -s, y - 0.3, 3.1, s, y + sh + 0.3, 4.1, BLUE);
      if (size > 2) { block(b, -11, y + sh + 0.5, 3, 11, y + sh + 7.5, 4.2, INK); [RED, AMBER, GREEN].forEach((c, i) => l.ball(2.7, { color: c, at: [(i - 1) * 6.9, y + sh + 4, 4.2], scale: [1, 1, 0.4] }, 16, 8)); }
    });
    sign({ at: [-40.7, y + sh / 2, 0], w: s * 1.9, h: sh, back: BLUE });
    if (size > 1) put(all, { at: [-41, 0, 18], turn: -0.9 }, ([b, l]) => { // a petrol pump
      block(b, -2.2, 0, -1.3, 2.2, 8.6, 1.3, RED); block(b, -2.5, 8.6, -1.6, 2.5, 9.4, 1.6, WHITE); block(l, -1.6, 5.4, 1.2, 1.6, 7.8, 1.45, LIT); path(b, [[2.2, 6, 0], [3.6, 5, 0], [3.6, 1.6, 0], [2.4, 2, 0]], 0.4, INK);
    });
    if (size > 2) { // a crane that lifts a car
      const x = cx + 17, e = top + 15; lattice(shell, { at: [x, -12], y: top, h: 15, w: 1.5, top: 1.3, color: AMBER, t: 0.45 }); block(shell, x - 1.8, e, -14, x + 1.8, e + 2.4, -10, AMBER); beam(shell, [x + 9, e + 1.5, -18], [x - 20, e + 1.5, 7], 1.1, AMBER);
      const c = [x - 17, top + 7, 4.4]; beam(shell, [c[0], e + 1, c[2]], [c[0], c[1] + 3, c[2]], 0.25, INK); car(all, c, 2.4, '#ff7f2a');
    }
  },

  landmark: {
    name: { de: 'Nordertor', en: 'Nordertor gate' }, at: [92, -124], turn: -0.35,
    build({ land, glow }) { // it looks to +z, like everything in a landmark
      const w = 15, h = 20, n = 5, side = [[-w, 9], [w, 9]];
      for (const z of [0, 1]) put(land, { turn: z * PI }, (b) => { // both fronts: wall with the gate, and the stepped gable
        arcade(b, side, { n: 1, h: 15, depth: 1, pier: 0.56, spring: 0.38, color: BRICK, edge: '#8c3226' }); path(b, arcOf([-7, 5.7, 10], [7, 5.7, 10], 7, 12), 0.9, SAND);
        block(b, -w, 15, 8, w, h, 10, BRICK); for (const y of [14.6, h]) block(b, -w - 0.3, y, 8, w + 0.3, y + 0.7, 10.4, SAND);
        const pts = []; for (let i = 0; i < n; i++) pts.push([-w + i * 2.7, h + i * 4.2], [-w + i * 2.7, h + 4.2 + i * 4.2]);
        extrude(b, [...pts, ...pts.map(([x, y]) => [-x, y]).reverse()], { from: 8, to: 10, color: BRICK }); pts.forEach(([x, y], i) => { if (i % 2) for (const q of [-1, 1]) { const a = q * (x + (i < 9 ? 1.35 : 2.1)), m = i < 9 ? 1.6 : 2.2; block(b, a - m, y, 7.7, a + m, y + 0.6, 10.3, SAND); } });
        for (const [y, k, a] of [[16.2, 6, 24], [21.8, 6, 21], [27.2, 4, 14.5], [32.4, 2, 7.5]]) windows(b, [[-a / 2, 10], [a / 2, 10]], { n: k, y, w: 2, h: y < 20 ? 3 : 3.9, round: true, color: '#fff6e6', frame: [b, '#7c2c22'] });
      });
      for (const s of [-1, 1]) block(land, s * 11 - 4, 0, -9, s * 11 + 4, h, 9, BRICK); block(land, -w, 13, -9, w, h, 9, BRICK); gableRoof(land, [-w + 0.5, -8, w - 0.5, 8], { y: h, h: 19, axis: 'z', over: 0, color: TILE });
      for (const s of [-1, 1]) { put(land, { at: [s * 25, 0, -2] }, (b) => gabled(b, { w: 14, h: 10, top: 8, wall: '#e8d2a8', roof: TILE, panes: '#3c5480' })); tree(land, s * 38, 5, 2, LEAF); }
    },
  },

  // Steps of concrete with kerbs, seats like in a car: blue, and red and white ones in blocks. The corners belong to the traffic lights
  stands({ tier, pick, size, front, ribbon, rail, chair }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, color = ['#a9b3c4', '#bcc5d3'];
    const seat = (p, face, { u }) => { const c = [BLUE, BLUE, WHITE, RED, WHITE][Math.floor((u + 40) / 3.2) % 5]; chair(p, face, c); };
    const o = { run: 1, color, seat, edge: WHITE, corner: false }, low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all });
    front(-0.07, 0, 1, KERB, { sides: all, w: 0.02, len: 1.3, gaps: true });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rail(d - 0.02, y + 0.9, WHITE, { sides, t: 0.14 }); ribbon(d - 0.14, y - 1, 1.1, KERB, { sides, len: 2.2 });
  },

  room(r) {
    const { pick, X, Z, H, walls, glow, beams, lamps } = r, C = pick(4, 8, 13), low = pick(1.2, 4.9, 5), m = C + 0.8; r.cut(C, { color: '#c6cedb' });
    r.band(1.2, 2.4, SHADE);
    r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.6, 7.4, 9), frame: BLUE, out: 0.2 });
    // the traffic lights, each on an island with a kerb
    r.niche([walls, glow], (bs) => { const b = bs[0], q = pick(2.5, 3.2, 4.2); post(b, 0, 0, 0, q, 0.6, RED, q, 14); post(b, 0, 0.6, 0, q, 0.3, WHITE, 0, 14); ampel(bs, [0, 0, 0], H - pick(1.6, 1.8, 2.4), pick(1.25, 1.45, 1.9)); });
    // parking places with a kerb high on both walls
    for (const s of ['left', 'right']) r.on(s, (bs, len) => { for (let i = 0; i < 16; i++) { const x = (s === 'left' ? len - C - 48 : C) + i * 3; block(bs[0], x, H - 5.4, -0.1, x + 3, H - 4.5, 3, KERB(i)); if (i % 3 === 1) car(bs, [x + 1.5, H - 4.5, 1.5], 0, CARS[i % 7], 0.85); } }, [walls, glow]);
    // the roof: a play mat with roads. The dashes of the roads shine, and so do the headlights beside them
    r.ceiling('#74c878');
    const w = Z * 0.34, y = H - 0.12; for (const z of [-w, w]) { block(beams, -45, y, z - 2.6, X, H, z + 2.6, TAR); for (const q of [-2.8, 2.8]) block(beams, -45, y - 0.3, z + q - 0.25, X, H, z + q + 0.25, WHITE); for (let x = -24; x < X - 3; x += 7.5) { block(lamps, x, y - 0.15, z - 0.3, x + 4, y, z + 0.3, '#fffbe8'); for (const q of [-5, 5]) lamps.ball(0.9, { color: '#fff3c4', at: [x + 2, y, z + q], scale: [1, 0.4, 1] }, 8, 4); } }
    loft(beams, [[0, 0, 0, LAWN], [0, Z * 0.14, Z * 0.14, TAR], [0, Z * 0.3, Z * 0.3, WHITE], [0.3, Z * 0.3, Z * 0.3]], { seg: 24, at: [4, y - 0.45, 0] }); r.ring({ rx: Z * 0.23, rz: Z * 0.23, y: y - 0.85, w: 0.5 });
  },

  // A toy city at the water: the gate in the middle, roundabouts and small cars
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3c6fd8', '#ffd9b0'); disk('#fff0a0', 200, 60, 26); for (const x of [90, 350, 700, 930]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 44 + x % 20, q ? 13 : 20);
    box('#3c86d6', 0, 122, w, 40);
    box(LAWN, 0, 146, w, 110);
    for (let i = 0; i < 12; i++) { const x = i < 6 ? 20 + i * 66 : 640 + (i - 6) * 66, c = [BRICK, '#e8b45c', '#d8704c'][i % 3]; box(c, x, 122, 44, 42); poly(TILE, [[x - 5, 124], [x + 22, 96], [x + 49, 124]]); for (const q of [8, 26]) box('#fff0b0', x + q, 134, 10, 14); }
    box(TAR, 0, 186, w, 34); for (let x = 8; x < w; x += 40) box(WHITE, x, 201, 22, 4);
    for (const x of [170, 512, 854]) { disk(WHITE, x, 204, 118, 46); disk(TAR, x, 204, 112, 42); disk(WHITE, x, 204, 56, 20); disk('#48a04e', x, 203, 51, 17); if (x !== 512) { box('#7a5236', x - 4, 176, 8, 26); disk('#2f8a44', x, 164, 24, 22); } }
    for (const [x, y, c] of [[60, 212, RED], [262, 190, '#ffcf24'], [350, 212, BLUE], [690, 212, '#ff7f2a'], [762, 190, WHITE], [965, 212, RED]]) { box(c, x - 24, y - 14, 48, 14); poly(INK, [[x - 16, y - 13], [x - 9, y - 26], [x + 8, y - 26], [x + 17, y - 13]]); for (const q of [-13, 13]) disk(INK, x + q, y, 7); }
    // the gate
    box(BRICK, 448, 92, 128, 108); for (let i = 0; i < 5; i++) box(BRICK, 448 + i * 12, 78 - i * 15, 128 - i * 24, 20); disk('#ffe2a0', 512, 152, 28); box('#ffe2a0', 484, 152, 56, 48); for (const [y, k] of [[98, 5], [66, 4], [38, 2]]) for (let i = 0; i < k; i++) box('#fff6e6', 505 + (i - (k - 1) / 2) * 22, y, 14, 18);
    for (const x of [412, 612]) { box(INK, x - 4, 130, 8, 72); box(INK, x - 15, 62, 30, 80); [RED, AMBER, GREEN].forEach((c, i) => disk(c, x, 77 + i * 25, 10)); }
  },
};
