// One player = one skinned mesh = one draw call. Bind pose: standing, arms down, looking to +z.
import * as THREE from 'three';
import { Builder, canvasTexture, smooth } from './geo.js';
import { drawCrest } from '../shared/crest.js';

export const B = { root: 0, torso: 1, head: 2, armR: 3, foreR: 4, armL: 5, foreL: 6, legR: 7, shinR: 8, legL: 9, shinL: 10, tail: 11 };
export const HIP = 0.78, KNEE = 0.41, ANKLE = 0.06, LEG = HIP - KNEE;
const SHOULDER = 1.2, ELBOW = 0.96, SX = 0.225, HX = 0.095, NECK = 1.27, HEAD = 1.5;
export const FIGURE_SCALE = 1.08;
const ADULT = 1.1; // referees are a little taller
export const HAND = new THREE.Vector3(0, -0.33, 0.05); // ball position relative to the forearm bone

// Shirts of all 14 players share one texture. Cell 14 is for the referees, cell 15 is white for everything else.
const COLS = 4, CW = 512, CH = 256;
const WHITE = [3.5 / 4, 0.5 / 4];
const cellUv = (i) => {
  const c = i % COLS, r = Math.floor(i / COLS), e = 2 / (CW * COLS), f = 2 / (CH * 4);
  return [c / 4 + e, 1 - (r + 1) / 4 + f, (c + 1) / 4 - e, 1 - r / 4 - f];
};

// Paints the second colour. Front = left half of the cell, back = right half, side seams at 0, 0.5 and 1.
function paintPattern(g, pattern, x, y) {
  const side = CW / 2;
  if (pattern === 'stripes') for (let i = 0; i < 10; i++) g.fillRect(x + (i + 0.25) * CW / 10, y, CW / 20, CH);
  else if (pattern === 'hoops') for (let i = 0; i < 4; i++) g.fillRect(x, y + (i + 0.5) * CH / 4, CW, CH / 8);
  else if (pattern === 'half') for (const s of [0, 1]) g.fillRect(x + (s + 0.5) * side, y, side / 2, CH);
  else if (pattern === 'sash') {
    for (const s of [0, 1]) {
      const a = x + s * side + 30, b = x + (s + 1) * side - 30;
      g.beginPath(); g.moveTo(a, y + 20); g.lineTo(a + 70, y + 20); g.lineTo(b, y + CH); g.lineTo(b - 70, y + CH); g.fill();
    }
  } else if (pattern === 'dots' || pattern === 'stars') {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
      const cx = x + (i + (r % 2 ? 0.75 : 0.25)) * CW / 8, cy = y + (r + 0.45) * CH / 4;
      g.beginPath();
      if (pattern === 'dots') g.arc(cx, cy, 12, 0, 7);
      else for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5 - Math.PI / 2, s = q % 2 ? 8 : 19; g.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); }
      g.fill();
    }
  } else if (pattern === 'checks') {
    for (let r = 0; r < 5; r++) for (let i = r % 2; i < 16; i += 2) g.fillRect(x + i * CW / 16, y + r * CH / 5, CW / 16, CH / 5);
  } else if (pattern === 'zigzag') {
    g.strokeStyle = g.fillStyle; g.lineWidth = 15; g.lineJoin = 'miter';
    for (const v of [0.2, 0.5, 0.8]) { g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(x + i * CW / 16, y + v * CH + (i % 2 ? -14 : 14)); g.stroke(); }
  } else for (const u of [0, 0.5, 1]) g.fillRect(x + u * CW - 12, y, 24, CH);
}

// Folds that fall from the shoulders, side seams and the seam of the hem. Below the number, so it stays easy to read.
function stitch(g, x, y) {
  g.save(); g.lineCap = 'round';
  for (const [u, lean, w] of [[0.06, 10, 15], [0.13, -14, 11], [0.38, 16, 11], [0.45, -8, 15], [0.56, 10, 15], [0.63, -16, 11], [0.87, 14, 11], [0.95, -10, 15]]) {
    for (const [shift, ink] of [[0, 'rgba(10,16,40,.13)'], [w * 0.8, 'rgba(255,255,255,.13)']]) {
      const px = x + u * CW + shift;
      g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(px, y + CH * 0.46); g.quadraticCurveTo(px + lean, y + CH * 0.72, px - lean * 0.4, y + CH - 22); g.stroke();
    }
  }
  g.strokeStyle = 'rgba(10,16,40,.3)'; g.lineWidth = 3;
  for (const u of [0.004, 0.5, 0.996]) { g.beginPath(); g.moveTo(x + u * CW, y); g.lineTo(x + u * CW, y + CH); g.stroke(); }
  g.setLineDash([9, 7]); g.beginPath(); g.moveTo(x, y + CH - 21); g.lineTo(x + CW, y + CH - 21); g.stroke();
  g.restore();
}

