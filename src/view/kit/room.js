// The kit for walls, roof and lamps of a club's hall, seen from the inside. r = makeRoom(...), then room(r) of the stadium file fills it.
// far wall at x = r.X, side walls at z = +-r.Z, height r.H. The side behind the camera stays open.
import { Builder } from '../geo.js';
import { beam, loft, post, quad } from '../shapes.js';
import { nicheOf } from './niche.js';
import { arcOf, onWall, path } from './parts.js';

const PI = Math.PI, BACK = -45; // the side walls end behind the camera

export function makeRoom(tools, { x: X, z: Z, h: H }) {
  const walls = new Builder(), glow = new Builder(), beams = new Builder(), lamps = new Builder(), pictures = { p: [], uv: [], i: [] };
  // as seen from the court, from the left to the right end
  const wallOf = { far: [[X, -Z], [X, Z]], left: [[BACK, -Z], [X, -Z]], right: [[X, Z], [BACK, Z]] };
  const r = {
    ...tools, X, Z, H, wallOf, // wallOf.far, .left, .right = the two ends [x, z] of a wall, for onWall()
    niche: nicheOf(tools), // something in both corners beside the goal: niche(r.walls, (b, q) => {}, { m, y, scale }), see niche.js
    walls, glow, // what always stays: lit parts, and lamps or windows on the walls
    beams, lamps, // the roof. It is hidden when the camera is above it: lit parts and lamps
    // Plain walls with a band. Two strips lie on each other, so the band is 5 cm thicker. side = colour of the side walls
    plain({ color = '#5f7fae', side = color, band = '', y = 7.2, h = 1, x = X, z = Z } = {}) {
      walls.box(0.4, H, z * 2 + 0.4, { color, at: [x + 0.2, H / 2, 0] }); for (const s of [-1, 1]) walls.box(x - BACK, H, 0.4, { color: side, at: [(x + BACK) / 2, H / 2, s * (z + 0.2)] });
      if (band) r.band(y, h, band);
    },
    band(y, h, color, { b = walls, t = 0.06 } = {}) { b.box(t, h, Z * 2 - 0.1, { color, at: [X - t / 2, y, 0] }); for (const s of [-1, 1]) b.box(X - BACK - 0.1, h, t, { color, at: [(X + BACK) / 2, y, s * (Z - t / 2)] }); },
    // b = a Builder or a list of them: r.on('left', ([b, g], length) => {}, [r.walls, r.glow]) for a candle with its flame.
    // Draws in the coordinates of a wall: x along it from the left end, y up, z = metres into the hall. side: 'far' | 'left' | 'right'. fn(builder, length)
    on(side, fn, b = walls) { onWall(b, wallOf[side], fn); },
    // A wall that is not straight: pts = [x, z] around the hall, seen from above, starting at the left behind the camera
    round(pts, { color = '#5f7fae', h = H, y = 0 } = {}) { for (let i = 0; i < pts.length - 1; i++) { const [a, e] = [pts[i], pts[i + 1]]; quad(walls, [a[0], y, a[1]], [e[0], y, e[1]], [e[0], y + h, e[1]], [a[0], y + h, a[1]], Array.isArray(color) ? color[i % color.length] : color); } },
    // Walls with slanting corners beside the goal, `cut` metres are missing there. Returns the six points from the left behind the camera to the right: [p[1], p[2]] and [p[3], p[4]] are the two slanting walls
    cut(cut, o) { const p = [[BACK, -Z], [X - cut, -Z], [X, cut - Z], [X, Z - cut], [X - cut, Z], [BACK, Z]]; r.round(p, o); return p; },
    // The picture of the city, mural(g, w, h) of the stadium file. from, to = metres along the wall, from its left end. It must be easy to see: low, and not behind columns.
    // part = piece of the picture from left to right, 0..1. frame = colour of a border. out = metres in front of the wall: more than everything that is painted or built on the wall behind it
    mural({ on = 'far', from = 4, to = (on === 'far' ? Z * 2 : X - BACK) - 4, y0 = 5, y1 = 11, part = [0, 1], frame = '', out = 0.12 } = {}) {
      const box = new Builder(), k = pictures.p.length / 3;
      onWall(box, wallOf[on], (b) => { for (const [x, y] of [[from, y0], [to, y0], [to, y1], [from, y1]]) b._vertex(x, y, out, 0, 0, 1, { r: 1, g: 1, b: 1 }); });
      r.picture(box.p, part, k);
      if (frame) r.on(on, (b) => { for (const [x, y, w, h] of [[(from + to) / 2, y0, to - from + 0.6, 0.35], [(from + to) / 2, y1, to - from + 0.6, 0.35], [from, (y0 + y1) / 2, 0.35, y1 - y0], [to, (y0 + y1) / 2, 0.35, y1 - y0]]) b.box(w, h, 0.3, { color: frame, at: [x, y, out] }); });
    },
    // The same on any four corners: [x, y, z] x 4 in one list, lower left, lower right, upper right, upper left
    picture(list, [u0, u1] = [0, 1], k = pictures.p.length / 3) { pictures.p.push(...list); pictures.uv.push(u0, 0, u1, 0, u1, 1, u0, 1); pictures.i.push(k, k + 1, k + 2, k, k + 2, k + 3); },
    pillars({ color = '#dfe6ee', w = 1, step = 8, h = H, sides = ['far', 'left', 'right'], from = -20, seg = 0 } = {}) {
      const one = (x, z) => (seg ? post(walls, x, 0, z, w / 2, h, color, w / 2, seg) : walls.box(w, h, w, { color, at: [x, h / 2, z] }));
      if (sides.includes('far')) for (let n = Math.floor(Z * 2 / step), i = 0; i <= n; i++) one(X - w / 2 - 0.02, (i / n - 0.5) * (Z * 2 - w * 2));
      for (const [side, s] of [['left', -1], ['right', 1]]) if (sides.includes(side)) for (let x = from; x < X - 2; x += step) one(x, s * (Z - w / 2 - 0.02));
    },

    // ---- roofs: a ceiling plus beams. They begin above 11.5 m
    ceiling(color = '#3b4d70', y = H) { beams.box(X - BACK, 0.3, Z * 2 + 1, { color, at: [(X + BACK) / 2, y + 0.15, 0] }); },
    // White or coloured trusses of steel from side to side
    trusses({ color = '#dfe6ee', shade = '#c5d0dc', step = 7.5, h = 0.95, y = H - 0.25, t = 0.3 } = {}) {
      for (let x = -28; x < X; x += step) { for (const v of [y, y - h]) beams.box(t, t, Z * 2, { color, at: [x, v, 0] }); const n = Math.round(Z / 1.8); for (let i = 0; i < n; i++) { const a = -Z + i * 2 * Z / n, e = a + 2 * Z / n; beam(beams, [x, i % 2 ? y - h : y, a], [x, i % 2 ? y : y - h, e], t * 0.5, shade); } }
    },
    // Arches from side to side: wood, steel or stone. foot = height of their ends
    arches({ color = '#a06a42', step = 7, foot = H * 0.7, w = 0.7, n = 10, flat = false } = {}) { for (let x = -28; x < X; x += step) path(beams, arcOf([x, foot, -Z + 0.4], [x, foot, Z - 0.4], H - foot - w / 2, n, flat), w, color); },
    // Beams along the hall at [z, y]
    purlins(list, color, w = 0.45) { for (const [z, y] of list) beams.box(X - BACK, w, w, { color, at: [(X + BACK) / 2, y, z] }); },
    // A roof in the form of a height over the hall: height(u, v) >= 0 above y. u = along the hall, v = across, 0..1
    // end = colour of the wall between the far wall and the roof, and above the side walls. Without it a dark gap stays open where the roof is higher than the walls
    shell(height, { y = H, nx = 8, nz = 10, color = '#dfe6ee', end = '' } = {}) {
      const at = (i, k) => [BACK + (X - BACK) * i / nx, y + height(i / nx, k / nz), -Z + 2 * Z * k / nz]; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) quad(beams, at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), typeof color === 'function' ? color(i, k) : color);
      if (!end) return; const near = ([a, b, c]) => [Math.min(a, X - 0.02), b, Math.max(0.02 - Z, Math.min(Z - 0.02, c))]; // 2 cm in front of the walls, so nothing flickers
      const wall = (a, e) => { const p = near(a), q = near(e); if (p[1] > y + 0.01 || q[1] > y + 0.01) quad(beams, [p[0], y - 0.1, p[2]], [q[0], y - 0.1, q[2]], q, p, end); };
      for (let k = 0; k < nz; k++) wall(at(nx, k), at(nx, k + 1)); for (let i = 0; i < nx; i++) { wall(at(i, 0), at(i + 1, 0)); wall(at(i + 1, nz), at(i, nz)); }
    },

    // ---- lamps
    // Rows of long lamps. rows = places across the hall
    strips({ rows = [-9, -3, 3, 9], step = 7.5, l = 3, w = 0.6, y = H - 1.4, color = '#fffbe8', from = -24 } = {}) { for (let x = from; x < X - 2; x += step) for (const z of rows) lamps.box(l, 0.12, w, { color, at: [x, y, z] }); },
    // Single lamps on a cable. shape: 'ball' | 'box' | 'cone' | 'drum'
    pendants({ shape = 'ball', rows = [-12, -4, 4, 12], step = 9, r: q = 0.6, y = Math.max(H - 2, 11.6 + q * 1.3), color = '#ffe2a0', cable = '#3a4458', from = -22 } = {}) {
      let i = 0; for (let x = from; x < X - 2; x += step) for (const z of rows) {
        const c = Array.isArray(color) ? color[i++ % color.length] : color; beams.box(0.07, Math.max(0.1, H - y - q), 0.07, { color: cable, at: [x, (H + y + q) / 2, z] });
        if (shape === 'ball') lamps.ball(q, { color: c, at: [x, y, z] }, 9, 6); else if (shape === 'box') lamps.box(q * 1.6, q * 1.6, q * 1.6, { color: c, at: [x, y, z] });
        else loft(lamps, shape === 'cone' ? [[-q * 0.5, q * 1.3, q * 1.3], [q * 0.7, q * 0.3, q * 0.3]] : [[-q * 0.4, q * 1.5, q * 1.5], [q * 0.4, q * 1.5, q * 1.5]], { seg: 10, color: c, at: [x, y, z] });
      }
    },
    // A large ring of light over the court. rz = half size across
    ring({ x = 4, z = 0, rx = 12, rz = 7, y = Math.max(H - 1.5, 11.7), w = 0.7, color = '#fffbe8', e = 2, seg = 32 } = {}) { loft(lamps, [[0, rx, rz, color], [0, rx - w, rz - w]], { seg, e, at: [x, y, z] }); loft(lamps, [[0, rx, rz, color], [0.35, rx, rz]], { seg, e, at: [x, y, z] }); },
  };
  return {
    r,
    // The meshes are made in rooms.js. area = size of the lamps, for the test
    parts: { walls, glow, beams, lamps, pictures },
  };
}
