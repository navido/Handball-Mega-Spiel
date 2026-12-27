// The cup beside the end card. It hangs in front of the camera on the right side, so it is in the picture in every hall.
// Its material brings its own light and carries the mark of the players (post.js): no ink, no blur, no mist on the metal.
import * as THREE from 'three';
import { Builder, canvasTexture, linear } from './geo.js';
import { mark } from './paint.js';

export const METALS = ['bronze', 'silver', 'gold'];
// stars 1..3 -> metal, everything else -> null (no cup)
export const trophyLevel = (stars) => METALS[Math.round(stars) - 1] || null;

// dark, metal, light
const COLORS = {
  bronze: ['#43180a', '#c0652c', '#ffc79a'],
  silver: ['#3d4a60', '#b4c0d0', '#ffffff'],
  gold: ['#6e3203', '#f2ab14', '#fff3ae'],
};
const DEPTH = 2.2; // metres in front of the camera: nearer than every player
const TALL = 1.13; // height of the model
const SPARKS = 12;

// Where the cup stands. half = half height of the picture in metres at that distance. Returns x in metres and the size of the model.
// The css class .cup keeps the same part of the screen free for it (ui/css.js).
export function placeTrophy(aspect, half, out) {
  const u = Math.min(1, aspect * 0.46); // narrow screens get a smaller cup
  out.x = half * aspect - 0.52 * half * u;
  out.size = half * u / TALL;
  return out;
}

function cupGeometry() {
  const b = new Builder({ gloss: true });
  b.shiny = 1;
  b.tube([[0.62, 0.3, 0.3], [0.605, 0.31, 0.31], [0.575, 0.288, 0.288], [0.45, 0.283, 0.283], [0.3, 0.255, 0.255], [0.17, 0.19, 0.19], [0.08, 0.11, 0.11], [0.03, 0.05, 0.05],
    [-0.02, 0.04, 0.04], [-0.05, 0.066, 0.066], [-0.09, 0.066, 0.066], [-0.12, 0.036, 0.036], [-0.2, 0.04, 0.04], [-0.26, 0.075, 0.075], [-0.3, 0.14, 0.14], [-0.33, 0.165, 0.165]], { seg: 32 });
  b.tube([[0.619, 0.3, 0.3], [0.59, 0.272, 0.272], [0.4, 0.25, 0.25], [0.2, 0.17, 0.17], [0.1, 0.05, 0.05], [0.09, 0.001, 0.001]], { seg: 32 }); // inside
  for (const s of [1, -1]) b.add(new THREE.TorusGeometry(0.135, 0.024, 8, 20, 3.8), { at: [s * 0.29, 0.36, 0], rot: [0, 0, (s > 0 ? 0 : Math.PI) - 1.9] });
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.052 : 0.118, a = Math.PI / 2 + i * Math.PI / 5; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  star.closePath();
  for (const turn of [0, Math.PI]) {
    const g = new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false });
    b.add(g, { at: [0, 0.4, turn ? -0.255 : 0.255], rot: [0, turn, 0] });
    b.box(0.2, 0.07, 0.02, { at: [0, -0.425, turn ? -0.216 : 0.216] });
  }
  b.shiny = 0;
  b.tube([[-0.329, 0.001, 0.001], [-0.332, 0.2, 0.2], [-0.345, 0.212, 0.212], [-0.495, 0.222, 0.222], [-0.51, 0.21, 0.21]], { seg: 32, color: '#1c2a63' });
  return b.build();
}

