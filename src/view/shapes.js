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
// The same numbers for every start, so a country always looks the same.
export function dice(seed) { let r = seed; return (a = 0, b = 1) => { r = (r * 16807) % 2147483647; return a + (r / 2147483647) * (b - a); }; }
