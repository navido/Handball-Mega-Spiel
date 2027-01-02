// Wilhelmshaven: Willis Kran-Hafen. The stadium is a pile of colourful containers, and Willi's yellow crane is just putting the last one on top.
// That last container hangs over the door and carries the name. A turning crane on a small pile, then a crane on four legs over the hall, then both.
// Inside the walls are containers too, two of them stand on end beside the goal, and fans sit in them.
import { beam, blob, block, boat, brush, copies, disc, field, flagpole, gabled, onWall, path, post, put, quad, road, spread, tree } from '../kit/parts.js';

const PI = Math.PI, WEST = -PI / 2, YELLOW = '#ffc91f', BLACK = '#2b2b33', WHITE = '#ffffff', NAVY = '#24407a', SKIN = '#f2bd94', LIT = '#ffe08a', SEA = '#3a86b8', QUAY = '#b4b6b4', STEEL = '#41698c', DEEP = '#27455c', BRICK = '#a8523e', STONE = '#b9ab94', ROOF = '#8a3a30', RED = '#c23a2c', COAT = '#ffb000', HAT = '#2fa05a', HAIR = '#8a4a24';
const CRATES = [['#e2452f', '#97281e'], ['#2a7fd0', '#184c88'], ['#2fa05a', '#1b6238'], [YELLOW, '#b07c10'], ['#f07c28', '#a04a12']];
const hoop = (i) => (i % 2 ? BLACK : YELLOW);

