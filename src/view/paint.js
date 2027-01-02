// The painted comic look of the materials: brush strokes, darker feet of buildings, light edges, glossy spots, waves.
import * as THREE from 'three';
import { house, stage } from './light.js';

export const time = { value: 0 }; // one clock for all shaders
export const NOISE = `
float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return vnoise(p) * .54 + vnoise(p * 2.1 + 7.3) * .29 + vnoise(p * 4.3 + 3.1) * .17; }
`;

function patch(material, vertex, fragment, key, uniforms) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = time; Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vWorld; varying vec3 vEye; varying vec3 vNor;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vWorld = (modelMatrix * vec4(transformed, 1.)).xyz; vEye = -mvPosition.xyz; ${vertex}`);
    s.fragmentShader = 'uniform float uTime; varying vec3 vWorld; varying vec3 vEye; varying vec3 vNor;\n' + (uniforms ? 'uniform float uHouse; uniform float uDim;\n' : '') + NOISE + s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `${fragment}\n gl_FragColor = vec4(outgoingLight, diffuseColor.a);`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

// Buildings and land.
const PAINTED = `
  float brush = fbm(vWorld.xz * .55 + vWorld.y * vec2(.7, .35)) * .6 + fbm((vWorld.xz + vWorld.yy) * vec2(2.6, .5)) * .4;
  outgoingLight *= .8 + brush * .42;
  outgoingLight *= mix(vec3(.62, .58, .78), vec3(1.), smoothstep(-1.5, 9., vWorld.y - (vWorld.y < -7. ? -95. : 0.)));`;
export const painted = (material) => patch(material, 'vNor = normal;', PAINTED, 'painted');

// What stands around the court is darker and calmer than the court, see light.js. GRAY needs a number: 1 = all colours stay.
const HOUSE = { ...house, uDim: stage.uDim };
const GRAY = (keep) => `outgoingLight = mix(vec3(dot(outgoingLight, vec3(.3, .59, .11))), outgoingLight, ${keep.toFixed(2)});`;
// Walls and roof of a hall.
export const walled = (material) => patch(material, 'vNor = normal;', `${PAINTED} ${GRAY(0.88)} outgoingLight *= mix(1., uHouse, .6);`, 'walled', HOUSE);
// The stands: the light of the court falls on the first rows and gets weaker towards the back. Benches in front of them stay bright.
export const housed = (material) => patch(material, 'vNor = normal;', `
  float back = max(abs(vWorld.z) - 15.1, vWorld.x - 25.1);
  vec3 bright = outgoingLight; ${GRAY(0.8)}
  outgoingLight = mix(bright, outgoingLight * uHouse * mix(1.18, .8, smoothstep(0., 8., back)), smoothstep(-.6, 0., back));`, 'housed', HOUSE);
// A blue without any red, like WATER in kit/parts.js, flows down on everything that shines. Every other colour stays still.
const FLOW = `
  #ifdef USE_COLOR
  if (vColor.r < .0004 && vColor.g > .15 && vColor.b > vColor.g * 1.2) {
    vec2 w = vec2((vWorld.x + vWorld.z) * 1.3, vWorld.y * .32 + (vWorld.x - vWorld.z) * .1 + uTime * 1.1);
    outgoingLight = mix(outgoingLight, vec3(.72, .9, 1.), smoothstep(.56, .68, vnoise(w + vnoise(w * 1.7) * .8)) * .55);
  }
  #endif
`;
export const shining = (material) => patch(material, '', FLOW, 'shining');
// Things without light from the scene: boards, wall pictures, lamps. gain = brightness, keep = how much colour stays.
export const dimmed = (material, gain = 1, keep = 1) => patch(material, '', `${FLOW} ${GRAY(keep)} outgoingLight *= ${gain.toFixed(2)} * uDim;`, `dimmed ${gain} ${keep}`, HOUSE);

// The ground: brush strokes, and moving light on everything that is water blue.
export const ground = (material) => patch(material, 'vNor = normal;', `
  float dist = length(vEye), far = smoothstep(420., 60., dist);
  outgoingLight *= 1. + (fbm(vWorld.xz * .09) - .5) * .5 + (fbm(vWorld.xz * vec2(.9, .45)) - .5) * .42 * far;
  float water = step(vColor.r * 3., vColor.b) * step(-1., vWorld.y);
  vec2 w = vWorld.xz * vec2(.11, .3) + vec2(uTime * .22, uTime * .1);
  float crest = smoothstep(.6, .68, vnoise(w + vnoise(w * 1.7 - uTime * .13) * 1.4));
  outgoingLight = mix(outgoingLight, outgoingLight * 1.25 + vec3(.2, .3, .34) * crest * (.35 + .65 * far), water);`, 'ground');

// Ball and goals: a light edge and a glossy spot.
export const glossy = (material) => patch(material, 'vNor = transformedNormal;', `
  vec3 nn = normalize(vNor), ee = normalize(vEye);
  float edge = 1. - max(dot(nn, ee), 0.);
  outgoingLight *= mix(1.12, .8, smoothstep(.15, -.6, nn.y));
  outgoingLight += vec3(1., .93, .84) * smoothstep(.62, .8, edge) * max(nn.y * .6 + .4, 0.) * 0.5;
  outgoingLight += vec3(1.) * smoothstep(.955, .985, dot(nn, normalize(ee + vec3(-.35, .95, .25)))) * .3;`, 'glossy');

export function skyMaterial(mood) {
  const c = (hex) => ({ value: new THREE.Color(hex).convertSRGBToLinear() });
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    uniforms: { uTime: time, uEve: stage.uEve, top: c(mood.top), low: c(mood.low), cloud: c(mood.cloud), light: c(mood.light), amount: { value: mood.clouds }, night: { value: mood.night || 0 }, sun: { value: new THREE.Vector3(...mood.sun).normalize() } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uEve, amount, night; uniform vec3 top, low, cloud, light, sun; varying vec3 vDir; ${NOISE}
      void main() {
        vec3 d = normalize(vDir); float h = max(d.y, 0.);
        vec3 col = mix(low, top, pow(smoothstep(0., .62, h), .62));
        float s = max(dot(d, sun), 0.);
        col += light * (pow(s, 7.) * .28 + pow(s, 60.) * .4) + vec3(1., .95, .8) * smoothstep(.9975, .9982, s) * 1.2;
        vec2 p = d.xz / (h + .16) * 1.5 + uTime * vec2(.012, .005);
        float n = fbm(p + fbm(p * .7) * 1.1), a = 1. - amount * .62;
        float body = smoothstep(a, a + .035, n), core = smoothstep(a + .08, a + .12, n);
        float lit = smoothstep(-.02, .05, n - fbm(p + sun.xz * .22 + fbm(p * .7) * 1.1));
        vec3 cc = mix(mix(cloud, top, .38), cloud * 1.08, max(lit, 1. - core));
        col = mix(col, cc, body * smoothstep(.015, .13, h) * .92);
        vec2 q = d.xz / (h + .4) * 46.; float star = step(.985, hash2(floor(q))) * smoothstep(.32, .05, length(fract(q) - .5));
        col += star * night * smoothstep(.05, .25, h) * (1. - body) * (.6 + .4 * sin(uTime * 2. + hash2(floor(q)) * 90.));
        gl_FragColor = vec4(mix(col, col * vec3(.05, .07, .16), uEve), 1.);
        #include <encodings_fragment>
      }`,
  });
}

// Players carry a mark in the alpha channel (polish.js), so that post.js leaves them alone.
export const mark = { value: 0 }; // 1 only while post.js draws the scene. Without post.js it stays 0 and the players are opaque
