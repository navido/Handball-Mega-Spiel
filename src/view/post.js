// The finished picture: ink lines, mist, soft blur, glow and colours. All in one pass after the scene, plus two small blurs.
// Without WebGL 2 it is off and the scene is drawn directly.
import * as THREE from 'three';
import { linear } from './geo.js';
import { NOISE, mark, time } from './paint.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function createPost(renderer) {
  const able = renderer.capabilities.isWebGL2;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  let full = null, live = null, filming = false, soft = [], bright = [], W = 0, H = 0;
  const shader = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const u = (value) => ({ value });
  const small = shader('uniform sampler2D map; uniform vec2 px; uniform float cut; varying vec2 vUv; void main() { vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += texture2D(map, vUv + (vec2(x, y) - .5) * px).rgb * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(cut > 0. ? c * smoothstep(cut, 1., l) : c, 1.); }', { map: u(null), px: u(new THREE.Vector2()), cut: u(0) });
  const blur = shader('uniform sampler2D map; uniform vec2 dir; varying vec2 vUv; void main() { vec3 c = texture2D(map, vUv).rgb * .227; c += (texture2D(map, vUv + dir * 1.385).rgb + texture2D(map, vUv - dir * 1.385).rgb) * .316; c += (texture2D(map, vUv + dir * 3.231).rgb + texture2D(map, vUv - dir * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { map: u(null), dir: u(new THREE.Vector2()) });
  const mix = shader(`
    #include <common>
    uniform sampler2D map, depth, soft, bright; uniform vec2 px; uniform vec3 eye, rayX, rayY, rayZ, mist, shade, warm; uniform float near, far, base, aerial, blurry, uTime, density, height, haze; varying vec2 vUv; ${NOISE}
    // distance along the view axis. The ground and the sky have no depth: there the ray meets the ground.
    float dist(vec2 uv) {
      float d = texture2D(depth, uv).x;
      if (d < .99999) return near * far / (far - d * (far - near));
      float y = (rayZ + rayX * (uv.x * 2. - 1.) + rayY * (uv.y * 2. - 1.)).y;
      return y < -.0008 ? min((base - eye.y) / y, far) : far;
    }
    void main() {
      vec3 ray = rayZ + rayX * (vUv.x * 2. - 1.) + rayY * (vUv.y * 2. - 1.);
      float z = dist(vUv), len = length(ray); vec3 at = eye + ray * z; bool sky = z > far * .98;
      // ink: 1/z is linear on every plane, so only real edges stay
      vec2 e = px * mix(1.15, 1., aerial); float c = 1. / z;
      float l = 1. / dist(vUv - vec2(e.x, 0.)), r = 1. / dist(vUv + vec2(e.x, 0.)), t = 1. / dist(vUv + vec2(0., e.y)), b = 1. / dist(vUv - vec2(0., e.y));
      float ink = smoothstep(.02, .075, (abs(l + r - 2. * c) + abs(t + b - 2. * c)) / max(c, .0006));
      vec2 off = max(abs(at.xz) - vec2(20.5, 11.5), 0.); float out1 = length(off); // metres outside the court
      ink *= mix(mix(.85 * mix(1., .22, smoothstep(13., 32., z)), .12, smoothstep(1., 9., out1)), .72 * smoothstep(420., 90., z), aerial);
      vec4 raw = texture2D(map, vUv); float keep = 1. - raw.a; // players carry a mark in the alpha channel (polish.js): no ink around them, no blur, no mist, no other colours
      vec2 e2 = e * 1.6; ink *= min(raw.a, min(min(texture2D(map, vUv + vec2(e2.x, 0.)).a, texture2D(map, vUv - vec2(e2.x, 0.)).a), min(texture2D(map, vUv + vec2(0., e2.y)).a, texture2D(map, vUv - vec2(0., e2.y)).a)));
      // sharp in the middle, soft around it, like a lens close to a small model
      float lens = mix(smoothstep(4., 16., out1) * .4, smoothstep(.2, .52, abs(vUv.y - .47)) * .8 + smoothstep(170., 520., z) * .5, aerial) * blurry;
      if (sky) lens *= .4;
      vec3 col = mix(raw.rgb, texture2D(soft, vUv).rgb, clamp(lens, 0., .92));
      col = mix(col, shade * .32, ink * (1. - lens * .5));
      // mist that lies on the ground and drifts
      float D = z * len, up = ray.y / len, k = max(eye.y - base, 0.) / height;
      float fog = density * height * exp(-k) * (abs(up) < .0005 ? D / height : (1. - exp(-D * up / height)) / up);
      vec2 mp = at.xz; float drift = fbm(mp * .021 + uTime * vec2(.05, .018)) * 1.7 - .1;
      fog = 1. - exp(-max(fog, 0.) * mix(1., clamp(drift, .1, 1.8), aerial) - D * haze * (sky ? .12 : 1.));
      col = mix(col, mist, clamp(fog, 0., .8) * (sky ? .7 : 1.));
      // glow and colours
      vec3 g = texture2D(bright, vUv).rgb; col = 1. - (1. - col) * (1. - g * mix(.42, .62, aerial));
      float lum = dot(col, vec3(.3, .59, .11));
      col = mix(vec3(lum), col, mix(1.16, 1.02, smoothstep(5., 10., out1) * (1. - aerial))); // the stands get no extra colour
      col = mix(col, col * mix(shade * 1.5 + .3, vec3(1.), smoothstep(0., .5, lum)), .5); col *= mix(vec3(1.), warm * 1.04, smoothstep(.45, 1., lum) * .7);
      col = mix(col, smoothstep(0., 1., clamp(col, 0., 1.)), .38);
      // printed dots in the dark parts
      vec2 q = gl_FragCoord.xy / 5.5 * mat2(.866, .5, -.5, .866) * (px.y * 390. < 1.5 ? .75 : 1.); float dots = smoothstep(.5, .3, length(fract(q) - .5) * 1.25);
      col *= 1. - dots * .13 * smoothstep(.42, .08, lum);
      vec2 v = vUv - .5; col *= 1. - dot(v, v) * mix(.42, .62, aerial);
      col = mix(col, raw.rgb, keep * (1. - aerial));
      gl_FragColor = vec4(col + (hash2(gl_FragCoord.xy) - .5) * .016, 1.);
    }`, {
    map: u(null), depth: u(null), soft: u(null), bright: u(null), px: u(new THREE.Vector2()), eye: u(new THREE.Vector3()), rayX: u(new THREE.Vector3()), rayY: u(new THREE.Vector3()), rayZ: u(new THREE.Vector3()),
    mist: u(new THREE.Vector3()), shade: u(new THREE.Vector3()), warm: u(new THREE.Vector3()), near: u(0.3), far: u(1200), base: u(0), aerial: u(0), blurry: u(1), uTime: time, density: u(0), height: u(6), haze: u(0),
  });
  const goal = { density: 0, haze: 0, aerial: 0 };
  const pass = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  const free = () => { for (const t of [full, ...soft, ...bright]) t?.dispose(); full?.depthTexture?.dispose(); live?.dispose(); full = live = null; };
  const rgb = (v, hex) => { const c = new THREE.Color(hex); v.set(c.r, c.g, c.b); }; // this pass works with screen colours

  function size(w, h) {
    if (w === W && h === H && full) return;
    free(); W = w; H = h;
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding };
    full = new THREE.WebGLMultisampleRenderTarget(w, h, o); full.samples = 4;
    full.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const make = (q) => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / q)), Math.max(2, Math.round(h / q)), { ...o, depthBuffer: false }));
    soft = make(3); bright = make(6);
  }

  function spread(list, cut, rounds) {
    small.uniforms.map.value = full.texture; small.uniforms.cut.value = cut; small.uniforms.px.value.set(1 / list[0].width, 1 / list[0].height); pass(small, list[0]);
    for (let i = 0; i < rounds; i++) for (const q of [0, 1]) { blur.uniforms.map.value = list[q].texture; blur.uniforms.dir.value.set(q ? 0 : (1 + i) / list[0].width, q ? (1 + i) / list[0].height : 0); pass(blur, list[1 - q]); }
  }

  return {
    able,
    mood({ mist: [color, density, height, haze], shade, warm, base = 0, lens = 1 }, aerial, open) {
      const m = mix.uniforms;
      rgb(m.mist.value, color); rgb(m.shade.value, shade); rgb(m.warm.value, warm);
      goal.density = aerial ? density * 0.7 : open ? density * 0.1 : 0.0012; goal.haze = aerial ? haze * 0.7 : open ? haze * 0.6 : 0.0008; goal.aerial = aerial ? 1 : 0;
      m.height.value = height; m.blurry.value = lens; m.base.value = aerial || open ? base : 0;
    },
    blend(k) { for (const n of ['density', 'haze', 'aerial']) mix.uniforms[n].value += (goal[n] - mix.uniforms[n].value) * k; },
    render(world, camera, w, h) {
      size(w, h);
      mark.value = 1; renderer.setRenderTarget(full); renderer.render(world, camera); mark.value = 0; renderer.setRenderTarget(null);
      if (filming) { // a small copy for the video walls
        live = live || new THREE.WebGLRenderTarget(480, 222, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding, depthBuffer: false });
        small.uniforms.map.value = full.texture; small.uniforms.cut.value = 0; small.uniforms.px.value.set(1 / 480, 1 / 222); pass(small, live);
      }
      spread(soft, 0, 2); spread(bright, 0.8, 3);
      const m = mix.uniforms, e = camera.matrixWorld.elements, t = Math.tan(camera.fov * Math.PI / 360);
      m.map.value = full.texture; m.depth.value = full.depthTexture; m.soft.value = soft[0].texture; m.bright.value = bright[0].texture; m.px.value.set(1 / w, 1 / h).multiplyScalar(Math.max(1, h / 500));
      m.eye.value.setFromMatrixPosition(camera.matrixWorld); m.rayX.value.set(e[0], e[1], e[2]).multiplyScalar(t * camera.aspect); m.rayY.value.set(e[4], e[5], e[6]).multiplyScalar(t); m.rayZ.value.set(-e[8], -e[9], -e[10]);
      m.near.value = camera.near; m.far.value = camera.far;
      pass(mix, null);
    },
    free,
    film(on) { filming = on; if (!on) { live?.dispose(); live = null; } }, // only a hall with video walls needs it
    picture: () => live?.texture || null, // the last picture, small, for the video walls
  };
}

