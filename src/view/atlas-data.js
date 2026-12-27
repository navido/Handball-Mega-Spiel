// Bakes the land of the 3D world map: height, colours, slopes and shadows. No three.js and no Math.random, tested in tests/unit/map.test.js.
import { at, COAST, H, W } from '../shared/map.js';
import { makeNoise } from './noise.js';

export const UNIT = 100; // points of the map per metre in the scene
const NOISE = 128, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Mountains as lines in the space of land.js: [height in metres of the scene, width in points, ...points]
const RANGES = [
  [0.3, 24, [22, 150], [44, 190], [66, 232], [88, 268]], [0.3, 17, [158, 352], [170, 392], [184, 430], [187, 470], [189, 505]],
  [0.24, 14, [610, 100], [614, 150], [612, 190]], [0.46, 25, [655, 246], [684, 264], [718, 272], [742, 262]], [0.24, 24, [690, 232], [730, 222]],
  [0.2, 13, [398, 266], [428, 262]], [0.24, 20, [538, 318], [548, 350], [546, 384]], [0.2, 15, [500, 474], [520, 466]], [0.2, 13, [889, 440], [897, 484]],
  [0.24, 24, [742, 146], [778, 126], [826, 104], [886, 114]], [0.2, 9, [434, 184], [447, 186]], [0.23, 9, [440, 116], [450, 96], [460, 78]],
  [0.18, 13, [558, 236], [590, 250]], [0.16, 16, [196, 210], [214, 190]], [0.13, 12, [266, 420], [256, 436]],
];
// Patches of colour: [x, y, radius x, radius y] in the space of land.js
const SAND = [[450, 298, 150, 42], [566, 298, 50, 44], [752, 220, 66, 24], [842, 462, 56, 32], [74, 262, 42, 26], [600, 250, 44, 22], [530, 440, 26, 22]];
const WOOD = [[216, 394, 74, 50], [488, 382, 50, 34], [800, 330, 64, 44], [170, 150, 90, 36], [650, 150, 140, 36], [488, 150, 44, 26], [452, 92, 26, 30], [880, 432, 24, 40], [190, 232, 34, 30], [746, 300, 34, 30]];
const ICE = [[285, 40, 90, 84], [120, 60, 160, 44], [700, 46, 280, 40], [452, 62, 30, 24]];

const box = (list) => list.map(([x, y, rx, ry]) => { const [a, b] = at(x, y); return [a, b, rx * 1.15, ry * 1.3]; });
const lines = RANGES.map(([high, wide, ...pts]) => ({ high, wide: wide * 1.5, pts: pts.map(([x, y]) => at(x, y)) }));

// Parts of land in every pixel, 0..1. Even-odd rule, three lines per row.
function fill(w, h, k) {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (const s of [1 / 6, 1 / 2, 5 / 6]) {
    const Y = (y + s) / k, cuts = [];
    for (const r of COAST) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > Y) !== (r[j][1] > Y)) cuts.push((r[j][0] - r[i][0]) * (Y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]);
    cuts.sort((a, b) => a - b);
    for (let c = 0; c + 1 < cuts.length; c += 2) {
      const a = cuts[c] * k, b = cuts[c + 1] * k;
      for (let x = Math.max(0, Math.floor(a)); x < Math.min(w, Math.ceil(b)); x++) out[y * w + x] += Math.max(0, Math.min(b, x + 1) - Math.max(a, x)) / 3;
    }
  }
  return out;
}
// Box blur in both directions, two times. Nothing is outside.
function blur(src, w, h, r) {
  let a = src, b = new Float32Array(w * h);
  for (let pass = 0; pass < 4; pass++) {
    const across = pass % 2 === 0, n = across ? w : h, m = across ? h : w, step = across ? 1 : w, row = across ? w : 1;
    for (let j = 0; j < m; j++) {
      let sum = 0;
      for (let i = 0; i < r; i++) sum += a[j * row + i * step];
      for (let i = 0; i < n; i++) {
        if (i + r < n) sum += a[j * row + (i + r) * step];
        if (i - r - 1 >= 0) sum -= a[j * row + (i - r - 1) * step];
        b[j * row + i * step] = sum / (2 * r + 1);
      }
    }
    [a, b] = [b, a === src ? new Float32Array(w * h) : a];
  }
  return a;
}
function rangeAt(x, y, bump) {
  let best = 0;
  for (const { high, wide, pts } of lines) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], dx = pts[i + 1][0] - ax, dy = pts[i + 1][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t) / wide;
    if (d < 1) best = Math.max(best, high * (1 - d) ** 1.25 * bump);
  }
  return best;
}
const inside = (list, x, y, wave) => { let v = 0; for (const [a, b, rx, ry] of list) v = Math.max(v, 1 - Math.hypot((x - a) / rx, (y - b) / ry)); return smooth(-0.05, 0.4, v + wave); };
const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const C = Object.fromEntries(Object.entries({ grass: '#7cc353', meadow: '#a9d968', wood: '#2f8a45', sand: '#eec577', dune: '#d99f55', rock: '#8b7a68', cliff: '#b59c78', snow: '#f7fbff', beach: '#f6dfa0' }).map(([k, v]) => [k, rgb(v)]));

