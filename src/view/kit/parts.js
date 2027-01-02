// Building parts for the stadiums of the clubs. Every part goes into a Builder, so parts never add a draw call.
// See "Stadiums of the clubs" in docs/architecture.md. Metres, y is up. A colour is '#rrggbb'.
//
// Walls: a wall is given by two points [x, z], from its left to its right end, as somebody sees it who stands in front of it.
// In the coordinates of a wall x runs from the left end, y is up and z points out of the wall, to the viewer.
import * as THREE from 'three';
import { Builder, linear } from '../geo.js';
import { beam, cone, dice, loft, onion, post, quad } from '../shapes.js';

export { Builder };
export { acacia, beam, boat, cone, dice, disc, eiffel, field, fir, house, loft, onion, palm, post, quad, tree } from '../shapes.js';

const PI = Math.PI;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

// ---- tools

// Builds with fn at the origin and then moves, turns (radians about y) and scales it. b: a Builder or a list of them, fn gets the same.
// turn: 0 = the front (+z) looks to +z, -PI / 2 = to -x, where the fans come from.
//   turn      local +z (the front) points to    local +x points to
//   0         +z                                +x
//   PI / 2    +x                                -z
//   PI        -z                                -x
//   -PI / 2   -x, to the fans                   +z
// rot: [x, y, z] in radians, tilts it before it is turned, in the same way as `rot` of b.box() and b.ball(). [0.3, 0, 0] = nods to the front, [0, 0, 0.3] = leans to its -x
export function put(b, { at = [0, 0, 0], turn = 0, scale = 1, rot = null }, fn) {
  const tip = rot && new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)), list = [].concat(b), start = list.map((q) => q.size), c = Math.cos(turn), s = Math.sin(turn), [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale];
  fn(b);
  list.forEach((q, k) => {
    const { p, n } = q;
    if (tip) for (let i = start[k] * 3; i < p.length; i += 3) { // scale and tilt first, then the loop below only turns and moves
      A.set(p[i] * sx, p[i + 1] * sy, p[i + 2] * sz).applyMatrix4(tip).toArray(p, i); A.set(n[i] / sx, n[i + 1] / sy, n[i + 2] / sz).normalize().applyMatrix4(tip).toArray(n, i);
      const x = p[i], z = p[i + 2], u = n[i], w = n[i + 2]; p[i] = c * x + s * z + at[0]; p[i + 1] += at[1] || 0; p[i + 2] = c * z - s * x + at[2]; n[i] = c * u + s * w; n[i + 2] = c * w - s * u;
    } else for (let i = start[k] * 3; i < p.length; i += 3) {
      const x = p[i] * sx, z = p[i + 2] * sz; p[i] = c * x + s * z + at[0]; p[i + 1] = p[i + 1] * sy + (at[1] || 0); p[i + 2] = c * z - s * x + at[2];
      const u = n[i] / sx, v = n[i + 1] / sy, w = n[i + 2] / sz, l = Math.hypot(u, v, w) || 1; n[i] = (c * u + s * w) / l; n[i + 1] = v / l; n[i + 2] = (c * w - s * u) / l;
    }
  });
}

// The same thing in many places: fn builds it once, then it is only copied, which is much faster than building it again.
// list: [{ at, turn, scale, light }], light = brightness, for a little variety
export function copies(b, list, fn) {
  const one = new Builder(); fn(one);
  for (const { light = 1, ...where } of list) {
    const k = b.size;
    put(b, where, () => { for (const key of ['p', 'n']) for (const v of one[key]) b[key].push(v); for (const v of one.c) b.c.push(v * light); });
    for (const i of one.i) b.i.push(i + k);
  }
}

// Builds in the coordinates of a wall. fn(b, length)
export function onWall(b, [from, to], fn, y = 0) {
  const dx = to[0] - from[0], dz = to[1] - from[1];
  put(b, { at: [from[0], y, from[1]], turn: Math.atan2(-dz, dx) }, (q) => fn(q, Math.hypot(dx, dz)));
}

// The four walls of a block. The TV flight sees front (-x, with the entrance) and side (+z) well, far (-z) a little, rear (+x) hardly.
export const wallsOf = (x0, z0, x1, z1) => ({ front: [[x0, z0], [x0, z1]], side: [[x0, z1], [x1, z1]], rear: [[x1, z1], [x1, z0]], far: [[x1, z0], [x0, z0]] });

// n angles that cut a round outline (see loft() in shapes.js) into pieces of the same length, from 0 to 2 pi
function evenly(n, rx, rz, e) {
  const N = 720, at = (i) => { const a = i / N * PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / e) * rx, Math.sign(s) * Math.abs(s) ** (2 / e) * rz]; }, way = [0], out = [];
  for (let i = 1; i <= N; i++) { const [a, b] = [at(i - 1), at(i)]; way.push(way[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  for (let k = 0, i = 0; k < n; k++) { const goal = way[N] * k / n; while (way[i + 1] < goal) i++; out.push((i + (goal - way[i]) / (way[i + 1] - way[i] || 1)) / N * PI * 2); }
  return [...out, PI * 2];
}
// A round plan: n points [x, z] with the same distance, the first one at +x, then +z, -x, -z. e: 2 = ellipse, 4 = a rounded rectangle, 8 = almost a rectangle.
// Two neighbours [ring[i + 1], ring[i]] are a wall that looks to the outside, [ring[i], ring[i + 1]] one that looks to the inside.
export const ringOf = (n, { x = 0, z = 0, rx = 20, rz = rx, e = 2 } = {}) => evenly(n, rx, rz, e).slice(0, n).map((a) => { const c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** (2 / e) * rx, z + Math.sign(s) * Math.abs(s) ** (2 / e) * rz]; });

// The same kind of plan with straight walls: a rectangle from x0 to x1 and -z to z without its corners, 8 points. cut = metres that are missing at a corner.
// One line for all plans of a house: terraces, the path around it, the roof inside. Wall 2 is the long side, 3 the corner beside the entrance, 4 the front.
export const cutOf = (x0, x1, z, cut) => [[x1, cut - z], [x1, z - cut], [x1 - cut, z], [x0 + cut, z], [x0, z - cut], [x0, cut - z], [x0 + cut, -z], [x1 - cut, -z]];
// The walls between the points of such a plan. All look to the outside: for (const wall of sidesOf(plan)) arcade(b, wall)
export const sidesOf = (pts) => pts.map((p, i) => [pts[(i + 1) % pts.length], p]);
// A star for extrude(), the first tip is at the top. r, q = radius of the tips and of the corners between them. With axis 'y' it is the plan of a fort
export const starOf = (n = 5, r = 1, q = r * 0.45) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI, l = i % 2 ? q : r; return [Math.sin(a) * l, Math.cos(a) * l]; });

// Flat face with any number of corners around the first one. It looks to `normal`. tris: other triangles than a fan
export function face(b, pts, normal, color, tris = null) {
  const col = linear(color), k = b.size;
  for (const q of pts) b._vertex(q[0], q[1], q[2], normal[0], normal[1], normal[2], col);
  for (const [i, j, l] of tris || pts.slice(2).map((_, i) => [0, i + 1, i + 2])) {
    A.fromArray(pts[i]); B.fromArray(pts[j]).sub(A); C.fromArray(pts[l]).sub(A); B.cross(C);
    if (B.x * normal[0] + B.y * normal[1] + B.z * normal[2] > 0) b.i.push(k + i, k + j, k + l); else b.i.push(k + i, k + l, k + j);
  }
}

