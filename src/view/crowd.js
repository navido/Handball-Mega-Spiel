// The audience: fans in blocks with flags, scarves and banners, and the fans who walk. Everything moves in the vertex shader.
import * as THREE from 'three';
import { AWAY, HOME, COURT } from '../shared/constants.js';
import { inkOn } from '../shared/color.js';
import { drawCrest } from '../shared/crest.js';
import { Builder, canvasTexture, linear } from './geo.js';
import { house, stage } from './light.js';
import { HANDS, WAVE_WIDTH, depthOf, dressSeats, part, standFan, streetFan, wavePlace } from './fans.js';

const W = COURT.halfWidth;
const SKINS = ['#f3c9a5', '#8d5a3b', '#e0a679', '#c68a5e', '#f7d7bd', '#5d3a26'];
const HAIRS = ['#3a2414', '#17120f', '#c9973f', '#a5492a', '#5a3820', '#8b8580'];
const PLAIN = ['#d8d3c6', '#8f86b5', '#6fa58f', '#c77f92', '#7d8fa8', '#c79f62']; // clothes of fans without a team: calm, so the ball stands out
const HAIR = { short: 0, long: 1, curly: 2, cap: 3, beanie: 4 };

// ---- geometry. The numbers in the attribute "part" say what a vertex belongs to, the shader needs them:
// 0 shirt, 1 sleeve, 2 lower arm, 3 collar or scarf, 4 head, 5 hair, 6 ends of the hair, 7 edge of the cap, 8 top of the hair. Negative = left arm.
// The arms have no place here: y = 0..1 along the arm, x and z = thickness. The shader puts them between shoulder, elbow and hand.

// Rings from the bottom to the top: [y, radius, brightness]. A radius of 0 closes the shape.
function rings(g, list, { seg = 6, thin = 1, z = 0, tilt = 0, kind }) {
  const k = g.p.length / 3, n = list.length;
  list.forEach(([y, r, light = 1], q) => {
    const a = list[Math.max(0, q - 1)], b = list[Math.min(n - 1, q + 1)], slope = (a[1] - b[1]) / (b[0] - a[0]);
    for (let i = 0; i < seg; i++) {
      const s = Math.sin(i / seg * Math.PI * 2), c = Math.cos(i / seg * Math.PI * 2), l = Math.hypot(s, slope, c / thin);
      g.p.push(s * r, y + (r ? tilt * c : 0), z + c * r * thin); g.n.push(s / l, slope / l, c / thin / l); g.c.push(light, light, light);
      g.part.push(typeof kind === 'function' ? kind(q, c) : kind);
    }
  });
  for (let q = 0; q < n - 1; q++) for (let i = 0; i < seg; i++) {
    const a = k + q * seg + i, b = k + q * seg + (i + 1) % seg, c = a + seg, d = b + seg;
    if (list[q][1]) g.i.push(a, b, d);
    if (list[q + 1][1]) g.i.push(a, d, c);
  }
}

