// Geometry of the world map. Pure numbers, tested in tests/unit/map.test.js. The view builds the 3D map from it (view/atlas.js).
// The outline is the one of land.js, but Europe is drawn larger, as under a magnifying glass: many of the countries are there.
import { COUNTRIES } from './world.js';
import { RINGS } from './land.js';

export const W = 1000, H = 640;
const LENS = { x: 452, y: 178, r: 340, zoom: 2.5 }, TALL = 1.12, DOWN = 34;

// Point of land.js -> point on the map
export function at(x, y) {
  const dx = x - LENS.x, dy = y - LENS.y, u = Math.hypot(dx, dy) / LENS.r;
  const k = u < 1 ? LENS.zoom / (1 + (LENS.zoom - 1) * u) : 1; // 1 at the edge of the lens, so nothing tears
  return [LENS.x + dx * k, (LENS.y + dy * k) * TALL + DOWN];
}

// Round coasts: curves through the middle of every edge. Long edges get more points first, because the lens bends them.
export const COAST = RINGS.map((ring) => {
  const pts = [], out = [];
  ring.forEach(([x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length], parts = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 24));
    for (let k = 0; k < parts; k++) pts.push(at(x + (a - x) * k / parts, y + (b - y) * k / parts));
  });
  const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  pts.forEach((p, i) => {
    const a = half(pts[(i + pts.length - 1) % pts.length], p), b = half(p, pts[(i + 1) % pts.length]);
    for (const t of [0, 0.25, 0.5, 0.75]) out.push([0, 1].map((c) => (1 - t) ** 2 * a[c] + 2 * t * (1 - t) * p[c] + t * t * b[c]));
  });
  return out;
});
// The simple outline has no Denmark and no Iceland. So it gets both, with an island beside Denmark. Norway and Japan get room for their landmarks.
const blob = (x, y, rx, ry, wave) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, r = 1 + 0.1 * Math.sin(a * 3 + wave); return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; });
export const EXTRA = [blob(486, 158, 31, 34, 1), blob(524, 176, 10, 8, 3), blob(412, 62, 34, 24, 2), blob(288, 96, 38, 27, 5), blob(868, 290, 23, 19, 4)]; // may overlap COAST

// Where the landmark and the marker of every country stand. In crowded Europe they stand a step aside.
export const PLACES = {
  germany: [560, 270], australia: [851, 508], usa: [106, 270], japan: [868, 292], brazil: [228, 480], kenya: [538, 530], egypt: [562, 414], india: [702, 372], iceland: [286, 96], norway: [400, 52], france: [372, 278], denmark: [492, 160],
};

// The world is round: flights over the Pacific leave the map on one side and come back on the other. ROUND = once around.
export const ROUND = 1120;
const LEGS = { australia: [0, 0.16], usa: [1, 0.1], japan: [-1, -0.1], brazil: [1, -0.08], kenya: [0, 0.14], egypt: [0, -0.3], india: [0, 0.2], iceland: [0, -0.12], norway: [0, 0.3], france: [0, -0.3], denmark: [0, 0.24] }; // [over the edge, bend]
// The flight to every country but the first: a, c, b = start, bend and end of a curve
export const ROUTE = COUNTRIES.slice(1).map((country, i) => {
  const a = PLACES[COUNTRIES[i].id], [over, bend] = LEGS[country.id], [x, y] = PLACES[country.id], b = [x + over * ROUND, y];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return { id: country.id, over, a, b, c: [a[0] + dx / 2 + dy * bend, a[1] + dy / 2 - dx * bend] };
});
export const along = ({ a, b, c }, t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k]);
