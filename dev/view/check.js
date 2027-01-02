// Measures one stadium file without a browser: checkStadium(file, options) -> { errors: [text], hints: [text], numbers: [per size], form: text with the numbers that are the same in all sizes }.
// errors make the test red. hints do not: they name things that are probably ugly, somebody has to look at them.
// readStadium(source) -> { errors, size } reads its text. tableOf(result of checkStadium(), size) -> lines of text: every number beside its limit.
// The test (tests/unit/cities.test.js) and the preview (scripts/stadium-preview.mjs) use it. The limits are in src/view/kit/rules.js.
import { transformSync } from 'esbuild';
import * as THREE from 'three';
import { INTRO } from '../../src/shared/intro.js';
import { fanGeometry } from '../../src/view/crowd.js';
import { AISLES, blockOf, depthOf } from '../../src/view/fans.js';
import { createRig } from '../../src/view/camera.js';
import { flight } from '../../src/view/flight.js';
import { floorOf, lightOfHall, moodOf } from '../../src/view/kit/moods.js';
import { AIR, BUDGET, EDGE, FILL, FLAGS, FLY, LOW, NEAR, PICTURE, PLOT, ROOM, SEEN, TEXT, WAY } from '../../src/view/kit/rules.js';
import { seated } from '../../src/view/kit/stands.js';
import { planOf, shapesOf } from '../../src/view/kit/stadium.js';
import { STATES } from './states.js';

const FAN = fanGeometry().index.count / 3, FAR_FAN = fanGeometry(true).index.count / 3;
const count = (...list) => list.reduce((n, b) => n + b.i.length / 3, 0);
const HEX = /^#[0-9a-f]{6}$/i;

// ---- geometry. A triangle: its three corners, its box, its colour and where it looks
function trisOf(...builders) {
  const out = [];
  for (const { p, n, i, c } of builders) for (let k = 0; k < i.length; k += 3) {
    const t = [0, 1, 2].map((q) => { const j = i[k + q] * 3; return [p[j], p[j + 1], p[j + 2]]; });
    out.push({ t, lo: [0, 1, 2].map((a) => Math.min(t[0][a], t[1][a], t[2][a])), hi: [0, 1, 2].map((a) => Math.max(t[0][a], t[1][a], t[2][a])), normal: n.slice(i[k] * 3, i[k] * 3 + 3), color: c && `${c[i[k] * 3].toFixed(3)} ${c[i[k] * 3 + 1].toFixed(3)} ${c[i[k] * 3 + 2].toFixed(3)}` });
  }
  return out;
}
const boundsOf = (tris) => ({ lo: [0, 1, 2].map((a) => tris.reduce((m, q) => Math.min(m, q.lo[a]), Infinity)), hi: [0, 1, 2].map((a) => tris.reduce((m, q) => Math.max(m, q.hi[a]), -Infinity)) });
const areaOf = (poly) => { const s = [0, 0, 0]; for (let k = 1; k < poly.length - 1; k++) { const u = poly[k].map((v, a) => v - poly[0][a]), w = poly[k + 1].map((v, a) => v - poly[0][a]); s[0] += u[1] * w[2] - u[2] * w[1]; s[1] += u[2] * w[0] - u[0] * w[2]; s[2] += u[0] * w[1] - u[1] * w[0]; } return Math.hypot(...s) / 2; };
// The part of a triangle inside a box [x0, y0, z0], [x1, y1, z1]. Returns a point of it, or null
function inside(tris, lo, hi) {
  for (const q of tris) {
    if (q.lo.some((v, a) => v >= hi[a]) || q.hi.some((v, a) => v <= lo[a])) continue;
    let poly = q.t;
    for (let a = 0; a < 3 && poly.length; a++) for (const [limit, s] of [[lo[a], 1], [hi[a], -1]]) {
      const next = []; for (let k = 0; k < poly.length; k++) { const u = poly[k], w = poly[(k + 1) % poly.length], du = (u[a] - limit) * s, dw = (w[a] - limit) * s; if (du >= 0) next.push(u); if (du * dw < 0) { const f = du / (du - dw); next.push(u.map((v, j) => v + (w[j] - v) * f)); } } poly = next;
    }
    if (poly.length > 2 && areaOf(poly) > 1e-4) return poly[0].map((v) => Math.round(v * 10) / 10);
  }
  return null;
}
// Is there something on the way from p to q? Returns true at the first hit
function blocked(tris, p, q) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], lo = p.map((v, a) => Math.min(v, q[a])), hi = p.map((v, a) => Math.max(v, q[a]));
  for (const { t: [a, b, c], lo: l, hi: h } of tris) {
    if (l[0] > hi[0] || h[0] < lo[0] || l[1] > hi[1] || h[1] < lo[1] || l[2] > hi[2] || h[2] < lo[2]) continue;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const px = d[1] * wz - d[2] * wy, py = d[2] * wx - d[0] * wz, pz = d[0] * wy - d[1] * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-9) continue;
    const sx = p[0] - a[0], sy = p[1] - a[1], sz = p[2] - a[2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
    const rx = sy * uz - sz * uy, ry = sz * ux - sx * uz, rz = sx * uy - sy * ux, v = (d[0] * rx + d[1] * ry + d[2] * rz) / det; if (v < 0 || u + v > 1) continue;
    const f = (wx * rx + wy * ry + wz * rz) / det; if (f > 0.001 && f < 0.999) return true;
  }
  return false;
}
const tri3 = new THREE.Triangle(), P = new THREE.Vector3(), N = new THREE.Vector3();
function near(tris, p, r) {
  P.fromArray(p);
  for (const { t, lo, hi } of tris) { if (lo.some((v, a) => v > p[a] + r) || hi.some((v, a) => v < p[a] - r)) continue; tri3.a.fromArray(t[0]); tri3.b.fromArray(t[1]); tri3.c.fromArray(t[2]); tri3.closestPointToPoint(P, N); if (N.distanceTo(P) < r) return true; }
  return false;
}
function cameraAt([x, y, z, lx, ly, lz]) { const c = new THREE.PerspectiveCamera(38, 844 / 390, 0.3, 1200); c.position.set(x, y, z); c.lookAt(lx, ly, lz); c.updateMatrixWorld(); return c; }
// The camera of the match in a fast break
function breakCamera() { const rig = createRig(); rig.resize(844, 390); rig.setMode('match'); rig.update(STATES.break(), 0.1); return rig.cam; }

