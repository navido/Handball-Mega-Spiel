// Potsdam: the Spatzenschloss. The stadium IS a bird house for a king: nest boxes of yellow boards with steep cherry roofs and round holes,
// with the white windows, garlands and the balustrade of a palace. Sparrows with crowns look out of the holes.
// More boxes on posts for every size, and in the big one a green dome with a golden sparrow. The landmark is Sanssouci on its terraces of vines.
import { arcOf, battlement, beam, blob, block, brush, cone, copies, disc, dome, extrude, field, fountain, gabled, loft, onWall, path, post, put, road, sails, spread, tree, tube, wallsOf, windows } from '../kit/parts.js';

const PI = Math.PI, CHERRY = '#c22438', DARK = '#98182c', WHITE = '#ffffff', YELLOW = '#ffce52', SHADE = '#e3a52e', GREEN = '#2f9c7c', DEEP = '#2b5486', INK = '#2c2024', HOLE = '#4a2a20', GOLD = '#ffc21f', BROWN = '#94532c', CHESTNUT = '#7c3a1e', CREAM = '#fff0d4', WOOD = '#b5743c', LAWN = '#7fc05a', SAND = '#f0dcae', POOL = '#3c9ad6', STONE = '#efe2c4';

const round = (r, y, n = 18) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * PI * 2) * r, y + Math.cos(i / n * PI * 2) * r]);

// A sparrow with a crown, its head is a ball of 1 m at the origin and looks to +z. full = with wings, tail and legs, all = one colour for everything
const sparrow = (b, full, all) => {
  const c = (q) => all || q, o = { seg: 12, rows: 8 };
  blob(b, [0, -1.25, -0.25], [1.15, 1.1, 1.1], c(CREAM), o); blob(b, [0, 0, 0], 1, c(BROWN), o);
  tube(b, [[0, -0.08, 0.7], [0, -0.22, 1.1]], 0.5, c('#57505f'), { tip: 0.55, top: 0.36 });
  for (const s of [-1, 1]) {
    blob(b, [s * 0.62, -0.36, 0.4], [0.44, 0.42, 0.5], c(WHITE), o);
    if (!all) { b.ball(0.3, { color: WHITE, at: [s * 0.5, 0.24, 0.74] }, 10, 7); b.ball(0.2, { color: INK, at: [s * 0.49, 0.24, 0.89] }, 8, 6); b.ball(0.07, { color: WHITE, at: [s * 0.49 + 0.07, 0.33, 1.06] }, 5, 4); }
    if (full) { blob(b, [s * 1.02, -1.2, -0.5], [0.3, 0.75, 1.1], c(BROWN), { ...o, rot: [-0.5, 0, 0] }); beam(b, [s * 0.4, -2.2, -0.2], [s * 0.4, -2.9, -0.1], 0.16, c(WOOD)); }
  }
  if (full) beam(b, [0, -1.4, -1], [0, -0.9, -2.6], 0.6, c(BROWN));
  post(b, 0, 0.92, 0, 0.5, 0.25, GOLD, 0.55); for (let i = 0; i < 6; i++) cone(b, Math.cos(i * PI / 3) * 0.46, 1.1, Math.sin(i * PI / 3) * 0.46, 0.2, 0.55, GOLD, 4);
};

