// The ceremony of the World Cup: a wooden podium at a Danish harbour in the evening, a longship behind it, Vikings who cheer.
// It has a scene, a camera and figures of its own, so the hall and its players stay as they are. Times and places: shared/ceremony.js.
import * as THREE from 'three';
import { CAPTAIN, CUP, DONE, STEPS, cupHeight, lineUp, risen } from '../shared/ceremony.js';
import { animate, newMotion } from './anim.js';
import { createConfetti } from './effects.js';
import { B, FIGURE_SCALE, HAND, makeFigure, makeShirtTexture } from './figure.js';
import { Builder, linear, smooth } from './geo.js';
import { ground, painted, skyMaterial, time } from './paint.js';
import { polishFigure, setPolish } from './polish.js';
import { beam, cone, dice, disc, field, house, loft, post, quad, tree } from './shapes.js';
import { createWorldCup } from './trophy.js';

const BIG = 6; // the scene is drawn 6 times as large: post.js and paint.js are made for buildings, so ink, strokes and mist fit
const FOV = 30, DEEP = 2.5; // depth of a step in metres
const MOOD = { top: '#2f3f9c', low: '#ff9a52', cloud: '#ffb48c', clouds: 0.5, sun: [-0.62, 0.17, -1], light: '#ffc98c', power: 1.25, sky: '#b0b8f4', earth: '#a07a70', fill: 0.72, land: '#f0dccb', mist: ['#ffb482', 0.0022, 9, 0.0005], shade: '#2a2766', warm: '#ffe0ac' };
const WOOD = ['#a8683a', '#94582f', '#b57642'], DARK = '#5a3420', GOLD = '#f2b531', RED = '#cf2f3c', CREAM = '#fff3dc', SHIELDS = [RED, CREAM, '#ffd23f', '#2f66a8'];

const shield = (b, x, y, z, r, color, i = 0) => {
  b.add(new THREE.CylinderGeometry(r, r, 0.09, 18), { color: DARK, at: [x, y, z], rot: [Math.PI / 2, 0, 0] });
  for (let q = 0; q < 4; q++) loft(b, [[0, r * 0.88, r * 0.88], [0.04, 0, 0]], { seg: 5, from: q * Math.PI / 2 + i, to: (q + 1) * Math.PI / 2 + i, color: q % 2 ? CREAM : color }); // lies flat, turned up below
  const n = 4 * 5 * 4, from = b.p.length / 3 - n; // stand the disc up
  for (let k = from; k < from + n; k++) { const [a, c, d] = b.p.slice(k * 3, k * 3 + 3); b.p[k * 3] = x + a; b.p[k * 3 + 1] = y - d; b.p[k * 3 + 2] = z + 0.045 + c; b.n[k * 3] = 0; b.n[k * 3 + 1] = 0; b.n[k * 3 + 2] = 1; }
  b.ball(r * 0.24, { color: GOLD, at: [x, y, z + 0.07], scale: [1, 1, 0.6] }, 10, 6);
};
// Thick numbers made of beams
const DIGITS = { 1: [[-0.13, 0.17], [0.03, 0.3], [0.03, -0.3]], 2: [[-0.17, 0.17], [-0.08, 0.29], [0.1, 0.29], [0.18, 0.14], [0.12, 0], [-0.18, -0.28], [0.2, -0.28]], 3: [[-0.17, 0.28], [0.15, 0.28], [-0.02, 0.05], [0.12, 0.02], [0.18, -0.12], [0.1, -0.26], [-0.06, -0.29], [-0.18, -0.2]] };
function digit(b, n, x, y, z, s) {
  const pts = DIGITS[n].map(([u, v]) => [x + u * s, y + v * s, z]);
  for (const [w, color, d] of [[0.2, '#2a1a3c', 0], [0.12, n === 1 ? '#ffd23f' : '#ffffff', 0.07]]) pts.slice(1).forEach((p, i) => {
    const a = pts[i], l = Math.hypot(p[0] - a[0], p[1] - a[1]);
    b.box(l + w * s, w * s, 0.08, { color, at: [(p[0] + a[0]) / 2, (p[1] + a[1]) / 2, z + d], rot: [0, 0, Math.atan2(p[1] - a[1], p[0] - a[0])] });
  });
}
// A carved dragon head on a bent neck. side: 1 = looks to +x. It grows from [x, y, z] up to 2.4 * s metres.
function dragon(b, x, y, z, s, side) {
  const P = (u, v, w = 0) => [x + side * u * s, y + v * s, z + w * s], neck = [[0, 0], [0.22, 0.5], [0.26, 1.05], [0.08, 1.6], [0.16, 2.0]];
  for (let i = 0; i + 1 < neck.length; i++) { beam(b, P(...neck[i]), P(...neck[i + 1]), (0.4 - i * 0.045) * s, i % 2 ? '#b5722e' : '#c8863a'); b.ball((0.22 - i * 0.02) * s, { color: GOLD, at: P(...neck[i + 1]) }, 8, 6); }
  for (let i = 0; i < 5; i++) { const v = 0.35 + i * 0.36, u = [0.0, 0.08, 0.04, -0.1, -0.12][i]; b.add(new THREE.ConeGeometry(0.09 * s, 0.26 * s, 5), { color: RED, at: P(u - 0.1, v), rot: [0, 0, side * 1.2] }); }
  b.ball(0.3 * s, { color: '#c8863a', at: P(0.28, 2.12), scale: [1.25, 0.95, 0.85] }, 12, 8);
  b.box(0.5 * s, 0.17 * s, 0.3 * s, { color: '#c8863a', at: P(0.68, 2.12), rot: [0, 0, side * 0.12] }); b.box(0.44 * s, 0.1 * s, 0.26 * s, { color: '#a5642a', at: P(0.62, 1.93), rot: [0, 0, -side * 0.14] });
  b.ball(0.09 * s, { color: '#c8863a', at: P(0.92, 2.24) }, 8, 6); beam(b, P(0.7, 2.02), P(1.02, 1.95), 0.07 * s, RED);
  for (const e of [1, -1]) {
    b.ball(0.095 * s, { color: '#ffffff', at: P(0.42, 2.27, e * 0.2) }, 9, 7); b.ball(0.05 * s, { color: '#1b1a24', at: P(0.475, 2.28, e * 0.265) }, 8, 6);
    beam(b, P(0.1, 2.3, e * 0.16), P(-0.16, 2.62, e * 0.24), 0.09 * s, CREAM); b.ball(0.05 * s, { color: CREAM, at: P(-0.17, 2.63, e * 0.24) }, 6, 5);
    b.add(new THREE.ConeGeometry(0.035 * s, 0.12 * s, 4), { color: '#ffffff', at: P(0.85, 2.0, e * 0.1), rot: [Math.PI, 0, 0] });
  }
}