export function makeShirtTexture(list) {
  return canvasTexture(CW * COLS, CH * 4, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, CW * COLS, CH * 4);
    list.forEach((o, i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
      g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip();
      g.fillStyle = o.shirt; g.fillRect(x, y, CW, CH);
      g.fillStyle = o.accent;
      paintPattern(g, o.pattern, x, y);
      g.fillRect(x, y + CH - 16, CW, 16); // hem
      stitch(g, x, y);
      g.font = '900 176px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const [u, k, v] of [[0.75, 1, 0.52], [0.25, 0.68, 0.64]]) {
        g.save(); g.translate(x + u * CW, y + CH * v); g.scale(k * 0.8, k);
        g.lineWidth = 24; g.strokeStyle = o.numberEdge; g.strokeText(String(o.nr), 0, 0);
        g.fillStyle = o.number; g.fillText(String(o.nr), 0, 0); g.restore();
      }
      if (o.crest) drawCrest(g, o.crest, x + CW * 0.355, y + CH * 0.25, 58); // on the heart
      g.restore();
    });
  });
}

const joint = (upper, lower, y, r = 0.06) => (py) => [upper, lower, smooth(y + r, y - r, py)];

function hair(b, style, color) {
  const at = (x, y, z) => [x, HEAD + y, z];
  const bone = B.head;
  const cap = (r, arc, tilt, sy = 1.02) => b.add(new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI * arc),
    { color, at: at(0, 0.02, -0.012), rot: [tilt, 0, 0], scale: [1, sy, 1.02], bone });
  if (style === 'curly') {
    cap(0.222, 0.5, -0.5);
    for (let i = 0; i < 22; i++) {
      const f = (i + 0.5) / 22, y = 1 - f * 1.15, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y));
      const z = Math.cos(a) * r;
      if (z > 0.35 && y < 0.5) continue; // keep the face free
      b.ball(0.078, { color, at: at(Math.sin(a) * r * 0.2, 0.035 + y * 0.2, z * 0.2 - 0.02), bone }, 6, 5);
    }
    return;
  }
  cap(0.228, 0.5, -0.45);
  // fringe
  b.ball(0.1, { color, at: at(-0.07, 0.135, 0.135), scale: [1.15, 0.55, 0.62], rot: [0.5, 0, 0.25], bone }, 8, 5);
  b.ball(0.09, { color, at: at(0.08, 0.145, 0.13), scale: [1.05, 0.5, 0.6], rot: [0.5, 0, -0.3], bone }, 8, 5);
  if (style === 'long') {
    b.tube([[HEAD + 0.06, 0.222, 0.2, 0, -0.03], [HEAD - 0.1, 0.235, 0.17, 0, -0.075], [HEAD - 0.19, 0.222, 0.13, 0, -0.105],
      [HEAD - 0.26, 0.18, 0.09, 0, -0.12], [HEAD - 0.29, 0.05, 0.03, 0, -0.12]],
    { color, seg: 10, bone: (y) => [B.head, B.tail, smooth(HEAD - 0.08, HEAD - 0.27, y) * 0.8] });
  } else if (style === 'ponytail') {
    b.ball(0.05, { color: '#ffffff', at: at(0, 0.1, -0.225), bone }, 8, 5);
    b.tube([[HEAD + 0.16, 0.02, 0.02, 0, -0.25], [HEAD + 0.13, 0.07, 0.06, 0, -0.28], [HEAD + 0.02, 0.085, 0.07, 0, -0.32],
      [HEAD - 0.14, 0.07, 0.06, 0, -0.32], [HEAD - 0.29, 0.012, 0.012, 0, -0.3]], { color, seg: 7, bone: B.tail });
  } else if (style === 'bun') {
    b.ball(0.055, { color: '#ffffff', at: at(0, 0.215, -0.07), scale: [1, 0.6, 1], bone }, 8, 5);
    b.ball(0.1, { color, at: at(0, 0.295, -0.08), scale: [1, 0.88, 1], bone }, 9, 7);
  } else { // short: a tuft on top
    b.ball(0.09, { color, at: at(0.02, 0.2, 0.05), scale: [1.3, 0.5, 1], rot: [0.2, 0, -0.2], bone }, 8, 5);
  }
}