// Flat faces of two colours in the same place. They flicker when the camera moves. Faces that something covers do not count.
function flicker(tris) {
  const cells = new Map(), found = new Set();
  const covered = (q, o) => { const s = areaOf(q.t) < areaOf(o.t) ? q : o, m = [0, 1, 2].map((a) => (s.t[0][a] + s.t[1][a] + s.t[2][a]) / 3 + s.normal[a] * 0.01); return blocked(tris, m, m.map((v, a) => v + s.normal[a] * 0.45)); };
  const cut = (poly, [a, b, c]) => { // both seen in the plane, [u, v]
    const sign = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) || 1;
    for (const [s, e] of [[a, b], [b, c], [c, a]]) { const side = (q) => ((e[0] - s[0]) * (q[1] - s[1]) - (e[1] - s[1]) * (q[0] - s[0])) * sign, next = []; for (let k = 0; k < poly.length; k++) { const u = poly[k], w = poly[(k + 1) % poly.length], du = side(u), dw = side(w); if (du >= 0) next.push(u); if (du * dw < 0) { const f = du / (du - dw); next.push([u[0] + (w[0] - u[0]) * f, u[1] + (w[1] - u[1]) * f]); } } poly = next; if (poly.length < 3) return 0; }
    return Math.abs(poly.reduce((s, q, k) => { const w = poly[(k + 1) % poly.length]; return s + q[0] * w[1] - q[1] * w[0]; }, 0)) / 2;
  };
  for (const q of tris) {
    const axis = [0, 1, 2].find((a) => q.hi[a] - q.lo[a] < 1e-4); if (axis === undefined || (axis === 1 && q.normal[1] < 0)) continue; // nobody sees the lower sides
    const [a, b] = [0, 1, 2].filter((k) => k !== axis), flat = q.t.map((p) => [p[a], p[b]]), at = q.lo[axis], face = { q, flat, at };
    for (let i = Math.floor(q.lo[a] / 4); i <= Math.floor(q.hi[a] / 4); i++) for (let k = Math.floor(q.lo[b] / 4); k <= Math.floor(q.hi[b] / 4); k++) {
      const key = `${axis}${Math.sign(q.normal[axis])} ${Math.round(at * 200)} ${i} ${k}`, list = cells.get(key) || cells.set(key, []).get(key);
      for (const o of list) if (o.q.color !== q.color && Math.abs(o.at - at) < 0.002 && o.q.hi[a] > q.lo[a] + 0.02 && o.q.lo[a] < q.hi[a] - 0.02 && o.q.hi[b] > q.lo[b] + 0.02 && o.q.lo[b] < q.hi[b] - 0.02 && cut(flat, o.flat) > 0.02 && !covered(q, o.q)) found.add(`${'xyz'[axis]} = ${at.toFixed(2)} near ${q.t[0].map((v) => v.toFixed(1)).join(', ')}`);
      list.push(face);
    }
  }
  return [...found];
}

