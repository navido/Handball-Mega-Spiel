// The film: eleven cuts, 900 pictures, 120 beats per minute (one beat = 15 pictures). Based on the shots of the storyboard.
// t = real seconds in the cut, s = clock(t) = time of the scene: slower in slow motion, still after `freeze`, when the picture becomes a sticker.
import * as THREE from 'three';
import { SHOTS, ease, hop, scene } from './shots.js';
import { word } from './text.js';
import { mark } from '../../src/view/paint.js';
import { B, HAND } from '../../src/view/figure.js';

const E = Math.PI / 2, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), clamp = (v) => Math.min(1, Math.max(0, v));
const spring = (t, fast = 13, hard = 7) => (t <= 0 ? 0 : 1 - Math.exp(-hard * t) * Math.cos(fast * t));
const kick = (t, fast = 30, hard = 9) => (t < 0 ? 0 : Math.exp(-hard * t) * Math.cos(fast * t)); // a blow that rings out
const between = (a, b, k) => ({ ...a, ...b, cam: mix3(a.cam, b.cam, k), look: mix3(a.look, b.look, k), focus: mix3(a.focus || a.look, b.focus || b.look, k), fov: mix(a.fov, b.fov, k), roll: mix(a.roll || 0, b.roll || 0, k), aperture: mix(a.aperture, b.aperture, k) });
const FACE = '#fff6e6', FIRE = '#ff6a10', SUN = '#ffd23f';

// Stands a word up in the picture of a camera: u, v = place (-1..1), far = metres away, wide = part of the picture. It then stays in the world.
function stand(view, text, shot, { u = 0, v = 0, far = 3, wide = 0.8, ...o }) {
  const w = word(text, { ...o, size: 1, turn: 0 }), c = new THREE.PerspectiveCamera(shot.fov, 1080 / 1920); c.position.set(...shot.cam); c.lookAt(...shot.look); if (shot.roll) c.rotateZ(shot.roll); c.updateMatrixWorld();
  const high = Math.tan(shot.fov * Math.PI / 360) * far, broad = high * 1080 / 1920, size = 2 * broad * wide / w.width;
  w.group.scale.setScalar(size); w.group.position.set(u * broad, v * high - size / 2, -far).applyMatrix4(c.matrixWorld); w.group.quaternion.copy(c.quaternion);
  w.size = size; view.scene.add(w.group); return w;
}
const shake = (shot, amount, t) => ({ ...shot, cam: [shot.cam[0], shot.cam[1] + Math.sin(t * 91) * amount, shot.cam[2] + Math.sin(t * 77 + 1) * amount] });
const frozen = (at, run) => (t) => run(Math.min(t, at));
const stuck = (at) => (t) => (t >= at ? 'sticker' : 'night');

