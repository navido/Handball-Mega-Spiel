// The things that stand on the 3D world map: a landmark for every country, trees, ships and the plane. Chunky and colourful, because they are small in the picture.
import * as THREE from 'three';
import { PLACES } from '../shared/map.js';
import { COUNTRIES } from '../shared/world.js';
import { Builder } from './geo.js';
import { RANGES, UNIT } from './atlas-data.js';
import { beam, cone, dice, loft, post, quad } from './shapes.js';

const roof = (b, x, y, z, w, d, h, color) => { const l = x - w / 2, r = x + w / 2, n = z - d / 2, f = z + d / 2; quad(b, [l, y, f], [r, y, f], [r, y + h, z], [l, y + h, z], color); quad(b, [r, y, n], [l, y, n], [l, y + h, z], [r, y + h, z], color); quad(b, [l, y, n], [l, y, f], [l, y + h, z], [l, y + h, z], '#f4e6cc'); quad(b, [r, y, f], [r, y, n], [r, y + h, z], [r, y + h, z], '#f4e6cc'); };
const block = (b, x, z, w, h, d, color, y = 0) => b.box(w, h, d, { color, at: [x, y + h / 2, z] });
const pine = (b, x, z, s, color = '#2c7d4a', top = color, y = 0) => { post(b, x, y, z, 0.02 * s, 0.08 * s, '#6b4a34', 0.02 * s, 4); cone(b, x, y + 0.06 * s, z, 0.1 * s, 0.16 * s, color, 6); cone(b, x, y + 0.15 * s, z, 0.075 * s, 0.16 * s, top, 6); };
const bush = (b, x, z, s, y) => { post(b, x, y, z, 0.014 * s, 0.09 * s, '#7a5236', 0.012 * s, 4); b.ball(0.075 * s, { color: '#2f9a48', at: [x, y + 0.13 * s, z], scale: [1.15, 0.85, 1.15] }, 6, 4); b.ball(0.05 * s, { color: '#46b257', at: [x + 0.03 * s, y + 0.17 * s, z + 0.02 * s] }, 6, 4); };
const palmTree = (b, x, z, s, y = 0) => { beam(b, [x, y, z], [x + 0.05 * s, y + 0.3 * s, z], 0.045 * s, '#b07a48'); for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), d = Math.sin(a), X = x + 0.05 * s, Y = y + 0.3 * s, m = [X + c * 0.12 * s, Y + 0.05 * s, z + d * 0.12 * s], w = 0.06 * s; quad(b, [X, Y, z], [m[0] + d * w, m[1], m[2] - c * w], [X + c * 0.24 * s, Y - 0.07 * s, z + d * 0.24 * s], [m[0] - d * w, m[1], m[2] + c * w], i % 2 ? '#36ab58' : '#258a44'); } };