// Moves and turns what fn builds
const set = (b, x, y, z, turn, scale, fn) => put(b, { at: [x, y, z], turn, scale }, fn);
// Corrugated metal on a wall: n folds
const ribs = (b, x0, x1, y0, y1, n, color, z = 0.04, d = 0.34) => { for (let i = 0, w = (x1 - x0) / n; i < n; i++) { const x = x0 + i * w, m = x + w / 2, e = x + w; quad(b, [x, y0, z], [m, y0, z + d], [m, y1, z + d], [x, y1, z], color); quad(b, [m, y0, z + d], [e, y0, z], [e, y1, z], [m, y1, z + d], color); } };
// A container at x, y, z, l long, h high, w wide. Its doors are at +x, before it is turned
const crate = (to, px, py, pz, turn, l, h, w, k) => set(to, px, py, pz, turn, 1, (b) => {
  const [c, dark] = CRATES[k % 5], x = l / 2, z = w / 2, t = 0.45;
  block(b, -x, 0, -z, x, h, z, dark); quad(b, [t - x, h + 0.04, z - t], [x - t, h + 0.04, z - t], [x - t, h + 0.04, t - z], [t - x, h + 0.04, t - z], c);
  for (const s of [-1, 1]) set(b, 0, 0, s * z, s > 0 ? 0 : PI, 1, (q) => ribs(q, t - x, x - t, t, h - t, Math.round(l / 1.5), c));
  set(b, -x, 0, 0, WEST, 1, (q) => ribs(q, t - z, z - t, t, h - t, 4, c));
  block(b, x, t, t - z, x + 0.15, h - t, z - t, c); for (const u of [-0.6, -0.25, 0.25, 0.6]) block(b, x + 0.1, 0.2, z * u - 0.1, x + 0.3, h - 0.2, z * u + 0.1, WHITE);
});
// A bar in yellow and black, from p up to the height y
const striped = (b, x, y0, z, y1, r, step = 1.6) => { for (let i = 0, n = Math.round((y1 - y0) / step), h = (y1 - y0) / n; i < n; i++) block(b, x - r, y0 + i * h, z - r, x + r, y0 + (i + 1) * h, z + r, hoop(i)); };
// An arm of steel from p to q: two or four bars with a zigzag between them
const truss = (b, p, q, h, w, n) => { const at = (t, v, s) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + v * h, p[2] + (q[2] - p[2]) * t + s * w]; for (const s of [-1, 1]) { for (const v of [0, 1]) beam(b, at(0, v, s), at(1, v, s), 0.95, YELLOW); path(b, Array.from({ length: n + 1 }, (_, i) => at(i / n, i % 2, s)), 0.5, YELLOW); } };
// Willi in the cab of the crane: a young crane driver in a yellow raincoat and a green woolly hat, looks to +z
const willi = (b) => {
  block(b, -2.6, -0.5, -2.4, 2.6, 2.4, 2.4, YELLOW); block(b, -2.7, 1.3, -2.5, 2.7, 2.1, 2.5, BLACK);
  blob(b, [0, 2.8, 0], [1.9, 2, 1.4], COAT, { seg: 12, rows: 8 }); blob(b, [0, 5.6, 0], 1.7, SKIN, { seg: 14, rows: 10 }); blob(b, [0, 5.3, -0.4], [1.9, 1.9, 1.6], HAIR, { seg: 14, rows: 8 });
  path(b, [[-0.6, 5, 1.6], [0, 4.75, 1.65], [0.6, 5, 1.6]], 0.2, RED); for (const s of [-1, 1]) b.ball(0.25, { color: BLACK, at: [s * 0.6, 6.05, 1.5] }, 7, 5);
  path(b, [[1.3, 3.5, 0], [3.2, 4.6, 0.4], [3.5, 6.6, 0.6]], 1, COAT); b.ball(0.65, { color: SKIN, at: [3.5, 7, 0.6] }, 8, 6);
  blob(b, [0, 6.5, -0.1], [1.9, 1.8, 1.9], HAT, { seg: 14, rows: 8, low: 6.4 }); post(b, 0, 6.3, -0.1, 2.05, 0.7, WHITE, 2.05, 14); b.ball(0.7, { color: WHITE, at: [0, 8.5, -0.1] }, 8, 6);
};
// A hook on ropes
const hook = (b, y0, y1, s) => { for (const q of [-1, 1]) beam(b, [q * s * 0.5, y0 + s * 2, 0], [q * s * 0.5, y1, 0], s * 0.16, BLACK); block(b, -s, y0 + s, -s * 0.5, s, y0 + s * 2.2, s * 0.5, YELLOW); path(b, [[0, 1], [0, 0.4], [0.45, 0], [0, -0.45], [-0.45, -0.1]].map(([x, y]) => [x * s, y0 + y * s, 0]), s * 0.3, BLACK); };
// The turning crane: its arm goes out to +z, r metres far and up to the height top
const turning = (b, foot, r, top) => {
  striped(b, 0, 0, 0, foot, 1.7); post(b, 0, foot, 0, 3, 0.9, BLACK, 3, 14); block(b, -2.6, foot + 0.9, -5.6, 2.6, foot + 5, 2, YELLOW); block(b, -2.9, foot + 1, -7.6, 2.9, foot + 4.4, -5, BLACK);
  truss(b, [0, foot + 3, 1], [0, top - 1.6, r], 1.6, 1.3, 10); const peak = [0, top + 2, -2]; for (const s of [-1, 1]) { beam(b, [s * 2, foot + 5, -1], peak, 0.8, YELLOW); beam(b, peak, [s * 1.3, top, r], 0.24, BLACK); }
};