// far = a simple body for the back rows of a large arena. It moves in the same way.
export function fanGeometry(far = false) {
  const g = { p: [], n: [], c: [], part: [], i: [] };
  if (far) {
    rings(g, [[0, 0.22, 0.6], [0.46, 0.235]], { seg: 4, thin: 0.7, kind: 0 }); rings(g, [[0.46, 0.235], [0.665, 0.07, 0.9]], { seg: 4, thin: 0.7, kind: 3 });
    for (const s of [1, -1]) { rings(g, [[0, 0.075], [1, 0.066, 0.85]], { seg: 3, kind: s }); rings(g, [[-0.05, 0.06], [1.15, 0.05]], { seg: 3, kind: 2 * s }); }
    rings(g, [[0.655, 0.1, 0.8], [0.86, 0.2]], { seg: 5, kind: 4 }); rings(g, [[0.84, 0.215, 0.85], [0.99, 0.17], [1.065, 0]], { seg: 5, z: -0.03, tilt: 0.07, kind: (q, c) => (q === 2 ? 8 : q === 0 && c < 0.2 ? 6 : 5) });
    return finish(g, 1);
  }
  rings(g, [[0, 0.21, 0.6], [0.46, 0.225]], { thin: 0.7, kind: 0 });
  rings(g, [[0.46, 0.225], [0.665, 0.085, 0.9]], { thin: 0.7, kind: 3 });
  for (const s of [1, -1]) {
    rings(g, [[0, 0.075], [1, 0.066, 0.85]], { seg: 3, kind: s });
    rings(g, [[-0.05, 0], [0.8, 0.058], [1.15, 0]], { seg: 3, kind: 2 * s });
  }
  rings(g, [[0.655, 0.1, 0.8], [0.8, 0.195], [0.94, 0.16]], { kind: 4 });
  rings(g, [[0.84, 0.215, 0.85], [0.99, 0.17], [1.065, 0]], { z: -0.03, tilt: 0.07, kind: (q, c) => (q === 2 ? 8 : q === 0 && c < 0.2 ? 6 : 5) });
  const k = g.p.length / 3;
  g.p.push(-0.14, 0.93, 0.17, -0.12, 0.885, 0.36, 0.12, 0.885, 0.36, 0.14, 0.93, 0.17); // peak of a cap
  for (const kind of [5, 7, 7, 5]) { g.n.push(0, 0.97, 0.24); g.c.push(0.9, 0.9, 0.9); g.part.push(kind); }
  g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  return finish(g, 1);
}

// A flag and a scarf are the same cloth: x, y = 0..1, plus the pole of the flag.
// part: x = colour of the flag (0, 1, 2 = pole), y = colour of the scarf
export function clothGeometry() {
  const g = { p: [], n: [], c: [], part: [], i: [] }, nx = 5, ny = 3;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const k = g.p.length / 3;
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { g.p.push((x + a) / nx, (y + b) / ny, 0); g.n.push(0, 0, 1); g.part.push(y % 2, x % 2); }
    g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const pole = { p: [], n: [], c: [], part: [], i: [] }, k = g.p.length / 3;
  rings(pole, [[0, 0.022], [1, 0.022]], { seg: 3, kind: 2 });
  g.p.push(...pole.p); g.n.push(...pole.n); for (const v of pole.part) g.part.push(v, 0); for (const i of pole.i) g.i.push(i + k);
  return finish(g, 2);
}

function finish(g, size) {
  const b = new THREE.BufferGeometry(), set = (name, list, n) => b.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  set('position', g.p, 3); set('normal', g.n, 3); set('part', g.part, size); if (g.c.length) set('color', g.c, 3);
  b.setIndex(g.i);
  return b;
}

// ---- shaders
// Darker towards the back, like the stands
const FALL = 'float fallOf(vec3 at) { return mix(1.18, .8, smoothstep(0., 8., max(abs(at.z) - 15.1, at.x - 25.1))); }\n';

// Fans and the things in their hands feel the same, so that a scarf stays between the hands.
// mind: 1 = fan of HOME, -1 = fan of AWAY, 0 = other | random 0..1 | place in the wave, -9 = reserve player on the bench | HANDS
const FEEL = `
uniform float uTime, uBeat, uHouse; uniform vec2 uWave; uniform vec3 uJoy, uSad, uClap;
attribute vec4 mind;
float ph, fJoy, fUp, fSad, fClap, fHop, fSway;
${FALL}
float ofTeam(vec3 v) { return mind.x > .5 ? v.x : mind.x < -.5 ? v.z : v.y; }
void feel() {
  float r = mind.y * .7, q = fract(mind.y * 7.3) * .6, clap = ofTeam(uClap);
  float d = 1. - min(1., abs(mind.z - uWave.x) / ${WAVE_WIDTH.toFixed(3)}), wave = d * d * (3. - 2. * d) * uWave.y;
  ph = mind.y * 40.;
  fJoy = smoothstep(r, r + .3, ofTeam(uJoy)); // not everybody at once
  fClap = smoothstep(q, q + .3, clap);
  fSad = ofTeam(uSad) * (1. - fJoy);
  fUp = max(fJoy, wave);
  fHop = fJoy * .3 * abs(sin(uTime * 7. + ph)) + wave * .2 + .014 * sin(uTime * 2. + ph) + fClap * .035 * abs(sin(3.14159 * uBeat));
  if (mind.z < -5.) fHop *= .4;
  if (mind.w > .5) { fUp = mind.w > 1.5 ? 1. : min(1., max(fUp, clap * 1.3)); fClap = 0.; }
  if (mind.w > 2.5) { fHop *= .15; fSad = 0.; }
  fSway = mind.w > 1.5 ? 0. : sin(uTime * 3.2 + ph);
}
vec3 lean(vec3 p) {
  p.z += fSad * .1 * p.y; p.y *= 1. - .08 * fSad;
  p.x += .05 * p.y * sin(uTime * 1.3 + ph) * (1. - fUp);
  p.y += fHop; return p;
}
`;

