// The cups: the small one beside the end card, and the World Cup for the ceremony and the ranking: a golden hand that holds a handball.
// A cup hangs in front of the camera, so it is in the picture in every hall.
// Its material brings its own light and carries the mark of the players (post.js): no ink, no blur, no mist on the metal.
import * as THREE from 'three';
import { Builder, canvasTexture, linear } from './geo.js';
import { mark } from './paint.js';
import { METALS } from '../shared/world.js';

export { METALS };
// stars 1..4 -> metal, everything else -> null (no cup)
export const trophyLevel = (stars) => METALS[Math.round(stars) - 1] || null;

// dark, metal, light
const COLORS = {
  bronze: ['#43180a', '#c0652c', '#ffc79a'],
  silver: ['#3d4a60', '#b4c0d0', '#ffffff'],
  gold: ['#6e3203', '#f2ab14', '#fff3ae'],
  diamond: ['#1d2f8f', '#6fd8f5', '#ffffff'],
  shadow: ['#0a1030', '#24316b', '#5668b4'], // the World Cup before the child has won it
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

// Where the World Cup stands. where: 'stage' = large on the left of the ceremony, 'table' = in the right 34 % beside the ranking (css.js).
const WORLD_TALL = 1.36, WORLD_WIDE = 0.76;
export function placeWorldCup(where, aspect, half, out) {
  const wide = half * aspect; // half width of the picture
  const [x, y, high, room] = where === 'stage' ? [-0.52, 0, 1.72, 0.8] : [0.66, 0.27, 0.98, 0.52]; // room = part of the half width
  out.x = x * wide; out.y = y * half;
  out.size = Math.min(high * half / WORLD_TALL, room * wide / WORLD_WIDE);
  return out;
}

// The 12 + 20 panels of a handball: directions from the centre to the middle of every panel, and how far away the panel is.
const PHI = (1 + Math.sqrt(5)) / 2;
export const PANELS = (() => {
  const list = [], add = (x, y, z, far, five) => { const l = Math.hypot(x, y, z); list.push({ n: [x / l, y / l, z / l], far, five }); };
  for (const a of [1, -1]) for (const b of [PHI, -PHI]) { add(0, a, b, 1.027, true); add(a, b, 0, 1.027, true); add(b, 0, a, 1.027, true); }
  for (const a of [1, -1]) for (const b of [1, -1]) { for (const c of [1, -1]) add(a, b, c, 1, false); add(0, a * PHI, b / PHI, 1, false); add(a / PHI, 0, b * PHI, 1, false); add(a * PHI, b / PHI, 0, 1, false); }
  return list;
})();
const BALL = 2; // "gloss" of the ball in the World Cup
const BALL_AT = 0.33;
// A golden hand rises from the base and holds the ball from behind, as before a throw. Four fingers and a thumb.
function worldCupGeometry() {
  const b = new Builder({ gloss: true }), R = 0.31, Y = BALL_AT;
  b.shiny = BALL; b.ball(R, { at: [0, Y, 0] }, 40, 28); // the shader paints the panels, so the seams are sharp
  b.shiny = 1;
  // a: direction around the ball, up: how far the finger reaches over the ball (angle from below), r: thickness
  const finger = (a, up, r) => {
    const pts = [new THREE.Vector3(Math.sin(a) * 0.05, -0.16, Math.cos(a) * 0.05)];
    for (let i = 0; i <= 5; i++) { const t = 0.42 + (up - 0.42) * i / 5, d = R + r * 0.75; pts.push(new THREE.Vector3(Math.sin(a) * Math.sin(t) * d, Y - Math.cos(t) * d, Math.cos(a) * Math.sin(t) * d)); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, r, 12)); b.ball(r * 1.04, { at: pts[6].toArray() }, 14, 10);
    b.ball(r * 1.12, { at: pts[3].toArray() }, 12, 8); // joint
  };
  for (const [a, up, r] of [[2.05, 1.85, 0.046], [2.72, 2.1, 0.05], [3.4, 2.12, 0.05], [4.08, 1.88, 0.044], [0.35, 1.3, 0.056]]) finger(a, up, r);
  b.ball(0.135, { at: [0, -0.08, 0], scale: [1.05, 0.75, 1] }, 20, 12); // palm
  b.tube([[-0.06, 0.1, 0.09], [-0.17, 0.085, 0.075], [-0.25, 0.09, 0.08], [-0.4, 0.12, 0.11], [-0.44, 0.2, 0.2], [-0.47, 0.21, 0.21]], { seg: 32 }); // forearm
  b.tube([[-0.548, 0.235, 0.235], [-0.552, 0.262, 0.262], [-0.572, 0.262, 0.262], [-0.576, 0.24, 0.24]], { seg: 40 }); // ring between the two steps
  b.shiny = 0;
  b.tube([[-0.19, 0.08, 0.07], [-0.195, 0.1, 0.09], [-0.27, 0.105, 0.095], [-0.275, 0.085, 0.075]], { seg: 24, color: '#e0313d' }); // sweatband
  b.tube([[-0.469, 0.001, 0.001], [-0.471, 0.215, 0.215], [-0.48, 0.225, 0.225], [-0.56, 0.235, 0.235]], { seg: 40, color: '#1c2a63' });
  b.tube([[-0.574, 0.2, 0.2], [-0.576, 0.265, 0.265], [-0.59, 0.28, 0.28], [-0.69, 0.29, 0.29], [-0.7, 0.28, 0.28]], { seg: 40, color: '#1c2a63' });
  return b.build();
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
  uniforms: { uDark: { value: new THREE.Color() }, uMetal: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uMark: mark, uPanels: { value: PANELS.map((p) => new THREE.Vector4(...p.n.map((v) => v / p.far), p.five ? 1 : 0)) } },
  vertexShader: `attribute vec3 color; attribute float gloss; varying vec3 vN, vE, vC, vAt; varying float vG;
    void main() { vAt = position - vec3(0., ${BALL_AT}, 0.); vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vE = -p.xyz; vC = color; vG = gloss; gl_Position = projectionMatrix * p; }`,
  // the metal mirrors a painted hall: dark floor, bright stands, two lamps
  fragmentShader: `uniform vec3 uDark, uMetal, uLight; uniform float uMark; uniform vec4 uPanels[${PANELS.length}]; varying vec3 vN, vE, vC, vAt; varying float vG;
    void main() {
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), color = vC; float gloss = vG, seam = 0.;
      if (vG > 1.5) { // the ball: the nearest panel gives the colour, the border to the next one is the seam
        vec3 d = normalize(vAt); float best = -9., next = -9., five = 0.;
        for (int i = 0; i < ${PANELS.length}; i++) { float v = dot(d, uPanels[i].xyz); if (v > best) { next = best; best = v; five = uPanels[i].w; } else if (v > next) next = v; }
        seam = smoothstep(.03, .016, best - next); gloss = mix(1. - .92 * five, .1, seam); color = mix(vec3(.012, .078, .479), vec3(.04, .012, .001), seam);
        n = normalize(n - .5 * smoothstep(.07, .02, best - next) * normalize(vN) * .4 + vec3(0., .16 * smoothstep(.07, .02, best - next), 0.));
      }
      vec3 e = normalize(vE), r = reflect(-e, n);
      float up = r.y + .12 * sin(r.x * 5.);
      vec3 c = mix(uDark, uMetal, smoothstep(-.75, .05, up));
      c = mix(c, uLight, .75 * smoothstep(.12, .3, up) * (1. - smoothstep(.4, .62, up)));
      c = mix(c, uMetal * .7, .5 * smoothstep(.6, .95, up));
      float lamp = smoothstep(.86, .95, dot(r, normalize(vec3(-.6, .5, .62)))) + .6 * smoothstep(.93, .98, dot(r, normalize(vec3(.75, .35, .55))));
      float edge = pow(1. - max(dot(n, e), 0.), 3.);
      c += uLight * edge * .35;
      c = mix(color * (.55 + .6 * max(n.y * .6 + n.z * .5, 0.)) + color * edge, c, gloss);
      c = mix(c, vec3(1.), min(lamp, 1.) * mix(.18, .9, gloss));
      gl_FragColor = vec4(c, 1. - uMark);
      #include <encodings_fragment>
    }`,
});

