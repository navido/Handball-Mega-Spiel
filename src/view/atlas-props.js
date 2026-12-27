// The things that stand on the 3D world map: a landmark for every country, trees, ships and the plane. About 0.7 metres high.
import * as THREE from 'three';
import { PLACES } from '../shared/map.js';
import { COUNTRIES } from '../shared/world.js';
import { Builder } from './geo.js';
import { UNIT } from './atlas-data.js';
import { beam, cone, dice, loft, post, quad } from './shapes.js';

const roof = (b, x, y, z, w, d, h, color) => { const l = x - w / 2, r = x + w / 2, n = z - d / 2, f = z + d / 2; quad(b, [l, y, f], [r, y, f], [r, y + h, z], [l, y + h, z], color); quad(b, [r, y, n], [l, y, n], [l, y + h, z], [r, y + h, z], color); quad(b, [l, y, n], [l, y, f], [l, y + h, z], [l, y + h, z], '#f4e6cc'); quad(b, [r, y, f], [r, y, n], [r, y + h, z], [r, y + h, z], '#f4e6cc'); };
const block = (b, x, z, w, h, d, color, y = 0) => b.box(w, h, d, { color, at: [x, y + h / 2, z] });
const pine = (b, x, z, s, color = '#2c7d4a', top = color, y = 0) => { post(b, x, y, z, 0.02 * s, 0.08 * s, '#6b4a34', 0.02 * s, 4); cone(b, x, y + 0.06 * s, z, 0.1 * s, 0.16 * s, color, 6); cone(b, x, y + 0.15 * s, z, 0.075 * s, 0.16 * s, top, 6); };
const bush = (b, x, z, s, y) => { post(b, x, y, z, 0.014 * s, 0.09 * s, '#7a5236', 0.012 * s, 4); b.ball(0.075 * s, { color: '#2f9a48', at: [x, y + 0.13 * s, z], scale: [1.15, 0.85, 1.15] }, 6, 4); b.ball(0.05 * s, { color: '#46b257', at: [x + 0.03 * s, y + 0.17 * s, z + 0.02 * s] }, 6, 4); };
const palmTree = (b, x, z, s, y = 0) => { beam(b, [x, y, z], [x + 0.05 * s, y + 0.3 * s, z], 0.03 * s, '#9a6b42'); for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), d = Math.sin(a), X = x + 0.05 * s, Y = y + 0.3 * s, m = [X + c * 0.1 * s, Y + 0.035 * s, z + d * 0.1 * s], w = 0.035 * s; quad(b, [X, Y, z], [m[0] + d * w, m[1], m[2] - c * w], [X + c * 0.2 * s, Y - 0.06 * s, z + d * 0.2 * s], [m[0] - d * w, m[1], m[2] + c * w], i % 2 ? '#36ab58' : '#258a44'); } };

