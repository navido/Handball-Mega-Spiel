// The stands: nine kinds, one per country. All leave the court, the boards and the stairs of the walking fans free.
// A kind returns the seats [x, y, z, face, random] and the height of its steps for the fans on the stairs.
// d = metres behind the front edge of the stands. The long sides go from x = -16 to 25, the far side is behind the goal.
import { CylinderGeometry } from 'three';
import { beam, cone, fir, loft, post, quad } from './shapes.js';
import { AISLES } from './fans.js';

const L = 20, W = 10, X0 = -16, X1 = 25, FX = L + 5.18, FZ = W + 5.18, HALF = 15.1; // front edges
const PI = Math.PI;
const log = (len, r = 0.24) => new CylinderGeometry(r, r, len, 9);

export function buildSeats(kind, b, glow, look, shirts) {
  const seats = [];
  let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  // one step. color: '#..' or (number of the block) => colour, blocks are len metres long
  const step = (d, w, h, color, { y0 = 0, corner = true, len = 0, to = b } = {}) => {
    const h2 = h - y0, y = y0 + h2 / 2, c = (i) => (typeof color === 'function' ? color(i) : color);
    for (const s of [-1, 1]) {
      const n = len ? Math.round((X1 - X0) / len) : 1, l = (X1 - X0) / n;
      for (let i = 0; i < n; i++) to.box(l, h2, w, { color: c(i), at: [X0 + (i + 0.5) * l, y, s * (FZ + d + w / 2)] });
      if (corner) loft(to, [[y0, d + w, d + w, c(20 + s)], [h, d + w, d + w, c(20 + s)], [h, d, d]], { seg: 7, at: [FX, 0, s * HALF], from: s > 0 ? 0 : -PI / 2, to: s > 0 ? PI / 2 : 0 });
    }
    const n = len ? Math.round(HALF * 2 / len) : 1, l = HALF * 2 / n;
    for (let i = 0; i < n; i++) to.box(w, h2, l, { color: c(i + 13), at: [FX + d + w / 2, y, -HALF + (i + 0.5) * l] });
  };
  const free = (x) => AISLES.every((a) => Math.abs(x - a) > 0.75);
  // people on a step. gap(x, side) leaves places empty
  const sit = (d, h, fill, { space = 1, corner = true, gap } = {}) => {
    for (const s of [-1, 1]) for (let x = X0 + 0.6; x < X1; x += space) { const q = x + rnd() * 0.3; if (rnd() < fill && free(q) && !gap?.(q, s)) seats.push([q, h, s * (FZ + d), s < 0 ? 0 : PI, rnd()]); }
    for (let z = -HALF + 0.4; z < HALF; z += space) { const q = z + rnd() * 0.3; if (rnd() < fill && !gap?.(q, 0)) seats.push([FX + d, h, q, -PI / 2, rnd()]); }
    if (corner) for (const s of [-1, 1]) { const n = Math.max(1, Math.round(d * 1.45 / space)); for (let i = 0; i < n; i++) if (rnd() < fill) { const a = (i + 0.5) / n * PI / 2; seats.push([FX + Math.cos(a) * d, h, s * (HALF + Math.sin(a) * d), -PI / 2 - s * a, rnd()]); } }
  };
  // fn(x, z, face) along the front line of a step, every `space` metres
  const along = (d, space, fn) => {
    for (const s of [-1, 1]) for (let x = X0 + space / 2; x < X1; x += space) fn(x, s * (FZ + d), s < 0 ? 0 : PI, s);
    for (let z = -HALF + space / 2; z < HALF; z += space) fn(FX + d, z, -PI / 2, 0);
  };
  const rail = (d, y, color, to = b, t = 0.1) => { for (const s of [-1, 1]) to.box(X1 - X0, t, t, { color, at: [(X0 + X1) / 2, y, s * (FZ + d)] }); to.box(t, t, HALF * 2, { color, at: [FX + d, y, 0] }); };
  const flag = (x, y, z, color, size = 1) => { post(b, x, y, z, 0.07, 3.4 * size, '#f4f1e8', 0.05, 4); quad(b, [x, y + 1.9 * size, z], [x - 0.5, y + 1.7 * size, z + 2.4 * size], [x - 0.5, y + 3.2 * size, z + 2.4 * size], [x, y + 3.4 * size, z], color); };
  let rows = [];
  const regular = (n, w, h0, rise) => Array.from({ length: n }, (_, i) => [i * w, w, h0 + i * rise]);

  const kinds = {
    classic() { rows = regular(6, 1.05, 0.75, 0.62); rows.forEach(([d, w, h], i) => { step(d, w, h, look.steps[i % 2]); sit(d + 0.42, h, 0.88); }); },

    // Standing terrace of a working harbour: steep, packed, yellow barriers, containers in the corners.
    terrace() {
      rows = regular(8, 0.79, 0.6, 0.64);
      rows.forEach(([d, w, h], i) => { step(d, w, h, i % 2 ? '#66707e' : '#57616f', { corner: false }); step(d, 0.09, h + 0.02, '#ffc22e', { corner: false }); sit(d + 0.4, h, 0.97, { space: 0.78, corner: false }); });
      for (const i of [2, 5]) along(rows[i][0] + 0.1, 5.2, (x, z, f, s) => { const y = rows[i][2]; const q = s ? [1.3, 0] : [0, 1.3]; b.box(s ? 2.6 : 0.12, 0.14, s ? 0.12 : 2.6, { color: '#ffc22e', at: [x, y + 1, z] }); for (const k of [-1, 1]) b.box(0.12, 1, 0.12, { color: '#ffc22e', at: [x + q[0] * k, y + 0.5, z + q[1] * k] }); });
      const paint = ['#e0482f', '#2f6fd0', '#2f9a6a', '#f0a92f'];
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) { const c = paint[(k + q + (s > 0 ? 2 : 0)) % 4], x = FX + 1.7 + q * 2.6, z = s * (HALF + 3.2), y = 1 + k * 2; b.box(2.4, 1.9, 5.4, { color: c, at: [x, y, z] }); for (let t = -2; t <= 2; t++) b.box(2.5, 1.6, 0.14, { color: '#26364f', at: [x, y, z + t] }); }
      along(4.4, 6.8, (x, z, f, s) => { if (free(x)) flag(x, 3.6, z, shirts[s > 0 ? 1 : 0], 1.1); });
    },

    // A grass bank: families on blankets, parasols, cool boxes.
    grass() {
      rows = regular(7, 0.9, 0.35, 0.44);
      rows.forEach(([d, w, h], i) => { step(d, w, h, ['#6fae4a', '#64a344', '#78b852'][i % 3]); sit(d + 0.45, h - 0.12, 0.5, { gap: (x, s) => Math.sin(x * 1.1 + s * 2 + i * 0.35) > 0.35 }); });
      const cloth = ['#ff6b5a', '#ffd23f', '#4fb8e0', '#ffffff', '#ff9fc0'];
      for (const [i, sp] of [[1, 6.3], [3, 5.1], [5, 6.9]]) along(rows[i][0] + 0.5, sp, (x, z, f, s) => {
        const y = rows[i][2], c = cloth[Math.floor(rnd() * 5)]; if (s && !free(x)) return;
        b.box(s ? 2.3 : 0.86, 0.06, s ? 0.86 : 2.3, { color: c, at: [x, y + 0.03, z] }); b.box(0.5, 0.4, 0.4, { color: '#2f7fd0', at: [x + (s ? 0.8 : 0), y + 0.2, z + (s ? 0 : 0.8)] });
        if (i > 1) { post(b, x, y, z, 0.05, 2.5, '#ffffff', 0.05, 4); for (let k = 0; k < 8; k++) loft(b, [[2.2, 1.35, 1.35], [2.85, 0, 0]], { seg: 1, from: k / 8 * 2 * PI, to: (k + 1) / 8 * 2 * PI, at: [x, y, z], color: k % 2 ? '#ffffff' : c }); }
      });
    },

    // Big show: seats in blocks, a light ribbon, an upper deck and screens in the corners.
    arena() {
      rows = [...regular(4, 0.95, 0.65, 0.6), [3.8, 0.6, 3.1], [4.4, 1, 5.2], [5.4, 1, 6]];
      const seat = ['#2f5fd0', '#d8364a', '#eef2fa'];
      rows.forEach(([d, w, h], i) => { if (i === 4) { step(d, w, h, '#232c50', { corner: false }); return; } if (i > 4) step(d, w, h, '#33407a', { corner: false, y0: 4.2 }); else step(d, w, h, '#33407a', { corner: false }); });
      rows.forEach(([d, , h], i) => { if (i === 4) return; along(d + 0.75, 0.98, (x, z, f, s) => { if (!s || free(x)) b.box(s ? 0.72 : 0.12, 0.62, s ? 0.12 : 0.72, { color: seat[Math.floor(((s ? x : z) + 40) / 8.2) % 3], at: [x, h + 0.35, z] }); }); sit(d + 0.42, h, i > 4 ? 0.8 : 0.72, { corner: false }); });
      step(3.72, 0.1, 2.5, '#101838', { corner: false }); step(3.7, 0.08, 2.95, (i) => ['#ff3f6c', '#ffd23f', '#3fd0ff'][i % 3], { y0: 2.4, corner: false, len: 3.4, to: glow }); step(4.3, 0.08, 4.75, '#3fd0ff', { y0: 4.45, corner: false, to: glow });
      for (const s of [-1, 1]) { const x = FX + 3, z = s * (HALF + 3); b.box(1, 7.4, 1, { color: '#232c50', at: [x + 0.8, 3.7, z + s * 0.8] }); b.box(0.5, 3.5, 5.8, { color: '#161d3c', at: [x, 5.4, z], rot: [0, -s * PI / 4, 0] }); [['#ff3f6c', -1.8], ['#ffd23f', 0], ['#3fd0ff', 1.8]].forEach(([c, q]) => glow.box(0.1, 2.9, 1.7, { color: c, at: [x - 0.21 - s * q * 0.707 * s, 5.4, z - s * 0.21 + s * q * 0.707], rot: [0, -s * PI / 4, 0] })); }
    },

    // Wooden galleries: cushions below, a balcony with red rails and lanterns above.
    gallery() {
      rows = [[0, 1.45, 0.7], [1.45, 1.45, 1.25], [2.9, 0.4, 1.3], [3.3, 1.4, 4.1], [4.7, 1.5, 4.6]];
      rows.forEach(([d, w, h], i) => step(d, w, h, ['#c98f58', '#bb8049', '#7a4a34', '#c98f58', '#bb8049'][i], i > 2 ? { y0: h - 0.35, corner: false } : { corner: false }));
      step(3.4, 2.7, 3.5, '#5d3430', { corner: false });
      const pad = ['#d9382f', '#3f5fa8', '#8a4fa0', '#e8b83a'];
      for (const [i, d] of [[0, 0.7], [1, 2.1], [3, 4], [4, 5.4]]) { const h = rows[i][2]; along(d, 1.25, (x, z, f, s) => { if (!s || free(x)) b.box(0.8, 0.12, 0.8, { color: pad[Math.floor(rnd() * 4)], at: [x, h + 0.06, z] }); }); sit(d, h - 0.05, 0.75, { space: 1.25, corner: false }); }
      rail(3.3, 5, '#d9382f', b, 0.16); rail(3.3, 4.55, '#d9382f'); along(3.3, 2.05, (x, z) => b.box(0.14, 0.95, 0.14, { color: '#d9382f', at: [x, 4.6, z] })); along(3.25, 4.1, (x, z) => { b.box(0.3, 3.8, 0.3, { color: '#c22c36', at: [x, 1.9, z] }); });
      along(3.05, 4.1, (x, z, f, s) => { const c = Math.round(Math.abs(s ? x : z)) % 2 ? '#fff0c4' : '#ff8a68', q = s ? 2.05 : 0, y = 3.25; glow.ball(0.42, { color: c, at: [x + q, y, z + (s ? 0 : 2.05)], scale: [1, 1.2, 1] }, 9, 6); });
      for (const s of [-1, 1]) { const x = FX + 3, z = s * (HALF + 3); b.box(5, 5.6, 5, { color: '#fbf4e6', at: [x, 2.8, z] }); loft(b, [[5.5, 4, 4, '#35506e', 0.8], [6.4, 2.4, 2.4, '#35506e', 0.2], [8, 0, 0]], { e: 0, seg: 16, at: [x, 0, z] }); for (const [p, q] of [[-2.55, 0], [0, -s * 2.55]]) glow.box(p ? 0.1 : 3, 2.6, p ? 3 : 0.1, { color: '#ffe3a0', at: [x + p, 3, z + q] }); }
    },

    // A round bowl in waves of colour, full of flags.
    wave() {
      rows = regular(7, 0.9, 0.55, 0.6);
      const c = ['#ffd23f', '#1fa05a', '#1f7fd0', '#ffffff'];
      rows.forEach(([d, w, h], i) => { step(d, w, h, (k) => c[Math.floor((k + Math.round(Math.sin(i * 0.95) * 1.6 + 8)) / 2) % 4], { len: 2.05 }); sit(d + 0.42, h, 0.66); });
      for (const i of [3, 6]) along(rows[i][0] + 0.4, 5.9, (x, z, f, s) => { if (!s || free(x)) flag(x, rows[i][2], z, c[Math.floor(rnd() * 3)], 0.9); });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * PI / 2, x = FX + Math.cos(a) * 5.4, z = s * (HALF + Math.sin(a) * 5.4); post(b, x, 4, z, 0.45, 1, '#e8584a', 0.45, 9); post(b, x, 5, z, 0.47, 0.08, '#fff6e0', 0.47, 9); }
    },

    // An old stone theatre: few high steps, statues in the corners, cloth against the sun.
    stone() {
      rows = regular(4, 1.55, 0.85, 1);
      rows.forEach(([d, w, h], i) => { step(d, w, h, (k) => ['#e6c68c', '#dcb977', '#ecd09a'][(k + i) % 3], { len: 2.9, corner: false }); step(d - 0.05, 0.16, h + 0.02, '#c39a58', { corner: false }); sit(d + 0.5, h, 0.55, { space: 1.02, corner: false }); sit(d + 1.15, h, 0.35, { space: 1.1, corner: false }); });
      step(-0.04, 0.1, 0.62, (i) => ['#1f8a9c', '#d9693c'][i % 2], { y0: 0.36, len: 1.3, corner: false });
      for (const s of [-1, 1]) { // seated kings
        const x = FX + 2.8, z = s * (HALF + 2.8), t = -s * PI / 4, o = (f, y, q, w, h, dd, c) => b.box(w, h, dd, { color: c, at: [x - f * 0.707 + q * 0.707, y, z - s * f * 0.707 - s * q * 0.707], rot: [0, -t + PI / 2, 0] }), k = '#d9b06a';
        o(0, 0.9, 0, 4.4, 1.8, 4.4, '#c39a58'); o(-0.8, 3.4, 0, 3, 3.4, 1.6, k); o(0.5, 2.7, 0, 2.8, 1.1, 2.2, k); for (const q of [-0.7, 0.7]) o(1.4, 2.2, q, 0.9, 1.6, 0.8, k); o(-0.5, 5, 0, 2.3, 1.5, 1.5, k); o(-0.6, 6.4, 0, 2.2, 1.9, 1.3, '#1f6f9c'); o(-0.1, 6.4, 0, 1.1, 1.3, 1, '#e8bb78'); o(-0.4, 7.45, 0, 1.6, 0.3, 1.4, '#ffd23f');
      }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -11.5 + i * 10.2, z0 = s * (FZ + 3.6), z1 = s * (FZ + 6.6); for (const q of [-2.2, 2.2]) { post(b, x + q, 2.9, z0, 0.09, 3.1, '#8a5a34', 0.07, 5); } for (let k = 0; k < 5; k++) quad(b, [x - 2.5 + k, 5.9, z0], [x - 1.5 + k, 5.9, z0], [x - 1.5 + k, 7, z1], [x - 2.5 + k, 7, z1], k % 2 ? '#ffffff' : '#d9693c'); }
    },

    // Benches of split logs in the snow, fir trees and fire baskets.
    logs() {
      rows = regular(5, 1.26, 0.55, 0.68);
      rows.forEach(([d, w, h], i) => {
        step(d, w, h - 0.32, i % 2 ? '#eef4ff' : '#dfe9fb', { corner: false });
        for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const l = 7.2, x = X0 + 4.1 + k * 8.2; b.add(log(l), { color: k % 2 ? '#a06a42' : '#8f5c38', at: [x, h - 0.16, s * (FZ + d + 0.45)], rot: [0, 0, PI / 2] }); for (const e of [-1, 1]) b.box(0.06, 0.4, 0.4, { color: '#e8c08a', at: [x + e * l / 2, h - 0.16, s * (FZ + d + 0.45)] }); }
        for (let k = 0; k < 4; k++) b.add(log(6.6), { color: k % 2 ? '#8f5c38' : '#a06a42', at: [FX + d + 0.45, h - 0.16, -11.3 + k * 7.55], rot: [PI / 2, 0, 0] });
        sit(d + 0.45, h, 0.8, { space: 0.95, corner: false, gap: (x, s) => (s ? Math.abs(((x - X0 + 800) % 8.2) - 0) < 0.8 || ((x - X0) % 8.2) > 7.5 : false) });
      });
      for (const s of [-1, 1]) {
        for (const [p, q, k] of [[1.2, 3.8, 0.85], [3.8, 1.4, 0.95], [4.4, 4.2, 1.15], [2.2, 6, 0.8]]) fir(b, FX + p, s * (HALF + q), k, '#2f6f5e', '#f4f8ff');
        for (const [x, z] of [[FX - 0.2, HALF + 0.6], [X0 + 0.4, FZ + 0.2]]) { post(b, x, 0, s * z, 0.12, 1.3, '#2b2b34', 0.12, 5); post(b, x, 1.2, s * z, 0.3, 0.6, '#2b2b34', 0.55, 8); cone(glow, x, 1.6, s * z, 0.45, 1.2, '#ff9a3a', 7); cone(glow, x, 1.6, s * z, 0.26, 0.8, '#ffe27a', 7); }
      }
    },

    // An opera house: three balconies with golden fronts, red velvet and round lamps.
    opera() {
      rows = [[0, 1, 0.7], [1, 1, 1.1], [2, 1, 2.9], [3, 1, 3.3], [4, 1.1, 5.1], [5.1, 1.1, 5.5]];
      rows.forEach(([d, w, h], i) => { step(d, w, h, i % 2 ? '#8c1f3a' : '#a3284a'); sit(d + 0.5, h, 0.84, { space: 0.95 }); });
      for (const i of [0, 2, 4]) {
        const [d, , h] = rows[i];
        step(d - 0.12, 0.16, h + 0.5, '#fbf3e2', { y0: h - 0.5 }); step(d - 0.16, 0.24, h + 0.6, '#e8b83a', { y0: h + 0.48 }); step(d - 0.16, 0.22, h - 0.42, '#e8b83a', { y0: h - 0.56 });
        along(d - 0.2, 2.05, (x, z) => b.ball(0.2, { color: '#e8b83a', at: [x, h + 0.02, z] }, 6, 4)); if (i) along(d - 0.42, 4.1, (x, z) => glow.ball(0.26, { color: '#fff0c0', at: [x, h - 0.1, z] }, 8, 6));
        if (i) along(d - 0.05, 4.1, (x, z) => post(b, x, rows[i - 1][2], z, 0.13, h - rows[i - 1][2] - 0.4, '#fbf3e2', 0.13, 7));
      }
    },

    // The fans sit in longships, with shields along the side and a dragon at each end.
    ships() {
      rows = regular(5, 1.16, 1.05, 0.55);
      const planks = ['#8a5230', '#7a4628'], paint = ['#c23a46', '#ffffff', '#ffd23f', '#2f66a8'];
      const ship = (cx, cz, len, turn) => { // local u along the ship, v away from the court
        const c = Math.cos(turn), s = Math.sin(turn), P = (u, y, v) => [cx + u * c - v * s, y, cz + u * s + v * c], n = 12;
        const edge = (i, k) => { const u = i / n * 2 - 1, bend = u ** 4, y = 0.05 + k * (1.7 + bend * 1.5); return [u * len / 2 * (0.94 + k * 0.08), y, (1 - k) * 0.5 - 0.2 + bend * 1.7]; };
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) quad(b, P(...edge(i, k / 3)), P(...edge(i + 1, k / 3)), P(...edge(i + 1, (k + 1) / 3)), P(...edge(i, (k + 1) / 3)), planks[k % 2]);
        for (let i = 2; i < n - 1; i++) { const e = edge(i, 0.72); const [x, y, z] = P(e[0], e[1], e[2] - 0.12); b.add(log(0.12, 0.5), { color: paint[i % 4], at: [x, y, z], rot: turn ? [0, 0, PI / 2] : [PI / 2, 0, 0] }); }
        for (const e of [-1, 1]) { const q = [[0.5, 3, 1.5], [0.525, 4.6, 1.5], [0.515, 5.9, 1.5], [0.47, 6.6, 1.4]].map(([u, y, v]) => P(e * u * len, y, v)); for (let i = 0; i < 3; i++) beam(b, q[i], q[i + 1], 0.55 - i * 0.07, '#c8923a'); b.ball(0.5, { color: '#c8923a', at: P(e * 0.45 * len, 6.6, 1.4), scale: [1.3, 0.8, 0.8] }, 7, 5); }
      };
      rows.forEach(([d, w, h], i) => { step(d + 0.45, w, h, planks[i % 2], { corner: false }); sit(d + 0.95, h, 0.85, { corner: false, space: 0.95, gap: (x, s) => (s ? Math.abs(x + 8.5 + 0) < 0.8 : false) }); });
      for (const x of [-12.4, -1.5, 12.5]) { const len = x === -12.4 ? 6.6 : x < 0 ? 12.4 : 12.4; ship(x, -FZ, len, PI); ship(x, FZ, len, 0); } ship(FX, -7.6, 14.2, -PI / 2); ship(FX, 7.6, 14.2, -PI / 2);
      for (const s of [-1, 1]) { const x = FX + 3.4, z = s * (HALF + 3.4); post(b, x, 0, z, 0.35, 8.5, '#6b4028', 0.25, 7); for (let i = 0; i < 6; i++) { const q = (i - 2.5) * 0.95; b.box(0.95, 4.2, 0.12, { color: i % 2 ? '#ffffff' : '#c23a46', at: [x + q * 0.707, 6, z - s * q * 0.707], rot: [0, s * PI / 4, 0] }); } post(b, x - 2, 0, z - s * 2, 0.14, 1.6, '#3a3036', 0.14, 5); cone(glow, x - 2, 1.6, z - s * 2, 0.45, 1.3, '#ffa53a', 7); }
    },
  };
  kinds[kind]();
  const heightAt = (d) => { let h = 0; for (const [q, , y] of rows) if (d >= q) h = y; return h; };
  // stairs
  if (kind !== 'grass') for (const x of AISLES) for (const s of [-1, 1]) for (const [d, w, h] of rows) b.box(1.3, 0.05, w, { color: '#f0e2c0', at: [x, h + 0.03, s * (FZ + d + w / 2 + (kind === 'ships' ? 0.45 : 0))] });
  return { seats, heightAt };
}
export const STAND_OF = { germany: 'terrace', australia: 'grass', usa: 'arena', japan: 'gallery', brazil: 'wave', egypt: 'stone', norway: 'logs', france: 'opera', denmark: 'ships' };