function stepGeometry({ place, wide, high }) {
  const b = new Builder(), n = Math.round(wide / 0.36), w = wide / n, f = DEEP / 2;
  for (let i = 0; i < n; i++) b.box(w - 0.03, high - 0.16, 0.12, { color: WOOD[(i * 2 + place) % 3], at: [-wide / 2 + (i + 0.5) * w, (high - 0.16) / 2, f] });
  b.box(wide - 0.06, high - 0.17, DEEP - 0.1, { color: DARK, at: [0, (high - 0.17) / 2, 0] });
  for (let i = 0; i < 6; i++) b.box(wide + 0.16, 0.13, DEEP / 6 - 0.02, { color: WOOD[i % 3], at: [0, high - 0.065, -f + (i + 0.5) * (DEEP + 0.2) / 6] });
  b.box(wide + 0.2, 0.17, 0.08, { color: place === 1 ? GOLD : place === 2 ? '#c9d3e2' : '#cf8148', at: [0, high - 0.1, f + 0.14] });
  for (const e of [1, -1]) { post(b, e * (wide / 2), 0, f + 0.02, 0.12, high + 0.02, DARK, 0.12, 8); b.ball(0.15, { color: GOLD, at: [e * wide / 2, high + 0.06, f + 0.02] }, 10, 7); }
  if (place === 1) {
    b.box(wide - 0.3, 0.42, 1.05, { color: WOOD[1], at: [0, high + 0.21, -0.62] }); b.box(wide - 0.2, 0.08, 1.12, { color: WOOD[2], at: [0, high + 0.4, -0.6] });
    for (const e of [1, -1]) shield(b, e * 1.13, high * 0.45, f + 0.12, 0.42, RED, 0.785);
  }
  const y = high * 0.46, s = Math.min(1.5, high * 1.02);
  digit(b, place, 0, y, f + 0.12, s);
  return b.build();
}