const LANDMARKS = {
  // lighthouse, crane and a harbour hall
  germany(b) {
    for (let i = 0; i < 5; i++) post(b, -0.2, i * 0.115, 0, 0.075 - i * 0.007, 0.115, i % 2 ? '#ffffff' : '#e0313d', 0.068 - i * 0.007, 12);
    post(b, -0.2, 0.575, 0, 0.06, 0.02, '#28324f', 0.06, 12); post(b, -0.2, 0.595, 0, 0.034, 0.06, '#ffe27a', 0.034, 10); cone(b, -0.2, 0.655, 0, 0.05, 0.06, '#e0313d', 10);
    block(b, 0.12, 0.05, 0.34, 0.15, 0.2, '#b5533c'); roof(b, 0.12, 0.15, 0.05, 0.38, 0.25, 0.12, '#37508c'); block(b, 0.12, 0.152, 0.07, 0.1, 0.01, '#f4e6cc');
    beam(b, [0.2, 0, -0.14], [0.2, 0.48, -0.14], 0.03, '#ffb52e'); beam(b, [0.02, 0.46, -0.14], [0.36, 0.46, -0.14], 0.026, '#ffb52e'); beam(b, [0.05, 0.46, -0.14], [0.05, 0.3, -0.14], 0.008, '#28324f');
  },
  // white sails at the water
  australia(b) {
    loft(b, [[0, 0.4, 0.2], [0.07, 0.38, 0.19]], { seg: 20, color: '#d9a878' }); loft(b, [[0.07, 0.38, 0.19], [0.071, 0, 0]], { seg: 20, color: '#efd9b8' });
    for (const [x, s] of [[-0.2, 0.62], [-0.05, 0.95], [0.11, 0.78], [0.25, 0.5]]) for (const side of [-1, 1]) {
      const h = 0.5 * s, w = 0.17 * s; let last = null;
      for (let i = 0; i <= 6; i++) { const t = i / 6, a = t * 1.45, p = [[x - 0.1 * s + Math.sin(a) * 0.19 * s, 0.07 + Math.sin(a) * h, 0], [x - 0.1 * s + t * 0.05 * s, 0.07 + Math.sin(a) * h * 0.72, side * w * Math.cos(a * 0.95)]]; if (last) { const q = side > 0 ? [last[1], p[1], p[0], last[0]] : [last[0], p[0], p[1], last[1]]; quad(b, ...q, i % 2 ? '#ffffff' : '#eef3fa'); quad(b, ...q.slice().reverse(), '#c9d6ea'); } last = p; }
    }
  },
  usa(b) {
    for (const [x, z, w, h, c] of [[-0.2, -0.05, 0.13, 0.5, '#5c7fb8'], [-0.03, -0.08, 0.15, 0.72, '#8fa9d6'], [0.14, -0.04, 0.12, 0.42, '#c97b5a'], [-0.12, 0.1, 0.12, 0.3, '#d9b382'], [0.05, 0.11, 0.13, 0.36, '#4d6aa3'], [0.22, 0.1, 0.1, 0.24, '#93c0cf']]) {
      block(b, x, z, w, h, w, c);
      for (let y = 0.06; y < h - 0.03; y += 0.06) block(b, x, z, w + 0.006, 0.02, w + 0.006, '#ffe9a8', y);
    }
    block(b, -0.03, -0.08, 0.09, 0.09, 0.09, '#8fa9d6', 0.72); post(b, -0.03, 0.81, -0.08, 0.012, 0.13, '#e8eef8', 0.003, 5);
  },
  japan(b) {
    block(b, 0, 0, 0.42, 0.05, 0.42, '#b9b2a8');
    for (let i = 0; i < 4; i++) { const y = 0.05 + i * 0.145, s = 1 - i * 0.17; block(b, 0, 0, 0.25 * s, 0.1, 0.25 * s, '#d8402f', y); block(b, 0, 0, 0.255 * s, 0.03, 0.255 * s, '#fff1d8', y + 0.04); loft(b, [[0.095, 0.24 * s, 0.24 * s, '#33405e', 0.05], [0.15, 0.09 * s, 0.09 * s]], { seg: 16, e: 0, at: [0, y, 0] }); }
    post(b, 0, 0.62, 0, 0.012, 0.15, '#ffd23f', 0.004, 5);
    for (const [x, z] of [[-0.29, 0.13], [0.3, 0.1]]) { post(b, x, 0, z, 0.015, 0.1, '#6b4a34', 0.012, 4); b.ball(0.085, { color: '#ffb3cb', at: [x, 0.16, z], scale: [1.1, 0.85, 1.1] }, 7, 5); }
  },
  brazil(b) {
    loft(b, [[0, 0.22, 0.17, '#3f9a52'], [0.2, 0.19, 0.145, '#55875a'], [0.38, 0.135, 0.105, '#7c8576'], [0.5, 0.06, 0.05, '#8f9686'], [0.53, 0, 0]], { seg: 14, at: [-0.12, 0, -0.08] });
    palmTree(b, 0.14, 0, 1.25); palmTree(b, 0.27, 0.1, 0.9); palmTree(b, -0.27, 0.12, 0.85);
    post(b, 0.02, 0, 0.17, 0.006, 0.15, '#ffffff', 0.006, 4); for (let i = 0; i < 8; i++) loft(b, [[0.12, 0.1, 0.1], [0.17, 0, 0]], { seg: 1, from: i * 0.785, to: (i + 1) * 0.785, color: i % 2 ? '#ffd23f' : '#e0313d', at: [0.02, 0, 0.17] });
  },
  egypt(b) {
    for (const [x, z, r, h] of [[-0.09, -0.07, 0.29, 0.5], [0.2, 0.04, 0.19, 0.33], [-0.27, 0.13, 0.12, 0.2]]) {
      const n = 7; for (let i = 0; i < n; i++) { const a = r * (1 - i / n), y = h * i / n; b.box(a * 1.42, h / n, a * 1.42, { color: i === n - 1 ? '#ffdf7a' : i % 2 ? '#e3b566' : '#f0c87c', at: [x, y + h / n / 2, z], rot: [0, 0.35, 0] }); }
    }
    palmTree(b, 0.31, 0.16, 0.7);
  },
  norway(b) {
    block(b, 0, 0.02, 0.3, 0.16, 0.2, '#b3352f'); roof(b, 0, 0.16, 0.02, 0.36, 0.28, 0.15, '#f6fbff'); block(b, -0.05, 0.123, 0.05, 0.09, 0.01, '#ffffff'); block(b, 0.07, 0.123, 0.05, 0.05, 0.01, '#ffe27a', 0.06); block(b, 0.09, -0.03, 0.05, 0.14, 0.05, '#7d7f88', 0.22);
    pine(b, -0.27, 0.02, 1.7, '#2c7d5a', '#eef8ff'); pine(b, 0.27, -0.05, 2.05, '#2c7d5a', '#eef8ff'); pine(b, -0.17, -0.16, 1.9, '#2c7d5a', '#eef8ff'); pine(b, 0.23, 0.14, 1.2, '#2c7d5a', '#eef8ff');
  },
  france(b) {
    const c = '#a9784c', d = '#8a5e3a';
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let p = [sx * 0.17, 0, sz * 0.17]; for (const [r, y] of [[0.115, 0.16], [0.07, 0.32], [0.032, 0.55], [0.012, 0.74]]) { const q = [sx * r, y, sz * r]; beam(b, p, q, 0.034 - y * 0.02, c); p = q; } }
    block(b, 0, 0, 0.28, 0.025, 0.28, d, 0.15); block(b, 0, 0, 0.18, 0.022, 0.18, d, 0.31); block(b, 0, 0, 0.07, 0.03, 0.07, d, 0.62); post(b, 0, 0.72, 0, 0.012, 0.13, c, 0.003, 5);
    for (const y of [0.09, 0.24, 0.42, 0.5]) { const r = 0.17 - y * 0.27 + (y > 0.3 ? 0.03 : 0); for (const s of [-1, 1]) { beam(b, [-r, y, s * r], [r, y, s * r], 0.012, d); beam(b, [s * r, y, -r], [s * r, y, r], 0.012, d); } }
  },
  denmark(b) { longship(b, 0, 0, 1); },
};

