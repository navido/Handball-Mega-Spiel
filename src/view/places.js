// The nine stadiums from the outside, with the land around them. Colours and murals of the inside are in halls.js.
// The camera flies in from +z and -x (see flight.js), so tall things stand at -z and +x. flip mirrors the whole country.
//
// open: no roof and no walls inside, the land stays visible during the match.
// glass: the hall is seen through the building from the outside.
// build(p) gets one Builder per material:
//   ground  painted in this order, always below everything      land, glow  scenery, lit and self-luminous
//   shell, lamp  the building, hidden once the camera is inside     glass, air  see-through panes, clouds and northern lights
import { CylinderGeometry } from 'three';
import { beam, boat, cone, dice, disc, field, fir, house, loft, palm, post, quad, tree } from './shapes.js';

const PI = Math.PI;
const cylinder = (r, h) => new CylinderGeometry(r, r, h, 14);
const FRONT = { from: -1.82, to: 1.82 }, BACK = { from: 1.82, to: 2 * PI - 1.82 }; // the side of the bowl that a match shows, and the rest
const around = (n, fn, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * PI * 2; fn(Math.cos(a), Math.sin(a), i, a); } };
const inFront = (c) => c > -0.25;

// Ring around the stands of an open stadium: gangway and outer wall.
function bowl(p, wall, floor, h = 6, spread = 0) {
  for (const [b, part] of [[p.land, FRONT], [p.shell, BACK]]) {
    loft(b, [[0, 38 + spread, 27 + spread, wall], [h, 38, 27, wall], [h, 37.2, 26.2, wall], [3.8, 37.2, 26.2, floor], [3.8, 30.6, 20.6]], { e: 8, seg: part === FRONT ? 40 : 32, ...part });
  }
}
function floodlights(p, h = 19) {
  for (const [x, z] of [[33, -29], [33, 29], [-24, -29], [-24, 29]]) {
    const s = Math.sign(z), b = x > 0 ? p.land : p.shell, l = x > 0 ? p.glow : p.lamp;
    post(b, x, 0, z, 0.55, h, '#dfe6ee', 0.35);
    b.box(6, 3.6, 0.5, { color: '#5a6678', at: [x, h + 1, z], rot: [s * 0.35, 0, 0] });
    for (let i = 0; i < 8; i++) l.box(1.1, 1.2, 0.3, { color: '#fffbe0', at: [x - 2.1 + (i % 4) * 1.4, h + 0.2 + (i >> 2) * 1.6, z - s * (0.35 - (i >> 2) * 0.55)], rot: [s * 0.35, 0, 0] });
  }
}
// Clouds as flat balls, high above the flight.
function clouds(p, seed, n = 9, color = '#ffffff') {
  const r = dice(seed);
  for (let i = 0; i < n; i++) {
    const a = r(0, PI * 2), d = r(260, 480), x = Math.cos(a) * d, z = Math.sin(a) * d, y = r(70, 135), s = r(9, 17);
    for (let q = 0; q < 4; q++) p.glow.ball(s * (q === 1 ? 1.2 : 0.8), { color, at: [x + (q - 1.5) * s * 1.1, y, z], scale: [1.3, 0.45, 1] }, 9, 6);
  }
}
// Mountain: a rough cone with a cap.
function mountain(b, x, z, r, h, rock, cap, seed = 7) {
  const rnd = dice(seed * 991), seg = 11, ring = (f) => Array.from({ length: seg }, (_, i) => { const a = i / seg * PI * 2, q = r * f * rnd(0.82, 1.18); return [x + Math.cos(a) * q, 0, z + Math.sin(a) * q]; });
  const rows = [[1, 0], [0.62, 0.34], [0.3, 0.7]].map(([f, y]) => ring(f).map((q) => [q[0], h * y * (y ? rnd(0.9, 1.1) : 1), q[2]])), top = [x, h, z];
  for (let i = 0; i < seg; i++) {
    const n = (i + 1) % seg;
    for (let k = 0; k < 2; k++) quad(b, rows[k][n], rows[k][i], rows[k + 1][i], rows[k + 1][n], rock);
    quad(b, rows[2][n], rows[2][i], top, top, cap);
  }
}
// Rows of windows on the sides of a block that the camera can see: -x, -z and +z. lit = share of bright ones.
function windows(b, x, z, w, d, y0, y1, r, lit, colors, step = 3.2, size = 1.3) {
  const pick = () => colors[Math.floor(r(0, colors.length))], h = size * 0.62, k = size / 2;
  for (let y = y0; y < y1 - 1; y += step) {
    for (const s of [-1, 1]) for (let q = x - w / 2 + 2; q <= x + w / 2 - 2; q += step) if (r() < lit) { const f = z + s * (d / 2 + 0.15); quad(b, [q - k, y - h, f], [q + k, y - h, f], [q + k, y + h, f], [q - k, y + h, f], pick()); }
    for (let q = z - d / 2 + 2; q <= z + d / 2 - 2; q += step) if (r() < lit) { const f = x - w / 2 - 0.15; quad(b, [f, y - h, q - k], [f, y - h, q + k], [f, y + h, q + k], [f, y + h, q - k], pick()); }
  }
}
const scatter = (r, n, ok, fn) => { for (let i = 0, k = 0; i < n && k < n * 20; k++) { const x = r(-190, 260), z = r(-220, 170); if (ok(x, z)) { fn(x, z, i); i++; } } };
const free = (x, z, m = 8) => Math.abs(x) > 44 + m || Math.abs(z) > 32 + m; // not on the stadium

