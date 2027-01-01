// The coin toss in the hall: the coin and the people around the centre. Places, flight and cameras are in toss-film.js.
import * as THREE from 'three';
import { AWAY } from '../shared/constants.js';
import { TOSS } from '../shared/toss.js';
import { SYMBOLS } from '../shared/crest.js';
import { canvasTexture } from './geo.js';
import { mark } from './paint.js';
import { B } from './figure.js';
import { FLOOR, THROWS, coinAt, film, judge, placeOf } from './toss-film.js';

const R = 0.14, THICK = 0.026, FIRST = 14; // larger than a real coin, so that it is easy to see
const PALM = new THREE.Vector3(0, -0.3, 0.075); // relative to the forearm bone
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), LEAN = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3();

function face(g, x, metal, dark, draw) {
  g.save(); g.translate(x + 128, 128);
  g.fillStyle = metal; g.fillRect(-128, -128, 256, 256);
  g.lineWidth = 9; g.strokeStyle = dark; g.beginPath(); g.arc(0, 0, 106, 0, 7); g.stroke();
  g.fillStyle = dark;
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 117, Math.sin(a) * 117, 4, 0, 7); g.fill(); }
  draw(); g.restore();
}
const coinPicture = () => canvasTexture(512, 256, (g) => {
  face(g, 0, '#ffc933', '#a86400', () => { g.scale(6.6, 6.6); g.translate(-12, -12.2); g.fill(new Path2D(SYMBOLS.star)); });
  face(g, 256, '#dfe7f4', '#3d5384', () => { // a handball, the same as ICONS.ball
    g.scale(8.2, 8.2); g.translate(-12, -12); g.lineWidth = 2; g.lineCap = 'round';
    for (const p of ['M3.5 12a8.5 8.5 0 1 0 17 0a8.500 8.500 0 1 0-17 0z', 'M4 9c5 0 8.500 4 8 11.300M12.500 3.600C12 8 15 12 20.400 12.500']) g.stroke(new Path2D(p));
  });
});

// Side 0 looks up. Seen from above with +x at the top of the picture both sides are upright, side 1 after half a turn about z.
function coinGeometry() {
  const pos = [], nor = [], uv = [], idx = [], n = 32, h = THICK / 2;
  for (const s of [1, -1]) {
    const k = pos.length / 3, u0 = s > 0 ? 0.25 : 0.75;
    pos.push(0, s * h, 0); nor.push(0, s, 0); uv.push(u0, 0.5);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); pos.push(x * R, s * h, z * R); nor.push(0, s, 0); uv.push(u0 + z * 0.248, 0.5 + s * x * 0.496); }
    for (let i = 1; i <= n; i++) idx.push(k, k + i, k + i + 1);
  }
  const k = pos.length / 3;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); for (const s of [1, -1]) { pos.push(x * R, s * h, z * R); nor.push(x, 0, z); uv.push(0.02, 0.02); } }
  for (let i = 0; i < n; i++) { const a = k + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

export function createTossScene(scene) {
  // Polished metal: it mirrors the spotlights, so it flashes while it turns. Like the players it keeps its colours in post.js.
  const coin = new THREE.Mesh(coinGeometry(), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: coinPicture() }, uMark: mark },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vE; void main() { vec4 w = modelMatrix * vec4(position, 1.); vUv = uv; vN = mat3(modelMatrix) * normal; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform float uMark; varying vec2 vUv; varying vec3 vN, vE;
      void main() {
        vec3 n = normalize(vN), e = normalize(vE), r = reflect(-e, n);
        float lamp = smoothstep(.55, .95, sin(r.x * 7. + 1.) * .5 + .5) * smoothstep(.1, .8, r.y), edge = pow(1. - abs(dot(n, e)), 3.);
        vec3 c = texture2D(map, vUv).rgb;
        gl_FragColor = vec4(min(c * (.72 + .3 * abs(n.y)) + vec3(1., .95, .8) * (lamp * .38 + edge * .3), vec3(1.)), 1. - uMark);
      }`,
  }));
  coin.visible = false; coin.frustumCulled = false; coin.renderOrder = 1; scene.add(coin);

  const person = (id, team) => ({ id, team, x: 0, y: 0, z: 0, face: 0, speed: 0, anim: 'idle', animT: 0, out: 0, bench: false, side: 0, since: -1, floor: false });
  const people = Array.from({ length: 16 }, (_, i) => person(i, i < 7 ? 0 : 1)); // 0-13 players, 14 and 15 the referees
  const state = { phase: 'toss', possession: 0, controlled: null, players: people, ball: { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, owner: 15, mode: 'held', target: null }, passOptions: [], shot: null, seven: null };
  const hand = [0.3, 1.1, 0], start = [0.3, 1.1, 0], c = { x: 0.3, y: 1.1, z: 0, flip: 0, tilt: 0, spin: 0, flying: false }, path = new Float64Array(7);
  let toss = null;

  return {
    state, path,
    get on() { return !!toss; },
    set(next) { toss = next; coin.visible = !!next; if (next) Object.assign(c, { x: 0.3, y: 1.1, z: 0 }); },
    /** Before the figures move: who stands where and does what. */
    stand() {
      const known = toss.since >= TOSS.show ? toss.winner : null, n = THROWS[toss.scene];
      for (const p of people) {
        if (p.id < FIRST) {
          [p.x, p.z, p.face] = placeOf(p.id, known);
          p.anim = known === p.team ? 'cheer' : 'idle'; p.animT = known === null ? toss.t : toss.since - TOSS.show;
        } else {
          const throws = p.id === FIRST + n;
          [p.x, p.z] = judge(toss.scene, throws ? 0 : 1); p.face = -Math.PI / 2;
          p.anim = throws ? 'toss' : 'idle'; p.animT = toss.t; p.since = toss.since; p.floor = toss.scene === FLOOR;
        }
      }
      state.ball.owner = FIRST + 1 - n; // the other referee holds the ball
      state.ball.x = c.x; state.ball.y = c.y; state.ball.z = c.z; // everybody looks at the coin
    },
    /** After the figures have moved: the coin in the hand, in the air or on the floor, and the camera. */
    film(figures, calm) {
      const f = figures[FIRST + THROWS[toss.scene]];
      f.bones[B.foreR].localToWorld(V.copy(PALM)); V.y += 0.05; V.toArray(hand);
      if (toss.since < TOSS.release) V.toArray(start);
      coinAt(toss, hand, start, c);
      coin.position.set(c.x, c.y + R * Math.sin(c.tilt), c.z);
      coin.quaternion.setFromAxisAngle(Z, c.flip);
      if (c.tilt) { LEAN.set(Math.cos(c.spin), 0, Math.sin(c.spin)); coin.quaternion.premultiply(Q.setFromAxisAngle(Y, c.spin * 0.15)).premultiply(Q.setFromAxisAngle(LEAN, c.tilt)); }
      coin.updateMatrixWorld();
      film(toss, c, hand, calm, path);
    },
    /** For show.js and polish.js: what the spotlights do */
    light() {
      const won = toss.since >= TOSS.show ? toss.winner : null;
      return { scene: toss.scene, t: toss.t, winner: won, z: won === null ? 0 : (won === AWAY ? 1 : -1) * 1.4, flash: toss.since >= 0 && toss.since < TOSS.winner };
    },
  };
}
