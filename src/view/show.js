// The light show: spotlights while the teams come in, camera flashes in the crowd, and the colour of the scorers over the stands.
// Nothing here is drawn while nothing happens. With reduced motion all of it is off.
import * as THREE from 'three';
import { INTRO } from '../shared/intro.js';
import { smooth } from './geo.js';
import { DARKEST, TOSS_DARK } from './light.js';

const PI = Math.PI, SPOTS = 6, GOAL_TIME = 2.2, FADE = 0.8; // seconds until full light when the match starts

// 0 = full light, 1 = the darkest moment of the show. t = seconds of the intro. It stays dark to the end, because the coin toss follows
export function showLevel(t, open = false, night = 0) {
  if (!(t >= INTRO.inside)) return 0;
  return open ? (night ? 0.75 : 0.4) * smooth(INTRO.inside, INTRO.inside + 0.6, t) : 1; // the camera dives into an open stadium, but cuts into a hall
}
export const dimOf = (level) => 1 - (1 - DARKEST) * level;

// Strength of the colour over the stands, t = seconds since the goal.
export const sweepLevel = (t) => (t >= 0 && t < GOAL_TIME ? smooth(0, 0.35, t) * (1 - smooth(1.3, GOAL_TIME, t)) : 0);

// Colour of a lamp for a shirt: as bright as possible, a black shirt gives white light.
export function lampColor(hex, out = new THREE.Vector3()) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255 + 0.06), top = Math.max(...c);
  return out.set(c[0] / top, c[1] / top, c[2] / top);
}

// Which seat flashes when. Never two flashes in the same place within half a second, so nothing flickers.
export const FLASH = { slots: 28, rate: 16, near: 4, pause: 0.5, life: 0.2 };
export function createFlashes(random = Math.random) {
  const data = new Float32Array(FLASH.slots * 4).fill(-99); // x, y, z, time of the flash
  let seats = [], due = 0, next = 0;
  const free = (x, z, clock) => {
    for (let i = 0; i < FLASH.slots; i++) if (clock - data[i * 4 + 3] < FLASH.pause && Math.hypot(data[i * 4] - x, data[i * 4 + 2] - z) < FLASH.near) return false;
    return true;
  };
  return {
    data,
    setSeats(list) { seats = list; data.fill(-99); },
    // Returns the slot of a new flash, or -1. rate = flashes per second in the whole hall
    update(clock, dt, rate) {
      due = rate > 0 ? Math.min(1.5, due + dt * Math.min(rate, FLASH.rate)) : 0;
      if (due < 1 || !seats.length) return -1;
      due -= 1;
      for (let i = 0; i < 6; i++) {
        const s = seats[Math.min(seats.length - 1, Math.floor(random() * seats.length))], x = s[0] + Math.sin(s[3]) * 0.4, z = s[2] + Math.cos(s[3]) * 0.4;
        if (!free(x, z, clock)) continue;
        const k = next; next = (next + 1) % FLASH.slots;
        data[k * 4] = x; data[k * 4 + 1] = s[1] + 1.05; data[k * 4 + 2] = z; data[k * 4 + 3] = clock;
        return k;
      }
      return -1;
    },
  };
}

// A surface just above the heads of the crowd. It carries the moving spots. way.x = metres along the stands, 0 behind the goal
function veilGeometry(heightAt) {
  const FX = 25.18, FZ = 15.18, line = [], pos = [], way = [], idx = [];
  const half = 15.1, arc = 5.5, turn = 5; // half of the far side, length of a corner
  line.push([-16, -FZ, 0, -1, -half - arc - 41.18]);
  for (let i = 0; i <= turn; i++) { const a = i / turn * PI / 2; line.push([FX, -FZ, Math.sin(a), -Math.cos(a), -half - arc * (1 - i / turn)]); }
  for (let i = line.length - 1; i >= 0; i--) { const [x, z, dx, dz, s] = line[i]; line.push([x, -z, dx, -dz, -s]); }
  const rows = [-0.2, 0.05, 1, 2, 3, 4, 5, 6, 7.2];
  for (const [x, z, dx, dz, s] of line) for (const d of rows) { pos.push(x + dx * d, d < 0 ? 1 : heightAt(d + 0.5) + 1.75, z + dz * d); way.push(s, Math.max(0, d) / 7.2); }
  const n = rows.length;
  for (let i = 0; i < line.length - 1; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 2)); g.setIndex(idx);
  return g;
}