// The Eiffel Tower, 1 high: four curved legs of lattice, arches, three platforms and the long thin top.
const HALF = [[0, 0.2], [0.09, 0.152], [0.175, 0.115], [0.26, 0.084], [0.35, 0.062], [0.46, 0.045], [0.6, 0.031], [0.74, 0.022], [0.87, 0.015]]; // [height, half width]
function eiffel(b) {
  const iron = '#a87a50', light = '#c99a68', dark = '#6d4a30';
  const leg = (i) => (i < 5 ? HALF[i][1] * [0.4, 0.42, 0.46, 0.55, 0.7][i] : HALF[i][1]); // width of a leg. Above, the four legs are one
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    block(b, sx * 0.162, sz * 0.162, 0.105, 0.03, 0.105, '#e6d3b0'); // foot of stone
    for (let i = 0; i + 1 < HALF.length; i++) {
      const [y0, h0] = HALF[i], [y1, h1] = HALF[i + 1], w0 = leg(i), w1 = leg(i + 1);
      const P = (h, w, y, u, v) => [sx * (h - w * u), y, sz * (h - w * v)]; // u, v: 0 = outside, 1 = inside
      const c = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (let q = 0; q < 4; q++) {
        const [u, v] = c[q], [s, t] = c[(q + 1) % 4]; if (i >= 4 && q !== 0 && q !== 3) continue; // nobody sees the inside of the top
        const f = [P(h0, w0, y0, u, v), P(h0, w0, y0, s, t), P(h1, w1, y1, s, t), P(h1, w1, y1, u, v)], out = q === 0 || q === 3;
        quad(b, ...(sx * sz > 0 ? f.slice().reverse() : f), out ? dark : '#573a27');
        if (!out) continue;
        const grow = (p) => [p[0] * 1.02, p[1], p[2] * 1.02], g = f.map(grow), thin = Math.max(0.006, w0 * 0.15);
        beam(b, g[0], g[3], thin * 1.3, light); beam(b, g[1], g[2], thin * 1.3, iron); // edges
        beam(b, g[0], g[2], thin, iron); beam(b, g[1], g[3], thin, iron); beam(b, g[3], g[2], thin, light); // cross and bar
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
  const deck = (y, w, h) => { block(b, 0, 0, w, h, w, light, y); block(b, 0, 0, w * 1.07, h * 0.35, w * 1.07, dark, y + h * 0.65); };
  deck(0.165, 0.262, 0.034); deck(0.345, 0.15, 0.028); deck(0.865, 0.056, 0.024);
  block(b, 0, 0, 0.034, 0.03, 0.034, iron, 0.889); b.ball(0.018, { color: light, at: [0, 0.922, 0] }, 8, 6); post(b, 0, 0.93, 0, 0.007, 0.11, dark, 0.003, 5);
}

const SIZE = { denmark: 1.3, norway: 1.3, france: 1.5, egypt: 1.6 };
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
  france(b) { eiffel(b); },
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

const ROCK = { rock: ['#7d6fa6', '#9385bb', '#6c5f96'], red: ['#c06f45', '#d6865a', '#a85c3b'] };
// A mountain with few large faces and a white top with teeth. r: numbers from dice()
function peak(b, x, z, s, kind, r) {
  const n = 7, turn = r(0, 6), high = 0.52 * s * r(0.85, 1.15), wide = 0.27 * s, snow = kind === 'rock' || s > 0.9;
  const ring = (t, jag) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * Math.PI * 2, q = wide * (1 - t) * (0.82 + 0.36 * ((i * 5) % 7) / 7), y = high * (t + (i % 2 ? jag : -jag)); return [x + Math.sin(a) * q, Math.max(0, y), z + Math.cos(a) * q * 0.8]; });
  const low = ring(0, 0), mid = ring(0.56, 0.07), top = [x + wide * 0.08, high, z];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    quad(b, low[i], low[j], mid[j], mid[i], ROCK[kind][i % 3]); quad(b, mid[i], mid[j], top, top, snow ? (i % 2 ? '#ffffff' : '#e4ecff') : ROCK[kind][(i + 1) % 3]);
  }
}

const NONE = COUNTRIES.length; // number of all things that belong to no country
// All fixed things in one geometry. The attribute "gloss" holds the number of the country, so the shader can wake it up.
export function buildProps(land) {
  const b = new Builder({ gloss: true }), X = (x) => (x - 500) / UNIT, Z = (y) => (y - 320) / UNIT;
  COUNTRIES.forEach((c, i) => {
    const [x, y] = PLACES[c.id], from = b.size, size = SIZE[c.id] || 1.4;
    b.shiny = i; LANDMARKS[c.id](b);
    for (let k = from; k < b.size; k++) { b.p[k * 3] = b.p[k * 3] * size + X(x); b.p[k * 3 + 1] *= size; b.p[k * 3 + 2] = b.p[k * 3 + 2] * size + Z(y); }
  });
  b.shiny = NONE;
  const r = dice(4711), places = Object.values(PLACES), taken = [];
  const free = (x, y, room) => places.every(([a, c]) => Math.hypot(a - x, c - y) > 46 + room) && taken.every(([a, c, q]) => Math.hypot(a - x, (c - y) * 1.2) > q + room);
  for (const { size, kind, pts } of RANGES) pts.forEach(([x, y], i) => {
    for (const [dx, dy, s] of [[0, 0, 1], [r(16, 22), r(-12, 4), 0.72], ...(i % 2 ? [[r(-22, -15), r(2, 8), 0.6]] : [])]) {
      if (land.ground(x + dx, y + dy).coast < 0.9 || !free(x + dx, y + dy, 0)) continue;
      peak(b, X(x + dx), Z(y + dy), size * s, kind, r); taken.push([x + dx, y + dy, 13 * size * s]);
    }
  });
  for (let i = 0, n = 0; i < 9000 && n < 190; i++) {
    const x = r(0, 1000), y = r(0, 640), g = land.ground(x, y);
    if (g.coast < 0.97 || g.wood < 0.4 + r(0, 0.3) || !free(x, y, 6)) continue;
    n++; taken.push([x, y, 3]);
    const s = r(1.5, 2.2), white = g.ice > 0.3;
    if (y < 260) pine(b, X(x), Z(y), s, r() < 0.5 ? '#1f8a55' : '#2fa05c', white ? '#ffffff' : '#46b266', 0); else if (r() < 0.3) palmTree(b, X(x), Z(y), s * 0.62, 0); else bush(b, X(x), Z(y), s, 0);
  }
  return b.build();
}

