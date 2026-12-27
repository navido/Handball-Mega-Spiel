// The 3D world map: land with mountains and shadows, a moving sea, clouds, a landmark per country, the route and the plane.
// It has a scene and a camera of its own. The markers and texts belong to the ui; spots() says where they stand.
import * as THREE from 'three';
import { along, PLACES, ROUND, ROUTE } from '../shared/map.js';
import { COUNTRIES, isOpen, nextCountry } from '../shared/world.js';
import { bakeLand, UNIT } from './atlas-data.js';
import { buildPlane, buildProps, buildShip } from './atlas-props.js';
import { clamp, linear, smooth } from './geo.js';
import { makeNoise } from './noise.js';

const FLY = 2.6, SWOOP = 1.5, PITCH = 0.98, FOV = 30; // seconds of the flight and of the camera move, angle of the camera
const SUN = new THREE.Vector3(-1.15, 1.25, -0.75).normalize();
const X = (x) => (x - 500) / UNIT, Z = (y) => (y - 320) / UNIT;
export const panelOf = (w) => Math.min(w * 0.37, 330); // width of .hms-place in ui/css.js

// Clouds and their shadows: the same picture in both shaders
const CLOUDS = `uniform sampler2D uNoise; uniform float uTime;
  float cloudAt(vec2 p) { vec2 q = p * .052 + vec2(uTime * .0032, uTime * .0011);
    float n = texture2D(uNoise, q).r * .62 + texture2D(uNoise, q * 2.7 + .3).r * .28 + texture2D(uNoise, q * 7.1 + vec2(uTime * .002, 0.)).g * .1;
    return smoothstep(.6, .8, n); }`;
const HAZE = 'vec3 haze(vec3 c, float z) { return mix(c, vec3(.42, .72, .93), .75 * smoothstep(-2.6, -7.5, z)); }';

