// The painted comic look of the materials: brush strokes, darker feet of buildings, light edges, glossy spots, waves.
import * as THREE from 'three';

export const time = { value: 0 }; // one clock for all shaders
export const NOISE = `
float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return vnoise(p) * .54 + vnoise(p * 2.1 + 7.3) * .29 + vnoise(p * 4.3 + 3.1) * .17; }
`;

function patch(material, vertex, fragment, key) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = 'varying vec3 vWorld; varying vec3 vEye; varying vec3 vNor;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vWorld = (modelMatrix * vec4(transformed, 1.)).xyz; vEye = -mvPosition.xyz; ${vertex}`);
    s.fragmentShader = 'uniform float uTime; varying vec3 vWorld; varying vec3 vEye; varying vec3 vNor;\n' + NOISE + s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `${fragment}\n gl_FragColor = vec4(outgoingLight, diffuseColor.a);`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

// Buildings and land.
export const painted = (material) => patch(material, 'vNor = normal;', `
  float brush = fbm(vWorld.xz * .55 + vWorld.y * vec2(.7, .35)) * .6 + fbm((vWorld.xz + vWorld.yy) * vec2(2.6, .5)) * .4;
  outgoingLight *= .8 + brush * .42;
  outgoingLight *= mix(vec3(.62, .58, .78), vec3(1.), smoothstep(-1.5, 9., vWorld.y - (vWorld.y < -7. ? -95. : 0.)));`, 'painted');

// The ground: brush strokes, and moving light on everything that is water blue.
export const ground = (material) => patch(material, 'vNor = normal;', `
  float dist = length(vEye), far = smoothstep(420., 60., dist);
  outgoingLight *= 1. + (fbm(vWorld.xz * .09) - .5) * .5 + (fbm(vWorld.xz * vec2(.9, .45)) - .5) * .42 * far;
  float water = step(vColor.r * 3., vColor.b) * step(-1., vWorld.y);
  vec2 w = vWorld.xz * vec2(.11, .3) + vec2(uTime * .22, uTime * .1);
  float crest = smoothstep(.6, .68, vnoise(w + vnoise(w * 1.7 - uTime * .13) * 1.4));
  outgoingLight = mix(outgoingLight, outgoingLight * 1.25 + vec3(.2, .3, .34) * crest * (.35 + .65 * far), water);`, 'ground');

// Players, ball and goals: a light edge and a glossy spot, like a comic figure made of vinyl.
export const glossy = (material, rim = 0.5) => patch(material, 'vNor = transformedNormal;', `
  vec3 nn = normalize(vNor), ee = normalize(vEye);
  float edge = 1. - max(dot(nn, ee), 0.);
  outgoingLight *= mix(1.12, .8, smoothstep(.15, -.6, nn.y));
  outgoingLight += vec3(1., .93, .84) * smoothstep(.62, .8, edge) * max(nn.y * .6 + .4, 0.) * ${rim.toFixed(2)};
  outgoingLight += vec3(1.) * smoothstep(.955, .985, dot(nn, normalize(ee + vec3(-.35, .95, .25)))) * .3;`, 'glossy' + rim);

export function skyMaterial(mood) {
  const c = (hex) => ({ value: new THREE.Color(hex).convertSRGBToLinear() });
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    uniforms: { uTime: time, top: c(mood.top), low: c(mood.low), cloud: c(mood.cloud), light: c(mood.light), amount: { value: mood.clouds }, night: { value: mood.night || 0 }, sun: { value: new THREE.Vector3(...mood.sun).normalize() } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, amount, night; uniform vec3 top, low, cloud, light, sun; varying vec3 vDir; ${NOISE}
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
        gl_FragColor = vec4(col, 1.);
        #include <encodings_fragment>
      }`,
  });
}

// Players in their old look: plain material, and a mark in the alpha channel that tells post.js to leave them alone.
export function plain(material) {
  material.onBeforeCompile = (s) => { s.uniforms.uMark = plain.mark; s.fragmentShader = 'uniform float uMark;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = 1. - uMark;'); };
  material.customProgramCacheKey = () => 'plain';
  return material;
}
plain.mark = { value: 0 }; // 1 only while the scene is drawn for post.js