const FAN = `
attribute float part; attribute vec3 shirt, skin, scarf; attribute vec4 hair;
void pose(out vec3 p, out vec3 n) {
  p = position; n = normal;
  float kind = abs(part), side = part < 0. ? -1. : 1.;
  if (kind > .5 && kind < 2.5) {
    vec3 shoulder = vec3(.2, .56, 0.), elbow = vec3(.29, .35, .05), hand = vec3(.17, .22, .22);
    float apart = .5 + .5 * cos(6.28318 * uBeat + mind.y * .9), grief = mind.w > .5 ? 0. : fSad * step(.45, fract(mind.y * 5.7));
    elbow = mix(elbow, vec3(.3, .4, .12), fClap); hand = mix(hand, vec3(.04 + .15 * apart, .52, .27), fClap);
    elbow = mix(elbow, vec3(.35, .68, .1), grief); hand = mix(hand, vec3(.17, .9, .13), grief); // hands on the head
    bool flag = mind.w > 1.5 && mind.w < 2.5;
    elbow = mix(elbow, flag ? vec3(.27, .5, .13) : vec3(.3, .78, .03), fUp);
    hand = mix(hand, flag ? vec3(.03, .78 + .07 * side, .22) : vec3(.27, 1.05, .05), fUp);
    shoulder.x *= side; elbow.x *= side; hand.x *= side;
    elbow.x += fSway * .045 * fUp; hand.x += fSway * .09 * fUp;
    vec3 from = kind < 1.5 ? shoulder : elbow, to = kind < 1.5 ? elbow : hand;
    vec3 along = normalize(to - from), a = normalize(cross(along, vec3(0., 0., 1.))), b = cross(a, along);
    p = mix(from, to, position.y) + a * position.x + b * position.z;
    n = a * normal.x + along * normal.y + b * normal.z;
  } else if (kind > 3.5) {
    float style = hair.w;
    if (kind > 6.5 && kind < 7.5 && (style < 2.5 || style > 3.5)) { p.y = .93; p.z = .17; } // only a cap has a peak
    if (kind > 4.5) {
      if (style > .5 && style < 1.5 && kind > 5.5 && kind < 6.5) p.y -= .27;
      if (style > 1.5 && style < 2.5) p = vec3(0., .87, -.02) + (p - vec3(0., .87, -.02)) * 1.27;
      if (kind > 7.5) p.y += style > 3.5 ? .1 : style > 2.5 ? -.03 : 0.;
    }
    p.z += fSad * .07; p.y -= fSad * .04;
  }
  p = lean(p);
}
vec3 paintOf() {
  float kind = abs(part);
  vec3 c = kind < 1.5 ? shirt : kind < 2.5 ? skin : kind < 3.5 ? scarf : kind < 4.5 ? skin : hair.rgb;
  return color * c * (mind.z < -5. ? 1. : uHouse * fallOf(instanceMatrix[3].xyz)); // the bench stands in the light of the court
}
`;