export const PLACES = {
  // A brick hall in the harbour with a saw-tooth roof.
  germany: { sky: ['#4f9be0', '#d9ecf7'], build(p) {
    const { ground, land, glow, shell, lamp } = p, r = dice(11);
    disc(ground, 0, 0, 720, 720, '#7fae72'); field(ground, -720, -720, 720, -62, '#3f86bd'); field(ground, -720, -66, 720, -58, '#c9ccd0');
    field(ground, -130, -58, 150, 60, '#a9adb5'); field(ground, -200, 62, 220, 74, '#6d737e'); for (let x = -190; x < 210; x += 14) field(ground, x, 67.4, x + 7, 68.6, '#ffffff');
    field(ground, -92, -8, -37, 8, '#d8c6a8');
    // hall
    shell.box(74, 1.2, 52, { color: '#5d6672', at: [-1, 0.6, 0] }); shell.box(73, 13, 51, { color: '#b4553c', at: [-1, 6.5, 0] }); shell.box(74, 0.8, 52, { color: '#e8dccb', at: [-1, 13, 0] });
    for (let i = 0; i < 8; i++) {
      const x0 = -37.5 + i * 9.12, x1 = x0 + 9.12;
      quad(shell, [x0, 18, 25.5], [x1, 13.3, 25.5], [x1, 13.3, -25.5], [x0, 18, -25.5], '#54606f');
      quad(lamp, [x0, 13.3, -25.4], [x0, 13.3, 25.4], [x0, 18, 25.4], [x0, 18, -25.4], '#bfe6ff');
      for (const s of [-1, 1]) quad(shell, [x0, 13.3, s * 25.4], [x1, 13.3, s * 25.4], [x0, 18, s * 25.4], [x0, 18, s * 25.4], '#b4553c');
      for (const s of [-1, 1]) { const x = x0 + 4.5; lamp.box(4.4, 6.4, 0.2, { color: '#ffe9ae', at: [x, 6.4, s * 25.55] }); shell.box(0.35, 6.6, 0.4, { color: '#f2e7d5', at: [x, 6.4, s * 25.6] }); shell.box(4.8, 0.4, 0.5, { color: '#f2e7d5', at: [x, 7.2, s * 25.6] }); shell.box(5.2, 0.6, 0.6, { color: '#f2e7d5', at: [x, 9.8, s * 25.6] }); }
    }
    for (const z of [-16, 16]) { lamp.box(0.2, 6.4, 7, { color: '#ffe9ae', at: [-37.6, 6.6, z] }); for (const q of [-1.2, 1.2]) shell.box(0.4, 6.6, 0.4, { color: '#f2e7d5', at: [-37.7, 6.6, z + q] }); }
    shell.box(1.4, 11, 15, { color: '#e8dccb', at: [-37.8, 5.5, 0] }); lamp.box(0.3, 8, 11, { color: '#fff3cf', at: [-38.5, 4, 0] });
    post(shell, 24, 0, -29, 2.4, 34, '#a34a34', 1.6, 12); post(shell, 24, 31, -29, 2, 2, '#ffffff', 1.9, 12);
    // harbour: cranes, containers, ships, lighthouse
    for (const x of [-10, 45, 100]) {
      const c = x === 45 ? '#2f6fd0' : '#e0482f';
      for (const q of [-6, 6]) for (const z of [-72, -60]) beam(land, [x + q, 0, z], [x + q * 0.7, 27, z], 1.1, c);
      land.box(11, 1.6, 15, { color: c, at: [x, 27, -66] }); land.box(2.2, 1.6, 62, { color: c, at: [x, 29, -84] }); beam(land, [x, 28, -66], [x, 42, -66], 1.4, c); beam(land, [x, 42, -66], [x, 30, -112], 0.5, c); beam(land, [x, 42, -66], [x, 30, -56], 0.5, c); land.box(4, 3, 4, { color: '#f4f1e8', at: [x, 25, -74] });
    }
    const paint = ['#e0482f', '#2f6fd0', '#2f9a6a', '#f0a92f', '#f4f1e8', '#7a56b0'], box = (x, y, z) => land.box(9, 3.6, 3.6, { color: paint[Math.floor(r(0, 6))], at: [x, y + 1.8, z] });
    for (let x = 52; x < 130; x += 10) for (const z of [-44, -39, -28, -23]) for (let y = 0; y < r(1, 5); y++) box(x, y * 3.6, z);
    loft(land, [[-1, 40, 7, '#23365c'], [7, 48, 10, '#e0482f'], [8.4, 48.4, 10.2]], { e: 3, seg: 24, at: [62, 0, -98] }); loft(land, [[8, 48, 10, '#8b97a6'], [8.1, 0, 0]], { e: 3, seg: 24, at: [62, 0, -98] });
    for (let x = 28; x < 92; x += 10) for (const z of [-102, -98, -94]) for (let y = 0; y < r(1, 4); y++) box(x, 8 + y * 3.6, z);
    land.box(8, 15, 14, { color: '#ffffff', at: [103, 15, -98] }); glow.box(0.3, 2, 12, { color: '#bfe6ff', at: [98.9, 20, -98] });
    for (let i = 0; i < 5; i++) post(land, 200, i * 7, -120, 5.4 - i * 0.6, 7, i % 2 ? '#ffffff' : '#e0482f', 4.8 - i * 0.6, 14);
    disc(ground, 200, -120, 16, 12, '#c9ccd0'); glow.ball(3.2, { color: '#fff0a0', at: [200, 37, -120] }); cone(land, 200, 39, -120, 3.8, 4, '#e0482f', 12);
    for (const [x, z, s] of [[-70, -105, 1.2], [-120, -140, 1.5], [-20, -170, 1.4], [150, -170, 1.6]]) boat(land, x, z, s, '#24406e', '#ffffff');
    scatter(r, 46, (x, z) => (z > 84 || (x > 150 && z > -40) || (x < -140 && z > -40)), (x, z, i) => (i % 3 ? tree(land, x, z, r(1.1, 1.8), ['#4f9a55', '#5fae60', '#468c4c']) : house(land, x, z, r(9, 13), r(6, 9), 10, i % 2 ? '#f0e6d2' : '#c4664a', i % 2 ? '#b4483a' : '#54606f', 5)));
    clouds(p, 3);
  } },

  // Open air. White sails over a red desert, the great rock behind them.
  australia: { open: true, sky: ['#2f8fe0', '#ffdca8'], build(p) {
    const { ground, land, shell, glow } = p, r = dice(23);
    disc(ground, 0, 0, 720, 720, '#d2744a'); for (let i = 0; i < 26; i++) disc(ground, r(-400, 480), r(-420, 330), r(20, 70), r(6, 18), i % 2 ? '#dd8558' : '#c2643d');
    disc(ground, -40, 105, 58, 20, '#e8b070'); disc(ground, -40, 105, 52, 16, '#35b5c4'); disc(ground, 0, 0, 62, 48, '#e9b27c'); field(ground, -150, -7, -37, 7, '#f0c695');
    bowl(p, '#c8613a', '#e8b98a', 6, 3); floodlights(p);
    // sails: pairs of shells, higher towards the far end
    const sail = (b, x, z, s, turn) => {
      const n = 7, c = Math.cos(turn), d = Math.sin(turn), at = (u, v) => { const q = [(1 - u) * 11 * s - 4 * s, Math.sin(u * PI * 0.5) * 22 * s, v * Math.cos(u * PI * 0.5) * 8.5 * s]; return [x + q[0] * c - q[2] * d, q[1], z + q[0] * d + q[2] * c]; };
      for (let i = 0; i < n; i++) for (const v of [-1, 1]) { const u0 = i / n, u1 = (i + 1) / n, keel = (u) => { const q = at(u, 0); return [q[0] + c * 5 * s * Math.cos(u * PI * 0.5), q[1] + 3 * s * Math.cos(u * PI * 0.5), q[2] + d * 5 * s * Math.cos(u * PI * 0.5)]; }; quad(b, at(u0, v), keel(u0), keel(u1), at(u1, v), i % 2 ? '#ffffff' : '#f1eee6'); }
    };
    for (const s of [-1, 1]) { sail(land, 42, s * 11, 1.25, PI); sail(land, 24, s * 33, 1, -s * PI / 2); sail(land, 4, s * 32, 0.85, -s * PI / 2); sail(shell, -15, s * 31, 0.7, -s * PI / 2); }
    // the rock
    loft(land, [[0, 92, 42, '#b8492a'], [20, 86, 37, '#c4522e'], [34, 76, 30, '#cf5c34'], [41, 56, 20, '#d9683c'], [43, 0, 0]], { e: 3, seg: 44, at: [215, 0, -95] });
    for (let i = 0; i < 9; i++) beam(land, [148 + i * 15, 2, -95 + 39 - Math.abs(i - 4) * 1.6], [152 + i * 14, 33, -95 + 29 - Math.abs(i - 4) * 1.6], 1.6, '#9c3a20');
    for (const [x, z, s] of [[330, 60, 1], [-60, -300, 1.3], [90, -340, 0.9]]) loft(land, [[0, 40 * s, 26 * s, '#bd5530'], [16 * s, 32 * s, 20 * s, '#cc6238'], [18 * s, 0, 0]], { e: 3, seg: 18, at: [x, 0, z] });
    scatter(r, 62, (x, z) => free(x, z, 20) && !(x > 110 && z < -40) && !(Math.abs(z) < 12 && x < 0) && Math.hypot(x + 40, (z - 105) * 2.6) > 62, (x, z, i) => (i % 3 ? land.ball(r(1.2, 2.4), { color: i % 2 ? '#7a9a4a' : '#8fa858', at: [x, 0.8, z], scale: [1, 0.7, 1] }, 6, 4) : tree(land, x, z, r(1, 1.7), ['#6f9a52', '#7fa95e', '#5f8a48'], '#e8dcc8')));
    for (const [x, z, s] of [[-86, 24, 1.6], [-92, 30, 1.2], [-80, 32, 1.4], [70, -52, 1.5]]) { // kangaroos
      const c = '#a8683c'; land.ball(1.1 * s, { color: c, at: [x, 1.9 * s, z], scale: [0.8, 1.3, 0.7] }, 7, 5); land.ball(0.5 * s, { color: c, at: [x - 0.7 * s, 3.8 * s, z], scale: [1.3, 0.9, 0.8] }, 6, 4);
      beam(land, [x, 2.6 * s, z], [x - 0.6 * s, 3.8 * s, z], 0.5 * s, c); beam(land, [x + 0.6 * s, 1.2 * s, z], [x + 2.8 * s, 0.2, z], 0.35 * s, c); for (const q of [-0.4, 0.4]) { beam(land, [x, 1 * s, z + q * s], [x - 1 * s, 0.1, z + q * s], 0.35 * s, c); beam(land, [x - 0.8 * s, 4 * s, z + q * 0.5 * s], [x - 0.6 * s, 4.9 * s, z + q * 0.8 * s], 0.25 * s, c); }
    }
    glow.ball(26, { color: '#fff2c0', at: [420, 120, 170] }, 18, 12); clouds(p, 5, 5);
  } },

  // Open air on the roof of a skyscraper, in the evening. The street is 95 metres below.
  usa: { open: true, sky: ['#2b2f6e', '#ff9d7a'], tint: '#aab0dd', build(p) {
    const { ground, land, glow, shell } = p, r = dice(37), Y = -95, gold = ['#ffe28a', '#ffd060', '#fff2c0', '#9fd8ff'];
    disc(ground, 0, 0, 760, 760, '#2c3358', Y); field(ground, -760, -760, 760, -330, '#4a4f8c', Y);
    for (let i = -7; i <= 8; i++) { field(ground, i * 62 - 37, -330, i * 62 - 25, 420, '#454c74', Y); field(ground, -520, i * 58 - 35, 560, i * 58 - 23, '#454c74', Y); }
    loft(ground, [[-0.05, 49, 37, '#59658c'], [-0.05, 0, 0]], { e: 8, seg: 48 }); loft(ground, [[-0.05, 46.6, 34.6, '#7d8ab2'], [-0.05, 0, 0]], { e: 8, seg: 48 });
    // our tower
    loft(land, [[Y, 46, 34, '#4c5b8e'], [-16, 46, 34, '#5a6ba3'], [-6, 49, 37, '#8492c4'], [0, 49, 37, '#c5cde8'], [1.3, 49, 37, '#c5cde8'], [1.3, 48, 36, '#c5cde8'], [0, 48, 36]], { e: 8, seg: 48 });
    for (let y = Y + 8; y < -18; y += 7) around(64, (c, s, i, a) => { if (r() < 0.62) { const k = (v) => Math.sign(v) * Math.abs(v) ** 0.25; glow.box(1.8, 3.4, 1.8, { color: gold[Math.floor(r(0, 4))], at: [k(c) * 45.4, y, k(s) * 33.4], rot: [0, -a, 0] }); } });
    bowl(p, '#39508f', '#6f7fae', 6); floodlights(p);
    for (const [b, part] of [[glow, FRONT], [p.lamp, BACK]]) { loft(b, [[4.9, 38.2, 27.2], [5.6, 38.2, 27.2]], { e: 8, seg: 32, color: '#ff4f6a', ...part }); loft(b, [[1, 38.2, 27.2], [1.5, 38.2, 27.2]], { e: 8, seg: 32, color: '#6fd0ff', ...part }); }
    for (const [x, z] of [[43, -30], [43, 30], [-42, -30]]) { const b = x > 0 ? land : shell; post(b, x, 1.5, z, 2.2, 4, '#9a6b4a', 2.2, 10); cone(b, x, 5.5, z, 2.6, 1.8, '#5d4030', 10); }
    // the city
    const wall = ['#46538a', '#3b4678', '#5a5f9a', '#6a5a8c', '#374a80'];
    for (let i = -7; i <= 8; i++) for (let k = -5; k <= 6; k++) {
      const x = i * 62, z = k * 58; if ((!i && !k) || (Math.abs(x - 155) < 45 && Math.abs(z + 87) < 45)) continue;
      const far = z < -40 || x > 40, w = r(28, 42), d = r(26, 38), away = Math.hypot(x, z), h = far ? r(48, 92) + Math.min(50, away * 0.14) : r(30, 70), top = Y + h, near = away < 300;
      land.box(w, h, d, { color: wall[Math.floor(r(0, 5))], at: [x, Y + h / 2, z] });
      if (h > 104) { land.box(w * 0.66, 12, d * 0.66, { color: wall[i & 3], at: [x, top + 6, z] }); if (r() < 0.5) post(land, x, top + 12, z, 0.8, r(14, 26), '#8c95c0', 0.2, 5); }
      if (near) windows(glow, x, z, w, d, Math.max(Y + 8, top - (far ? 70 : 35)), top - 2, r, 0.4, gold, 7, 2.6);
      else for (let q = 0; q < 14; q++) glow.box(2.6, 3.4, d + 0.3, { color: gold[Math.floor(r(0, 4))], at: [x + r(-w / 2 + 2, w / 2 - 2), top - r(4, 60), z] });
    }
    // the stepped tower that everybody knows from pictures
    for (const [q, y0, y1] of [[20, Y, 48], [15, 48, 70], [10, 70, 84], [5, 84, 94]]) { land.box(q * 2, y1 - y0, q * 1.7, { color: '#8f93c8', at: [155, (y0 + y1) / 2, -87] }); if (y1 > 48) loft(glow, [[y1 - 1.2, q + 0.3, q * 0.85 + 0.3], [y1, q + 0.3, q * 0.85 + 0.3]], { e: 0, seg: 8, color: '#ffd23f', at: [155, 0, -87] }); }
    windows(glow, 155, -87, 40, 34, -30, 46, r, 0.7, gold, 6, 2); post(land, 155, 94, -87, 1.6, 34, '#dfe6ff', 0.2, 6); glow.ball(1.6, { color: '#ff4f4f', at: [155, 128, -87] });
    glow.ball(24, { color: '#ffd0a0', at: [520, 24, 90] }, 18, 12);
  } },

  // A pagoda with five roofs among cherry trees.
  japan: { flip: true, sky: ['#7fb6ee', '#ffe3ea'], build(p) {
    const { ground, land, shell, lamp } = p, r = dice(41);
    disc(ground, 0, 0, 720, 720, '#93c27a'); disc(ground, 0, 0, 74, 58, '#efe3cc'); field(ground, -170, -7, -37, 7, '#efe3cc');
    disc(ground, -62, 62, 40, 17, '#d9c9a8'); disc(ground, -62, 62, 37, 15, '#5fb0cf'); disc(ground, 120, 40, 60, 24, '#5fb0cf');
    loft(shell, [[0, 40, 29, '#cfc6b8'], [1.6, 39, 28, '#cfc6b8'], [1.6, 0, 0]], { e: 0, seg: 8 });
    const tiers = [[1.6, 36, 25, 7.5], [12.4, 28, 19, 5], [20.4, 21, 14, 4], [27, 14.5, 9.6, 3.4], [32.8, 9, 6, 3]];
    tiers.forEach(([y, x, z, h], n) => {
      loft(shell, [[y, x, z], [y + h, x, z]], { e: 0, seg: 8, color: '#fbf4e6' });
      loft(shell, [[y + h - 0.7, x + 0.25, z + 0.25], [y + h, x + 0.25, z + 0.25]], { e: 0, seg: 8, color: '#c22c36' });
      const nx = Math.max(3, Math.round(x / 4)), nz = Math.max(2, Math.round(z / 4));
      for (const s of [-1, 1]) {
        for (let i = 0; i <= nx; i++) { const q = -x + 2 * x * i / nx; shell.box(0.7, h, 0.7, { color: '#c22c36', at: [q, y + h / 2, s * z] }); if (i < nx) lamp.box(x / nx * 1.2, h * 0.5, 0.15, { color: '#ffe3a0', at: [q + x / nx, y + h * 0.48, s * (z + 0.05)] }); }
        for (let i = 0; i <= nz; i++) { const q = -z + 2 * z * i / nz; shell.box(0.7, h, 0.7, { color: '#c22c36', at: [s * x, y + h / 2, q] }); if (i < nz) lamp.box(0.15, h * 0.5, z / nz * 1.2, { color: '#ffe3a0', at: [s * (x + 0.05), y + h * 0.48, q + z / nz] }); }
      }
      const next = tiers[n + 1], top = next ? next[0] : y + h + 6, tx = next ? next[1] : 0, tz = next ? next[2] : 0, o = 6 - n * 0.6, c = n % 2 ? '#3f5a78' : '#35506e';
      loft(shell, [[y + h - 0.5, x + o, z + o, '#e9dcc4', 2.4], [y + h, x + o, z + o, '#2b4260', 2.4], [y + h + 0.5, x + o, z + o, c, 2.4], [y + h + 0.4 + (top - y - h) * 0.4, (x + o) * 0.55 + tx * 0.45, (z + o) * 0.55 + tz * 0.45, c, 0.5], [top, tx, tz]], { e: 0, seg: 48 });
      loft(shell, [[y + h - 0.5, x + o, z + o, '#8c2a30', 2.4], [y + h - 0.3, x, z]], { e: 0, seg: 48 });
    });
    post(shell, 0, 41, 0, 0.5, 11, '#e8b83a', 0.2); for (let i = 0; i < 4; i++) shell.ball(1.4 - i * 0.22, { color: '#e8b83a', at: [0, 43.5 + i * 2, 0], scale: [1, 0.35, 1] });
    // gates on the way to the hall
    for (const x of [-62, -74, -86]) { const s = 0.8; for (const z of [-7, 7]) post(land, x, 0, z * s, 0.8, 10 * s, '#d9382f', 0.65, 9); land.box(1.2, 1.1, 20 * s, { color: '#d9382f', at: [x, 8 * s, 0] }); land.box(1.7, 1.1, 24 * s, { color: '#d9382f', at: [x, 10.3 * s, 0] }); land.box(2, 0.5, 25 * s, { color: '#2b3448', at: [x, 11.1 * s, 0] }); }
    // the mountain
    loft(land, [[0, 170, 170, '#6f86b8'], [48, 98, 98, '#7d92c2'], [78, 60, 60, '#ffffff'], [104, 30, 30, '#ffffff'], [116, 15, 15, '#dfe8f4'], [112, 0, 0]], { seg: 40, at: [265, 0, -190] });
    scatter(r, 90, (x, z) => free(x, z, 10) && Math.hypot(x - 265, z + 190) > 180 && !(x < 0 && Math.abs(z) < 15) && Math.hypot(x + 62, (z - 62) * 2.4) > 46 && Math.hypot(x - 120, (z - 40) * 2.4) > 66, (x, z, i) => (i % 5 ? tree(land, x, z, r(1.1, 1.9), ['#ffb7cc', '#ff9fbd', '#ffd0dd'], '#5d4038') : tree(land, x, z, r(1.1, 1.7), ['#4f8a4a', '#5f9c55', '#437a40'])));
    for (const [x, z] of [[150, 95], [182, 70], [205, 104], [-130, -90], [-150, -60]]) house(land, x, z, 14, 6, 11, '#fbf4e6', '#3f5a78', 5);
    land.box(18, 0.8, 3.4, { color: '#c22c36', at: [-62, 2.6, 62] }); for (const s of [-1, 1]) beam(land, [-62 + s * 9, 2.6, 62], [-62 + s * 15, 0, 62], 1.2, '#c22c36');
    clouds(p, 9, 8);
  } },

  // Open air at the beach. A white ring on columns, the round mountain in the bay.
  brazil: { open: true, sky: ['#1f8fe6', '#c8f0f4'], build(p) {
    const { ground, land, shell } = p, r = dice(53);
    disc(ground, 0, 0, 720, 720, '#4fae5c'); field(ground, -720, -720, 720, -60, '#f3dfa8'); field(ground, -720, -720, 720, -84, '#8fe6dc'); field(ground, -720, -720, 720, -92, '#27a5c4'); field(ground, -720, -720, 720, -190, '#1f86b8');
    field(ground, -720, -60, 720, -50, '#e9e4d8'); for (let x = -300; x < 360; x += 12) disc(ground, x, -55, 5, 3.4, '#3a4050', 0, 14);
    disc(ground, 0, 0, 62, 47, '#e4ddcc'); field(ground, -160, -6, -37, 6, '#e4ddcc');
    bowl(p, '#f4f1e8', '#ffd23f', 6);
    around(44, (c, s, i) => {
      const b = inFront(c) ? land : shell, k = (v) => Math.sign(v) * Math.abs(v) ** 0.5;
      beam(b, [k(c) * 40, 0, k(s) * 30], [k(c) * 44, 15, k(s) * 34], 1, '#ffffff'); if (i % 2) beam(b, [k(c) * 44, 15, k(s) * 34], [k(c) * 38, 6, k(s) * 27], 0.6, '#ffffff');
    });
    const ring = ['#1fa05a', '#ffd23f', '#1f7fd0', '#ffffff'];
    for (const [b, a0, a1] of [[land, -1.75, 1.75], [shell, 1.75, 2 * PI - 1.75]]) for (let i = 0; i < 22; i++) { const f = a0 + (a1 - a0) * i / 22, t = a0 + (a1 - a0) * (i + 1) / 22; loft(b, [[14.6, 46, 36, '#ffffff'], [16, 46, 36, ring[i % 4]], [18, 33, 23.5, '#ffffff'], [17.4, 33, 23.5, '#ffffff'], [14.6, 46, 36]], { e: 4, seg: 2, from: f, to: t }); }
    // mountains in the bay
    const dome = (x, z, w, h, c1, c2) => loft(land, [[-2, w, w * 0.8, c2], [h * 0.3, w * 0.9, w * 0.7, c2], [h * 0.6, w * 0.7, w * 0.56, c1], [h * 0.85, w * 0.42, w * 0.34, c1], [h * 0.97, w * 0.18, w * 0.15, c1], [h, 0, 0]], { seg: 22, at: [x, 0, z] });
    dome(205, -150, 40, 88, '#8a7a6c', '#3f8a4e'); dome(150, -168, 34, 34, '#4f9a55', '#3f8a4e'); dome(300, -110, 70, 52, '#4a9450', '#3a8248'); dome(-150, -260, 60, 44, '#4f9a55', '#3f8a4e'); dome(330, 60, 90, 66, '#58a45e', '#46924f');
    const paint = ['#ff9f5a', '#ffd23f', '#58bfe0', '#ff7a8a', '#f4f1e8', '#8fd46a'];
    scatter(r, 60, (x, z) => x > 80 && z > -30 && z < 150 && x < 250, (x, z, i) => land.box(r(8, 12), r(6, 26), r(8, 12), { color: paint[i % 6], at: [x, 5, z] }));
    for (let x = -220; x < 280; x += 17) palm(land, x + r(-4, 4), -66 + r(-3, 3), r(1.1, 1.6)); around(20, (c, s) => { if (Math.abs(s) > 0.25) palm(land, c * 60, s * 44, r(0.9, 1.2)); }, 0.5);
    for (let i = 0; i < 40; i++) { const x = r(-120, 170), z = r(-80, -72), c = paint[i % 6]; post(land, x, 0, z, 0.12, 2.6, '#ffffff', 0.12, 4); cone(land, x, 2.2, z, 2.2, 1, c, 8); }
    for (const [x, z, s] of [[-40, -130, 1.4], [40, -118, 1.1], [100, -150, 1.6], [-110, -115, 1.2]]) boat(land, x, z, s, '#ffffff', paint[Math.floor(r(0, 6))]);
    scatter(r, 70, (x, z) => z > -40 && free(x, z, 26) && x < 78, (x, z) => tree(land, x, z, r(1.1, 1.9), ['#2f9a4e', '#46b05c', '#25803f']));
    clouds(p, 13, 7);
  } },

  // Open air in a temple of sandstone, with the pyramids behind it. The sun goes down.
  egypt: { flip: true, open: true, sky: ['#5fa8dc', '#ffd890'], build(p) {
    const { ground, land, shell, glow } = p, r = dice(67), stone = '#e0bd80', dark = '#c89f5e';
    disc(ground, 0, 0, 720, 720, '#ecc987'); for (let i = 0; i < 30; i++) disc(ground, r(-420, 520), r(-460, 330), r(26, 80), r(6, 16), i % 2 ? '#f3d59a' : '#dfb871');
    field(ground, -720, 84, 720, 126, '#6fa85a'); field(ground, -720, 90, 720, 120, '#2f8fae'); field(ground, -150, -8, -37, 8, '#f6e2b4'); disc(ground, 0, 0, 66, 50, '#f3d9a4');
    for (const [b, part] of [[land, FRONT], [shell, BACK]]) loft(b, [[0, 42, 31, dark], [7.5, 39.5, 28.5, '#1f8a9c'], [8.3, 40.3, 29.3, stone], [9.2, 40.3, 29.3, stone], [9.2, 37.2, 26.2, stone], [3.8, 37.2, 26.2, '#e9cd96'], [3.8, 30.6, 20.6]], { e: 0, seg: part === FRONT ? 40 : 32, ...part });
    // columns on the wall
    const column = (b, x, z, y, s = 1) => { post(b, x, y, z, 1 * s, 7 * s, stone, 0.85 * s, 9); post(b, x, y + 6 * s, z, 0.92 * s, 0.7 * s, '#d9693c', 0.92 * s, 9); post(b, x, y + 7 * s, z, 0.85 * s, 1.6 * s, '#1f8a9c', 1.7 * s, 9); };
    for (let x = -34; x <= 34; x += 6.8) for (const s of [-1, 1]) column(x > -17 ? land : shell, x, s * 27.8, 9.2);
    for (let z = -20.4; z <= 20.4; z += 6.8) column(land, 38.7, z, 9.2);
    for (const s of [-1, 1]) { land.box(50, 1.4, 2.6, { color: stone, at: [12, 18.4, s * 27.8] }); shell.box(23, 1.4, 2.6, { color: stone, at: [-24.5, 18.4, s * 27.8] }); } land.box(2.6, 1.4, 46, { color: stone, at: [38.7, 18.4, 0] });
    // gate towers and obelisks at the entrance
    for (const s of [-1, 1]) {
      loft(shell, [[0, 5, 11, stone], [20, 3.6, 9, stone], [21.4, 4.4, 9.9, '#1f8a9c'], [21.4, 0, 0]], { e: 0, seg: 8, at: [-45, 0, s * 20] }); for (const y of [5, 9.5, 14]) shell.box(0.5, 1.2, 15 - y * 0.2, { color: y === 9.5 ? '#1f8a9c' : '#d9693c', at: [-49.9 + y * 0.075, y, s * 20] });
      loft(land, [[0, 1.8, 1.8, '#d08a5a'], [22, 1.1, 1.1, '#ffd23f'], [25, 0, 0]], { e: 0, seg: 8, at: [-60, 0, s * 14] });
      for (let x = -78; x > -140; x -= 13) { const z = s * 13; land.box(6.5, 1.4, 3, { color: dark, at: [x, 0.7, z] }); land.ball(1.6, { color: stone, at: [x + 0.6, 2.4, z], scale: [1.7, 0.8, 0.8] }, 8, 5); land.box(1.9, 2.4, 1.9, { color: '#1f6f9c', at: [x - 2, 4, z] }); land.box(1.4, 1.7, 1.4, { color: '#e8b070', at: [x - 2.4, 4, z] }); }
    }
    const pyramid = (x, z, w, h) => { const n = 9; for (let i = 0; i < n; i++) { const f = 1 - i / n; loft(land, [[h * i / n, w * f, w * f, i % 2 ? '#dcb06a' : '#e3b972'], [h * (i + 1) / n, w * f - w / n * 0.7, w * f - w / n * 0.7, '#edc88a'], [h * (i + 1) / n, w * f - w / n, w * f - w / n]], { e: 0, seg: 8, at: [x, 0, z] }); } };
    pyramid(190, -120, 62, 84); pyramid(330, -170, 56, 74); pyramid(95, -190, 34, 44); pyramid(255, -40, 20, 26);
    for (let i = 0; i < 34; i++) palm(land, r(-250, 260), i % 2 ? r(78, 88) : r(122, 136), r(0.9, 1.4)); for (const [x, z] of [[-70, -52], [-62, -60], [72, 50], [66, 58], [80, 44]]) palm(land, x, z, 1.4);
    for (const [x, z, s] of [[-60, 104, 1.5], [20, 108, 1.2], [110, 102, 1.5]]) boat(land, x, z, s, '#8a5a34', '#ffffff');
    for (let i = 0; i < 4; i++) { const x = -96 + i * 9, z = -34 - i * 2, c = '#b8834a'; for (const [q, w] of [[-1.3, -0.5], [-1.3, 0.5], [1.3, -0.5], [1.3, 0.5]]) land.box(0.45, 3, 0.45, { color: c, at: [x + q, 1.5, z + w] }); land.ball(1.7, { color: c, at: [x, 3.8, z], scale: [1.4, 0.8, 0.7] }, 8, 5); land.ball(1, { color: c, at: [x, 5, z] }, 7, 5); beam(land, [x - 2, 3.8, z], [x - 3.4, 6, z], 0.6, c); land.ball(0.6, { color: c, at: [x - 3.9, 6.2, z], scale: [1.5, 0.8, 0.8] }, 6, 4); }
    glow.ball(30, { color: '#fff0b0', at: [470, 60, -20] }, 20, 14);
  } },

  // A wooden hall with a steep roof of glass, at night. Northern lights over the fjord.
  norway: { glass: true, sky: ['#0c1440', '#3a5a9a'], tint: '#c0c9ee', build(p) {
    const { ground, land, glow, shell, lamp, glass, air } = p, r = dice(71), snow = '#dfe9fb';
    disc(ground, 0, 0, 720, 720, '#a9bde6'); field(ground, -720, -720, 720, -70, '#8fa8d8'); field(ground, -720, -720, 720, -76, '#1f3f78'); disc(ground, 0, 0, 64, 48, '#c0d0ee'); field(ground, -160, -5, -37, 5, '#d8c9a8');
    // walls of timber, lit windows, roof of glass between dark frames
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) shell.box(75, 1, 1, { color: i % 2 ? '#8a5a3a' : '#7a4c30', at: [-1, 0.5 + i, s * 25.4] });
      for (let i = 0; i < 9; i++) lamp.box(4.4, 3, 0.3, { color: '#ffd98a', at: [-33 + i * 8, 4, s * 26] });
      for (let i = 0; i <= 10; i++) beam(shell, [-38 + i * 7.4, 6, s * 29], [-38 + i * 7.4, 31, 0], 0.7, '#5d3a26');
      for (let i = 1; i < 4; i++) beam(shell, [-38, 6 + i * 6.25, s * 29 * (1 - i / 4)], [36, 6 + i * 6.25, s * 29 * (1 - i / 4)], 0.45, '#5d3a26');
      quad(glass, [-38, 6, s * 28.8], [36, 6, s * 28.8], [36, 30.8, 0], [-38, 30.8, 0], '#a8ccff'); shell.box(76, 1, 4, { color: snow, at: [-1, 6.6, s * 28.6], rot: [s * 0.7, 0, 0] });
      for (const x of [-38, 36]) { quad(shell, [x, 0, 0], [x, 0, s * 25.8], [x, 8.6, s * 25.8], [x, 30.6, 0], '#8a5a3a'); for (let i = 1; i < 6; i++) shell.box(0.5, 1 + (30 - i * 4.2) * 0.98, 0.5, { color: '#5d3a26', at: [x, (30 - i * 4.2) / 2, s * i * 4.2] }); }
      beam(shell, [-38, 27, -s * 4], [-38, 38, s * 4.5], 1.1, '#c8945a'); beam(shell, [36, 27, -s * 4], [36, 38, s * 4.5], 1.1, '#c8945a');
    }
    shell.box(77, 1.2, 1.8, { color: snow, at: [-1, 31, 0] }); lamp.box(0.4, 8, 10, { color: '#ffe3a0', at: [-38.4, 4, 0] }); for (const z of [-13, 13]) lamp.box(0.4, 4, 5, { color: '#ffd98a', at: [-38.4, 6, z] }); lamp.box(0.4, 5, 5, { color: '#ffd98a', at: [-38.4, 18, 0], rot: [PI / 4, 0, 0] });
    for (let x = -50; x > -150; x -= 14) for (const z of [-7, 7]) { post(land, x, 0, z, 0.2, 3.4, '#5d3a26', 0.2, 5); glow.ball(0.8, { color: '#ffd070', at: [x, 3.8, z] }, 7, 5); }
    // fjord
    [[190, -170, 110, 112], [300, -90, 95, 88], [80, -270, 120, 96], [-90, -280, 110, 84], [340, 80, 100, 74], [-230, -200, 90, 66]].forEach(([x, z, w, h], i) => mountain(land, x, z, w, h, i % 2 ? '#5f76b0' : '#6b82bc', '#f4f8ff', i + 2));
    const red = ['#c23a36', '#d9a03a', '#f0ede4', '#c23a36']; for (let i = 0; i < 11; i++) { const x = -110 + i * 20, z = -66 + (i % 2) * 5; if (free(x, z, 0)) { house(land, x, z, 10, 6, 8, red[i % 4], snow, 5); for (const s of [-1, 1]) for (const q of [-2.4, 2.4]) glow.box(1.6, 1.8, 0.2, { color: '#ffd98a', at: [x + q, 3.4, z + s * 4.1] }); } }
    scatter(r, 100, (x, z) => z > -58 && free(x, z, 14) && !(x < 0 && Math.abs(z) < 14) && x < 230, (x, z) => fir(land, x, z, r(1, 1.9), '#2f5f58', snow));
    boat(land, 60, -108, 1.4, '#8a3a2a', '#f0ede4'); boat(land, -40, -125, 1.2, '#24406e', '#d9a03a');
    for (let i = 0; i < 130; i++) { const a = r(0, PI * 2), e = r(0.12, 0.9), d = 620; glow.box(2.4, 2.4, 2.4, { color: '#ffffff', at: [Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d] }); }
    [['#4fe0a0', 0, 88], ['#7ff0c8', 1.3, 118], ['#a58cff', 2.1, 150]].forEach(([c, off, y]) => {
      const N = 40, at = (i, up) => { const a = -2.3 + i / N * 2.9, d = 540 + Math.sin(i * 0.55 + off) * 26; return [Math.cos(a) * d, y + Math.sin(i * 0.4 + off) * 16 + up * (52 + Math.sin(i * 1.3 + off) * 16), Math.sin(a) * d]; };
      for (let i = 0; i < N; i++) quad(air, at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), c);
    });
  } },

  // A pyramid of glass in a park, the iron tower behind it.
  france: { glass: true, sky: ['#6f7fd8', '#ffd0b8'], build(p) {
    const { ground, land, glow, shell, lamp, glass } = p, r = dice(83), iron = '#7a6250';
    disc(ground, 0, 0, 720, 720, '#8fbf72'); disc(ground, 0, 0, 78, 62, '#ead9b8'); field(ground, -190, -9, 250, 9, '#ead9b8'); for (const z of [-26, 26]) field(ground, -150, z - 9, -84, z + 9, '#6fae5c');
    field(ground, -720, 88, 720, 112, '#5a9ccc'); field(ground, -720, 84, 720, 88, '#d8cdb8'); for (const [x, z] of [[-62, -44], [-62, 44], [64, 44], [64, -44]]) { disc(ground, x, z, 13, 10, '#d8cdb8'); disc(ground, x, z, 11.4, 8.6, '#5fb5dc'); }
    // the pyramid: glass panes between white bars
    loft(shell, [[0, 41, 41 * 0.76, '#d8d2c4'], [1.6, 41, 41 * 0.76, '#d8d2c4'], [1.6, 39.4, 29.6]], { e: 0, seg: 8 });
    const X = 40, Z = 30.4, H = 33, at = (sx, sz, h) => [sx * X * (1 - h), 1.4 + H * h, sz * Z * (1 - h)];
    loft(glass, [[1.4, X, Z], [1.4 + H, 0, 0]], { e: 0, seg: 8, color: '#bfe0ff' });
    for (const s of [-1, 1]) {
      for (const q of [-1, 1]) beam(shell, at(s, q, 0), at(0, 0, 1), 0.7, '#ffffff');
      for (let i = 1; i < 10; i++) {
        const h = i / 10; if (s === 1) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) beam(shell, at(...a, h), at(...b, h), 0.28, '#f4f6fa');
        const u = i / 5 - 1; // slanted bars parallel to the two edges
        for (const d of [-1, 1]) { const top = (1 - u * d) / 2; beam(shell, [u * X, 1.4, s * Z], [u * X + d * X * top, 1.4 + H * top, s * Z * (1 - top)], 0.24, '#f4f6fa'); beam(shell, [s * X, 1.4, u * Z], [s * X * (1 - top), 1.4 + H * top, u * Z + d * Z * top], 0.24, '#f4f6fa'); }
      }
    }
    shell.box(7, 9, 13, { color: '#ffffff', at: [-37.5, 4.5, 0] }); lamp.box(0.4, 7, 10, { color: '#fff0c0', at: [-41.1, 3.6, 0] });
    for (const [x, z] of [[-62, -44], [-62, 44], [64, 44], [64, -44]]) { post(land, x, 0, z, 1.6, 1.4, '#efe6d4', 1.2, 10); for (let i = 0; i < 5; i++) glow.ball(0.8 - i * 0.1, { color: '#e8f8ff', at: [x, 2 + i * 1.3, z] }, 6, 4); }
    // the tower
    const tx = 165, tz = -112, leg = (h) => 25 * Math.exp(-h * 3.1) + 1.1, hh = 150, lv = [0, 0.07, 0.14, 0.2, 0.28, 0.37, 0.48, 0.6, 0.73, 0.87, 1];
    for (let i = 0; i < 10; i++) for (const [sx, sz, nx, nz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
      const a = leg(lv[i]), b = leg(lv[i + 1]), y0 = lv[i] * hh, y1 = lv[i + 1] * hh, w = 3.2 * (1 - lv[i]) ** 1.5 + 0.6;
      beam(land, [tx + sx * a, y0, tz + sz * a], [tx + sx * b, y1, tz + sz * b], w, iron);
      if (i > 0) { beam(land, [tx + sx * a, y0, tz + sz * a], [tx + nx * b, y1, tz + nz * b], w * 0.4, iron); beam(land, [tx + nx * a, y0, tz + nz * a], [tx + sx * b, y1, tz + sz * b], w * 0.4, iron); }
    }
    for (const [h, q] of [[0.14, 3], [0.37, 2.2], [0.87, 1.6]]) land.box((leg(h) + q) * 2, 2.6, (leg(h) + q) * 2, { color: '#8c7460', at: [tx, h * hh, tz] }); post(land, tx, hh, tz, 0.8, 16, iron, 0.2, 5);
    // streets with slate roofs, trees in lines
    for (let x = -210; x < 330; x += 19) for (const z of [-175, 132, 160]) { if (Math.abs(x - tx) < 40 && z < 0) continue; const h = r(13, 18); land.box(17.5, h, 14, { color: x % 2 ? '#f3e6cc' : '#ecdcbc', at: [x, h / 2, z] }); loft(land, [[h, 9, 7.3, '#5f6f94'], [h + 5, 7, 5, '#54648a'], [h + 5.6, 0, 0]], { e: 0, seg: 8, at: [x, 0, z] }); for (const q of [-5.4, 0, 5.4]) for (const y of [4, 9]) glow.box(1.8, 2.8, 14.2, { color: '#7a86a8', at: [x + q, y, z] }); }
    for (let x = -150; x < 240; x += 13) for (const z of [-16, 16]) if (Math.abs(x) > 80) tree(land, x, z, 1.2, ['#5f9c4c', '#6fae5a', '#548c44']);
    scatter(r, 50, (x, z) => free(x, z, 34) && Math.abs(z) > 40 && z > -160 && z < 80 && Math.hypot(x - tx, z - tz) > 45, (x, z) => tree(land, x, z, r(1.1, 1.8), ['#5f9c4c', '#6fae5a', '#548c44']));
    boat(land, -30, 100, 1, '#ffffff', '#ff7a8a'); clouds(p, 17, 7, '#fff0ec');
  } },

  // The last hall is a Viking ship, upside down, at a harbour with coloured houses.
  denmark: { flip: true, sky: ['#5fa6dc', '#f0e6d8'], build(p) {
    const { ground, land, glow, shell, lamp } = p, r = dice(97), wood = ['#8a5230', '#7a4628'];
    disc(ground, 0, 0, 720, 720, '#7fb868'); field(ground, -720, -720, 720, -66, '#2f7fb8'); field(ground, -720, -70, 720, -64, '#d8cdb8'); disc(ground, 0, 0, 70, 50, '#d9c49a'); field(ground, -170, -7, -37, 7, '#d9c49a');
    // hull: planks along the ship, the keel is the ridge
    const N = 18, K = 9, hull = (i, k) => { const u = i / N * 2 - 1, w = Math.sqrt(1 - Math.abs(u) ** 3.2 * 0.93), a = k / K * PI / 2; return [u * 48, 2 + Math.sin(a) ** 0.9 * (21 + 7 * Math.abs(u) ** 3) * (0.5 + 0.5 * w), Math.cos(a) * 30 * w]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) for (const s of [-1, 1]) { const m = (q) => [q[0], q[1], q[2] * s]; quad(shell, m(hull(i, k)), m(hull(i + 1, k)), m(hull(i + 1, k + 1)), m(hull(i, k + 1)), wood[k % 2]); }
    for (let i = 1; i < N; i += 2) for (const s of [-1, 1]) for (let k = 0; k < K; k++) { const a = hull(i, k), b = hull(i, k + 1); beam(shell, [a[0], a[1] + 0.2, a[2] * s * 1.01], [b[0], b[1] + 0.2, b[2] * s * 1.01], 0.7, '#5a3420'); }
    for (let i = 0; i < N; i++) { const a = hull(i, K), b = hull(i + 1, K); beam(shell, [a[0], a[1] + 0.6, 0], [b[0], b[1] + 0.6, 0], 1.4, '#5a3420'); }
    // dragon heads
    for (const s of [-1, 1]) { const pts = [[46, 24], [51, 30], [52, 37], [48.5, 42]], c = '#c8923a'; for (let i = 0; i < 3; i++) beam(shell, [s * pts[i][0], pts[i][1], 0], [s * pts[i + 1][0], pts[i + 1][1], 0], 3 - i * 0.4, c); shell.ball(2.3, { color: c, at: [s * 50.4, 43, 0], scale: [1.7, 1, 0.9] }); shell.box(3.4, 0.9, 1.6, { color: '#a02a30', at: [s * 53.4, 42, 0] }); for (const q of [-1, 1]) { lamp.ball(0.5, { color: '#fff3a0', at: [s * 51.8, 44, q * 1.9] }, 6, 4); cone(shell, s * 48.6, 44.4, q * 1.1, 0.6, 3, '#f4f1e8', 5); } }
    // round shields along both sides, low walls below
    const paint = ['#c23a46', '#ffffff', '#ffd23f', '#2f66a8'];
    for (const s of [-1, 1]) { shell.box(70, 6, 1, { color: '#6b4028', at: [0, 3, s * 28] }); for (let i = 0; i < 12; i++) { const x = -33 + i * 6; shell.add(cylinder(2.6, 0.5), { color: paint[i % 4], at: [x, 4, s * 30.4], rot: [PI / 2, 0, 0] }); shell.ball(0.8, { color: '#e8b83a', at: [x, 4, s * 30.7] }, 7, 5); } }
    shell.box(1.2, 12, 14, { color: '#6b4028', at: [-46, 6, 0] }); lamp.box(0.5, 9, 9, { color: '#ffd98a', at: [-46.6, 4.5, 0] });
    for (const x of [-60, -76, -92]) for (const z of [-10, 10]) { post(land, x, 0, z, 0.3, 6, '#6b4028', 0.3, 5); post(land, x, 5.6, z, 0.5, 1, '#3a3036', 1, 7); cone(glow, x, 6.4, z, 0.8, 2.4, '#ffb03a', 6); }
    // coloured houses at the water, wind turbines in the sea, long ships
    const col = ['#e8584a', '#f2b33d', '#58a8d8', '#f4f1e8', '#e88a5a', '#6fb58a', '#d9698a'];
    for (let i = 0; i < 26; i++) { const x = -190 + i * 15; if (x > -56 && x < 56) continue; const h = r(13, 20); house(land, x, -54, 13.6, h, 13, col[i % 7], i % 2 ? '#8a3a34' : '#4f5668', 6); for (const y of [4, 8.6, 13]) if (y < h - 1) for (const q of [-3.8, 0, 3.8]) for (const s of [-1, 1]) glow.box(1.7, 2.4, 0.2, { color: '#fdf0c8', at: [x + q, y, -54 + s * 6.6] }); }
    for (const [x, z, s] of [[150, -150, 1.4], [215, -190, 1.6], [280, -150, 1.4], [85, -210, 1.5], [345, -200, 1.6]]) { post(land, x, 0, z, 1.4 * s, 46 * s, '#ffffff', 0.7 * s, 8); land.box(4, 2, 2, { color: '#ffffff', at: [x, 46 * s, z] }); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + x; quad(land, [x - 2.4, 46 * s, z], [x - 2.4, 46 * s + Math.cos(a + 0.09) * 9 * s, z + Math.sin(a + 0.09) * 9 * s], [x - 2.4, 46 * s + Math.cos(a) * 25 * s, z + Math.sin(a) * 25 * s], [x - 2.4, 46 * s, z], '#ffffff'); } }
    for (const [x, z, s] of [[10, -96, 1.8], [-60, -112, 1.5], [90, -120, 1.6]]) { loft(land, [[-0.4, 7 * s, 1.4 * s, '#6b4028'], [2.6 * s, 9 * s, 2.4 * s, '#8a5230']], { seg: 16, at: [x, 0, z] }); post(land, x, 1, z, 0.3, 13 * s, '#5a3420', 0.2, 5); for (let i = 0; i < 6; i++) land.box(1.7 * s, 6 * s, 0.3, { color: i % 2 ? '#ffffff' : '#c23a46', at: [x + (i - 2.5) * 1.7 * s, 8.6 * s, z] }); for (const q of [-1, 1]) beam(land, [x + q * 8.6 * s, 2 * s, z], [x + q * 10.4 * s, 6 * s, z], 0.9 * s, '#8a5230'); }
    scatter(r, 70, (x, z) => z > -36 && free(x, z, 22) && !(x < 0 && Math.abs(z) < 16), (x, z) => tree(land, x, z, r(1.1, 1.8), ['#4f9a4a', '#64ae58', '#438a42']));
    clouds(p, 19, 8);
  } },
};