// Horned helmet for the head bone. The head has its middle 0.23 above the bone and a radius of 0.21.
function helmetGeometry() {
  const b = new Builder(), y = 0.27;
  b.add(new THREE.SphereGeometry(0.258, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), { color: '#a9b4c8', at: [0, y + 0.02, -0.015], scale: [1, 1, 1.02], rot: [-0.12, 0, 0] });
  b.add(new THREE.TorusGeometry(0.256, 0.03, 6, 24), { color: GOLD, at: [0, y + 0.025, -0.015], rot: [Math.PI / 2 - 0.12, 0, 0] });
  b.add(new THREE.TorusGeometry(0.258, 0.022, 5, 14, Math.PI), { color: GOLD, at: [0, y + 0.02, -0.015], rot: [0, Math.PI / 2, 0] });
  for (const e of [1, -1]) {
    const pts = [[0.21, 0.12], [0.33, 0.15], [0.41, 0.25], [0.4, 0.4]].map(([u, v]) => [e * u, y + v, -0.02]);
    for (let i = 0; i < 3; i++) { const p = new THREE.Vector3(...pts[i]), q = new THREE.Vector3(...pts[i + 1]), d = q.clone().sub(p), l = d.length(); const r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); b.add(new THREE.CylinderGeometry([0.05, 0.034, 0.004][i], [0.062, 0.05, 0.034][i], l * 1.08, 9), { color: i === 2 ? '#c98f4e' : CREAM, at: p.add(q).multiplyScalar(0.5).toArray(), rot: [r.x, r.y, r.z] }); }
    b.ball(0.068, { color: GOLD, at: pts[0] }, 8, 6);
  }
  return b.build();
}

