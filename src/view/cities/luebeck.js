// Lübeck: the Marzipan-Speicher. The old salt stores stand in a row beside the Trave, next to the Holsten Gate. Here every house is made of marzipan:
// rolled edges, stepped gables with a cap of dark chocolate that drips, almonds around the windows, a cherry as door knob, and roofs made of chocolate bars.
// Gulls sit on the steps, and one of them has bitten a corner off the last house. 3, 5 and 7 houses, and a lucky pig on the biggest size.
import { blob, block, brush, disc, extrude, face, field, gabled, gableRoof, loft, put, ringOf, road, sidesOf, ship, spread, tower, tree, tube, windows } from '../kit/parts.js';

const RED = '#d8303c', WHITE = '#ffffff', CREAM = '#ffe9b8', ROSE = '#f79fb0', PIST = '#b4d67e', PEACH = '#ffbd7c', CHOC = '#5a2f22', MILK = '#7d4630', ALMOND = '#c07f42', INSIDE = '#fff3d2', GOLD = '#f2b83c', PINK = '#ff8fa8';
const PANE = '#34568c', LIT = '#ffd76a', WATER = '#3f9fd0', STONE = '#d9c9ae', BRICK = '#b8452f', SOOT = '#3b2a2c', SLATE = '#3c4454', PAINT = [ROSE, CREAM, PIST, PEACH, PIST, CREAM];

// A ball or an egg. size = radius, or a list for x, y, z
const ball = (b, at, size, color, rot) => b.ball(1, { color, at, scale: size[0] ? size : [size, size, size], rot }, 7, 4);

// Left half of a stepped gable with n steps, from the ground to its top, and the whole outline
const half = (w, h, up, n) => Array.from({ length: n }, (_, i) => [[-w / 2 + i * w / n / 2, h + (i + 1) * up / n], [-w / 2 + (i + 1) * w / n / 2, h + (i + 1) * up / n]]).flat().slice(0, -1);
const gab = (w, h, up, n, y = 0) => { const l = [[-w / 2, y], ...half(w, h, up, n)]; return [...l, ...l.slice().reverse().map(([x, v]) => [-x, v])]; };