// ---- solids

export const block = (b, x0, y0, z0, x1, y1, z1, color) => b.box(x1 - x0, y1 - y0, z1 - z0, { color, at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });

// A flat outline becomes a solid: a stepped gable, a lion, a letter, a star. pts = [[u, v], ...] without crossings, holes = more outlines.
// axis 'z': u = x, v = y. 'x': u = z, v = y. 'y': u = x, v = z, so the outline is a floor plan. from, to = along the axis
export function extrude(b, pts, { axis = 'z', from = 0, to = 1, color = '#ffffff', edge = color, holes = [] } = {}) {
  const at = { z: (u, v, w) => [u, v, w], x: (u, v, w) => [w, v, u], y: (u, v, w) => [u, w, v] }[axis], rings = [pts, ...holes];
  const flat = rings.flat(), tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), holes.map((h) => h.map(([x, y]) => new THREE.Vector2(x, y))));
  for (const w of [from, to]) face(b, flat.map(([u, v]) => at(u, v, w)), at(0, 0, (w === to) === (to > from) ? 1 : -1), color, tris);
  rings.forEach((ring, r) => {
    const sign = Math.sign(THREE.ShapeUtils.area(ring.map(([x, y]) => ({ x, y })))) * (r ? -1 : 1);
    ring.forEach(([u, v], i) => {
      const [p, q] = ring[(i + 1) % ring.length], l = Math.hypot(p - u, q - v); if (l < 1e-6) return;
      face(b, [at(u, v, from), at(p, q, from), at(p, q, to), at(u, v, to)], at((q - v) / l * sign, (u - p) / l * sign, 0), edge);
    });
  });
}

// A chain of beams through points [x, y, z]. closed = back to the first one
export function path(b, pts, width, color, closed = false) { for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) beam(b, pts[i], pts[(i + 1) % pts.length], width * (i % 2 ? 0.98 : 1), color); }
// Points of an arch from p to q, rise = metres above the line between them. flat = a parabola, otherwise half of an ellipse
export const arcOf = (p, q, rise, n = 10, flat = false) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI, t = flat ? i / n : (1 - Math.cos(a)) / 2; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + rise * (flat ? 4 * t * (1 - t) : Math.sin(a)), p[2] + (q[2] - p[2]) * t]; });
export const arch = (b, p, q, rise, width, color, n = 10, flat = false) => path(b, arcOf(p, q, rise, n, flat), width, color);

// A smooth round body for animals, food, cushions and everything soft. at = its middle, half = [x, y, z] half sizes, or one number for a ball.
// e: 2 = egg, 3 to 4 = fuller and boxier, like a cushion or a loaf, 1.3 = almost a diamond. taper: 0.4 = narrow at the top like a pear, -0.4 = narrow at the bottom.
// rot = tilt [x, y, z] in radians. low = nothing of it goes below this height: -0.5 for a body that lies on the ground. It costs about 2 * seg * rows triangles
export function blob(b, at, half, color, { e = 2, seg = 18, rows = 12, taper = 0, rot = [0, 0, 0], low = -Infinity } = {}) {
  const k = b.size * 3, { p, n } = b, H = Array.isArray(half) ? half : [half, half, half], tilt = new THREE.Euler(...rot);
  b.ball(1, { color }, seg, rows);
  for (let i = k; i < p.length; i += 3) {
    const v = [p[i], p[i + 1], p[i + 2]], m = v.reduce((s, q) => s + Math.abs(q) ** e, 0) ** (-1 / e), [x, y, z] = v.map((q) => q * m), [gx, gy, gz] = [x, y, z].map((q) => Math.sign(q) * Math.abs(q) ** (e - 1)), w = 1 - taper * y;
    A.set(x * w * H[0], y * H[1], z * w * H[2]).applyEuler(tilt); p[i] = A.x + at[0]; p[i + 1] = Math.max(low, A.y + at[1]); p[i + 2] = A.z + at[2];
    A.set(gx / w / H[0], (gy + taper / w * (x * gx + z * gz)) / H[1], gz / w / H[2]).normalize().applyEuler(tilt).toArray(n, i);
  }
}
// A round bar through points [x, y, z], like path(), which is square: pencils, horns, tusks, tails, spouts, handles, pipes, necks, legs. arcOf() gives the points of a curve.
// r = radius, top = radius at the last point, or r = a list with a radius for every point. color: '#..' or a list for the pieces.
// seg = corners around it: from 7 on it is smooth, 3 to 6 have edges, like a pencil. tip = length of a point at the end, point = its colour
export function tube(b, pts, r, color, { top = r, seg = 8, tip = 0, point } = {}) {
  const V = (q) => new THREE.Vector3(...q), all = pts.map(V), last = all.length - 1, ways = all.slice(1).map((q, i) => q.clone().sub(all[i]).normalize()), colors = [].concat(color), smooth = seg > 6;
  const radius = all.map((_, i) => (Array.isArray(r) ? r[i] : r + (top - r) * i / last)), list = [...all.keys()].map((i) => [all[i], radius[i], ways[i - 1] || ways[0], ways[i] || ways[last - 1]]);
  if (tip) list.push([all[last].clone().addScaledVector(ways[last - 1], tip), 0, ways[last - 1], ways[last - 1]]);
  // every ring is the one before, turned into the new direction, so the bar never twists
  const side = Math.abs(ways[0].y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(ways[0]).normalize(), turn = new THREE.Quaternion(); let before = ways[0];
  const rings = list.map(([at, R, a, e]) => {
    const along = a.clone().add(e).normalize(); side.applyQuaternion(turn.setFromUnitVectors(before, along)); before = along; const up = along.clone().cross(side);
    return Array.from({ length: seg }, (_, i) => { const q = i / seg * PI * 2, out = side.clone().multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q)); return { at: at.clone().addScaledVector(out, R).toArray(), out }; });
  });
  for (let k = 0; k + 1 < rings.length; k++) {
    const c = k === last ? point || colors[(last - 1) % colors.length] : colors[k % colors.length], col = linear(c), [low, high] = [list[k], list[k + 1]], way = high[0].clone().sub(low[0]), slope = (low[1] - high[1]) / way.length(); way.normalize();
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg, four = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]];
      if (!smooth) { const N = four[0].out.clone().add(four[1].out).normalize().addScaledVector(way, slope).normalize(); face(b, four.map((q) => q.at), N.toArray(), c); continue; }
      const n = b.size; for (const q of four) { const N = q.out.clone().addScaledVector(way, slope).normalize(); b._vertex(...q.at, N.x, N.y, N.z, col); } b.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  for (const [k, s] of [[0, -1], [rings.length - 1, 1]]) if (list[k][1] > 0) face(b, rings[k].map((q) => q.at), list[k][s < 0 ? 3 : 2].clone().multiplyScalar(s).toArray(), colors[(s < 0 ? 0 : last - 1) % colors.length]);
}

// ---- walls and fronts

