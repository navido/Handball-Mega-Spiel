// Walls and roof of a closed hall, seen from the inside. Each kind of roof has its own beams, pillars and lamps.
import * as THREE from 'three';
import { Builder, canvasTexture } from './geo.js';
import { dimmed, walled } from './paint.js';
import { MIRROR } from './post.js';
import { beam, field, loft, post } from './shapes.js';

const X = 34, Z = 24, H = 13; // inner side of the far wall, of the side walls, height
const PI = Math.PI;

// b = lit beams, l = lamps
const ROOFS = {
  // white trusses and brick pillars
  steel(b, l) {
    for (let x = -30; x <= 30; x += 7.5) {
      b.box(0.35, 0.35, 48, { color: '#dfe6ee', at: [x, 12.6, 0] }); b.box(0.35, 0.35, 48, { color: '#dfe6ee', at: [x, 11, 0] });
      for (let z = -24; z < 24; z += 4) beam(b, [x, z % 8 ? 11 : 12.6, z], [x, z % 8 ? 12.6 : 11, z + 4], 0.18, '#c5d0dc');
      for (const z of [-9, -3, 3, 9]) l.box(3, 0.12, 0.7, { color: '#fffbe8', at: [x + 3.7, 11.85, z] });
    }
    pillars(b, '#b4553c', 1.3);
  },
  // red pillars, dark beams, paper lanterns
  pagoda(b, l) {
    for (let x = -30; x <= 30; x += 6) b.box(0.6, 0.7, 48, { color: '#8c2a30', at: [x, 12.4, 0] });
    for (let z = -20; z <= 20; z += 8) b.box(80, 0.5, 0.5, { color: '#5d3a34', at: [0, 11.8, z] });
    for (let x = -27; x <= 27; x += 9) for (const z of [-16, -5.5, 5.5, 16]) lantern(l, x, 10.6, z, z % 2 ? '#fff1cc' : '#ff9a7a');
    for (let z = -20; z <= 20; z += 5) lantern(l, X - 2.4, 6.3, z, '#ff8f70');
    pillars(b, '#c22c36', 0.9); b.box(0.9, 0.7, 48, { color: '#c22c36', at: [X - 0.6, 7.7, 0] });
  },
  // white arches, golden domes and coloured lamps
  palace(b, l) {
    for (let x = -27; x <= 30; x += 9.5) {
      const n = 12, q = (k) => [x, 9.2 + Math.sin(k / n * PI) * 3.3, -Math.cos(k / n * PI) * 23.4];
      for (let i = 0; i < n; i++) beam(b, q(i), q(i + 1), 0.8, i % 2 ? '#fff4e4' : '#ffd9c4');
      for (const z of [-15, -5, 5, 15]) { b.box(0.08, 1.6, 0.08, { color: '#a8742a', at: [x, 11.7, z] }); l.ball(0.62, { color: z % 3 ? '#ffd98a' : '#ff9ac0', at: [x, 10.5, z], scale: [1, 1.25, 1] }, 9, 6); }
    }
    for (let z = -20; z <= 20; z += 10) b.box(0.5, 0.8, 9, { color: '#ffc23a', at: [X - 0.8, 7.9, z] });
    pillars(b, '#fff4e4', 1.1);
  },
  // black columns of basalt, ribs of wood and lamps like embers
  turf(b, l) {
    for (let x = -30; x <= 33; x += 7) for (const s of [-1, 1]) { beam(b, [x, 9, s * 24], [x, 12.7, s * 9], 0.7, '#c08a58'); beam(b, [x, 12.6, s * 9], [x, 12.6, 0], 0.68, '#a87446'); }
    for (const z of [-9, 9]) b.box(80, 0.45, 0.45, { color: '#8a5a3a', at: [0, 12.2, z] });
    for (let x = -26.5; x <= 30; x += 7) for (const z of [-13, -4.5, 4.5, 13]) l.box(2.6, 0.2, 0.5, { color: z % 9 ? '#ffb27a' : '#ffe8c4', at: [x, 11, z] });
    for (let z = -21; z <= 21; z += 2.1) post(b, X - 0.7, 0, z, 0.95, 5 + 2.2 * Math.abs(Math.sin(z * 1.7)), '#2c3040', 0.95, 6);
    pillars(b, '#2c3040', 1.2);
  },
  // tree trunks and a roof of glass: the northern lights shine in
  timber(b, l) {
    for (let x = -30; x <= 33; x += 7) for (const s of [-1, 1]) { beam(b, [x, 9, s * 24], [x, 19, 0], 0.8, '#a06a42'); beam(b, [x, 6, s * 24], [x, 11.7, s * 17], 0.5, '#8a5a3a'); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) beam(b, [-40, 9 + i * 3.3, s * (24 - i * 8)], [X, 9 + i * 3.3, s * (24 - i * 8)], 0.45, '#7a4c30');
    for (let x = -26; x <= 30; x += 7) for (const z of [-10, 10]) l.box(1, 1.3, 1, { color: '#ffd98a', at: [x, 10.6, z] });
    pillars(b, '#a06a42', 1);
  },
  // white bars that run together to the top of the pyramid
  pyramid(b, l) {
    const top = [0, 34, 0];
    for (let z = -24; z <= 24; z += 6) for (const x of [-40, X]) beam(b, [x, H - 0.4, z], [x * 0.25, 28, z * 0.25], 0.28, '#ffffff');
    for (let x = -34; x <= X; x += 6.8) for (const z of [-Z, Z]) beam(b, [x, H - 0.4, z], [x * 0.25, 28, z * 0.25], 0.28, '#ffffff');
    for (const f of [0.8, 0.6, 0.4]) loft(b, [[H + (1 - f) * 20, X * f, Z * f], [H + 0.4 + (1 - f) * 20, X * f, Z * f]], { e: 0, seg: 8, color: '#ffffff' });
    for (const s of [-1, 1]) for (const q of [-1, 1]) beam(b, [s * X, H, q * Z], top, 0.5, '#ffffff');
    for (let x = -26; x <= 28; x += 9) for (const z of [-20, 20]) l.box(4, 0.25, 0.4, { color: '#fffbe8', at: [x, 11.4, z] });
    pillars(b, '#f4f1fa', 0.7);
  },
  // ribs of a ship and shields on the wall
  ship(b, l) {
    for (let x = -32; x <= 33; x += 6.5) for (let i = 0; i < 8; i++) { const q = (k) => [x, 4 + Math.sin(k / 8 * PI) * 8.6, -Math.cos(k / 8 * PI) * 23.6]; beam(b, q(i), q(i + 1), 0.75, '#8a5230'); }
    b.box(80, 0.9, 1.2, { color: '#5a3420', at: [0, 12.7, 0] });
    for (let x = -28.7; x <= 30; x += 6.5) for (const z of [-7, 7]) { l.box(0.9, 0.9, 0.9, { color: '#ffd98a', at: [x, 10.6, z] }); b.box(0.12, 1.4, 0.12, { color: '#3a2a24', at: [x, 11.6, z] }); }
    const paint = ['#ffffff', '#ffd23f', '#2f66a8', '#e8584a'];
    for (let i = 0; i < 9; i++) { const z = -20 + i * 5; b.add(new THREE.CylinderGeometry(1.35, 1.35, 0.3, 16), { color: paint[i % 4], at: [X - 0.7, 6, z], rot: [0, 0, PI / 2] }); b.ball(0.45, { color: '#e8b83a', at: [X - 0.9, 6, z] }, 8, 6); }
  },
};
function lantern(l, x, y, z, color) { l.ball(0.8, { color, at: [x, y, z], scale: [1, 1.15, 1] }, 9, 6); l.box(0.5, 0.25, 0.5, { color: '#3a2a34', at: [x, y + 0.95, z] }); }
function pillars(b, color, w) {
  for (let z = -20; z <= 20; z += 8) b.box(w, H, w, { color, at: [X - 0.4, H / 2, z] });
  for (let x = -20; x <= 30; x += 10) for (const s of [-1, 1]) b.box(w, H, w, { color, at: [x, H / 2, s * (Z - 0.4)] });
}