// The front of a house, it looks to +z. skip = floors without windows, bite = a corner is missing.
// lamp = 1 all windows are lit, 2 = also without almonds, drops and round edges, for the walls inside
function front([b, l], { w, h, up, n = 4, color, floors = 1, cols = 3, door = 0, lamp = 0, skip = 0, bite = 0 }) {
  const s = w / n / 2, e = up / n;
  if (bite) { // three round tooth marks from the top to the side
    const arc = Array.from({ length: 19 }, (_, i) => { const t = i / 18, m = Math.sin(t * Math.PI) * w * 0.2 + Math.abs(Math.sin(t * Math.PI * 3)) * 1.6; return [s * 0.5 + (w / 2 - s * 0.5) * t - m * 0.8, h + up - (up + h * 0.34) * t - m * 0.5]; });
    extrude(b, [[-w / 2, 0], ...half(w, h, up, n), ...arc, [w / 2, 0]], { from: -bite, to: 0, color, edge: INSIDE });
  } else extrude(b, gab(w, h, up, n), { from: -1.6, to: 0, color });
  if (lamp < 2) for (const q of [-1, 1]) tube(b, [[q * (w / 2 - 0.55), 0, -0.3], [q * (w / 2 - 0.55), q > 0 && bite ? h * 0.64 : h + e - 0.4, -0.3]], 0.75, color); // soft edges
  for (let i = 0; i < n; i++) for (const q of i === n - 1 ? [0] : bite ? [-1] : [-1, 1]) {
    const x = q * (w / 2 - (i + 0.5) * s), r = q ? s / 2 : bite ? s * 0.7 : s, y = h + (i + 1) * e, c = q || !bite ? x : -s * 0.4;
    block(b, c - r - 0.25, y - 0.5, -1.9, c + r + 0.25, y + 0.5, 0.55, CHOC);
    if (lamp < 2) for (const k of q ? [-0.5, 0.45] : [-0.7, 0, 0.7]) ball(b, [c + k * r, y - 0.45, 0.35], [r * (q ? 0.48 : 0.3), k * (i % 2 - 0.5) > 0 ? 1.35 : 0.8, 0.42], CHOC);
  }
  const f = h / floors, W = Math.min(2.7, w / cols * 0.5), T = f * 0.5, list = [];
  for (let k = skip; k <= floors; k++) for (let i = 0; i < (k < floors ? cols : 1); i++) if ((k || !door || i !== cols >> 1) && !(bite && i > cols / 2 - 0.6 && k >= floors / 2 && k < floors)) list.push([k < floors ? ((i + 0.5) / cols - 0.5) * (w - 1.4) : bite ? -s : 0, k * f + f * 0.2, (i * 2 + k + Math.round(w)) % 3]);
  for (const [x, y, lit] of list) {
    windows(l, [[x - 2, 0.02], [x + 2, 0.02]], { n: 1, y, w: W, h: T, round: true, color: lit && !lamp ? PANE : LIT, frame: [b, WHITE] });
    if (lamp < 2) for (const a of [-0.95, 0, 0.95]) ball(b, [x + Math.sin(a) * W * 0.78, y + T - W / 2 + Math.cos(a) * W * 0.78, 0.25], [W * 0.19, W * 0.34, 0.3], ALMOND, [0, 0, -a]);
  }
  if (door) { extrude(b, gab(W * 1.5, f * 0.52, f * 0.16, 2), { from: 0, to: 0.35, color: CHOC }); for (const q of [-1, 1]) for (const v of [0.08, 0.3]) block(b, q * W * 0.36 - W * 0.26, f * v, 0.3, q * W * 0.36 + W * 0.26, f * (v + 0.19), 0.55, MILK); ball(b, [W * 0.1, f * 0.27, 0.8], W * 0.2, RED); }
}
// A whole house: front, body and a roof that is a bar of chocolate. d = depth
function home(bs, o) {
  const { w, h, up, d, color, bite = 1 } = o, b = bs[0], u = up * 0.86, a = Math.atan2(u, w / 2), l = Math.hypot(u, w / 2) / 3;
  front(bs, o); block(b, 0.06 - w / 2, 0, -d, w / 2 - 0.06, h, -bite, color); gableRoof(b, [-w / 2, 0.1 - d, w / 2, -bite - 0.1], { y: h, h: u, axis: 'z', color: CHOC, ends: INSIDE, over: 0.06, rim: CHOC });
  if (o.bite) face(b, [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]].map(([x, y]) => [x, y, 0.06 - bite]), [0, 0, 1], INSIDE);
  for (const q of [-1, 1]) for (let r = 0; r < 3; r++) for (let z = bite + 3.4; z < Math.min(d, 30); z += 4.6) { const t = (r + 0.5) * l; b.box(l * 0.8, 0.7, 3.8, { color: MILK, at: [q * t * Math.cos(a), h + u - t * Math.sin(a) + 0.1, -z], rot: [0, 0, -q * a] }); }
}
// A gull, about 2.6 m high, looks to +z
function gull(b) {
  blob(b, [0, 1.2, 0], [0.62, 0.62, 1.15], WHITE, { seg: 10, rows: 6, rot: [-0.2, 0, 0] }); ball(b, [0, 2.15, 0.75], 0.5, WHITE);
  for (const s of [-1, 1]) { ball(b, [s * 0.56, 1.3, -0.25], [0.16, 0.42, 1.1], '#8fa0b4', [-0.2, 0, 0]); ball(b, [s * 0.3, 2.28, 1.12], 0.1, '#20242e'); block(b, s * 0.25 - 0.07, 0, 0, s * 0.25 + 0.07, 0.8, 0.14, '#f07a2c'); }
  block(b, -0.3, 1.15, -1.6, 0.3, 1.3, -0.9, '#2c3240'); tube(b, [[0, 2.1, 1.1], [0, 2.05, 1.6]], 0.17, '#ffb020', { top: 0.12, seg: 6, tip: 0.25 });
}
// The lucky pig of marzipan, about 5 m high, sits and looks to +z
function pig(b) {
  blob(b, [0, 1.9, -0.5], [2, 2, 1.9], PINK, { seg: 14, rows: 9 }); blob(b, [0, 3.9, 0.9], [1.5, 1.35, 1.3], PINK, { seg: 14, rows: 9 }); tube(b, [[0, 3.7, 2], [0, 3.7, 2.7]], 0.75, '#ff6f90', { seg: 12 });
  for (const s of [-1, 1]) { ball(b, [s * 0.3, 3.75, 2.7], 0.18, CHOC); ball(b, [s * 0.62, 4.35, 2.02], 0.22, CHOC); ball(b, [s * 1.15, 4.75, 1.3], [0.62, 0.75, 0.2], '#ff6f90', [0.7, 0, s * 0.7]); tube(b, [[s * 1.1, 1.6, 0.9], [s * 1.2, 0.3, 1.9]], 0.5, PINK); }
  for (const [x, y] of [[-0.3, 2.9], [0.3, 2.9], [0, 2.5]]) ball(b, [x + 0.9, y, 2.35], [0.33, 0.33, 0.33 * 0.3], '#3da64a');
}