// Is something on a wall in the same place as the picture of the city? p = corners of the pictures, 4 x [x, y, z] each
function throughPicture(tris, p) {
  for (let k = 0; k < p.length; k += 12) {
    const [o, a, , d] = [0, 1, 2, 3].map((q) => p.slice(k + q * 3, k + q * 3 + 3)), u = a.map((v, i) => v - o[i]), v = d.map((w, i) => w - o[i]), w = Math.hypot(...u), h = Math.hypot(...v); u.forEach((_, i) => { u[i] /= w; v[i] /= h; });
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], lo = [0, 1, 2].map((i) => Math.min(o[i], a[i], d[i]) - 1), hi = [0, 1, 2].map((i) => Math.max(o[i], a[i], d[i]) + 1);
    const flat = tris.filter((q) => !q.lo.some((c, i) => c > hi[i]) && !q.hi.some((c, i) => c < lo[i])).map(({ t }) => { const s = t.map((c) => [u, v, n].map((e) => e.reduce((m, x, i) => m + x * (c[i] - o[i]), 0))); return { t: s, lo: [0, 1, 2].map((i) => Math.min(s[0][i], s[1][i], s[2][i])), hi: [0, 1, 2].map((i) => Math.max(s[0][i], s[1][i], s[2][i])) }; });
    const at = w > 1 && h > 1 && inside(flat, [0.35, 0.35, -0.02], [w - 0.35, h - 0.35, 0.02]); if (at) return o.map((c, i) => (c + u[i] * at[0] + v[i] * at[1]).toFixed(1)).join(', '); // without the frame
  }
  return null;
}
// Part of the directions to the far wall, the corners and the roof in which somebody on the court sees nothing but the dark behind the hall, and the place of the one nearest to the middle of the far wall
function holes(tris, { x: X, z: Z }) {
  let n = 0, open = 0, best = Infinity, at = []; const eye = [-9, 3.4, 1.7];
  for (let a = -70; a <= 70; a += 5) for (let e = 2; e <= 62; e += 3) {
    const c = Math.cos(e * Math.PI / 180), d = [Math.cos(a * Math.PI / 180) * c, Math.sin(e * Math.PI / 180), Math.sin(a * Math.PI / 180) * c]; n++;
    if (!blocked(tris, eye, eye.map((v, i) => v + d[i] * 200))) { open++; const f = Math.min((X - eye[0]) / d[0], Math.abs(d[2]) > 0.01 ? (Z * Math.sign(d[2]) - eye[2]) / d[2] : 999); if (Math.abs(a) < best) { best = Math.abs(a); at = d.map((v, i) => Math.round(eye[i] + v * f)); } }
  }
  return { part: open / n, at: at.join(', ') };
}

// A 2D context that only writes down what it gets
const KNOWN = new Set('arc arcTo beginPath bezierCurveTo clearRect clip closePath createLinearGradient createRadialGradient ellipse fill fillRect fillText lineTo moveTo quadraticCurveTo rect restore rotate save scale setLineDash setTransform resetTransform stroke strokeRect strokeText translate transform measureText'.split(' '));
function paperOf(errors) {
  let calls = 0; const bad = new Set(), values = {};
  return { get calls() { return calls; }, context: new Proxy(values, {
    get(o, key) { if (key in o) return o[key]; if (!KNOWN.has(key)) { if (typeof key === 'string' && !/^(fill|stroke|line|global|text|font|shadow|miter)/.test(key)) bad.add(key) && errors.push(`mural: g.${String(key)} is not allowed`); return undefined; }
      return (...args) => { calls++; if (args.some((v) => typeof v === 'number' && !Number.isFinite(v))) { if (!bad.has(key)) errors.push(`mural: g.${key}(${args}) has a number that is none`); bad.add(key); } return /^create/.test(key) ? { addColorStop() {} } : key === 'measureText' ? { width: 10 } : undefined; }; },
    set(o, key, v) { if (typeof v === 'number' && !Number.isFinite(v)) errors.push(`mural: g.${String(key)} = ${v}`); o[key] = v; return true; },
  }) };
}

// What the text of a file may not do, and its size in the game -> { errors, size }
export function readStadium(source) {
  const errors = [], code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  for (const [, from] of source.matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s*['"]([^'"]+)['"]/gm)) if (!/^\.\.\/kit\/(parts|standard)\.js$/.test(from)) errors.push(`it may only import ../kit/parts.js, not ${from}`);
  for (const [what, name] of [[/Math\.random/, 'Math.random'], [/\b(https?:|data:)/, 'an address or picture data'], [/\bimport\s*\(/, 'import()'], [/\b(fetch|document|window|globalThis|localStorage|eval|Date|performance|setTimeout)\b/, 'the browser or the clock'], [/\bImage\b|drawImage/, 'a picture file']]) if (what.test(code)) errors.push(`it must not use ${name}`);
  const size = Buffer.byteLength(transformSync(source, { minify: true, format: 'esm', charset: 'utf8' }).code);
  if (size > BUDGET.file) errors.push(`${size} bytes after minifying, at most ${BUDGET.file}`);
  return { errors, size };
}