// One cone and one square on the floor per spotlight. spot = x of the lamp, side, number, 0 at the lamp and 1 on the floor
function beamGeometry() {
  const pos = [], spot = [], idx = [], n = 14;
  for (let i = 0; i < SPOTS; i++) {
    const k = pos.length / 3;
    for (let q = 0; q <= n; q++) for (const e of [0, 1]) { const a = q / n * PI * 2; pos.push(Math.cos(a), 0, Math.sin(a)); spot.push(-6 + (i >> 1) * 11, i % 2 ? 1 : -1, i, e); }
    for (let q = 0; q < n; q++) { const a = k + q * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('spot', new THREE.Float32BufferAttribute(spot, 4)); g.setIndex(idx);
  return g;
}
function poolGeometry() {
  const pos = [], spot = [], idx = [];
  for (let i = 0; i < SPOTS; i++) {
    const k = i * 4;
    for (const [x, z] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { pos.push(x, 0, z); spot.push(0, 0, i, 1); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('spot', new THREE.Float32BufferAttribute(spot, 4)); g.setIndex(idx);
  return g;
}

// Light is added to the picture. The alpha channel stays as it is, because it holds the mark of the players (post.js).
// Where spotlight i shines during the coin toss -> [x, z, radius]. First they search the hall, then they meet in the middle.
// scene 0: all six around the centre. 1: three for each team. 2: a tight star, seen from above. At the end the winner gets them all.
export function tossAim(i, { scene, t, winner, z }, out = []) {
  const wide = 1 - smooth(0.3, 1.9, t), a = i * PI / 3 + t * 0.25, side = i % 2 ? 1 : -1;
  const near = winner !== null ? [0, z, 1.7] : scene === 1 ? [0.35 + ((i >> 1) - 1) * 0.6, side * 1.1, 1.9] : scene === 2 ? [0.4 + Math.cos(a) * 0.15, Math.sin(a) * 0.15, 2.5] : [0.35 + Math.cos(a) * 0.7, Math.sin(a) * 0.9, 2];
  out[0] = near[0] + Math.sin(t * 2.1 + i * 1.7) * 9 * wide; out[1] = near[1] + Math.cos(t * 1.7 + i * 2.1) * 6 * wide; out[2] = near[2];
  return out;
}
const COLORED = [0.15, 1, 0.3]; // how much of the team colours the light has in each scene
// Strength of the spots on the floor: full while they search, weaker when several lie on top of each other
const poolPower = ({ scene, t, winner }) => 0.95 + ((winner !== null ? 0.4 : [0.5, 0.75, 0.36][scene]) - 0.95) * smooth(0.8, 1.9, t);

const light = (src) => ({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: src, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });

export function createShow(scene) {
  const u = (value) => ({ value });
  const power = u(0), pool = u(0), tint = u(1), spot = [], a = u(new THREE.Vector3(1, 1, 1)), b = u(new THREE.Vector3(1, 1, 1)), aim = u(Array.from({ length: SPOTS }, () => new THREE.Vector3(0, 0, 2.6))), lamp = u(new THREE.Vector2(12.2, 9));
  const add = (geometry, material, order) => { const m = new THREE.Mesh(geometry, material); m.frustumCulled = false; m.visible = false; m.renderOrder = order; scene.add(m); return m; };
  const head = `attribute vec4 spot; uniform vec3 uAim[${SPOTS}]; uniform vec3 uA, uB; varying vec3 vTint;`;

  // the pools multiply the floor, so the wood and the lines stay visible in them
  const pools = add(poolGeometry(), new THREE.ShaderMaterial({
    ...light(THREE.DstColorFactor), uniforms: { uAim: aim, uA: a, uB: b, uPower: pool, uTint: tint },
    vertexShader: `${head} varying vec2 vUv; void main() { vec3 q = uAim[int(spot.z + .5)]; vUv = position.xz; vTint = mix(uA, uB, mod(spot.z, 2.)); gl_Position = projectionMatrix * viewMatrix * vec4(q.x + position.x * q.z, .02, q.y + position.z * q.z, 1.); }`,
    fragmentShader: 'uniform float uPower, uTint; varying vec3 vTint; varying vec2 vUv; void main() { gl_FragColor = vec4(mix(vec3(1.), vTint, .45 * uTint) * (1. - smoothstep(.45, 1., length(vUv))) * uPower, 1.); }',
  }), 0);
  const beams = add(beamGeometry(), new THREE.ShaderMaterial({
    ...light(THREE.OneFactor), uniforms: { uAim: aim, uA: a, uB: b, uPower: power, uTint: tint, uLamp: lamp },
    vertexShader: `${head} uniform vec2 uLamp; varying vec3 vN, vE, vAcross; varying float vEnd;
      void main() {
        vec3 q = uAim[int(spot.z + .5)], from = vec3(spot.x, uLamp.x, spot.y * uLamp.y), to = vec3(q.x, 0., q.y);
        vec3 p = mix(from, to, spot.w) + position * mix(.3, q.z, spot.w), axis = normalize(to - from);
        vN = position - axis * dot(position, axis); vE = cameraPosition - p; vAcross = vE - axis * dot(vE, axis); vEnd = spot.w; vTint = mix(uA, uB, mod(spot.z, 2.));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform float uPower, uTint; varying vec3 vTint, vN, vE, vAcross; varying float vEnd;
      void main() { float f = abs(dot(normalize(vN), normalize(vAcross))); // bright in the middle, also when the camera looks along the beam
        gl_FragColor = vec4(mix(vec3(1., .96, .86), vTint, .4 * uTint) * f * f * .24 * (1. - vEnd * vEnd) * uPower * smoothstep(1.5, 7., length(vE)), 1.); }`,
  }), 8);

  const veilA = u(new THREE.Vector3(1, 1, 1)), veilB = u(new THREE.Vector3(1, 1, 1)), veilPower = u(0), move = u(0);
  const veil = add(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    ...light(THREE.OneFactor), uniforms: { uA: veilA, uB: veilB, uPower: veilPower, uMove: move },
    vertexShader: 'attribute vec2 way; varying vec2 vWay; void main() { vWay = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uA, uB; uniform float uPower, uMove; varying vec2 vWay;
      float spot(float x, float y) { vec2 d = vec2((vWay.x - x) / 6.5, (vWay.y - y) / .42); return exp(-dot(d, d)); }
      void main() {
        float s = sin(uMove * 1.7), c = cos(uMove * 1.3);
        vec3 col = uA * (spot(-9. + s * 11., .5 + .2 * c) + spot(30. - c * 13., .4)) + uB * (spot(9. - s * 11., .5 - .2 * c) + spot(-30. + c * 13., .4));
        gl_FragColor = vec4(min(col, vec3(1.)) * uPower, 1.);
      }`,
  }), 8);

  const flashes = createFlashes(), clock = u(0), quad = new THREE.PlaneGeometry(1, 1), fg = new THREE.InstancedBufferGeometry();
  fg.index = quad.index; fg.setAttribute('position', quad.attributes.position); fg.instanceCount = FLASH.slots;
  const slots = new THREE.InstancedBufferAttribute(flashes.data, 4); slots.setUsage(THREE.DynamicDrawUsage); fg.setAttribute('flash', slots);
  const sparks = add(fg, new THREE.ShaderMaterial({
    ...light(THREE.OneFactor), uniforms: { uClock: clock },
    vertexShader: `attribute vec4 flash; uniform float uClock; varying vec2 vUv; varying float vOn;
      void main() {
        float age = uClock - flash.w; vOn = step(0., age) * smoothstep(-.02, .03, age) * (1. - smoothstep(.06, ${FLASH.life.toFixed(2)}, age));
        vec4 mv = viewMatrix * vec4(flash.xyz, 1.); mv.xy += position.xy * 1.1 * step(.001, vOn); vUv = position.xy * 2.; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 vUv; varying float vOn;
      void main() {
        vec2 q = abs(vUv); float d = length(vUv), edge = 1. - smoothstep(.5, 1., d);
        float star = 1. - smoothstep(.05, .32, d) + (max(0., 1. - q.x * 14.) + max(0., 1. - q.y * 14.)) * .6 + (1. - d) * .14;
        gl_FragColor = vec4(vec3(1., .98, .92) * clamp(star * edge * vOn, 0., 1.), 1.);
      }`,
  }), 9);

  let level = 0, dark = 0, t = 0, goalT = -1, flashT = 0, flashRate = 0, sparkT = 0, open = false, night = 0, teams = null;
  const flash = (seconds, rate) => { flashT = seconds; flashRate = rate; };
  const show = {
    dark: 0, // 1 = coin toss, then it fades
    dim: 1, // light of the hall, 1 = full. index.js multiplies the lamps with it
    setHall(hall) {
      open = hall.open; night = hall.mood.night || 0;
      lamp.value.set(open ? 19 : 12.2, open ? 26 : 9);
      veil.geometry.dispose(); veil.geometry = veilGeometry(hall.heightAt);
      flashes.setSeats(hall.seats); slots.needsUpdate = true; goalT = -1; flashT = 0; sparkT = 0;
    },
    setTeams(list) { teams = list; lampColor(list[0].colors.shirt, a.value); lampColor(list[1].colors.shirt, b.value); },
    event(ev) {
      if (ev.type === 'goal') {
        goalT = 0; const i = ev.team === 1 ? 1 : 0;
        lampColor(teams[i].colors.shirt, veilA.value); veilB.value.copy(veilA.value);
        flash(1.8, i ? 7 : 16);
      } else if (ev.type === 'seven') flash(1.6, 6);
      else if (ev.type === 'end') flash(2.5, 9);
    },
    // introT = seconds of the intro while the camera is inside, otherwise -1. rich = not in 'low'. off = reduced motion, or the camera is outside
    // toss: null, or what the spotlights do during the coin toss (toss.js). It is dark then, also with reduced motion, but nothing moves or flashes
    update(dt, introT, rich, off, toss = null) {
      const wish = off ? 0 : toss ? 1 : showLevel(introT, open, night) * (rich ? 1 : 0.5);
      level = off ? 0 : Math.max(wish, level - dt / FADE);
      dark = toss ? 1 : Math.max(0, dark - dt / FADE);
      show.dark = dark; show.dim = Math.min(dimOf(level), 1 - (1 - TOSS_DARK) * dark); t = (t + dt) % 3600;

      const lit = (level > 0.004 || !!toss) && rich;
      beams.visible = lit; pools.visible = lit || !!toss; // without a spot the coin toss would only be dark power.value = toss ? 1.35 : level; pool.value = toss ? poolPower(toss) : level; tint.value = toss ? COLORED[toss.scene] * 2 : 1;
      if (toss) {
        const still = off ? { ...toss, t: 3 } : toss;
        for (let i = 0; i < SPOTS; i++) aim.value[i].fromArray(tossAim(i, still, spot));
      } else if (lit) for (let i = 0; i < SPOTS; i++) aim.value[i].set(-3 + (i >> 1) * 7 + Math.sin(t * 1.1 + i * 1.7) * 4, Math.sin(t * 1.4 + i * 2.1) * 6, 2.6); // x, z, radius

      if (off) { goalT = -1; flashT = 0; sparkT = 0; }
      if (goalT >= 0) { goalT += dt; if (goalT >= GOAL_TIME) goalT = -1; }
      const sweep = sweepLevel(goalT);
      if (goalT < 0 && lit) { veilA.value.copy(a.value); veilB.value.copy(b.value); }
      veilPower.value = goalT >= 0 ? sweep * 0.5 : level * 0.3; move.value = t;
      veil.visible = rich && veilPower.value > 0.004;

      flashT = Math.max(0, flashT - dt);
      const rate = flashT > 0 ? flashRate : level > 0.1 ? (toss?.flash ? 14 : 7) : 0;
      if (rate || sparkT > 0) {
        clock.value += dt; sparkT = rate ? FLASH.life : sparkT - dt; // the last flashes fade out
        if (flashes.update(clock.value, dt, rate) >= 0) slots.needsUpdate = true;
      }
      sparks.visible = sparkT > 0;
    },
  };
  return show;
}