export default {
  id: 'wilhelmshaven',
  name: { de: 'Willis Kran-Hafen', en: 'Willi’s Crane Yard' }, hello: { de: 'HIEV OP!', en: 'HEAVE HO!' }, colors: [YELLOW, BLACK],
  look: { out: '#2f6c94', wood: '#efc88e', area: '#e2663f' },
  mood: { like: 'grey', weather: null, top: '#4f7fb0', low: '#cfdde6', mist: ['#ccd6de', 0.004, 7, 0.0007] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(13.5, 16, 20) }),

  // The trade harbour: a basin with a container ship in front, green land behind a dyke, houses of brick and the sea
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86b766'); for (let i = 0; i < 14; i++) disc(ground, rnd(-400, 400), rnd(-280, 330), rnd(24, 80), 15, '#94c273');
    field(ground, -720, -720, 720, -300, SEA); road(ground, [[-190, -150], [34, -179], [186, -141], [420, -110]], 10, '#8a8e94'); for (const [m, c] of [[9, QUAY], [0, SEA]]) { road(ground, [[150, -420], [110, -160], [112, -50], [230, 30], [420, 60]], 78 + m, c); field(ground, -150 - m, 56 - m, 150 + m, 106 + m, c); }
    field(ground, -62, -52, 66, 48, QUAY); road(ground, [[-170, 0], [-40, 0]], 15, '#d8cdb0');
    // the ship with its load, and a tug
    set(land, 70, 0, 80, 0, 0.85, (b) => {
      blob(b, [0, 1, 0], [38, 4.5, 8], NAVY, { e: 4, seg: 20, rows: 8, low: -0.5 });
      for (let i = 0; i < 12; i++) crate(b, (i >> 1) * 9.6 - 20, 5, i % 2 * 6 - 3, 0, 9, 3.4 + i * 5 % 3, 5.6, i * 3 + (i >> 2));
      block(b, -35, 4, -6, -28, 14, 6, WHITE); block(b, -36, 11, -7, -27, 12.5, 7, DEEP); post(b, -32, 14, 0, 1.5, 3.4, YELLOW);
    });
    set(land, -62, 0, 72, 0.5, 1, (b) => { blob(b, [0, 0.6, 0], [10, 3, 4.4], RED, { e: 3, seg: 16, rows: 8, low: -0.5 }); block(b, -4, 3, -2.4, 3, 6.4, 2.4, WHITE); block(b, -2, 6.4, -2, 2.6, 9, 2, YELLOW); post(b, -4.6, 3, 0, 1, 7, BLACK); });
    copies(land, Array.from({ length: 15 }, (_, i) => ({ at: [i * 13 - 190, 0, -126 - i % 3 * 3] })), (b) => gabled(b, { w: 11, h: 8, d: 11, top: 6, wall: '#b8654c', roof: ROOF, panes: WHITE }));
    spread(rnd, 46, [-190, -210, 280, 180], (x, z) => free(x, z, 22) && !(z > 30 && z < 126) && !(x > 20 && z < 60), (x, z) => tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#5fa552']));
  },

  house({ shell, lamp, pick, size, sign, rnd }) {
    const x1 = pick(35, 42, 46), Z = pick(25, 30, 35), S = pick(5.2, 5.6, 5.8), W = 5.6; let k = 1;
    for (let i = 0; i <= size; i++) { // the layers of the pile
      const q = i * pick(6, 6, 5.8), x0 = q - 37, e = x1 - q * 0.6, z = Z - q, y = i * S;
      block(shell, x0 + 1.5, y, 1.5 - z, e - 1.5, y + S - 0.2, z - 1.5, '#4c525c');
      for (const wall of [[[x0, z], [e, z]], [[e, -z], [x0, -z]], [[e, z - W], [e, W - z]], [[x0, W - z], [x0, i ? 0 : -8.6]], [[x0, i ? 0 : 8.6], [x0, z - W]]]) onWall(shell, wall, (b, len) => {
        const n = Math.max(1, Math.round(len / 13)), l = len / n;
        for (let j = 0; j < n; j++, k++) {
          if (k % 3 || l < 9) crate(b, (j + 0.5) * l, y, -W / 2, 0, l - 0.25, S - 0.06, W - 0.1, k * 3 + i);
          else for (const s of [-1, 1]) crate(b, (j + 0.5 + s * 0.25) * l, y, rnd(0.1, 1) - W / 2, WEST, W - 0.1, S - 0.06, l / 2 - 0.25, k * 3 + i + s + 1);
        }
      });
      if (i === size) for (let u = x0 + 6, j = 0; u < e - 10; u += 11.5) for (let v = 6 - z; v < z - 6; v += W, j++) crate(shell, u + 5.5, rnd() > 0.6 && Math.abs(v + 3) > 6 ? y + S - 0.1 : y + 0.1, v + W / 2, 0, 11, S, W - 0.2, j * 3 + (j >> 2));
    }
    // the door: an open container
    const h = pick(9, 10, 11.5), [c, dark] = CRATES[1];
    for (const s of [-1, 1]) { block(shell, -41, 0, s * 7.9 - 0.7, -35, h, s * 7.9 + 0.7, dark); striped(shell, -41, 0, s * 7.9, h + 0.05, 0.85, 1.3); set(shell, -43.6, h / 2, s * 10.6, s * 0.5, 1, (b) => b.box(6, h - 1, 0.4, { color: c, at: [0, 0, 0] })); }
    block(shell, -41, h, -8.7, -35, h + 1.5, 8.7, dark); for (let i = 0; i < 11; i++) block(shell, -42, h + 0.1, i * 1.6 - 8.8, -40.9, h + 1.6, i * 1.6 - 7.2, hoop(i)); block(lamp, -37.4, 0, -7.2, -37, h, 7.2, LIT);

    // the last container with the name, on the hook
    const low = h + pick(3.4, 4, 5), ch = pick(4.6, 5.4, 6.4), cl = pick(15, 17, 21), roof = low + ch, T = pick(27, 30, 33);
    crate(shell, -44, low, 0, WEST, cl, ch, 5.4, 0); sign({ at: [-47.2, low + ch / 2, 0], w: cl * 0.86, h: ch * 0.62, back: WHITE, ink: '#1b2440' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) beam(shell, [-44 + q * 2.4, roof, s * cl * 0.44], [-44, roof + 3, 0], 0.3, BLACK); set(shell, -44, roof + 2.4, 0, WEST, 1, (b) => hook(b, 0.6, T - roof - 2.4, 1.2));

    if (size < 2) { set(shell, -10.6, S * 2 + 8, 4.8, WEST, 1, willi); return set(shell, -9, S * 2 + 0.2, 0, WEST, 1, (b) => turning(b, 6, 35, T - S * 2)); }
    // the crane on four legs
    const zl = Z + 3.4, xa = -24, xe = x1 - 8, r = pick(0, 1.3, 1.6);
    for (const x of [xa, xe]) {
      for (const s of [-1, 1]) {
        const z = s * zl; block(shell, x - 6, 1.6, z - 1.5, x + 6, 3.4, z + 1.5, YELLOW); for (const u of [-4.4, -1.5, 1.5, 4.4]) shell.ball(1.7, { color: BLACK, at: [x + u, 1.5, z] }, 10, 7);
        striped(shell, x, 3.4, z, 13, r, 1.9); block(shell, x - r, 13, z - r, x + r, T, z + r, YELLOW); beam(shell, [x, T - 8, z], [x, T, z - s * 8], 1, YELLOW);
      }
      block(shell, x - r, T - 0.4, -zl - r, x + r, T + 2.4, zl + r, YELLOW);
    }
    truss(shell, [xe + 6, T, 0], [-49, T, 0], 2.8, 4.4, 24); block(shell, -46, T - 0.9, -5, -42, T - 0.1, 5, BLACK);
    const peak = [xa + 2, pick(0, 36, 40.5), 0]; for (const s of [-1, 1]) { for (const x of [-4, 6]) beam(shell, [xa + x, T + 2.6, s * 4.4], peak, 1, YELLOW); for (const x of [-48, xe]) beam(shell, peak, [x, T + 2.8, s * 4.4], 0.35, BLACK); }
    flagpole(shell, peak[0], 0, { y: peak[1] - 3, h: 4, w: 6, d: 3, colors: [YELLOW, BLACK] });
    set(shell, -33, T - 8, 8, -1.2, pick(0, 1, 1.25), willi); block(shell, -34, T - 7, 4, -32, T, 6.4, BLACK);
    if (size > 2) set(shell, 53, 0, 15, 0, 1, (b) => { turning(b, 16, 23, 40); crate(b, 0, 25, 23, PI / 2, 9, 4.4, 4.4, 2); beam(b, [0, 29, 23], [0, 39, 23], 0.4, BLACK); });
  },

  landmark: {
    name: { de: 'Kaiser-Wilhelm-Brücke', en: 'Emperor William Bridge' }, at: [110, -160], turn: -0.25, scale: 1.1,
    build({ land }) { // the swing bridge, half open for a ship
      for (const s of [-1, 1]) {
        block(land, s * 62 - 8, -0.5, -8, s * 62 + 8, 8.6, 8, BRICK); block(land, s * 62 - 8.5, 8.6, -8.5, s * 62 + 8.5, 9.6, 8.5, QUAY);
        post(land, s * 27, -0.5, 0, 8, 5.5, STONE, 7, 20); post(land, s * 27, 5, 0, 5.5, 3, DEEP, 5.5, 16);
        set(land, s * 27, 0, 0, s > 0 ? -0.85 : 0, 1, (b) => {
          block(b, -26.5, 8, -4.6, 26.5, 9.6, 4.6, DEEP); const up = (i) => 12.5 + 25 * (1 - Math.abs(i) / 6) ** 1.8;
          for (const z of [-4.6, 4.6]) {
            for (let i = -6; i <= 6; i++) { const x = i * 4.4; if (i) beam(b, [x, 9, z], [x, up(i), z], 0.6, STEEL); if (i < 6) { beam(b, [x, up(i), z], [x + 4.4, up(i + 1), z], 1.2, STEEL); beam(b, i < 0 ? [x, 9.4, z] : [x, up(i), z], i < 0 ? [x + 4.4, up(i + 1), z] : [x + 4.4, 9.4, z], 0.5, STEEL); } }
            block(b, -1.6, 8, z - 1.2, 1.6, 30, z + 1.2, STEEL); block(b, -1.2, 30, z - 1, 1.2, 41, z + 1, STEEL); post(b, 0, 41, z, 1.7, 4, DEEP, 0.1, 6);
          }
          for (const y of [22, 30, 38]) block(b, -1, y, -4, 1, y + 1.5, 4, DEEP); 
        });
      }
      set(land, 5, 0, 22, WEST, 2, (b) => boat(b, 0, 0, 1.2, NAVY, WHITE));
    },
  },

  // Seats in yellow and black hoops, like the shirt. In the corners stand two containers on end, full of fans
  stands({ tier, pick, size, front, solid, glow, niche }) {
    const sides = ['left', 'right'], rows = pick(4, 6, 6), o = { rise: 0.58, run: 1, color: ['#8d99a6', '#a2adb8'], paint: (u, row) => hoop(row), edge: YELLOW, corner: false }, all = size > 1 ? 'all' : sides;
    const low = tier({ rows, sides: all, ...o }); front(low.d, low.y, low.y + 0.9, hoop, { sides: all, len: 1.6 });
    niche([solid, glow], ([b, g], q, sit) => {
      const w = pick(2.1, 3.1, 4.1), h = pick(7.4, 10, 13.6), d = pick(2.6, 4, 5.4), [c, dark] = CRATES[q > 0 ? 0 : 1], fl = pick(0.6, 0.8, 1);
      for (const s of [-1, 1]) { block(b, s * w - 0.2, 0, -d, s * w + 0.2, h, 0, dark); set(b, s * w, 0, 0, s > 0 ? -0.75 : 0.75, 1, (k) => { const x = s * w * 0.48, e = w * 0.47; block(k, x - e, 0.3, 0, x + e, h - 0.3, 0.2, dark); ribs(k, x - e + 0.15, x + e - 0.15, 0.5, h - 0.5, 3, c, 0.22); }); }
      block(b, -w, h, -d, w, h + 0.4, 0.2, dark); for (let i = 0; i < 6; i++) block(b, (i / 3 - 1) * w, h - 0.5, 0.05, ((i + 1) / 3 - 1) * w, h + 0.5, 0.35, hoop(i)); block(g, -w, 0, -d, w, h, 0.1 - d, '#ffe9a8');
      for (let y = fl; y < h - 2; y += pick(3.1, 3.1, 3.2)) { block(b, -w, y - 0.4, -d, w, y, -0.2, dark); for (let x = 0.55 - w + 0.1; x < w - 0.5; x += 0.95) sit(x, y, -0.9); }
    });
    if (size < 3) return;
    tier({ at: low.d + 0.9, rows: 4, y: low.y + 2.9, sides, ...o, rise: 0.72, float: 1 }); front(low.d + 0.68, low.y + 2, low.y + 3.3, hoop, { sides, len: 1.8 });
  },

  // Walls of containers, and under the roof the cranes of the hall with their hooks
  room(r) {
    const { pick, X, Z, H, beams } = r, low = pick(1.3, 5.3, 5.3), m = pick(5.5, 8, 11), n = pick(3, 3, 4), h = H / n;
    r.plain({ color: '#3b4250' });
    for (const s of ['far', 'left', 'right']) r.on(s, (b, l) => { const k = Math.round(l / 9), w = l / k; for (let y = 0; y < n; y++) for (let i = 0; i < k; i++) ribs(b, i * w + 0.15, (i + 1) * w - 0.15, y * h + 0.15, (y + 1) * h - 0.15, 5, CRATES[(i * 3 + y * 7 + (i >> 2)) % 5][0]); });
    r.mural({ from: m, to: 2 * Z - m, y0: low, y1: low + pick(6.8, 7.4, 9.4), frame: YELLOW, out: 0.7 });
    r.ceiling('#c3d0da');
    const gap = pick(13, 12, 11); for (let x = -26, i = 0; x < X - 4; x += gap, i++) {
      for (let j = 0, l = Z / 3; j < 6; j++) block(beams, x + 0.7, H - 0.3, j * l - Z + 0.2, x + gap - 0.7, H - 0.1, (j + 1) * l - Z - 0.2, CRATES[(i * 3 + j) % 5][0]);
      for (let j = 0, l = Z * 2 / 14; j < 14; j++) block(beams, x - 0.6, H - 1.6, j * l - Z, x + 0.6, H - 0.4, (j + 1) * l - Z, j > 1 && j < 12 ? YELLOW : hoop(j));
      const z = (i % 3 - 1) * Z * 0.4; block(beams, x - 1, H - 1.9, z - 1.2, x + 1, H - 1.5, z + 1.2, BLACK); if (r.size > 1) set(beams, x, 0, z, PI / 2, 1, (b) => hook(b, 12.2, H - 1.7, 0.6));
      r.strips({ rows: pick([-8, 0, 8], [-15, -5, 5, 15], [-20, -10, 0, 10, 20]), from: x + 4, step: 99, l: 4, w: 1, y: H - 0.5, color: '#fffbe8' });
    }
  },

  // The harbour with the bridge, a ship, seagulls and Willi
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4fa4e4', '#e4f4fb'); for (const x of [110, 420, 640, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 40, q ? 15 : 22);
    for (let i = 0; i < 9; i++) { const x = 330 + i * 46; box(BRICK, x, 138, 40, 40); poly(ROOF, [[x, 138], [x + 20, 118], [x + 40, 138]]); }
    box(SEA, 0, 172, w, 90); for (let i = 0; i < 9; i++) box('#8cc4e0', i * 90, 212 + i % 4 * 11, 60, 3);
    for (const x of [400, 624]) { box(STONE, x - 22, 164, 44, 40); const top = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => [x + i * 21 - 105, 48 + 92 * (1 - (1 - Math.abs(i / 5 - 1)) ** 1.8)]); poly(STEEL, top, 7); for (const p of top) poly(STEEL, [p, [p[0], 156]], 4); box(DEEP, x - 106, 150, 212, 12); box(STEEL, x - 8, 34, 16, 126); }
    // the crane and the ship
    for (const x of [70, 190]) box(YELLOW, x, 60, 12, 130); box(YELLOW, 30, 52, 260, 14); poly(BLACK, [[250, 66], [250, 104]], 4); box(CRATES[0][0], 222, 104, 56, 26);
    poly(NAVY, [[50, 196], [330, 196], [308, 236], [74, 236]]); for (let i = 0; i < 12; i++) box(CRATES[(i * 3 + (i >> 2)) % 5][0], 92 + (i % 6) * 32, i < 6 ? 174 : 152, 30, 20); box(WHITE, 290, 150, 28, 46);
    // Willi waves
    g.translate(-45, 0); disk(HAIR, 850, 156, 62, 58); disk(COAT, 850, 262, 78, 66); poly(COAT, [[910, 228], [958, 190], [962, 140]], 30); disk(SKIN, 962, 122, 19); disk(SKIN, 850, 142, 52); for (const q of [-20, 20]) disk(BLACK, 850 + q, 138, 6, 8); poly(RED, [[830, 160], [850, 170], [870, 160]], 6);
    disk(HAT, 850, 92, 56, 40); poly(WHITE, [[796, 106], [904, 106]], 22); disk(WHITE, 850, 46, 15);
    for (const [x, y] of [[375, 60], [557, 84], [593, 50], [745, 66]]) poly(WHITE, [[x - 22, y - 9], [x - 8, y - 11], [x, y], [x + 8, y - 11], [x + 22, y - 9]], 6);
  },
};