// See-through parts leave the alpha channel as it is, because it holds the mark.
const keepMark = (m) => Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });

const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), SPOT = { x: 0, y: 0, size: 1 };

export function createTrophy(scene) {
  let group = null, cup, halo, sparks, level = null, place = 'card', t = 0;
  const shapes = {}; // the small cup and the World Cup, built when they are needed

  function build() {
    group = new THREE.Group();
    cup = new THREE.Mesh(undefined, cupMaterial()); cup.rotation.x = 0.17; // a look into the cup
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
    // where: 'card' = small cup beside the end card, 0 = hide. 'stage' and 'table' = World Cup, 0 = only its dark shape.
    // Built at the first win, so it costs nothing before.
    set(stars, where = 'card') {
      const world = where !== 'card', next = trophyLevel(stars) || (world ? 'shadow' : null);
      if (next && !group) build();
      if (next) {
        const [dark, metal, light] = COLORS[next].map(linear), u = cup.material.uniforms;
        u.uDark.value.copy(dark); u.uMetal.value.copy(metal); u.uLight.value.copy(light); halo.material.color.copy(light);
        cup.geometry = world ? shapes.world ||= worldCupGeometry() : shapes.card ||= cupGeometry();
        halo.visible = sparks.visible = next !== 'shadow';
        if (!level) t = 0;
        place = where;
      }
      level = next;
      if (group) group.visible = !!next;
    },
    get level() { return level; },
    update(cam, dt, calm) {
      if (!level) return;
      t += dt;
      const half = Math.tan(cam.fov * Math.PI / 360) * DEPTH;
      if (place === 'card') { placeTrophy(cam.aspect, half, SPOT); SPOT.y = 0; } else placeWorldCup(place, cam.aspect, half, SPOT);
      cam.matrixWorld.extractBasis(X, Y, Z);
      group.quaternion.copy(cam.quaternion);
      group.position.copy(cam.position).addScaledVector(X, SPOT.x).addScaledVector(Y, SPOT.y).addScaledVector(Z, -DEPTH);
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

// The World Cup as a thing in a scene, for the ceremony (podium.js). Its middle is at 0, it is 1.36 metres high.
export function createWorldCup(level) {
  const m = new THREE.Mesh(worldCupGeometry(), cupMaterial()), [dark, metal, light] = COLORS[trophyLevel(level) || 'gold'].map(linear), u = m.material.uniforms;
  u.uDark.value.copy(dark); u.uMetal.value.copy(metal); u.uLight.value.copy(light); m.frustumCulled = false;
  return m;
}