// The polished floor: the hall once more from below the floor, in half size. Layer 1 holds what the floor reflects.
export const MIRROR = 1;
export function createMirror(renderer) {
  const target = new THREE.WebGLRenderTarget(422, 195, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding });
  const cam = new THREE.PerspectiveCamera(); cam.layers.set(MIRROR); cam.rotation.order = 'YXZ';
  const uniforms = { uMirror: { value: target.texture }, uScreen: { value: new THREE.Vector2(1, 1) }, uGloss: { value: 0 } };
  const P = new THREE.Vector3();
  return {
    uniforms,
    // Is a player at x, z in the picture? The others need no second drawing.
    sees(main, x, z) { P.set(x, 0, z).project(main); return P.z < 1 && Math.abs(P.x) < 1.15 && Math.abs(P.y) < 1.3; },
    resize(w, h) { uniforms.uScreen.value.set(w, h); target.setSize(Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2))); },
    render(scene, eye) {
      cam.fov = eye.fov; cam.aspect = eye.aspect; cam.near = eye.near; cam.far = eye.far; cam.updateProjectionMatrix();
      cam.position.set(eye.position.x, -eye.position.y, eye.position.z); cam.rotation.set(-eye.rotation.x, eye.rotation.y, 0); cam.updateMatrixWorld();
      const auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need;
    },
  };
}