// Height of an arch over its middle line, 0..1. c = place from -1 to 1. point = two arcs that meet in a tip, like in a cathedral
const bow = (c, point) => Math.sqrt(Math.max(0, point ? (4 - (1 + Math.abs(c)) ** 2) / 3 : 1 - c * c)), TIP = 1.73;

// A wall with n arches, also for bridges and viaducts. depth = thickness, out of the wall. pier = part of a bay that is stone. point = pointed arches.
// spring = height where the arch begins, 0..1 of h. pane: [Builder, colour] of the light behind the arches
export function arcade(b, wall, { n = 5, y = 0, h = 6, depth = 1, pier = 0.3, spring = 0.5, color = '#e8dccb', edge = color, pane = null, point = false } = {}) {
  onWall(b, wall, (q, len) => {
    const w = len / n, p = w * pier / 2, r = w / 2 - p, rise = Math.min(point ? r * TIP : r, h * (0.94 - spring)), pts = [];
    for (let i = 0; i <= 8; i++) { const c = Math.cos(PI - i / 8 * PI); pts.push([w / 2 + c * r, h * spring + bow(c, point) * rise]); }
    for (let k = 0; k < n; k++) extrude(q, [[0, 0], [p, 0], ...pts, [w - p, 0], [w, 0], [w, h], [0, h]].map(([u, v]) => [u + k * w, v]), { to: depth, color, edge });
  }, y);
  if (pane) onWall(pane[0], wall, (q, len) => face(q, [[0, 0, depth * 0.2], [len, 0, depth * 0.2], [len, h * 0.93, depth * 0.2], [0, h * 0.93, depth * 0.2]], [0, 0, 1], pane[1]), y);
}

// Panes on a wall, n in a row and `rows` above each other. round = round at the top, 'point' = pointed. off = metres in front of the wall.
// show(column, row) -> false leaves one out. color: '#..' or (column, row) => colour. frame: [Builder, colour] = a border behind the pane
export function windows(b, wall, { n = 6, rows = 1, y = 2, w = 1.6, h = 2, gap = 3, margin = 0, round = false, off = 0.12, color = '#ffe9ae', show = null, frame = null } = {}) {
  const shape = (x, y0, m, z) => {
    const l = x - w / 2 - m, r = x + w / 2 + m, top = y0 + h + m, R = w / 2 + m, up = round === 'point' ? R * TIP : R;
    return round ? [[l, y0 - m, z], [r, y0 - m, z], ...Array.from({ length: 9 }, (_, i) => { const c = Math.cos(i / 8 * PI); return [x + c * R, top - up + bow(c, round === 'point') * up, z]; })] : [[l, y0 - m, z], [r, y0 - m, z], [r, top, z], [l, top, z]];
  };
  const all = (q, m, z, c) => onWall(q, wall, (_, len) => { for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) if (!show || show(i, k) !== false) face(q, shape(margin + (i + 0.5) * (len - 2 * margin) / n, y + k * gap, m, z), [0, 0, 1], typeof c === 'function' ? c(i, k) : c); });
  if (frame) all(frame[0], 0.28, off * 0.5, frame[1]);
  all(b, 0, off, color);
}

// Columns along a wall. base, cap = colours of the foot and the head
export function colonnade(b, wall, { n = 6, y = 0, h = 8, r = 0.5, top = r * 0.85, color = '#ffffff', cap = color, seg = 10, out = 0, ends = true } = {}) {
  onWall(b, wall, (q, len) => { for (let i = 0; i < n; i++) { const x = ends ? i * len / Math.max(1, n - 1) : (i + 0.5) * len / n; post(q, x, 0, out, r, h, color, top, seg); q.box(r * 2.7, h * 0.05, r * 2.7, { color: cap, at: [x, h * 0.025, out] }); q.box(r * 2.6, h * 0.05, r * 2.6, { color: cap, at: [x, h * 0.97, out] }); } }, y);
}
// The teeth on the wall of a castle
export function battlement(b, wall, { y = 10, h = 1.1, w = 1.2, gap = 1, d = 0.9, color = '#c8b89a' } = {}) {
  onWall(b, wall, (q, len) => { const n = Math.max(2, Math.round((len + gap) / (w + gap))); for (let i = 0; i < n; i++) q.box(w, h, d, { color, at: [w / 2 + i * (len - w) / (n - 1), h / 2, -d / 2] }); }, y);
}
// Steps in front of a wall, the highest one at the wall
export function steps(b, wall, { n = 5, run = 0.7, rise = 0.3, color = '#d8d2c8' } = {}) {
  onWall(b, wall, (q, len) => { for (let i = 0; i < n; i++) block(q, 0, 0, i * run, len, (n - i) * rise, (i + 1) * run, color); });
}
// Beams of a half-timbered wall: n fields between y and y + h, every second one with a cross
export function timber(b, wall, { n = 6, y = 0, h = 3, color = '#5a3a28', t = 0.22 } = {}) {
  onWall(b, wall, (q, len) => {
    for (const v of [0, h]) q.box(len, t, t, { color, at: [len / 2, v, 0.03] });
    for (let i = 0; i <= n; i++) q.box(t, h, t * 0.9, { color, at: [i * len / n, h / 2, 0.02] });
    for (let i = 0; i < n; i++) { const x0 = i * len / n, x1 = (i + 1) * len / n; beam(q, [i % 2 ? x0 : x1, 0, 0], [i % 2 ? x1 : x0, h, 0], t * 0.8, color); }
  }, y);
}
// A wall around a castle or a town, with teeth and round towers on its corners. pts as in ringOf(), the wall looks to the outside. closed = false: open between the last and the first point.
// tall = height of the towers compared with the wall, r = 0 leaves them out. roof = colour of pointed roofs, otherwise teeth
export function rampart(b, pts, { y = 0, h = 8, t = 1.6, color = '#c8b48e', top = color, r = 2.6, tall = 1.4, roof = '', closed = true } = {}) {
  for (const wall of sidesOf(pts).slice(0, closed ? pts.length : -1)) { onWall(b, wall, (q, len) => block(q, 0, 0, -t, len, h, 0, color), y); battlement(b, wall, { y: y + h, w: 1.3, gap: 1.1, d: t * 0.5, color: top }); }
  if (r) for (const at of pts) tower(b, { at, y, seg: 10, parts: [[h * tall - 1, r, color], [1, r * 1.15, top]], roof: roof ? { h: r * 2.8, color: roof } : { kind: 'crown', h: 1.1, color: top } });
}
// A temple, or with m = 0 the front of a palace: steps, n columns in front, m on each side, a gable. It looks to +z, its middle is at the origin.
// up = height of the steps, core = colour of the house behind the columns
export function temple(b, { w = 30, d = 16, h = 12, n = 6, m = 0, r = w / n * 0.17, up = 2.4, rise = w * 0.15, color = '#f4ead6', shade = '#d6c6a4', core = shade, roof = '#b8694a' } = {}) {
  const x = w / 2, z = d / 2, e = r * 1.5, in1 = r * 5, c = { y: up, h, r, color, cap: shade };
  for (let i = 0; i < 3; i++) block(b, i - x - 2, i * up / 3, i - z - 2, x + 2 - i, (i + 1) * up / 3, z + 2 - i, i % 2 ? color : shade);
  block(b, m ? in1 - x : 0.02 - x, up, m ? in1 - z : 0.02 - z, m ? x - in1 : x - 0.02, up + h, z - in1, core);
  colonnade(b, [[e - x, z - e], [x - e, z - e]], { ...c, n });
  if (m) { colonnade(b, [[x - e, e - z], [e - x, e - z]], { ...c, n }); for (const s of [-1, 1]) colonnade(b, [[s * (x - e), (z - e) * (1 - 2 / (m - 1))], [s * (x - e), (e - z) * (1 - 2 / (m - 1))]], { ...c, n: m - 2 }); }
  block(b, -x, up + h, -z - 0.05, x, up + h * 1.12, z + 0.05, color); gableRoof(b, [-x, -z, x, z], { y: up + h * 1.12, h: rise, axis: 'z', over: 0.6, color: roof, ends: shade, rim: color });
}
// The long house of a church with pointed windows and buttresses. Its front (+z) is at z = 0, so towers and a gate can stand there. lit = [Builder, colour] of the windows.
// Two of them, one turned by PI / 2, make a cross
export function nave(b, { w = 13, l = 36, h = 15, rise = w * 0.95, n = 6, color = '#d9c6a0', shade = '#b9a47c', roof = '#5d6f7c', lit = [b, '#2f4f86'] } = {}) {
  const x = w / 2, s = l / n;
  block(b, -x, 0, -l, x, h, 0, color); gableRoof(b, [-x, -l, x, 0], { y: h, h: rise, axis: 'z', over: 0.4, color: roof, ends: color });
  for (const q of [-1, 1]) { windows(lit[0], q > 0 ? [[x, 0], [x, -l]] : [[-x, -l], [-x, 0]], { n, y: h * 0.22, w: s * 0.4, h: h * 0.62, round: 'point', color: lit[1] }); for (let i = 0; i <= n; i++) { const z = -l + i * s, e = [x, x + s * 0.3].map((v) => v * q).sort((u, v) => u - v); block(b, e[0], 0, z - s * 0.12, e[1], h * 0.84, z + s * 0.12, shade); } }
}
// The face of a clock. turn as in put()
export function clock(b, { at, r = 1.5, turn = -PI / 2, color = '#fff6dc', ink = '#2b2b33' }) {
  put(b, { at, turn }, (q) => {
    const ring = (R, z, c) => face(q, Array.from({ length: 20 }, (_, i) => [Math.cos(i / 10 * PI) * R, Math.sin(i / 10 * PI) * R, z]), [0, 0, 1], c);
    ring(r * 1.14, 0, ink); ring(r, 0.06, color);
    for (let i = 0; i < 12; i++) q.box(r * 0.07, r * 0.2, 0.06, { color: ink, at: [Math.sin(i * PI / 6) * r * 0.82, Math.cos(i * PI / 6) * r * 0.82, 0.09], rot: [0, 0, -i * PI / 6] });
    beam(q, [0, 0, 0.14], [-r * 0.36, r * 0.3, 0.14], r * 0.13, ink); beam(q, [0, 0, 0.18], [r * 0.45, r * 0.52, 0.18], r * 0.09, ink);
  });
}