export default {
  id: 'luebeck',
  name: { de: 'Marzipan-Speicher', en: 'Marzipan Wharf' }, hello: { de: 'MOIN, NASCHIS!', en: 'SWEET DAY!' }, colors: [RED, WHITE],
  look: { out: '#ef8fa6', wood: '#f0cb90', area: '#e2553f' },
  mood: { like: 'morning', low: '#a9d2fa', mist: ['#dceafa', 0.005, 5, 0.0004] }, light: 'sunny', floor: 'soft',
  hall: ({ pick }) => ({ x: pick(31, 35, 43), z: pick(21, 25, 33), h: pick(14, 15, 18) }),

  // The Trave with the old town behind it: red roofs and the seven green spires of the city
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc065');
    const river = [[460, 20], [190, 66], [60, 68], [-50, 68], [-130, 96], [-400, 90]];
    for (const [m, c] of [[5, '#d8cba0'], [0, WATER]]) road(ground, river, 42 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, STONE); road(ground, [[33, -150], [-60, -56], [-60, 0]], 9, STONE); disc(ground, 33, -160, 46, 28, STONE);
    spread(rnd, 28, [-90, -270, 230, -130], (x, z) => Math.abs(x - 33) > 44 || z < -225, (x, z, i) => put(land, { at: [x, 0, z], turn: rnd(-0.3, 0.3), scale: 1.25 }, (b) => gabled(b, { h: 7 + i % 4, d: 12, wall: i % 3 ? '#f3e6cf' : BRICK, roof: BRICK, gable: i % 2 ? 'step' : 'plain' })));
    for (const [x, z] of [[-62, -200], [-52, -200], [-20, -235], [104, -200], [134, -175], [144, -175], [180, -190]]) tower(land, { at: [x, z], parts: [[28, 4, BRICK]], roof: { h: 26, color: '#4fae94' } });
    spread(rnd, 34, [-200, -200, 260, 190], (x, z) => free(x, z, 20) && (z < 20 && z > -115 || z > 128) && Math.hypot(x + 20, z + 80) > 42, (x, z, i) => tree(land, x, z, rnd(1.4, 2.2), ['#4f9a48', '#67b054']));
  },

  house({ ground, land, shell, lamp, pick, size, sign }) {
    const B = [shell, lamp], x1 = pick(33, 41, 50), Z = pick(24, 30, 36), n = pick(3, 5, 7), w = (x1 + 37) / n, h = pick(9, 15, 21), up = pick(11, 11, 10), floors = pick(1, 2, 4), last = n - 1;
    // the quay and the water of the harbour in front of it
    field(ground, -45, -Z - 7, x1 + 8, Z + 11, STONE); field(ground, -45, Z + 11, x1 + 8, 62, WATER); field(ground, -46, Z + 10, x1 + 9, Z + 11.5, CHOC);
    // a row of houses along the water, higher in the middle
    const tops = [];
    for (let i = 0; i < n; i++) {
      const H = h + [0, 1.6, -0.8, 3, 0.4, 2, 0][i], x = -37 + (i + 0.5) * w; tops.push([x, H]);
      put(B, { at: [x, 0, Z] }, (b) => home(b, { w, h: H, up, d: Z * 2, color: i === last ? ROSE : PAINT[i], floors, cols: size < 3 ? 3 : 2, door: 1, skip: +(size > 2), bite: i === last ? 6 : undefined }));
    }
    // gulls on the steps. s = step, 3 is the top
    [[0, 2, 1, 0.5], [1, 3, 0, -0.4], [3, 2, 1, -0.7], [2, 1, -1, 0.3], [4, 3, 0, 0.5], [5, 1, -1, 0]].slice(0, size * 2).forEach(([i, s, q, turn]) => put(shell, { at: [tops[i][0] + q * (3.5 - s) * w / 8, tops[i][1] + (s + 1) * up / 4 + 0.5, Z - 0.6], turn, scale: 1.15 }, gull));
    // the thief with a piece of the house in its beak
    const [X, H] = tops[last]; put(shell, { at: [X - w * 0.25, H + up * 0.75 + 0.5, Z - 0.6], turn: 0.7, scale: 2.3 }, (b) => { gull(b); blob(b, [0, 2, 2.1], [0.75, 0.5, 0.45], ROSE, { seg: 8, rows: 5 }); });
    // the front to the fans: the house in the middle has the gate
    const m = pick(3, 3, 5), v = (Z * 2 - 2.4) / m, g = pick(8, 9.5, 11);
    for (let i = 0; i < m; i++) {
      const mid = i === m >> 1, H = h + (mid ? pick(2, 2, -1.5) : [-1, 0, 0, -1, 1][i] + 0.3);
      put(B, { at: [mid ? -41 : -38.4, 0, (i + 0.5 - m / 2) * v], turn: -Math.PI / 2 }, (b) => home(b, { w: v, h: H, up: mid ? pick(10, 11, 7.5) : up, n: mid ? 3 : 4, d: 17, color: [PEACH, mid ? CREAM : ROSE, mid ? CREAM : PIST, PEACH, PIST][i], floors, cols: 2, skip: mid ? pick(1, 1, 3) : 0 }));
      if (mid) put(B, { at: [-41, 0, 0], turn: -Math.PI / 2 }, ([b, l]) => { // an open door of chocolate bars with cherries
        extrude(b, gab(13.6, g * 0.8, g * 0.25, 3), { from: 0, to: 0.7, color: CHOC }); extrude(l, gab(10.4, g * 0.72, g * 0.2, 3, 0.1), { from: 0.6, to: 0.8, color: '#ffdc8a' });
        if (size > 2) put(b, { at: [0, H + 7.9, -1.5], scale: 1.45 }, pig);
      });
      else put(shell, { at: [-39, H + up * 0.75 + 0.5, (i + 0.69 - m / 2) * v], turn: i % 2 ? -1 : -2, scale: 1.15 }, gull);
    }
    sign({ at: [-42.1, g + pick(2, 3, 3.4), 0], w: v * 0.94, h: pick(2.6, 3.6, 3.4), back: RED });
    // a beam that lifts a bag of sugar
    if (size > 1) for (const i of pick([], [2], [1, 4])) { const [x, H] = tops[i]; block(shell, x - 0.4, H + 4.6, Z - 1, x + 0.4, H + 5.4, Z + 4.4, CHOC); block(shell, x - 0.1, H - 3, Z + 3.5, x + 0.1, H + 5, Z + 3.7, CHOC); ball(shell, [x, H - 5, Z + 3.6], [1.7, 2.3, 1.4], WHITE); ball(shell, [x, H - 2.8, Z + 3.6], [0.8, 0.4, 0.8], RED); }
    for (let x = -32; x < x1; x += 11) ball(shell, [x, 0.7, Z + 3.9], 0.9, RED);
    put(land, { at: [pick(20, 24, 8), 0, 70], turn: Math.PI }, (b) => ship(b, { len: pick(15, 20, 27), hull: MILK, masts: size > 1 ? 2 : 1, sail: WHITE, flag: RED }));
  },

  landmark: {
    name: { de: 'Holstentor', en: 'Holsten Gate' }, at: [33, -167], turn: -0.35,
    build({ land, glow }) { // two fat towers that lean to each other, and the house with the gate between them
      block(land, -9, 0, -7, 9, 30, 7, BRICK); for (let y = 2; y < 30; y += 3.2) block(land, -9, y, -7.1, 9, y + 0.8, 7.15, SOOT);
      extrude(land, gab(17, 30, 13, 4), { from: 5.6, to: 7.4, color: BRICK });
      gableRoof(land, [-9, -7, 9, 6], { y: 30, h: 11, axis: 'z', color: SLATE, ends: BRICK, over: 0 });
      extrude(land, gab(11, 9, 5, 3), { from: 7, to: 8.4, color: STONE }); windows(glow, [[-5, 8.4], [5, 8.4]], { n: 1, y: 0, w: 6.6, h: 11.5, round: true, color: '#2a2230' });
      block(land, -8, 15, 7, 8, 16.6, 7.7, GOLD);
      for (const [y, n, k] of [[18.4, 4, 4.4], [24.4, 4, 4.4], [31.6, 3, 5]]) windows(land, [[-7.4 + (n < 4) * 2, 7.4], [7.4 - (n < 4) * 2, 7.4]], { n, y, w: 2.1, h: k, round: 'point', color: WHITE });
      for (const s of [-1, 1]) put([land, glow], { at: [s * 17.5, 0, 0], rot: [0, 0, s * 0.045] }, ([b, l]) => {
        const rows = []; for (let i = 0; i < 20; i++) for (const y of [i * 1.5, i * 1.5 + 1.5]) rows.push([y, 10.4 - y * 0.02, 10.4 - y * 0.02, i % 2 ? SOOT : BRICK]);
        loft(b, rows, { seg: 24 }); for (const y of [9.4, 19.6]) loft(b, [[y, 10.7, 10.7, '#e0a070'], [y + 1.4, 10.7, 10.7]], { seg: 24 });
        loft(b, [[29.6, 11.6, 11.6, SLATE], [34, 8.4, 8.4, SLATE], [53, 0.1, 0.1]], { seg: 24 }); ball(b, [0, 53, 0], 0.7, GOLD);
        const ring = ringOf(14, { rx: 10.75 }); for (const [y, H] of [[1.8, 6], [12, 6.2], [22, 6]]) for (const wall of sidesOf(ring)) windows(b, wall, { n: 1, y, w: 2.3, h: H, round: 'point', color: y > 20 ? '#20242e' : WHITE });
      });
    },
  },

  // Seats in red and white hoops behind a bar of chocolate. In the corners stand two houses of marzipan, fans sit on their steps
  stands({ tier, pick, size, niche, ribbon, rail, solid, glow }) {
    const sides = ['left', 'right'], rows = pick(5, 6, 6), color = ['#e7c48e', '#dcb47a'], paint = (u, row) => (row % 2 ? WHITE : RED), edge = CHOC;
    const low = tier({ rows, rise: 0.58, sides: size > 1 ? 'all' : sides, corner: false, paint, color, edge });
    if (size > 2) {
      tier({ at: low.d + 0.8, rows: 5, y: low.y + 2.8, rise: 0.72, sides, paint, color, float: 1, edge });
      ribbon(low.d + 0.66, low.y + 1.7, 1.2, [ROSE, CREAM, PIST, PEACH], { sides, len: 1.6 }); rail(low.d + 0.6, low.y + 3.4, WHITE, { sides, t: 0.14 });
    }
    niche([solid, glow], ([b, l], q, sit) => {
      put([b, l], { at: [0, 0, -1.2] }, (k) => front(k, { w: 9.4, h: 7.4, up: 5, color: q < 0 ? ROSE : PIST, cols: 2, lamp: 1 }));
      for (const i of [0, 1]) { block(b, i - 4.7, 0, 0.4 - i * 1.1, 4.7 - i, 1.1 + i * 0.7, 1.5 - i * 1.1, i ? MILK : CHOC); for (let x = i - 3.7; x < 4; x += 1.1) sit(x, 1.1 + i * 0.7, 0.9 - i * 1.1); }
      put(b, { at: [0, 12.9, -1.8], scale: 0.8 }, gull);
    }, { scale: pick(0.62, 0.85, 1.15) });
  },

  // The attic of a store: a row of gables on the walls, beams of wood with sacks of almonds, and lanterns
  room(r) {
    const { pick, Z, H, walls, glow, beams, lamps, X } = r, low = pick(1.3, 4.8, 4.9);
    r.plain({ color: '#c48a66' });
    for (const s of ['left', 'right']) r.on(s, ([b, l], len) => { for (let i = 0; i < 6; i++) {
      put([b, l], { at: [len / 2 + i * 11 - 27, 0, 0.35], scale: [1, 1, 0.2] }, (c) => front(c, { w: 10.6, h: H - 5.6, up: 4.6, n: 3, color: PAINT[i], lamp: 2 }));
    } }, [walls, glow]);
    const a = pick(6.5, 7.5, 11); r.mural({ from: a, to: 2 * Z - a, y0: low, y1: low + pick(6.6, 7, 9), frame: CHOC, out: 0.3 });
    r.shell((u, v) => (1 - Math.abs(2 * v - 1)) * pick(4, 5, 7), { nx: 1, nz: 2, color: '#c99563', end: CREAM });
    for (let x = -25; x < X - 1; x += 8) {
      block(beams, x - 0.35, H - 0.7, -Z, x + 0.35, H, Z, MILK); for (const s of [-1, 1]) block(beams, x - 0.25, H, s * Z * 0.45 - 0.25, x + 0.25, H + 3, s * Z * 0.45 + 0.25, MILK);
      for (const z of [-Z * 0.42, Z * 0.42]) ball(beams, [x, H - 1.4, z], 0.95, '#f2dcae');
    }
    r.pendants({ shape: 'box', rows: pick([-9, 0, 9], [-11, -4, 4, 11], [-20, -12, -4, 4, 12, 20]), step: 8, from: -21, y: H - 1.3, r: 0.55, color: LIT });
  },

  // The gate between the salt stores and the seven spires, and gulls above the Trave
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#4a9fe4', '#ffe9dc'); for (const x of [60, 330, 690, 930]) for (const q of [-28, 0, 28]) disk(WHITE, x + q, 40 + x % 20, q ? 13 : 20);
    for (const x of [96, 124, 226, 318, 720, 826, 852]) { box(BRICK, x - 10, 118, 20, 80); poly('#3f9f86', [[x - 12, 120], [x, 44], [x + 12, 120]]); }
    for (let i = 0; i < 16; i++) { const x = i * 66 - 6, c = PAINT[i % 4], t = 150 + (i % 3) * 9; for (let k = 3; k--;) { box(CHOC, x + k * 11, t - 15 - k * 13, 66 - k * 22, 9); box(c, x + k * 11, t - 11 - k * 13, 66 - k * 22, 80); } for (const q of [14, 40]) box(PANE, x + q, t + 12, 12, 20); }
    box(WATER, 0, 214, w, 42); box('#8fd0ee', 0, 226, w, 3);
    box(BRICK, 470, 92, 84, 124); for (let i = 0; i < 4; i++) { box(BRICK, 472 + i * 10, 80 - i * 13, 80 - i * 20, 14); for (const y of [74, 104]) box(WHITE, 484 + i * 16, y, 8, 20); }
    box(GOLD, 474, 138, 76, 6); disk(SOOT, 512, 176, 19); box(SOOT, 493, 176, 38, 40);
    for (const x of [428, 596]) { for (let y = 92; y < 216; y += 8) box(y % 16 > 8 ? SOOT : BRICK, x - 44, y, 88, 8); for (let i = 0; i < 12; i++) box(WHITE, x - 35 + (i % 4) * 20, 102 + (i >> 2) * 38, 10, 22); poly(SLATE, [[x - 52, 94], [x, 6], [x + 52, 94]]); }
    for (const [x, y] of [[190, 70], [384, 30], [770, 60], [890, 90], [40, 92]]) { poly(WHITE, [[x - 30, y - 12], [x - 12, y - 16], [x, y], [x + 12, y - 16], [x + 30, y - 12]], 7); disk(WHITE, x, y + 2, 11, 6); disk(GOLD, x + 13, y + 3, 5, 2); }
  },
};
