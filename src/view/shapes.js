// Larger shapes for buildings and landscapes. All of them go into a Builder, so a whole country needs few draw calls.
import * as THREE from 'three';
import { linear } from './geo.js';

const A = new THREE.Vector3(), B = new THREE.Vector3();

// Flat quad. Corners counter-clockwise, seen from the front.
export function quad(b, p, q, r, s, color) {
  const col = color.isColor ? color : linear(color), k = b.p.length / 3;
  A.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); B.set(s[0] - q[0], s[1] - q[1], s[2] - q[2]);
  A.cross(B).normalize();
  for (const c of [p, q, r, s]) b._vertex(c[0], c[1], c[2], A.x, A.y, A.z, col);
  b.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}

// Point of the outline at angle a. e = 0: rectangle, 2: ellipse, larger: rounded rectangle.
function outline(a, e) {
  const c = Math.cos(a), s = Math.sin(a), x = Math.abs(c), z = Math.abs(s);
  if (e === 0) { const m = Math.max(x, z); return [c / m, s / m, Math.min(x, z) / m]; }
  return [Math.sign(c) * x ** (2 / e), Math.sign(s) * z ** (2 / e), 0];
}

// Walls, bowls, domes, roofs: rows from the bottom to the top, [y, radius x, radius z, colour?].
// lift raises the corners of a rectangle (row value 5). skip leaves out segments, for example between columns.
export function loft(b, rows, { seg = 32, e = 2, color = '#ffffff', at = [0, 0, 0], from = 0, to = Math.PI * 2, skip } = {}) {
  const colors = rows.map((r) => linear(r[3] || color));
  const point = (r, a) => { const [x, z, corner] = outline(a, e); return [at[0] + x * r[1], at[1] + r[0] + (r[4] || 0) * corner ** 3, at[2] + z * r[2]]; };
  for (let i = 0; i < seg; i++) {
    if (skip && skip(i)) continue;
    const round = i + 1 === seg && to - from === Math.PI * 2; // the last corner of a full circle is the first one, without a gap
    const a0 = from + (to - from) * i / seg, a1 = round ? from : from + (to - from) * (i + 1) / seg;
    for (let r = 0; r < rows.length - 1; r++) quad(b, point(rows[r], a1), point(rows[r], a0), point(rows[r + 1], a0), point(rows[r + 1], a1), colors[r]);
  }
}

export const cone = (b, x, y, z, r, h, color, seg = 8, squash = 1) => loft(b, [[0, r, r * squash], [h, 0, 0]], { seg, color, at: [x, y, z] });
export const post = (b, x, y, z, r, h, color, top = r, seg = 7) => loft(b, [[0, r, r], [h, top, top]], { seg, color, at: [x, y, z] });

// Beam between two points.
export function beam(b, p, q, width, color) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length();
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  b.box(width, len, width, { color, at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], rot: [turn.x, turn.y, turn.z] });
}

// Areas on the ground, painted one over the other.
export function disc(b, x, z, rx, rz, color, y = 0, seg = 36) {
  const pts = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pts.push([x + Math.cos(a) * rx, z + Math.sin(a) * rz]); }
  b.fan([x, z], pts, { color, y });
}
export const field = (b, x0, z0, x1, z1, color, y = 0) => b.fan([(x0 + x1) / 2, (z0 + z1) / 2], [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], { color, y });