const landMaterial = (uniforms) => new THREE.ShaderMaterial({
  uniforms,
  vertexShader: 'attribute vec2 at; varying vec2 vAt; varying vec3 vP; void main() { vAt = at; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `uniform sampler2D uColor, uShape; uniform vec3 uSun; varying vec2 vAt; varying vec3 vP; ${CLOUDS} ${HAZE}
    void main() {
      vec4 color = texture2D(uColor, vAt), shape = texture2D(uShape, vAt);
      vec3 eye = normalize(cameraPosition - vP);
      float inMap = step(0., vAt.x) * step(vAt.x, 1.) * step(0., vAt.y) * step(vAt.y, 1.), coast = shape.b * inMap, wide = shape.a * inMap;
      float shade = 1. - .3 * cloudAt(vP.xz + vec2(.75, .5)), light = mix(1., color.a, inMap) * shade;
      // land
      vec2 grain = texture2D(uNoise, vP.xz * .9).ba - .5;
      vec3 n = normalize(vec3(-(shape.r * 255. - 128.) / 50. + grain.x * .55, 1., -(shape.g * 255. - 128.) / 50. + grain.y * .55));
      float sun = max(dot(n, uSun), 0.);
      vec3 base = pow(color.rgb, vec3(2.2)), land = base * (vec3(1.5, 1.36, 1.1) * sun * light + vec3(.26, .36, .56) * (.65 + .35 * n.y));
      land += vec3(1., .95, .8) * pow(1. - max(dot(n, eye), 0.), 4.) * .12;
      // sea: turquoise near the coast, dark blue outside, two sheets of waves, sparks of the sun, surf
      vec2 w = vP.xz * .55; vec2 a = texture2D(uNoise, w + vec2(uTime * .012, uTime * .006)).ba, b = texture2D(uNoise, w * 1.7 - vec2(uTime * .01, -uTime * .013)).ba;
      vec3 m = normalize(vec3((a.x + b.x - 1.) * .75, 1., (a.y + b.y - 1.) * .75));
      float swell = texture2D(uNoise, vP.xz * .09 + uTime * .003).r;
      vec3 sea = mix(vec3(.006, .075, .25), vec3(.012, .17, .42), swell);
      sea = mix(sea, vec3(.02, .42, .6), smoothstep(.0, .22, wide)); sea = mix(sea, vec3(.16, .74, .74), smoothstep(.16, .48, wide));
      sea *= .62 + .5 * light * (.7 + .5 * max(dot(m, uSun), 0.));
      float glance = pow(1. - max(dot(m, eye), 0.), 3.); sea = mix(sea, vec3(.4, .7, .95), .5 * glance);
      sea += vec3(1., .93, .75) * light * (pow(max(dot(m, normalize(uSun + eye)), 0.), 160.) * .9);
      float ring = wide * 15. - uTime * .55 + swell * 2.5, surf = smoothstep(.8, .97, sin(ring)) * smoothstep(.1, .32, wide) * .4;
      surf += smoothstep(.3, .47, coast + (a.x - .5) * .35) * .85;
      sea = mix(sea, vec3(.95, 1., 1.) * (.6 + .4 * light), clamp(surf, 0., 1.));
      vec3 c = mix(sea, land, smoothstep(.47, .53, coast));
      gl_FragColor = vec4(haze(c, vP.z), 1.);
      #include <encodings_fragment>
    }`,
});

// Landmarks, trees, ships, plane. uOpen: 0 = closed (cool and grey), 1 = open. uPick grows the chosen landmark.
const propMaterial = (uniforms) => new THREE.ShaderMaterial({
  uniforms, side: THREE.FrontSide,
  vertexShader: `attribute vec3 color; attribute float gloss; uniform float uOpen[10], uPick[10]; uniform vec3 uBase[10]; varying vec3 vC, vN, vP; varying float vOpen;
    void main() { int i = int(gloss + .5); float pick = 0., open = 1.; vec3 base = vec3(0.);
      for (int k = 0; k < 10; k++) if (k == i) { pick = uPick[k]; open = uOpen[k]; base = uBase[k]; }
      vec3 q = position; if (i < 9) q = base + (q - base) * vec3(1. + pick * .25, 1. + pick * .38, 1. + pick * .25);
      vec4 p = modelMatrix * vec4(q, 1.); vC = color; vOpen = open; vP = p.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `uniform vec3 uSun; varying vec3 vC, vN, vP; varying float vOpen; ${HAZE}
    void main() { vec3 n = normalize(vN), eye = normalize(cameraPosition - vP); float sun = max(dot(n, uSun), 0.);
      vec3 base = mix(vec3(dot(vC, vec3(.3, .55, .15))) * vec3(.34, .42, .62) + .02, vC, vOpen);
      vec3 c = base * (vec3(1.42, 1.28, 1.04) * sun + vec3(.34, .44, .62) * (.7 + .3 * n.y)); c += vec3(1., .9, .7) * pow(1. - max(dot(n, eye), 0.), 3.) * .16 * vOpen;
      gl_FragColor = vec4(haze(c, vP.z), 1.);
      #include <encodings_fragment>
    }`,
});

const ringMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uSoft: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uTime, uSoft; varying vec2 vUv; void main() { float r = length(vUv), t = fract(uTime * .5);
      float a = uSoft > .5 ? .5 * (1. - smoothstep(.1, 1., r)) : (smoothstep(.09, .0, abs(r - .62)) + smoothstep(.07, .0, abs(r - .62 - t * .36)) * (1. - t)) + .28 * (1. - smoothstep(.0, .62, r));
      gl_FragColor = vec4(uSoft > .5 ? vec3(.01, .04, .1) : vec3(1., .66, .06), clamp(a, 0., 1.));
      #include <encodings_fragment>
    }`,
});

// The path of a flight in the air
const lift = (leg) => clamp(Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]) / UNIT * 0.13, 0.22, 0.75);
function point(leg, t, out) {
  const [x, y] = along(leg, t), up = Math.sin(t * Math.PI);
  return out.set(X(x), 0.14 + lift(leg) * Math.pow(Math.max(0, up), 0.8), Z(y) + 0.02);
}

export function createAtlas() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 2, 0.5, 60), v = new THREE.Vector3(), ahead = new THREE.Vector3();
  scene.background = new THREE.Color(0.42, 0.72, 0.93);
  const land = bakeLand(), time = { value: 0 }, sun = { value: SUN };
  const picture = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const grain = picture(makeNoise(128), 128, 128); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true;

  // land and sea in one mesh. The world goes on at both sides, so the map has no edge.
  const nx = 230, ny = 148, pos = new Float32Array((nx + 1) * (ny + 1) * 3), at = new Float32Array((nx + 1) * (ny + 1) * 2), index = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, x = i / nx * ROUND - 60, y = j / ny * 640;
    pos.set([X(x), Math.max(0, land.heightAt(x, y)), Z(y)], k * 3); at.set([x / 1000, y / 640], k * 2);
    if (i < nx && j < ny) index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.BufferAttribute(at, 2)); g.setIndex(index);
  const ground = landMaterial({ uColor: { value: picture(land.color, land.w, land.h) }, uShape: { value: picture(land.shape, land.w, land.h) }, uNoise: { value: grain }, uTime: time, uSun: sun });
  const far = new THREE.PlaneGeometry(70, 60); far.rotateX(-Math.PI / 2); far.setAttribute('at', new THREE.BufferAttribute(new Float32Array(8).fill(-1), 2)); // only sea
  const deep = new THREE.Mesh(far, ground); deep.position.y = -0.02; scene.add(deep);

  const uOpen = { value: new Array(10).fill(1) }, uPick = { value: new Array(10).fill(0) };
  const uBase = { value: Array.from({ length: 10 }, (_, i) => { const p = PLACES[COUNTRIES[i]?.id] || [0, 0]; return new THREE.Vector3(X(p[0]), Math.max(0, land.heightAt(p[0], p[1])), Z(p[1]) - 0.06); }) };
  const things = propMaterial({ uOpen, uPick, uBase, uSun: sun }), props = buildProps(land);
  for (const s of [0, -1, 1]) for (const [geo, mat] of [[g, ground], [props, things]]) { const m = new THREE.Mesh(geo, mat); m.position.x = s * ROUND / UNIT; scene.add(m); }

  // soft dark spots below the landmarks, a ring at the chosen one
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
  const dark = ringMaterial(); dark.uniforms.uSoft.value = 1;
  const spot = (m, x, z, y, s, order) => { const o = new THREE.Mesh(flat, m); o.position.set(x, y, z); o.scale.setScalar(s); o.renderOrder = order; scene.add(o); return o; };
  for (const b of uBase.value.slice(0, 9)) spot(dark, b.x + 0.1, b.z + 0.05, b.y + 0.04, 1, 2);
  const gold = ringMaterial(); gold.depthTest = false; const ring = spot(gold, 0, 0, 0, 1.5, 3);

  const ships = [['#ffffff', 378, 480, 0.5], ['#ff9a4a', 690, 556, 2.6], ['#ffe27a', 60, 430, 0.2], ['#ffffff', 938, 400, 3.4]].map(([c, x, y, turn]) => { const m = new THREE.Mesh(buildShip(c), things); m.userData = { x: X(x), z: Z(y), turn }; m.scale.setScalar(1.15); scene.add(m); return m; });

  // the route: a band in the air for every leg
  const legs = ROUTE.map((leg) => {
    const pts = Array.from({ length: 33 }, (_, i) => point(leg, i / 32, new THREE.Vector3())), tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.024, 6);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uState: { value: 0 }, uTime: time, uDraw: { value: 1 }, uLong: { value: leg.a && Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]) / 13 } },
      vertexShader: 'varying float vT; varying vec3 vN; uniform float uState; void main() { vT = uv.x; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .012 * step(1.5, uState), 1.); }',
      fragmentShader: `uniform float uState, uTime, uDraw, uLong; varying float vT; varying vec3 vN; void main() {
          float dash = smoothstep(.32, .4, abs(fract(vT * uLong) - .5) + .1), light = .75 + .35 * vN.y, flow = pow(.5 + .5 * sin(vT * uLong * .8 - uTime * 5.), 6.);
          vec4 c = uState < .5 ? vec4(vec3(1.), .5 * dash) : uState < 1.5 ? vec4(vec3(1., .62, .07) * light, .92 * dash) : vec4(mix(vec3(1., .58, .04) * light, vec3(1., .95, .6), flow), 1.);
          if (uState > 1.5 && vT > uDraw) discard;
          gl_FragColor = c;
          #include <encodings_fragment>
        }`,
    });
    for (const s of leg.over ? [0, -leg.over] : [0]) { const o = new THREE.Mesh(tube, m); o.position.x = s * ROUND / UNIT; o.renderOrder = 4; scene.add(o); }
    return m.uniforms;
  });

  const sky = new THREE.PlaneGeometry(26, 14); sky.rotateX(-Math.PI / 2);
  const clouds = new THREE.Mesh(sky, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uNoise: { value: grain }, uTime: time },
    vertexShader: 'varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: `varying vec3 vP; ${CLOUDS} void main() { float c = cloudAt(vP.xz), lit = c - cloudAt(vP.xz + vec2(-.16, -.11)); gl_FragColor = vec4(mix(vec3(.66, .77, .93), vec3(1.), smoothstep(-.25, .25, lit + .1)), c * .5);
      #include <encodings_fragment>
    }`,
  })); clouds.position.y = 1.05; clouds.renderOrder = 6; scene.add(clouds);

  let plane = null, paint = '', twin = null, shade = null, W = 844, H = 390, age = 9, flying = false, leg = -1, chosen = 0, landing = 1;
  const rest = { x: 0, z: 0, d: 12 };
  function place(x, z, d) {
    cam.position.set(x, Math.sin(PITCH) * d, z + Math.cos(PITCH) * d); cam.rotation.set(-PITCH, 0, 0); cam.updateMatrixWorld();
  }
  const pixel = (p) => { v.copy(p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  // The nearest camera that shows all nine markers beside the card.
  function fit() {
    const free = W - panelOf(W), box = [40, 52, free - 40, H - 46];
    for (rest.d = 6; rest.d < 26; rest.d += 0.25) {
      let fits = false;
      for (let n = 0; n < 6; n++) {
        place(rest.x, rest.z, rest.d);
        let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
        for (const q of uBase.value.slice(0, 9)) { const [x, y] = pixel(q); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
        fits = r - l <= box[2] - box[0] && b - t <= box[3] - box[1];
        const metre = 2 * Math.tan(FOV * Math.PI / 360) * rest.d / H; // about one pixel in the middle of the picture
        rest.x += ((l + r) / 2 - (box[0] + box[2]) / 2) * metre; rest.z += ((t + b) / 2 - (box[1] + box[3]) / 2) * metre / Math.sin(PITCH);
      }
      if (fits) return;
    }
  }
  const spots = COUNTRIES.map((c) => ({ id: c.id, x: 0, y: 0 }));

  return {
    scene, cam, spots,
    get moving() { return flying || landing < 1; },
    resize(w, h) { W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); },
    // fly: the plane comes from the country before. open: the map has just been opened, the camera glides down.
    set({ progress, chosen: id, color = '#ff7a1a', fly = false, open = false, calm = false }) {
      const next = COUNTRIES.findIndex((c) => c.id === nextCountry(progress)), done = !!progress.stars[COUNTRIES[next].id];
      chosen = Math.max(0, COUNTRIES.findIndex((c) => c.id === id));
      COUNTRIES.forEach((c, i) => { uOpen.value[i] = isOpen(progress, c.id) ? 1 : 0; });
      leg = done ? -1 : next - 1;
      legs.forEach((u, i) => { u.uState.value = i === leg ? 2 : isOpen(progress, ROUTE[i].id) ? 1 : 0; });
      if (open) { age = 0; flying = fly && leg >= 0 && !calm; landing = calm ? 1 : 0; }
      if (paint !== color) {
        paint = color;
        if (plane) { plane.geometry.dispose(); plane.geometry = twin.geometry = buildPlane(color); } else {
          const p = buildPlane(color); plane = new THREE.Mesh(p, things); twin = new THREE.Mesh(p, things); shade = spot(dark, 0, 0, 0, 0.42, 2);
          for (const m of [plane, twin]) { m.scale.setScalar(1.5); m.rotation.order = 'YXZ'; scene.add(m); }
        }
      }
    },
    update(dt, calm) {
      age += dt; time.value = (time.value + (calm ? 0 : dt)) % 3000; gold.uniforms.uTime.value = calm ? 0.4 : time.value;
      for (let i = 0; i < 9; i++) uPick.value[i] += ((i === chosen ? 1 + (calm ? 0 : 0.07 * Math.sin(time.value * 3.2)) : 0) - uPick.value[i]) * (calm ? 1 : 1 - Math.exp(-dt * 11));
      const b = uBase.value[chosen]; ring.position.set(b.x, b.y + 0.05, b.z + 0.06);
      for (const s of ships) { const t = time.value * 0.05 + s.userData.turn; s.position.set(s.userData.x + Math.sin(t) * 0.32, 0.015 * Math.sin(time.value * 1.6 + s.userData.turn), s.userData.z + Math.cos(t * 0.8) * 0.1); s.rotation.set(0.07 * Math.sin(time.value * 1.3 + s.userData.turn), Math.cos(t) > 0 ? 0.15 : Math.PI - 0.15, 0.04 * Math.sin(time.value * 1.9)); }
      if (plane) {
        plane.visible = twin.visible = shade.visible = leg >= 0;
        if (leg >= 0) {
          const q = flying ? clamp((age - 0.35) / FLY, 0, 1) : 1; if (q >= 1) flying = false;
          const t = 0.03 + 0.79 * q * q * (3 - 2 * q), r = ROUTE[leg];
          point(r, t, plane.position); point(r, t + 0.02, ahead);
          const dx = ahead.x - plane.position.x, dy = ahead.y - plane.position.y, dz = ahead.z - plane.position.z;
          plane.rotation.set(calm ? 0 : 0.14 * Math.sin(time.value * 1.7), Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) * 0.8);
          plane.position.y += 0.07 + (calm ? 0 : 0.02 * Math.sin(time.value * 2.3));
          if (r.over && Math.abs(plane.position.x) > ROUND / UNIT / 2) plane.position.x -= r.over * ROUND / UNIT; // once around the world
          twin.position.copy(plane.position); twin.position.x -= Math.sign(plane.position.x) * ROUND / UNIT; twin.rotation.copy(plane.rotation);
          shade.position.set(plane.position.x + 0.16, 0.06 + Math.max(0, land.heightAt(plane.position.x * UNIT + 500, plane.position.z * UNIT + 320)), plane.position.z + 0.12);
          legs[leg].uDraw.value = flying ? t : 1;
        }
      }
      // the camera comes down to its place and then stands still, so that the markers are easy to hit
      landing = Math.min(1, calm ? 1 : age / SWOOP);
      const e = 1 - (1 - landing) ** 3, home = uBase.value[chosen];
      place(rest.x + (home.x - rest.x) * 0.55 * (1 - e), rest.z + (home.z - rest.z) * 0.55 * (1 - e), rest.d * (0.62 + 0.38 * e));
      cam.rotation.x = -PITCH + 0.16 * (1 - smooth(0, 1, e)); cam.updateMatrixWorld();
      spots.forEach((s, i) => { v.copy(uBase.value[i]); v.z += 0.26; [s.x, s.y] = pixel(v); });
    },
  };
}