// A cloud of round lumps with a flat bottom.
export function buildCloud(seed) {
  const b = new Builder({ gloss: true }), r = dice(seed); b.shiny = NONE;
  for (const [x, y, z, s] of [[0, 0.12, 0, 0.3], [-0.3, 0.05, 0.04, 0.22], [0.32, 0.06, 0.02, 0.24], [0.58, 0, 0.05, 0.14], [-0.54, 0, 0.02, 0.13], [0.12, 0.02, 0.2, 0.2]]) {
    const q = s * r(0.85, 1.15), g = new THREE.SphereGeometry(q, 11, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), -0.06 - y));
    b.add(g, { at: [x, y, z], color: '#ffffff' });
  }
  return b.build();
}

export function buildShip(color) {
  const b = new Builder({ gloss: true }); b.shiny = NONE;
  loft(b, [[-0.03, 0.14, 0.05], [0.06, 0.2, 0.075]], { seg: 10, color: '#7a4726' }); loft(b, [[0.045, 0.19, 0.07], [0.046, 0, 0]], { seg: 10, color: '#d9b482' });
  post(b, 0, 0.04, 0, 0.008, 0.34, '#6b4a34', 0.005, 4);
  for (const q of [[[0.015, 0.1, 0], [0.18, 0.11, 0.03], [0.015, 0.36, 0], [0.015, 0.36, 0]], [[-0.16, 0.1, 0.03], [-0.015, 0.1, 0], [-0.015, 0.32, 0], [-0.015, 0.32, 0]]]) { quad(b, ...q, color); quad(b, ...q.slice().reverse(), color); }
  return b.build();
}

// The nose points to +x.
export function buildPlane(color) {
  const b = new Builder({ gloss: true }); b.shiny = NONE;
  b.ball(0.05, { color: '#ffffff', scale: [4.2, 1, 1] }, 14, 8); b.ball(0.051, { color, at: [0, -0.012, 0], scale: [4, 0.8, 0.98] }, 14, 8); b.ball(0.03, { color: '#5cc0f0', at: [0.12, 0.028, 0], scale: [1.5, 0.8, 1] }, 8, 6);
  const wing = (x, y, z, c, w, col) => { for (const e of [1, -1]) { const q = [[x + c, y, 0], [x, y, 0], [x - c * 0.9, y + 0.012, e * z], [x - c * 0.9 + w, y + 0.012, e * z]]; quad(b, ...q, col); quad(b, ...q.reverse(), col); } };
  wing(-0.02, -0.005, 0.27, 0.11, 0.06, '#eef4fb'); wing(-0.17, 0.02, 0.1, 0.06, 0.035, '#eef4fb');
  for (const e of [1, -1]) b.ball(0.02, { color, at: [0.03, -0.028, e * 0.11], scale: [2.2, 1, 1] }, 8, 6);
  const fin = [[-0.12, 0.03, 0], [-0.2, 0.03, 0], [-0.225, 0.14, 0], [-0.185, 0.14, 0]]; quad(b, ...fin, color); quad(b, ...fin.reverse(), color);
  return b.build();
}
