// Lisbon: the Sardinenbüchse. The stadium is an open tin of sardines in oil: round corners, ribs, a printed label, golden oil up to the last row,
// and the lid rolled up to a big curl with the key still in it. It stands at the river Tejo, across from the Tower of Belem.
// The stadium has no roof. In the match the walls of the tin (shell) are hidden, as in every open stadium. The curl, the river and the tower are land, so they stay.
import { arcade, battlement, blob, block, boat, copies, disc, extrude, face, field, gabled, hill, loft, onWall, path, poplar, post, put, quad, ringOf, road, sidesOf, spread, tree, tube, windows } from '../kit/parts.js';

const PI = Math.PI, GREEN = '#11915a', DEEP = '#0b6a45', WHITE = '#ffffff', TIN = '#c3d0d9', DARK = '#8b9dab', OIL = '#f5b82e', BLUE = '#1f5f96', SEA = '#3aa0dc', INK = '#22304a';
const STONE = '#f4ead2', SHADE = '#cbb994', YELLOW = '#ffd23c', CORAL = '#f0644a', PAVE = '#efe6d4', T = 14;

// The plan of the tin: a rectangle with round corners, m metres larger. Wall 6 is the long side, 13 the front
const plan = (m = 0) => Array.from({ length: 28 }, (_, i) => { const a = (Math.floor(i / 7) + (i % 7) / 6) * PI / 2, r = 13 + m, q = Math.floor(i / 7); return [(q % 3 ? -28 : 41) + Math.cos(a) * r, (q < 2 ? 21 : -21) + Math.sin(a) * r]; });
// A sardine with the scarf of the club, 12 m long, its nose at +x: silver sides with a blue line, a blue back
const sardine = (b) => {
  blob(b, [0, 0, 0], [5, 1.5, 1.1], '#dfe9f0', { seg: 14, rows: 8 }); blob(b, [-0.15, 0.75, 0], [4.7, 0.95, 0.96], BLUE, { seg: 12, rows: 6 });
  extrude(b, [[-4.2, 0.4], [-7.2, 2.4], [-6.2, 0], [-7.2, -2.4], [-4.2, -0.4]], { from: -0.2, to: 0.2, color: BLUE }); extrude(b, [[0.8, 1.8], [-0.9, 3], [-1.3, 1.8]], { from: -0.15, to: 0.15, color: SEA });
  const scarf = ringOf(12, { x: 0.1, rx: 1.65, rz: 1.1 }).map(([y, z]) => [1, y, z]); tube(b, [...scarf, scarf[0]], 0.3, [GREEN, WHITE], { seg: 5 });
  tube(b, [[3.9, -0.3, -0.68], [4.5, -0.42, -0.42], [4.92, -0.34, 0], [4.5, -0.42, 0.42], [3.9, -0.3, 0.68]], 0.13, INK, { seg: 4 });
  for (const s of [-1, 1]) {
    b.ball(0.7, { color: WHITE, at: [2.6, 0.45, s * 0.66] }, 9, 6); b.ball(0.42, { color: INK, at: [2.7, 0.48, s * 1.05] }, 8, 5); b.ball(0.14, { color: WHITE, at: [2.88, 0.64, s * 1.42] }, 5, 3);
    tube(b, [0.4, -1, -2.4, -3.8].map((x) => [x, -0.1, s * 1.1 * Math.sqrt(1 - x * x / 25)]), 0.15, BLUE, { seg: 4 });
    extrude(b, [[0.5, -0.5], [-1.2, -1.2], [-0.5, -0.3]], { from: s * 1.05, to: s * 1.25, color: SEA });
  }
};
// A flat printed fish on a wall, its nose at +x
const print = (b, x, y, s, c, z = 0.3) => { const at = (v) => v.map(([p, q]) => [x + p * s, y + q * Math.abs(s), z]); face(b, at([[1.15, 0], [0.75, 0.3], [0.1, 0.46], [-0.5, 0.3], [-0.95, 0.1], [-1.5, 0.48], [-1.3, 0], [-1.5, -0.48], [-0.95, -0.1], [-0.5, -0.3], [0.1, -0.46], [0.75, -0.3]]), [0, 0, 1], c); face(b, at([[0.7, 0], [0.58, 0.12], [0.46, 0], [0.58, -0.12]]).map(([p, q]) => [p, q, z + 0.05]), [0, 0, 1], INK); };

