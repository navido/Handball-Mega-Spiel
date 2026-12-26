// Everything that never moves (court, stands, roof) plus the goals with their nets and the crowd.
import * as THREE from 'three';
import { AREA, COURT, GOAL } from '../shared/constants.js';
import { Builder, canvasTexture, linear, num } from './geo.js';
import { inkOn } from '../shared/color.js';
import { drawCrest } from '../shared/crest.js';
import { t } from '../shared/i18n.js';
import { createJoke } from './joke.js';
import { buildRoom } from './room.js';
import { buildOutside } from './outside.js';
import { loft } from './shapes.js';
import { glossy } from './paint.js';
import { MIRROR } from './post.js';
import { AISLES, standFan, streetFan } from './fans.js';

const L = COURT.halfLength, W = COURT.halfWidth, G = GOAL.halfWidth;

// 6 m or 9 m line around the goal at x = side * 20: quarter circles around the posts and a straight part.
function areaLine(side, r, zMax = 99) {
  const pts = [], n = 20;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push([side * (L - Math.sin(a) * r), -G - Math.cos(a) * r]); }
  for (let i = 0; i <= n; i++) { const a = (1 - i / n) * Math.PI / 2; pts.push([side * (L - Math.sin(a) * r), G + Math.cos(a) * r]); }
  return pts.filter((p) => Math.abs(p[1]) <= zMax);
}

function dashed(b, pts, width, on, off, o) {
  let part = [pts[0]], rest = on, draw = true;
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1]; const e = pts[i];
    let d = Math.hypot(e[0] - a[0], e[1] - a[1]);
    while (d > rest) {
      const f = rest / d, q = [a[0] + (e[0] - a[0]) * f, a[1] + (e[1] - a[1]) * f];
      part.push(q); if (draw) b.line(part, width, o);
      part = [q]; draw = !draw; d -= rest; a = q; rest = draw ? on : off;
    }
    part.push(e); rest -= d;
  }
  if (draw && part.length > 1) b.line(part, width, o);
}