// ---- roofs. Most of them lie over the block x0, z0, x1, z1 and begin at the height y

// Any roof that is a height above a rectangle: waves, tents, saddles, folds. height(u, v) = metres above y, u along x, v along z, both 0..1.
// color: '#..' or (i, j) => colour of a field. edge = height of the rim that hangs down
export function sheet(b, [x0, z0, x1, z1], { y = 10, nx = 12, nz = 8, height = () => 0, color = '#dfe6ee', edge = 0.5, rim = '#ffffff' } = {}) {
  const at = (i, j, d = 0) => [x0 + (x1 - x0) * i / nx, y + height(i / nx, j / nz) - d, z0 + (z1 - z0) * j / nz];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) quad(b, at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), typeof color === 'function' ? color(i, j) : color);
  if (!edge) return;
  for (let i = 0; i < nx; i++) { quad(b, at(i, nz, edge), at(i + 1, nz, edge), at(i + 1, nz), at(i, nz), rim); quad(b, at(i + 1, 0, edge), at(i, 0, edge), at(i, 0), at(i + 1, 0), rim); }
  for (let j = 0; j < nz; j++) { quad(b, at(0, j, edge), at(0, j + 1, edge), at(0, j + 1), at(0, j), rim); quad(b, at(nx, j + 1, edge), at(nx, j, edge), at(nx, j), at(nx, j + 1), rim); }
}
// A roof with one profile from end to end. axis = direction of the ridge. profile = [[across 0..1, height], ...], ends = colour of the gables
function ridge(b, [x0, z0, x1, z1], { y, axis = 'x', over = 0.7, color, ends, rim = '#ffffff' }, profile) {
  const a = axis === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1], wide = a[3] - a[2], at = (l, t, h) => { const c = a[2] + t * wide; return axis === 'x' ? [l, y + h, c] : [c, y + h, l]; }, n = profile.length;
  for (let i = 0; i < n - 1; i++) {
    const [t0, h0] = profile[i], [t1, h1] = profile[i + 1], c = Array.isArray(color) ? color[i % color.length] : color;
    quad(b, at(a[0] - over, t1, h1), at(a[1] + over, t1, h1), at(a[1] + over, t0, h0), at(a[0] - over, t0, h0), c);
    for (const l of [a[0] - over, a[1] + over]) quad(b, at(l, t0, h0 - 0.5), at(l, t1, h1 - 0.5), at(l, t1, h1), at(l, t0, h0), rim);
  }
  const normal = (s) => (axis === 'x' ? [s, 0, 0] : [0, 0, s]);
  if (ends) for (const [l, s] of [[a[0], -1], [a[1], 1]]) for (let i = 0; i < n - 1; i++) { const [t0, h0] = profile[i], [t1, h1] = profile[i + 1]; face(b, [at(l, t0, 0), at(l, t1, 0), at(l, t1, h1), at(l, t0, h0)], normal(s), ends); }
}
export function gableRoof(b, box, { h = 6, over = 0.7, ...o } = {}) { const w = (o.axis === 'z' ? box[2] - box[0] : box[3] - box[1]), e = 0.8 / w; ridge(b, box, { y: 10, color: '#a3483c', over, ...o }, [[-e, -h * e * 2], [0.5, h], [1 + e, -h * e * 2]]); }
// A round roof like a barrel
export function vaultRoof(b, box, { h = 6, n = 12, ...o } = {}) { ridge(b, box, { y: 10, color: '#8fa3b8', ...o }, Array.from({ length: n + 1 }, (_, i) => [(1 - Math.cos(i / n * PI)) / 2, Math.sin(i / n * PI) * h])); }
// Four sloping sides. flat = length of the ridge, 0..1. 0 = a pyramid
export function hipRoof(b, [x0, z0, x1, z1], { y = 10, h = 6, flat = 0.5, over = 0.8, color = '#a3483c', shade = color } = {}) {
  const l = x0 - over, r = x1 + over, n = z0 - over, f = z1 + over, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, long = x1 - x0 >= z1 - z0, k = (long ? (x1 - x0) / 2 : (z1 - z0) / 2) * flat;
  const p = long ? [xm - k, y + h, zm] : [xm, y + h, zm - k], q = long ? [xm + k, y + h, zm] : [xm, y + h, zm + k], c = [[l, y, f], [r, y, f], [r, y, n], [l, y, n]];
  const all = long ? [[c[0], c[1], q, p, color], [c[1], c[2], q, q, shade], [c[2], c[3], p, q, color], [c[3], c[0], p, p, shade]] : [[c[0], c[1], q, q, color], [c[1], c[2], p, q, shade], [c[2], c[3], p, p, color], [c[3], c[0], q, p, shade]];
  for (const [s, t, u, v, col] of all) { // the last two can be the same point
    A.fromArray(t).sub(B.fromArray(s)); C.fromArray(u).sub(B); A.cross(C).normalize(); face(b, u === v ? [s, t, u] : [s, t, u, v], A.toArray(), col);
  }
  for (const [s, t] of [[0, 1], [1, 2], [2, 3], [3, 0]]) quad(b, [c[s][0], y - 0.5, c[s][2]], [c[t][0], y - 0.5, c[t][2]], c[t], c[s], '#ffffff');
}
// Saw teeth of an old factory. panes: [Builder, colour] = the steep sides of glass, which look to -x
export function sawRoof(b, [x0, z0, x1, z1], { y = 10, h = 4, n = 6, color = '#54606f', ends = '#b4553c', panes } = {}) {
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, e = x0 + (x1 - x0) * (i + 1) / n;
    quad(b, [a, y + h, z1], [e, y, z1], [e, y, z0], [a, y + h, z0], color); quad(panes ? panes[0] : b, [a, y, z0], [a, y, z1], [a, y + h, z1], [a, y + h, z0], panes ? panes[1] : '#bfe6ff');
    for (const [z, s] of [[z0, -1], [z1, 1]]) face(b, [[a, y, z], [e, y, z], [a, y + h, z]], [0, 0, s], ends);
  }
}
// A tent with one peak: it hangs down between the top and the edge. colors take turns around it. sag = 0 straight .. 1 very deep. skirt = cloth below the edge
export function tent(b, { at: [x, y, z], r = 10, rz = r, h = 8, colors = ['#e0313d', '#ffffff'], seg = 20, sag = 0.5, skirt = 1.2, top = 0.04, e = 2 }) {
  const rows = [[-skirt, 1], [0, 1.02], ...[0.25, 0.5, 0.75].map((t) => [h * (t - sag * t * (1 - t) * 1.6), 1.02 + (top - 1.02) * t]), [h, top]].map(([v, f]) => [v, r * f, rz * f]);
  const a = evenly(seg, r, rz, e); for (let i = 0; i < seg; i++) loft(b, rows, { seg: 1, e, from: a[i], to: a[i + 1], at: [x, y, z], color: colors[i % colors.length] });
}
// A dome, also flat or oval. lantern = a small tower on top. ribs = number of bars from the edge to the top
export function dome(b, { at, r = 10, rz = r, h = r, seg = 28, rows = 7, color = '#8fb8a8', ribs = 0, rib = '#ffffff', width = 0.5, lantern = 0, tip = '#e8b83a', e = 2 }) {
  const c = [].concat(color), ring = (i) => { const a = i / rows * PI / 2; return [Math.sin(a) * h, Math.cos(a) * r, Math.cos(a) * rz]; };
  loft(b, Array.from({ length: rows + 1 }, (_, i) => [...ring(i), c[i % c.length]]), { seg, e, at });
  for (let k = 0; k < ribs; k++) { const a = k / ribs * PI * 2; path(b, Array.from({ length: 7 }, (_, i) => { const q = i / 6 * PI / 2; return [at[0] + Math.cos(a) * Math.cos(q) * r * 1.01, at[1] + Math.sin(q) * h * 1.01, at[2] + Math.sin(a) * Math.cos(q) * rz * 1.01]; }), width, rib); }
  if (lantern) { post(b, at[0], at[1] + h * 0.97, at[2], lantern, lantern * 1.8, '#ffffff', lantern, 10); cone(b, at[0], at[1] + h * 0.97 + lantern * 1.8, at[2], lantern * 1.25, lantern * 1.6, tip, 10); }
}