export const CUTS = [
  { ...SHOTS.silence, name: 'silence', frames: 75, clock: (t) => 1 + t, steps: (t) => (t > 1.9 ? 1.3 : 0.7),
    fade: (t) => ease(0, 0.8, t),
    camera: (t) => between({ cam: [-2.5, 0.26, 0.42], look: [2, 0.95, -0.1], focus: [0, 0.15, 0], fov: 52, aperture: 0.03 }, { cam: [-0.36, 0.17, 0.02], look: [0.4, 0.16, 0], focus: [-0.1, 0.15, 0], fov: 56, aperture: 0.02 }, 0.4 * ease(0, 2.6, t) + 0.6 * clamp((t - 1.9) / 0.6) ** 3) },

  // The ball fills the picture and becomes the ball in Emir's hand. The lamps go on with the drum. DEIN falls behind him, TEAM comes up in front.
  { ...SHOTS.hero, name: 'hero', frames: 90, freeze: 2, look: stuck(2), clock: frozen(2, (t) => 1 + t), steps: (t) => (t < 0.6 ? 1.3 : 1),
    lamps: (t) => ({ key: 0.06 + 0.16 * ease(0, 0.08, t) + 0.28 * ease(0.5, 0.58, t), dim: 0.05 + 0.07 * ease(0, 0.1, t) + 0.1 * ease(0.5, 0.6, t), beams: 0.25 * ease(0, 0.1, t) + 0.35 * ease(0.5, 0.6, t) }),
    camera(t) {
      const main = { cam: [-1.86 + 0.07 * t, 1.0, -0.3], look: [0, 1.36, -0.06], focus: [-0.2, 1.5, 0], fov: 52, aperture: 0.04 };
      return between({ ...main, cam: [-0.98, 1.05, -0.33], look: [0, 1.0, -0.36], focus: [-0.55, 1.05, -0.34], roll: -0.12 }, main, spring(t, 5, 6.5));
    },
    props(view) {
      const shot = this.camera(1.6), a = stand(view, 'DEIN', shot, { u: 0, v: 0.8, far: 3.1, wide: 0.88, face: FACE, side: FIRE }), b = stand(view, 'TEAM', shot, { u: 0, v: -0.74, far: 1.25, wide: 0.86, face: SUN, side: FIRE });
      return (t) => {
        a.pose((l, i) => { const q = t - 0.75 - i * 0.125; return { on: q > 0, y: 3.2 * Math.max(0, 1 - q / 0.16) ** 1, sy: 1 - 0.38 * kick(q - 0.16, 24, 9) * (q > 0.16), sx: 1 + 0.16 * kick(q - 0.16, 24, 9) * (q > 0.16), rz: (i % 2 ? 0.05 : -0.05), flash: 0.8 * Math.exp(-Math.max(0, q - 0.16) * 16) * (q > 0.16), sweep: (t - 1.5) * 9 - 3 }; });
        b.pose((l, i) => { const q = t - 1.375 - i * 0.07; return { on: q > 0, y: -1.8 * (1 - spring(q, 14, 9)), rx: -1.6 * (1 - spring(q, 12, 8)), sweep: (t - 1.6) * 9 - 3 }; });
      };
    } },

  // A number as high as the towers counts the countries.
  { ...SHOTS.world, name: 'world', frames: 90, clock: (t) => 1 + t, steps: (t) => (t < 1 || t > 2.6 ? 1.2 : 0.8),
    camera(t) {
      const a = { cam: [-190, 120, 96], look: [30, 44, -14], focus: [0, 8, 0], fov: 50, roll: 0.12, aperture: 0.1, near: 1 }, b = { cam: [-96, 45, 13], look: [4, 25, 0], focus: [0, 8, 0], fov: 58, roll: 0, aperture: 0.1, near: 1 }, c = { cam: [-30, 9, 1], look: [10, 1, 0], focus: [0, 0, 0], fov: 64, roll: -0.1, aperture: 0.1, near: 1 };
      const p = between(a, b, 1 - (1 - clamp(t / 1.7)) ** 3), q = { ...p, cam: [p.cam[0] + 2 * t, p.cam[1], p.cam[2] - 1.2 * t] };
      return between(q, c, clamp((t - 2.55) / 0.45) ** 2.6);
    },
    props(view) {
      const shot = this.camera(1.8), n = [...'123456789'].map((c) => stand(view, c, shot, { u: 0.12, v: 0.56, far: 175, wide: c === '1' ? 0.44 : 0.6, face: SUN, side: FIRE, deep: 0.5 })), l = stand(view, 'LÄNDER', shot, { u: 0, v: -0.52, far: 62, wide: 0.92, face: FACE, side: FIRE, deep: 0.5 });
      const size = n[8].size; n.forEach((w) => w.group.scale.setScalar(size));
      return (t) => {
        const k = Math.min(8, Math.floor((t - 0.35) / 0.13)), q = t - 0.35 - k * 0.13, last = k === 8;
        n.forEach((w, i) => w.pose(() => ({ on: i === k, ry: last ? -1.5 * (1 - spring(q, 12, 6)) : mix(-1.1, 1.1, q / 0.13), y: last ? 0.16 * kick(q, 16, 6) : 0, s: last ? 1 + 0.18 * kick(q, 18, 7) : 0.92, flash: last ? 0.9 * Math.exp(-q * 9) : 0, glow: 0.25, sweep: (t - 2) * 4 - 1.4 })));
        l.pose((_, i) => { const z = t - 1.5 - i * 0.055; return { on: z > 0, y: -1.7 * (1 - spring(z, 13, 7)), rz: 0.4 * kick(z, 13, 7) * (i % 2 ? 1 : -1), glow: 0.2, sweep: (t - 2.05) * 11 - 4 }; });
      };
    } },

  // The letters run along behind the player, every one with its own step.
  { ...SHOTS.sprint, name: 'sprint', frames: 60, clock: (t) => 0.12 + t * 0.94, steps: () => 1.35, shutter: 0.62,
    camera(t, s) { const c = SHOTS.sprint.camera(s), k = ease(0, 0.7, t), out = clamp((t - 1.75) / 0.25) ** 2; return shake({ ...c, cam: [c.cam[0] + mix(1.6, 0, k), c.cam[1] - 0.08 * out, c.cam[2] + mix(1.2, 0.05, k) - 0.9 * out], look: [c.look[0], c.look[1] + 0.12, c.look[2] + 0.1], roll: -0.1 + 0.06 * Math.sin(t * 3) - 0.25 * out, fov: 56 }, 0.012, t); },
    props(view) {
      const s0 = this.clock(1), shot = this.camera(1, s0), w = stand(view, 'LAUF!', shot, { u: 0, v: 0.6, far: 5.2, wide: 0.8, face: FACE, side: FIRE, deep: 0.4 }), x0 = w.group.position.x;
      return (t, s) => {
        w.group.position.x = x0 + 7 * (s - s0);
        w.pose((l, i) => {
          const q = t - 0.2 - i * 0.085, step = (t * 3.1 + i * 0.37) % 1, up = Math.sin(step * Math.PI), land = Math.exp(-step * 12) + Math.exp(-(1 - step) * 14), leave = clamp((t - 1.6 - i * 0.035) / 0.24) ** 2;
          return { on: q > 0, x: 5 * (1 - spring(q, 7, 6)) - 5.5 * leave, y: 0.34 * up, rz: 0.13 + 0.14 * Math.cos(step * Math.PI) + 0.5 * leave, ry: 0.35 * (1 - spring(q, 7, 6)), sy: 1 - 0.2 * land, sx: 1 + 0.13 * land };
        });
      };
    } },

  // The ball flies through the word. Every letter turns when it passes.
  { ...SHOTS.pass, name: 'pass', frames: 45, clock: (t) => (t < 0.3 ? 0.6 + t * 0.88 : 0.864 + (t - 0.3) * 0.174), steps: () => 1.2,
    state: (s) => { const base = SHOTS.pass.state(s), q = s - 0.86; if (q < 0) return { ...base, ball: { ...base.ball, owner: 3, mode: 'held' } }; return { ...base, ball: { ...base.ball, x: 3.6 - 15.4 * q, y: 1.6 - 2.6 * q, z: 0.5 - 1.95 * q } }; },
    camera: (t) => { const c = SHOTS.pass.camera(1); return { ...c, cam: [0.55 - 0.16 * t, 1.0, 0.1], look: [4, 1.55, 0.18 + 0.1 * t], focus: [mix(4.2, 2.4, ease(0.3, 1.3, t)), 1.4, 0.3], roll: 0.08 - 0.09 * t, aperture: 0.011 }; },
    props(view) {
      const w = stand(view, 'PASS!', this.camera(0.8), { u: 0, v: 0.64, far: 4.4, wide: 0.86, face: FACE, side: FIRE, deep: 0.4 });
      return (t) => w.pose((l, i) => { const q = t - 0.3 - i * 0.07; return { on: q > 0, s: spring(q, 12, 8), ry: -Math.PI * 2 * (1 - spring(q, 4.5, 5)), z: 2.2 * Math.max(0, 1 - q * 4), y: 0.16 * kick(q - 0.15, 14, 6) * (q > 0.15), flash: 0.7 * Math.exp(-Math.max(0, q) * 12), sweep: (t - 1) * 10 - 3 }; });
    } },

  // The real game on a phone. The words are keys: the finger presses them down as well.
  { ...SHOTS.hero, name: 'game', frames: 90, clock: (t) => 1 + t, steps: (t) => (t < 0.5 || t > 2.75 ? 1.2 : 0.8),
    night: { ...SHOTS.hero.night, dim: 0.2, beams: 0.7, key: 0.62 }, state: () => scene({}, { x: 900 }),
    camera: (t) => ({ cam: [-3.9 + 0.09 * t, 1.42, 0.1 - 0.06 * t], look: [0, 1.5, 0], focus: [0, 1.5, 0], fov: 50, roll: 0, aperture: 0.03 }),
    props(view, _, film) {
      const shot = this.camera(1.4), g = new THREE.Group(), R = 0.13, X = 0.97, Y = 0.455, box = (x, y, r) => { const q = new THREE.Shape(); q.moveTo(-x + r, -y); q.lineTo(x - r, -y); q.absarc(x - r, -y + r, r, -E, 0); q.lineTo(x, y - r); q.absarc(x - r, y - r, r, 0, E); q.lineTo(-x + r, y); q.absarc(-x + r, y - r, r, E, 2 * E); q.lineTo(-x, -y + r); q.absarc(-x + r, -y + r, r, 2 * E, 3 * E); return q; };
      const plain = (color, gloss) => new THREE.ShaderMaterial({ uniforms: { uMark: mark, c: { value: new THREE.Color(color).convertSRGBToLinear() } }, vertexShader: 'varying vec3 vN, vV; void main() { vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: `uniform float uMark; uniform vec3 c; varying vec3 vN, vV; void main() { vec3 n = normalize(vN); float e = 1. - abs(dot(n, normalize(vV))); vec3 o = c * (.5 + .6 * max(n.y, 0.)) + vec3(1., .75, .5) * e * e * ${gloss} * max(n.y * .7 + .4, 0.); gl_FragColor = vec4(o, 1.);\n#include <encodings_fragment>\n gl_FragColor.a = 1. - uMark; }` });
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(box(X, Y, R), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 6, curveSegments: 20 }), plain('#10131f', '1.6')); body.position.z = -0.07; body.castShadow = true;
      const c = document.createElement('canvas'); c.width = 1688; c.height = 780; const d = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.anisotropy = 16;
      const sx = X - 0.035, sy = sx * 390 / 844, sg = new THREE.ShapeGeometry(box(sx, sy, 0.095), 20), P = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / sx / 2 + 0.5, P.getY(i) / sy / 2 + 0.5);
      const screen = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: { uMark: mark, map: { value: tex } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uMark; uniform sampler2D map; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(map, v).rgb, 1. - uMark); }' })); screen.position.z = 0.022;
      for (const m of [body, screen]) { m.layers.enable(1); m.frustumCulled = false; g.add(m); }
      view.scene.add(g); g.position.set(0, 1.5, 0); let shown = -1;
      const a = stand(view, 'DU BIST', shot, { v: 0.5, far: 3.9, wide: 0.86, face: FACE, side: FIRE, deep: 0.45 }), b = stand(view, 'DRAN!', shot, { v: -0.5, far: 3.9, wide: 0.86, face: SUN, side: FIRE, deep: 0.45 });
      const TAP = 0.4, AIM = 1.13, SHOT = 1.87, GOAL = 2.5;
      return (t) => {
        const i = Math.min(film.pictures.length - 1, Math.floor(t * 30 + 1e-3) + 6);
        if (i !== shown && i >= 0) {
          shown = i; d.drawImage(film.pictures[i], 0, 0, 1688, 780); const f = film.touches[i];
          if (f) { const x = f.x * 2, y = f.y * 2; if (f.from) { d.strokeStyle = 'rgba(255,255,255,.55)'; d.lineWidth = 22; d.lineCap = 'round'; d.beginPath(); d.moveTo(f.from[0] * 2, f.from[1] * 2); d.lineTo(x, y); d.stroke(); } d.fillStyle = f.down ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.5)'; d.beginPath(); d.arc(x, y, f.down ? 46 : 58, 0, 7); d.fill(); d.strokeStyle = '#14204a'; d.lineWidth = 8; d.stroke(); }
          tex.needsUpdate = true;
        }
        const k = spring(t + 0.03, 8, 6.5), press = kick(t - TAP, 22, 9) + kick(t - SHOT, 22, 8), out = clamp((t - 2.75) / 0.25) ** 2.5;
        g.position.set(-2.1 * (1 - k) + 0.06 * press - 3.2 * out, 1.5 + 0.02 * Math.sin(t * 2.2), 0); g.rotation.set(0.05 * Math.sin(t * 1.7) - 0.04 * press, -E + 0.13 * Math.sin(t * 1.5 + 0.5) + 1.1 * (1 - k), 1.9 * (1 - k) + 0.3 * out, 'YXZ');
        const keys = (from, at) => (l, n) => { const q = t - from - n * 0.05, p = Math.max(0, kick(t - at - n * 0.018, 20, 9)), up = t - GOAL - n * 0.03, jump = up > 0 && up < 0.4 ? Math.sin(up / 0.4 * Math.PI) * 0.45 : 0; return { on: q > 0, s: spring(q, 14, 8), z: -0.5 * p * (t > at), sy: 1 - 0.3 * p, sx: 1 + 0.1 * p, y: jump, rz: 0.25 * jump * (n % 2 ? 1 : -1), glow: 0.25 + 0.35 * p, sweep: (t - 1.2) * 9 - 4 }; };
        a.pose(keys(0.38, AIM)); b.pose(keys(0.88, SHOT));
      };
    } },

  // The hand meets the ball. The blow throws the letters out.
  { ...SHOTS.save, name: 'save', frames: 75, freeze: 1.5, look: stuck(1.5), clock: frozen(1.5, (t) => 0.5 + 0.5 * (1 - (1 - t / 1.5) ** 2.1)), steps: (t) => (t < 0.8 ? 1.3 : 1),
    state: (s) => { const b = SHOTS.save.state(s), k = clamp((1 - s) / 0.4); b.players[10] = { ...b.players[10], anim: 'jumpshot', animT: 0.12 + (s - 0.4), y: hop(s - 0.36, 0.6, 0.95) }; if (s < 0.68) b.ball = { ...b.ball, owner: 10, mode: 'held' }; else b.ball = { ...b.ball, x: mix(-18.1, -12.9, k * 1.25), y: mix(2.3, 2.45, k), z: mix(-1.62, 0.5, k * 1.25) }; return b; },
    camera: (t) => { const c = SHOTS.save.camera(1); return shake({ ...c, cam: [-20.78 + 0.1 * t, 0.6, mix(0.42, 0.22, ease(0, 1.5, t))], look: [-17.9, mix(1.45, 1.62, ease(0.4, 1.4, t)), mix(-0.25, -1.02, ease(0.2, 1.4, t))], focus: [mix(-14, -18.5, ease(0.2, 1, t)), 1.8, -0.8], roll: mix(-0.05, 0.05, ease(0.3, 1.5, t)) }, 0.025 * Math.max(0, kick(t - 1.5, 1, 7)) * (t > 1.5), t); },
    props(view) {
      const w = stand(view, 'HALT!', this.camera(1.5), { v: -0.72, far: 1.15, wide: 0.84, face: FACE, side: FIRE, deep: 0.35 });
      return (t) => w.pose((l, i) => { const q = t - 1.5 - i * 0.045, k = spring(q, 15, 8); return { on: q > 0, x: (-2.4 - l.rest.x) * (1 - k), y: 5.4 * (1 - k), rz: 2.4 * (1 - k) + (i % 2 ? 0.07 : -0.07), s: 0.3 + 0.7 * k }; });
    } },

  // The score hangs behind the wall. The clock beats like a heart.
  { ...SHOTS.wall, name: 'wall', frames: 90, clock: (t) => 1 + t, steps: () => 0.8,
    camera: (t) => { const c = SHOTS.wall.camera(1); return { ...c, cam: [6.4 + 0.12 * t, 0.42, 0.26 - 0.03 * t], look: [11, 1.72, -0.02], roll: 0.012 * Math.sin(t * 2) }; },
    props(view) {
      const shot = this.camera(1.5), a = stand(view, '6:6', shot, { v: 0.66, far: 7.6, wide: 0.62, face: FACE, side: FIRE, deep: 0.4 }), c = ['0:04', '0:03', '0:02'].map((x) => stand(view, x, shot, { v: 0.35, far: 7, wide: 0.42, face: SUN, side: FIRE, deep: 0.4 }));
      return (t) => {
        const beat = (t % 1), pulse = Math.exp(-beat * 11) + 0.6 * Math.exp(-Math.max(0, beat - 0.2) * 11) * (beat > 0.2), n = Math.min(2, Math.floor(t));
        a.pose((l, i) => { const q = t - 0.1 - i * 0.12; return { on: q > 0, rx: 4.7 * (1 - spring(q, 7, 6)), y: 1.4 * Math.max(0, 1 - q * 5), s: 1 + 0.05 * pulse, sweep: (t - 1.4) * 4 - 2 }; });
        c.forEach((w, k) => w.pose((l, i) => { const q = t - k, over = t - k - 1, end = i === 3; if (k > n || (k < n && !(end && over < 0.14))) return { on: false }; return { on: k ? true : t > 0.3 + i * 0.06, s: (k ? 1 : spring(t - 0.3 - i * 0.06, 13, 8)) * (1 + 0.09 * pulse), rx: end ? (k < n ? 1.6 * over / 0.14 : k ? -1.6 * (1 - spring(q - 0.08, 13, 8)) : 0) : 0, y: end && k < n ? -0.5 * over / 0.14 : 0, glow: 0.3 * pulse }; }));
      };
    } },

  // Slower and slower, until everything stands still.
  { ...SHOTS.jump, name: 'jump', frames: 75, freeze: 1.5, look: stuck(1.5), clock: frozen(1.5, (t) => 0.42 + 0.62 * (1 - (1 - t / 1.5) ** 2)), steps: (t) => (t < 0.8 ? 1.3 : 1),
    state: (s) => { const b = SHOTS.jump.state(s), k = 1 - ease(0.4, 0.7, s); b.players[10] = { ...b.players[10], x: -11.7 + 1.3 * k, ...(s < 0.61 ? { anim: 'run', animT: 0 } : {}) }; for (const i of [2, 3]) b.players[i] = { ...b.players[i], y: b.players[i].y * ease(0.6, 0.95, s) }; return b; },
    camera: (t) => { const c = SHOTS.jump.camera(1), k = ease(0, 1.5, t); return { ...c, cam: [-14.75 + 0.15 * k + 0.05 * Math.max(0, t - 1.5), mix(0.4, 0.62, k), mix(-0.12, 0.02, k)], look: [-11.6, mix(1.5, 2.12, k), 0], roll: mix(-0.06, 0.06, k) }; },
    props(view) {
      const w = stand(view, '0:01', this.camera(1.5), { v: 0.68, far: 3.4, wide: 0.72, face: SUN, side: '#d8262f', deep: 0.35 });
      return (t) => w.pose((l, i) => { const q = t - 1.5 - i * 0.07, end = i === 3, p = t - 2; return { on: q > 0, s: spring(q, 16, 9) + 0.3 * (q > 0 ? Math.exp(-q * 14) : 0), rz: (i % 2 ? 0.06 : -0.06) + 0.5 * kick(q, 16, 8), y: end && p > 0 ? 0.25 * Math.abs(kick(p, 14, 5)) : 0 }; });
    } },

  // The ball is the O. The other letters fly after it into the net.
  { ...SHOTS.goal, name: 'goal', frames: 60, clock: (t) => (t < 0.32 ? 0.72 + t * 0.72 : 0.95 + (t - 0.32) * 0.16), steps: (t) => (t < 1 ? 1.35 : 1), events: [[0.77, { type: 'goal', team: 1, player: 10 }]],
    camera: (t) => shake({ cam: [-23.35 + 0.14 * t, 0.86, -0.62], look: [-18.5, 1.86, mix(-0.1, -0.24, ease(0.4, 1, t))], focus: [-20.95, 1.4, -0.55], fov: 54, roll: -0.05 + 0.03 * t, aperture: 0.014 }, 0.03 * Math.max(0, kick(t - 0.3, 1, 6)) * (t > 0.3), t),
    props(view) {
      const size = 0.37, w = word('TOR!', { size, deep: 0.3, gap: 0.05, face: FACE, side: FIRE, skip: { char: 'O', width: 0.86 } }), y = 1.42 - size / 2;
      const o = (w.letters[0].rest.x + w.letters[0].width / 2) + 0.05 + 0.43; w.group.position.set(-20.84, y, -0.55 - o * size); view.scene.add(w.group);
      return (t) => w.pose((l, i) => { const q = t - 0.52 - i * 0.13, k = clamp(q / 0.17), hit = q - 0.17; return { on: q > 0, z: -9 * (1 - k) + 0.35 * kick(hit, 13, 5) * (hit > 0), y: 1.6 * (1 - k) + 0.05 * Math.sin(t * 5 + i), ry: 5 * (1 - k) + 0.35 * kick(hit, 11, 4) * (hit > 0), rx: 3 * (1 - k), rz: 0.12 * Math.sin(t * 4 + i * 2) * Math.exp(-Math.max(0, hit)) + (i % 2 ? 0.06 : -0.05), flash: hit > 0 ? 0.8 * Math.exp(-hit * 14) : 0, glow: 0.4, sweep: (t - 1.25) * 6 - 2 }; });
    } },

  // 6 and 7 ride on the hands. Then the title falls down.
  { ...SHOTS.sixseven, name: 'title', frames: 150, clock: (t) => 1.1 + t, steps: (t) => (t > 2.3 && t < 3.7 ? 1.2 : 0.85), events: [[1.15, { type: 'goal', team: 0, player: 3 }], [3.65, { type: 'end', score: [7, 6] }]],
    fade: (t) => 1 - ease(4.82, 4.99, t),
    camera(t) { const a = { cam: [9.35 + 0.1 * t, 0.9, 0], look: [12, 1.42, 0], focus: [11.7, 1.4, 0], fov: 54, aperture: 0.024 }, b = { cam: [8.75 + 0.05 * t, 0.86, 0], look: [12, 1.86, 0], focus: [11.6, 1.8, 0], fov: 60, aperture: 0.018 }; return shake(between(a, b, spring(t - 2.4, 4, 6)), 0.03 * Math.max(0, kick(t - 3.25, 1, 7)) * (t > 3.25), t); },
    props(view) {
      const six = word('6', { size: 0.4, face: FACE, side: FIRE }), seven = word('7', { size: 0.4, face: SUN, side: FIRE }); view.scene.add(six.group, seven.group);
      const shot = this.camera(4.4), a = stand(view, 'HANDBALL', shot, { v: 0.79, far: 2.9, wide: 0.92, face: FACE, side: FIRE, deep: 0.35 }), b = stand(view, 'MEGA', shot, { v: 0.55, u: 0, far: 2.8, wide: 0.8, face: SUN, side: FIRE, deep: 0.35 }), c = stand(view, 'SPIEL', shot, { v: 0.27, far: 2.7, wide: 0.8, face: SUN, side: FIRE, deep: 0.35 });
      const V = new THREE.Vector3();
      return (t) => {
        const f = view.figures[3], hands = [B.foreR, B.foreL].map((n) => f.bones[n].localToWorld(V.copy(HAND)).clone()).sort((p, q) => p.z - q.z), leave = clamp((t - 2.3) / 0.3);
        [six, seven].forEach((w, i) => { const q = t - 0.1 - i * 0.25; w.group.position.set(hands[i].x - 0.05 - 3.4 * leave ** 2, hands[i].y + 0.17 + 1.1 * leave ** 2, hands[i].z + (i ? 0.03 : -0.03) + (i ? 1 : -1) * 0.25 * leave); w.pose(() => ({ on: q > 0 && leave < 1, s: spring(q, 13, 7), ry: 5 * (1 - spring(q, 5, 5)) + leave * 4 * (i ? 1 : -1), rz: 0.09 * Math.sin((t + 1.1) * 8 + i * 3), sweep: (t - 1.2) * 4 - 1.5 })); });
        a.pose((l, i) => { const q = t - 2.5 - i * 0.0625, fall = 0.17, h = q - fall; return { on: q > 0, y: 5 * Math.max(0, 1 - q / fall) + (h > 0 ? 0.32 * Math.abs(Math.sin(h * 13)) * Math.exp(-h * 7) : 0), sy: 1 - (h > 0 ? 0.4 * kick(h, 25, 11) : 0), sx: 1 + (h > 0 ? 0.14 * kick(h, 25, 11) : 0), rz: (i % 2 ? 1 : -1) * 0.5 * Math.max(0, 1 - q / fall), glow: 0.4, sweep: (t - 3.95) * 11 - 5 }; });
        for (const [w, from] of [[b, 3.25], [c, 3.5]]) w.pose((l, i) => { const q = t - from, k = clamp(q / 0.12), h = q - 0.12; return { on: q > 0, x: l.rest.x * 1.6 * (1 - k), z: 2.4 * (1 - k), s: 1 + 0.12 * (h > 0 ? kick(h, 26, 9) : 0), flash: h > 0 ? 0.9 * Math.exp(-h * 12) : 0.5, rz: h > 0 ? 0.1 * kick(h - i * 0.02, 22, 7) * (i % 2 ? 1 : -1) : 0, glow: 0.4, sweep: (t - 4.05) * 9 - 3 }; });
      };
    } },
];
