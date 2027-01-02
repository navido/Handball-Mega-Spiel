// Huettenberg: the Kaese-Ecke. The stadium is a huge wedge of cheese on a wooden board: low at the gate, high at the back, with holes that go deep into it.
// The fans walk through a half-timbered farm gate into its tip. A slice, then a thick wedge, then a mountain of cheese with a knife, grapes and a second piece.
// Inside: yellow walls with holes, a sloping roof of timber, and round cheeses in blue wax in the corners beside the goal.
import { arcade, beam, beast, block, blob, brush, copies, disc, extrude, face, field, flagpole, gabled, gableRoof, hill, loft, onWall, put, spread, timber, tree, tube } from '../kit/parts.js';

const PI = Math.PI, BLUE = '#1e62c8', WHITE = '#ffffff', CHEESE = '#ffcf3f', AMBER = '#f0a020', DEEP = '#c87414', TIMBER = '#6a3f24', DARK = '#4a2a1a', CREAM = '#fff4dc', LIT = '#fff2a8', ROOF = '#b04a34', OAK = '#a8683a', RAY = '#dca45f';
const RED = '#d8402f', PINK = '#f59aa8', INK = '#2a2026', GREY = '#a06c48', GOLD = '#ffd34a', sides = ['left', 'right'];

const list = (length, fn) => Array.from({ length }, (_, i) => fn(i));
const circle = (x, y, r, n = 18) => list(n, (i) => [x + Math.cos(i / n * PI * 2) * r, y + Math.sin(i / n * PI * 2) * r]);
// a flat shape in the plane of a wall, and a round spot
const flat = (b, pts, z, color) => face(b, pts.map(([u, v]) => [u, v, z]), [0, 0, 1], color);
const spot = (b, x, y, r, z, color, n = 12) => flat(b, circle(x, y, r, n), z, color);
// The holes in the long side [metres from the front, height, radius, what is in it: 1 = a lit window, 2 = a mouse] and in the roof [metres from the front, z, radius]
const HOLES = [[9, 6, 2.6, 1], [17, 10.5, 1.5], [22, 6.2, 3.4, 2], [30, 12, 2.3, 1], [41, 9.6, 4], [50, 16, 2.6, 1], [51, 5.6, 2.2, 1], [60, 10.5, 3.9, 2], [64, 20.5, 3.3], [72, 6, 2.5, 1], [74, 14.6, 2.3, 1], [77, 24.5, 3.4, 2]];
const TOPS = [[12, 5, 3.4], [15, -7, 2.2], [25, -4, 3], [30, 10, 2.5], [38, 0, 4.4], [43, -14, 3], [50, 12, 3.6], [63, 3, 3.2], [64, -18, 4], [77, -5, 4]];
const BITES = [[0.27, 2.6], [0.55, 3.6], [0.8, 2.4]]; // where a hole lies on the upper edge [place 0..1, radius]

// A friendly mouse, looks to +z: only head and paws, because the rest of it is in the cheese
const mouse = (b, at, scale) => put(b, { at, scale }, () => {
  const part = (x, y, z, half, color, seg = 10) => blob(b, [x, y, z], half, color, { seg, rows: 6 });
  part(0, 0, 0, [0.8, 0.74, 0.8], GREY, 14); part(0, -0.2, 0.72, [0.4, 0.32, 0.5], '#f2dcc0'); part(0, -0.08, 1.24, 0.15, PINK);
  for (const q of [-1, 1]) { part(q * 0.72, 0.72, -0.1, [0.46, 0.5, 0.14], GREY); part(q * 0.72, 0.72, 0.03, [0.3, 0.34, 0.1], PINK); part(q * 0.33, 0.2, 0.68, [0.13, 0.19, 0.12], INK); part(q * 0.6, -0.72, 0.7, [0.22, 0.17, 0.3], PINK); }
});