// ---- towers and landmarks

// A tower of parts from the bottom to the top: parts = [[height, half width, colour, half width at the top?], ...]. seg 4 = square, 8, 16 ... = round.
// roof: { kind: 'spire' | 'dome' | 'onion' | 'crown' | 'tent' | 'lamp', h, color, tip }. 'lamp' = the top of a lighthouse, tip = colour of its light. Returns the height of the top of the walls.
export function tower(b, { at: [x, z], y = 0, seg = 4, parts, roof = null }) {
  const o = seg === 4 ? { e: 0, seg: 8 } : { e: 2, seg }, last = parts[parts.length - 1], R = last[3] ?? last[1];
  let h = y;
  for (const [up, r, color, top = r] of parts) { loft(b, [[0, r, r, color], [up, top, top, color], [up, 0, 0]], { ...o, at: [x, h, z] }); h += up; }
  if (!roof) return h;
  const { kind = 'spire', h: up = R * 3, color = '#3f5a50', tip = '#e8b83a' } = roof, at = [x, h, z];
  if (kind === 'spire') loft(b, [[-0.3, R * 1.12, R * 1.12, color], [up, 0.04, 0.04]], { ...o, at });
  if (kind === 'tent') loft(b, [[-0.3, R * 1.2, R * 1.2, color], [up * 0.25, R * 0.72, R * 0.72, color], [up, 0.04, 0.04]], { ...o, at });
  if (kind === 'dome') dome(b, { at, r: R * 1.06, h: up, seg: 16, color, lantern: R * 0.2, tip });
  if (kind === 'onion') onion(b, x, h, z, R * 1.1, color, tip, 16);
  if (kind === 'crown') {
    if (seg === 4) for (const w of Object.values(wallsOf(x - R, z - R, x + R, z + R))) battlement(b, w, { y: h, h: up, w: R * 0.36, gap: R * 0.3, d: R * 0.25, color });
    else for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.box(R * 0.3, up, R * 0.42, { color, at: [x + Math.cos(a) * R * 0.88, h + up / 2, z + Math.sin(a) * R * 0.88], rot: [0, -a, 0] }); }
  }
  if (kind === 'lamp') { loft(b, [[0, R, R, '#ffffff'], [0.4, R * 1.35, R * 1.35, '#ffffff'], [1.3, R * 1.35, R * 1.35], [1.3, 0, 0]], { ...o, at }); post(b, x, h + 1.3, z, R * 0.7, up * 0.55, tip, R * 0.7, 10); dome(b, { at: [x, h + 1.3 + up * 0.55, z], r: R * 0.95, h: up * 0.45, seg: 12, rows: 3, color }); }
  if (kind === 'spire' || kind === 'tent') { b.ball(R * 0.14, { color: tip, at: [x, h + up, z] }, 7, 5); post(b, x, h + up, z, R * 0.05, R * 0.7, tip, R * 0.03, 5); }
  return h;
}
// A mast or winding tower of steel: four legs with crosses. w, top = half width below and above
export function lattice(b, { at: [x, z], y = 0, h = 30, w = 4, top = 1, n = 5, t = 0.5, color = '#7a8698' }) {
  const ring = (i) => { const f = i / n, r = w + (top - w) * f; return [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [x + p, y + h * f, z + q]); };
  for (let i = 0; i < n; i++) { const a = ring(i), e = ring(i + 1); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; beam(b, a[k], e[k], t, color); beam(b, a[k], e[m], t * 0.6, color); beam(b, e[k], e[m], t * 0.7, color); } }
}
// A wheel with spokes, upright, looks to +z, its middle is at the origin. For a mine tower, a mill, a round window of a church, a Ferris wheel. Use it in put()
export function wheel(b, { r = 5, n = 8, t = r * 0.09, color = '#c8402f', spoke = color, hub = spoke } = {}) {
  const at = (i, k) => [Math.sin(i / k * PI * 2) * r, Math.cos(i / k * PI * 2) * r, 0], k = Math.max(16, n * 2);
  path(b, Array.from({ length: k }, (_, i) => at(i, k)), t, color, true); for (let i = 0; i < n; i++) beam(b, [0, 0, 0], at(i, n), t * 0.6, spoke); b.ball(r * 0.16, { color: hub, at: [0, 0, 0], scale: [1, 1, 1.2] }, 8, 5);
}
// The sails of a windmill, upright, look to +z, hub at the origin. With n = 3, w = r * 0.15 and bars = 0 they are a propeller. turn = angle of the first one
export function sails(b, { r = 11, n = 4, w = r * 0.24, turn = 0.5, color = '#f6efe0', spar = '#6b4630', bars = 5 } = {}) {
  for (let k = 0; k < n; k++) {
    const a = turn + k / n * PI * 2, at = (u, v, z) => [Math.sin(a) * v + Math.cos(a) * u, Math.cos(a) * v - Math.sin(a) * u, z], rot = [0, 0, -a];
    beam(b, [0, 0, 0], at(0, r, 0), r * 0.045, spar); b.box(w, r * 0.76, r * 0.012, { color, at: at(bars ? w * 0.5 : 0, r * 0.6, r * 0.03), rot });
    for (let i = 0; i < bars; i++) b.box(w, r * 0.02, r * 0.02, { color: spar, at: at(w * 0.5, r * (0.24 + i * 0.72 / (bars - 1)), r * 0.045), rot });
  }
  b.ball(r * 0.07, { color: spar, at: [0, 0, r * 0.04] }, 8, 5);
}
// A bridge with pylons and cables between two points [x, z]. y = height of the road, w = its width, h = pylons above it, at = their places 0..1.
// kind 'fan': straight cables from the top of every pylon, 'hang': cables that hang from pylon to pylon. top = 1 upright pylons, 0 = their legs meet at the top
export function bridge(b, from, to, { y = 7, w = 7, h = 22, at = [0.25, 0.75], kind = 'fan', n = 6, top = 1, t = 1.1, color = '#e8edf2', road: c = '#59616e', cable = color } = {}) {
  onWall(b, [from, to], (q, len) => {
    block(q, 0, y - 1, -w / 2, len, y, w / 2, color); block(q, 0, y, 0.6 - w / 2, len, y + 0.1, w / 2 - 0.6, c);
    const up = y + h, line = [0, ...at.map((v) => v * len), len];
    for (const s of [-1, 1]) {
      const z = s * (w / 2 + t / 2), zt = z * top;
      for (const x of line.slice(1, -1)) path(q, [[x, 0, z], [x, y, z], [x, up, zt]], t, color);
      for (let i = 0; i < line.length - 1; i++) {
        const [a, e] = [line[i], line[i + 1]], first = i === 0, last = i === line.length - 2;
        if (kind === 'fan') { const half = first || last ? e - a : (e - a) / 2; for (let k = 1; k <= n; k++) { if (!last) beam(q, [e, up - 0.5, zt], [e - half * k / n, y, z], 0.2, cable); if (!first) beam(q, [a, up - 0.5, zt], [a + half * k / n, y, z], 0.2, cable); } } else {
          const ends = [[a, first ? y : up, first ? z : zt], [e, last ? y : up, last ? z : zt]], pts = arcOf(...ends, first || last ? -h * 0.12 : 1.5 - h, 10, true); path(q, pts, 0.4, cable); for (const [x, v, u] of pts.slice(1, -1)) if (v > y + 0.4) beam(q, [x, y, z], [x, v, u], 0.16, cable);
        }
      }
    }
    for (const x of line.slice(1, -1)) if (top > 0.2) for (const v of [y + h * 0.5, up - t]) beam(q, [x, v, -w / 2 - t / 2], [x, v, w / 2 + t / 2], t * 0.8, color);
  });
}
// A sailing ship with decks. It lies along x with the bow at +x and swims at y = 0. boat() is the small one. rows = sails on each mast, flag = colour of the pennants
export function ship(b, { len = 36, hull = '#7a4a2c', trim = '#e8b84a', deck = '#d9b482', sail = '#fff6e2', masts = 3, rows = 3, flag = '#d9342f' } = {}) {
  const l = len / 2, w = len * 0.13, h = len * 0.13, up = len * 0.72;
  loft(b, [[-0.5, l * 0.74, w * 0.6, hull], [h * 0.7, l * 0.92, w * 0.96, trim], [h * 0.84, l * 0.95, w, hull], [h, l * 0.98, w * 1.02]], { seg: 16 }); loft(b, [[h * 0.9, l * 0.96, w, deck], [h * 0.9, 0, 0]], { seg: 16 });
  block(b, -l * 0.95, h * 0.5, -w * 0.72, -l * 0.5, h * 1.7, w * 0.72, hull); block(b, -l * 0.98, h * 1.7, -w * 0.8, -l * 0.46, h * 1.85, w * 0.8, trim); windows(b, [[-l * 0.95, -w * 0.7], [-l * 0.95, w * 0.7]], { n: 3, y: h * 1.05, w: w * 0.28, h: h * 0.35 });
  beam(b, [l * 0.85, h, 0], [l * 1.35, h * 2, 0], len * 0.014, hull);
  for (let i = 0; i < masts; i++) {
    const x = masts > 1 ? l * (-0.55 + 1.15 * i / (masts - 1)) : 0, top = up * (i === masts >> 1 ? 1 : 0.84); post(b, x, h * 0.8, 0, len * 0.014, top, hull, len * 0.007, 6);
    for (let k = 0; k < rows; k++) { // turned a little and full of wind, so that they are seen from the side too
      const y0 = h * 1.9 + (top - h * 1.6) * k / rows, y1 = y0 + (top - h * 1.6) / rows * 0.86, a = w * (1.5 - k * 0.3), e = a - w * 0.18, p = (s, y, q) => [x + s * 0.6 * q + (y > y0 && y < y1 ? len * 0.035 : 0.3), y, s * q], m = (y0 + y1) / 2;
      quad(b, p(1, y0, a), p(-1, y0, a), p(-1, m, a), p(1, m, a), sail); quad(b, p(1, m, a), p(-1, m, a), p(-1, y1, e), p(1, y1, e), sail); beam(b, p(-1.05, y1, e), p(1.05, y1, e), len * 0.008, hull);
    }
    const y = h * 0.8 + top; quad(b, [x, y - len * 0.05, 0], [x - len * 0.12, y - len * 0.03, 0.6], [x - len * 0.12, y - len * 0.03, 0.6], [x, y, 0], flag);
  }
}
// A person of stone or bronze, 1 unit high, feet at the origin, looks to +z. Use it in put() with a scale.
// left, right = place of the hands [x, y, z]. robe = a long coat instead of legs. hat: 'crown' | 'helmet' | 'bishop' | 'cap'
export function statue(b, { color = '#5f8f7a', shade = color, robe = false, left = [-0.2, 0.42, 0.06], right = [0.2, 0.42, 0.06], hat = '', cloak = '', stride = 0 } = {}) {
  if (robe) loft(b, [[0, 0.19, 0.16], [0.3, 0.14, 0.12], [0.55, 0.11, 0.09]], { seg: 10, color });
  else for (const s of [-1, 1]) { beam(b, [s * 0.07, 0, s * stride], [s * 0.055, 0.5, 0], 0.1, shade); b.box(0.09, 0.05, 0.16, { color: shade, at: [s * 0.07, 0.025, s * stride + 0.03] }); }
  loft(b, [[0.46, 0.1, 0.075], [0.6, 0.095, 0.075], [0.76, 0.14, 0.085], [0.82, 0.09, 0.06], [0.83, 0, 0]], { seg: 10, color });
  for (const [s, hand] of [[-1, left], [1, right]]) { const from = [s * 0.14, 0.77, 0], mid = [(from[0] + hand[0]) / 2 + s * 0.05, (from[1] + hand[1]) / 2 - 0.02, (from[2] + hand[2]) / 2 - 0.03]; beam(b, from, mid, 0.065, color); beam(b, mid, hand, 0.055, color); b.ball(0.04, { color, at: hand }, 6, 4); }
  post(b, 0, 0.81, 0, 0.035, 0.06, color, 0.035, 6); b.ball(0.075, { color, at: [0, 0.92, 0.005], scale: [0.9, 1.1, 0.95] }, 9, 7);
  if (cloak) quad(b, [-0.17, 0.05, -0.12], [0.17, 0.05, -0.12], [0.13, 0.8, -0.07], [-0.13, 0.8, -0.07], cloak);
  if (hat === 'crown') for (let i = 0; i < 6; i++) cone(b, Math.cos(i * PI / 3) * 0.06, 0.96, Math.sin(i * PI / 3) * 0.06, 0.025, 0.07, '#e8b83a', 4);
  if (hat === 'helmet') { b.ball(0.085, { color: shade, at: [0, 0.95, 0], scale: [1, 0.8, 1.05] }, 8, 5); b.box(0.02, 0.08, 0.17, { color: shade, at: [0, 1.02, 0] }); }
  if (hat === 'bishop') loft(b, [[0.96, 0.075, 0.05], [1.05, 0.08, 0.05], [1.14, 0.005, 0.02]], { seg: 8, color: shade });
  if (hat === 'cap') { loft(b, [[0.96, 0.08, 0.08], [1.01, 0.06, 0.06], [1.02, 0, 0]], { seg: 8, color: shade }); b.box(0.1, 0.015, 0.09, { color: shade, at: [0, 0.965, 0.09] }); }
}
// An animal on four legs, looks to +z, feet at the origin, about as long as `len`. neck = [forward, up] of the head, measured from the shoulder
export function beast(b, { color = '#8a7a5c', dark = color, len = 2, leg = 0.9, fat = 0.42, neck = [0.5, 0.6], head = 0.3, mane = '', tail = [-0.5, 0.2], ears = 0.12, horns = '' } = {}) {
  const y = leg + fat * 0.7, l = len / 2;
  b.ball(fat, { color, at: [0, y, 0], scale: [0.85, 0.9, l / fat] }, 9, 7);
  for (const s of [-1, 1]) for (const e of [-1, 1]) beam(b, [s * fat * 0.55, 0, e * l * 0.72], [s * fat * 0.5, leg + fat * 0.3, e * l * 0.62], fat * 0.42, dark);
  const from = [0, y + fat * 0.3, l * 0.7], to = [0, from[1] + neck[1], from[2] + neck[0]];
  beam(b, from, to, fat * 0.62, color); b.ball(head, { color, at: [0, to[1], to[2] + head * 0.2], scale: [0.8, 0.85, 1.25] }, 8, 6);
  if (mane) b.ball(head * 1.45, { color: mane, at: [0, to[1] - head * 0.15, to[2] - head * 0.5], scale: [1, 1.1, 0.8] }, 8, 6);
  for (const s of [-1, 1]) { cone(b, s * head * 0.45, to[1] + head * 0.6, to[2], ears * 0.5, ears * 1.6, dark, 5); if (horns) path(b, [[s * head * 0.3, to[1] + head * 0.6, to[2]], [s * head * 1.1, to[1] + head * 1.3, to[2] - head * 0.3], [s * head * 1.2, to[1] + head * 2.2, to[2]]], head * 0.16, horns); }
  beam(b, [0, y + fat * 0.3, -l * 0.95], [0, y + fat * 0.3 + tail[1], -l * 0.95 + tail[0]], fat * 0.2, dark);
}

