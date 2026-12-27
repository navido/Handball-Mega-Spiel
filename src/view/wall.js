// The two video walls in the corners of the arena: a live picture of the match, the score, and the crest of the scorers after a goal.
// The live picture is the last picture of the game itself (post.js), so it needs only one small copy. Without it, a team picture is shown.
import * as THREE from 'three';
import { drawCrest } from '../shared/crest.js';
import { canvasTexture } from './geo.js';
import { stage } from './light.js';
import { MIRROR } from './post.js';

export const WALL = { x: 28.18, y: 5.6, z: 18.1, wide: 6.4, high: 3.6, party: 3.2 }; // middle of the walls, size in metres, seconds of the goal picture
const BAR = 0.24; // part of the picture for the score

// Who scored? before and now: [home, away]. -> 0 | 1 | null
export function scorer(before, now) {
  if (!before || !now || now[0] + now[1] !== before[0] + before[1] + 1) return null; // a new match or an old score is no goal
  return now[0] > before[0] ? 0 : now[1] > before[1] ? 1 : null;
}

// Corners of one wall: the picture faces the middle of the court. side = -1 | 1. -> [[x, y, z] x 4], from the lower left end against the clock
export function wallCorners(side) {
  const q = Math.SQRT1_2, n = [-q, -side * q], r = [n[1], -n[0]], w = WALL.wide / 2, h = WALL.high / 2, out = 0.3;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [WALL.x + n[0] * out + r[0] * a * w, WALL.y + b * h, side * WALL.z + n[1] * out + r[1] * a * w]);
}

export function createWall(scene, teams) {
  let list = teams, score = [0, 0], party = 0, star = 0;
  const texture = canvasTexture(512, 288, () => {}), g = texture.image.getContext('2d');
  const font = (px) => { g.font = `800 ${px}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; };
  const ink = (hex) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.6 ? '#14204a' : '#ffffff'; };
  const write = (text, x, y, px, color, width) => { font(px); g.fillStyle = color; g.fillText(text, x, y, width); };
  function draw() {
    const w = 512, h = 288, bar = h * BAR, y = h - bar;
    g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (party > 0) { // the whole picture belongs to the scorers
      const t = list[star]; g.fillStyle = t.colors.shirt; g.fillRect(0, 0, w, y);
      g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 12; i += 2) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, y / 2); g.arc(w / 2, y / 2, 400, a, a + Math.PI / 6); g.fill(); }
      if (t.crest) drawCrest(g, t.crest, w / 2, y / 2, 170); else write(t.name, w / 2, y / 2, 60, ink(t.colors.shirt), w - 40);
    }
    list.forEach((t, i) => {
      g.fillStyle = t.colors.shirt; g.fillRect(i * w / 2, y, w / 2, bar);
      write(t.short || t.name, i ? w - 92 : 92, y + bar / 2 + 2, 38, ink(t.colors.shirt), 150);
    });
    g.fillStyle = '#0d1533'; g.fillRect(w / 2 - 76, y, 152, bar);
    write(`${score[0]} : ${score[1]}`, w / 2, y + bar / 2 + 2, 50, '#ffffff', 144);
    texture.needsUpdate = true;
  }
  const pos = [], uv = [], idx = [];
  for (const s of [-1, 1]) { const k = pos.length / 3; for (const p of wallCorners(s)) pos.push(...p); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(idx);
  const uniforms = { map: { value: texture }, live: { value: null }, uLive: { value: 0 }, uDim: stage.uDim, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, extensions: { derivatives: true },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map, live; uniform float uLive, uDim; uniform vec3 uA, uB; varying vec2 vUv;
      void main() {
        vec2 p = vec2(vUv.x, (vUv.y - ${BAR}) / ${(1 - BAR).toFixed(2)});
        vec3 c = mix(uA, uB, smoothstep(.49, .51, p.x + (p.y - .5) * .2)) * (.55 + .35 * p.y); // team colours without a live picture
        if (uLive > .5) c = texture2D(live, .5 + (p - .5) * vec2(.66, .62)).rgb * 1.3 + .02; // a little closer than the camera of the game
        vec4 top = texture2D(map, vUv); c = mix(c, top.rgb, top.a);
        vec2 q = vUv * vec2(128., 72.), d = fwidth(q); float near = 1. - smoothstep(.25, .6, max(d.x, d.y)); // the single lamps, only from near
        c *= mix(1., smoothstep(.62, .3, length(fract(q) - .5)) * 1.35, near * .7);
        gl_FragColor = vec4(c * (.35 + .65 * uDim), 1.);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material); mesh.layers.enable(MIRROR); mesh.frustumCulled = false; scene.add(mesh);
  const colors = () => { uniforms.uA.value.set(list[0].colors.shirt); uniforms.uB.value.set(list[1].colors.shirt); };
  colors(); draw();
  return {
    // now = score of the match or nothing. picture = texture of the last finished picture or null
    update(dt, now, picture) {
      uniforms.live.value = picture; uniforms.uLive.value = picture ? 1 : 0;
      if (now && (now[0] !== score[0] || now[1] !== score[1])) {
        const who = scorer(score, now); score = [now[0], now[1]];
        if (who === null) party = 0; else { star = who; party = WALL.party; }
        draw();
      } else if (party > 0 && (party -= dt) <= 0) draw();
    },
    setTeams(next) { list = next; colors(); draw(); },
    dispose() { texture.dispose(); },
  };
}
