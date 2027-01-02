// The stadium that a club has until it gets its own one, and the stadium of the child's own team: a bright hall with a round roof in the colours of the club.
// It follows the form for the files in src/view/cities/, so it is also an example. See "Stadiums of the clubs" in docs/architecture.md.
import { arch, block, colonnade, copies, disc, extrude, field, flagpole, gabled, lamppost, path, poplar, quad, road, spread, steps, tower, clock, tree, vaultRoof, wallsOf, windows } from './parts.js';

const PI = Math.PI, WALL = '#f4efe4', GLASS = '#bfe4ff', DARK = '#3b4a68';

// city: { de, en }. colors: [main colour, second colour]. name: another name than "Arena <city>"
export const standard = ({ id, city = null, name = null, colors }) => ({
  id, stub: true, // no stadium of its own yet
  name: name || { de: `Arena ${city.de}`, en: `${city.en} Arena` }, hello: { de: 'HALLO!', en: 'HELLO!' }, colors,
  look: { out: '#2a6fb0', wood: '#e9bd83', area: '#e2734a', steps: ['#57616f', '#66707e'] },
  mood: { like: 'day' }, light: 'warm', floor: 'warm',
  hall: ({ pick }) => ({ x: pick(29, 34, 40), z: pick(20.5, 24, 30), h: pick(13, 14, 18) }),

  ground({ ground, land, glow, rnd, free }) {
    disc(ground, 0, 0, 720, 720, '#86b56e'); for (let i = 0; i < 22; i++) disc(ground, rnd(-420, 480), rnd(-420, 330), rnd(24, 80), rnd(8, 20), i % 2 ? '#93c07a' : '#7aaa64');
    field(ground, -62, -52, 66, 52, '#c9c6c0'); field(ground, -150, -8, -40, 8, '#e0d6c4'); road(ground, [[-400, 66], [500, 66]], 14, '#6d737e', '#ffffff'); road(ground, [[-145, 70], [-145, -300]], 12, '#6d737e', '#ffffff');
    field(ground, 72, 4, 128, 52, '#8d939c'); for (let i = 0; i < 9; i++) field(ground, 76 + i * 6, 6, 76.3 + i * 6, 50, '#ffffff');
    const paint = ['#e0482f', '#2f6fd0', '#f4f1e8', '#f0a92f', '#4a5a74'], cars = Array.from({ length: 22 }, (_, i) => ({ at: [79.2 + (i % 8) * 6, 0, 11 + Math.floor(i / 8) * 16] }));
    paint.forEach((c, k) => copies(land, cars.filter((_, i) => i % 5 === k), (b) => { block(b, -1, 0.3, -2.2, 1, 1.3, 2.2, c); block(b, -0.85, 1.3, -1.2, 0.85, 2, 1.3, '#26344f'); }));
    for (let x = -130; x < -50; x += 20) for (const z of [-11, 11]) lamppost(land, glow, x, z);
    // a row of old houses, and trees around everything
    const walls = ['#f0e6d2', '#e8c9a0', '#d8e0e6', '#f0d0c0'];
    for (let k = 0; k < 4; k++) copies(land, Array.from({ length: 6 }, (_, i) => ({ at: [-118 + (i * 4 + k) * 11, 0, -128 - (k % 2) * 3], light: 0.94 + 0.03 * k })), (b) => gabled(b, { w: 10, h: 8 + k * 1.5, top: 5 + k % 2, wall: walls[k], roof: k % 2 ? '#8f4a3c' : '#a8563f', gable: k === 2 ? 'step' : 'plain' }));
    spread(rnd, 54, [-190, -220, 260, 170], (x, z) => free(x, z, 8) && Math.abs(z - 66) > 13 && Math.abs(x + 145) > 12 && !(x > 66 && x < 134 && z > 0 && z < 56) && !(z < -112 && z > -146 && x < 150) && Math.hypot(x - 112, z + 92) > 26, (x, z, i) => (i % 4 ? tree(land, x, z, rnd(1.1, 1.8), ['#4f9a55', '#5fae60', '#468c4c']) : poplar(land, x, z, rnd(1.1, 1.7))));
  },

  // The same hall three times: longer, higher, and with more glass. The big one hangs on white arches.
  house({ shell, lamp, pick, size, colors: [main, second], sign }) {
    const x0 = -37, x1 = pick(30, 36, 45), z = pick(21, 25, 32), h = pick(8.5, 11.5, 15), rise = pick(4, 6, 8.5), box = [x0, -z, x1, z], { front, side, far, rear } = wallsOf(...box), n = pick(6, 8, 11);
    block(shell, x0 - 1, 0, -z - 1, x1 + 1, 0.9, z + 1, '#8a8f99'); block(shell, x0, 0.9, -z, x1, h, z, WALL); block(shell, x0 - 0.15, h - 1.5, -z - 0.15, x1 + 0.15, h - 0.1, z + 0.15, main);
    vaultRoof(shell, box, { y: h, h: rise, n: 14, color: ['#9fb2c8', '#9fb2c8', '#8fa4bd', '#8fa4bd'], ends: WALL, rim: main });
    for (const w of [side, far]) { windows(lamp, w, { n, y: 2.4, w: (x1 - x0) / n * 0.62, h: h - 5.4, color: GLASS, frame: [shell, DARK] }); colonnade(shell, w, { n: n + 1, h, r: 0.45, color: '#ffffff', seg: 6, out: 0.5 }); }
    windows(lamp, rear, { n: 4, y: 3, w: 5, h: 3, color: GLASS });
    // the round window under the roof, a little smaller than the front
    const k = 0.8, pane = Array.from({ length: 15 }, (_, i) => [-Math.cos(i / 14 * PI) * z * k, h + 0.4 + Math.sin(i / 14 * PI) * rise * k]);
    extrude(lamp, pane, { axis: 'x', from: x0 - 0.1, to: x0 - 0.3, color: GLASS }); for (let i = 2; i < 13; i += 2) path(shell, [[x0 - 0.4, h, pane[i][0]], [x0 - 0.4, pane[i][1], pane[i][0]]], 0.3, '#ffffff');
    // entrance: glass, a roof on columns and steps
    const e = pick(7, 10, 15), up = pick(5.2, 7, 9.5), door = [[x0, -e], [x0, e]];
    windows(lamp, door, { n: pick(3, 5, 7), y: 0.9, w: e * 2 / pick(3, 5, 7) * 0.84, h: up - 1.6, color: '#fff0c4', off: 0.3, frame: [shell, DARK] }); block(shell, x0 - 4.5, up, -e - 1.5, x0, up + 0.9, e + 1.5, main); block(shell, x0 - 4.6, up + 0.9, -e - 1.6, x0, up + 1.2, e + 1.6, second);
    for (const q of [-e, e]) block(shell, x0 - 4.2, 0, q - 0.35, x0 - 3.5, up, q + 0.35, '#ffffff'); steps(shell, [[x0 - 1, -e], [x0 - 1, e]], { n: 3, run: 0.8, color: '#d8d2c8' });
    for (const s of [-1, 1]) windows(lamp, [[x0, s > 0 ? e + 2 : -z + 1], [x0, s > 0 ? z - 1 : -e - 2]], { n: pick(2, 2, 3), y: 2.4, w: 3, h: h - 5.4, color: GLASS, frame: [shell, DARK] });
    sign({ at: [x0 - 4.7, up + 2.6, 0], w: pick(15, 19, 24), h: pick(2, 2.4, 3), back: main, ink: second });
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = x0 + (i + 0.5) * (x1 - x0) / n, a = 0.62, P = (q, c) => [x + c, h + Math.sin(Math.acos(q)) * rise + 0.25, s * q * z]; quad(lamp, P(a, -1.6), P(a, 1.6), P(0.22, 1.6), P(0.22, -1.6), GLASS); } // daylight
    for (let i = 0; i < pick(0, 2, 3); i++) for (const s of [-1, 1]) flagpole(shell, x1 - 4 - i * 6, s * (z - 2), { y: h + 1, h: 8, colors: [main, second] });
    if (size > 1) for (const s of [-1, 1]) { block(shell, x0 - 2, 0, s * z - 4, x0 + 5, h + 3, s * z + 4, main); windows(lamp, [[x0 - 2, s * z - 4], [x0 - 2, s * z + 4]], { n: 2, rows: pick(1, 2, 3), y: 2.5, gap: 4.6, w: 2.2, h: 3, color: '#fff0c4' }); windows(lamp, [[x0 - 2, z + 4], [x0 + 5, z + 4]], { n: 2, rows: pick(1, 2, 3), y: 2.5, gap: 4.6, w: 2, h: 3, color: '#fff0c4' }); } // stairs
    if (size > 2) for (const x of [-22, -4, 14, 32]) { arch(shell, [x, 0, -z - 6], [x, 0, z + 6], h + rise + 7, 1.1, '#ffffff', 16); for (const q of [-0.5, 0, 0.5]) path(shell, [[x, h + rise + 6.6 - q * q * 9, q * z], [x, h + rise * Math.sqrt(1 - q * q), q * z]], 0.25, '#ffffff'); }
  },

  // A stand-in for the landmark of the city: an old tower with a clock.
  landmark: {
    name: { de: 'Uhrturm', en: 'Clock tower' }, at: [112, -92], scale: 0.84,
    build({ land, glow, colors: [main] }) {
      block(land, -8, 0, -8, 8, 5, 8, '#c9b79a'); tower(land, { at: [0, 0], y: 5, parts: [[22, 5.4, '#e0cfae', 5], [1, 5.8, '#c9b79a'], [11, 5, '#e8d9bc'], [1.2, 6, '#c9b79a']], roof: { kind: 'tent', h: 20, color: main } });
      for (const s of Object.values(wallsOf(-5, -5, 5, 5)).slice(0, 2)) windows(glow, s, { n: 2, rows: 3, y: 9, gap: 6, w: 1.5, h: 3, round: true, off: 0.5 });
      clock(land, { at: [-5.1, 34, 0], r: 3.4 }); clock(land, { at: [0, 34, 5.1], r: 3.4, turn: 0 });
    },
  },

  // Small: two stands beside the court, and the picture of the city right behind the goal. Then a ring of seats, then a second tier on both sides.
  stands({ tier, pick, size, ribbon, rail, colors: [main, second] }) {
    const paint = (u, row) => (Math.abs(((u + 41) % 14) - 7) < 1.2 + row * 0.9 ? second : main), low = tier({ rows: pick(4, 6, 6), sides: size === 1 ? ['left', 'right'] : 'all', paint, color: ['#57616f', '#66707e'], edge: '#e8edf4' });
    if (size < 3) { rail(low.d + 0.1, low.y + 1, '#dfe6ee', { sides: size === 1 ? ['left', 'right'] : 'all' }); return; }
    const sides = ['left', 'right'], up = tier({ at: low.d + 0.9, rows: 6, y: low.y + 2.6, rise: 0.7, sides, paint, color: ['#4c566a', '#5a657a'], float: 1.1, edge: '#e8edf4' });
    ribbon(low.d + 0.78, low.y + 1.7, 0.7, (i) => (i % 2 ? main : second), { sides, len: 5.2 }); rail(low.d + 0.85, low.y + 3.5, '#dfe6ee', { sides }); rail(up.d + 0.1, up.y + 1, '#dfe6ee', { sides });
  },

  room(r) {
    const { size, pick, colors: [main], X, Z, H } = r, low = pick(1.3, 5, 5.2);
    r.plain({ color: '#dfe3e6', side: '#cfd5da', band: main, y: pick(8.6, 12.2, 13), h: 0.9 }); r.mural({ y0: low, y1: low + pick(6.6, 6.6, 7.4), from: pick(5, 6, 8), to: Z * 2 - pick(5, 6, 8), frame: '#ffffff' });
    r.pillars({ sides: ['left', 'right'], color: '#ffffff', w: 0.8, step: 10 }); r.ceiling('#5f6f8c');
    for (const s of ['left', 'right']) r.on(s, (b, l) => { for (let x = 22; x < l - 6; x += 10) b.box(7, 2, 0.1, { color: GLASS, at: [x, H - 2.2, 0.1] }); }, r.glow); // daylight under the roof
    if (size < 3) r.trusses({ step: pick(10, 8, 8) }); else r.arches({ color: '#ffffff', step: 9, foot: 13, w: 0.6 });
    r.strips({ rows: pick([-7, 7], [-10, -3.5, 3.5, 10], [-18, -12, 12, 18]), step: 8 }); if (size === 3) r.ring({ x: X - 30, rx: 15, rz: 8 });
  },

  // A skyline with the clock tower
  mural(g, w, h) {
    const box = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }, disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7cc0ee'); sky.addColorStop(1, '#fbe6c4'); g.fillStyle = sky; g.fillRect(0, 0, w, h); disc('#fff2b8', 170, 70, 38);
    for (const [x, y, s] of [[330, 56, 1], [690, 44, 1.3], [930, 80, 0.9]]) for (const [q, r] of [[-30, 18], [0, 26], [32, 17]]) disc('#ffffff', x + q * s, y, r * s);
    for (let i = 0; i < 19; i++) { const x = i * 56 - 10, t = 62 + (i * 37) % 46, c = ['#e8b48a', '#d98f6c', '#f0d2a4', '#a9bcd0'][i % 4]; box(c, x, h - 34 - t, 54, t + 34); poly(i % 2 ? '#8f4a3c' : '#5f6f8c', [[x - 4, h - 34 - t], [x + 27, h - 62 - t], [x + 58, h - 34 - t]]); for (const q of [10, 32]) for (let y = h - 24 - t; y < h - 50; y += 26) box('#fff0c4', x + q, y, 12, 15); }
    box('#e8d9bc', 488, 66, 48, 160); poly(colors[0], [[480, 68], [512, 6], [544, 68]]); disc('#fffaf0', 512, 96, 18); g.strokeStyle = '#2b2b33'; g.lineWidth = 4; g.beginPath(); g.moveTo(512, 84); g.lineTo(512, 96); g.lineTo(521, 102); g.stroke();
    box('#5f9a58', 0, h - 34, w, 34); for (let x = 20; x < w; x += 74) { disc('#3f7f45', x, h - 36, 18); disc('#4f9a55', x + 22, h - 32, 14); }
  },
});