const CLOTH = `
attribute vec2 part; attribute vec3 dyeA, dyeB;
void pose(out vec3 p, out vec3 n) {
  float u = position.x, v = position.y; n = vec3(0., 0., 1.);
  if (mind.w > 1.5) {
    float a = (.2 + .3 * fJoy) * (1. - .7 * fSad) * sin(uTime * 1.9 + ph) + .45 * fSad, c = cos(a), s = sin(a), k = u * 5.5 - uTime * 7. + ph;
    if (part.x > 1.5) { p = vec3(u, -.15 + 1.72 * v, position.z); n = normal; }
    else { p = vec3(.95 * u, .93 + .6 * v - .12 * u * u, .1 * u * sin(k)); n = normalize(vec3(-.5 * u * cos(k), 0., 1.)); }
    p = vec3(c * p.x + s * p.y, c * p.y - s * p.x + .78, p.z + .22);
  } else if (part.x > 1.5) p = vec3(0., .3, 0.); // a scarf has no pole
  else p = vec3((u - .5) * 2.3 * mix(.17, .27, fUp) + fSway * .09 * fUp, mix(.24, 1.08, fUp) - .15 * (1. - v) - .05 * sin(3.14159 * u), mix(.22, .05, fUp) + .05);
  p = lean(p);
}
vec3 paintOf() {
  float tone = mind.w > 1.5 ? part.x : part.y;
  return (part.x > 1.5 ? vec3(.7, .68, .62) : mix(dyeA, dyeB, tone)) * uHouse * fallOf(instanceMatrix[3].xyz);
}
`;

function living(code, key, uniforms, side = THREE.FrontSide) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('void main() {', `${FEEL}${code}void main() {`)
      .replace('#include <color_vertex>', 'vColor = paintOf();')
      .replace('#include <beginnormal_vertex>', 'vec3 posed, objectNormal; feel(); pose(posed, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = posed;');
  };
  m.customProgramCacheKey = () => key; // the default key is the source of the function above, which is the same for both
  return m;
}

// Banners: crest and short name on a cloth over the heads of one row. The left half of the picture is HOME.
const BANNER = { w: 3.2, h: 0.8, up: 0.98 };
export function bannerGeometry(list) {
  const p = [], n = [], uv = [], idx = [], cells = 8;
  for (const { team, x, y, z, face } of list) {
    const k = p.length / 3, fx = Math.sin(face), fz = Math.cos(face); // the front looks to fx, fz. Seen from the court, right is fz, -fx
    for (let i = 0; i <= cells; i++) for (const v of [0, 1]) {
      const u = i / cells, a = (u - 0.5) * BANNER.w;
      p.push(x + fz * a + fx * 0.14, y + BANNER.up + v * BANNER.h, z - fx * a + fz * 0.14); n.push(fx, 0, fz); uv.push((u + (team === AWAY ? 1 : 0)) / 2, v);
    }
    for (let i = 0; i < cells; i++) { const a = k + i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const bannerPicture = (teams) => canvasTexture(1024, 128, (g, w, h) => teams.forEach(({ colors, crest, short }, i) => {
  const x = i * w / 2, c = w / 2;
  g.fillStyle = colors.accent; g.fillRect(x, 0, c, h); g.fillStyle = colors.shirt; g.fillRect(x, 12, c, h - 24);
  g.fillStyle = inkOn(colors.shirt); g.font = '900 88px "Arial Black", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(short || ''), x + c / 2, h / 2 + 5, c - 230); // typed by children: only ever a picture
  if (crest) for (const q of [0.13, 0.87]) drawCrest(g, crest, x + q * c, h / 2, 84);
}));

function buildBanners(scene, list, uTime) {
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: '#e4e4e4' });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime, uHouse: house.uHouse, uDim: stage.uDim }); // no light from the scene, so the light show has to dim it here
    s.vertexShader = `uniform float uTime; varying float vFall;\n${FALL}${s.vertexShader.replace('#include <begin_vertex>', `
      float k = (position.x + position.z) * 1.9 - uTime * 2.6; vFall = fallOf(position);
      vec3 transformed = position + normal * .05 * sin(k); transformed.y += .025 * sin(k * .6 + 1.);`)}`;
    s.fragmentShader = `uniform float uHouse, uDim; varying float vFall;\n${s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= uHouse * uDim * vFall;')}`;
  };
  mat.customProgramCacheKey = () => 'crowd-banner';
  const mesh = new THREE.Mesh(bannerGeometry(list), mat); mesh.frustumCulled = false;
  scene.add(mesh);
  return (teams) => { mat.map?.dispose(); mat.map = bannerPicture(teams); };
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const paint = (attribute, i, hex, light = 1) => { C.set(hex).convertSRGBToLinear().multiplyScalar(light); attribute.setXYZ(i, C.r, C.g, C.b); };
const pickOf = (list, v) => list[Math.floor(v * list.length) % list.length];