// Paper sardines in many colours on n lines of the length l
const garland = (b, n, l, y, s) => { for (let k = 0; k < n; k++) { const at = (t) => [(k + t) * l, y - Math.sin(t * PI) * l * 0.07, 0]; path(b, Array.from({ length: 6 }, (_, i) => at(i / 5)), 0.12, WHITE); for (let i = 1; i < 8 / s; i++) { const [x, v] = at(i * s / 8); print(b, x, v - 0.7 * s, s * 1.1, [CORAL, YELLOW, SEA, GREEN, WHITE][(i + k * 2) % 5], 0.1); } } };

export default {
  id: 'lissabon', open: true,
  name: { de: 'Sardinenbüchse', en: 'The Sardine Tin' }, hello: { de: 'OLÁ!', en: 'OLÁ!' }, colors: ['#1f9d55', WHITE],
  look: { out: '#12875a', wood: '#e6bf82', area: '#ea6a48', steps: [TIN, '#a9bac6'] },
  mood: { like: 'south', low: '#b2defa', land: '#ffffff', mist: ['#d8eeff', 0.003, 7, 0.0005], warm: '#fffdf0' }, light: 'sunny', floor: 'sunny',

  // The bank of the Tejo: lawns, a promenade with waves of black and white stones, boats, and the houses of Lisbon on their hill
  ground({ ground, land, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#8cc665'); for (let i = 0; i < 12; i++) disc(ground, rnd(-300, 200), rnd(60, 300), rnd(24, 70), rnd(8, 20), i % 2 ? '#9bd072' : '#7cba5a');
    for (const [m, c] of [[6, PAVE], [0, SEA]]) { disc(ground, 190, -70, 124 + m, 106 + m, c); field(ground, -700, -700, 700, m - 68, c); }
    hill(land, -60, -330, { rx: 260, rz: 50, h: 22, color: '#7ab368' });
    for (const [x, z, s] of [[-20, -110, 1.7], [-75, -140, 1.9], [30, -165, 2]]) boat(land, x, z, s, [CORAL, GREEN, BLUE][s * 5 % 3 | 0], WHITE);
    field(ground, -150, -8, -36, 8, PAVE); for (let x = -140; x < -50; x += 7) road(ground, Array.from({ length: 9 }, (_, i) => [x + Math.sin(i * PI / 2) * 1.5, i * 2 - 8]), 2, '#4d5560');
    // the town
    hill(land, 168, 104, { rx: 74, rz: 50, h: 26, color: '#86bb62', seed: 4 });
    ['#fff4dc', '#ffd98a', '#f7b7a0', '#bfe0ee'].forEach((wall, k) => copies(land, Array.from({ length: 6 }, (_, i) => ({ at: [112 + i * 12 + k * 7, k * 6.5, 62 + k * 12 + (i % 2) * 3], turn: -1.9, light: 1 - (i % 3) * 0.05 })), (b) => gabled(b, { w: 10, h: 9, d: 9, top: 4, wall, roof: '#cf6a45' })));
    spread(rnd, 11, [-190, -60, 90, 150], (x, z) => free(x, z, 16) && !(z > 60 && z < 88) && !(z > 40 && x > -50 && z < 84), (x, z, i) => (i % 3 ? poplar(land, x, z, rnd(1.1, 1.6)) : tree(land, x, z, rnd(1.3, 2), ['#4f9a48', '#68b054'])));
    // the yellow tram
    road(ground, [[-300, 74], [260, 74]], 9, PAVE); for (const z of [72.6, 75.4]) road(ground, [[-300, z], [260, z]], 0.4, '#6d737e');
    put(land, { at: [30, 0, 74], scale: 1.5 }, (b) => {
      block(b, -7, 0.3, -1.3, 7, 1, 1.3, INK); block(b, -7.4, 1, -1.6, 7.4, 3, 1.6, '#ffc62b'); block(b, -7, 3, -1.45, 7, 4.8, 1.45, WHITE); block(b, -7.6, 4.8, -1.7, 7.6, 5.3, 1.7, '#e9a91c'); path(b, [[0, 5.2, 0], [-3, 7.2, 0]], 0.2, INK);
      windows(b, [[-7, 1.45], [7, 1.45]], { n: 7, y: 3.15, w: 1.4, h: 1.4, color: BLUE });
    });
    // paper sardines on a line, as at the summer feast of Lisbon
    for (const x of [-4, 16, 36, 56]) post(land, x, 0, 60, 0.3, 10, WHITE);
    onWall(land, [[-4, 60], [56, 60]], (b) => garland(b, 3, 20, 9.6, 2));
  },

  house({ ground, shell, land, sign }) {
    const skin = (rows) => { for (let k = 1; k < rows.length; k++) { const [y, m] = rows[k - 1], [v, n, c] = rows[k], p = plan(m), q = plan(n); p.forEach((_, i) => { const j = (i + 1) % 28; quad(shell, [p[j][0], y, p[j][1]], [p[i][0], y, p[i][1]], [q[i][0], v, q[i][1]], [q[j][0], v, q[j][1]], c); }); } };
    for (const [m, c] of [[11, PAVE], [8, '#4d5560'], [6.6, PAVE], [5, '#4d5560'], [3.6, PAVE]]) extrude(ground, plan(m), { axis: 'y', to: 0, color: c });
    // the tin: ribs, the label, ribs, a thick rim, and the inner side
    skin([[0, 0.9], [0.7, 0.9, TIN], [1.1, 0, WHITE], [1.6, 0.5, DARK], [2.1, 0, WHITE], [2.3, 0.15, DARK], [2.9, 0.15, OIL], [9.1, 0.15, GREEN], [9.7, 0.15, OIL], [10.1, 0, DARK], [10.7, 0.5, TIN], [11.3, 0, WHITE], [11.9, 0.5, DARK], [12.5, 0, WHITE], [13, 0.9, DARK], [T, 0.9, WHITE], [T, -0.5, '#eef4f8'], [8, -0.5, TIN]]);
    extrude(shell, plan(-0.5), { axis: 'y', from: 0.05, to: 8.2, color: OIL, edge: TIN, holes: [[[-34, -28.6], [36, -28.6], [36, 28.6], [-34, 28.6]]] });
    // the label: waves all around, fish and suns
    sidesOf(plan(0.15)).forEach((wall, i) => onWall(shell, wall, (b, l) => {
      const n = Math.max(1, Math.round(l / 2.9)), w = l / n; for (let k = 0; k < n; k++) face(b, Array.from({ length: 7 }, (_, j) => [(k + 0.5 - Math.cos(j / 6 * PI) / 2) * w, 2.9 + Math.sin(j / 6 * PI) * 1.2, 0.1]), [0, 0, 1], WHITE);
      if (i % 7 === 6) for (const s of [-1, 1]) for (let k = 0; k < (i % 2 ? 1 : 2); k++) {
        const x = l / 2 + s * (i % 2 ? 17.5 : 20 + k * 9); if (i % 2 && Math.abs(s * 17.5) > l / 2) continue;
        print(b, x, 6.5, -s * 3, k ? YELLOW : WHITE);
      }
    }));
    // oil runs over the rim
    for (const [x, d] of [[-13, 4], [-10.6, 2.4], [20, 3], [22.3, 5], [33, 3.4]]) { tube(shell, [[x, T + 0.2, 33], [x, T, 35], [x, T - d, 35]], 0.7, OIL); shell.ball(1, { color: OIL, at: [x, T - d, 35], scale: [1, 1.3, 0.9] }, 9, 6); }
    sign({ at: [6.5, 6.5, 34.3], turn: 0, w: 27, h: 4.4, back: GREEN });
    // the entrance: a hole in the label with a striped awning
    onWall(shell, [[-41.2, -9], [-41.2, 9]], (b) => {
      arcade(b, [[1, 0], [17, 0]], { n: 1, h: 8.6, depth: 0.9, pier: 0.2, color: WHITE, edge: OIL, pane: [b, INK] });
      for (let i = 0; i < 9; i++) { const c = i % 2 ? WHITE : GREEN, x = i * 2; quad(b, [x, 6.4, 5.6], [x + 2, 6.4, 5.6], [x + 2, 8.8, 0.9], [x, 8.8, 0.9], c); face(b, [[x, 6.4, 5.6], [x + 0.4, 5.6, 5.6], [x + 1, 5.3, 5.6], [x + 1.6, 5.6, 5.6], [x + 2, 6.4, 5.6]], [0, 0, 1], c); }
    });
    sign({ at: [-42.6, 11, 0], w: 20, h: 3, back: DEEP });
    // two sardines look over the rim
    for (const s of [-1, 1]) put(shell, { at: [5 + s * 17, 14.5, 30.8], turn: s < 0 ? PI : 0, rot: [0, 0, 0.8], scale: 2 }, sardine);
    // a slice of lemon leans on the tin
    put(shell, { at: [-26, 7.8, 38.4], rot: [-0.3, 0, 0] }, (b) => {
      const ring = (r, z, c) => extrude(b, ringOf(28, { rx: r }), { from: z - 1, to: z, color: c }); ring(8, 1, YELLOW); ring(7.3, 1.1, '#fffbe0');
      for (let i = 0; i < 9; i++) { const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, 1.2], a = i / 9 * PI * 2; face(b, [at(a + 0.35, 1), at(a + 0.08, 6), at(a + 0.2, 6.6), at(a + 0.5, 6.6), at(a + 0.62, 6)], [0, 0, 1], '#ffe04a'); }
    });
    // the lid, rolled up, and its key. They stay in the match
    const at = (i, m, z) => { const a = i / 13 * PI - 0.35, r = 12.5 - i * 0.166 - m; return [43 + Math.cos(a) * r, 19.5 + Math.sin(a) * r, z]; }, A = -12, E = 14, glow = [WHITE, '#e3ebf0', TIN, '#a9bac6', DARK, '#a9bac6', '#eef4f8', TIN, '#d6e0e7', WHITE, TIN, '#a9bac6'];
    for (let i = 0; i < 60; i++) {
      const j = i + 1, c = glow[i % 26 * 12 / 13 % 12 | 0]; quad(land, at(i, 0, A), at(j, 0, A), at(j, 0, E), at(i, 0, E), c); quad(land, at(j, 0.8, A), at(i, 0.8, A), at(i, 0.8, E), at(j, 0.8, E), c); quad(land, at(i, 0.8, E), at(i, 0, E), at(j, 0, E), at(j, 0.8, E), WHITE);
    }
    tube(land, [at(0, 0.4, A), at(0, 0.4, E)], 0.6, WHITE); tube(land, [[43, 19.5, -15], [43, 19.5, 27]], 1, OIL); tube(land, ringOf(17, { x: 43, z: 25.5, rx: 6 }).map(([x, y]) => [x, y, 26.5]).concat([[49, 25.5, 26.5]]), 0.95, OIL);
  },

  // The Tower of Belem: a square tower, in front of it the low bastion like the bow of a ship, and little round watch houses with ribbed domes
  landmark: {
    name: { de: 'Turm von Belém', en: 'Belém Tower' }, at: [118, -77], turn: -0.75, scale: 0.95,
    build({ land: b }) {
      const pane = [b, '#4a5470'], turret = (x, y, z, r = 1.9) => { loft(b, [[-3.4, 0.3, 0.3, SHADE], [0, r, r, STONE], [3.6, r * 1.2, r * 1.2, SHADE], [4.3, r * 1.1, r * 1.1, STONE], [5.6, r * 0.95, r * 0.95, STONE], [6.8, r * 0.45, r * 0.45, STONE], [7.5, 0, 0]], { seg: 8, at: [x, y, z] }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; b.box(0.6, 1.5, 0.6, { color: pane[1], at: [x + Math.cos(a) * r, y + 2.1, z + Math.sin(a) * r], rot: [0, -a, 0] }); } post(b, x, y + 7.2, z, 0.25, 1.4, SHADE); };
      const bow = (m) => [[15 + m, -12], [15 + m, 12], [8 + m * 0.6, 23 + m], [-8 - m * 0.6, 23 + m], [-15 - m, 12], [-15 - m, -12]];
      extrude(b, bow(1.6), { axis: 'y', from: -0.5, to: 1.6, color: SHADE }); extrude(b, bow(0), { axis: 'y', from: 1, to: 11, color: PAVE, edge: STONE }); for (const y of [3.2, 10]) extrude(b, bow(0.5), { axis: 'y', from: y, to: y + 0.7, color: SHADE });
      sidesOf(bow(0.3)).slice(0, 5).forEach((w, i) => { battlement(b, w, { y: 10.7, h: 2.2, w: 1.9, gap: 0.7, d: 0.7, color: STONE }); windows(b, w, { n: i % 2 ? 3 : 4, y: 5, w: 1.6, h: 2.6, round: true, color: pane[1] }); });
      for (const [x, z] of bow(0.4)) turret(x, 10, z);
      // the tower with its loggia, balconies and windows
      const body = (x, y0, y1, c = STONE) => block(b, -x, y0, -x - 5, x, y1, x - 5, c), walls = (x) => [[[-x, x - 5], [x, x - 5]], [[x, x - 5], [x, -x - 5]], [[-x, -x - 5], [-x, x - 5]]];
      body(8.2, 0, 33); for (const y of [15.5, 24.8]) body(8.6, y, y + 0.6, SHADE);
      walls(8.2).forEach((w, i) => {
        onWall(b, w, (q, l) => {
          const a = i ? 5.5 : 1, n = i ? 2 : 7, d = i ? 1.4 : 2.2; arcade(q, [[a, 0], [l - a, 0]], { n, y: 17.3, h: 6, depth: d, pier: 0.25, color: STONE, edge: SHADE, pane }); block(q, a - 0.4, 16.3, 0, l - a + 0.4, 17.3, d + 0.6, SHADE); block(q, a - 0.4, 23.3, 0, l - a + 0.4, 24, d + 0.4, SHADE);
          for (let k = 0; k < n * 2; k++) block(q, a + k * (l - 2 * a) / n / 2, 17.2, d, a + (k + 0.6) * (l - 2 * a) / n / 2, 18.7, d + 0.35, WHITE);
        });
        windows(b, w, { n: 2, y: 26.8, w: 2, h: 3.8, round: true, color: pane[1], frame: [b, SHADE], margin: 2 });
      });
      body(9.8, 32, 34.2, SHADE); for (const w of walls(9.8)) battlement(b, w, { y: 34.2, h: 2, w: 1.8, gap: 0.7, d: 0.7, color: STONE });
      for (const x of [-9.6, 9.6]) for (const z of [-14.6, 4.6]) turret(x, 34, z, 2.1);
      body(6.4, 34, 41); body(6.9, 41, 41.8, SHADE); for (const w of walls(6.4)) { windows(b, w, { n: 2, y: 36.6, w: 1.5, h: 2.6, round: true, color: pane[1], margin: 2 }); onWall(b, w, (q, l) => { for (let k = 0; k < 5; k++) loft(q, [[0, 1, 1], [2.6, 0, 0]], { seg: 4, color: STONE, at: [1 + k * (l - 2) / 4, 41.8, -0.8] }); }); }
    },
  },

  // Green and white stripes, side by side like fish. In the corners two sardines stand on their tails in the oil
  stands({ tier, solid, glow, rail, front, step, niche }) {
    const paint = (u, row, side) => ((((side === 'far' ? u + 32 : u + 34) % 4) + 4) % 4 < 2 ? GREEN : WHITE), o = { paint, color: ['#a4b4bf', '#bccad3'], edge: OIL, corner: false, space: 1.05 };
    const low = tier({ ...o, rows: 6, rise: 0.6 }), sides = ['left', 'right'];
    const high = tier({ ...o, at: low.d + 0.5, rows: 5, y: low.y + 1.7, rise: 0.64, sides });
    front(low.d + 0.3, 0, low.y + 1.5, OIL, { sides });
    // the rim of the tin above the last row
    for (const [s, d, y] of [['far', low.d + 0.1, low.y], [sides, high.d + 0.1, high.y]]) { step(d, 0.5, y + 1, TIN, { sides: s, corner: false }); rail(d + 0.25, y + 1.26, WHITE, { sides: s, t: 0.9, h: 0.5 }); }
    niche([solid, glow], ([b, g], q) => {
      for (const [r, y, c] of [[4.4, 2.5, TIN], [4.1, 2.8, WHITE]]) extrude(b, ringOf(20, { rx: r }), { axis: 'y', from: 0, to: y, color: c }); extrude(g, ringOf(20, { rx: 3.8 }), { axis: 'y', from: 2.7, to: 2.9, color: OIL });
      put(b, { at: [0, 7, 0], turn: q < 0 ? -0.75 : PI + 0.75, rot: [0, 0, PI / 2 - 0.12], scale: [0.64, 0.84, 0.9] }, sardine);
    }, { m: 6.2 });
    for (const z of [-15, 15]) post(solid, 32, 0, z, 0.2, 10.4, WHITE);
    onWall(solid, [[31.9, -15], [31.9, 15]], (b) => garland(b, 1, 30, 10.2, 1));
  },
};
