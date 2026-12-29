// The inside of the halls: colours, wall pictures, the greeting on the boards and the kind of roof (see room.js).
// light (optional) is the light on the players, see lightOf() in light.js. It stays pale, so that shirts keep their colours.
// Open stadiums have no walls and no roof, so their picture is not used. The outside is in places.js.
// The own goal area stays blue and the opponent's area warm, so that a child always knows the direction.
const poly = (g, color, pts) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
const disc = (g, color, x, y, r) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const box = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const each = (w, step, fn) => { for (let x = 0, i = 0; x < w; x += step, i++) fn(x, i); };
const waves = (g, color, w, y, h) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 26) * 7); g.lineTo(w, h); g.fill(); };
const ship = (g, x, y, hull, sail) => { poly(g, hull, [[x - 62, y - 34], [x - 46, y], [x + 46, y], [x + 62, y - 34], [x + 40, y - 18], [x - 40, y - 18]]); box(g, hull, x - 3, y - 110, 6, 95); poly(g, sail, [[x - 42, y - 104], [x + 42, y - 104], [x + 36, y - 42], [x - 36, y - 42]]); };
const tree = (g, trunk, leaf, x, y, s) => { box(g, trunk, x - 5 * s, y - 90 * s, 10 * s, 90 * s); for (const a of [-2.7, -2.1, -1.57, -1, -0.4]) { g.strokeStyle = leaf; g.lineWidth = 13 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 90 * s); g.quadraticCurveTo(x + Math.cos(a) * 40 * s, y - 90 * s + Math.sin(a) * 44 * s, x + Math.cos(a) * 66 * s, y - 80 * s + Math.sin(a) * 22 * s); g.stroke(); } };