// list: the seats of stands.js. near = metres behind the front edge where the simple bodies begin. The reserve players on the two benches are part of the crowd, too.
export function buildCrowd(scene, teams, list, near = Infinity) {
  const uniforms = {
    uTime: { value: 0 }, uBeat: { value: 0 }, uHouse: house.uHouse, uWave: { value: new THREE.Vector2(-1, 0) },
    uJoy: { value: new THREE.Vector3() }, uSad: { value: new THREE.Vector3() }, uClap: { value: new THREE.Vector3() }, // HOME, others, AWAY
  };
  const { teams: side, hands, banners } = dressSeats(list), n = list.length;
  const all = list.slice();
  teams.forEach((_, i) => { for (let q = 0; q < 5; q++) { all.push([(i ? 7 : -7) - 2.3 + q * 1.15, 0.28, W + 2.6, Math.PI, 0.5]); side.push(i); hands.push(HANDS.free); } });
  const make = (geometry, material, count) => { const m = new THREE.InstancedMesh(geometry, material, count); m.frustumCulled = false; scene.add(m); return m; };
  const add = (mesh, name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * size), size); mesh.geometry.setAttribute(name, a); return a; };
  // one mesh for the front rows and one for the back rows. where[i] = [mesh with its attributes, place in it]
  const groups = [[], []]; all.forEach((a, i) => groups[i < n && depthOf(a) > near ? 1 : 0].push(i));
  const where = [], bodies = groups.filter((g) => g.length).map((g) => {
    const mesh = make(fanGeometry(g === groups[1]), living(FAN, 'crowd-fan', uniforms), g.length), to = { mesh, mind: add(mesh, 'mind', 4), shirt: add(mesh, 'shirt', 3), skin: add(mesh, 'skin', 3), scarf: add(mesh, 'scarf', 3), hair: add(mesh, 'hair', 4) };
    g.forEach((i, k) => { where[i] = [to, k]; }); return to;
  });
  const holders = all.map((_, i) => i).filter((i) => hands[i] === HANDS.scarf || hands[i] === HANDS.flag);
  const cloths = make(clothGeometry(), living(CLOTH, 'crowd-cloth', uniforms, THREE.DoubleSide), holders.length);
  const mind2 = add(cloths, 'mind', 4), dyeA = add(cloths, 'dyeA', 3), dyeB = add(cloths, 'dyeB', 3);
  const hats = all.map((_, i) => { const v = part(i, 21); return i >= n || v < 0.36 ? HAIR.short : v < 0.6 ? HAIR.long : v < 0.72 ? HAIR.curly : v < 0.88 ? HAIR.cap : HAIR.beanie; });
  all.forEach((a, i) => {
    const size = i >= n ? 1 : 0.88 + part(i, 22) * 0.22, wide = size * (i >= n ? 1 : 0.94 + part(i, 23) * 0.16);
    M.compose(P.set(a[0], a[1], a[2]), Q.setFromAxisAngle(Y, a[3]), S.set(wide, size, wide));
    const [to, at] = where[i], mind = [side[i] === HOME ? 1 : side[i] === AWAY ? -1 : 0, part(i, 24), i >= n ? -9 : wavePlace(a[0], a[2]), hands[i]];
    to.mesh.setMatrixAt(at, M); to.mind.setXYZW(at, ...mind);
    const k = holders.indexOf(i);
    if (k >= 0) { cloths.setMatrixAt(k, M); mind2.setXYZW(k, ...mind); }
    paint(to.skin, at, pickOf(SKINS, part(i, 25)), 0.9);
  });
  const setPicture = buildBanners(scene, banners, uniforms.uTime);

  function setTeams(teams) {
    all.forEach((_, i) => {
      const [{ shirt, scarf, hair }, at] = where[i], t = side[i] === null ? null : teams[side[i]].colors, other = !!t && i < n && part(i, 26) > 0.82; // some wear the second colour
      const own = !t ? pickOf(PLAIN, part(i, 27)) : other ? t.accent : t.shirt, second = !t ? own : other ? t.shirt : t.accent, light = i < n ? 0.84 : 1;
      paint(shirt, at, own, light);
      paint(scarf, at, i < n && hands[i] !== HANDS.scarf && part(i, 28) < 0.4 ? second : own, light); // a scarf around the neck
      const hat = hats[i] === HAIR.cap || hats[i] === HAIR.beanie;
      paint(hair, at, !hat ? pickOf(HAIRS, part(i, 29)) : t ? second : pickOf(PLAIN, part(i, 29)), hat ? light : 1); hair.setW(at, hats[i]);
    });
    holders.forEach((i, k) => { const c = teams[side[i]].colors; paint(dyeA, k, c.shirt, 0.95); paint(dyeB, k, c.accent, 0.95); });
    for (const a of [...bodies.flatMap((b) => [b.shirt, b.scarf, b.hair]), dyeA, dyeB]) a.needsUpdate = true;
    setPicture(teams);
  }
  setTeams(teams);

  const { uJoy, uSad, uClap, uWave, uTime, uBeat } = uniforms;
  const joy = [0, 0, 0], sad = [0, 0, 0]; // HOME, others, AWAY after an event. Both fade away
  const ease = (v, g, goal, k) => v.setComponent(g, v.getComponent(g) + (goal - v.getComponent(g)) * k);
  let happy = 1, still = 0, waves = 0, front = -1; // happy: group that cheered last, 1 = all. still: quiet seconds since the last wave
  return {
    setTeams,
    // team: whose fans are happy. The fans of the other team slump at big moments. Without a team everybody cheers
    cheer(level, team) {
      happy = team === HOME ? 0 : team === AWAY ? 2 : 1;
      for (let g = 0; g < 3; g++) {
        if (happy === 1 || g === happy) { joy[g] = Math.max(joy[g], level); sad[g] = 0; }
        else if (g === 1) joy[g] = Math.max(joy[g], level * 0.6);
        else { joy[g] = 0; sad[g] = Math.max(sad[g], level >= 0.7 ? level : 0); }
      }
    },
    // mood: crowdMood() in fans.js
    update(dt, mood) {
      const k = Math.min(1, dt * 5);
      uTime.value = (uTime.value + dt) % 1000;
      uBeat.value = (uBeat.value + dt * (1.7 + mood.near * 0.7)) % 64;
      for (let g = 0; g < 3; g++) {
        joy[g] = Math.max(0, joy[g] - dt * 0.4); sad[g] = Math.max(0, sad[g] - dt * 0.4);
        const wins = happy === 1 || g === happy, party = wins ? mood.party : g === 1 ? mood.party * 0.6 : 0;
        const gloom = mood.fair ? 0 : Math.max(sad[g], wins || g === 1 ? 0 : mood.party); // at the end nobody slumps, the losers clap
        ease(uJoy.value, g, Math.min(1, Math.max(gloom > 0.1 ? 0 : mood.joy, joy[g], party)), k);
        ease(uSad.value, g, Math.min(1, gloom), k);
        ease(uClap.value, g, mood.fair ? 1 : mood.clap[g] * (1 - gloom), k);
      }
      // La Ola: from the left to the right end of the stands. It sinks at once when it gets exciting
      if (front < 0) {
        if (!mood.quiet) return;
        still += dt;
        if (still > 9 + part(waves, 30) * 10) { front = 0; still = 0; waves++; uWave.value.set(-WAVE_WIDTH, 1); }
        return;
      }
      front += dt / 8;
      uWave.value.x = -WAVE_WIDTH + front * (1 + 2 * WAVE_WIDTH);
      if (mood.hush) uWave.value.y = Math.max(0, uWave.value.y - dt * 4);
      if (front >= 1 || uWave.value.y <= 0) { front = -1; uWave.value.set(-1, 0); }
    },
  };
}