const cupMaterial = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { uDark: { value: new THREE.Color() }, uMetal: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uMark: mark },
  vertexShader: `attribute vec3 color; attribute float gloss; varying vec3 vN, vE, vC; varying float vG;
    void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vE = -p.xyz; vC = color; vG = gloss; gl_Position = projectionMatrix * p; }`,
  // the metal mirrors a painted hall: dark floor, bright stands, two lamps
  fragmentShader: `uniform vec3 uDark, uMetal, uLight; uniform float uMark; varying vec3 vN, vE, vC; varying float vG;
    void main() {
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), e = normalize(vE), r = reflect(-e, n);
      float up = r.y + .12 * sin(r.x * 5.);
      vec3 c = mix(uDark, uMetal, smoothstep(-.75, .05, up));
      c = mix(c, uLight, .75 * smoothstep(.12, .3, up) * (1. - smoothstep(.4, .62, up)));
      c = mix(c, uMetal * .7, .5 * smoothstep(.6, .95, up));
      float lamp = smoothstep(.86, .95, dot(r, normalize(vec3(-.6, .5, .62)))) + .6 * smoothstep(.93, .98, dot(r, normalize(vec3(.75, .35, .55))));
      float edge = pow(1. - max(dot(n, e), 0.), 3.);
      c += uLight * edge * .35;
      c = mix(vC * (.55 + .6 * max(n.y * .6 + n.z * .5, 0.)) + vC * edge, c, vG);
      c = mix(c, vec3(1.), min(lamp, 1.) * mix(.18, .9, vG));
      gl_FragColor = vec4(c, 1. - uMark);
      #include <encodings_fragment>
    }`,
});

// See-through parts leave the alpha channel as it is, because it holds the mark.
const keepMark = (m) => Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });

const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), SPOT = { x: 0, size: 1 };

export function createTrophy(scene) {
  let group = null, cup, halo, sparks, level = null, t = 0;

  function build() {
    group = new THREE.Group();
    cup = new THREE.Mesh(cupGeometry(), cupMaterial()); cup.rotation.x = 0.17; // a look into the cup
    const glow = canvasTexture(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(0.45, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    });
    halo = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), keepMark(new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.6, depthWrite: false })));
    halo.position.set(0, 0.06, -0.6); halo.renderOrder = 40;
    // a spark is a thin star with four points
    const pts = new Float32Array(8 * 3), index = [];
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.16 : 1, a = i * Math.PI / 4; pts[i * 3] = Math.cos(a) * r; pts[i * 3 + 1] = Math.sin(a) * r; }
    for (let i = 0; i < 4; i++) index.push(i * 2, i * 2 + 1, (i * 2 + 7) % 8);
    index.push(1, 3, 5, 1, 5, 7);
    const star = new THREE.BufferGeometry(); star.setAttribute('position', new THREE.BufferAttribute(pts, 3)); star.setIndex(index);
    sparks = new THREE.InstancedMesh(star, keepMark(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false })), SPARKS);
    sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sparks.renderOrder = 41;
    for (const m of [cup, halo, sparks]) { m.frustumCulled = false; group.add(m); }
    scene.add(group);
  }

  return {
    // 0 = hide. Built at the first win, so it costs nothing before.
    set(stars) {
      const next = trophyLevel(stars);
      if (next && !group) build();
      if (next) {
        const [dark, metal, light] = COLORS[next].map(linear), u = cup.material.uniforms;
        u.uDark.value.copy(dark); u.uMetal.value.copy(metal); u.uLight.value.copy(light); halo.material.color.copy(light);
        if (!level) t = 0;
      }
      level = next;
      if (group) group.visible = !!next;
    },
    get level() { return level; },
    update(cam, dt, calm) {
      if (!level) return;
      t += dt;
      const half = Math.tan(cam.fov * Math.PI / 360) * DEPTH;
      placeTrophy(cam.aspect, half, SPOT);
      cam.matrixWorld.extractBasis(X, Y, Z);
      group.quaternion.copy(cam.quaternion);
      group.position.copy(cam.position).addScaledVector(X, SPOT.x).addScaledVector(Z, -DEPTH);
      const q = calm ? 1 : Math.min(1, t / 0.7), pop = 1 - (1 - q) * (1 - q) * (1 - q);
      group.scale.setScalar(SPOT.size * Math.max(0.001, pop));
      cup.rotation.y = calm ? 0.35 : 0.35 + (t + 2 * pop) * 0.75;
      for (let i = 0; i < SPARKS; i++) {
        // every spark glows slowly for itself, about once in three seconds
        const a = i * 2.4, r = 0.34 + 0.16 * ((i * 7) % 5) / 4, s = calm ? 0.035 : 0.06 * Math.max(0, Math.sin(t * (1.6 + (i % 3) * 0.35) + i * 1.9));
        M.makeScale(s, s * 1.3, s); M.setPosition(Math.cos(a) * r, 0.1 + Math.sin(a) * r * 1.25, 0.36);
        sparks.setMatrixAt(i, M);
      }
      sparks.instanceMatrix.needsUpdate = true;
    },
  };
}