function buildFloor(scene, look, mirror) {
  const floor = new Builder(), wood = look.wood, blue = look.out, line = '#ffffff';
  const rect = (x0, z0, x1, z1, color) => floor.fan([(x0 + x1) / 2, (z0 + z1) / 2], [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], { color });
  rect(-L - 3, -W - 3.4, L + 3, W + 3.4, blue);
  rect(-L, -W, L, W, wood);
  floor.fan([-L, 0], areaLine(-1, AREA.radius), { color: '#4d9fd6' });
  floor.fan([L, 0], areaLine(1, AREA.radius), { color: look.area });
  const o = { color: line }, w = 0.08;
  floor.line([[-L, -W], [L, -W]], w, o).line([[-L, W], [L, W]], w, o).line([[0, -W], [0, W]], w, o);
  const ring = []; for (let i = 0; i <= 32; i++) ring.push([Math.sin(i / 16 * Math.PI) * 1.6, Math.cos(i / 16 * Math.PI) * 1.6]);
  floor.line(ring, w, o);
  for (const s of [-1, 1]) {
    floor.line([[s * L, -W], [s * L, W]], w, o);
    floor.line(areaLine(s, AREA.radius), w, o);
    dashed(floor, areaLine(s, AREA.freeThrow, W), w, 0.5, 0.4, o);
    floor.line([[s * (L - AREA.seven), -0.5], [s * (L - AREA.seven), 0.5]], 0.1, o);
    floor.line([[s * (L - AREA.keeperLine), -0.1], [s * (L - AREA.keeperLine), 0.1]], 0.1, o);
  }
  const g = floor.build(), P = g.attributes.position, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) / 6; uv[i * 2 + 1] = P.getZ(i) / 3; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  // light wooden boards, multiplied with the colours
  const boards = canvasTexture(256, 256, (c, tw, th) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, tw, th);
    const rows = 8, h = th / rows;
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < 2; q++) {
        const v = 236 + ((r * 7 + q * 5) % 6) * 3.6;
        c.fillStyle = `rgb(${v},${v - 1},${v - 4})`; c.fillRect((q * 0.5 + (r % 2) * 0.25) * tw, r * h, tw / 2, h);
      }
      c.fillStyle = 'rgba(90,60,30,.16)'; c.fillRect(0, r * h, tw, 1);
    }
  });
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping;
  // Drawn first and without depth: nothing is ever below the floor, and marks on it cannot flicker.
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: boards, depthWrite: false, depthTest: false });
  // polished: the picture from below the floor, a little wavy, stronger at a flat angle
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mirror);
    s.vertexShader = 'varying vec3 vEye; varying vec3 vWorld;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vEye = (vec4(-mvPosition.xyz, 0.) * viewMatrix).xyz; vWorld = transformed;');
    s.fragmentShader = 'uniform sampler2D uMirror; uniform vec2 uScreen; uniform float uGloss; varying vec3 vEye; varying vec3 vWorld;\n' + s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      vec2 sc = gl_FragCoord.xy / uScreen; sc.y = 1. - sc.y; sc.x += sin(vWorld.z * 2.1) * .0012;
      vec3 m = vec3(0.); for (int i = -2; i <= 2; i++) m += pow(texture2D(uMirror, sc + vec2(.0014 * float(i), .0045 * float(i))).rgb, vec3(2.2)) * .2;
      float flat1 = pow(1. - clamp(normalize(vEye).y, 0., 1.), 2.);
      outgoingLight = mix(outgoingLight, m, uGloss * (.1 + .42 * flat1)) + m * m * uGloss * .12;
      gl_FragColor = vec4(outgoingLight, diffuseColor.a);`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = -10; mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
}

const ROWS = 6;
// Rows of the stands: { x, y, z, face } for every seat
function seats() {
  const out = [];
  let r = 7;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let row = 0; row < ROWS; row++) {
    const y = 0.75 + row * 0.62;
    for (let i = 0; i < 30; i++) if (rnd() < 0.9) out.push([L + 5.6 + row * 1.05, y, -14.5 + i + rnd() * 0.25, -Math.PI / 2, rnd()]);
    for (const s of [-1, 1]) for (let i = 0; i < 38; i++) {
      if (rnd() < 0.86) out.push([-14.5 + i * 1 + rnd() * 0.25, y, s * (W + 5.6 + row * 1.05), s < 0 ? 0 : Math.PI, rnd()]);
    }
  }
  for (let i = out.length - 1; i >= 0; i--) if (Math.abs(out[i][2]) > W + 5 && AISLES.some((x) => Math.abs(out[i][0] - x) < 0.75)) out.splice(i, 1); // stairs
  // the two far corners between the stands
  for (let row = 0; row < ROWS; row++) for (const s of [-1, 1]) {
    const o = row * 1.05 + 0.6, n = Math.max(1, Math.round(o * 1.4));
    for (let i = 0; i < n; i++) if (rnd() < 0.86) { const a = (i + 0.5) / n * Math.PI / 2; out.push([L + 5 + Math.cos(a) * o, 0.75 + row * 0.62, s * (W + 5.1 + Math.sin(a) * o), -Math.PI / 2 - s * a, rnd()]); }
  }
  return out;
}

// Boards with invented slogans and both teams.
function makeBoards(teams, look) {
  const signs = [['FAIR PLAY', '#ffffff', '#1d3c78'], [teams[0].name, teams[0].colors.shirt, null, teams[0].crest],
    [look.hello, '#ffd23f', '#1d3c78'], [teams[1].name, teams[1].colors.shirt, null, teams[1].crest]];
  const tex = canvasTexture(2048, 96, (g, w, h) => {
    signs.forEach(([text, back, ink, crest], i) => {
      g.fillStyle = back; g.fillRect(i * w / 4, 0, w / 4, h);
      g.fillStyle = ink || inkOn(back); g.font = '900 62px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(text), (i + 0.5) * w / 4, h / 2 + 4, w / 4 - (crest ? 180 : 80));
      for (const q of crest ? [0.09, 0.91] : [0.05, 0.95]) {
        if (crest) drawCrest(g, crest, (i + q) * w / 4, h / 2, 72);
        else { g.beginPath(); g.arc((i + q) * w / 4, h / 2, 13, 0, 7); g.fill(); }
      }
    });
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// The "six seven" joke: an invented advert for nothing. In picture 0 the 6 is up, in picture 1 the 7.
function makeJokeBoards(picture) {
  const signs = [['', '#ff4f8b', '#ffffff'], ['SIX SEVEN!', '#ffe11a', '#16203c'], ['', '#35d0ff', '#16203c'], [t('board.joke'), '#7a3fd0', '#ffffff']];
  const tex = canvasTexture(2048, 96, (g, w, h) => {
    const font = (size) => { g.font = `900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    signs.forEach(([text, back, ink], i) => {
      g.fillStyle = back; g.fillRect(i * w / 4, 0, w / 4, h);
      g.fillStyle = ink;
      if (text) { font(62); g.fillText(text, (i + 0.5) * w / 4, h / 2 + 4, w / 4 - 50); return; }
      font(78);
      [0.14, 0.32, 0.68, 0.86].forEach((q, n) => g.fillText(n % 2 ? '7' : '6', (i + q) * w / 4, h / 2 + 4 + (n % 2 === picture ? -12 : 12)));
    });
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function buildStands(scene, teams, look) {
  const b = new Builder();
  const step = look.steps;
  for (let row = 0; row < ROWS; row++) {
    const h = 0.75 + row * 0.62, o = row * 1.05, c = step[row % 2];
    b.box(1.05, h, 32, { color: c, at: [L + 5.7 + o, h / 2, 0] });
    for (const s of [-1, 1]) b.box(41, h, 1.05, { color: c, at: [4.5, h / 2, s * (W + 5.7 + o)] });
  }
  for (let row = 0; row < ROWS; row++) for (const s of [-1, 1]) {
    const h = 0.75 + row * 0.62, r = 0.18 + row * 1.05, c = step[row % 2];
    loft(b, [[0, r + 1.05, r + 1.05, c], [h, r + 1.05, r + 1.05, c], [h, r, r]], { seg: 6, at: [L + 5, 0, s * (W + 5.1)], from: s > 0 ? 0 : -Math.PI / 2, to: s > 0 ? Math.PI / 2 : 0 });
  }
  // stairs for the walking fans
  for (const x of AISLES) for (const s of [-1, 1]) for (let row = 0; row < ROWS; row++) b.box(1.3, 0.04, 1.02, { color: '#f0e2c0', at: [x, 0.77 + row * 0.62, s * (W + 5.7 + row * 1.05)] });
  // benches, one per team on the side of the suspended players; the back has the team colour
  const backs = teams.map((t, i) => {
    const x = i ? 7 : -7;
    b.box(6.2, 0.08, 0.5, { color: '#d9a066', at: [x, 0.48, W + 2.6] });
    for (const q of [-2.7, 0, 2.7]) b.box(0.1, 0.48, 0.4, { color: '#dfe6ee', at: [x + q, 0.24, W + 2.6] });
    const back = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 0.08), new THREE.MeshLambertMaterial());
    back.position.set(x, 0.85, W + 2.86); scene.add(back);
    return back;
  });
  const mesh = new THREE.Mesh(b.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; scene.add(mesh);

  const pos = [], uv = [], idx = [];
  const quad = (a, e, rep, off) => { // from the left to the right end, seen from the court
    const k = pos.length / 3;
    pos.push(a[0], 0.05, a[1], e[0], 0.05, e[1], e[0], 1, e[1], a[0], 1, a[1]);
    uv.push(off, 0, off + rep, 0, off + rep, 1, off, 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  quad([L + 4.2, -W - 4.6], [L + 4.2, W + 4.6], 1.25, 0.375);
  quad([-22, -W - 4.6], [L + 4.2, -W - 4.6], 2, 0);
  quad([L + 4.2, W + 4.6], [-22, W + 4.6], 2, 0);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx);
  const boards = new THREE.MeshBasicMaterial({ map: makeBoards(teams, look), side: THREE.DoubleSide, color: '#e4e4e4' });
  const strip = new THREE.Mesh(bg, boards); strip.layers.enable(MIRROR); scene.add(strip);
  let normal = boards.map, funny = null; // funny: the two joke pictures while they are shown
  const joke = createJoke();
  const endJoke = () => { funny?.forEach((m) => m.dispose()); funny = null; boards.map = normal; };
  const update = (dt) => {
    const picture = joke.update(dt);
    if (picture === null) { if (funny) endJoke(); return; }
    funny = funny || [makeJokeBoards(0), makeJokeBoards(1)];
    boards.map = funny[picture];
  };
  const setTeams = (list) => {
    normal.dispose(); normal = makeBoards(list, look);
    if (!funny) boards.map = normal;
    backs.forEach((m, i) => m.material.color.copy(linear(list[i].colors.shirt)));
  };
  setTeams(teams);
  return { setTeams, update, endJoke, joking: () => !!funny };
}

function buildCrowd(scene, teams) {
  const uniforms = { uTime: { value: 0 }, uCheer: { value: 0 } };
  const list = seats();
  const reserves = [];
  teams.forEach((_, i) => { for (let q = 0; q < 5; q++) reserves.push([(i ? 7 : -7) - 2.3 + q * 1.15, 0.28, W + 2.6, Math.PI, 0.5, i]); });
  const all = list.concat(reserves);
  const make = (geometry) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'uniform float uTime;uniform float uCheer;\n' + s.vertexShader.replace('#include <begin_vertex>', `
        float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
        vec3 transformed = position;
        float up = uCheer * (.55 + .45 * sin(ph * 5.));
        float arm = step(.3, abs(position.x));
        transformed.y += arm * (up * .62 + .05 * sin(uTime * 3. + ph)) + up * .34 * abs(sin(uTime * 7. + ph)) + .02 * sin(uTime * 2. + ph);
        transformed.x += (1. - uCheer) * .04 * sin(uTime * 1.3 + ph);`);
    };
    const m = new THREE.InstancedMesh(geometry, mat, all.length);
    m.frustumCulled = false; scene.add(m); return m;
  };
  const body = new Builder();
  body.add(new THREE.CylinderGeometry(0.17, 0.25, 0.62, 6, 1, true), { at: [0, 0.33, 0] });
  for (const s of [-1, 1]) body.add(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 3, 1, true), { at: [s * 0.32, 0.38, 0.06], color: '#e8e8e8' });
  const head = new Builder();
  head.ball(0.19, { at: [0, 0.82, 0] }, 6, 4);
  head.add(new THREE.SphereGeometry(0.235, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.5), { at: [0, 0.86, -0.035], rot: [-0.4, 0, 0], color: '#5a4030' });
  const bodies = make(body.build()), heads = make(head.build());
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  const skins = ['#f3c9a5', '#8d5a3b', '#e0a679', '#c68a5e', '#f7d7bd'].map((c) => linear(c).multiplyScalar(0.75));
  all.forEach((a, i) => {
    M.compose(P.set(a[0], a[1], a[2]), Q.setFromAxisAngle(Y, a[3]), S);
    bodies.setMatrixAt(i, M); heads.setMatrixAt(i, M);
    heads.setColorAt(i, skins[Math.floor(a[4] * 1571) % skins.length]);
  });
  // a[5]: team of a reserve player on the bench, otherwise a spectator
  function setTeams(list) {
    const own = list.map((t) => t.colors.shirt);
    const shirts = [own[0], own[0], own[1], '#f4f1e8', '#ffd23f', '#7a68c9', '#46b48c', '#e3587a'].map((c) => linear(c).multiplyScalar(0.62));
    all.forEach((a, i) => bodies.setColorAt(i, a[5] === undefined ? shirts[Math.floor(a[4] * 997) % shirts.length] : linear(own[a[5]])));
    bodies.instanceColor.needsUpdate = true;
  }
  setTeams(teams);
  let excite = 0;
  return {
    setTeams,
    cheer(v) { excite = Math.max(excite, v); },
    update(dt, base) {
      uniforms.uTime.value = (uniforms.uTime.value + dt) % 1000;
      excite = Math.max(0, excite - dt * 0.4);
      const goal = Math.min(1, Math.max(base, excite));
      uniforms.uCheer.value += (goal - uniforms.uCheer.value) * Math.min(1, dt * 5);
    },
  };
}