// Fans who walk: along the path into the stadium for the flight, and in the stands during the match.
// street = number of fans outside. climb: see standFan() in fans.js
export function buildWalkers(parent, group, teams, roof, heightAt, { street: STREET = 110, climb = null } = {}) {
  const STAND = 34, uniforms = { uTime: { value: 0 } };
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.17, 0.27, 0.68, 7, 1), { at: [0, 0.98, 0] });
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.55, 5, 1), { at: [s * 0.29, 1, 0], color: '#e8e8e8' });
  const body = b.build(), h = new Builder();
  h.ball(0.2, { at: [0, 1.52, 0] }, 8, 6); h.add(new THREE.SphereGeometry(0.235, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.5), { at: [0, 1.55, -0.03], rot: [-0.3, 0, 0], color: '#5a4030' });
  for (const s of [-1, 1]) h.add(new THREE.CylinderGeometry(0.085, 0.075, 0.68, 5, 1), { at: [s * 0.12, 0.34, 0], color: '#3c4668' });
  const head = h.build(), at = {};
  const make = (into, n, geometry, inside) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms, { uHouse: house.uHouse, uInside: { value: inside } });
      s.vertexShader = `uniform float uTime, uHouse, uInside; attribute float phase;\n${FALL}` + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor *= mix(1., uHouse * fallOf(instanceMatrix[3].xyz), uInside);').replace('#include <begin_vertex>', `
        float ph = phase, go = uTime * 7. + ph; vec3 transformed = position;
        float side = sign(position.x) * step(.05, abs(position.x));
        transformed.z += side * sin(go) * (max(0., .68 - position.y) * .75 - step(.2, abs(position.x)) * step(.7, position.y) * max(0., 1.3 - position.y) * .6);
        transformed.y += abs(cos(go)) * .07;`);
    };
    mat.customProgramCacheKey = () => 'crowd-walker';
    const g = geometry.clone(); g.setAttribute('phase', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 2.4) % 6.28), 1));
    const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); into.add(m); return m;
  };
  const crowds = [[streetFan, STREET, group, 0], [standFan, STAND, parent, 1]].map(([where, n, into, inside]) => ({ where, n, bodies: make(into, n, body, inside), heads: make(into, n, head, inside) })); // only the stands are darker
  crowds[0].bodies.castShadow = true;
  const skins = ['#f3c9a5', '#8d5a3b', '#e0a679', '#c68a5e', '#f7d7bd'].map(linear);
  function setTeams(list) {
    const shirts = [list[0], list[0], list[1]].map((t) => linear(t.colors.shirt)).concat(['#ffd23f', '#f4f1e8'].map(linear));
    for (const c of crowds) for (let i = 0; i < c.n; i++) { c.bodies.setColorAt(i, shirts[(i * 7) % 5]); c.heads.setColorAt(i, skins[(i * 3) % 5]); c.bodies.instanceColor.needsUpdate = true; }
  }
  setTeams(teams);
  let t = 0;
  return {
    setTeams,
    update(dt, aerial) {
      t += dt; uniforms.uTime.value = t % 1000;
      const c = crowds[aerial ? 0 : 1];
      crowds.forEach((q, k) => { q.bodies.visible = q.heads.visible = k === (aerial ? 0 : 1); });
      for (let i = 0; i < c.n; i++) {
        c.where(i, t, aerial ? roof : heightAt, at, climb);
        M.compose(P.set(at.x, at.y, at.z), Q.setFromAxisAngle(Y, at.face), S.setScalar(Math.max(0.001, at.size))); c.bodies.setMatrixAt(i, M); c.heads.setMatrixAt(i, M);
      }
      c.bodies.instanceMatrix.needsUpdate = c.heads.instanceMatrix.needsUpdate = true;
    },
  };
}