// Viking ship along x with a striped sail, shields and a dragon head at both ends.
export function longship(b, x, z, s, y = 0) {
  const P = (u, v, w) => [x + u * s, y + v * s, z + w * s], n = 10;
  const rim = (u) => [0.09 * Math.sqrt(Math.max(0, 1 - (u / 0.42) ** 2)), 0.1 + 0.14 * Math.abs(u / 0.42) ** 3];
  for (let i = 0; i < n; i++) {
    const u0 = -0.42 + 0.84 * i / n, u1 = u0 + 0.84 / n, [w0, h0] = rim(u0), [w1, h1] = rim(u1);
    for (const e of [1, -1]) {
      const side = [P(u0, 0, e * w0 * 0.35), P(u1, 0, e * w1 * 0.35), P(u1, h1, e * w1), P(u0, h0, e * w0)];
      quad(b, ...(e > 0 ? side : side.reverse()), i % 2 ? '#8a5530' : '#9c6238');
    }
    quad(b, P(u0, h0 - 0.03, w0), P(u1, h1 - 0.03, w1), P(u1, h1 - 0.03, -w1), P(u0, h0 - 0.03, -w0), '#c08d58');
    if (i > 1 && i < n - 2) for (const e of [1, -1]) b.ball(0.036 * s, { color: ['#e0313d', '#ffd23f', '#ffffff'][i % 3], at: P(u0 + 0.042, h0 - 0.01, e * (w0 + 0.012)), scale: [1, 1, 0.35] }, 8, 6);
  }
  for (const e of [1, -1]) {
    beam(b, P(e * 0.41, 0.2, 0), P(e * 0.47, 0.36, 0), 0.03 * s, '#7a4726'); beam(b, P(e * 0.47, 0.35, 0), P(e * 0.44, 0.44, 0), 0.034 * s, '#7a4726');
    b.box(0.1 * s, 0.045 * s, 0.045 * s, { color: '#7a4726', at: P(e * 0.475, 0.45, 0) }); b.ball(0.012 * s, { color: '#ffd23f', at: P(e * 0.47, 0.47, 0.024) }, 5, 4); b.ball(0.012 * s, { color: '#ffd23f', at: P(e * 0.47, 0.47, -0.024) }, 5, 4);
  }
  beam(b, P(0, 0.08, 0), P(0, 0.72, 0), 0.026 * s, '#6b4a34'); beam(b, P(-0.02, 0.66, -0.27), P(-0.02, 0.66, 0.27), 0.02 * s, '#6b4a34');
  for (let i = 0; i < 6; i++) { // the wind fills the sail
    const w0 = -0.25 + i * 0.5 / 6, w1 = w0 + 0.5 / 6, color = i % 2 ? '#ffffff' : '#d92f3a';
    let y0 = 0.65, d0 = 0;
    for (let k = 1; k <= 4; k++) { const y1 = 0.65 - k * 0.1, d1 = 0.09 * Math.sin(k / 4 * 2.6), q = [P(d1, y1, w0), P(d1, y1, w1), P(d0, y0, w1), P(d0, y0, w0)]; quad(b, ...q, color); quad(b, ...q.slice().reverse(), color); y0 = y1; d0 = d1; }
  }
}

