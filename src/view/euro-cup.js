// The cup of the Eurotops: tall and silver, two big curved handles like a lyre, a blue band with golden stars and a crown of stars on the rim.
// It has nothing in common with the golden hand of the World Cup (trophy.js). Simple shapes, one draw call, a light of its own.
import * as THREE from 'three';
import { Builder, linear } from './geo.js';
import { mark } from './paint.js';

export const EURO_CUP = { low: -0.62, top: 0.82, grip: [0.34, -0.53] }; // lowest and highest point, and where the hands hold the handles (x, y)
const SILVER = 1, GOLD = 2, BLUE = '#1b2f9c'; // "gloss" of the metals. 0 = enamel in its own colour

export function starShape(r, inner = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const q = i % 2 ? r * inner : r, a = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath();
  return s;
}

export function euroCupGeometry() {
  const b = new Builder({ gloss: true });
  const star = (r, deep, a, y, far) => b.add(new THREE.ExtrudeGeometry(starShape(r), { depth: deep, bevelEnabled: false }), { at: [Math.sin(a) * far, y, Math.cos(a) * far], rot: [0, a, 0] });
  b.shiny = SILVER;
  // outside: rim, long bowl, waist. Inside: what one sees from above
  b.tube([[0.6, 0.315, 0.315], [0.585, 0.33, 0.33], [0.555, 0.318, 0.318], [0.5, 0.278, 0.278], [0.4, 0.262, 0.262], [0.27, 0.268, 0.268], [0.262, 0.28, 0.28]], { seg: 36 });
  b.tube([[0.08, 0.28, 0.28], [0.07, 0.262, 0.262], [-0.02, 0.24, 0.24], [-0.12, 0.185, 0.185], [-0.2, 0.11, 0.11], [-0.26, 0.055, 0.055]], { seg: 36 });
  b.tube([[0.6, 0.315, 0.315], [0.56, 0.285, 0.285], [0.3, 0.24, 0.24], [0.05, 0.12, 0.12], [0, 0.001, 0.001]], { seg: 24 });
  for (let i = 0; i < 14; i++) { // ribs that open like a flower
    const a = (i + 0.5) / 14 * Math.PI * 2, P = (y, r) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(0.06, 0.262), P(-0.04, 0.236), P(-0.13, 0.182), P(-0.21, 0.1)]), 6, 0.014, 5));
  }
  b.tube([[-0.36, 0.045, 0.045], [-0.42, 0.075, 0.075], [-0.46, 0.15, 0.15], [-0.475, 0.19, 0.19], [-0.49, 0.19, 0.19]], { seg: 32 });
  // the handles: out at the rim, wide, and back in above the foot
  for (const s of [1, -1]) {
    const pts = [[0.27, 0.5], [0.4, 0.565], [0.52, 0.47], [0.53, 0.25], [0.46, 0], [0.38, -0.24], [0.34, -0.45], [0.27, -0.56], [0.17, -0.565]].map(([x, y]) => new THREE.Vector3(s * x, y, 0));
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.031, 9));
    b.shiny = GOLD; for (const [x, y, r] of [[0.285, 0.51, 0.05], [0.495, 0.12, 0.046]]) b.ball(r, { at: [s * x, y, 0] }, 12, 8); b.shiny = SILVER;
  }
  b.shiny = GOLD;
  for (const [y, r] of [[0.265, 0.288], [0.075, 0.288]]) b.tube([[y + 0.014, r - 0.012, r - 0.012], [y + 0.007, r, r], [y - 0.007, r, r], [y - 0.014, r - 0.012, r - 0.012]], { seg: 36 });
  b.ball(0.085, { at: [0, -0.3, 0], scale: [1, 0.72, 1] }, 18, 10); // knob
  b.tube([[-0.488, 0.15, 0.15], [-0.492, 0.215, 0.215], [-0.512, 0.215, 0.215], [-0.516, 0.2, 0.2]], { seg: 32 });
  for (let i = 0; i < 10; i++) star(0.064, 0.022, i / 10 * Math.PI * 2, 0.17, 0.27); // on the blue band
  for (let i = 0; i < 9; i++) { // the crown: big and small stars in turn, the largest in front
    const a = (i - 4) / 9 * Math.PI * 2, r = i === 4 ? 0.14 : i % 2 ? 0.075 : 0.1;
    star(r, 0.03, a, 0.6 + r * 0.8, 0.285);
  }
  b.shiny = 0;
  b.tube([[0.262, 0.274, 0.274], [0.08, 0.274, 0.274]], { seg: 36, color: BLUE });
  b.tube([[-0.514, 0.19, 0.19], [-0.52, 0.212, 0.212], [-0.61, 0.226, 0.226], [-0.62, 0.215, 0.215], [-0.621, 0.001, 0.001]], { seg: 32, color: BLUE });
  return b.build();
}

// Painted reflections: a dark hall, a bright stage and two lamps. Its alpha carries the mark (post.js): no ink and no mist on the metal.
export const euroCupMaterial = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uMark: mark },
  vertexShader: `attribute vec3 color; attribute float gloss; varying vec3 vN, vE, vC; varying float vG;
    void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vE = -p.xyz; vC = color; vG = gloss; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float uMark; varying vec3 vN, vE, vC; varying float vG;
    void main() {
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), e = normalize(vE), r = reflect(-e, n);
      float gold = smoothstep(1.4, 1.6, vG), metal = min(vG, 1.), up = r.y + .1 * sin(r.x * 6.);
      vec3 dark = mix(vec3(.03, .045, .15), vec3(.16, .035, .002), gold), mid = mix(vec3(.34, .42, .62), vec3(.86, .4, .012), gold), light = mix(vec3(1.), vec3(1., .86, .42), gold);
      vec3 c = mix(dark, mid, smoothstep(-.8, -.05, up));
      c = mix(c, light, .85 * smoothstep(.06, .24, up) * (1. - smoothstep(.42, .62, up)));
      c = mix(c, mid * .6, .55 * smoothstep(.62, .95, up));
      c *= 1. - .6 * smoothstep(.16, .05, abs(up)) * (1. - gold * .4); // the dark line of the horizon
      c *= 1. - .5 * smoothstep(.14, .04, abs(abs(r.x) - .5)); // and of the towers beside the stage
      c = mix(c, mix(vec3(.75, .2, .75), vec3(1., .3, .1), gold), .28 * smoothstep(.55, .95, abs(r.x))); // the coloured light of the stage at its sides
      float edge = pow(1. - max(dot(n, e), 0.), 3.);
      c += light * edge * .4;
      c = mix(vC * (.6 + .7 * max(n.y * .5 + n.z * .6, 0.)) + vec3(.3, .4, .9) * edge * .6, c, metal);
      float lamp = smoothstep(.88, .96, dot(r, normalize(vec3(-.6, .5, .62)))) + .7 * smoothstep(.93, .98, dot(r, normalize(vec3(.75, .35, .55))));
      gl_FragColor = vec4(mix(c, vec3(1.), min(lamp, 1.) * mix(.25, .95, metal)), 1. - uMark);
      #include <encodings_fragment>
    }`,
});

// The cup as a thing in a scene. Its middle is near 0, it is 1.44 metres high.
export function createEuroCup() {
  const m = new THREE.Mesh(euroCupGeometry(), euroCupMaterial());
  m.frustumCulled = false;
  return m;
}
