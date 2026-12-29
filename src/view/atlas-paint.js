// The painted comic look of the 3D world map: land with cliffs and ink coasts, sea with hard bands of colour, and the things that stand on it.
// The ink lines around the things come from post.js, as at the halls. Without post.js the picture is simpler, but complete.
import * as THREE from 'three';
import { ROUND } from '../shared/map.js';
import { COUNTRIES } from '../shared/world.js';
import { UNIT } from './atlas-data.js';

export const SCALE = 14; // metres per unit of the map. post.js measures in metres, and so the map looks as large as a hall from outside
const AWAY = -1.2, BEND = 0.13; // the world falls away behind this line, so the map has a horizon and a sky
export const drop = (z) => BEND * Math.max(0, AWAY - z) ** 2;
export const SUN = new THREE.Vector3(-0.62, 0.72, 0.34).normalize();

// Light of the map for post.js and paint.js, in the same form as MOODS (moods.js). base is far below: the map has its own depth everywhere.
export const MAP_MOOD = { top: '#1560dc', low: '#9ed6ff', cloud: '#ffffff', clouds: 0.42, sun: [-0.9, 0.35, -0.6], light: '#ffd9a0', mist: ['#d6ecff', 0, 6, 0.0011], base: -1e5, shade: '#22387c', warm: '#fff5dc', lens: 0.3 };