// Land, village, longship. moving: flags (gloss 0..1 = how far it swings), flames and fans (2..3 = hops).
function buildHarbour(land, floor, glow, moving) {
  const r = dice(1219);
  disc(floor, 0, 0, 190, 190, '#74b45c'); field(floor, -190, -190, 190, -11, '#2a78b4'); field(floor, -190, -11.6, 190, -9.6, '#e8d2a0');
  disc(floor, 0, 1, 12, 8.4, '#dcc08c'); disc(floor, 0, 1, 9, 6, '#e8cf9c'); field(floor, -1.8, 2, 1.8, 40, '#e8cf9c');
  for (let i = 0; i < 26; i++) disc(floor, r(-26, 26), r(3, 18), r(0.5, 1.6), r(0.3, 0.7), i % 2 ? '#86c264' : '#66a552', 0, 12);
  // low hills behind the water
  for (const [x, z, a, h, c] of [[-62, -78, 34, 9, '#5f9a5c'], [-22, -92, 40, 7, '#74a868'], [30, -88, 44, 10, '#5a9560'], [80, -80, 36, 8, '#6fa565'], [-105, -84, 34, 11, '#6fa565']]) loft(land, [[0, a, a * 0.4], [h * 0.45, a * 0.8, a * 0.32], [h * 0.8, a * 0.5, a * 0.2], [h, 0, 0]], { seg: 18, color: c, at: [x, 0, z] });
  // longhouses: a bent roof like a ship, crossed beams at the ends
  for (const [x, z, s, c] of [[-13.5, -6.2, 1, '#b86b3a'], [12.4, -5.6, 1.05, '#8f5a34'], [21.5, -7, 0.95, '#b04a3a'], [-23, -7.4, 0.9, '#8f5a34']]) {
    const w = 3 * s, h = 1.2 * s, d = 2.1 * s, n = 7;
    for (let i = 0; i < 9; i++) land.box(w * 2 / 9 - 0.03, h, 0.1, { color: WOOD[i % 3], at: [x - w + (i + 0.5) * w * 2 / 9, h / 2, z + d] }); land.box(w * 2 - 0.1, h, d * 2 - 0.1, { color: DARK, at: [x, h / 2, z] });
    for (let i = 0; i < n; i++) for (const e of [1, -1]) {
      const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, top = (u) => (2.9 + 0.75 * u * u) * s, y = h * 0.86, X = (u) => x + u * (w + 0.5), q = [[X(u0), y, z + e * (d + 0.45)], [X(u1), y, z + e * (d + 0.45)], [X(u1), top(u1), z], [X(u0), top(u0), z]];
      quad(land, ...(e > 0 ? q : q.reverse()), i % 2 ? c : '#d08a4a');
    }
    for (const e of [1, -1]) { quad(land, [x + e * w, h, z + d], [x + e * w, h, z - d], [x + e * w, 3.2 * s, z], [x + e * w, 3.2 * s, z], '#c98f55'); for (const q of [1, -1]) beam(land, [x + e * (w + 0.5), 2.9 * s, z + q * 0.6], [x + e * (w + 0.5), 4.5 * s, z - q * 0.45], 0.17, GOLD); }
    glow.box(0.75 * s, 0.95 * s, 0.06, { color: '#ffd98a', at: [x, 0.5 * s, z + d + 0.06] }); for (const e of [1, -1]) glow.box(0.45 * s, 0.4 * s, 0.06, { color: '#ffd98a', at: [x + e * 1.8 * s, 0.7 * s, z + d + 0.06] });
  }
  for (const [x, c] of [[29, RED], [32.4, '#f2b33d'], [35.8, '#58a8d8'], [-31, '#f2b33d'], [-34.4, '#e88a5a'], [-37.8, '#58a8d8']]) { house(land, x, -7, 3.1, 3.4, 3, c, '#4f5668', 1.7); for (const y of [1.1, 2.4]) for (const q of [-0.8, 0.8]) glow.box(0.5, 0.65, 0.05, { color: '#fdf0c8', at: [x + q, y, -5.46] }); }
  for (const [x, z, s] of [[-17.5, -3.5, 0.42], [-9.2, -8.2, 0.34], [8.2, -8, 0.34], [16.8, -3.8, 0.42], [25.4, -4.6, 0.46], [-27, -4, 0.46], [-20, 1.5, 0.4], [20.6, 1, 0.4]]) tree(land, x, z, s, ['#4f9a4a', '#64ae58', '#438a42']);
  for (let i = 0; i < 16; i++) land.ball(r(0.2, 0.5), { color: i % 2 ? '#9aa0b4' : '#858ca4', at: [r(-24, 24), 0.05, r(-10.6, -9.4)], scale: [1.3, 0.7, 1] }, 7, 5);

  // the longship on the beach, along x
  const N = 14, K = 5, L = 6.4, Y = 0.35, Z = -4.1, hull = (i, k) => { const u = i / N * 2 - 1, w = Math.sqrt(1 - Math.abs(u) ** 2.6 * 0.97), a = k / K; return [u * L, Y + a * (1.7 + 1.5 * Math.abs(u) ** 3), Z + Math.sin(a * 1.45) * 1.5 * w]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const q = [hull(i, k), hull(i + 1, k), hull(i + 1, k + 1), hull(i, k + 1)]; quad(land, ...q, WOOD[(k + (i >> 2)) % 3]); quad(land, ...q.map(([x, y, z]) => [x, y, 2 * Z - z]).reverse(), WOOD[k % 3]); }
  for (let i = 0; i < N; i++) { const a = hull(i, K), b = hull(i + 1, K); beam(land, a, b, 0.17, DARK); }
  for (let i = 2; i < N - 1; i++) { const [x, y, z] = hull(i, K); shield(land, x, y - 0.28, z + 0.12, 0.4, SHIELDS[i % 4 === 1 ? 0 : i % 4], 0); }
  dragon(land, L - 0.1, 3.1, Z, 1.15, 1); dragon(land, -L + 0.1, 3.1, Z, 1.15, -1);
  post(land, 0, 1, Z, 0.16, 8.6, '#7a4726', 0.12, 8); beam(land, [-3.9, 8.6, Z + 0.1], [3.9, 8.6, Z + 0.1], 0.2, '#7a4726'); land.ball(0.24, { color: GOLD, at: [0, 9.7, Z] }, 10, 7);
  for (let i = 0; i < 10; i++) { // the wind fills the sail
    const w = 7.4 / 10, x = -3.7 + i * w, bend = (v) => 0.15 + 0.85 * Math.sin(v * 2.7), at = (a, v) => [a * (1 - 0.06 * v), 8.5 - v * 4.7, Z + bend(v) * (1 - (a / 5.4) ** 2)];
    for (let k = 0; k < 6; k++) { const q = [at(x, (k + 1) / 6), at(x + w, (k + 1) / 6), at(x + w, k / 6), at(x, k / 6)]; quad(land, ...q, i % 2 ? CREAM : RED); }
  }

  // red flags with a white cross, torches, fans with helmets
  const flag = (x, z, h, s) => {
    post(land, x, 0, z, 0.09, h, '#f4f4f8', 0.06, 6); land.ball(0.13, { color: GOLD, at: [x, h + 0.08, z] }, 8, 6);
    const W = 2.1 * s, H = 1.5 * s, cut = (list) => list.slice(1).map((v, i) => [list[i], v]);
    for (const [a, b] of cut([0, 0.17, 0.34, 0.45, 0.63, 0.82, 1])) for (const [c, d] of cut([0, 0.42, 0.58, 1])) {
      const white = (a === 0.34) || c === 0.42, k = moving.p.length / 3; quad(moving, [x + a * W, h - d * H, z], [x + b * W, h - d * H, z], [x + b * W, h - c * H, z], [x + a * W, h - c * H, z], white ? '#ffffff' : '#d3202f');
      [a, b, b, a].forEach((u, i) => { moving.gloss[k + i] = u * 0.9; });
    }
  };
  for (const [x, z, h, s] of [[-7.6, -2.2, 6.2, 1], [7.2, -2.4, 6.4, 1], [-10.8, 0.4, 5, 0.9], [10.4, 0.2, 5, 0.9], [-16, -1.5, 5.4, 0.95], [15.2, -1.8, 5.4, 0.95]]) flag(x, z, h, s);
  for (const x of [-5.1, 5.1, -8.8, 8.8]) {
    const z = Math.abs(x) < 6 ? 1.3 : 2.4; post(land, x, 0, z, 0.09, 1.7, DARK, 0.09, 6); post(land, x, 1.6, z, 0.12, 0.3, '#3a3036', 0.26, 8);
    for (const [s, c, k] of [[1, '#ff7a1e', 0.35], [0.6, '#ffd84a', 0.4]]) { const from = moving.p.length / 3; loft(moving, [[0, 0.17 * s, 0.17 * s], [0.18 * s, 0.24 * s, 0.24 * s], [0.75 * s, 0, 0]], { seg: 7, color: c, at: [x, 1.88, z + (s < 1 ? 0.12 : 0)] }); for (let i = from; i < moving.p.length / 3; i++) moving.gloss[i] = Math.max(0, moving.p[i * 3 + 1] - 1.95) * k; }
  }
  const skins = ['#f3c9a5', '#8d5a3b', '#e0a679', '#5d3a26', '#f7d7bd'], cloth = [RED, '#2f66a8', '#f2b531', '#3f8f5a', '#8a5ab0', CREAM];
  for (let i = 0; i < 44; i++) {
    const e = i % 2 ? 1 : -1, row = Math.floor(i / 2) % 3, x = e * (5.6 + (Math.floor(i / 6)) * 0.95 + r(-0.15, 0.15) + row * 0.3), z = -1.1 - row * 0.75 + r(-0.1, 0.1), s = r(0.85, 1.05), c = cloth[Math.floor(r(0, 6))], skin = skins[Math.floor(r(0, 5))];
    moving.shiny = 2 + r(0, 0.98);
    loft(moving, [[0, 0.3 * s, 0.24 * s, c], [0.7 * s, 0.24 * s, 0.2 * s, c], [1.02 * s, 0.1 * s, 0.1 * s]], { seg: 8, at: [x, 0, z] }); moving.ball(0.19 * s, { color: skin, at: [x, 1.2 * s, z] }, 8, 6);
    for (const q of [1, -1]) { beam(moving, [x + q * 0.2 * s, 0.86 * s, z], [x + q * 0.38 * s, 1.42 * s, z], 0.1 * s, c); moving.ball(0.07 * s, { color: skin, at: [x + q * 0.39 * s, 1.47 * s, z] }, 6, 4); moving.ball(0.026 * s, { color: '#1b1a24', at: [x + q * 0.07 * s, 1.21 * s, z + 0.18 * s] }, 5, 4); }
    moving.add(new THREE.SphereGeometry(0.215 * s, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), { color: '#a9b4c8', at: [x, 1.25 * s, z] }); for (const q of [1, -1]) { beam(moving, [x + q * 0.19 * s, 1.36 * s, z], [x + q * 0.32 * s, 1.46 * s, z], 0.07 * s, CREAM); beam(moving, [x + q * 0.31 * s, 1.44 * s, z], [x + q * 0.32 * s, 1.64 * s, z], 0.05 * s, CREAM); }
  }
  moving.shiny = 0;
}

