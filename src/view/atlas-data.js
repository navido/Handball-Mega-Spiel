// Bakes the land of the 3D world map: coasts, sand, woods and ice as soft pictures. The shader of atlas.js cuts hard comic edges out of them.
// No three.js and no Math.random, tested in tests/unit/map.test.js.
import { at, COAST, EXTRA, H, W } from '../shared/map.js';
import { makeNoise } from './noise.js';

export const UNIT = 100; // points of the map per unit in the scene
const NOISE = 128, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Mountains as lines in the space of land.js: [size of the peaks, colour, ...points]
export const RANGES = [
  [1, 'rock', [28, 160], [46, 196], [66, 234], [86, 268]], [1, 'red', [160, 362], [172, 396], [184, 434], [187, 474]],
  [0.8, 'rock', [612, 112], [612, 178]], [1.25, 'rock', [660, 250], [690, 264], [736, 266]], [0.8, 'red', [700, 228]],
  [0.75, 'red', [402, 266], [424, 262]], [0.9, 'red', [548, 330], [546, 378]], [0.8, 'red', [506, 472]], [0.7, 'red', [893, 446], [897, 478]],
  [0.85, 'rock', [752, 142], [786, 124], [830, 106], [884, 114]], [0.72, 'rock', [441, 186]], [0.8, 'rock', [452, 92], [459, 78]],
].map(([size, kind, ...pts]) => ({ size, kind, pts: pts.map(([x, y]) => at(x, y)) }));
// Patches of colour: [x, y, radius x, radius y] in the space of land.js
const SAND = [[450, 298, 150, 42], [566, 298, 50, 44], [752, 220, 66, 24], [842, 462, 56, 32], [74, 262, 42, 26], [600, 250, 44, 22], [530, 440, 26, 22]];
const WOOD = [[216, 394, 74, 50], [488, 382, 50, 34], [800, 330, 64, 44], [170, 150, 90, 36], [650, 150, 140, 36], [488, 150, 44, 26], [452, 92, 26, 30], [880, 432, 24, 40], [190, 232, 34, 30], [746, 300, 34, 30]];
const ICE = [[285, 40, 90, 84], [120, 60, 160, 44], [700, 46, 280, 40], [452, 62, 30, 24]];

const box = (list) => list.map(([x, y, rx, ry]) => { const [a, b] = at(x, y); return [a, b, rx * 1.15, ry * 1.3]; });
// Parts of land in every pixel, 0..1. Even-odd rule, three lines per row.
function fill(w, h, k, rings) {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (const s of [1 / 6, 1 / 2, 5 / 6]) {
    const Y = (y + s) / k, cuts = [];
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > Y) !== (r[j][1] > Y)) cuts.push((r[j][0] - r[i][0]) * (Y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]);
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
const inside = (list, x, y, wave) => { let v = 0; for (const [a, b, rx, ry] of list) v = Math.max(v, 1 - Math.hypot((x - a) / rx, (y - b) / ry)); return smooth(-0.05, 0.4, v + wave); };

// -> { w, h, land: RGBA = coast 0..1 (0.5 = the line), distance to the coast, sand (above 0.5) or ice (below 0.5), woods; ground(x, y) }
export function bakeLand(w = 640) {
  const k = w / W, h = Math.round(H * k), n = w * h, raw = makeNoise(NOISE);
  const noise = (u, v, c) => { // soft reading between the pixels
    const x = ((u % NOISE) + NOISE) % NOISE, y = ((v % NOISE) + NOISE) % NOISE, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = (i + 1) % NOISE, q = (j + 1) % NOISE;
    return ((raw[(j * NOISE + i) * 4 + c] * (1 - a) + raw[(j * NOISE + p) * 4 + c] * a) * (1 - b) + (raw[(q * NOISE + i) * 4 + c] * (1 - a) + raw[(q * NOISE + p) * 4 + c] * a) * b) / 255;
  };
  const solid = fill(w, h, k, COAST);
  for (const e of EXTRA) fill(w, h, k, [e]).forEach((v, i) => { if (v > solid[i]) solid[i] = v; });
  const coast = blur(solid, w, h, Math.max(1, Math.round(1.7 * k))), wide = blur(solid, w, h, Math.round(15 * k));
  const land = new Uint8Array(n * 4), sands = box(SAND), woods = box(WOOD), ices = box(ICE);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = (j * w + i) * 4, x = i / k, y = j / k, near = wide[o / 4];
    land[o] = coast[o / 4] * 255; land[o + 1] = near * 255; land[o + 2] = 128;
    if (near < 0.02) continue;
    const wave = (noise(x * 0.42, y * 0.42, 0) - 0.5) * 0.9, sand = inside(sands, x, y, wave * 0.5), ice = inside(ices, x, y, wave * 0.5);
    land[o + 2] = clamp(128 + (sand * (1 - ice) - ice) * 127, 0, 255); land[o + 3] = inside(woods, x, y, wave) * (1 - sand) * 255;
  }
  return {
    w, h, land,
    // what is at a place: { coast, sand, ice, wood } 0..1
    ground(x, y) {
      if (x < 0 || x > W || y < 0 || y > H) return { coast: 0, sand: 0, ice: 0, wood: 0 };
      const o = (clamp(Math.round(y * k), 0, h - 1) * w + clamp(Math.round(x * k), 0, w - 1)) * 4, z = (land[o + 2] - 128) / 127;
      return { coast: land[o] / 255, sand: Math.max(0, z), ice: Math.max(0, -z), wood: land[o + 3] / 255 };
    },
  };
}