const PLACE = `uniform float uScale; vec4 toEye(vec3 p) { float f = max(0., ${AWAY.toFixed(2)} - p.z); return viewMatrix * vec4(p.x * uScale, (p.y - ${BEND} * f * f) * uScale, p.z * uScale, 1.); }`;
// strokes of a broad brush, read from the noise picture
const BRUSH = 'uniform sampler2D uNoise; float brush(vec2 p) { return texture2D(uNoise, p * vec2(.16, .3)).r * .6 + texture2D(uNoise, p * vec2(.45, 1.5) + .37).g * .4; }';
const OUT = 'gl_FragColor = vec4(max(c, 0.), 1.);\n#include <encodings_fragment>';
export const common = { uScale: { value: SCALE }, uTime: { value: 0 }, uSun: { value: SUN }, uNoise: { value: null } };
const col = (hex) => { const c = new THREE.Color(hex).convertSRGBToLinear(); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(',')})`; };

export const landMaterial = (uniforms) => new THREE.ShaderMaterial({
  uniforms: { ...common, ...uniforms },
  vertexShader: `${PLACE} varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * toEye(position); }`,
  fragmentShader: `uniform sampler2D uLand, uShade; uniform float uTime; varying vec3 vP; ${BRUSH}
    const float ROUND = ${(ROUND / UNIT).toFixed(2)};
    vec2 spot(vec2 p) { return vec2(mod(p.x + ROUND * .5, ROUND) - .6, p.y + 3.2) / vec2(10., 6.4); }
    vec4 land(vec2 p) { vec2 u = spot(p); return step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5) * texture2D(uLand, clamp(u, 0., 1.)); }
    void main() {
      vec2 p = vP.xz; vec4 L = land(p); float stroke = brush(p);
      // the land is a thick plate: its front side looks to the child
      float wall = 0.; for (int i = 1; i < 5; i++) wall = max(wall, land(p - vec2(0., float(i) * .03)).r);
      float dark = texture2D(uShade, vec2((mod(p.x + ROUND * .5, ROUND)) / ROUND, (p.y + 3.4) / 6.8)).r * step(abs(p.y), 3.38);
      // sea
      vec2 w = p * vec2(1.3, 3.4) + vec2(sin(p.y * 5. + uTime * .9), sin(p.x * 3. + uTime * .7)) * .09; // the bands swing
      float n = texture2D(uNoise, w * .09 + uTime * vec2(.011, .006)).r, m = texture2D(uNoise, w * .2 - uTime * vec2(.026, -.012)).g, near = L.g + (n - .5) * .1;
      vec3 c = mix(${col('#1667c8')}, ${col('#1f86de')}, smoothstep(.5, .53, n));
      c = mix(c, ${col('#30b2e6')}, smoothstep(.07, .085, near)); c = mix(c, ${col('#74e2e4')}, smoothstep(.24, .26, near));
      c = mix(c, vec3(.75, .93, 1.), .8 * smoothstep(.665, .69, n * .55 + m * .45)); // crests
      for (int i = 0; i < 2; i++) { float go = fract(uTime * .17 + float(i) * .5 + n * .6); c = mix(c, vec3(1.), .85 * smoothstep(.02, .011, abs(near - .05 - .24 * go)) * smoothstep(0., .25, go) * smoothstep(1., .75, go) * smoothstep(.36, .46, m)); } // two waves on their way to the beach
      float under = max(land(p + vec2(-.09, -.05)).r, land(p + vec2(-.05, -.12)).r); c *= 1. - .36 * smoothstep(.4, .55, under); // shadow of the plate
      c = mix(c, vec3(1.), smoothstep(.1, .16, wall + (m - .5) * .16)); // surf
      // front side of the plate
      float ice = smoothstep(.44, .4, L.b), sand = smoothstep(.62, .66, L.b);
      vec3 side = mix(${col('#c07a48')}, ${col('#7fb2e6')}, smoothstep(.42, .3, land(p - vec2(0., .1)).b)); side *= .72 + .5 * step(.5, fract(p.x * 4.3 + stroke * 1.4));
      c = mix(c, side, smoothstep(.47, .53, wall)); 
      // top of the plate
      vec3 top = mix(${col('#58bd45')}, ${col('#8fdc58')}, smoothstep(.52, .56, stroke + (n - .5) * .1));
      top = mix(top, ${col('#2c9a4c')}, smoothstep(.36, .4, L.a + (stroke - .5) * .3)); top = mix(top, ${col('#ffd27c')}, sand); top = mix(top, ${col('#f0a95a')}, sand * .7 * smoothstep(.55, .59, stroke)); top = mix(top, ${col('#f6fbff')}, ice); top = mix(top, ${col('#c4dcfb')}, ice * smoothstep(.55, .6, stroke));
      top = mix(top, mix(${col('#ffe9a8')}, vec3(1.), ice), smoothstep(.93, .86, L.r)); // beach
      top *= .84 + .36 * stroke; top *= 1. - dark * vec3(.62, .54, .36);
      c = mix(c * (1. - .3 * dark), top, smoothstep(.47, .53, L.r));
      // ink on the coast and at the foot of the plate
      float ink = smoothstep(.22, .36, L.r) * smoothstep(.74, .6, L.r) * step(.2, L.r) + .85 * smoothstep(.25, .36, wall) * smoothstep(.62, .5, wall) * step(L.r, .5);
      c = mix(c, vec3(.012, .02, .07), min(ink, 1.) * .88);
      ${OUT}
    }`,
});

// Landmarks, mountains, trees, clouds, ships and the plane. uOpen: 0 = closed (cool and grey), 1 = open. uPick grows the chosen landmark.
export const KINDS = COUNTRIES.length + 1; // one number per country, and one for all other things
const PROP = `attribute vec3 color; attribute float gloss; uniform float uOpen[${KINDS}], uPick[${KINDS}]; uniform vec3 uBase[${KINDS}]; varying vec3 vC, vN, vP; varying float vOpen;`;
const GROW = `int i = int(gloss + .5); float pick = 0., open = 1.; vec3 base = vec3(0.); for (int k = 0; k < ${KINDS}; k++) if (k == i) { pick = uPick[k]; open = uOpen[k]; base = uBase[k]; }
  vec3 q = position; if (i < 9) q = base + (q - base) * vec3(1. + pick * .16, 1. + pick * .24, 1. + pick * .16);`;
export const propMaterial = (uniforms) => new THREE.ShaderMaterial({
  uniforms: { ...common, ...uniforms }, side: THREE.DoubleSide,
  vertexShader: `${PLACE} ${PROP} void main() { ${GROW} vec4 p = modelMatrix * vec4(q, 1.); vC = color; vOpen = open; vP = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * toEye(p.xyz); }`,
  fragmentShader: `uniform vec3 uSun; varying vec3 vC, vN, vP; varying float vOpen; ${BRUSH}
    void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); float sun = max(dot(n, uSun), 0.), stroke = brush(vP.xz * 1.7 + vP.y * vec2(.9, 2.));
      vec3 base = mix(vec3(dot(vC, vec3(.3, .55, .15))) * vec3(.42, .5, .74) + .03, vC, .38 + .62 * vOpen);
      vec3 c = base * (${col('#fff0cc')} * 1.25 * smoothstep(-.02, .75, sun) + ${col('#94a8f0')} * (.6 + .32 * n.y)) * (.82 + .36 * stroke);
      c *= mix(vec3(.62, .56, .82), vec3(1.), smoothstep(-.02, .16, vP.y));
      ${OUT}
    }`,
});
// The same things, pressed flat on the ground along the light: drawn once from above into the shadow picture of the land.
export const shadeMaterial = (uniforms) => new THREE.ShaderMaterial({
  uniforms: { ...common, ...uniforms }, side: THREE.DoubleSide,
  vertexShader: `uniform vec3 uSun; ${PROP} void main() { float y = position.y * .8; vec2 q = position.xz + vec2(${(-SUN.x / SUN.y).toFixed(3)}, -.42) * y; gl_Position = vec4(q.x / (ROUND_HALF), -q.y / 3.4, 0., 1.); }`.replace('ROUND_HALF', (ROUND / UNIT / 2).toFixed(2)),
  fragmentShader: 'void main() { gl_FragColor = vec4(1.); }',
});

// Rings and soft spots on the ground. They leave the alpha channel as it is, because post.js reads it.
const see = (m) => Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
export const ringMaterial = (soft) => see(new THREE.ShaderMaterial({
  uniforms: common,
  vertexShader: `${PLACE} varying vec2 vUv; void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * toEye((modelMatrix * vec4(position, 1.)).xyz); }`,
  fragmentShader: soft ? 'varying vec2 vUv; void main() { gl_FragColor = vec4(.01, .03, .12, .42 * smoothstep(1., .8, length(vUv))); }' : `uniform float uTime; varying vec2 vUv; void main() { float r = length(vUv), a = atan(vUv.y, vUv.x) / 6.2832 * 12. + uTime * .35;
      float edge = abs(r - .74), dash = step(.32, fract(a)), body = smoothstep(.11, .09, edge) * dash;
      gl_FragColor = vec4(mix(vec3(.02, .03, .12), vec3(1., .72, .06), smoothstep(.075, .055, edge) * smoothstep(.36, .4, fract(a)) * smoothstep(.99, .95, fract(a))), max(body, .22 * step(r, .7)));
      #include <encodings_fragment>
    }`,
}));

// A band of the route. uState 0 = still closed, 1 = flown, 2 = the way to the next country. uDraw: how far the plane has come.
export const routeMaterial = (long) => new THREE.ShaderMaterial({
  uniforms: { ...common, uState: { value: 0 }, uDraw: { value: 1 }, uLong: { value: long } },
  vertexShader: `${PLACE} varying float vT; varying vec3 vN; uniform float uState; void main() { vT = uv.x; vN = normal; gl_Position = projectionMatrix * toEye((modelMatrix * vec4(position + normal * .014 * step(1.5, uState), 1.)).xyz); }`,
  fragmentShader: `uniform float uState, uTime, uDraw, uLong; varying float vT; varying vec3 vN; void main() {
      float f = fract(vT * uLong - (uState > 1.5 ? uTime * .7 : 0.)), light = .72 + .4 * vN.y;
      if (uState > 1.5 ? vT > uDraw : f > (uState < .5 ? .34 : .6)) discard;
      vec3 c = uState < .5 ? vec3(.8, .88, 1.) * light : uState < 1.5 ? vec3(1., .66, .08) * light : mix(vec3(1., .4, .02), vec3(1., .86, .2), step(.5, f)) * light;
      ${OUT}
    }`,
});