// Flags, flames and fans move in the shader. No light from the scene, but a soft shade from the normal.
const movingMaterial = (hop) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uTime: time, uHop: hop },
  vertexShader: `attribute vec3 color; attribute float gloss; uniform float uTime, uHop; varying vec3 vC; varying float vL;
    void main() { vec3 p = position; float g = gloss;
      if (g >= 2.) p.y += abs(sin(uTime * 5. + g * 43.)) * .26 * uHop;
      else { float w = p.x * 2.6 - uTime * 4.6 + p.z; p.z += sin(w) * .24 * g; p.y += sin(w * .7) * .1 * g; p.x -= .12 * g * g; }
      vC = color; vL = g >= 2. ? .74 + .3 * dot(normalize(normal), normalize(vec3(-.5, .7, .6))) : g > 0. ? .96 + .16 * cos(p.x * 2.6 - uTime * 4.6 + p.z) : 1.;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * vL * vec3(1.04, .97, .9), 1.);
    #include <encodings_fragment>
  }`,
});

// Fireworks behind the ship: every burst has a place, a colour and a time of its own. One draw call.
function createFireworks() {
  const BURSTS = 9, EACH = 54, r = dice(77), n = BURSTS * EACH, o = new Float32Array(n * 3), d = new Float32Array(n * 3), c = new Float32Array(n * 3), w = new Float32Array(n);
  const colors = ['#ffc21a', '#ff2f62', '#22b4ff', '#c05aff', '#3df070'].map(linear);
  for (let i = 0; i < BURSTS; i++) {
    const x = -17 + i * 4.1 + r(-1, 1), y = r(8.4, 12.5), z = r(-22, -14), q = r(0.8, 1.25), col = colors[i % 5];
    for (let k = 0; k < EACH; k++) { const j = i * EACH + k, v = 1 - 2 * (k + 0.5) / EACH, a = k * 2.4, s = Math.sqrt(1 - v * v); o.set([x, y, z], j * 3); d.set([Math.cos(a) * s * q, v * q, Math.sin(a) * s * q], j * 3); c.set([col.r, col.g, col.b], j * 3); w[j] = (i * 0.61) % 3.2; }
  }
  const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = n;
  g.setAttribute('at', new THREE.InstancedBufferAttribute(o, 3)); g.setAttribute('dir', new THREE.InstancedBufferAttribute(d, 3)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(c, 3)); g.setAttribute('wait', new THREE.InstancedBufferAttribute(w, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uT: { value: 0 } },
    vertexShader: `attribute vec3 at, dir, tint; attribute float wait; uniform float uT; varying vec2 vUv; varying vec4 vC;
      void main() { float t = uT - wait, q = mod(t, 3.2); if (t < 0.) q = 3.1; float up = smoothstep(0., .5, q), b = max(q - .5, 0.), fade = q < .5 ? .0 : 1. - smoothstep(.7, 1.7, b);
        vec3 p = at + dir * 3.4 * (1. - exp(-b * 2.8)); p.y -= b * b * .8; if (q < .5) { p = at - vec3(0., (1. - up) * 8., 0.); fade = dir.y > .96 ? 1. : 0.; }
        vec4 e = modelViewMatrix * vec4(p, 1.); vUv = position.xy * 2.; e.xy += position.xy * 6. * (.5 * fade + .02); vC = vec4(tint, fade); gl_Position = projectionMatrix * e; }`,
    fragmentShader: `varying vec2 vUv; varying vec4 vC; void main() { float l = length(vUv), a = smoothstep(1., .1, l); gl_FragColor = vec4(mix(vC.rgb, vec3(1.), smoothstep(.3, .0, l)), a * vC.a);
      #include <encodings_fragment>
    }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  return { mesh, set(t) { mesh.visible = t >= 0; m.uniforms.uT.value = Math.max(0, t); } };
}

// teams: [child's team, second, third]. kitOf(team, index) comes from index.js. level = metal of the cup, 1 = bronze.
export function createPodium({ teams, kitOf, level, high, calm }) {
  const scene = new THREE.Scene(), root = new THREE.Group(), cam = new THREE.PerspectiveCamera(FOV, 2, 2, 1200); root.scale.setScalar(BIG); scene.add(root);
  const { DoubleSide } = THREE, behind = { depthTest: false, depthWrite: false };
  const wood = painted(new THREE.MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  const put = (geometry, material, { order = 0, parent = root, solid = false } = {}) => { const m = new THREE.Mesh(geometry, material); m.renderOrder = order; m.frustumCulled = false; m.castShadow = m.receiveShadow = solid; parent.add(m); return m; };
  const sun = new THREE.DirectionalLight(MOOD.light, MOOD.power), fill = new THREE.HemisphereLight(MOOD.sky, MOOD.earth, MOOD.fill);
  sun.position.set(-70, 105, 120); sun.castShadow = high; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.2; Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 70, bottom: -60, near: 10, far: 400 });
  scene.add(sun, sun.target, fill);

  put(new THREE.SphereGeometry(850, 24, 12), skyMaterial(MOOD), { order: -20, parent: scene });
  const land = new Builder(), floor = new Builder(), glow = new Builder(), moving = new Builder({ gloss: true }), hop = { value: 0 };
  buildHarbour(land, floor, glow, moving);
  put(floor.build(), ground(new THREE.MeshBasicMaterial({ vertexColors: true, side: DoubleSide, color: linear(MOOD.land), ...behind })), { order: -15 });
  if (high) { const shade = new THREE.ShadowMaterial({ color: linear(MOOD.shade), opacity: 0.5, ...behind }), g = new THREE.PlaneGeometry(60, 30); g.rotateX(-Math.PI / 2); shade.transparent = false; shade.blending = THREE.CustomBlending; put(g, shade, { order: -14 }).receiveShadow = true; }
  const plate = new THREE.PlaneGeometry(60, 30); plate.rotateX(-Math.PI / 2); put(plate, new THREE.MeshBasicMaterial({ colorWrite: false }), { order: -9 }).position.y = -0.02; // hides the steps while they are in the ground
  put(land.build(), wood, { solid: true }); put(glow.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); put(moving.build(), movingMaterial(hop)).castShadow = false;
  const steps = STEPS.map((s) => { const m = put(stepGeometry(s), wood, { solid: true }); m.position.x = s.x; return m; });
  const fire = createFireworks(); root.add(fire.mesh);

  // figures of this scene only
  const places = lineUp(), kits = places.map((p, i) => ({ ...kitOf(teams[p.team], p.index), cell: i, nr: (teams[p.team].players[p.index] || {}).nr || p.index + 1 }));
  const skin = polishFigure(new THREE.MeshLambertMaterial({ vertexColors: true, map: makeShirtTexture(kits), skinning: true })), compile = skin.onBeforeCompile;
  skin.onBeforeCompile = (s) => { compile(s); s.uniforms.uMark = { value: 0 }; }; // no mark: here the players get ink lines like everything else
  setPolish(skin, high);
  const iron = new THREE.MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), helmet = helmetGeometry();
  const people = places.map((p, i) => {
    const f = makeFigure((teams[p.team].players[p.index] || {}).look || {}, kits[i], skin); root.add(f.mesh);
    const h = new THREE.Mesh(helmet, iron); h.castShadow = true; h.frustumCulled = false; f.bones[B.head].add(h);
    return { ...f, ...p, motion: newMotion(), p: { id: p.team * 7 - (p.team === 2 ? 3 : 0) + p.index, team: p.team ? 1 : 0, anim: 'idle', animT: 0, x: 0, y: 0, z: 0, face: 0 } };
  });
  const captain = people.find((f) => f.team === 0 && f.index === CAPTAIN), cup = createWorldCup(level); root.add(cup);
  const ctx = { hasBall: false, defending: false, side: 0, vx: 0, vz: 0, face: 0, seven: false, sitting: false, keeper: false, asks: false, look: 0, lookUp: 0, sees: 0, goals: 0, star: false, joy: 0, tense: false };
  const turned = new THREE.Group(); turned.rotation.y = Math.PI / 2; root.add(turned); // the cannons of effects.js stand along z
  const confetti = createConfetti(turned), left = new THREE.Vector3(), right = new THREE.Vector3();
  let t = calm ? DONE + 0.35 : 0, still = calm, aspect = 2, far = 14;

  function pose(f, dt) {
    const s = STEPS[f.step], up = risen(s, t), y = up * (s.high + 0.02) - (1 - up) * 2.6 + f.up; // the whole team comes up with its step
    const happy = t > s.at + 0.7 && (f.step === 0 || Math.sin(t * 0.9 + f.step * 2 + f.index) > -0.2), lifts = f === captain && t > CUP.at + 0.5, anim = happy && f !== captain ? 'cheer' : 'idle';
    if (anim !== f.p.anim) { f.p.anim = anim; f.p.animT = 0; } else f.p.animT += dt;
    ctx.goals = f.step === 0 ? Math.floor(Math.max(0, t - 2) / 5) : 3 + f.step; ctx.keeper = f.index === 0;
    animate(f, f.motion, f.p, ctx, dt);
    if (f === captain) { // both arms up for the cup
      const k = lifts ? smooth(CUP.at + 0.5, CUP.at + 1.2, t) : 0, w = Math.sin(t * 5) * 0.05 * k, a = (bone, x, z) => { bone.rotation.x += (x - bone.rotation.x) * k; bone.rotation.z += (z - bone.rotation.z) * k; };
      a(f.bones[B.armR], -2.95 + w, 0.02); a(f.bones[B.armL], -2.95 + w, -0.02); a(f.bones[B.foreR], -0.12, 0); a(f.bones[B.foreL], -0.12, 0); f.bones[B.head].rotation.x -= 0.18 * k;
    }
    f.mesh.position.set(s.x + f.x, y, f.z); f.mesh.rotation.y = -f.x * 0.12 + (f.step ? (s.x < 0 ? 0.14 : -0.06) : 0);
    f.mesh.visible = up > 0.02;
  }

  return {
    scene, cam, mood: MOOD,
    get t() { return t; },
    resize(w, h) {
      aspect = w / h; cam.aspect = aspect; cam.updateProjectionMatrix();
      far = Math.max(4.4 / 0.54 / aspect, 3.2) / Math.tan(FOV * Math.PI / 360) + 1; // the podium fills the left half of the picture, the text the right one
    },
    burst(few) { confetti.burst(1.2, 0, ['#ffe11a', teams[0].colors.shirt, '#35d0ff', '#ffffff', '#ff4f8b'], few); },
    update(dt) {
      if (!still) t += dt;
      const go = still ? 0 : dt; time.value = (time.value + go) % 3600; hop.value = smooth(2.6, 3.4, t);
      steps.forEach((m, i) => { const up = risen(STEPS[i], t); m.position.y = (up - 1) * (STEPS[i].high + 2.62); m.visible = up > 0.02; });
      for (const f of people) pose(f, go);
      // the cup: down from the sky, then in the hands
      root.updateMatrixWorld(true);
      captain.bones[B.foreR].localToWorld(left.copy(HAND)); captain.bones[B.foreL].localToWorld(right.copy(HAND)); left.add(right).multiplyScalar(0.5 / BIG);
      const q = cupHeight(t); cup.visible = t > CUP.at; cup.position.set(left.x, left.y + 0.8 + q * 7, left.z + 0.02); cup.scale.setScalar(1.28); cup.rotation.y = (still ? 0.35 : t * 0.9 + q * 9);
      fire.set(t - CUP.lands + 0.4); confetti.update(go);
      // the camera: a curve to its place, then it only sways
      const e = 1 - smooth(0, 3.4, t), sway = still ? 0 : Math.sin(t * 0.35) * 0.035 * (1 - e), a = -0.5 * e + sway, d = far * (1 + 0.12 * e), half = Math.tan(FOV * Math.PI / 360) * (far - 1) * aspect, side = half * (aspect > 1.4 ? 0.44 : 0.2);
      cam.position.set(side + Math.sin(a) * d, 3.6 + 1.6 * e, Math.cos(a) * d).multiplyScalar(BIG); cam.lookAt(side * BIG, (2.8 - 0.1 * e) * BIG, 0); cam.updateMatrixWorld();
    },
    dispose() {
      const gone = new Set();
      scene.traverse((o) => { if (o.geometry) gone.add(o.geometry); if (o.material) { gone.add(o.material); if (o.material.map) gone.add(o.material.map); } if (o.skeleton) gone.add(o.skeleton); if (o.isInstancedMesh) gone.add(o); });
      for (const x of gone) x.dispose(); sun.shadow.map?.dispose();
    },
  };
}