// Fans who walk: along the path into the stadium for the flight, and in the stands during the match.
function buildWalkers(parent, group, teams, roof) {
  const STREET = 110, STAND = 34, uniforms = { uTime: { value: 0 } };
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.17, 0.27, 0.68, 7, 1), { at: [0, 0.98, 0] });
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.55, 5, 1), { at: [s * 0.29, 1, 0], color: '#e8e8e8' });
  const body = b.build(), h = new Builder();
  h.ball(0.2, { at: [0, 1.52, 0] }, 8, 6); h.add(new THREE.SphereGeometry(0.235, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.5), { at: [0, 1.55, -0.03], rot: [-0.3, 0, 0], color: '#5a4030' });
  for (const s of [-1, 1]) h.add(new THREE.CylinderGeometry(0.085, 0.075, 0.68, 5, 1), { at: [s * 0.12, 0.34, 0], color: '#3c4668' });
  const head = h.build(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), at = {};
  const make = (into, n, geometry) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'uniform float uTime; attribute float phase;\n' + s.vertexShader.replace('#include <begin_vertex>', `
        float ph = phase, go = uTime * 7. + ph; vec3 transformed = position;
        float side = sign(position.x) * step(.05, abs(position.x));
        transformed.z += side * sin(go) * (max(0., .68 - position.y) * .75 - step(.2, abs(position.x)) * step(.7, position.y) * max(0., 1.3 - position.y) * .6);
        transformed.y += abs(cos(go)) * .07;`);
    };
    const g = geometry.clone(); g.setAttribute('phase', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 2.4) % 6.28), 1));
    const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); into.add(m); return m;
  };
  const crowds = [[streetFan, STREET, group], [standFan, STAND, parent]].map(([where, n, into]) => ({ where, n, bodies: make(into, n, body), heads: make(into, n, head) }));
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
        c.where(i, t, aerial ? roof : at, aerial ? at : undefined);
        M.compose(P.set(at.x, at.y, at.z), Q.setFromAxisAngle(Y, at.face), S.setScalar(Math.max(0.001, at.size))); c.bodies.setMatrixAt(i, M); c.heads.setMatrixAt(i, M);
      }
      c.bodies.instanceMatrix.needsUpdate = c.heads.instanceMatrix.needsUpdate = true;
    },
  };
}