// ---- water and smoke

// A blue without any red, from about '#0080c0' to '#00c0ff', flows down in lamp, glow and the glow of the hall. In `ground` every clear blue moves like a lake. Other blues of lamp and glow stand still.
export const WATER = '#00a0ea';
// Falling water on a wall, in the coordinates of onWall(): from u0 to u1, from the height y1 down to y0, d = metres in front of the wall. Best in a Builder that shines: lamp, glow.
// A sheet with streaks of different length, white at the top, and with balls of foam at its foot: foam = their size, 0.5 to 1
export function fall(b, u0, u1, y0, y1, d = 0.1, foam = 0, color = WATER) {
  const w = u1 - u0, n = Math.round(w * 1.6), some = dice(Math.round(w * 91) + 5), pale = '#bdeaff', white = '#ffffff';
  block(b, u0, y0, d - 0.08, u1, y1, d, color); block(b, u0, y1 - 0.2, d, u1, y1 + 0.02, d + 0.07, white);
  for (let i = 0; i < n; i++) { // even stripes would look like a curtain
    const u = u0 + (i + some(0.25, 0.75)) * w / n, r = some(0.06, 0.1) + (y1 - y0) * 0.012, top = y1 - some(0, 0.35) * (y1 - y0), low = y0 + some(0, 0.3) * (y1 - y0), m = (low + top) / 2, z = d + 0.04 + (i % 3) * 0.01;
    quad(b, [u, low, z], [u + r, m, z], [u, top, z], [u - r, m, z], i % 3 ? white : pale);
    if (foam && i % 2) b.ball(some(0.8, 1.3) * foam, { color: i % 4 > 1 ? white : pale, at: [u, y0, d + 0.2] }, 6, 4);
  }
}
// A fountain: a jet of the height h, and water that falls down around it, r metres wide
export function fountain(b, x, y, z, h = 8, r = h * 0.4, color = WATER) {
  post(b, x, y, z, h * 0.06, h, '#ffffff', h * 0.03);
  for (let i = 0; i < 8; i++) path(b, [[0, 0.94], [0.25, 1.04], [0.55, 0.9], [0.8, 0.55], [1, 0]].map(([q, v]) => [x + Math.cos(i * PI / 4) * r * q, y + h * v, z + Math.sin(i * PI / 4) * r * q]), h * 0.032, i % 2 ? color : '#bdeaff');
}
// Smoke or steam from a chimney. In `air` it is half see-through, in `shell` or `land` it is a solid white cloud that is seen better. h = height of the cloud, r = size at its end, drift = metres it moves along x
export function smoke(air, x, y, z, { h = 12, r = 3, drift = 7, n = 6, color = '#ffffff' } = {}) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; air.ball(r * (0.3 + t * 0.7), { color, at: [x + drift * t * t, y + h * t, z + (i % 2 ? 0.25 : -0.25) * r * t] }, 8, 6); } }

