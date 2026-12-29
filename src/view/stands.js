// The stands: one kind per country. All leave the court, the boards and the stairs of the walking fans free.
// A kind returns the seats [x, y, z, face, random] and the height of its steps for the fans on the stairs.
// d = metres behind the front edge of the stands. The long sides go from x = -16 to 25, the far side is behind the goal.
import { CylinderGeometry } from 'three';
import { acacia, beam, cone, fir, loft, onion, palm, post, quad } from './shapes.js';
import { AISLES } from './fans.js';

const L = 20, W = 10, X0 = -16, X1 = 25, FX = L + 5.18, FZ = W + 5.18, HALF = 15.1; // front edges
const PI = Math.PI;
const log = (len, r = 0.24) => new CylinderGeometry(r, r, len, 9);

export function buildSeats(kind, b, glow, look, shirts) {
  const seats = [];
  let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  // one step. color: '#..' or (number of the block) => colour, blocks are len metres long
  const step = (d, w, h, color, { y0 = 0, corner = true, len = 0, to = b } = {}) => {
    // A narrow edge is a little longer than its step. If both ended in the same place, they would flicker.
    const over = w < 0.3 && !len ? w * 0.2 : 0, h2 = h - y0, y = y0 + h2 / 2, c = (i) => (typeof color === 'function' ? color(i) : color);
    for (const s of [-1, 1]) {
      const n = len ? Math.round((X1 - X0) / len) : 1, l = (X1 - X0) / n;
      for (let i = 0; i < n; i++) to.box(l + over, h2, w, { color: c(i), at: [X0 + (i + 0.5) * l, y, s * (FZ + d + w / 2)] });
      if (corner) loft(to, [[y0, d + w, d + w, c(20 + s)], [h, d + w, d + w, c(20 + s)], [h, d, d]], { seg: 7, at: [FX, 0, s * HALF], from: s > 0 ? 0 : -PI / 2, to: s > 0 ? PI / 2 : 0 });
    }
    const n = len ? Math.round(HALF * 2 / len) : 1, l = HALF * 2 / n;
    for (let i = 0; i < n; i++) to.box(w, h2, l + over, { color: c(i + 13), at: [FX + d + w / 2, y, -HALF + (i + 0.5) * l] });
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
    // Standing terrace of a working harbour: steep, packed, yellow barriers, containers in the corners.
    terrace() {
      rows = regular(8, 0.79, 0.6, 0.64);
      rows.forEach(([d, w, h], i) => { step(d + 0.04, w, h, i % 2 ? '#66707e' : '#57616f', { corner: false }); step(d, 0.13, h + 0.02, '#ffc22e', { y0: h - 0.16, corner: false }); sit(d + 0.4, h, 0.97, { space: 0.78, corner: false }); });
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
      for (const s of [-1, 1]) { const x = FX + 3, z = s * (HALF + 3); b.box(1, 7.4, 1, { color: '#232c50', at: [x + 0.8, 3.7, z + s * 0.8] }); b.box(0.5, 4, 6.8, { color: '#0d1430', at: [x, 5.6, z], rot: [0, -s * PI / 4, 0] }); } // the frames of the video walls, see wall.js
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

    // A camp in the desert: sand steps full of carpets and cushions, striped tents at the back, camels in the corners.
    camp() {
      rows = regular(5, 1.24, 0.6, 0.81);
      const red = '#b3202e', blue = '#1295a0', night = '#33348c', orange = '#ee7a22', cream = '#fbeecb';
      const dye = [[red, cream, orange], [night, cream, orange], [blue, cream, red], [red, cream, night], [night, cream, blue], [orange, cream, night]];
      const at = (s, u, y, d) => (s ? [u, y, s * (FZ + d)] : [FX + d, y, u]), face = (s) => (s ? (s < 0 ? 0 : PI) : -PI / 2); // u along the stand
      // a carpet from u0 to u1: it lies on a step and hangs over the edge, with borders and two diamonds
      const rug = (s, u0, u1, d, w, h, c, hang) => {
        const e = d - 0.03, y = h + 0.03, l = u1 - u0, front = (p, q, y0, y1, color, out = 0) => quad(b, at(s, u0 + p * l, y0, e - out), at(s, u0 + q * l, y0, e - out), at(s, u0 + q * l, y1, e - out), at(s, u0 + p * l, y1, e - out), color);
        for (const [p, q, k] of [[0, 0.09, 2], [0.09, 0.91, 0], [0.91, 1, 2]]) quad(b, at(s, u0 + p * l, y, e), at(s, u0 + q * l, y, e), at(s, u0 + q * l, y, d + w), at(s, u0 + p * l, y, d + w), c[k]);
        if (!hang) return;
        for (const [p, q, k] of [[0, 0.07, 2], [0.07, 0.12, 1], [0.12, 0.88, 0], [0.88, 0.93, 1], [0.93, 1, 2]]) front(p, q, y - hang, y, c[k]);
        front(0, 1, y - hang, y - hang + 0.1, c[1], 0.01);
        for (const q of [0.33, 0.67]) { const m = u0 + q * l, v = y - hang / 2 + 0.05, f = e - 0.02; quad(b, at(s, m, v - 0.18, f), at(s, m + 0.24, v, f), at(s, m, v + 0.18, f), at(s, m - 0.24, v, f), c[1]); }
      };
      const parts = (s) => (s ? [[X0, -9.3, 2], [-7.7, 4.7, 4], [6.3, 18.7, 4], [20.3, X1, 2]] : [[-HALF, HALF, 10]]); // between the stairs
      rows.forEach(([d, w, h], i) => {
        step(d, w, h, i % 2 ? '#cf9a5c' : '#dba96a', { corner: false });
        for (const s of [-1, 0, 1]) for (const [p, q, n] of parts(s)) for (let k = 0; k < n; k++) { // one group of friends on every carpet
          const l = (q - p) / n, u0 = p + k * l + 0.12 + rnd() * 0.3, u1 = p + (k + 1) * l - 0.12 - rnd() * 0.3, many = Math.floor((u1 - u0) / 0.7), c = dye[(k + i * 2 + s + 1) % 6], empty = rnd() < 0.5 ? Math.floor(rnd() * many) : -1;
          rug(s, u0, u1, d, w - 0.1, h, c, i ? 0.56 : 0); // the boards hide the edge of the first step
          for (let m = 0; m < many; m++) { const [x, , z] = at(s, u0 + (m + 0.5) * (u1 - u0) / many + (rnd() - 0.5) * 0.12, 0, d + 0.5 + rnd() * 0.15); if (m !== empty) seats.push([x, h, z, face(s), rnd()]); else loft(b, [[0, 0.24, 0.24], [0.17, 0.36, 0.36], [0.34, 0.1, 0.1]], { seg: 6, color: c[2], at: [x, h + 0.03, z] }); } // a free place has a cushion
        }
      });
      const lantern = (x, y, z, k = 1) => { loft(glow, [[-0.62 * k, 0.1, 0.1, '#ffb52e'], [-0.36 * k, 0.27 * k, 0.27 * k, '#ffe48a'], [-0.08 * k, 0.16 * k, 0.16 * k]], { seg: 6, at: [x, y, z] }); cone(b, x, y - 0.12 * k, z, 0.24 * k, 0.3 * k, '#a8641c', 6); post(b, x, y - 0.72 * k, z, 0.14 * k, 0.12 * k, '#a8641c', 0.14 * k, 6); };
      // tents: open to the court, their front edge is above the heads of the last row. The cloth hangs from poles
      const D0 = 4.75, D1 = 8.7, low = 5.85, stripe = [0, 0, 1, 2, 1];
      const tent = (s, u, w, c, top, poles) => {
        const n = poles * 10, mid = (D0 + D1) / 2, ridge = (i) => { const v = Math.abs((i % 10) / 5 - 1); return low + 0.3 + (top - low - 0.3) * (1 - v) ** 1.35; }, X = (i) => u - w / 2 + i * w / n;
        const end = (i) => (i % n ? 0 : 0.25); // the corners are pulled down
        const line = (i) => [[low - 0.45 - end(i), D0], [low - end(i), D0], [low + (ridge(i) - low) * 0.4, D0 + 1.05], [ridge(i), mid], [low - end(i), D1], [3.8, D1]];
        for (let i = 0; i < n; i++) { const p = line(i), q = line(i + 1), color = c[stripe[i % 5]]; for (let k = 0; k < 5; k++) quad(b, at(s, X(i), ...p[k]), at(s, X(i + 1), ...q[k]), at(s, X(i + 1), ...q[k + 1]), at(s, X(i), ...p[k + 1]), k ? color : c[i % 2 ? 1 : 2]); }
        const pole = (i, d, y, h) => { const [x, , z] = at(s, X(i), 0, d); post(b, x, y, z, 0.09, h, '#7a4a28', 0.07, 5); return [x, y + h, z]; };
        for (let i = 0; i <= n; i += 10) pole(i, D0 + 0.05, 3.84, low - 4);
        for (let i = 5; i < n; i += 10) b.ball(0.2, { color: '#ffd23f', at: pole(i, mid, 3.8, top - 3.3) }, 6, 4);
        rug(s, u - w / 2 + 0.2, u + w / 2 - 0.2, 6.25, 2.3, 3.84, c, 0);
        for (let q = u - w / 2 + 0.6; q < u + w / 2 - 0.4; q += 0.8) if (rnd() < 0.85) { const [x, , z] = at(s, q, 0, 6.9); seats.push([x, 3.86, z, face(s), rnd()]); }
        for (let i = 5; i < n; i += 10) { const [x, , z] = at(s, X(i), 0, D0 + 0.2); lantern(x, low - 0.3, z, 0.8); }
      };
      const camp = (s) => (s ? [[-12.9, 5.6, dye[1], 8.2, 1], [-1.5, 10, dye[0], 8.5, 2], [12.5, 10, dye[2], 8.3, 2]] : [[-10.6, 6.4, dye[2], 8.3, 1], [0, 11, dye[0], 8.7, 2], [10.6, 6.4, dye[1], 8.3, 1]]);
      for (const s of [-1, 0, 1]) camp(s).forEach(([u, w, c, top, poles], i, all) => {
        tent(s, u, w, c, top, poles); if (!all[i + 1]) return;
        const from = u + w / 2, to = all[i + 1][0] - all[i + 1][1] / 2, n = 4, p = (k) => at(s, from + (to - from) * k / n, low - 0.1 - Math.sin(k / n * PI) * 0.35, D0 + 0.05); // a string with lanterns
        for (let k = 0; k < n; k++) { beam(b, p(k), p(k + 1), 0.05, '#7a4a28'); if (k) lantern(...p(k), 0.7); }
      });
      for (const s of [-1, 1]) { // a resting camel on a dune, with palms
        const cx = FX + 2.8, cz = s * (HALF + 2.8), base = 2.2;
        b.box(6.2, base, 6.2, { color: '#dba96a', at: [FX + 3.1, base / 2, s * (HALF + 3.1)] });
        loft(b, [[base - 0.05, 4.7, 4.7, '#e3b878'], [3.9, 6.2, 6.2]], { e: 0, seg: 6, from: s > 0 ? 0 : -PI / 2, to: s > 0 ? PI / 2 : 0, at: [FX, 0, s * HALF] });
        // f forward, q to its side that looks at the court
        const turn = 1.05, fx = Math.cos(turn), fz = -s * Math.sin(turn), P = (f, y, q) => [cx + f * fx - q * Math.sin(turn), base + y, cz + f * fz - s * q * Math.cos(turn)], rot = [0, s * turn, 0];
        const fur = '#b8703a', dark = '#8a4f28', ball = (r, f, y, q, scale, color = fur, u = 8, v = 6) => b.ball(r, { color, at: P(f, y, q), scale, rot }, u, v);
        ball(1, 0, 0.95, 0, [1.75, 0.92, 0.95]); ball(0.8, -0.1, 1.95, 0, [0.95, 0.95, 0.72]);
        for (const q of [-0.7, 0.7]) { ball(0.4, 1.05, 0.3, q, [1.7, 0.75, 0.8], dark); ball(0.45, -1, 0.35, q, [1.7, 0.8, 0.8], dark); }
        const neck = [[1.3, 1, 0], [2.05, 1.15, 0], [2.4, 1.9, 0], [2.4, 2.9, 0]]; for (let i = 0; i < 3; i++) { beam(b, P(...neck[i]), P(...neck[i + 1]), 0.62 - i * 0.07, fur); ball(0.36 - i * 0.03, neck[i + 1][0], neck[i + 1][1], 0, [1, 1, 1], fur, 7, 5); }
        ball(0.46, 2.55, 3.15, 0, [1.15, 0.9, 0.9]); ball(0.34, 3.05, 2.98, 0, [1.25, 0.85, 0.95], '#dba070');
        for (const q of [-1, 1]) { ball(0.15, 2.72, 3.36, q * 0.32, [1, 1, 1], '#ffffff', 7, 5); ball(0.09, 2.78, 3.38, q * 0.42, [1, 1, 1], '#1d1a22', 6, 4); ball(0.17, 2.25, 3.55, q * 0.3, [0.6, 1.2, 0.6], dark, 6, 4); }
        // saddle blanket over the hump, with golden fringes
        const cut = [[-1.12, 0.45], [-1.1, 0.65], [-1.02, 1.4], [-0.72, 2.2], [0, 2.82], [0.72, 2.2], [1.02, 1.4], [1.1, 0.65], [1.12, 0.45]], sheet = [red, cream, blue, orange, blue, cream, red];
        const S = (i, k) => { const f = i / 7 * 1.7 - 0.85, [q, y] = cut[k]; return P(f - 0.1, y > 1.4 ? 1.4 + (y - 1.4) * Math.sqrt(1 - (f / 1.05) ** 2) : y, q); };
        for (let i = 0; i < 7; i++) for (let k = 0; k < 8; k++) quad(b, S(i, k), S(i + 1, k), S(i + 1, k + 1), S(i, k + 1), k % 7 ? sheet[i] : '#ffd23f');
        palm(b, FX + 5.2, s * (HALF + 5), 0.72, 3); palm(b, FX + 2.4, s * (HALF + 5.7), 0.55, 3);
      }
    },

    // Steps of red earth with coloured cloths, sunshades of grass, drums, and acacias in the corners.
    savanna() {
      rows = regular(6, 1.04, 0.6, 0.62);
      const cloth = ['#b3202e', '#1f7a3a', '#ff9a2e', '#2f5fb0', '#ffd23f'];
      rows.forEach(([d, w, h], i) => {
        step(d, w, h, i % 2 ? '#c4804a' : '#b8733e');
        along(d + 0.52, 2.05, (x, z, f, s) => { if (s && !free(x)) return; const c = Math.floor(rnd() * 5); b.box(s ? 1.7 : 0.8, 0.08, s ? 0.8 : 1.7, { color: cloth[c], at: [x, h + 0.04, z] }); b.box(s ? 0.3 : 0.84, 0.12, s ? 0.84 : 0.3, { color: cloth[(c + 2) % 5], at: [x, h + 0.06, z] }); });
        sit(d + 0.5, h, 0.82, { space: 0.92 });
      });
      for (const [i, sp] of [[2, 8.2], [5, 5.9]]) along(rows[i][0] + 0.5, sp, (x, z, f, s) => { if (s && !free(x)) return; const y = rows[i][2]; post(b, x, y, z, 0.07, 2.7, '#6b4428', 0.06, 5); loft(b, [[2.3, 1.5, 1.5, '#d8b25a'], [2.65, 0.8, 0.8, '#c49a44'], [3.1, 0, 0]], { seg: 10, at: [x, y, z] }); });
      for (const s of [-1, 1]) {
        acacia(b, FX + 5.4, s * (HALF + 5.4), 0.85, 1.4); acacia(b, FX + 7.4, s * (HALF + 2.2), 0.7, 1.4);
        for (let i = 0; i < 3; i++) { const x = FX - 0.35, z = s * (HALF - 0.9) - s * i * 1.1; post(b, x + 1.2, 1.2, z, 0.3, 0.85, cloth[i], 0.42, 10); post(b, x + 1.2, 2.05, z, 0.43, 0.06, '#fff2d8', 0.43, 10); }
      }
    },

    // A palace: pink and white steps, a hall of arches behind the last row, small domes and strings of flowers.
    palace() {
      rows = regular(5, 0.98, 0.62, 0.62);
      const pad = ['#e83e8c', '#ff8a2e', '#1f9a9a', '#7a3fc4', '#ffc23a'];
      rows.forEach(([d, w, h], i) => { step(d, w, h, i % 2 ? '#f7dccb' : '#efb6bf'); along(d + 0.52, 0.98, (x, z, f, s) => { if (!s || free(x)) b.box(0.7, 0.14, 0.7, { color: pad[Math.floor(((s ? x : z) + 40) / 4.1) % 5], at: [x, h + 0.07, z] }); }); sit(d + 0.5, h, 0.84, { space: 0.98 }); });
      const D = 5.5, foot = 3.1, top = 6.1; // the gallery
      step(4.9, 1.7, foot + 0.18, '#fff4e4'); sit(5.95, foot + 0.18, 0.6, { corner: false, space: 1.1 });
      along(D - 0.5, 2.05, (x, z) => { post(b, x, foot, z, 0.16, top - foot, '#fff4e4', 0.16, 8); });
      along(D - 0.5, 4.1, (x, z, f, s) => { onion(b, s ? x + 2.05 : x, top + 0.42, s ? z : z + 2.05, 0.55, '#fffaf2', '#ffc23a', 10); });
      rail(D - 0.5, top, '#fff4e4', b, 0.42); rail(D - 0.5, top + 0.3, '#ffc23a', b, 0.2); rail(D - 0.62, foot + 0.72, '#ffc23a', b, 0.12);
      along(D - 0.72, 2.05, (x, z, f, s) => { // flowers hang between the columns
        const at = (u) => (s ? [x + u, top - 0.3 - 0.45 * Math.sin((u / 2.05) * PI), z] : [x, top - 0.3 - 0.45 * Math.sin((u / 2.05) * PI), z + u]);
        for (let k = 0; k < 5; k++) b.ball(0.15, { color: k % 2 ? '#ff8a2e' : '#ffc23a', at: at(0.2 + k * 0.41) }, 6, 4);
        const [p, , q] = at(1.025); glow.ball(0.2, { color: '#ffe6a8', at: [p, top - 1.15, q], scale: [1, 1.3, 1] }, 7, 5);
      });
      for (const s of [-1, 1]) { const x = FX + 5.6, z = s * (HALF + 5.6); post(b, x, 0, z, 1.7, 7.4, '#fff4e4', 1.6, 12); post(b, x, 7.3, z, 2, 0.4, '#ffc23a', 2, 12); onion(b, x, 7.6, z, 1.7, '#fffaf2', '#ffc23a', 14); }
    },

    // Black columns of basalt with woollen blankets. Lava glows between the steps.
    basalt() {
      rows = regular(5, 1.24, 0.6, 0.72);
      const stone = ['#3e4356', '#343848', '#4a4f64'], wool = ['#f0ede4', '#c8ccd8', '#d8362e', '#5f86b8', '#e8d8b8'];
      rows.forEach(([d, w, h], i) => {
        step(d + 0.25, w, h, i % 2 ? '#4a4f64' : '#42475a', { corner: false });
        if (i) { step(d + 0.13, 0.1, h - 0.2, '#ff7a2e', { y0: h - 0.32, corner: false, to: glow }); }
        along(d + 0.76, 1.37, (x, z, f, s) => { if (s && !free(x)) return; post(b, x, h - 0.1, z, 0.62, 0.18 + 0.1 * rnd(), stone[Math.floor(rnd() * 3)], 0.62, 6); if (rnd() < 0.6) b.box(0.74, 0.08, 0.74, { color: wool[Math.floor(rnd() * 5)], at: [x, h + 0.2, z] }); });
        sit(d + 0.76, h + 0.12, 0.8, { space: 0.95, corner: false });
      });
      along(6.95, 1.37, (x, z) => post(b, x, 0, z, 0.72, 4.3 + 1.9 * rnd(), stone[Math.floor(rnd() * 3)], 0.72, 6));
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) for (let k = 0; k < 6 - i; k++) { const n = i + k; post(b, FX + 0.8 + i * 1.12, 0, s * (HALF + 0.9 + k * 1.12 + (i % 2) * 0.4), 0.66, 1.2 + n * 0.75 + rnd() * 0.5, stone[(i * 2 + k) % 3], 0.66, 6); }
        const x = FX + 1.4, z = s * (HALF + 1.6); post(b, x, 1.4, z, 0.5, 1.5, '#2b2b34', 0.8, 8); cone(glow, x, 2.8, z, 0.62, 1.7, '#ff7a2e', 8); cone(glow, x, 2.8, z, 0.36, 1.15, '#ffe27a', 8);
      }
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
        for (let i = 2; i < n - 1; i++) { const e = edge(i, 0.72); const [x, y, z] = P(e[0], e[1], e[2] - 0.12 - (i % 2) * 0.04); b.add(log(0.12, 0.5), { color: paint[i % 4], at: [x, y, z], rot: turn ? [0, 0, PI / 2] : [PI / 2, 0, 0] }); }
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
  if (kind !== 'grass') for (const x of AISLES) for (const s of [-1, 1]) for (const [d, w, h] of rows) b.box(1.3, 0.05, w, { color: '#f0e2c0', at: [x, h + 0.03, s * (FZ + d + w / 2 + ({ ships: 0.45, basalt: 0.25 }[kind] || 0))] });
  return { seats, heightAt };
}
export const STAND_OF = { germany: 'terrace', australia: 'grass', usa: 'arena', japan: 'gallery', brazil: 'wave', kenya: 'savanna', egypt: 'camp', india: 'palace', iceland: 'basalt', norway: 'logs', france: 'opera', denmark: 'ships' };
