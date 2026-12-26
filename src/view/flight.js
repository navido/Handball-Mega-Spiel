// The helicopter flight of the TV intro: around the stadium, over the back wall and down to the court.
// No three.js here, so that a test can check the whole path.
import { INTRO } from '../shared/intro.js';

// time, position x y z, point to look at x y z. The camera ends where the first attack starts.
const AROUND = [
  [0, 78, 62, 176, 0, 6, 0],
  [2.2, -38, 40, 128, 4, 7, -4],
  [4.2, -108, 33, 64, 10, 9, -10],
];
const LAND = [[7.3, -25, 10.4, 1.5, 12, 1, 0], [INTRO.seconds, -19, 7.4, 0, 6, 0, 0]];
const PATHS = {
  open: [...AROUND, [5.2, -66, 27, 19, 10, 3, -2], [INTRO.inside, -33, 19.5, 4, 12, 0, 0], ...LAND],
  closed: [...AROUND, [5.2, -78, 16, 17, -20, 7, 0], [INTRO.inside, -46, 8.5, 3, 0, 5, 0], ...LAND],
};

// Smooth curve through all points. Writes [x, y, z, look x, look y, look z] into out.
export function flight(t, open, out = []) {
  const keys = open ? PATHS.open : PATHS.closed, last = keys.length - 1;
  t = Math.min(Math.max(t, 0), INTRO.seconds);
  let i = 0;
  while (i < last - 1 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = (t - a[0]) / h;
  const slope = (k, c) => (k === 0 ? (keys[1][c] - keys[0][c]) / keys[1][0] : k === last ? 0 : (keys[k + 1][c] - keys[k - 1][c]) / (keys[k + 1][0] - keys[k - 1][0]));
  for (let c = 1; c <= 6; c++) {
    out[c - 1] = (2 * u ** 3 - 3 * u * u + 1) * a[c] + (u ** 3 - 2 * u * u + u) * h * slope(i, c)
      + (3 * u * u - 2 * u ** 3) * b[c] + (u ** 3 - u * u) * h * slope(i + 1, c);
  }
  return out;
}
