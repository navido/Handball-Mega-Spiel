// The 3D world map: a painted comic world with a horizon, landmarks, mountains, clouds, the route and the plane.
// It has a scene and a camera of its own. The markers and texts belong to the ui; spots() says where they stand.
// All positions here are in units of the map (100 points). The shaders of atlas-paint.js turn them into metres.
import * as THREE from 'three';
import { along, PLACES, ROUND, ROUTE } from '../shared/map.js';
import { COUNTRIES, isOpen, nextCountry } from '../shared/world.js';
import { bakeLand, UNIT } from './atlas-data.js';
import { common, drop, KINDS, landMaterial, MAP_MOOD, propMaterial, ringMaterial, routeMaterial, SCALE, shadeMaterial } from './atlas-paint.js';
import { buildCloud, buildPlane, buildProps, buildShip } from './atlas-props.js';
import { clamp, smooth } from './geo.js';
import { makeNoise } from './noise.js';
import { skyMaterial } from './paint.js';

const FLY = 2.6, SWOOP = 1.5, PITCH = 1, FOV = 30; // seconds of the flight and of the camera move, angle of the camera
const X = (x) => (x - 500) / UNIT, Z = (y) => (y - 320) / UNIT, TURN = ROUND / UNIT;
const HORIZON = 0.8; // how far below the eye level the horizon of the bent world lies
const CLOCK = 3000; // seconds until the clock of the shaders starts again
const STEP = 1 / 31; // the calm sea needs no more than 30 pictures per second
export const panelOf = (w) => Math.min(w * 0.37, 330); // width of .hms-place in ui/css.js

// The path of a flight in the air
const lift = (leg) => clamp(Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]) / UNIT * 0.13, 0.24, 0.8);
function point(leg, t, out) {
  const [x, y] = along(leg, t);
  return out.set(X(x), 0.07 + lift(leg) * Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.8), Z(y) + 0.1);
}

// Where a cloud is after t seconds. laps: times around the world until the clock starts again, so that no cloud jumps then.
export function cloudX({ x, k, i, laps }, t) {
  if (!laps) return x + k * TURN + 0.34 * Math.sin(t * 0.3 + i * 2);
  const way = x + TURN / 2 + t * laps * TURN / CLOCK;
  return way - Math.floor(way / TURN) * TURN + (k - 0.5) * TURN;
}