const SEA = COUNTRIES.length; // number of all things that belong to no country
// All fixed things in one geometry. The attribute "gloss" holds the number of the country, so the shader can wake it up.
export function buildProps(land) {
  const b = new Builder({ gloss: true });
  COUNTRIES.forEach((c, i) => {
    const [x, y] = PLACES[c.id], one = new Builder();
    LANDMARKS[c.id](one);
    b.shiny = i;
    b.add(one.build(), { at: [0, 0, 0] }); // colours follow below
    const from = b.p.length / 3 - one.p.length / 3;
    for (let k = 0; k < one.c.length; k++) b.c[from * 3 + k] = one.c[k];
    const base = Math.max(0, land.heightAt(x, y)), size = c.id === 'denmark' ? 0.95 : 1.08;
    for (let k = from; k < b.p.length / 3; k++) { b.p[k * 3] = b.p[k * 3] * size + (x - 500) / UNIT; b.p[k * 3 + 1] = b.p[k * 3 + 1] * size + base - 0.01; b.p[k * 3 + 2] = b.p[k * 3 + 2] * size + (y - 320) / UNIT - 0.06; }
  });
  b.shiny = SEA;
  const r = dice(4711), free = (x, y) => Object.values(PLACES).every(([a, c]) => Math.hypot(a - x, (c - y) * 0.9) > 44);
  for (let i = 0, n = 0; i < 6000 && n < 330; i++) {
    const x = r(0, 1000), y = r(0, 640), g = land.ground(x, y), h = land.heightAt(x, y);
    if (g.coast < 0.97 || h > 0.15 || g.wood < 0.45 + r(0, 0.3) || !free(x, y)) continue;
    n++;
    const X = (x - 500) / UNIT, Z = (y - 320) / UNIT, s = r(0.65, 1.1);
    if (y < 260) pine(b, X, Z, s, r() < 0.5 ? '#2c7d4a' : '#3a8f4f', g.ice > 0.4 ? '#eef8ff' : '#45a058', h - 0.01); else if (r() < 0.25) palmTree(b, X, Z, s * 0.6, h); else bush(b, X, Z, s, h - 0.01);
  }
  return b.build();
}

export function buildShip(color) {
  const b = new Builder({ gloss: true }); b.shiny = SEA;
  loft(b, [[-0.03, 0.14, 0.05], [0.06, 0.2, 0.075]], { seg: 10, color: '#7a4726' }); loft(b, [[0.045, 0.19, 0.07], [0.046, 0, 0]], { seg: 10, color: '#d9b482' });
  post(b, 0, 0.04, 0, 0.008, 0.34, '#6b4a34', 0.005, 4);
  for (const q of [[[0.015, 0.1, 0], [0.18, 0.11, 0.03], [0.015, 0.36, 0], [0.015, 0.36, 0]], [[-0.16, 0.1, 0.03], [-0.015, 0.1, 0], [-0.015, 0.32, 0], [-0.015, 0.32, 0]]]) { quad(b, ...q, color); quad(b, ...q.slice().reverse(), color); }
  return b.build();
}

// The nose points to +x.
export function buildPlane(color) {
  const b = new Builder({ gloss: true }); b.shiny = SEA;
  b.ball(0.05, { color: '#ffffff', scale: [4.2, 1, 1] }, 14, 8); b.ball(0.051, { color, at: [0, -0.012, 0], scale: [4, 0.8, 0.98] }, 14, 8); b.ball(0.03, { color: '#5cc0f0', at: [0.12, 0.028, 0], scale: [1.5, 0.8, 1] }, 8, 6);
  const wing = (x, y, z, c, w, col) => { for (const e of [1, -1]) { const q = [[x + c, y, 0], [x, y, 0], [x - c * 0.9, y + 0.012, e * z], [x - c * 0.9 + w, y + 0.012, e * z]]; quad(b, ...q, col); quad(b, ...q.reverse(), col); } };
  wing(-0.02, -0.005, 0.27, 0.11, 0.06, '#eef4fb'); wing(-0.17, 0.02, 0.1, 0.06, 0.035, '#eef4fb');
  for (const e of [1, -1]) b.ball(0.02, { color, at: [0.03, -0.028, e * 0.11], scale: [2.2, 1, 1] }, 8, 6);
  const fin = [[-0.12, 0.03, 0], [-0.2, 0.03, 0], [-0.225, 0.14, 0], [-0.185, 0.14, 0]]; quad(b, ...fin, color); quad(b, ...fin.reverse(), color);
  return b.build();
}
