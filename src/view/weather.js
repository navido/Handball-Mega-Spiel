// Rain, snow, petals and dust. Every particle lives in a box around the camera and moves only in the shader.
import * as THREE from 'three';
import { time } from './paint.js';
import { linear } from './geo.js';
import { stage } from './light.js';

// count, size x y, fall and wind in m/s, how much it swings, spin, colours, opacity, soft edge
const KINDS = {
  rain: { n: 900, w: 0.022, h: 1.1, v: [3, -26, 2], swing: 0, spin: 0, colors: ['#cfe4ff', '#ffffff'], a: 0.42, soft: 0 },
  snow: { n: 1100, w: 0.13, h: 0.13, v: [1.6, -2.6, 0.8], swing: 1, spin: 0, colors: ['#ffffff', '#dfeaff'], a: 0.95, soft: 1 },
  petals: { n: 420, w: 0.2, h: 0.13, v: [3, -1.6, 1], swing: 1.6, spin: 2.4, colors: ['#ffb0c8', '#ffd6e2', '#ff8fb2'], a: 0.95, soft: 0.2 },
  leaves: { n: 260, w: 0.22, h: 0.13, v: [2.6, -1.4, 1.2], swing: 1.8, spin: 2, colors: ['#ffb04a', '#ff8a4a', '#ffd98a'], a: 0.95, soft: 0.2 },
  confetti: { n: 260, w: 0.15, h: 0.1, v: [1.4, -1.2, 0.5], swing: 1.4, spin: 4, colors: ['#ffd23f', '#2fd07a', '#3fa8ff', '#ffffff'], a: 0.95, soft: 0.05 },
  sand: { n: 700, w: 0.7, h: 0.03, v: [13, -0.5, 3], swing: 0.5, spin: 0, colors: ['#ffe2a8', '#ffd08a'], a: 0.5, soft: 0.6 },
  dust: { n: 380, w: 0.1, h: 0.1, v: [2, 0.25, 0.7], swing: 1, spin: 0, colors: ['#ffe0a0', '#ffc078'], a: 0.7, soft: 1 },
  motes: { n: 240, w: 0.045, h: 0.045, v: [0.12, 0.08, 0.1], swing: 0.5, spin: 0, colors: ['#fff2c8', '#ffffff'], a: 0.6, soft: 1 },
};

export function createWeather(parent, kind) {
  const k = KINDS[kind], g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index; g.setAttribute('position', quad.attributes.position);
  const seed = new Float32Array(k.n * 4), tint = new Float32Array(k.n * 3), cs = k.colors.map(linear);
  let r = 77; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < k.n; i++) { for (let q = 0; q < 4; q++) seed[i * 4 + q] = rnd(); cs[i % cs.length].toArray(tint, i * 3); }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
  g.instanceCount = k.n;
  const uniforms = { uTime: time, size: { value: 44 }, dim: { value: new THREE.Vector2(k.w, k.h) }, vel: { value: new THREE.Vector3(...k.v) }, swing: { value: k.swing }, spin: { value: k.spin }, alpha: { value: k.a }, soft: { value: k.soft }, streak: { value: kind === 'rain' || kind === 'sand' ? 1 : 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 seed; attribute vec3 tint; uniform float uTime, size, swing, spin, streak; uniform vec2 dim; uniform vec3 vel; varying vec2 vUv; varying vec3 vTint; varying float vFade;
      void main() {
        vec3 p = seed.xyz * size + vel * uTime * (.75 + seed.w * .5);
        p.xz += swing * vec2(sin(uTime * 1.1 + seed.w * 40.), cos(uTime * .9 + seed.x * 40.));
        vec3 centre = cameraPosition - vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) * size * .42;
        p = mod(p - centre, size) - size * .5 + centre;
        vec4 mv = viewMatrix * vec4(p, 1.);
        vec2 q = position.xy * dim * (.7 + seed.w * .6), axis = vec2(0., 1.);
        if (streak > .5) { vec3 along = (viewMatrix * vec4(normalize(vel), 0.)).xyz; axis = dim.x > dim.y ? vec2(-along.y, along.x) : along.xy; axis /= max(length(axis), .001); }
        float a = spin * uTime * (seed.x - .5) * 2. + seed.y * 6.3 * step(.01, spin);
        if (spin > 0.) { axis = vec2(sin(a), cos(a)); q.y *= .25 + .75 * abs(sin(a * 1.7 + seed.z * 6.)); }
        mv.xy += vec2(axis.y, -axis.x) * q.x + axis * q.y;
        vUv = position.xy * 2.; vTint = tint;
        vFade = smoothstep(size * .92, size * .55, -mv.z) * smoothstep(1.5, 5., -mv.z) * step(.05, p.y);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float alpha, soft; varying vec2 vUv; varying vec3 vTint; varying float vFade;
      void main() { float a = 1. - smoothstep(1. - max(soft, .02), 1., length(vUv)); gl_FragColor = vec4(vTint, a * alpha * vFade); if (gl_FragColor.a < .01) discard;
        #include <encodings_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = 9; parent.add(m);
  return { mesh: m, strength(v, size) { uniforms.alpha.value = k.a * v; uniforms.size.value = size; } };
}

// Light that falls from the lamps through the hazy air. list: [from, to, radius at the lamp, radius below]
export function createBeams(parent, list, color, strength) {
  const pos = [], cone = [], idx = [], n = 14, up = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), V = new THREE.Vector3(), D = new THREE.Vector3();
  for (const [a, b, r0, r1] of list) {
    const k = pos.length / 3; D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); Q.setFromUnitVectors(up, D);
    for (let i = 0; i <= n; i++) for (const e of [0, 1]) { const t = i / n * Math.PI * 2, c = e ? b : a, r = e ? r1 : r0; V.set(Math.cos(t), 0, Math.sin(t)).applyQuaternion(Q); pos.push(c[0] + V.x * r, c[1] + V.y * r, c[2] + V.z * r); cone.push(V.x, V.y, V.z, e); }
    for (let i = 0; i < n; i++) idx.push(k + i * 2, k + i * 2 + 1, k + i * 2 + 2, k + i * 2 + 1, k + i * 2 + 3, k + i * 2 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('cone', new THREE.Float32BufferAttribute(cone, 4)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { color: { value: linear(color) }, strength: { value: strength }, uDim: stage.uDim }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 cone; varying float vEnd; varying vec3 vN, vE; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vEnd = cone.w; vN = normalMatrix * cone.xyz; vE = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; uniform float strength, uDim; varying float vEnd; varying vec3 vN, vE; void main() { float f = abs(dot(normalize(vN), normalize(vE))); gl_FragColor = vec4(color, pow(f, 2.2) * pow(1. - vEnd, 1.4) * strength * uDim * smoothstep(2., 9., length(vE))); }',
  }));
  m.frustumCulled = false; m.renderOrder = 8; parent.add(m);
  return m;
}