export function palm(b, x, z, s = 1, y = 0) {
  post(b, x, y, z, 0.45 * s, 8 * s, '#9a6b42', 0.3 * s, 5);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), h = y + 8 * s, w = 0.8 * s;
    const mid = [x + c * 2.4 * s, h + 1 * s, z + d * 2.4 * s], end = [x + c * 4.6 * s, h - 1 * s, z + d * 4.6 * s];
    quad(b, [x, h, z], [mid[0] + d * w, mid[1], mid[2] - c * w], end, [mid[0] - d * w, mid[1], mid[2] + c * w], i % 2 ? '#2f9a4e' : '#25803f');
  }
}
export function fir(b, x, z, s, color, snow, y = 0) {
  post(b, x, y, z, 0.4 * s, 2 * s, '#6b4a34', 0.4 * s, 5);
  for (let i = 0; i < 3; i++) cone(b, x, y + (1.6 + i * 2) * s, z, (2.6 - i * 0.65) * s, 3.2 * s, i === 2 && snow ? snow : color, 6);
}
export function tree(b, x, z, s, colors, trunk = '#7a5236', y = 0) {
  post(b, x, y, z, 0.4 * s, 3 * s, trunk, 0.3 * s, 5);
  [[0, 4.4, 0, 2.3], [1.5, 3.7, 0.6, 1.6], [-1.3, 3.9, -0.8, 1.7]].forEach(([dx, dy, dz, r], i) => b.ball(r * s, { color: colors[i % colors.length], at: [x + dx * s, y + dy * s, z + dz * s] }, 7, 5));
}
// House with a gable roof. The gable looks to z.
export function house(b, x, z, w, h, d, wall, roof, rise = 3, y = 0) {
  b.box(w, h, d, { color: wall, at: [x, y + h / 2, z] });
  const l = x - w / 2 - 0.3, r = x + w / 2 + 0.3, n = z - d / 2 - 0.3, f = z + d / 2 + 0.3, low = y + h, top = low + rise;
  quad(b, [l, low, f], [x, top, f], [x, top, n], [l, low, n], roof); quad(b, [x, top, f], [r, low, f], [r, low, n], [x, top, n], roof);
  quad(b, [l, low, f], [r, low, f], [x, top, f], [x, top, f], wall); quad(b, [r, low, n], [l, low, n], [x, top, n], [x, top, n], wall);
}
// Sailing boat or ship with one mast. It lies along x.
export function boat(b, x, z, s, hull, sail) {
  loft(b, [[-0.4, 3, 0.9], [1.6, 4.4, 1.5]], { seg: 10, color: hull, at: [x, 0, z] });
  loft(b, [[1.3, 4.1, 1.3], [1.35, 0, 0]], { seg: 10, color: '#d9b482', at: [x, 0, z] });
  post(b, x, 1.2, z, 0.14, 8 * s, '#6b4a34', 0.1, 5);
  quad(b, [x + 0.3, 2.6, z], [x + 4, 2.8, z + 0.4], [x + 0.3, 8.4 * s, z], [x + 0.3, 8.4 * s, z], sail);
  quad(b, [x - 3.4, 2.6, z + 0.3], [x - 0.3, 2.6, z], [x - 0.3, 7.6 * s, z], [x - 0.3, 7.6 * s, z], sail);
}
// The Eiffel Tower: four curved legs of lattice, arches, three platforms and the long thin top. It stands on the world map and behind the stadium in France.
const HALF = [[0, 0.2], [0.09, 0.152], [0.175, 0.115], [0.26, 0.084], [0.35, 0.062], [0.46, 0.045], [0.6, 0.031], [0.74, 0.022], [0.87, 0.015]]; // [height, half width]
export function eiffel(b, x = 0, z = 0, size = 1) {
  const start = b.size, block = (w, h, y, color, u = 0, v = 0) => b.box(w, h, w, { color, at: [u, y + h / 2, v] });
  const iron = '#a87a50', light = '#c99a68', dark = '#6d4a30';
  const leg = (i) => (i < 5 ? HALF[i][1] * [0.4, 0.42, 0.46, 0.55, 0.7][i] : HALF[i][1]); // width of a leg. Above, the four legs are one
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    block(0.105, 0.03, 0, '#e6d3b0', sx * 0.162, sz * 0.162); // foot of stone
    for (let i = 0; i + 1 < HALF.length; i++) {
      const [y0, h0] = HALF[i], [y1, h1] = HALF[i + 1], w0 = leg(i), w1 = leg(i + 1);
      const P = (h, w, y, u, v) => [sx * (h - w * u), y, sz * (h - w * v)]; // u, v: 0 = outside, 1 = inside
      const c = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let q = 0; q < 4; q++) {
        const [u, v] = c[q], [s, t] = c[(q + 1) % 4]; if (i >= 4 && q !== 0 && q !== 3) continue; // nobody sees the inside of the top
        const f = [P(h0, w0, y0, u, v), P(h0, w0, y0, s, t), P(h1, w1, y1, s, t), P(h1, w1, y1, u, v)], out = q === 0 || q === 3;
        quad(b, ...(sx * sz > 0 ? f.slice().reverse() : f), out ? dark : '#573a27');
        if (!out) continue;
        const grow = (p) => [p[0] * 1.03, p[1], p[2] * 1.03], g = f.map(grow), thin = Math.max(0.006, w0 * 0.15);
        beam(b, g[0], g[3], thin * 1.3, light); beam(b, g[1], g[2], thin * 1.3, iron); // edges
        beam(b, g[0], g[2], thin, iron); beam(b, g[1], g[3], thin * 0.8, iron); beam(b, g[3], g[2], thin * 1.6, light); // cross and bar. No two are equally thick, so no faces lie in the same plane
      }
    }
  }
  for (const s of [-1, 1]) { // arches between the legs
    let last = null;
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * i / 8, x = -Math.cos(a) * 0.105, y = 0.055 + Math.sin(a) * 0.095, o = s * (0.2 - y * 0.49), p = [[x, y, o], [o, y, x]];
      if (last) p.forEach((q, k) => beam(b, last[k], q, 0.016, light));
      last = p;
    }
  }
  const deck = (y, w, h) => { block(w, h, y, light); block(w * 1.07, h * 0.35, y + h * 0.65, dark); };
  deck(0.165, 0.262, 0.034); deck(0.345, 0.15, 0.028); deck(0.865, 0.056, 0.024);
  block(0.034, 0.03, 0.889, iron); b.ball(0.018, { color: light, at: [0, 0.922, 0] }, 8, 6); post(b, 0, 0.93, 0, 0.007, 0.11, dark, 0.003, 5);
  for (let i = start; i < b.size; i++) { b.p[i * 3] = b.p[i * 3] * size + x; b.p[i * 3 + 1] *= size; b.p[i * 3 + 2] = b.p[i * 3 + 2] * size + z; }
}
// Acacia of the savanna: a thin trunk that forks, and a flat crown.
export function acacia(b, x, z, s = 1, y = 0) {
  const c = '#7a5236', top = y + 7 * s;
  beam(b, [x, y, z], [x + 0.3 * s, y + 3.6 * s, z], 0.6 * s, c);
  for (const [dx, dz] of [[-2, 0.5], [2.3, -0.4], [0.4, 1.6]]) beam(b, [x + 0.3 * s, y + 3.4 * s, z], [x + dx * s, top, z + dz * s], 0.36 * s, c);
  for (const [dx, dy, dz, r, color] of [[0, 0.2, 0, 3.9, '#6f9a3e'], [-2.4, -0.2, 0.7, 2.3, '#5f8a36'], [2.6, 0, -0.5, 2.5, '#7faa48']]) b.ball(r * s, { color, at: [x + dx * s, top + dy * s, z + dz * s], scale: [1, 0.24, 0.85] }, 9, 5);
}
// Onion dome on a drum. r = widest radius
export function onion(b, x, y, z, r, color = '#fffaf0', tip = '#ffd23f', seg = 16) {
  loft(b, [[0, r * 0.86, r * 0.86, '#f0e4d0'], [r * 0.4, r * 0.86, r * 0.86, color], [r * 0.72, r, r, color], [r * 1.1, r * 0.92, r * 0.92, color], [r * 1.45, r * 0.62, r * 0.62, color], [r * 1.72, r * 0.26, r * 0.26, color], [r * 1.95, r * 0.06, r * 0.06, color], [r * 1.96, 0, 0]], { seg, at: [x, y, z] });
  post(b, x, y + r * 1.9, z, r * 0.07, r * 0.42, tip, r * 0.02, 5);
}
// Volcano with lava in its rivers. lava = Builder for what glows
export function volcano(b, lava, x, z, r, h, seg = 14) {
  const rnd = dice(1973), rows = [[1, 0, '#4c4a5c'], [0.66, 0.34, '#5a5568'], [0.4, 0.7, '#6a6274'], [0.24, 1, '#3a3240'], [0.17, 0.9]];
  const ring = rows.map(([f, y], k) => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2, q = r * f * (k < 3 ? rnd(0.9, 1.1) : 1); return [x + Math.cos(a) * q, h * y, z + Math.sin(a) * q]; }));
  for (let k = 0; k < 4; k++) for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; quad(b, ring[k][n], ring[k][i], ring[k + 1][i], ring[k + 1][n], k === 2 && i % 3 ? '#f4f8ff' : rows[k][2]); }
  loft(lava, [[h * 0.92, r * 0.19, r * 0.19, '#ffb02e'], [h * 0.93, 0, 0]], { seg, at: [x, 0, z] });
  for (const [a, end] of [[1.35, 0.25], [2.1, 0.5], [2.8, 0.35]]) { // rivers on the side of the camera
    const at = (y, w, out) => { const i = rows.findIndex((q, k) => k < 3 && y <= rows[k + 1][1]), t = (y - rows[i][1]) / (rows[i + 1][1] - rows[i][1]), q = r * ((rows[i][0] + (rows[i + 1][0] - rows[i][0]) * t) * 1.1 + 0.02), v = a + w + Math.sin(y * 9) * 0.06; return [x + Math.cos(v) * q, h * y + out, z + Math.sin(v) * q]; };
    for (let k = 0, n = 6; k < n; k++) { const y0 = 1 - (1 - end) * k / n, y1 = 1 - (1 - end) * (k + 1) / n; quad(lava, at(y1, 0.09, 0), at(y1, -0.09, 0), at(y0, -0.12, 0), at(y0, 0.12, 0), k % 2 ? '#ff6a2a' : '#ff8c2e'); }
  }
}
// The same numbers for every start, so a country always looks the same.
export function dice(seed) { let r = seed; return (a = 0, b = 1) => { r = (r * 16807) % 2147483647; return a + (r / 2147483647) * (b - a); }; }