// A nest box, its front (+z) is at z = 0, d = length behind it. y, r = the round hole, door = [half width, height], bird = false leaves the hole empty
const nest = (b, { w, h, rise = w * 0.55, d, r, y = h, deep = 1.6, door, bird = true, color = YELLOW, perch = r * 0.9 }) => {
  const x = w / 2, top = (u) => h + rise * (1 - Math.abs(u) / x), [o, dh] = door || [0, 0], k = dh - o * 0.8, gate = door ? [[-o, 0, 0.1], ...arcOf([-o, k, 0.1], [o, k, 0.1], o * 0.8), [o, 0, 0.1]] : [], a = Math.atan2(rise, x), e = w * 0.045, S = Math.hypot(x, rise) + e * 1.6, n = Math.round(S / 2.6) + 1, t = S / n;
  extrude(b, [[-x, 0], ...gate, [x, 0], [x, h], [0, h + rise], [-x, h]], { from: -deep, to: 0, color, holes: [round(r, y)] });
  extrude(b, [[-x, 0], [x, 0], [x, h], [0, h + rise], [-x, h]], { from: -d, to: -deep, color: HOLE, edge: color });
  // joints between the boards
  for (let k = -5; k < 6; k++) { const u = k * w / 12, v = Math.sqrt(Math.max(0, r * r - u * u)), m = Math.abs(u) < o + 0.3 ? dh : 0; for (const [p, q] of v ? [[m, y - v], [y + v, top(u)]] : [[m, top(u)]]) block(b, u - w * 0.004, p, -0.1, u + w * 0.004, q, 0.06, SHADE); }
  // the roof of planks, and white boards at the gable
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) { const q = (i + 0.5) * t; b.box(t * 1.12, w * 0.018, d + e + i % 2 * 0.1, { color: i % 2 ? CHERRY : DARK, at: [s * q * Math.cos(a), h + rise + w * 0.02 - q * Math.sin(a), (e - d) / 2], rot: [0, 0, -s * (a - 0.05)] }); }
    beam(b, [0, h + rise - w * 0.012, e], [s * S * Math.cos(a), h + rise - S * Math.sin(a) - w * 0.012, e], w * 0.04, WHITE);
  }
  path(b, round(r + 0.1, y).map(([u, v]) => [u, v, 0.1]), r * 0.2, WHITE, true);
  path(b, gate, 0.7, WHITE);
  if (perch) tube(b, [[0, y - r * 1.5, -0.5], [0, y - r * 1.5, perch]], r * 0.15, WOOD, { tip: r * 0.08 });
  if (bird) put(b, { at: [0, y - r * 0.12, r * 0.05], scale: r * 0.62 }, (q) => sparrow(q));
};
// garlands on a wall, n pieces
const garland = (b, wall, n, y, sag, t = 0.3) => onWall(b, wall, (q, l) => { for (let i = 0; i < n; i++) path(q, [0, 0.2, 0.5, 0.8, 1].map((v) => [(i + v) * (l - 1) / n + 0.5, y - sag * 4 * v * (1 - v), 0.2]), t, WHITE); });