// -> { w, h, color: RGBA (A = sunlight), shape: RGBA (slope x, slope z, coast 0..1, distance to the coast), heightAt(x, y), woods(x, y) }
export function bakeLand(w = 768) {
  const k = w / W, h = Math.round(H * k), n = w * h, raw = makeNoise(NOISE);
  const noise = (u, v, c) => { // soft reading between the pixels
    const x = ((u % NOISE) + NOISE) % NOISE, y = ((v % NOISE) + NOISE) % NOISE, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = (i + 1) % NOISE, q = (j + 1) % NOISE;
    return ((raw[(j * NOISE + i) * 4 + c] * (1 - a) + raw[(j * NOISE + p) * 4 + c] * a) * (1 - b) + (raw[(q * NOISE + i) * 4 + c] * (1 - a) + raw[(q * NOISE + p) * 4 + c] * a) * b) / 255;
  };
  const land = fill(w, h, k), coast = blur(land, w, h, Math.max(1, Math.round(1.6 * k))), wide = blur(land, w, h, Math.round(17 * k));
  const high = new Float32Array(n), sand = new Float32Array(n), wood = new Float32Array(n), ice = new Float32Array(n), rough = new Float32Array(n);
  const sands = box(SAND), woods = box(WOOD), ices = box(ICE);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i;
    if (coast[o] < 0.02) { high[o] = -0.05; continue; }
    const x = i / k, y = j / k, soft = noise(x * 0.42, y * 0.42, 0), fine = noise(x * 0.75 + 31, y * 0.75, 1), wave = (soft - 0.5) * 0.9;
    const inland = smooth(0.35, 0.95, wide[o]), ridge = 1 - Math.abs(noise(x * 0.95 + 9, y * 0.95 + 5, 0) * 2 - 1);
    const top = rangeAt(x + (soft - 0.5) * 16, y + (fine - 0.5) * 14, 0.5 + 0.75 * ridge) * smooth(0.5, 0.9, coast[o]);
    high[o] = -0.05 + 0.105 * smooth(0.3, 0.75, coast[o]) + 0.045 * inland * soft + top;
    sand[o] = inside(sands, x, y, wave * 0.5); wood[o] = inside(woods, x, y, wave) * (1 - sand[o]); ice[o] = inside(ices, x, y, wave * 0.5); rough[o] = fine;
  }
  const color = new Uint8Array(n * 4), shape = new Uint8Array(n * 4), px = 1 / (k * UNIT); // metres per pixel
  const get = (i, j) => high[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)];
  const c = [0, 0, 0], mix = (to, t) => { for (let q = 0; q < 3; q++) c[q] += (to[q] - c[q]) * t; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i;
    shape[o * 4] = shape[o * 4 + 1] = 128; shape[o * 4 + 2] = coast[o] * 255; shape[o * 4 + 3] = wide[o] * 255;
    // shadow: is something higher on the way to the sun (top left)?
    let light = 1;
    if (wide[o] > 0.01) for (let s = 1, y = Math.max(0, high[o]) + 0.012; s < 15; s++) { y += px * 1.05; const over = get(i - Math.round(s * 1.15), j - Math.round(s * 0.75)) - y; if (over > 0) light = Math.min(light, 1 - smooth(0, 0.04, over)); }
    color[o * 4 + 3] = light * 255;
    if (coast[o] < 0.02) continue;
    const sx = (get(i + 1, j) - get(i - 1, j)) / (2 * px), sz = (get(i, j + 1) - get(i, j - 1)) / (2 * px), steep = Math.hypot(sx, sz);
    shape[o * 4] = clamp(128 + sx * 50, 0, 255); shape[o * 4 + 1] = clamp(128 + sz * 50, 0, 255);
    const e = high[o], f = rough[o];
    c[0] = C.grass[0]; c[1] = C.grass[1]; c[2] = C.grass[2];
    mix(C.meadow, smooth(0.35, 0.8, f) * 0.8); mix(C.wood, wood[o] * (0.65 + 0.35 * f)); mix(C.sand, sand[o]); mix(C.dune, sand[o] * smooth(0.45, 0.9, f) * 0.6);
    mix(C.beach, (1 - smooth(0.6, 0.86, coast[o])) * (1 - ice[o]) * 0.85);
    mix(sand[o] > 0.5 ? C.cliff : C.rock, smooth(0.11, 0.19, e + (f - 0.5) * 0.05) * 0.9); mix(C.rock, smooth(1.4, 3, steep) * smooth(0.08, 0.14, e) * 0.6);
    mix(C.snow, smooth(0.2, 0.27, e + (f - 0.5) * 0.09)); mix(C.snow, ice[o] * 0.96);
    const shade = 0.88 + 0.2 * f;
    for (let q = 0; q < 3; q++) color[o * 4 + q] = clamp(c[q] * shade, 0, 1) ** (1 / 2.2) * 255;
  }
  const pixel = (x, y) => clamp(Math.round(y * k), 0, h - 1) * w + clamp(Math.round(x * k), 0, w - 1);
  return {
    w, h, color, shape,
    heightAt(x, y) { return x < 0 || x > W || y < 0 || y > H ? -0.05 : high[pixel(x, y)]; },
    // what grows at a place: { wood, ice, sand } 0..1
    ground(x, y) { const o = pixel(x, y); return { wood: wood[o], ice: ice[o], sand: sand[o], coast: coast[o] }; },
  };
}