// ---- land

// A hill or a mountain: rx, rz = half size. color, cap = below and at the top. rough = 0 smooth .. 0.3 rocks. flat = part of the top that is level, for a castle
export function hill(b, x, z, { rx = 40, rz = rx, h = 20, color = '#6aa85c', cap = color, rough = 0.08, flat = 0, seed = 1, seg = 16 } = {}) {
  const part = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233 + seed * 3.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
  const rows = [[1, 0], [0.84, 0.3], [0.6, 0.66], [0.34, 0.9], [0, 1]].map(([f, y], k) => Array.from({ length: seg }, (_, i) => { const a = i / seg * PI * 2, q = (flat + f * (1 - flat)) * (1 + (k && k < 4 && !(flat && k > 2) ? part(i, k) * rough * 2 : 0)); return [x + Math.cos(a) * rx * q, h * y * (k && k < 3 ? 1 + part(i, k + 9) * rough : 1) - (k ? 0 : 0.5), z + Math.sin(a) * rz * q]; }));
  for (let k = 0; k < 4; k++) for (let i = 0; i < seg; i++) { const n = (i + 1) % seg; quad(b, rows[k][n], rows[k][i], rows[k + 1][i], rows[k + 1][n], k > 1 ? cap : color); }
  if (flat) face(b, rows[4], [0, 1, 0], cap);
}
// A street, a path or a river on the painted ground through points [x, z]. line = colour of the dashes in the middle
export function road(ground, pts, width, color = '#6d737e', line = '') {
  ground.line(pts, width, { color }); if (!line) return;
  for (let i = 0; i < pts.length - 1; i++) { const [a, e] = [pts[i], pts[i + 1]], n = Math.floor(Math.hypot(e[0] - a[0], e[1] - a[1]) / 9), at = (t) => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t]; for (let k = 0; k < n; k++) ground.line([at((k + 0.3) / n), at((k + 0.7) / n)], width * 0.07 + 0.2, { color: line }); }
}
// Town house with a gable to +z, in put() or copies(). gable: 'plain' | 'step' | 'round'. beams = half-timbered. lit = a Builder for the windows
export function gabled(b, { w = 9, h = 8, d = 10, top = 6, wall = '#f0e6d2', roof = '#a3483c', gable = 'plain', beams = '', floors = 2, panes = '#4a5a74' } = {}) {
  const z = d / 2, l = w / 2;
  block(b, -l, 0, -z, l, h, z - 0.01, wall); gableRoof(b, [-l, -z, l, z - 0.5], { y: h, h: top, axis: 'z', color: roof, ends: wall, over: gable === 'plain' ? 0.5 : 0 });
  if (gable !== 'plain') {
    const n = 4, pts = [[-l, h - 0.5]]; // higher than the roof behind it
    if (gable === 'step') { for (let i = 0; i < n; i++) pts.push([-l + i * l / n, h + (i + 1) * (top + 1) / n], [-l + (i + 1) * l / n, h + (i + 1) * (top + 1) / n]); } else for (let i = 0; i <= 6; i++) pts.push([-l + l * Math.sin(i / 6 * PI / 2) ** 2, h + (top + 1) * Math.sin(i / 6 * PI / 2)]);
    extrude(b, [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])], { from: z - 0.47, to: z, color: wall });
  }
  const front = [[-l, z], [l, z]], n = Math.max(2, Math.round(w / 3));
  windows(b, front, { n, rows: floors, y: h / floors * 0.35, gap: h / floors, w: w / n * 0.42, h: h / floors * 0.42, color: panes });
  if (beams) for (let i = 0; i < floors; i++) timber(b, front, { n, y: i * h / floors, h: h / floors, color: beams, t: 0.25 });
}
// Places for trees or houses: n points inside the box x0, z0, x1, z1 for which ok(x, z) is true. rnd = dice(seed)
export function spread(rnd, n, [x0, z0, x1, z1], ok, fn) { for (let i = 0, k = 0; i < n && k < n * 25; k++) { const x = rnd(x0, x1), z = rnd(z0, z1); if (ok(x, z)) { fn(x, z, i); i++; } } }
export const poplar = (b, x, z, s = 1, color = '#3f8a4a', y = 0) => { post(b, x, y, z, 0.3 * s, 2 * s, '#6b4a34', 0.3 * s, 5); loft(b, [[1.2, 0.7, 0.7], [3.4, 1.4, 1.4], [7, 1, 1], [10, 0, 0]].map((r) => r.map((v) => v * s)), { seg: 7, color, at: [x, y, z] }); };
export const hedge = (b, wall, { h = 1.3, d = 1.2, color = '#3f7f45' } = {}) => onWall(b, wall, (q, len) => block(q, 0, 0, -d / 2, len, h, d / 2, color));
export const lamppost = (b, glow, x, z, h = 6, color = '#3a4458') => { post(b, x, 0, z, 0.14, h, color, 0.1, 5); glow.ball(0.55, { color: '#fff0b8', at: [x, h + 0.4, z] }, 7, 5); };
// A flag on a pole, the cloth blows to +x
export const flagpole = (b, x, z, { y = 0, h = 10, colors = ['#ffffff'], w = 3.4, d = 2.2 } = {}) => { post(b, x, y, z, 0.13, h, '#eef2f7', 0.09, 5); colors.forEach((c, i) => { const t = y + h - 0.2 - i * d / colors.length, l = d / colors.length; quad(b, [x, t - l, z], [x + w, t - l - 0.3, z + 0.5], [x + w, t - 0.3, z + 0.5], [x, t, z], c); }); };

// ---- the wall picture

// Short names to paint with in mural(g, w, h): const { box, disk, poly, sky } = brush(g);
// box(c, x, y, width, height), disk(c, x, y, rx, ry), poly(c, [[x, y], ...], line) with line = width of an open line, without it a filled area, sky(w, h, top, low) = from the one colour to the other
export function brush(g) {
  const box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  return {
    box, disk(c, x, y, r, q = r) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, q, 0, 0, 7); g.fill(); },
    poly(c, p, line) { g.fillStyle = g.strokeStyle = c; g.lineWidth = line; g.lineCap = 'round'; g.beginPath(); p.forEach((q) => g.lineTo(...q)); if (line) g.stroke(); else g.fill(); },
    sky(w, h, top, low) { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, top); c.addColorStop(1, low); box(c, 0, 0, w, h); },
  };
}