// A wedge of cheese from x = 0 to l. w0, w1 = half width, h0, h1 = height, at the front and at the back. Its skin is 2.2 metres thick, so the holes are real
function wedge([b, lamp], l, w0, w1, h0, h1) {
  const rise = h1 - h0, slope = Math.hypot(l, rise), long = Math.hypot(l, w1 - w0);
  // from p to q, with bites on the right side (s = 1) or on the left side (s = -1)
  const edge = (p, q, s) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = (q[0] - p[0]) / L, d = (q[1] - p[1]) / L; return [p, ...BITES.flatMap(([f, r]) => list(11, (i) => { const a = PI - i / 10 * PI, x = f * L + Math.cos(a) * r, y = Math.sin(a) * r * s; return [p[0] + c * x + d * y, p[1] + d * x - c * y]; })), q]; };
  for (const s of [-1, 1]) onWall([b, lamp], s > 0 ? [[0, w0], [l, w1]] : [[l, -w1], [0, -w0]], () => {
    const at = ([u, v]) => [s > 0 ? u : long - u, v], some = HOLES.filter(([u, v, r]) => u + r < l - 3 && v + r * 1.3 < h0 + rise * (u - r) / l && BITES.every(([f, q]) => Math.hypot(f * l - u, h0 + rise * f - v) > q + r + 0.8));
    extrude(b, [[0, 0], ...edge([0, h0 + 0.2], [long, h1 + 0.2], 1), [long, 0]].map(at), { from: -2.2, to: 0, color: CHEESE, edge: AMBER, holes: some.map(([u, v, r]) => circle(...at([u, v]), r)) }); flat(b, [[0, 0], [0, h0 - 1], [long, h1 - 1], [long, 0]].map(at), -2.2, DEEP);
    for (const [u, v, r, what] of some) { const [x] = at([u]); if (what === 1) { spot(lamp, x, v, r, -0.9, LIT, 18); b.box(r * 2, 0.35, 0.3, { color: TIMBER, at: [x, v, -0.75] }); b.box(0.35, r * 2, 0.34, { color: TIMBER, at: [x, v, -0.75] }); } if (what > 1) mouse(b, [x, v - r * 0.25, -0.9], r * 0.62); }
  });
  // the roof: one sloping plane. It is built level and then tilted
  put(b, { at: [0, h0, 0], rot: [0, 0, Math.asin(rise / slope)] }, () => {
    extrude(b, [...edge([0, w0 - 0.3], [slope, w1 - 0.3], 1), ...edge([0, 0.3 - w0], [slope, 0.3 - w1], -1).reverse()], { axis: 'y', from: -2.2, to: 0, color: '#ffd95a', edge: AMBER, holes: TOPS.filter(([u, v, r]) => u + r < slope - 4 && Math.abs(v) + r < w0 + (w1 - w0) * u / slope - 5).map((q) => circle(...q)) });
    face(b, [[0, -2.2, 1 - w0], [0, -2.2, w0 - 1], [slope, -2.2, w1 - 1], [slope, -2.2, 1 - w1]], [0, 1, 0], DEEP);
  });
  block(b, 0, 0, -w0, 0.5, h0 + 0.1, w0, CHEESE);
  // blue wax at the back and at the bottom, with a white line
  const rind = (m, back, y, color) => extrude(b, [...(back ? [] : [[-m, -w0 - m], [-m, w0 + m]]), [l - 2 - back, w1 + m], ...[0.9, 0.5, 0, -0.5, -0.9].map((z) => [l + 3.6 * (1 - z * z) + m, z * w1]), [l - 2 - back, -w1 - m]], { axis: 'y', from: 0, to: y, color });
  rind(0.7, 0.1, h1 + 0.9, BLUE); rind(0.35, 0.9, h1 + 0.6, WHITE); rind(0.6, 0, 1.7, BLUE); rind(0.3, 0, 2.3, WHITE);
}