const NZ = 12, NY = 7, NT = 3;
function buildGoal(scene, side, color, netTexture) {
  const own = side < 0, H = GOAL.height, D = GOAL.depth, r = 0.055;
  const group = new THREE.Group();
  group.position.x = side * L; group.scale.x = side; // local +x points out of the court
  const f = new Builder(), n = 10, m = 15;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) f.box(r * 2, H / n, r * 2, { color: i % 2 ? '#ffffff' : color, at: [0, (i + 0.5) * H / n, s * (G + r)] });
  for (let i = 0; i < m; i++) f.box(r * 2, r * 2, (2 * G + r * 4) / m, { color: i % 2 ? '#ffffff' : color, at: [0, H + r, (i + 0.5 - m / 2) * (2 * G + r * 4) / m] });
  if (!own) for (const s of [-1, 1]) f.box(D, 0.05, 0.05, { color: '#c9d2dc', at: [D / 2, 0.025, s * G] });
  const fm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#1c1c1c' });
  if (own) { fm.transparent = true; fm.opacity = 0.7; }
  const frame = new THREE.Mesh(f.build(), glossy(fm)); frame.layers.enable(MIRROR); frame.castShadow = !own; group.add(frame);

  // net: roof + back as one cloth, plus two sides
  const pos = [], uv = [], w = [], idx = [], cell = 0.62;
  const sheet = (nu, nv, at) => {
    const k = pos.length / 3;
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) {
      const q = at(u / nu, v / nv); pos.push(q[0], q[1], q[2]); uv.push(q[3] / cell, q[4] / cell); w.push(q[5]);
    }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = k + v * (nu + 1) + u, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  const top = 0.75 * D;
  sheet(NZ, NT, (u, v) => [v * top, H, (u - 0.5) * 2 * G, u * 2 * G, v * top, 0.35 * v]);
  sheet(NZ, NY, (u, v) => [top + v * (D - top), H * (1 - v), (u - 0.5) * 2 * G, u * 2 * G, top + v * H, Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)) * (1 - v * v) + 0.1]);
  for (const s of [-1, 1]) sheet(NT, NY, (u, v) => [u * (top + v * (D - top)), H * (1 - v), s * G, u * D, v * H, 0]);
  const ng = new THREE.BufferGeometry();
  ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ng.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ng.setIndex(idx);
  const net = new THREE.Mesh(ng, new THREE.MeshBasicMaterial({ map: netTexture, transparent: true, opacity: own ? 0.42 : 0.85, side: THREE.DoubleSide, depthWrite: false }));
  net.renderOrder = 6; net.frustumCulled = false; group.add(net);
  scene.add(group);

  const rest = new Float32Array(pos), P = ng.attributes.position;
  let amp = 0, t = 0, hy = 1, hz = 0;
  return {
    hit(y, z, strength = 1) { amp = strength; t = 0; hy = Math.min(1.8, Math.max(0.3, num(y, 1))); hz = Math.min(1.3, Math.max(-1.3, num(z))); },
    update(dt) {
      if (amp <= 0) return;
      t += dt;
      const a = amp * Math.exp(-t * 1.9);
      const push = a < 0.01 ? 0 : a * (0.62 * Math.exp(-t * 4) + 0.3 * Math.sin(t * 13) * Math.min(1, t * 6));
      if (!push && a < 0.01) amp = 0;
      for (let i = 0; i < w.length; i++) {
        const dy = rest[i * 3 + 1] - hy, dz = rest[i * 3 + 2] - hz, q = w[i] * push * Math.exp(-(dy * dy + dz * dz) * 0.9);
        P.array[i * 3] = rest[i * 3] + q; P.array[i * 3 + 1] = rest[i * 3 + 1] + q * 0.2;
      }
      P.needsUpdate = true;
    },
  };
}

