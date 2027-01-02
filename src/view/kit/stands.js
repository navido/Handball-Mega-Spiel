// The kit for the stands of a club. s = makeStands(...), then stands(s) of the stadium file fills it.
// left = at z < 0, far = behind the goal, right = at z > 0, as the child sees them. u = metres along a side, d = metres behind its front edge.
import { AISLES } from '../fans.js';
import { Builder } from '../geo.js';
import { beam, loft, post, quad } from '../shapes.js';
import { nicheOf } from './niche.js';
import { EDGE } from './rules.js';

const { FX, FZ, X0, X1, HALF } = EDGE, PI = Math.PI;
const SIDES = ['left', 'far', 'right'];
const CLIMB = 5.85, FOOT = 0.27; // the fans on the stairs, see fans.js

export function makeStands(tools) {
  const { rnd } = tools, solid = new Builder(), glow = new Builder(), seats = [], rows = { left: [], far: [], right: [] };
  const list = (sides) => (sides === 'all' || !sides ? SIDES : [].concat(sides));
  const at = (side, u, y, d) => (side === 'far' ? [FX + d, y, u] : [u, y, side === 'left' ? -FZ - d : FZ + d]);
  const faceOf = { left: 0, far: -PI / 2, right: PI }, endsOf = (side) => (side === 'far' ? [-HALF, HALF] : [X0, X1]);
  const free = (u, side, m = 0.95) => side === 'far' || AISLES.every((a) => Math.abs(u - a) > m);
  const pick = (c, ...a) => (typeof c === 'function' ? c(...a) : Array.isArray(c) ? c[((a[0] % c.length) + c.length) % c.length] : c);
  const ARC = { round: 7, cut: 1 };
  // gaps = leave the stairs free: the pieces of a side between them
  const spans = (side, p, q, gaps) => { const cuts = gaps && side !== 'far' ? AISLES.filter((a) => a > p && a < q) : [], ends = [p, ...cuts.flatMap((a) => [a - 0.8, a + 0.8]), q]; return ends.filter((_, i) => i % 2 === 0).map((v, i) => [v, ends[i * 2 + 1]]).filter(([v, w]) => w > v); };

  const s = {
    ...tools, solid, glow, seats, at, free, faceOf, endsOf,
    // A block in the coordinates of a side
    box(side, u0, u1, y0, y1, d0, d1, color, b = solid) {
      const p = at(side, (u0 + u1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), l = u1 - u0, w = d1 - d0; b.box(side === 'far' ? w : l, y1 - y0, side === 'far' ? l : w, { color, at: p });
    },
    // One step from d to d + w with its top at h. y0 = lower edge: 0 = solid to the floor, otherwise it floats.
    // gaps: true = not across the stairs.
    // color: '#..' or (number of the block) => colour, blocks are `len` metres long. corner: 'round' | 'cut' | 'square' | false. u: [from, to] = a shorter step
    step(d, w, h, color, { y0 = 0, sides = 'all', corner = 'round', len = 0, u = null, b = solid, gaps = false } = {}) {
      const all = list(sides), over = w < 0.3 && !len ? w * 0.2 : 0; // a narrow edge is a little longer than its step. If both ended in the same place, they would flicker
      for (const side of all) for (const [p, q] of spans(side, ...(u && u[side] ? u[side] : endsOf(side)), gaps)) {
        const n = len ? Math.max(1, Math.round((q - p) / len)) : 1, l = (q - p) / n;
        for (let i = 0; i < n; i++) s.box(side, p + i * l - over / 2, p + (i + 1) * l + over / 2, y0, h, d, d + w, pick(color, i + (side === 'far' ? 13 : 0)), b);
      }
      if (corner && !u) for (const z of [-1, 1]) if (all.includes('far') && all.includes(z < 0 ? 'left' : 'right')) {
        const c = pick(color, 20 + z), from = z > 0 ? 0 : -PI / 2, o = corner === 'square' ? { e: 0, seg: 2 } : { seg: ARC[corner] };
        loft(b, [[y0, d + w, d + w, c], [h, d + w, d + w, c], [h, d, d]], { ...o, at: [FX, 0, z * HALF], from, to: from + PI / 2 });
      }
    },
    // fn(u, side, [x, y, z], face) every `space` metres along the line d behind the front edge
    along(d, space, fn, { sides = 'all', y = 0, u = null } = {}) {
      for (const side of list(sides)) { const [p, q] = u && u[side] ? u[side] : endsOf(side), n = Math.max(1, Math.round((q - p) / space)); for (let i = 0; i < n; i++) { const v = p + (i + 0.5) * (q - p) / n; fn(v, side, at(side, v, y, d), faceOf[side], i); } }
    },
    // A straight bar along the sides at the height y. In front of the first tier it needs gaps: true, otherwise it blocks the stairs
    rail(d, y, color, { sides = 'all', t = 0.1, h = t, b = solid, u = null, gaps = false } = {}) { for (const side of list(sides)) for (const [p, q] of spans(side, ...(u && u[side] ? u[side] : endsOf(side)), gaps)) { s.box(side, p, q, y - h / 2, y + h / 2, d - t / 2, d + t / 2, color, b); } },
    // The chair of tier(): 4 triangles, a chair of two b.box() has 24. For a `seat` function that adds something to it: seat: (p, face, o) => { s.chair(p, face, RED); ... }
    chair([x, h, z], face, color) {
      const sx = Math.sin(face), cz = Math.cos(face), P = (a, b, up) => [x + cz * a + sx * b, h + up, z - sx * a + cz * b]; // a to the side, b to the court
      quad(solid, P(-0.34, -0.2, 0.3), P(0.34, -0.2, 0.3), P(0.34, -0.27, 0.78), P(-0.34, -0.27, 0.78), color); quad(solid, P(-0.34, 0.2, 0.33), P(0.34, 0.2, 0.33), P(0.34, -0.2, 0.3), P(-0.34, -0.2, 0.3), color);
    },
    // Something in both corners beside the goal, see niche.js: a figure, or a hut with fans inside. fn(builder, q, sit), sit(x, y, z) = a place for a fan
    niche: nicheOf(tools, ([x, y, z], face) => seats.push([x, y, z, face, rnd()])),
    // One place for a fan. The feet stand at y.
    seat(side, u, y, d, face = faceOf[side]) { const [x, , z] = at(side, u, 0, d); seats.push([x, y, z, face, rnd()]); },

    // A block of rows with seats, fans and stairs: the usual way to build a stand. Returns { d, y } of its end, where the next one can begin.
    //   at, rows, run, y, rise   first edge, number of rows, depth of a row, height of the first row, height of every further row
    //   color                    of the steps: '#..', a list for the rows, or (row) => colour
    //   seat                     'chair' | 'bench' | 'cushion' | 'log' | 'none' or (place [x, y, z], face, { u, side, row }) => void
    //   paint                    of the seats: '#..', a list for blocks of 8 metres, or (u, row, side) => colour: stripes, waves, letters
    //   space, gap               metres between two places. gap(u, row, side) = true leaves places out
    //   sides, corner, u         see step(). edge = colour of a thin line at the front of every row
    //   float                    thickness of an upper tier that hangs in the air. 0 = solid to the floor
    //   walk                     fans walk up the stairs here. Only the first tier and what follows it without a jump
    tier({ at: d0 = 0, rows: n = 4, run = 0.95, y = 0.6, rise = 0.6, color = '#57616f', seat = 'chair', paint = '#2f6fd0', space = 0.98, gap = null, sides = 'all', corner = 'round', u = null, edge = '', float = 0, stairs = '#f0e2c0', walk = null } = {}) {
      const all = list(sides);
      for (let i = 0; i < n; i++) {
        const d = d0 + i * run, h = y + i * rise, y0 = float ? Math.max(0.1, h - float) : 0, o = { sides: all, corner, u };
        s.step(d, run, h, pick(color, i), { ...o, y0 }); if (edge) s.step(d - 0.04, 0.1, h + 0.02, edge, { ...o, y0: h - 0.14 });
        const colorAt = (v, side) => (typeof paint === 'function' ? paint(v, i, side) : pick(paint, Math.floor((v + 40) / 8.2)));
        const sit = (p, face, v, side) => {
          const [x, , z] = p, sx = Math.sin(face), cz = Math.cos(face);
          if (typeof seat === 'function') seat([x, h, z], face, { u: v, side, row: i });
          else if (seat === 'chair') s.chair([x, h, z], face, colorAt(v, side));
          else if (seat === 'cushion') solid.box(0.7, 0.14, 0.6, { color: colorAt(v, side), at: [x, h + 0.07, z], rot: [0, face, 0] });
          seats.push([x + cz * (rnd() - 0.5) * 0.14, h, z - sx * (rnd() - 0.5) * 0.14, face, rnd()]);
        };
        for (const side of all) {
          const [p, q] = u && u[side] ? u[side] : endsOf(side), m = Math.floor((q - p - 0.3) / space), first = (p + q) / 2 - (m - 1) * space / 2, cuts = side === 'far' ? [] : AISLES.filter((a) => a > p && a < q);
          if (seat === 'bench' || seat === 'log') { // long benches between the stairs
            const ends = [p + 0.1, ...cuts.flatMap((a) => [a - 0.75, a + 0.75]), q - 0.1];
            for (let k = 0; k < ends.length; k += 2) { const l = ends[k + 1] - ends[k]; if (l < 0.5) continue; if (seat === 'bench') { s.box(side, ends[k], ends[k + 1], h + 0.28, h + 0.38, d + run * 0.5 - 0.36, d + run * 0.5 - 0.04, colorAt(ends[k] + l / 2, side)); } else { const c = colorAt(ends[k] + l / 2, side), a = at(side, ends[k], h + 0.16, d + run * 0.5), e = at(side, ends[k + 1], h + 0.16, d + run * 0.5); for (const t of [0.34, 0.22]) beam(solid, t < 0.3 ? [a[0], a[1] + 0.08, a[2]] : a, t < 0.3 ? [e[0], e[1] + 0.08, e[2]] : e, t, c); } }
          }
          for (let k = 0; k < m; k++) { const v = first + k * space; if (free(v, side) && !gap?.(v, i, side)) sit(at(side, v, h, d + run * 0.5), faceOf[side], v, side); }
          for (const a of cuts) s.box(side, a - 0.65, a + 0.65, h, h + 0.05, d + 0.07, d + run - 0.01, stairs);
          const done = rows[side], last = done[done.length - 1];
          if (walk ?? (last ? Math.abs(last[0] + last[1] - d) < 0.12 && h >= last[2] && h - last[2] < 1 : d < 0.1 && h < 1.2)) done.push([d, run, h]);
        }
        if (corner && !u) for (const z of [-1, 1]) if (all.includes('far') && all.includes(z < 0 ? 'left' : 'right')) {
          const mid = d + run * 0.5, r = corner === 'round' ? mid : mid * 0.85, m = Math.floor(r * PI / 2 / space);
          if (corner === 'round') for (let k = 0; k < m; k++) { const a = (k + 0.5) / m * PI / 2, p = [FX + Math.cos(a) * r, h, z * (HALF + Math.sin(a) * r)]; if (!gap?.(99, i, 'corner')) sit(p, -PI / 2 - z * a, 99, 'corner'); }
          if (corner === 'cut') for (let k = 0, c = Math.floor(mid * 1.3 / space); k < c; k++) { const t = (k + 0.5) / c, p = [FX + mid * (1 - t), h, z * (HALF + mid * t)]; if (!gap?.(99, i, 'corner')) sit(p, -PI / 2 - z * PI / 4, 99, 'corner'); }
          if (corner === 'square') for (let v = space * 0.6; v < mid - 0.5; v += space) for (const turn of [0, 1]) if (!gap?.(99, i, 'corner')) sit(turn ? [FX + mid, h, z * (HALF + v)] : [FX + v, h, z * (HALF + mid + 0.08)], turn ? -PI / 2 : z < 0 ? 0 : PI, 99, 'corner');
        }
      }
      return { d: d0 + n * run, y: y + (n - 1) * rise };
    },
    // A bar of light along the sides, for example on the front of an upper tier. color: '#..' or (number of the piece) => colour, pieces are `len` metres long
    ribbon(d, y, h, color, { sides = 'all', len = 0, corner = false } = {}) { s.step(d, 0.08, y + h, color, { y0: y, sides, corner, len, b: glow }); },
    // A wall, a front or a railing that follows the stands
    front(d, y0, y1, color, { sides = 'all', corner = false, w = 0.16, len = 0, gaps = false } = {}) { s.step(d, w, y1, color, { y0, sides, corner, len, gaps }); },
    // A cloth with n stripes that hangs over a railing
    drape(side, u0, u1, y, h, d, colors) { const c = [].concat(colors), l = (u1 - u0) / c.length; c.forEach((k, i) => { const e = side === 'left' ? 1 : -1, a = u0 + i * l, z = d - 0.03; const P = (u, v) => at(side, u, v, z); if (e > 0) quad(solid, P(a, y - h), P(a + l, y - h), P(a + l, y), P(a, y), k); else quad(solid, P(a + l, y - h), P(a, y - h), P(a, y), P(a + l, y), k); }); },
    flag(x, y, z, color, size = 1) { post(solid, x, y, z, 0.07, 3.4 * size, '#f4f1e8', 0.05, 4); quad(solid, [x, y + 1.9 * size, z], [x - 0.5, y + 1.7 * size, z + 2.4 * size], [x - 0.5, y + 3.2 * size, z + 2.4 * size], [x, y + 3.4 * size, z], color); },
    // fn(x, z, side -1 | 1) for the two corners behind the goal. x, z = the inner corner. Free only when no tier has a corner there
    corners(fn) { for (const z of [-1, 1]) fn(FX, z * HALF, z); },
    // Two video walls in the corners with a live picture and the score, see wall.js. The corners must be free up to 8 m. They cost 4 draw calls
    screens(color = '#232c50') { s.video = true; s.corners((x, z, q) => { solid.box(1, 7.4, 1, { color, at: [x + 3.8, 3.7, z + q * 3.8] }); solid.box(0.5, 4, 6.8, { color: '#0d1430', at: [x + 3, 5.6, z + q * 3], rot: [0, -q * PI / 4, 0] }); }); },
    video: false,
  };

  const heightOn = (side, d) => { let h = 0; for (const [q, , y] of rows[side]) if (d >= q) h = y; return h; };
  const climbOf = (side) => { const r = rows[side], l = r[r.length - 1]; return l ? Math.max(0, Math.min(CLIMB, l[0] + l[1] - FOOT - 0.4)) : 0; };
  s.result = () => ({
    seats, video: s.video, rows,
    // side: -1 = left, 1 = right, otherwise the higher one
    heightAt: (d, side = 0) => (side < 0 ? heightOn('left', d) : side > 0 ? heightOn('right', d) : Math.max(heightOn('left', d), heightOn('far', d), heightOn('right', d))),
    climb: (side) => climbOf(side < 0 ? 'left' : 'right'), // how far the fans walk up
  });
  return s;
}

// Which places are taken. The same fans come first every time, so more fans only fill free places. Friends sit together, and the front rows fill first.
export function seated(seats, share) {
  const noise = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const rank = seats.map(([x, , z, , r]) => { const d = Math.max(x - FX, Math.abs(z) - FZ); return 0.5 * noise(Math.round(x / 2.6), Math.round(z / 2.6)) + 0.42 * r + 0.02 * d; });
  const order = seats.map((_, i) => i).sort((a, b) => rank[a] - rank[b] || a - b), take = new Set(order.slice(0, Math.round(seats.length * share)));
  return seats.filter((_, i) => take.has(i));
}
