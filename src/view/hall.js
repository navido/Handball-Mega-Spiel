// Everything that never moves (court, stands, roof) plus the goals with their nets and the crowd.
import * as THREE from 'three';
import { AREA, COURT, GOAL } from '../shared/constants.js';
import { Builder, canvasTexture, linear, num } from './geo.js';
import { flood, lampsOf, stage } from './light.js';
import { createWall } from './wall.js';
import { inkOn } from '../shared/color.js';
import { drawCrest } from '../shared/crest.js';
import { t } from '../shared/i18n.js';
import { BOARDS, SIGNS } from './boards.js';
import { NET_TIME, netPush } from './impact.js';
import { createJoke } from './joke.js';
import { buildOutside } from './outside.js';
import { dimmed, glossy, housed } from './paint.js';
import { MIRROR } from './post.js';
import { buildCrowd, buildWalkers } from './crowd.js';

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

function buildFloor(scene, plan, mirror) {
  const look = plan.look, floor = new Builder(), wood = look.wood, blue = look.out, line = '#ffffff';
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
  const l = plan.floor, own = { uTint: { value: linear(l.tint) }, uEdge: { value: linear(l.edge) }, uLamp: { value: linear(l.lamp) }, uStreak: { value: l.streak }, uLamps: { value: (plan.lamps || lampsOf(plan.place.open)).map((p) => new THREE.Vector3(...p)) }, uEve: stage.uEve, ...flood };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: boards, depthWrite: false, depthTest: false });
  // polished: the picture from below the floor, a little wavy, stronger at a flat angle
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mirror, own);
    s.vertexShader = 'varying vec3 vEye; varying vec3 vWorld;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vEye = (vec4(-mvPosition.xyz, 0.) * viewMatrix).xyz; vWorld = transformed;');
    s.fragmentShader = 'uniform sampler2D uMirror; uniform vec2 uScreen; uniform float uGloss, uStreak, uFlood, uEve; uniform vec3 uTint, uEdge, uLamp, uLamps[4]; varying vec3 vEye; varying vec3 vWorld;\n' + s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      vec2 sc = gl_FragCoord.xy / uScreen; sc.y = 1. - sc.y; sc.x += sin(vWorld.z * 2.1) * .0012;
      vec3 m = vec3(0.); for (int i = -2; i <= 2; i++) m += pow(texture2D(uMirror, sc + vec2(.0014 * float(i), .0045 * float(i))).rgb, vec3(2.2)) * .2;
      float flat1 = pow(1. - clamp(normalize(vEye).y, 0., 1.), 2.);
      // the light of the country: calm in the middle, more colour at the edge. White lines stay almost white.
      float mid = 1. - smoothstep(5., 23., length(vWorld.xz * vec2(.85, 1.35))), white = smoothstep(.75, .95, min(vColor.r, min(vColor.g, vColor.b)));
      outgoingLight *= mix(mix(uEdge, uTint, mid), vec3(1.), white * .6);
      outgoingLight += diffuseColor.rgb * uLamp * uFlood * (.3 + .7 * mid);
      // long streaks of the lamps on the varnish, broken a little by the boards
      vec3 toEye = normalize(vEye); vec2 back = normalize(toEye.xz + 1e-5), across = vec2(-back.y, back.x); float shine = 0., grain = .8 + .4 * fract(sin(floor(vWorld.z * 2.667) * 12.9898 + floor(vWorld.x / 3.) * 78.233) * 43758.5453);
      for (int i = 0; i < 4; i++) { vec3 d = normalize(uLamps[i] - vWorld) - vec3(-toEye.x, toEye.y, -toEye.z); float a = dot(d.xz, across), b = dot(d.xz, back); shine += exp(-a * a * 420. * grain - b * b * 2.6); }
      outgoingLight += uLamp * shine * uStreak * (1. - .9 * uEve) * (.22 + .55 * flat1) * grain;
      outgoingLight = mix(outgoingLight, m, uGloss * (.1 + .42 * flat1)) + m * m * uGloss * .12;
      outgoingLight *= mix(1., .78, smoothstep(0., 3.6, length(max(abs(vWorld.xz) - vec2(20., 10.), 0.)))); // the light gets weaker outside the lines
      gl_FragColor = vec4(outgoingLight, diffuseColor.a);`);
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.renderOrder = -10; mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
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

function buildStands(scene, teams, plan) {
  const { look } = plan, { seats, heightAt, climb, video, solid: b, glow } = plan.stands(teams.map((t) => t.colors.shirt));
  // benches, one per team on the side of the suspended players; the back has the team colour
  const backs = teams.map((t, i) => {
    const x = i ? 7 : -7;
    b.box(6.2, 0.08, 0.5, { color: '#d9a066', at: [x, 0.48, W + 2.6] });
    for (const q of [-2.7, 0, 2.7]) b.box(0.1, 0.48, 0.4, { color: '#dfe6ee', at: [x + q, 0.24, W + 2.6] });
    const back = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 0.08), new THREE.MeshLambertMaterial());
    back.position.set(x, 0.85, W + 2.86); scene.add(back);
    return back;
  });
  const mesh = new THREE.Mesh(b.build(), housed(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  mesh.frustumCulled = false; scene.add(mesh);
  if (glow.i.length) { const m = new THREE.Mesh(glow.build(), dimmed(new THREE.MeshBasicMaterial({ vertexColors: true }), 0.85)); m.frustumCulled = false; scene.add(m); }

  const pos = [], uv = [], idx = [];
  const quad = (a, e, rep, off) => { // from the left to the right end, seen from the court
    const k = pos.length / 3;
    pos.push(a[0], 0.05, a[1], e[0], 0.05, e[1], e[0], 1, e[1], a[0], 1, a[1]);
    uv.push(off, 0, off + rep, 0, off + rep, 1, off, 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const { from, to, first, count } of BOARDS) quad(from, to, count / SIGNS, first / SIGNS);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx);
  const boards = dimmed(new THREE.MeshBasicMaterial({ map: makeBoards(teams, look), side: THREE.DoubleSide }), 0.66, 0.86); // easy to read, but calmer than the shirts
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
  return { seats, heightAt, climb, video, setTeams, update, endJoke, joking: () => !!funny };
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
  // last number = how far it gives way. The sheets share it at their seams, so no gap opens. It is 0 at the posts and the bar.
  const top = 0.75 * D, slack = (u, v) => Math.sin(Math.PI * (u * 0.96 + 0.02)) * (1 - v * v) * 0.95 + 0.05;
  sheet(NZ, NT, (u, v) => [v * top, H, (u - 0.5) * 2 * G, u * 2 * G, v * top, v * slack(u, 0)]);
  sheet(NZ, NY, (u, v) => [top + v * (D - top), H * (1 - v), (u - 0.5) * 2 * G, u * 2 * G, top + v * H, slack(u, v)]);
  for (const s of [-1, 1]) sheet(NT, NY, (u, v) => [u * (top + v * (D - top)), H * (1 - v), s * G, u * D, v * H, u * slack(0, v)]);
  const ng = new THREE.BufferGeometry();
  ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ng.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ng.setIndex(idx);
  const net = new THREE.Mesh(ng, new THREE.MeshBasicMaterial({ map: netTexture, transparent: true, opacity: own ? 0.42 : 0.85, side: THREE.DoubleSide, depthWrite: false }));
  net.renderOrder = 6; net.frustumCulled = false; group.add(net);
  scene.add(group);

  const rest = new Float32Array(pos), P = ng.attributes.position;
  let amp = 0, t = 0, hy = 1, hz = 0;
  return {
    // wait = seconds until the ball reaches the net
    hit(y, z, strength = 1, wait = 0) { amp = strength; t = -wait; hy = Math.min(1.8, Math.max(0.3, num(y, 1))); hz = Math.min(1.3, Math.max(-1.3, num(z))); },
    update(dt) {
      if (amp <= 0) return;
      t += dt;
      if (t >= NET_TIME) amp = 0; // netPush() is 0 now, so this round puts everything back
      for (let i = 0; i < w.length; i++) {
        const x = rest[i * 3], y = rest[i * 3 + 1], q = w[i] * netPush(Math.hypot(y - hy, rest[i * 3 + 2] - hz), t, amp);
        P.array[i * 3] = Math.max(x * 0.7, x + q); P.array[i * 3 + 1] = y + Math.abs(q) * 0.15; // swinging back it stays behind the goal line
      }
      P.needsUpdate = true;
    },
  };
}

// plan: countryPlan() or clubPlan() in stadium.js
export function buildHall(parent, teams, plan, mirror) {
  const scene = new THREE.Group(), inner = new THREE.Group(); parent.add(scene); scene.add(inner); // inner: nobody sees it from outside
  const stands = buildStands(inner, teams, plan), outside = buildOutside(scene, teams, plan);
  buildFloor(scene, plan, mirror);
  const wall = stands.video ? createWall(inner, teams) : null;
  const room = plan.room ? plan.room(scene, outside.glass) : null; // walls and roof
  const crowd = buildCrowd(inner, teams, stands.seats, plan.near);
  const walkers = buildWalkers(scene, outside.shell, teams, !!plan.onRoof, stands.heightAt, { street: plan.street, climb: stands.climb });
  const netTexture = canvasTexture(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const q = (i + 0.5) * w / 4; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, w); g.moveTo(0, q); g.lineTo(w, q); g.stroke(); }
  });
  netTexture.wrapS = netTexture.wrapT = THREE.RepeatWrapping;
  const goals = [buildGoal(scene, -1, '#1f5fd0', netTexture), buildGoal(scene, 1, '#e02f3c', netTexture)];
  function dispose() {
    stands.endJoke(); wall?.dispose();
    parent.remove(scene);
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }
  // mood: crowdMood() in fans.js. aerial: the camera is outside, for the TV intro
  // score: of the match, for the video walls. picture: the last finished picture or null
  function update(dt, mood, cameraHeight, aerial = false, score = null, picture = null) {
    wall?.update(dt, score, picture);
    outside.show(aerial); inner.visible = !(aerial && plan.sealed);
    if (room) { room.all.visible = !aerial; room.roof.visible = cameraHeight < plan.hide; }
    stands.update(dt); walkers.update(dt, aerial); crowd.update(dt, mood); goals[0].update(dt); goals[1].update(dt);
  }
  outside.show(false);
  return { plan, crowd, goals, dispose, filmed: !!wall, update, seats: stands.seats, heightAt: stands.heightAt, open: outside.open, mood: outside.mood, flip: outside.flip, joking: stands.joking, setTeams(list) { wall?.setTeams(list); stands.setTeams(list); crowd.setTeams(list); outside.setTeams(list); walkers.setTeams(list); } };
}