// look: one of HALLS in halls.js
export function buildHall(parent, teams, look, id, mirror) {
  const scene = new THREE.Group(); parent.add(scene);
  buildFloor(scene, look, mirror);
  const stands = buildStands(scene, teams, look), outside = buildOutside(scene, teams, look, id);
  const room = outside.open ? null : buildRoom(scene, look, outside.glass); // walls and roof
  const crowd = buildCrowd(scene, teams);
  const walkers = buildWalkers(scene, outside.shell, teams, id === 'usa');
  const netTexture = canvasTexture(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const q = (i + 0.5) * w / 4; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, w); g.moveTo(0, q); g.lineTo(w, q); g.stroke(); }
  });
  netTexture.wrapS = netTexture.wrapT = THREE.RepeatWrapping;
  const goals = [buildGoal(scene, -1, '#1f5fd0', netTexture), buildGoal(scene, 1, '#e02f3c', netTexture)];
  function dispose() {
    stands.endJoke();
    parent.remove(scene);
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }
  // aerial: the camera is outside, for the TV intro
  function update(dt, excitement, cameraHeight, aerial = false) {
    outside.show(aerial);
    if (room) { room.all.visible = !aerial; room.roof.visible = cameraHeight < 11; }
    stands.update(dt); walkers.update(dt, aerial); crowd.update(dt, excitement); goals[0].update(dt); goals[1].update(dt);
  }
  outside.show(false);
  return { crowd, goals, dispose, update, open: outside.open, mood: outside.mood, flip: outside.flip, joking: stands.joking, setTeams(list) { stands.setTeams(list); crowd.setTeams(list); outside.setTeams(list); walkers.setTeams(list); } };
}