export default {
  id: 'huettenberg',
  name: { de: 'Käse-Ecke', en: 'Cheese Corner' }, hello: { de: 'ALLES KÄSE!', en: 'BIG CHEESE!' }, colors: [BLUE, WHITE],
  look: { out: '#1c86d6', wood: '#efc88e', area: '#e8693a' },
  mood: { like: 'day' }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 25, 32), h: pick(13.5, 14.5, 17) }),

  // Hills, fields, cows and a village with half-timbered houses
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc063'); for (let i = 0; i < 26; i++) put(ground, { at: [rnd(-400, 460), 0, rnd(-420, 330)], turn: rnd(0, 3) }, (b) => field(b, 0, 0, rnd(50, 110), rnd(24, 50), ['#99ca6e', '#7cba5a', '#e6cf72'][i % 3]));
    for (const x of [250, -60, -250]) hill(land, x, -300, { rx: 150, h: 30, color: '#5f9f50' });
    copies(land, [-150, -122, -94, -64, -30, 4, 172, 200].map((x, i) => ({ at: [x, 0, -112 - i % 3 * 6], turn: i % 4 * 0.2 - 0.3, scale: 1 + i % 3 * 0.12 })), (b) => gabled(b, { w: 13, h: 10, d: 16, top: 8, wall: CREAM, roof: ROOF, beams: TIMBER }));
    copies(land, [[-96, 48], [-84, 62], [-70, 50], [-50, 84], [70, 66], [84, 52]].map(([x, z], i) => ({ at: [x, 0, z], turn: i * 1.7, scale: 2.8 })), (b) => { beast(b, { color: WHITE, dark: OAK, fat: 0.5, neck: [0.45, 0.25], tail: [-0.15, -0.6] }); b.ball(0.45, { color: OAK, at: [0, 1.36, 0.1] }, 8, 6); });
    spread(rnd, 46, [-190, -210, 280, 170], (x, z) => free(x, z, 30) && !(z > 36 && z < 92 && x < 100) && !(z > -160 && z < -70), (x, z) => tree(land, x, z, rnd(1.5, 2.4), ['#4f9a48', '#63ad52']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(34, 43, 52), w1 = pick(23, 27, 31), h1 = pick(20, 29, 39), zb = w1 + 11, x = x1 - 3;
    // a checked cloth and a board of wood
    for (let i = 0; i < 15; i++) for (let k = -7; k < 7; k++) field(ground, i * 9 - 62, k * 8.5, i * 9 - 53, k * 8.5 + 8.5, i + k & 1 ? '#3f7cd6' : '#f2f7ff');
    field(ground, -46, -zb, x1 + 12, zb, '#c98f56');
    for (let z = -zb; z < zb; z += 8) field(ground, -46, z, x1 + 12, z + 0.5, OAK);
    field(ground, -170, -7, -36, 7, '#dfd0ac');
    put([shell, lamp], { at: [-37, 0, 0] }, (q) => wedge(q, x1 + 37, pick(15, 15.5, 16), w1, pick(10, 12, 14), h1));
    // toothpicks with flags on the highest edge
    for (const z of pick([0], [-13, 13], [-20, 0, 20])) { tube(shell, [[x, h1 - 1, z], [x, h1 + 7, z]], 0.4, RAY, { tip: 1 }); flagpole(shell, x, z, { y: h1, h: 7, w: 7, d: 4, colors: [BLUE, WHITE] }); }
    if (size > 2) {
      put([shell, lamp], { at: [-24, 0, 34], turn: 0.08, scale: 0.34 }, (q) => wedge(q, 78, 8, 21, 9, 36));
      // the knife, and grapes
      put(shell, { at: [4, 20, -12], turn: 0.3, rot: [0, 0, 0.2] }, (b) => { extrude(b, [[-6, 0], [5, 0], [5, 9], [1, 16], [-3, 16]], { to: 0.9, color: '#8298b4' }); tube(b, [[0, 15, 0], [0, 17, 0], [0, 24, 0]], [1, 2, 1.7], [WHITE, TIMBER]); });
      for (const [a, y, z] of [[0, 2, 0], [4, 2, 1], [8, 2, 0], [2, 2, -3.6], [6, 2, -3.6], [11, 2, -3], [2, 5, -1], [6, 5, -1.4], [9.6, 5, -1.6], [4.6, 8, -1.6]]) shell.ball(2.3, { color: a % 4 ? '#7a3f9a' : '#9455b8', at: [a + 24, y, z + 39] }, 12, 8);
      tube(shell, [[28.6, 9, 37.4], [29, 12, 37], [32, 14, 36]], 0.4, '#3f8f4a');
    }
    // the farm gate in the tip: half-timbered, with a gable roof
    const a = pick(8, 9, 10.5), h = pick(7.5, 9, 10.5), d = a * 0.68;
    put([shell, lamp], { at: [-37, 0, 0], turn: -PI / 2 }, ([b, g]) => {
      arcade(b, [[-a, 0], [a, 0]], { n: 1, h, depth: 5, pier: 0.34, color: CREAM, edge: TIMBER, pane: [g, '#ffdc8a'] }); gableRoof(b, [-a, -3, a, 5], { y: h, h: a * 0.75, axis: 'z', color: ROOF, ends: CREAM, rim: DARK, over: 0.9 });
      for (const s of [-1, 1]) {
        timber(b, s > 0 ? [[d, 5.1], [a, 5.1]] : [[-a, 5.1], [-d, 5.1]], { n: 1, h: h * 0.5, color: TIMBER, t: 0.55 }); beam(b, [s * d, h * 0.5, 5.1], [s * a * 0.3, h, 5.1], 0.5, TIMBER);
      }
      block(b, -a, h - 0.3, 4.9, a, h + 0.3, 5.4, TIMBER);
    });
    sign({ at: [-42.7, h + 1.9, 0], w: a * 1.25, h: a * 0.24, back: BLUE });
  },

  landmark: {
    name: { de: 'Hüttenberger Hoftor', en: 'Hüttenberg Farm Gate' }, at: [97, -126], turn: -0.35,
    build({ land }) { // it looks to +z. A large gate for the carts, a small door beside it, and over both a roof of tiles
      const box = (x, y, z, w, h, d, c) => block(land, x, y, z, x + w, y + h, z + d, c);
      box(-24, 0, -1, 47, 29.9, 1, DARK); box(9, 0.6, 0, 8, 13.4, 0.9, OAK); box(9, 14, 0, 8, 2, 2, TIMBER);
      for (let i = 0; i < 4; i++) box(9.6 + i * 2, 16, 0, 1.2, 9, 1, CREAM);
      for (const s of [-1, 1]) { // the leaves with their rays
        const x = s * 12 - 6; box(s > 0 ? -5.7 : x, 0.6, 0, 11.7, 24.4, 0.9, OAK); beam(land, [x, 19, 1.6], [x - s * 6, 25.4, 1.6], 1.5, TIMBER);
        for (let i = 0; i < 6; i++) { const q = i / 5 * PI / 2; beam(land, [x, 7, 1], [x - s * Math.cos(q) * 11, 7 + Math.sin(q) * 17, 1], 0.9, RAY); }
      }
      box(-18, 6, 0.9, 24, 1.6, 0.7, DARK);
      for (const x of [-19.7, 7.7, 18.7]) { box(x - 1.7, 0, -2, 3.4, 30, 4.4, TIMBER); for (let y = 4; y < 25; y += 5) { spot(land, x, y, 1.35, 2.45, y % 2 ? RED : '#3f8f4a', 10); spot(land, x, y, 0.6, 2.5, GOLD, 8); } }
      box(-23, 25, -2, 45, 3, 4.8, TIMBER); box(-22, 28, -1.6, 43, 3.2, 3.8, CREAM); for (let i = 0; i < 20; i++) beam(land, [i * 2 - 20, i % 2 ? 31 : 28, 2.3], [i * 2 - 18, i % 2 ? 28 : 31, 2.3], 0.6, TIMBER);
      for (let i = 0; i < 15; i++) spot(land, i * 3 - 21, 26.5, 0.85, 2.85, [RED, GOLD, WHITE][i % 3], 8);
      box(-24, 31, -3, 47, 1.4, 6.6, TIMBER); gableRoof(land, [-24, -7, 23, 8], { y: 33, h: 10, over: 2, color: ROOF, ends: CREAM, rim: DARK });
      for (const s of [-1, 1]) put(land, { at: [s * 35.5, 0, -10], turn: s * -0.25 }, () => gabled(land, { w: 20, h: 13, d: 24, top: 9, wall: CREAM, roof: ROOF, beams: TIMBER }));
    },
  },

  // Steps of cheese, seats in blue and white checks. In the corners lie round cheeses in wax with a slice cut out, and a mouse sits on them
  stands({ tier, pick, size, ribbon, solid, along, niche, front }) {
    const all = size > 1 ? 'all' : sides, rows = pick(4, 6, 6), o = { color: [CHEESE, '#f7c030'], edge: AMBER, corner: false, paint: (u, row) => (Math.floor((u + 40) / 2) + (row >> 1) & 1 ? BLUE : WHITE) };
    for (let k = 0; k < 3; k++) along(k, 1.7, (u, side, at, turn, i) => put(solid, { at, turn }, () => spot(solid, 0, 0, 0.13 + i * 7 % 4 * 0.035, 0.06, DEEP, 8)), { sides: all, y: 0.3 + k * 0.58 });
    const low = tier({ rows, run: 1, rise: 0.58, sides: all, ...o });
    niche(solid, (b, q) => { // they show their blue wax and the slice that is missing
      const g = 0.45, t = pick(2, 2.5, 2.9), n = pick(1, 2, 2); for (let k = 0; k < n; k++) {
        const r = pick(2.5, 3.9, 5) - k * 0.8, arc = { seg: 24, from: PI / 2 + g, to: PI * 2.5 - g };
        put(b, { at: [0, k * t, 0], turn: q * 0.5 }, () => {
          loft(b, [[0, r, r, BLUE], [t * 0.4, r, r, WHITE], [t * 0.6, r, r, BLUE], [t, r, r, BLUE], [t, 0, 0]], arc);
          for (const s of [-1, 1]) { const e = [Math.sin(g) * r * s, Math.cos(g) * r]; onWall(b, s > 0 ? [[0, 0], e] : [e, [0, 0]], () => { block(b, 0, 0.03, -0.1, r - 0.03, t - 0.03, 0, CHEESE); for (const [u, v, w] of [[0.3, 0.6, 0.18], [0.55, 0.3, 0.13], [0.75, 0.66, 0.16]]) spot(b, u * r, v * t, w * t, 0.03, DEEP); }); }
        });
      }
      mouse(b, [0, n * t + 0.9, 0], pick(0.8, 1.1, 1.4));
    });
    if (size < 3) return;
    tier({ at: low.d + 0.7, rows: 5, y: low.y + 2.8, rise: 0.72, sides, ...o, float: 1 }); front(low.d + 0.55, low.y + 1.5, low.y + 3.3, CHEESE, { sides }); ribbon(low.d + 0.5, low.y + 1.5, 0.45, [BLUE, WHITE], { sides, len: 1.5 });
  },

  // The hall is hollow cheese: holes in the walls, and the roof climbs to the far end like the wedge outside. Timber frame with white fields
  room(r) {
    const { pick, X, Z, H, beams, lamps } = r, rise = pick(3, 5, 8), c = pick(6, 8, 11), low = pick(1.3, 5.2, 5.2), high = low + pick(6.6, 7.2, 8.6), up = (x) => H + rise * (x + 45) / (X + 45) - 0.3;
    r.plain({ color: CHEESE }); r.band(0.8, 1.6, BLUE);
    for (const s of ['far', ...sides]) r.on(s, ([b, g], l) => { for (let i = 0; i * 5.5 < l - 3; i++) for (let k = 0; k < 5; k++) {
      const q = 0.7 + (i * 5 + k * 3) % 4 * 0.35, x = 3 + i * 5.5 + k % 2 * 2.4, y = 4 + k * 4.2 + i % 3 * 0.7, lit = (i + k) % 3; if (y + q > (s === 'far' ? up(X) : H) - 1 || (s === 'far' && Math.abs(x - Z) < Z - c + 2 && y < high + 2)) continue;
      spot(b, x, y, q, 0.06, DEEP); spot(lit ? b : g, x + q * 0.12, y - q * 0.12, q * 0.82, 0.1, lit ? AMBER : LIT);
    } }, [r.walls, r.glow]);
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: high, frame: TIMBER, out: 0.3 });
    r.shell((u) => rise * u, { nz: 1, color: CREAM, end: CHEESE });
    const zs = list(7, (i) => (i / 3 - 1) * (Z - 0.4));
    for (let x = X - 0.5, i = 0; x > -30; x -= 7, i++) {
      beams.box(0.7, 0.8, Z * 2, { color: TIMBER, at: [x, up(x) - 0.1, 0] });
      for (let k = 0; k < 6; k++) { const m = (i + k) % 2; if (k % 5 && k !== 2 && k !== 3) lamps.ball(1, { color: '#fff3c0', at: [x - 3.5, up(x - 3.5), (zs[k] + zs[k + 1]) / 2], scale: [1.7, 0.25, 1.7] }, 10, 4); else beam(beams, [x, up(x), zs[k + m]], [x - 7, up(x - 7), zs[k + 1 - m]], 0.4, TIMBER); }
    }
    for (const z of zs) beam(beams, [-40, up(-40), z], [X - 0.1, up(X), z], 0.55, TIMBER);
  },

  // Cows and children play handball on a meadow. Behind them stand mountains of cheese, and in the middle the gate
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3a9be8', '#dcf4ff'); for (const x of [120, 400, 680, 900]) { disk(WHITE, x, 34, 20); disk(WHITE, x, 42, 46, 12); }
    for (const [m, y, a] of [[40, 90, 110], [290, 70, 140], [710, 110, 110], [960, 60, 140]]) { poly(CHEESE, [[m - a, 220], [m, y], [m + a, 220]]); poly(AMBER, [[m, y], [m + a, 220], [m + 24, 220]]); poly(WHITE, [[m - 26, y + 32], [m, y - 2], [m + 26, y + 32], [m, y + 22]]); for (const [u, v, q] of [[-36, 74, 11], [-8, 52, 8], [-16, 100, 9], [30, 84, 9]]) disk(DEEP, m + u, y + v, q); }
    disk('#63ad52', 200, 232, 480, 50); disk('#7cc05c', 760, 250, 620, 62);
    // the gate
    box(TIMBER, 424, 76, 176, 126); box(OAK, 434, 94, 104, 108); box(OAK, 552, 130, 40, 72); box(CREAM, 552, 94, 40, 28); poly(ROOF, [[404, 80], [440, 34], [584, 34], [620, 80]]); box(DARK, 484, 94, 4, 108);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i / 4 * PI / 2; poly(RAY, [[486 + s * 48, 188], [486 + s * (48 - Math.cos(a) * 42), 188 - Math.sin(a) * 86]], 5); } for (let i = 0; i < 12; i++) disk([RED, GOLD, WHITE][i % 3], 432 + i * 14.5, 86, 5);
    for (const [X, Y, s] of [[110, 190, 1.15], [930, 196, 1], [300, 206, 0.8]]) { for (const q of [-34, -22, 20, 32]) box(DARK, X + q * s, Y, 7 * s, 40 * s); for (const [c, x, y, p, q = p] of [[WHITE, 0, 0, 46, 23], [OAK, -14, -6, 15, 12], [OAK, 20, 4, 11, 9], [WHITE, 52, -22, 17, 15], [PINK, 64, -15, 11, 9], [INK, 54, -27, 3], [OAK, 38, -32, 9, 5]]) disk(c, X + x * s, Y + y * s, p * s, q * s); }
    for (const [x, shirt, skin, hair, up] of [[210, BLUE, '#f2c096', TIMBER, 1], [390, WHITE, '#8a5636', INK, -1], [660, BLUE, '#c98a5c', INK, 1], [800, WHITE, '#f6cda4', '#e8b04a', -1]]) {
      disk(hair, x, 171, 19); disk(skin, x, 175, 16); for (const s of [-1, 1]) { poly(skin, [[x + s * 8, 224], [x + s * 13, 246]], 8); poly(skin, [[x + s * 13, 198], [x + s * 28, s === up ? 172 : 214]], 8); disk(INK, x + s * 6, 174, 2.4, 3.2); } box(shirt, x - 15, 190, 30, 30); box(RED, x - 15, 220, 30, 13); poly(INK, [[x - 5, 182], [x, 184], [x + 5, 182]], 2);
    }
    disk(RED, 732, 150, 12);
  },
};
