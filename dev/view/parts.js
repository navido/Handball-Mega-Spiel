// Samples of the larger parts in src/view/kit/parts.js: [name, (builder, air) => build it, side of the camera?].
//   node scripts/stadium-preview.mjs --parts     prints a sheet with all of them
// The test builds every sample too, so a new part needs a line here.
import { arcade, arcOf, blob, bridge, cutOf, dome, extrude, fall, fountain, gabled, lattice, nave, onWall, put, rampart, ringOf, sails, ship, sidesOf, smoke, starOf, temple, tower, tube, wheel, windows } from '../../src/view/kit/parts.js';

export const PARTS = [
  ['blob: soft bodies', (b) => { blob(b, [0, 5, 0], [6, 5, 8], '#e3b778', { e: 2.4 }); blob(b, [0, 9, 9], 4, '#e3b778'); blob(b, [0, 8, 12.5], [2.2, 1.6, 2], '#fff0d2'); for (const s of [-1, 1]) blob(b, [s * 3.6, 10, 8], [1, 3.4, 2], '#6e412a', { rot: [0, 0, s * 0.3], seg: 10, rows: 8 }); blob(b, [18, 2, 0], [6, 2, 6], '#c8402f', { e: 3.5, seg: 14, rows: 8 }); blob(b, [34, 6, 0], [5, 6, 5], '#8fbf4a', { taper: 0.4 }); }],
  ['tube: horn, tail, pencil', (b) => { tube(b, arcOf([0, 0, 0], [12, 6, 0], 8, 10), 1.8, '#fff0d2', { top: 0.3 }); tube(b, [[18, 0, 0], [18, 8, 0], [22, 12, 0], [27, 12, 0]], 1, '#3a8c6e', { seg: 12 }); tube(b, [[34, 16, 0], [31, 3, 0]], 1.4, '#e02f3c', { seg: 6, tip: 3, point: '#f0cf98' }); }],
  ['put with rot', (b) => { for (const k of [0, 1, 2]) put(b, { at: [k * 9, 4, 0], turn: 0.5, rot: [0, 0, -0.4 * k] }, (q) => { q.box(3, 8, 3, { color: '#e0313d' }); blob(q, [0, 5, 0], 2, '#ffffff', { seg: 10, rows: 6 }); }); }],
  ['cutOf, sidesOf', (b) => { const plan = cutOf(-20, 20, 14, 8); extrude(b, plan, { axis: 'y', from: 0, to: 10, color: '#6fae54', edge: '#b09c78' }); for (const wall of sidesOf(plan)) arcade(b, wall, { n: 4, h: 9 }); }],
  ['starOf', (b) => { extrude(b, starOf(5, 5), { color: '#ffc23a' }); extrude(b, starOf(8, 16, 11), { axis: 'y', from: -12, to: -8, color: '#8fbf68', edge: '#b4553c' }); }],
  ['fall, fountain', (b) => { onWall(b, [[-6, 0], [6, 0]], (q) => fall(q, 0, 12, 0, 9, 0.1, 0.6)); fountain(b, 14, 0, 0, 10, 4); }],
  ['rampart', (b) => rampart(b, ringOf(7, { rx: 20, rz: 15 }), { h: 8 })],
  ['rampart with roofs', (b) => rampart(b, [[18, 12], [-18, 12], [-18, -12], [18, -12]], { h: 7, r: 3.4, tall: 1.8, roof: '#a3483c' })],
  ['temple', (b) => temple(b, { w: 30, d: 44, n: 8, m: 13 })],
  ['temple, only the front', (b) => temple(b, { w: 24, d: 8, h: 11, n: 6, roof: '#8a9aa8' })],
  ['nave', (b) => { nave(b, { l: 36 }); put(b, { at: [18, 0, -24], turn: Math.PI / 2 }, (q) => nave(q, { l: 36, n: 6 })); }],
  ['towers of a cathedral', (b) => { for (const x of [-7, 7]) tower(b, { at: [x, 0], parts: [[16, 4, '#d9c6a0'], [1, 4.4, '#b9a47c'], [12, 3.6, '#d9c6a0']], roof: { h: 20, color: '#8a9a88' } }); }],
  ['arcade, windows: pointed', (b) => { arcade(b, [[-12, 0], [12, 0]], { n: 3, h: 12, point: true, pane: [b, '#2f4f86'] }); windows(b, [[14, 0], [26, 0]], { n: 3, y: 1, w: 2.2, h: 9, round: 'point', color: '#2f4f86' }); }],
  ['tower with a light', (b) => tower(b, { at: [0, 0], seg: 14, parts: [[6, 3.6, '#ffffff', 3.3], [6, 3.3, '#d8342f', 3], [6, 3, '#ffffff', 2.7], [6, 2.7, '#d8342f', 2.4]], roof: { kind: 'lamp', h: 6, color: '#d8342f', tip: '#ffe27a' } })],
  ['sails of a windmill', (b) => { tower(b, { at: [0, 0], seg: 8, parts: [[16, 6, '#f0e6d2', 4]] }); dome(b, { at: [0, 16, 0], r: 4.3, h: 4, color: '#6b4630' }); put(b, { at: [0, 17, 5] }, (q) => sails(q, { r: 12 })); }],
  ['sails as a propeller', (b) => sails(b, { r: 4, n: 3, w: 0.7, bars: 0, color: '#4a5260', spar: '#c9ccd2' })],
  ['wheel on a lattice', (b) => { lattice(b, { at: [0, 0], h: 26, w: 6, top: 2 }); for (const x of [-3.4, 3.4]) put(b, { at: [x, 28, 0], turn: 0.3 }, (q) => wheel(q, { r: 4 })); }],
  ['bridge, fan', (b) => bridge(b, [-60, 0], [60, 0], { at: [0.35], h: 34, top: 0.1 })],
  ['bridge, hang', (b) => bridge(b, [-60, 0], [60, 0], { kind: 'hang', color: '#3f7f6a' })],
  ['ship', (b) => ship(b)],
  ['smoke', (b, air) => { tower(b, { at: [0, 0], seg: 12, parts: [[20, 2, '#b4553c', 1.3], [1, 1.6, '#8f4a3c']] }); smoke(air, 0, 21, 0); }],
  ['gabled, half-timbered', (b) => gabled(b, { beams: '#6b4630', floors: 3, h: 9 })],
  ['gabled, with steps', (b) => gabled(b, { gable: 'step', wall: '#b4553c', floors: 3, h: 10, panes: '#f4efe4' })],
];