// Painted shade in the bind pose: below the chin, under the arms, between the legs and below every hem.
function shade(x, y, z, nx, ny) {
  const near = (at, r) => 1 - smooth(0, r, Math.abs(y - at));
  let k = 1 - 0.16 * Math.max(0, -ny);
  if (y > 1.36) return k; // the head stays bright, faces must be easy to read
  const ax = Math.abs(x), arm = ax > 0.215 && y > 0.68;
  if (ax < 0.09 && y > 1.24) k *= 0.72; // neck
  if (!arm && y > 0.85 && y < 1.2) k *= 1 - 0.24 * smooth(0.12, 0.2, ax); // sides of the shirt
  if (arm && nx * x < 0) k *= 0.84; // inside of the arms
  if (arm) k *= 1 - 0.22 * near(1.03, 0.05);
  if (!arm && y < 0.86) k *= 1 - 0.24 * near(0.79, 0.07);
  if (y < 0.74) { if (nx * x < 0) k *= 0.84; k *= 1 - 0.2 * near(0.49, 0.06); }
  return k;
}

// kit: shirt, shorts, accent, socks, keeper (bool), cell, referee (bool)
export function makeFigure(look, kit, material) {
  const skin = look.skin || '#e0a679';
  const b = new Builder({ skinned: true, uv: WHITE, gloss: true }), balls = [];
  b.ball = (...o) => { const from = b.i.length; Builder.prototype.ball.apply(b, o); balls.push([from, b.i.length]); return b; };

  // legs
  for (const [s, up, low] of [[-1, B.legR, B.shinR], [1, B.legL, B.shinL]]) {
    const x = s * HX, w = joint(up, low, KNEE);
    const T = (rows, color) => b.tube(rows.map(([y, r, z = 0]) => [y, r, r * 1.08, x, z]), { color, seg: 8, bone: w });
    if (kit.keeper) T([[HIP + 0.02, 0.1], [0.62, 0.1], [0.48, 0.082], [KNEE, 0.076], [0.3, 0.074], [0.11, 0.066], [0.1, 0.03]], kit.shorts);
    else {
      T([[HIP + 0.02, 0.1], [0.66, 0.112], [0.53, 0.118], [0.532, 0.06]], kit.shorts);
      T([[0.58, 0.078], [0.48, 0.07], [KNEE, 0.065], [0.33, 0.064], [0.27, 0.064]], skin);
      T([[0.3, 0.03], [0.298, 0.076], [0.262, 0.076]], kit.accent);
      T([[0.262, 0.073], [0.2, 0.072], [0.12, 0.055], [0.06, 0.05]], kit.socks);
    }
    b.shiny = 0.7;
    b.ball(0.08, { color: kit.shoes, at: [x, 0.055, 0.045], scale: [0.82, 0.68, 1.65], bone: low }, 8, 6);
    b.shiny = 0;
    // rounded sole, a little wider than the shoe
    b.ball(0.08, { color: '#f2f4f8', at: [x, 0.02, 0.045], scale: [0.88, 0.25, 1.72], bone: low }, 10, 4);
  }

  // trunk
  b.tube([[0.86, 0.17, 0.115], [0.78, 0.2, 0.135], [0.7, 0.19, 0.13], [0.65, 0.07, 0.06]], { color: kit.shorts, seg: 12, bone: (y) => [B.torso, B.root, smooth(0.86, 0.76, y)] });
  b.tube([[1.262, 0.09, 0.075], [1.235, 0.165, 0.105], [1.17, 0.212, 0.13], [1.05, 0.208, 0.135], [0.92, 0.196, 0.13], [0.81, 0.206, 0.138], [0.812, 0.12, 0.08]],
    { color: '#ffffff', seg: 16, uvCell: cellUv(kit.cell), bone: B.torso });
  b.tube([[1.285, 0.06, 0.06], [1.283, 0.085, 0.08], [1.245, 0.1, 0.085]], { color: kit.accent, seg: 10, bone: B.torso });
  b.tube([[1.36, 0.062, 0.062], [1.25, 0.066, 0.066]], { color: skin, seg: 8, bone: B.torso });

  // arms
  for (const [s, up, low] of [[-1, B.armR, B.foreR], [1, B.armL, B.foreL]]) {
    const x = s * SX, w = joint(up, low, ELBOW, 0.05);
    const T = (rows, color) => b.tube(rows.map(([y, r]) => [y, r, r, x + s * 0.012, 0]), { color, seg: 7, bone: w });
    if (kit.keeper) T([[1.255, 0.02], [1.24, 0.055], [1.19, 0.075], [1.05, 0.066], [ELBOW, 0.06], [0.76, 0.05], [0.755, 0.02]], kit.shirt);
    else {
      T([[1.255, 0.02], [1.24, 0.055], [1.19, 0.075], [1.09, 0.077], [1.06, 0.078]], kit.shirt);
      T([[1.06, 0.081], [1.035, 0.081], [1.037, 0.04]], kit.accent);
      T([[1.06, 0.05], [ELBOW, 0.047], [0.86, 0.046], [0.74, 0.036]], skin);
    }
    b.ball(0.06, { color: skin, at: [x + s * 0.012, 0.7, 0.005], scale: [0.72, 0.95, 0.95], bone: low }, 7, 5);
    // thumb to the front, fingers as one soft shape
    b.ball(0.024, { color: skin, at: [x - s * 0.012, 0.7, 0.056], scale: [0.85, 1.7, 0.85], rot: [-0.5, 0, 0], bone: low }, 5, 4);
    b.ball(0.044, { color: skin, at: [x + s * 0.006, 0.65, 0.004], scale: [0.58, 1.15, 1.05], bone: low }, 6, 4);
  }

  if (kit.referee) b.box(0.03, 0.035, 0.075, { color: '#ffd23f', at: [-SX, 0.63, 0.05], bone: B.foreR }); // whistle

  // head: large, with a friendly face
  const at = (x, y, z) => [x, HEAD + y, z], bone = B.head;
  b.ball(0.212, { color: skin, at: at(0, 0, 0), scale: [1, 1.03, 0.98], bone }, 16, 11);
  for (const s of [-1, 1]) {
    b.ball(0.045, { color: skin, at: at(s * 0.21, -0.01, 0), scale: [0.55, 1.1, 0.9], bone }, 7, 5);
    b.ball(0.048, { color: '#ffffff', at: at(s * 0.078, 0.015, 0.181), scale: [0.9, 1.15, 0.45], bone }, 9, 6);
    b.ball(0.03, { color: '#1b1a24', at: at(s * 0.074, 0.013, 0.2), scale: [0.9, 1.15, 0.4], bone }, 8, 5);
    b.ball(0.009, { color: '#ffffff', at: at(s * 0.074 + 0.01, 0.028, 0.212), bone }, 5, 4);
    b.box(0.072, 0.014, 0.02, { color: look.hair, at: at(s * 0.08, 0.088, 0.186), rot: [-0.3, s * 0.35, -s * 0.12], bone });
  }
  b.ball(0.024, { color: skin, at: at(0, -0.032, 0.21), bone }, 6, 5);
  b.add(new THREE.TorusGeometry(0.058, 0.0125, 5, 9, Math.PI * 0.8), { color: '#8a2a2a', at: at(0, -0.055, 0.186), rot: [-0.32, 0, Math.PI * 1.1], bone });
  b.shiny = 0.45;
  hair(b, look.hairStyle, look.hair || '#3a2414');
  b.tint(shade);

  const mesh = new THREE.SkinnedMesh(b.dropHidden(balls).build(), material);
  const bones = [];
  const mk = (i, parent, x, y, z) => {
    const o = new THREE.Bone(), p = parent === null ? null : bones[parent];
    o.userData.w = [x, y, z];
    if (p) { const q = p.userData.w; o.position.set(x - q[0], y - q[1], z - q[2]); p.add(o); } else { o.position.set(x, y, z); mesh.add(o); }
    bones[i] = o;
  };
  mk(B.root, null, 0, HIP, 0);
  mk(B.torso, B.root, 0, HIP + 0.04, 0);
  mk(B.head, B.torso, 0, NECK, 0);
  mk(B.armR, B.torso, -SX, SHOULDER, 0); mk(B.foreR, B.armR, -SX, ELBOW, 0);
  mk(B.armL, B.torso, SX, SHOULDER, 0); mk(B.foreL, B.armL, SX, ELBOW, 0);
  mk(B.legR, B.root, -HX, HIP, 0); mk(B.shinR, B.legR, -HX, KNEE, 0);
  mk(B.legL, B.root, HX, HIP, 0); mk(B.shinL, B.legL, HX, KNEE, 0);
  mk(B.tail, B.head, 0, HEAD + 0.1, -0.22);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.scale.setScalar(FIGURE_SCALE * (kit.referee ? ADULT : 1));
  // Nobody is drawn outside the picture, for example the players who wait in the middle during a seven-metre throw. The ball has room for every pose, also for a long dive
  mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6);
  mesh.castShadow = true;
  return { mesh, bones };
}