export function buildRoom(parent, look, glass) {
  const all = new THREE.Group(), roof = new THREE.Group(); parent.add(all); all.add(roof);
  const lit = walled(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const add = (group, b, material, order = 0) => { const m = new THREE.Mesh(b.build(), material); m.frustumCulled = false; m.renderOrder = order; m.layers.enable(MIRROR); group.add(m); };
  const under = new Builder(); field(under, -48, -30, 40, 30, '#3a4a66');
  add(all, under, new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false }), -11);
  const walls = new Builder();
  walls.box(0.4, H, 60, { color: look.wall, at: [X, H / 2, 0] }); walls.box(0.45, 1.2, 60, { color: look.band, at: [X - 0.05, 7.2, 0] });
  for (const s of [-1, 1]) { walls.box(90, H, 0.4, { color: look.side, at: [0, H / 2, s * Z] }); walls.box(90, 1.2, 0.45, { color: look.band, at: [0, 7.2, s * (Z - 0.05)] }); }
  add(all, walls, lit);
  // pictures of the country on the three walls, above the band
  const mural = canvasTexture(1024, 256, (g, w, h) => { g.fillStyle = look.wall; g.fillRect(0, 0, w, h); look.mural(g, w, h); });
  mural.wrapS = THREE.RepeatWrapping;
  const picture = dimmed(new THREE.MeshBasicMaterial({ map: mural }), 0.66, 0.85); // calm, the court is the stage
  for (const [x, z, turn, width] of [[X - 0.3, 0, -PI / 2, 48], [10, -Z + 0.3, 0, 48], [10, Z - 0.3, PI, 48]]) {
    const geometry = new THREE.PlaneGeometry(width, 5.9), uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * width / 23.6);
    const m = new THREE.Mesh(geometry, picture); m.position.set(x, 10.75, z); m.rotation.y = turn; m.layers.enable(MIRROR); all.add(m);
  }
  // hidden when the camera is higher, which happens on an iPad
  const beams = new Builder(), lamps = new Builder();
  if (!glass) beams.box(90, 0.3, 50, { color: { palace: '#e8a8b0', turf: '#4a3a3a', pagoda: '#6b4a50', ship: '#6b4028' }[look.roof] || '#3b4d70', at: [0, H, 0] });
  ROOFS[look.roof](beams, lamps);
  add(roof, beams, lit); add(roof, lamps, dimmed(new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { all, roof };
}