// sizes: [3] for the European clubs
export function checkStadium(file, { sizes = [1, 2, 3] } = {}) {
  const errors = [], hints = [], numbers = [], letters = (text) => `${text?.de?.length ?? '-'} and ${text?.en?.length ?? '-'}`, need = (ok, text) => { if (!ok) errors.push(text); return ok; };
  // the form of the export
  need(/^[a-z]+$/.test(file.id || ''), 'id: small letters a-z'); need(Array.isArray(file.colors) && file.colors.length >= 2 && file.colors.every((c) => HEX.test(c)), 'colors: two or more "#rrggbb"');
  for (const [key, text, most] of [['name', file.name, TEXT.name], ['hello', file.hello, TEXT.hello], ['landmark.name', file.landmark?.name, TEXT.landmark]]) for (const l of ['de', 'en']) need(typeof text?.[l] === 'string' && text[l].trim().length > 1 && text[l].length <= most, `${key}.${l}: a text with 2 to ${most} letters`);
  for (const key of ['ground', 'house', 'stands']) need(typeof file[key] === 'function', `${key}: a function`);
  if (!file.open) for (const key of ['room', 'mural']) need(typeof file[key] === 'function', `${key}: a function`);
  need(typeof file.landmark?.build === 'function' && (typeof file.landmark.at === 'function' || (Array.isArray(file.landmark.at) && file.landmark.at.every(Number.isFinite))), 'landmark: { name, at: [x, z] or (k) => [x, z], build(l) }');
  for (const key of ['out', 'wood', 'area']) need(HEX.test(file.look?.[key] || ''), `look.${key}: "#rrggbb"`); if (file.glass || file.open) need(file.look?.steps?.length === 2, 'look.steps: two colours for the stand behind the camera');
  if (file.art) need(file.art.every((v) => [256, 512, 1024, 2048].includes(v)) && file.art[0] * file.art[1] <= 1024 * 512, 'art: powers of two, at most 1024 x 512 points');
  try { const m = moodOf(file.mood); lightOfHall(file.light); floorOf(file.floor); need(m.sun[1] >= 0.25 && m.sun[2] >= 0.3, 'mood.sun: [x, y, z] with y >= 0.25 and z >= 0.3, or the front lies in the dark'); for (const k of ['light', 'sky', 'warm', 'shade', 'top', 'low', 'cloud', 'earth', 'land']) need(HEX.test(m[k]), `mood.${k}: "#rrggbb"`);
    for (const k of ['sun', 'sky']) { const c = lightOfHall(file.light)[k]; need([1, 3, 5].every((i) => parseInt(c.slice(i, i + 2), 16) >= 0xa8), `light.${k}: a pale colour, every part at least a8`); } } catch (e) { errors.push(e.message); }
  let form = `letters de and en: name ${letters(file.name)} (2 to ${TEXT.name}), hello ${letters(file.hello)} (2 to ${TEXT.hello}), landmark ${letters(file.landmark?.name)} (2 to ${TEXT.landmark})`;
  if (errors.length) return { errors, hints, numbers, form };

  if (file.mural) { const paper = paperOf(errors), [w, h] = file.art || [1024, 256]; try { file.mural(paper.context, w, h); form += `. Wall picture: ${paper.calls} strokes (>= 20)`; need(paper.calls >= 20, `mural: only ${paper.calls} strokes, paint a picture of the city`); } catch (e) { errors.push(`mural: ${e.message}`); } }

  if (!sizes.length) return { errors, hints, numbers, form }; // only the form

  // the same picture every time
  const print = (size) => { const q = shapesOf(file, size); return [...Object.values(q.outside), q.stands.solid].map((b) => b.p.reduce((a, v, i) => (a * 31 + Math.round(v * 1000) * (i % 7 + 1)) % 1000000007, 7)).join(); };
  try { need(print(sizes[0]) === print(sizes[0]), 'two builds give two different pictures. Use rnd(), and keep no state between them'); } catch { /* the error comes again below, with its place */ }
  for (const size of sizes) {
    const own = [], ask = (ok, text) => { if (!ok) own.push(`size ${size}: ${text}`); return ok; }; let s, ms;
    try { const t = performance.now(); s = shapesOf(file, size); ms = Math.round(performance.now() - t); } catch (e) { errors.push(`size ${size}: ${e.message} ${(e.stack || '').split('\n')[1]?.trim() || ''}`); continue; }
    const { outside: o, stands, inside: room, room: dims } = s, builders = { ...o, stands: stands.solid, standsGlow: stands.glow, ...(room && { walls: room.walls, wallGlow: room.glow, beams: room.beams, lamps: room.lamps }) };
    for (const [name, b] of Object.entries(builders)) ask(b.p.every(Number.isFinite) && b.n.every(Number.isFinite) && b.c.every(Number.isFinite), `${name}: a number that is none (NaN)`);
    if (own.length) { errors.push(...own); continue; }
    const plot = PLOT, shell = trisOf(o.shell, o.lamp, o.glass), land = trisOf(o.land, o.glow, o.air), mark = trisOf(s.landmark, s.landmarkGlow), solid = trisOf(stands.solid), all = trisOf(stands.solid, stands.glow), walls = room ? trisOf(room.walls, room.glow) : [], roof = room ? trisOf(room.beams, room.lamps) : [];

    // room
    if (room) for (const k of ['x', 'z', 'h']) { const [a, e] = ROOM[k][size - 1]; ask(dims[k] >= a && dims[k] <= e, `hall.${k} = ${dims[k]}, allowed ${a} to ${e}`); }
    // outside: the box of the building
    const out = boundsOf(shell);
    ask(shell.length && out.lo[0] >= plot.x0 && out.hi[0] <= plot.x1[size - 1] && out.lo[2] >= -plot.z[size - 1] && out.hi[2] <= plot.z[size - 1] && out.hi[1] <= plot.h[size - 1], `the building leaves its plot: x ${out.lo[0].toFixed(1)} to ${out.hi[0].toFixed(1)}, z ${out.lo[2].toFixed(1)} to ${out.hi[2].toFixed(1)}, up to ${out.hi[1].toFixed(1)}. Allowed: x ${plot.x0} to ${plot.x1[size - 1]}, z +-${plot.z[size - 1]}, up to ${plot.h[size - 1]}`);
    ask(out.lo[0] < -33 && out.lo[0] > -50.1, 'the front of the building stands at about x = -37, where the way ends');
    for (let k = 1; k < o.ground.p.length; k += 3) if (Math.abs(o.ground.p[k]) > 0.3) { ask(false, 'ground: only flat areas at y = 0. Use land for everything higher'); break; }
    // below the ground
    const lowest = (b, n = b.p.length) => { let m = 1; for (let k = 1; k < n; k += 3) if (b.p[k] < b.p[m]) m = k; return n ? [b.p[m - 1], b.p[m], b.p[m + 1]].map((v) => v.toFixed(1)) : [0, 0, 0]; }, own2 = (b, mark2) => b.p.length - mark2.p.length; // the landmark is built last
    for (const [name, at] of [['the building', lowest(o.shell)], ['a lamp of the building', lowest(o.lamp)], ['glass', lowest(o.glass)], ['land', lowest(o.land, own2(o.land, s.landmark))], ['glow', lowest(o.glow, own2(o.glow, s.landmarkGlow))]]) ask(at[1] >= LOW.outside, `${name} goes down to y ${at[1]} at ${at}, at most 1 m below the ground. The ground has no depth, so deeper parts shine through it`);
    for (const b of [s.landmark, s.landmarkGlow]) { const at = lowest(b); if (at[1] < LOW.outside) hints.push(`the landmark goes down to y ${at[1]} at ${at}: what lies deeper than 1 m shines through the ground`); }
    for (const [name, b] of Object.entries({ 'the stands': stands.solid, 'lights of the stands': stands.glow, ...(room && { walls: room.walls, 'lights of the walls': room.glow }) })) { const at = lowest(b); ask(at[1] >= LOW.inside, `${name}: y ${at[1]} at ${at}, nothing may go below 0. The floor has no depth, so it shines through`); }
    const big = [[plot.x0 - 2, 0.6, -plot.z[2] - 2], [plot.x1[2] + 2, 200, plot.z[2] + 2]], hit = inside(trisOf(o.land, o.glow), ...big), cloud = inside(trisOf(o.air), [big[0][0], plot.h[size - 1], big[0][2]], big[1]); // smoke in `air` may rise from the building
    ask(!cloud || file.open, `air: the smoke over the building rises above ${plot.h[size - 1]} m, at ${cloud}`);
    if (!file.open) ask(!hit, `land stands on the place of the big stadium at ${hit}. Use free(x, z), and shell for what belongs to the building`);
    const way = inside([...land, ...shell], [WAY.x0, 0.3, -WAY.z], [WAY.x1, WAY.up, WAY.z]); ask(!way, `something stands in the way of the fans at ${way}`);
    for (const q of [-1, 1]) { const f = inside(land, [FLAGS.x0, 0.6, q > 0 ? FLAGS.z[0] : -FLAGS.z[1]], [FLAGS.x1, FLAGS.up, q > 0 ? FLAGS.z[1] : -FLAGS.z[0]]); ask(!f, `something stands at the flags of the teams at ${f}`); }
    // the TV flight
    const scene = [...shell, ...land];
    for (let t = 0; t < INTRO.inside - 0.05; t += 0.1) { const p = flight(t, !!file.open).slice(0, 3); if (near(scene, p, FLY)) { ask(false, `the camera of the TV flight comes closer than ${FLY} m at ${t.toFixed(1)} s, at ${p.map((v) => v.toFixed(0))}`); break; } }
    // the landmark: half of it in the picture, large enough, and its top neither cut off nor behind the building
    const lp = s.landmark.p, pts = [], V = new THREE.Vector3(), step = Math.max(1, Math.floor(lp.length / 3 / 48)); let peak = 0;
    for (let k = 0; k < lp.length; k += 3) { if (k % (step * 3) === 0) pts.push([lp[k], lp[k + 1], lp[k + 2]]); if (lp[k + 1] > lp[peak + 1]) peak = k; }
    const top = [lp[peak], lp[peak + 1], lp[peak + 2]]; let seen = 0, whole = 0;
    for (let t = 0.4; t < 4.9; t += 0.3) {
      const at = flight(t, !!file.open), eye = at.slice(0, 3), cam = cameraAt(at), lo = [9, 9], hi = [-9, -9]; let n = 0;
      for (const p of pts) { V.fromArray(p).project(cam); if (V.z < 1 && Math.abs(V.x) < 0.98 && Math.abs(V.y) < 0.98 && !blocked(shell, eye, p)) { n++; [V.x, V.y].forEach((v, a) => { lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); }); } }
      if (n <= pts.length * 0.5 || Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 <= SEEN.size) continue;
      whole += 0.3; V.fromArray(top).project(cam); if ((V.y + 1) / 2 <= SEEN.top && Math.abs(V.x) < 0.98 && !blocked(shell, eye, top)) seen += 0.3;
    }
    ask(seen >= SEEN.time - 0.01, whole >= SEEN.time - 0.01 ? `the top of the landmark (${Math.round(top[1])} m high) is cut off or behind the building: seen with its top for only ${seen.toFixed(1)} s of the TV flight, at least ${SEEN.time}. Good: 40 to 55 m high at about x 80, z -120` : `the landmark is well seen for only ${seen.toFixed(1)} s of the TV flight, at least ${SEEN.time}. Good: 40 to 55 m high at about x 80, z -120`);
    ask(!inside(mark, [plot.x0 - 3, -5, -plot.z[2] - 3], [plot.x1[2] + 3, 300, plot.z[2] + 3]) || file.open, 'the landmark touches the place of the big stadium');

    // inside: free air, seats, stairs, view
    const air = [[AIR.x0, 0.06, -AIR.z], [AIR.x1, AIR.up, AIR.z]];
    for (const [name, list] of [['the stands', all], ['the walls', walls], ['the roof', roof], ...(file.open || file.glass ? [['the land', land]] : [])]) { const p = inside(list, [name === 'the land' ? -45 : air[0][0], ...air[0].slice(1)], air[1]); ask(!p, `${name} reach into the free air over the court at ${p}. Free: |z| < ${AIR.z}, x < ${AIR.x1}, up to ${AIR.up} m`); }
    const b = boundsOf(all); if (room) ask(b.hi[0] <= dims.x + 0.3 && b.hi[2] <= dims.z + 0.3 && b.lo[2] >= -dims.z - 0.3, `the stands go through the walls: up to x ${b.hi[0].toFixed(1)}, z ${b.lo[2].toFixed(1)} to ${b.hi[2].toFixed(1)}`);
    const seats = stands.seats, [least, most] = BUDGET.seats[size - 1];
    ask(seats.length >= least && seats.length <= most, `${seats.length} seats, allowed ${least} to ${most}`);
    const sides = [0, 1].map((team) => seats.filter((q) => blockOf(q[0], q[2]) === team).length); sides.forEach((n, i) => ask(n >= 40, `only ${n} seats for the fans of the team on the ${i ? 'right' : 'left'}, at least 40`));
    const cells = new Map(); let close = 0;
    for (const q of seats) {
      const [x, y, z] = q;
      if (!(q.length === 5 && q.every(Number.isFinite) && y > 0.1 && (x > EDGE.FX || Math.abs(z) > EDGE.FZ))) { ask(false, `a seat in front of the stands at ${[x, y, z].map((v) => v.toFixed(1))}`); break; }
      if (Math.abs(z) > EDGE.FZ && x < EDGE.X1 && AISLES.some((a) => Math.abs(x - a) < 0.7)) { ask(false, `a seat on the stairs at ${[x, y, z].map((v) => v.toFixed(1))}`); break; }
      if (room && (x > dims.x - 0.25 || Math.abs(z) > dims.z - 0.25 || y > dims.h - 2)) { ask(false, `a seat in the wall or the roof at ${[x, y, z].map((v) => v.toFixed(1))}`); break; }
      for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) for (const w of cells.get(`${Math.round(x) + i} ${Math.round(z) + k}`) || []) if (Math.hypot(w[0] - x, w[2] - z) < 0.55 && Math.abs(w[1] - y) < 1.2) close++;
      const key = `${Math.round(x)} ${Math.round(z)}`; (cells.get(key) || cells.set(key, []).get(key)).push(q);
    }
    ask(!close, `${close} seats are closer than 0.55 m to another one`);
    for (const side of [-1, 1]) {
      let old = 0; for (let d = -1; d < 14; d += 0.1) { const h = stands.heightAt(d, side); if (!(Number.isFinite(h) && h >= old && (d >= 0 || h === 0))) { ask(false, 'the steps go down towards the back'); break; } old = h; }
      for (const a of AISLES) { let from = [a + 0.03, 1, side * 14.9]; for (const [d, w, h] of stands.rows[side < 0 ? 'left' : 'right']) { const z = side * (EDGE.FZ + d + w * 0.55), to = [a + 0.03, h + 1, z]; if (d + w * 0.55 > stands.climb(side) + 0.4) break;
        if (blocked(solid, from, to) || blocked(walls, from, to)) { ask(false, `something stands on the stairs at x ${a}, z ${z.toFixed(1)}. A railing or a front there needs { gaps: true }`); break; } from = to;
        if (blocked(solid, [a + 0.03, h + 0.12, z], [a + 0.03, h + 1.9, z]) || blocked(walls, [a + 0.03, h + 0.12, z], [a + 0.03, h + 1.9, z])) { ask(false, `something stands on the stairs at x ${a}, z ${z.toFixed(1)}`); break; } if (!blocked(solid, [a + 0.03, h + 0.12, z], [a + 0.03, h - 0.15, z])) { ask(false, `there is no step under the fans on the stairs at x ${a}, z ${z.toFixed(1)}`); break; } } }
      // the rays above are thin: a railing at the height of the chest needs a whole body
      const way2 = stands.rows[side < 0 ? 'left' : 'right'].filter(([d]) => d < stands.climb(side)); body: for (const a of AISLES) for (const [i, [d, w, h]] of way2.entries()) {
        const z0 = EDGE.FZ + d - (i ? 0 : 0.3), z1 = EDGE.FZ + d + w, low = (way2[i + 1]?.[2] ?? h) + 0.15, hit2 = inside([...solid, ...walls], [a - 0.3, low, side < 0 ? -z1 : z0], [a + 0.3, h + 1.8, side < 0 ? -z0 : z1]);
        if (hit2) { ask(false, `something stands on the stairs at ${hit2}. A railing or a front there needs { gaps: true }`); break body; }
      }
      if (stands.rows[side < 0 ? 'left' : 'right'].length) ask(stands.climb(side) >= 1.2, 'the stairs are shorter than 1.2 m');
    }
    const opaque = [...solid, ...walls]; let bad = 0, rays = 0, where = '';
    for (let k = 0; k < seats.length; k += Math.ceil(seats.length / 70)) { const [x, y, z, face] = seats[k], eye = [x + Math.sin(face) * 0.3, y + 1.1, z + Math.cos(face) * 0.3]; for (const aim of [[0, 1, 0], [Math.max(-18, Math.min(18, x)), 1, Math.max(-9, Math.min(9, z))]]) { rays++; if (blocked(opaque, eye, aim)) { bad++; where = [x, y, z].map((v) => v.toFixed(1)).join(', '); } } }
    ask(bad <= rays * 0.06, `${Math.round(bad / rays * 100)} % of the looks from the seats to the court are blocked, for example from ${where}`);
    const counts = [0, 0.5, 1].map((f) => planOf(file, { size, fill: f }).stands(['#ff0000', '#0000ff']).seats.length); ask(counts[0] >= 12 && counts[0] < counts[1] && counts[1] < counts[2], `fans with fill 0, 0.5 and 1: ${counts}`);

    // the picture of the city must be seen behind the menus, when the flight comes in, and in the small hall in a fast break. In an attack at the goal the camera looks too far down
    const picture = {};
    if (room) {
      const { p } = room.pictures, block = [...solid, ...walls, ...roof];
      for (const [name, where, cam, least2] of [['menu', 'behind the menus', cameraAt([-9, 3.4, 1.7, 7, 0.9, 0]), PICTURE.menu], ['flight', 'when the flight comes in', cameraAt(flight(7.6, false)), PICTURE.flight], ['break', 'in a fast break', breakCamera(), PICTURE.break[size - 1]]]) {
        const eye = cam.position.toArray(); let sum = 0;
        for (let k = 0; k < p.length; k += 12) {
          const c = [0, 1, 2, 3].map((q) => p.slice(k + q * 3, k + q * 3 + 3)), on = (u, v) => [0, 1, 2].map((a) => (c[0][a] * (1 - u) + c[1][a] * u) * (1 - v) + (c[3][a] * (1 - u) + c[2][a] * u) * v), flat = c.map((q) => new THREE.Vector3(...q).project(cam)); if (flat.some((q) => q.z > 1)) continue;
          const area = Math.abs((flat[2].x - flat[0].x) * (flat[3].y - flat[1].y) - (flat[3].x - flat[1].x) * (flat[2].y - flat[0].y)) / 8; let n = 0;
          for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const q = on((i + 0.5) / 12, (j + 0.5) / 4); V.fromArray(q).project(cam); if (Math.abs(V.x) < 1 && Math.abs(V.y) < 1 && !blocked(block, eye, q.map((v, a) => eye[a] + (v - eye[a]) * 0.985))) n++; }
          sum += area * n / 48;
        }
        picture[name] = sum; ask(sum >= least2, `the wall picture fills only ${(sum * 100).toFixed(1)} % of the screen ${where}, at least ${least2 * 100}. Hang it lower, or make it larger`);
      }
    }

    for (const [name, list] of [['stands', all], ['walls', walls], ['building', shell], ['landmark', mark]]) { const f = flicker(list); ask(!f.length, `${name}: ${f.length} faces of two colours lie in the same place and flicker. Move one by 2 cm: ${f.slice(0, 3).join(' | ')}`); }

    // what only an eye can judge
    if (room) {
      const at = throughPicture(walls, room.pictures.p); if (at) hints.push(`size ${size}: something on the wall goes through the wall picture or flickers with it at ${at}. Hang the picture further out: mural({ out: 0.7 })`);
      const hole = holes([...solid, ...walls, ...roof], dims); if (hole.part > 0.004) hints.push(`size ${size}: ${(hole.part * 100).toFixed(1)} % of what one sees from the court is a dark hole between walls and roof, for example at ${hole.at}. Close it: r.shell() with { end: colour }, or walls that reach up to the ceiling`);
    }
    const late = cameraAt(flight(4.6, !!file.open)), over = (p) => { V.fromArray(p).project(late); return V.z < 1 && Math.abs(V.x) < 1 && V.y > 0.98; }, tallest = out.hi[1]; let cut = tallest;
    for (const q of [o.shell, o.lamp]) for (let k = 0; k < q.p.length; k += 3) if (q.p[k + 1] < cut && over(q.p.slice(k, k + 3))) cut = q.p[k + 1];
    for (const q of s.signs) if (over([q.at[0], q.at[1] + q.h / 2, q.at[2]])) hints.push(`size ${size}: the sign "${q.text}" at ${q.at} is cut off at the end of the flight (4.6 s)`);

    // budgets. The floor mirrors the room, and land that is seen in the match is drawn once more for its shadow
    const full = seated(seats, FILL[1]), back = full.filter((q) => depthOf(q) > NEAR).length, people = (full.length - back) * FAN + back * FAR_FAN;
    const parts = { stands: count(stands.solid, stands.glow), 'walls, twice': room ? 2 * count(room.walls, room.glow) : 0, 'roof, twice': room ? 2 * count(room.beams, room.lamps) : 0, crowd: people }, place = { building: count(o.shell, o.lamp, o.glass), 'ground and land': count(o.ground, o.land, o.glow, o.air) - count(s.landmark, s.landmarkGlow) };
    const n = { size, seats: seats.length, inside: Math.round(count(stands.solid, stands.glow) + (room ? 2 * count(room.walls, room.glow, room.beams, room.lamps) : 0) + people + (file.open || file.glass ? count(o.ground, o.land, o.land, o.glow, o.air) : 0)), outside: Math.round(count(o.ground, o.land, o.glow, o.air, o.shell, o.lamp, o.glass)), landmark: Math.round(count(s.landmark, s.landmarkGlow)), ms, picture, seen: Math.round(seen * 10) / 10, bulk: (out.hi[0] - out.lo[0]) * (out.hi[1] - out.lo[1]) * (out.hi[2] - out.lo[2]), front: out.hi[2] - out.lo[2], light: [...trisOf(o.lamp), ...(room ? trisOf(room.glow, room.lamps) : []), ...trisOf(stands.glow)].reduce((a, q) => a + areaOf(q.t), 0) };
    ask(n.inside <= BUDGET.inside[size - 1], `${n.inside} triangles inside with a full crowd, at most ${BUDGET.inside[size - 1]}`); ask(n.outside <= BUDGET.outside, `${n.outside} triangles outside, at most ${BUDGET.outside}`); ask(n.landmark <= BUDGET.landmark, `${n.landmark} triangles for the landmark, at most ${BUDGET.landmark}`);
    ask(n.landmark >= 60, 'the landmark is almost empty'); ask(s.signs.length <= 4, 'at most 4 signs');
    const sum = (v) => Math.round(v * 10) / 10, span = (a, e) => `${sum(a)} to ${sum(e)}`, [lo, hi] = [out.lo, out.hi];
    n.facts = { // what the preview and the test print: [value, limit]
      'hall x, z, height': room ? [`${dims.x}, ${dims.z}, ${dims.h}`, ['x', 'z', 'h'].map((k) => ROOM[k][size - 1].join('-')).join(', ')] : ['open', ''],
      'building x': [span(lo[0], hi[0]), `${plot.x0} to ${plot.x1[size - 1]}`], 'building z': [span(lo[2], hi[2]), `+-${plot.z[size - 1]}`], 'building height': [sum(hi[1]), `<= ${plot.h[size - 1]}`], 'cut off at 4.6 s, upper m': [sum(tallest - cut), 'no face there'],
      seats: [n.seats, `${least} to ${most}`], 'seats left, right': [sides.join(', '), '>= 40'], 'fans with fill 0, 0.5, 1': [counts.join(', '), 'more and more'], 'stairs left, right, m': [[-1, 1].map((q) => sum(stands.climb(q))).join(', '), '>= 1.2'], 'looks that are blocked %': [Math.round(bad / rays * 100), '<= 6'],
      'triangles inside': [n.inside, `<= ${BUDGET.inside[size - 1]}`], ...Object.fromEntries(Object.entries(parts).map(([k, v]) => [`- ${k}`, [Math.round(v), '']])), 'triangles outside': [n.outside, `<= ${BUDGET.outside}`], ...Object.fromEntries(Object.entries(place).map(([k, v]) => [`- ${k}`, [Math.round(v), '']])), '- landmark': [n.landmark, `<= ${BUDGET.landmark}`],
      'landmark seen with its top, s': [n.seen, `>= ${SEEN.time}`], 'landmark top, m': [Math.round(top[1]), 'good: 40 to 55'], ...Object.fromEntries(room ? [['behind the menus', 'menu', PICTURE.menu], ['in the flight', 'flight', PICTURE.flight], ['in a fast break', 'break', PICTURE.break[size - 1]]].map(([t, k, v]) => [`wall picture ${t} %`, [sum(picture[k] * 100), `>= ${v * 100}`]]) : []), signs: [s.signs.length, '<= 4'],
    };
    numbers.push(n); errors.push(...own);
  }
  for (let i = 1; i < numbers.length; i++) { // the same stadium, but clearly larger
    const [a, b] = [numbers[i - 1], numbers[i]], t = `size ${b.size} compared with size ${a.size}`;
    need(b.seats >= a.seats * 1.3, `${t}: ${a.seats} -> ${b.seats} seats, at least 1.3 times as many`); need(b.bulk >= a.bulk * 1.25, `${t}: the building must be clearly larger`); need(b.front >= a.front + 2, `${t}: the front must be wider`); need(b.light > a.light, `${t}: more lamps and lit windows`);
    Object.assign(b.facts, { 'seats, times the size before': [(b.seats / a.seats).toFixed(2), '>= 1.3'], 'building, times the size before': [(b.bulk / a.bulk).toFixed(2), '>= 1.25'], 'front wider than before, m': [(b.front - a.front).toFixed(1), '>= 2'], 'lit area, times the size before': [(b.light / a.light).toFixed(2), '> 1'] });
  }
  return { errors, hints: [...new Set(hints)], numbers, form };
}

// Every number of the test beside its limit, one row for each, as text. size = bytes of the file from readStadium()
export function tableOf({ numbers, form, hints = [] }, size = null) {
  const rows = [['', ...numbers.flatMap((n) => [`size ${n.size}`, 'limit'])], ...[...new Set(numbers.flatMap((n) => Object.keys(n.facts)))].map((key) => [key, ...numbers.flatMap((n) => n.facts[key] || ['', ''])])].map((r) => r.map(String));
  const wide = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  return [...(size === null ? [] : [`file: ${size} of ${BUDGET.file} bytes after minifying${size > BUDGET.file ? ', TOO LARGE' : `, ${BUDGET.file - size} left`}`]), form, ...(numbers.length ? rows.map((r) => r.map((v, i) => (i % 2 ? v.padStart(wide[i]) : v.padEnd(wide[i]))).join('  ').trimEnd()) : []), ...hints.map((t) => `LOOK AT THIS: ${t}`)].join('\n');
}