export default {
  id: 'potsdam',
  name: { de: 'Spatzenschloss', en: 'Sparrow Castle' }, hello: { de: 'PIEP, PIEP!', en: 'CHIRP, CHIRP!' }, colors: [CHERRY, WHITE],
  look: { out: '#25866c', wood: '#f1cc90', area: '#e2553f' },
  mood: { like: 'spring', top: '#3f94e0', low: '#c4e4fa', mist: ['#d4ecf8', 0.003, 6, 0.0004] }, light: 'sunny', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(31, 36, 43), z: pick(21, 26, 31.5), h: pick(13.5, 15, 18) }),

  // The park with its paths, the river, the red Dutch houses and the old windmill beside the palace
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8ccb62'); for (let i = 0; i < 20; i++) disc(ground, rnd(-400, 460), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#9ad470' : LAWN);
    for (const [m, c] of [[6, SAND], [0, POOL]]) road(ground, [[-420, 120], [-120, 82], [30, 92], [190, 60], [460, 110]], 26 + m, c);
    road(ground, [[-170, 0], [-40, 0]], 15, SAND); road(ground, [[-60, -6], [-30, -66], [84, -72]], 7, SAND);
    copies(land, Array.from({ length: 11 }, (_, i) => ({ at: [-176 + i * 10.4, 0, -104 - i % 2 * 2], light: 0.9 + i % 3 * 0.06 })), (b) => gabled(b, { w: 10, h: 10, top: 6, wall: '#c4523c', roof: '#8c3a30', gable: 'round', panes: WHITE }));
    put(land, { at: [22, 0, -140], turn: -0.3 }, (b) => { loft(b, [[0, 8, 8, '#d8c8a8'], [7, 7, 7, BROWN], [24, 4, 4, CHESTNUT], [29, 0, 0]], { seg: 10 }); put(b, { at: [0, 23, 5] }, (q) => sails(q, { r: 15 })); });
    spread(rnd, 50, [-190, -210, 280, 170], (x, z) => free(x, z, 20) && !(z > 42 && z < 118) && Math.hypot(x - 88, z + 126) > 62 && Math.hypot(x - 22, z + 140) > 20 && !(x < -50 && z < -88 && z > -122) && Math.abs(z) > 24, (x, z, i) => tree(land, x, z, rnd(1.4, 2.3), i % 3 ? ['#4f9a48', '#63ad52'] : ['#f59cc0', '#ffc4da']));
  },

  house({ ground, shell, lamp, pick, size, sign }) {
    const x1 = pick(33, 38, 46), Z = pick(22.5, 27.5, 33), h = pick(11, 12.5, 14), w = pick(25, 29, 33), H = pick(15, 18.5, 18.5), walls = wallsOf(-35, -Z, x1, Z);
    field(ground, -44, -Z - 6, x1 + 6, Z + 6, SAND);
    // the ground floor is the palace: windows, garlands and a balustrade
    block(shell, -35, 0, -Z, x1, h, Z, YELLOW); block(shell, -35.6, 0, -Z - 0.6, x1 + 0.6, 1.4, Z + 0.6, STONE); block(shell, -36, h - 1, -Z - 1, x1 + 1, h, Z + 1, WHITE); block(shell, -35, h, -Z, x1, h + 0.1, Z, GREEN);
    for (const k of ['front', 'side', 'rear', 'far']) {
      const l = k === 'front' || k === 'rear', n = Math.round((l ? Z * 2 : x1 + 35) / 6.4);
      windows(lamp, walls[k], { n, y: 2.4, w: 2.7, h: h * 0.52, round: true, off: 0.3, color: DEEP, frame: [shell, WHITE] }); garland(shell, walls[k], n, h - 1.4, 1.2);
      onWall(shell, walls[k], (b, l) => block(b, -0.6, h + 1.3, 0, l + 0.6, h + 1.7, 0.6, WHITE)); battlement(shell, walls[k], { y: h, h: 1.4, w: 0.4, gap: 1.5, d: -0.5, color: WHITE });
    }
    // the boxes at the sides, on posts
    const n = size, s = (x1 + 8) / n;
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
      const x = -8 + (i + 0.5) * s, y = pick([5], [5, 8], [5, 9, 6])[i], W = Math.min(s * 0.82, 20), tall = pick([10], [10, 13], [12, 14, 10])[i], r = W * 0.2, z = Z + pick(3, 4, 4);
      put(shell, { at: [x, y, q * z], turn: q > 0 ? 0 : PI }, (b) => {
        nest(b, { w: W, h: tall, rise: W * 0.66, d: z, r, y: tall * 0.72, perch: pick(1.8, 2.5, 2.5) });
        for (const u of [-1, 1]) post(b, u * (W / 2 - 1), -y, -1, 0.7, y, WOOD);
        if (size > 1) for (const u of [-0.9, 0.9]) beam(b, [W * 0.3 + u, -y, 2.4], [W * 0.3 + u, 1, 0.3], 0.3, WOOD);
        if (size > 1) for (let k = 1; k < 7; k++) beam(b, [W * 0.3 - 0.9, k * (y + 1) / 7 - y, 2.4 - k * 0.3], [W * 0.3 + 0.9, k * (y + 1) / 7 - y, 2.4 - k * 0.3], 0.25, WOOD);
      });
    }
    // one more box on the palace, so that the first picture of the flight shows a sparrow beside the long roof
    put(shell, { at: [-22.5, h, Z - 3] }, (b) => nest(b, { w: 16, h: 9, d: Z - 4, r: 4, y: 7.4, perch: 2 }));
    // the large box with the door, a little roof over it is the perch
    const r = pick(4.2, 4.9, 5.6), y = pick(17.6, 20.6, 22.4), dh = pick(7, 8, 8.6);
    put([shell, lamp], { at: [-37.5, 0, 0], turn: -PI / 2 }, ([b, l]) => {
      nest(b, { w, h: H, rise: w * 0.52, d: 29, r, y, door: [5.8, dh], perch: 3 }); block(b, -w * 0.32, dh + 0.3, 0, w * 0.32, dh + 0.8, 3, WHITE);
      block(l, -5.7, 0, -1.55, 5.7, dh, -1.45, '#ffb14a');
      for (const q of [-1, 1]) { const e = [[q * w * 0.335 - 2, 0], [q * w * 0.335 + 2, 0]]; windows(l, e, { n: 1, y: 2.4, w: 3, h: dh - 1.6, round: true, off: 0.3, color: DEEP, frame: [b, WHITE] }); }
    });
    sign({ at: [-40.7, dh + 1.8, 0], w: w * 0.64, h: pick(2.3, 2.6, 3), back: CHERRY });
    // small boxes on high posts, the dome and the bird bath
    if (size > 1) for (const q of [-1, 1]) { const z = q * (Z - 1), t = pick(0, 10, 13); post(shell, -42, 0, z, 0.6, t, WOOD); put(shell, { at: [-44.5, t, z], turn: -PI / 2 }, (b) => nest(b, { w: 7, h: 6, d: 5.5, r: 1.7, y: 4.4, color: q > 0 ? WHITE : '#8fd6bd' })); }
    if (size > 2) {
      const t = H + w * 0.52; post(shell, -16, t - 6, 0, 6.5, 6, WHITE, 6.5, 16); dome(shell, { at: [-16, t, 0], r: 7, h: 4.6, seg: 20, color: GREEN });
      put(shell, { at: [-16, t + 8, 0], turn: 0.5 - PI / 2, scale: 1.35 }, (b) => sparrow(b, 1, GOLD));
      for (const q of [-1, 1]) { post(shell, -43, 0, q * 21, 1, 3.5, WHITE); loft(shell, [[3, 1, 1, WHITE], [4.5, 4.6, 4.6, WHITE], [4.5, 4, 4, POOL], [4.3, 0, 0]], { seg: 16, at: [-43, 0, q * 21] }); fountain(lamp, -43, 4, q * 21, 7, 3); }
    }
  },

  landmark: {
    name: { de: 'Schloss Sanssouci', en: 'Sanssouci Palace' }, at: [92, -140], turn: -0.3,
    build({ land }) { // it looks to +z, like everything in a landmark
      const R = 41, edge = (k, m = 0) => Array.from({ length: 11 }, (_, i) => { const x = (i / 5 - 1) * (R + k * 1.2 + m); return [x, 11 + k * 5.4 + m + 12 * (i / 5 - 1) ** 2]; });
      loft(land, [[-0.5, 62, 44, '#6fb257'], [10, 54, 30, '#6fb257'], [19.5, 46, 17, LAWN], [19.5, 0, 0]], { seg: 24, at: [0, 0, -22] });
      // six curved terraces with vines behind glass
      for (let k = 0; k < 6; k++) {
        const y = 20 - k * 3.3, e = edge(k); extrude(land, [...e, [R + k * 1.2, -8], [-R - k * 1.2, -8]], { axis: 'y', from: y - 3.8, to: y, color: '#8fce66', edge: STONE });
        for (let i = 0; i < 10; i++) onWall(land, [e[i], e[i + 1]], (b, l) => { block(b, 0.5, y - 3, -0.2, l - 0.5, y - 0.6, 0.15, '#2f7a3c'); block(b, 0, y - 0.3, -0.5, l, y + 0.3, 0.3, WHITE); });
        for (const i of [1, 2, 3, 7, 8, 9]) cone(land, e[i][0], y, e[i][1] - 1.6, 0.9, 3, '#2a6a3a', 6);
        for (let j = 0; j < 4; j++) block(land, -5, y - 4, 8 + k * 5.4, 5, y + 0.05 - j, 12.4 + k * 5.4 + j * 1.3, j % 2 ? STONE : WHITE);
      }
      // the palace: long, low and yellow, with a flat green dome in the middle
      put(land, { at: [0, 20, 0], scale: 1.25 }, (b) => {
        block(b, -33, 0, -7, 33, 10, 5, '#ffc93c'); block(b, -34, 9.4, -8, 34, 10.6, 6, WHITE); battlement(b, [[-33.6, 5.8], [33.6, 5.8]], { y: 10.6, h: 1.5, w: 0.7, gap: 1.2, d: 0.5, color: WHITE });
        for (const q of [-1, 1]) windows(b, [[q * 21 - 12, 5], [q * 21 + 12, 5]], { n: 5, y: 0.8, w: 2.8, h: 7.2, round: true, off: 0.3, color: DEEP, frame: [b, WHITE] });
        loft(b, [[0, 9, 7, '#ffc93c'], [11.5, 9, 7, WHITE], [11.5, 10, 8, WHITE], [13, 10, 8, '#1f8468'], [16, 9.2, 7.2, GREEN], [19, 7, 5.6, GREEN], [21.4, 3.6, 3, GREEN], [22, 0, 0]], { seg: 20, at: [0, 0, 4] });
        for (const a of [-0.9, 0, 0.9]) put(b, { at: [Math.sin(a) * 9, 0, 4 + Math.cos(a) * 7], turn: a }, (c) => windows(c, [[-1.6, 0], [1.6, 0]], { n: 1, y: 0.8, w: 2.6, h: 8, round: true, off: 0.35, color: DEEP, frame: [c, WHITE] }));
        post(b, 0, 21.6, 4, 1.2, 2.4, GOLD, 0.3);
      });
    },
  },

  // Cherry seats with white dots like the shirt, a round perch in front. The corners belong to the nest boxes
  stands({ tier, pick, size, rail, ribbon, solid, niche }) {
    const sides = ['left', 'right'], all = size > 1 ? 'all' : sides, o = { run: 1, color: ['#d9a15c', '#e8b774'], edge: CREAM, corner: false, paint: (u, row) => (row % 2 && (Math.round(u + 60) + (row & 2)) % 4 === 0 ? WHITE : CHERRY) };
    const low = tier({ ...o, rows: pick(4, 6, 6), rise: 0.58, sides: all }); rail(0.2, 1.1, WOOD, { sides: all, t: 0.34, gaps: true });
    niche(solid, (b, q, sit) => {
      const w = pick(5.2, 7, 9); nest(b, { w, h: w * 0.72, d: w * 0.4, r: w * 0.3, y: w * 0.5, deep: 0.5 });
      if (size > 1) for (const s of [-1, 1]) put(b, { at: [s * w * 0.76, 0, 0] }, (c) => { const v = w * 0.45; post(c, 0, 0, -1, 0.3, 1.6, WOOD); put(c, { at: [0, 1.5, 0] }, (e) => nest(e, { w: v, h: v, d: 2, r: v * 0.34, y: v * 0.56, deep: 1.5, bird: false, perch: 0.8, color: s > 0 ? WHITE : '#8fd6bd' })); sit(s * w * 0.76, 1.5 + v * 0.24, -0.7); });
    }, { m: pick(2.2, 4, 6) });
    if (size < 3) return;
    const d = low.d + 0.7, y = low.y + 2.8; tier({ ...o, at: d, rows: 5, y, rise: 0.72, sides, float: 1 }); rail(d - 0.1, y + 0.7, WOOD, { sides, t: 0.34 }); ribbon(d - 0.14, y - 0.9, 0.8, [CHERRY, WHITE, YELLOW, WHITE], { sides, len: 1.2 });
  },

  // Inside a nest box: yellow boards, white palace windows with garlands, and a roof of straw over open beams
  room(r) {
    const { pick, X, Z, H, walls, glow } = r, low = pick(1.2, 4.9, 5), c = pick(6, 9, 13), up = pick(5, 6, 7);
    r.plain({ color: '#ffd166' });
    for (const s of ['far', 'left', 'right']) {
      r.on(s, (b, l) => { for (let x = 1.6; x < l - 1; x += 1.6) block(b, x, 0, 0, x + 0.1, H, 0.05, SHADE); });
      if (s !== 'far') { windows(glow, r.wallOf[s], { n: 9, y: H - 7, w: 2.6, h: 4.4, round: true, off: 0.2, color: '#9fdcff', frame: [walls, WHITE] }); garland(walls, r.wallOf[s], 9, H - 1, 1.1, 0.24); }
    }
    r.band(H - 0.5, 0.9, WHITE);
    r.mural({ from: c, to: 2 * Z - c, y0: low, y1: low + pick(6.6, 7.4, 9), frame: WHITE, out: 0.4 });
    r.shell((u, v) => up * (1 - Math.abs(v * 2 - 1)), { y: H, nx: 26, nz: 12, color: (i, k) => ['#f2cf74', '#e5b954', '#f8dc92'][(i * 5 + k * 3) % 3], end: '#ffd166' });
    r.trusses({ color: WOOD, shade: BROWN, step: pick(9, 8, 7) });
    r.pendants({ shape: 'ball', rows: pick([-6, 6], [-9, 0, 9], [-12, -4, 4, 12]), step: pick(10, 9, 8), r: 0.5, color: '#fff3c4' });
  },

  // The sparrows have a party on the terraces
  mural(g, w, h) {
    const { box, disk, poly, sky } = brush(g);
    sky(w, h, '#3f9fec', '#dcf4ff'); disk('#fff0a0', 210, 44, 24); for (const x of [90, 330, 700, 930]) for (const q of [-26, 0, 26]) disk(WHITE, x + q, 40, 20 - q * q / 99);
    for (let i = 0; i < 24; i++) disk(['#4f9a48', '#63ad52', '#f59cc0'][i % 3], i * 45, 116, 32, 30);
    for (let k = 0; k < 5; k++) { const y = 124 + k * 27; box('#8fce66', 0, y, w, 27); box('#2f7a3c', 0, y + 11, w, 14); for (let i = 0; i < 27; i++) box(STONE, i * 40 - 6, y + 9, 7, 18); }
    poly(STONE, [[470, 124], [554, 124], [640, h], [384, h]]); for (let i = 0; i < 9; i++) box(WHITE, 466 - i * 9.6, 130 + i * 15, 92 + i * 19.2, 5);
    box('#ffc93c', 250, 66, 524, 58); box(WHITE, 244, 60, 536, 9); for (let i = 0; i < 14; i++) if (i < 6 || i > 7) { const x = 262 + i * 37; box(DEEP, x, 84, 17, 40); disk(DEEP, x + 8.5, 84, 8.5); }
    disk(GREEN, 512, 52, 62, 40); box('#ffc93c', 450, 54, 124, 70); box(WHITE, 444, 48, 136, 9); disk(GOLD, 512, 9, 6); for (const x of [470, 512, 554]) { box(DEEP, x - 10, 78, 20, 46); disk(DEEP, x, 78, 10); }
    const bird = (x, y, s, q) => {
      const at = (p) => p.map(([a, e]) => [x + a * s * q, y + e * s]);
      poly(BROWN, at([[-20, 6], [-46, -6]]), 10 * s); for (const a of [-6, 6]) poly(WOOD, at([[a, 20], [a, 36]]), 3 * s);
      disk(CREAM, x, y + 4 * s, 26 * s, 22 * s); disk(BROWN, x - 8 * s * q, y + 2 * s, 17 * s, 13 * s); disk(CREAM, x + 14 * s * q, y - 20 * s, 18 * s); disk(CHESTNUT, x + 13 * s * q, y - 26 * s, 17 * s, 12 * s); disk(INK, x + 20 * s * q, y - 6 * s, 7 * s);
      disk(INK, x + 20 * s * q, y - 20 * s, 3.5 * s); poly('#4c4650', at([[30, -22], [43, -15], [29, -12]])); poly(GOLD, at([[2, -35], [0, -50], [7, -42], [13, -53], [19, -42], [26, -50], [24, -35]]));
    };
    [[90, 196, 1.15, 1], [215, 214, 0.9, 1], [330, 190, 1, 1], [700, 190, 1, -1], [815, 214, 0.9, -1], [935, 196, 1.15, -1]].forEach((p) => bird(...p)); disk(CHERRY, 512, 190, 22); poly(WHITE, [[492, 184], [512, 194], [532, 184]], 5);
  },
};