export function createAtlas(renderer) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 2, 8, 1200), v = new THREE.Vector3(), ahead = new THREE.Vector3(), time = common.uTime;
  const add = (geometry, material, order = 0) => { const m = new THREE.Mesh(geometry, material); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const land = bakeLand();
  const picture = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const grain = picture(makeNoise(128), 128, 128); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; common.uNoise.value = grain;

  const sky = add(new THREE.SphereGeometry(300, 24, 16), skyMaterial(MAP_MOOD), -9); sky.scale.y = 0.13;

  const uOpen = { value: new Array(KINDS).fill(1) }, uPick = { value: new Array(KINDS).fill(0) };
  const uBase = { value: Array.from({ length: KINDS }, (_, i) => { const p = PLACES[COUNTRIES[i]?.id] || [0, 0]; return new THREE.Vector3(X(p[0]), 0, Z(p[1])); }) };
  const things = propMaterial({ uOpen, uPick, uBase }), props = buildProps(land);

  // the shadows of all fixed things, drawn once from above
  const shade = new THREE.WebGLRenderTarget(1120, 680, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const flat3 = new THREE.Scene(), press = new THREE.Mesh(props, shadeMaterial({ uOpen, uPick, uBase })), color = new THREE.Color(), alpha = renderer.getClearAlpha(); press.frustumCulled = false; flat3.add(press);
  renderer.getClearColor(color); renderer.setClearColor(0, 1); renderer.setRenderTarget(shade); renderer.clear(); renderer.render(flat3, cam); renderer.setRenderTarget(null); renderer.setClearColor(color, alpha); press.material.dispose();

  // land and sea in one plane. The world goes on at both sides, so the map has no edge.
  const plane0 = new THREE.PlaneGeometry(44, 16, 1, 90); plane0.rotateX(-Math.PI / 2); plane0.translate(0, 0, 1.5);
  add(plane0, landMaterial({ uLand: { value: picture(land.land, land.w, land.h) }, uShade: { value: shade.texture } }));
  for (const s of [0, -1, 1]) add(props, things).position.x = s * TURN;

  // soft dark spots below what moves, a ring at the chosen landmark
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
  const dark = ringMaterial(true), spot = (m, s, order) => { const o = add(flat, m, order); o.scale.set(s, 1, s * 0.6); return o; };
  const ring = spot(ringMaterial(false), 1.25, 3); ring.scale.z = 1.05;

  const ships = [['#ffffff', 350, 440, 0.5], ['#ff8a3a', 690, 540, 2.6], ['#ffd84a', 40, 430, 0.2], ['#ffffff', 960, 400, 3.4], ['#ff5d6c', 262, 180, 1.2]].map(([c, x, y, turn]) => { const m = add(buildShip(c), things); m.userData = { x: X(x), z: Z(y), turn }; m.scale.setScalar(1.7); return m; });
  // clouds. The wind carries those in the north and in the south around the world, the others float to and fro over the sea. The markers are always above them.
  const lumps = [buildCloud(7), buildCloud(99)];
  const clouds = [[318, 372, 0.7, 0.55], [40, 90, 0.8, 0.8], [690, 610, 0.7, 0.85], [420, 600, 0.6, 0.7], [985, 180, 0.9, 0.7], [20, 590, 0.6, 0.9], [270, 60, 0.7, 0.55], [700, 470, 0.6, 0.55], [1010, 610, 0.7, 0.8], [640, 10, 1, 0.7]].flatMap(([x, y, up, s], i) => [0, -1, 1].map((k) => {
    const m = add(lumps[i % 2], things); m.scale.setScalar(s); m.userData = { x: X(x), k, up, z: Z(y), i, laps: y < 100 || y > 580 ? 17 + i % 3 * 4 : 0 }; m.position.set(X(x) + k * TURN, up, Z(y));
    const d = spot(dark, s * 1.3, 2); d.position.set(m.position.x + up * 0.8, 0.02, m.userData.z - 0.2); m.userData.dark = d; return m;
  }));

  // the route: a band in the air for every leg
  const legs = ROUTE.map((leg) => {
    const pts = Array.from({ length: 33 }, (_, i) => point(leg, i / 32, new THREE.Vector3())), tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.03, 6);
    const m = routeMaterial(Math.round(Math.hypot(leg.b[0] - leg.a[0], leg.b[1] - leg.a[1]) / 17));
    for (const s of leg.over ? [0, -leg.over] : [0]) add(tube, m).position.x = s * TURN;
    return m.uniforms;
  });

  let plane = null, paint = '', twin = null, below = null, W = 844, H = 390, notch = 0, foot = 0, age = 9, flying = false, leg = -1, chosen = 0, landing = 1, waited = 9, fresh = true;
  const rest = { x: 0, z: 0, d: 12 };
  function place(x, z, d) {
    cam.position.set(x, Math.sin(PITCH) * d, z + Math.cos(PITCH) * d).multiplyScalar(SCALE); cam.rotation.set(-PITCH, 0, 0); cam.updateMatrixWorld();
    sky.position.copy(cam.position); sky.rotation.x = -HORIZON;
  }
  const pixel = (p) => { v.set(p.x, p.y - drop(p.z), p.z).multiplyScalar(SCALE).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  // The nearest camera that shows all markers beside the card.
  function fit() {
    const free = W - panelOf(W), box = [Math.max(44, notch + 34), 70, free - 34, H - 80 - foot];
    for (rest.d = 6; rest.d < 26; rest.d += 0.25) {
      let fits = false;
      for (let n = 0; n < 6; n++) {
        place(rest.x, rest.z, rest.d);
        let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
        for (const q of uBase.value.slice(0, COUNTRIES.length)) { const [x, y] = pixel(q); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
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
    mood: MAP_MOOD,
    // Is a new picture needed? Waves need 30 per second, a still map (reduced motion) needs one after every change.
    get due() { const yes = fresh || flying || landing < 1 || waited >= STEP; if (yes) { waited = 0; fresh = false; } return yes; },
    get moving() { return flying || landing < 1; },
    // left: width of the notch, bottom: height of the home bar. The markers keep away from both
    resize(w, h, left = 0, bottom = 0) { W = w; H = h; notch = left; foot = bottom; cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); fresh = true; },
    // fly: the plane comes from the country before. open: the map has just been opened, the camera glides down.
    set({ progress, chosen: id, color = '#ff7a1a', fly = false, open = false, calm = false }) {
      const next = COUNTRIES.findIndex((c) => c.id === nextCountry(progress)), done = !!progress.stars[COUNTRIES[next].id];
      chosen = Math.max(0, COUNTRIES.findIndex((c) => c.id === id));
      COUNTRIES.forEach((c, i) => { uOpen.value[i] = isOpen(progress, c.id) ? 1 : 0; });
      leg = done ? -1 : next - 1;
      legs.forEach((u, i) => { u.uState.value = i === leg ? 2 : isOpen(progress, ROUTE[i].id) ? 1 : 0; });
      if (open) { age = 0; flying = fly && leg >= 0 && !calm; landing = calm ? 1 : 0; }
      fresh = true;
      if (paint !== color) {
        paint = color;
        if (plane) { plane.geometry.dispose(); plane.geometry = twin.geometry = buildPlane(color); } else {
          const p = buildPlane(color); plane = new THREE.Mesh(p, things); twin = new THREE.Mesh(p, things); below = spot(dark, 0.42, 2);
          for (const m of [plane, twin]) { m.scale.setScalar(1.6); m.rotation.order = 'YXZ'; m.frustumCulled = false; scene.add(m); }
        }
      }
    },
    update(dt, calm) {
      age += dt; if (!calm) { time.value = (time.value + dt) % CLOCK; waited += dt; }
      // the chosen landmark grows once and then stands still: a size that never rests makes fine lattice flicker
      for (let i = 0; i < COUNTRIES.length; i++) uPick.value[i] += ((i === chosen ? 1 : 0) - uPick.value[i]) * (calm ? 1 : 1 - Math.exp(-dt * 11));
      const b = uBase.value[chosen]; ring.position.set(b.x, 0.03, b.z);
      for (const m of clouds) { const u = m.userData, x = cloudX(u, time.value); u.dark.position.x += x - m.position.x; m.position.x = x; m.position.y = u.up + 0.03 * Math.sin(time.value * 0.5 + u.i); }
      for (const s of ships) { const t = time.value * 0.05 + s.userData.turn; s.position.set(s.userData.x + Math.sin(t) * 0.32, 0.015 * Math.sin(time.value * 1.6 + s.userData.turn), s.userData.z + Math.cos(t * 0.8) * 0.1); s.rotation.set(0.07 * Math.sin(time.value * 1.3 + s.userData.turn), Math.cos(t) > 0 ? 0.15 : Math.PI - 0.15, 0.04 * Math.sin(time.value * 1.9)); }
      if (plane) {
        plane.visible = twin.visible = below.visible = leg >= 0;
        if (leg >= 0) {
          const q = flying ? clamp((age - 0.35) / FLY, 0, 1) : 1; if (q >= 1) flying = false;
          const t = 0.03 + 0.84 * q * q * (3 - 2 * q), r = ROUTE[leg];
          point(r, t, plane.position); point(r, t + 0.02, ahead);
          const dx = ahead.x - plane.position.x, dy = ahead.y - plane.position.y, dz = ahead.z - plane.position.z;
          plane.rotation.set(calm ? 0 : 0.14 * Math.sin(time.value * 1.7), Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) * 0.8);
          plane.position.y += 0.07 + (calm ? 0 : 0.02 * Math.sin(time.value * 2.3));
          if (r.over && Math.abs(plane.position.x) > TURN / 2) plane.position.x -= r.over * TURN; // once around the world
          twin.position.copy(plane.position); twin.position.x -= Math.sign(plane.position.x) * TURN; twin.rotation.copy(plane.rotation);
          below.position.set(plane.position.x + plane.position.y * 0.6, 0.025, plane.position.z - 0.1);
          legs[leg].uDraw.value = flying ? t : 1;
        }
      }
      // the camera comes down to its place and then stands still, so that the markers are easy to hit
      landing = Math.min(1, calm ? 1 : age / SWOOP);
      const e = 1 - (1 - landing) ** 3, home = uBase.value[chosen];
      place(rest.x + (home.x - rest.x) * 0.55 * (1 - e), rest.z + (home.z - rest.z) * 0.55 * (1 - e), rest.d * (0.62 + 0.38 * e));
      cam.rotation.x = -PITCH + 0.16 * (1 - smooth(0, 1, e)); cam.updateMatrixWorld();
      for (const m of clouds) { const [x] = pixel(m.position); m.visible = m.userData.dark.visible = x > -140 && x < W - panelOf(W) + 140; } // nobody sees the others, and every one is a draw call
      spots.forEach((s, i) => { ahead.copy(uBase.value[i]); ahead.z += 0.44; [s.x, s.y] = pixel(ahead); });
    },
  };
}