// mural(g, w, h) paints on top of the wall colour, 1024 x 256 and repeated.
export const HALLS = {
  germany: { roof: 'steel', hello: 'HALLO!', wall: '#5f7fae', side: '#55739f', band: '#ffb347', steps: ['#33415f', '#2b3753'], out: '#2a6fb0', wood: '#e9bd83', area: '#e2734a',
    mural(g, w, h) {
      each(w, 256, (x, i) => { box(g, '#7f9cc6', x + 20, 120, 60, 136); poly(g, '#7f9cc6', [[x + 12, 120], [x + 50, 80], [x + 88, 120]]); if (i % 2) { box(g, '#e0563f', x + 150, 60, 12, 196); box(g, '#e0563f', x + 110, 60, 120, 12); box(g, '#dfe8f4', x + 118, 72, 3, 60); } });
      ship(g, 200, 226, '#24406e', '#ffffff'); ship(g, 700, 226, '#24406e', '#ffffff'); waves(g, '#2f66a8', w, 222, h);
    } },
  australia: { hello: "G'DAY!", light: { sky: '#fff8ee', sun: '#ffe9c4' }, wall: '#f0a860', side: '#e89a50', band: '#12805c', steps: ['#7a4630', '#693a28'], out: '#1f8a8a', wood: '#efc793', area: '#d9603a',
    mural(g, w, h) {
      disc(g, '#ffe08a', 760, 110, 62); poly(g, '#c2502c', [[80, h], [120, 150], [180, 112], [420, 104], [500, 150], [560, h]]); poly(g, '#a8401f', [[240, h], [280, 150], [330, 108], [420, 104], [500, 150], [560, h]]);
      box(g, '#8f3a1f', 0, 226, w, 30); for (const x of [40, 640, 940]) { box(g, '#5d3a26', x - 5, 150, 10, 80); disc(g, '#4f8a4a', x - 26, 142, 28); disc(g, '#5f9c55', x + 24, 136, 32); }
    } },
  usa: { hello: 'HELLO!', light: { sky: '#f6f7ff' }, wall: '#3f5488', side: '#394c7c', band: '#e0313d', steps: ['#2b3558', '#242d4c'], out: '#8f2f45', wood: '#e6b57a', area: '#4a6fc0',
    mural(g, w, h) {
      const tall = [120, 170, 90, 200, 140, 110, 185, 100, 150, 215, 130, 95, 175, 125, 160, 105];
      each(w, 64, (x, i) => { const t = tall[i % 16]; box(g, i % 2 ? '#5a72ad' : '#6b84c0', x + 3, h - t, 58, t); for (let y = h - t + 14; y < h - 10; y += 24) for (const q of [14, 36]) box(g, (i * 7 + y) % 5 < 3 ? '#ffe28a' : '#4a6099', x + q, y, 11, 12); });
    } },
  japan: { roof: 'pagoda', hello: 'KONNICHIWA!', light: { sky: '#fff7fa', sun: '#fff0ea' }, wall: '#f3b8c4', side: '#eba9b8', band: '#d92a3a', steps: ['#6b4a63', '#5c3e55'], out: '#d2647f', wood: '#f2d3a6', area: '#e0565f',
    mural(g, w, h) {
      disc(g, '#e04a50', 250, 100, 58); poly(g, '#7d8fc0', [[300, h], [520, 50], [740, h]]); poly(g, '#ffffff', [[466, 104], [520, 50], [574, 104], [548, 120], [522, 102], [494, 122]]);
      for (const y of [84, 122]) poly(g, '#c22c36', [[840, y], [990, y], [980, y + 16], [850, y + 16]]); box(g, '#c22c36', 862, 84, 15, 172); box(g, '#c22c36', 953, 84, 15, 172);
      for (let i = 0; i < 26; i++) disc(g, '#ffe3ea', (i * 157) % w, 20 + (i * 71) % 200, 6 + i % 4);
    } },
  brazil: { hello: 'OLÁ!', light: { sky: '#fbfff4', sun: '#fff1cc' }, wall: '#58bfa0', side: '#4db092', band: '#ffd23f', steps: ['#1f5c4c', '#1a4f41'], out: '#1f9d6a', wood: '#efc98c', area: '#f08a3c',
    mural(g, w, h) {
      disc(g, '#ffe27a', 560, 96, 52); g.fillStyle = '#2f8f6d'; for (const [x, r, y] of [[180, 120, 1.5], [360, 90, 1], [900, 130, 1.2]]) { g.beginPath(); g.ellipse(x, h, r, r * y, 0, 0, 7); g.fill(); }
      waves(g, '#2f7fd0', w, 222, h); for (const [x, s] of [[60, 1.4], [480, 1.2], [700, 1.5], [1000, 1.1]]) tree(g, '#7a4a28', '#157a4a', x, 240, s);
    } },
  kenya: { hello: 'JAMBO!', light: { sky: '#fff8ea', sun: '#ffe6b8' }, wall: '#e0a458', side: '#d49a50', band: '#8a1f3a', steps: ['#7a5636', '#6b4a2e'], out: '#6f8a34', wood: '#f0cf98', area: '#d9693c',
    mural(g, w, h) {
      disc(g, '#ffe08a', 700, 110, 60); for (const x of [90, 420, 900]) { box(g, '#5d3a26', x - 5, 130, 10, 126); g.fillStyle = '#5f7a30'; g.beginPath(); g.ellipse(x, 126, 84, 20, 0, 0, 7); g.fill(); }
      box(g, '#b98a3c', 0, 230, w, 26);
    } },
  india: { roof: 'palace', hello: 'NAMASTE!', light: { sky: '#fff8f4', sun: '#fff0d8' }, wall: '#f4a8b8', side: '#eb9cae', band: '#ffc23a', steps: ['#7a3a62', '#6b3156'], out: '#c0457e', wood: '#efca98', area: '#e2734a',
    mural(g, w, h) {
      const dome = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 1.7); g.bezierCurveTo(x + r * 0.2, y - r * 1.2, x + r * 1.25, y - r, x + r * 0.85, y); g.lineTo(x - r * 0.85, y); g.bezierCurveTo(x - r * 1.25, y - r, x - r * 0.2, y - r * 1.2, x, y - r * 1.7); g.fill(); };
      each(w, 512, (x) => {
        box(g, '#fff2e2', x + 130, 150, 250, 106); dome(x + 255, 152, 58, '#fffaf2'); dome(x + 168, 152, 24, '#ffe6d6'); dome(x + 342, 152, 24, '#ffe6d6');
        for (const q of [60, 450]) { box(g, '#fff2e2', x + q - 9, 96, 18, 160); dome(x + q, 98, 15, '#ffc23a'); }
        for (const q of [170, 255, 340]) { box(g, '#c0457e', x + q - 17, 200, 34, 56); disc(g, '#c0457e', x + q, 200, 17); }
      });
    } },
  iceland: { roof: 'turf', hello: 'HALLÓ!', light: { sky: '#f2f6ff', sun: '#ffeed8' }, wall: '#3a4664', side: '#34405c', band: '#ff6a3a', steps: ['#4a5068', '#41465c'], out: '#2f7f86', wood: '#e8c898', area: '#e2734a',
    mural(g, w, h) {
      each(w, 512, (x) => {
        poly(g, '#5c6484', [[x - 40, h], [x + 150, 74], [x + 210, 74], [x + 400, h]]); poly(g, '#ff7a2e', [[x + 150, 74], [x + 210, 74], [x + 204, 120], [x + 218, 180], [x + 196, 160], [x + 186, 210], [x + 172, 130], [x + 158, 150]]);
        for (const [q, y, r] of [[180, 48, 22], [206, 30, 26], [240, 22, 20]]) disc(g, '#c8d0e4', x + q, y, r);
        for (const [q, c] of [[404, '#d8362e'], [456, '#f0ede4']]) { box(g, c, x + q, 206, 40, 50); poly(g, '#5fae4a', [[x + q - 6, 206], [x + q + 20, 180], [x + q + 46, 206]]); box(g, '#ffe28a', x + q + 13, 220, 14, 16); }
      });
    } },
  egypt: { hello: 'AHLAN!', light: { sky: '#fff6e4', sun: '#ffe4b4' }, wall: '#e8c98c', side: '#dfbd7c', band: '#1f8a9c', steps: ['#7c6040', '#6c5236'], out: '#c9964a', wood: '#f0d3a0', area: '#d9693c',
    mural(g, w, h) {
      disc(g, '#fff0b0', 120, 80, 44); for (const [x, s] of [[330, 190], [560, 140], [760, 100]]) { poly(g, '#cf9d52', [[x - s, h], [x, h - s * 1.1], [x, h]]); poly(g, '#b07f3a', [[x, h], [x, h - s * 1.1], [x + s, h]]); }
      box(g, '#c08d45', 0, 236, w, 20); for (const x of [60, 930]) tree(g, '#7a4a28', '#3f8a4a', x, 244, 1.4);
    } },
  norway: { roof: 'timber', hello: 'HEI!', light: { sky: '#eef4ff', ground: '#a9a3ac', sun: '#eaf2ff' }, wall: '#2f4a7a', side: '#2a4370', band: '#7fe0c0', steps: ['#46618f', '#3c5580'], out: '#3f7fae', wood: '#ead2ae', area: '#e07a5a',
    mural(g, w, h) {
      g.lineCap = 'round'; for (const [c, y] of [['#4fd0a0', 40], ['#7fe0c0', 60], ['#8a7fe0', 82]]) { g.globalAlpha = 0.6; g.strokeStyle = c; g.lineWidth = 16; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * Math.PI * 4) * 20); g.stroke(); } g.globalAlpha = 1;
      each(w, 256, (x, i) => { const t = 90 + (i % 2) * 34; poly(g, '#6f8fc0', [[x - 20, h], [x + 128, t], [x + 276, h]]); poly(g, '#ffffff', [[x + 92, t + 38], [x + 128, t], [x + 164, t + 38], [x + 142, t + 30], [x + 126, t + 46], [x + 110, t + 30]]); }); waves(g, '#24507f', w, 230, h);
    } },
  france: { roof: 'pyramid', hello: 'BONJOUR!', light: { sky: '#fbf8ff' }, wall: '#8f7fc4', side: '#8373b8', band: '#ffd23f', steps: ['#46396f', '#3c3060'], out: '#6a55ab', wood: '#ecc794', area: '#e2734a',
    mural(g, w, h) {
      const c = '#4f3f8a'; for (const x of [260, 772]) { poly(g, c, [[x - 5, 14], [x + 5, 14], [x + 14, 110], [x + 26, 178], [x + 62, h], [x + 32, h], [x + 14, 206], [x - 14, 206], [x - 32, h], [x - 62, h], [x - 26, 178], [x - 14, 110]]); box(g, c, x - 24, 108, 48, 9); box(g, c, x - 36, 174, 72, 10); }
      each(w, 128, (x, i) => { if (i % 4 === 1 || i % 4 === 2) { if (i % 4 === 2) return; } box(g, '#a999d8', x + 74, 176, 44, 80); poly(g, '#6d5cab', [[x + 68, 176], [x + 80, 150], [x + 112, 150], [x + 124, 176]]); box(g, '#ffe9a8', x + 88, 196, 14, 24); });
    } },
  denmark: { roof: 'ship', hello: 'HEJ!', light: { sky: '#fffaf6', sun: '#ffeed6' }, wall: '#c23a46', side: '#b4323e', band: '#ffffff', steps: ['#5c2832', '#4e212a'], out: '#a52a38', wood: '#efcf9f', area: '#e08a4a',
    mural(g, w, h) {
      each(w, 128, (x, i) => { const t = [70, 96, 58, 84][i % 4], c = ['#ffd98a', '#f4f1e8', '#8fc4e0', '#f0a070'][i % 4]; box(g, c, x + 8, h - t - 40, 112, t + 40); poly(g, '#7a1f2a', [[x + 2, h - t - 40], [x + 64, h - t - 84], [x + 126, h - t - 40]]); for (const q of [30, 78]) box(g, '#5a3a4a', x + q, h - t - 20, 18, 26); });
      waves(g, '#2f66a8', w, 222, h); ship(g, 330, 232, '#5d3a26', '#ffffff'); ship(g, 850, 232, '#5d3a26', '#ffffff');
    } },
};
