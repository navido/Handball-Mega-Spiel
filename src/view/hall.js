// Everything that never moves (court, stands, roof) plus the goals with their nets and the crowd.
import * as THREE from 'three';
import { AREA, COURT, GOAL } from '../shared/constants.js';
import { Builder, canvasTexture, linear, num } from './geo.js';
import { inkOn } from '../shared/color.js';
import { drawCrest } from '../shared/crest.js';
import { t } from '../shared/i18n.js';
import { AREA_LIGHT } from './light.js';
import { polishFloor, polishWall } from './polish.js';
import { MIRRORED } from './mirror.js';
import { createJoke } from './joke.js';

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
  rect(-48, -30, 40, 30, '#3a4a66');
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
  // light wooden boards, multiplied with the colours. Every board also gets a slope and a roughness of its own.
  const planks = [];
  const boards = canvasTexture(512, 512, (c, tw, th) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, tw, th);
    const rows = 14, h = th / rows, rnd = random(11);
    for (let r = 0; r < rows; r++) {
      const start = rnd() * tw, cut = (0.35 + rnd() * 0.3) * tw;
      for (const [x, w] of [[start, cut], [start + cut, tw - cut]]) for (const o of [-tw, 0]) { // twice: the picture repeats
        if (o === 0) planks.push([x, r * h, w, h]);
        const v = 238 + ((r * 5 + (x === start ? 0 : 3)) % 7) * 2.6;
        c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(x + o, r * h, w, h);
        c.fillStyle = 'rgba(90,60,30,.22)'; c.fillRect(x + o, r * h, 1.5, h);
      }
      for (let i = 0; i < 9; i++) { // grain
        const x = rnd() * tw, w = (0.1 + rnd() * 0.3) * tw, y = (r + 0.1 + rnd() * 0.8) * h;
        c.fillStyle = `rgba(110,70,30,${0.04 + rnd() * 0.07})`; for (const o of [-tw, 0]) c.fillRect(x + o, y, w, 1 + rnd() * 1.5);
      }
      c.fillStyle = 'rgba(90,60,30,.2)'; c.fillRect(0, r * h, tw, 1.5);
    }
  });
  boards.anisotropy = 8;
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping;
  const surface = canvasTexture(512, 512, (c, tw) => {
    const rnd = random(23);
    for (const [x, y, w, h] of planks) {
      const slope = [0, 1].map(() => Math.round(128 + (rnd() - 0.5) * 26)), rough = Math.round(60 + rnd() * 120);
      for (const o of [-tw, 0]) {
        const part = (r, g, b, ...q) => { c.fillStyle = `rgb(${r},${g},${b})`; c.fillRect(q[0] + o, q[1], q[2], q[3]); };
        part(slope[0], slope[1], rough, x, y, w, h);
        part(128, 60, 235, x, y, w, 2); part(128, 196, 200, x, y + h - 2, w, 2); // edges fall towards the gap
        part(60, 128, 235, x, y, 2, h); part(196, 128, 200, x + w - 2, y, 2, h);
      }
    }
  });
  surface.encoding = THREE.LinearEncoding; surface.anisotropy = 8;
  surface.wrapS = surface.wrapT = THREE.RepeatWrapping;
  // Drawn first and without depth: nothing is ever below the floor, and marks on it cannot flicker.
  const mesh = new THREE.Mesh(g, polishFloor(new THREE.MeshLambertMaterial({ vertexColors: true, map: boards, depthWrite: false, depthTest: false }), surface, mirror));
  mesh.renderOrder = -10; mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
}

const random = (r) => () => { r = (r * 16807) % 2147483647; return r / 2147483647; };

const ROWS = 6, RISE = 0.62, DEEP = 1.05;
const rowTop = (row) => 0.75 + row * RISE;
// Stairs instead of seats: index of the place in a row behind the goal and at the sides
const STAIRS = { goal: [8, 21], side: [6, 18, 31] };
// All places of the stands: free(x, y, z, face)
function places(free) {
  for (let row = 0; row < ROWS; row++) {
    const y = rowTop(row), o = 5.6 + row * DEEP;
    for (let i = 0; i < 30; i++) if (!STAIRS.goal.includes(i)) free(L + o, y, -14.4 + i, -Math.PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 38; i++) if (!STAIRS.side.includes(i)) free(-14.4 + i, y, s * (W + o), s < 0 ? 0 : Math.PI);
  }
}
// Spectators: [x, y, z, face, random number]
function seats() {
  const out = [], rnd = random(7);
  places((x, y, z, face) => {
    const taken = rnd() < 0.88, shift = (rnd() - 0.5) * 0.2, side = Math.abs(face) < 1 || face > 3;
    if (taken) out.push([x + (side ? shift : 0), y, z + (side ? 0 : shift), face, rnd()]);
  });
  return out;
}

// Light from above on a picture for the boards: bright upper edge, darker towards the floor.
function shadeBoards(g, w, h) {
  const r = g.createLinearGradient(0, 0, 0, h);
  r.addColorStop(0, 'rgba(255,255,255,.22)'); r.addColorStop(0.3, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(10,16,40,0)'); r.addColorStop(1, 'rgba(10,16,40,.34)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 0, w, 4);
}

// Faint blots on a painted wall, so that no colour is flat. Blots over the edge come back on the other side.
function roughen(g, w, h) {
  const rnd = random(31);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w, y = rnd() * h, r = 12 + rnd() * 70, ink = i % 2 ? '255,255,255' : '10,16,40';
    for (const o of [-w, 0, w]) {
      if (x + o + r < 0 || x + o - r > w) continue;
      const q = g.createRadialGradient(x + o, y, 0, x + o, y, r);
      q.addColorStop(0, `rgba(${ink},.07)`); q.addColorStop(1, `rgba(${ink},0)`);
      g.fillStyle = q; g.fillRect(x + o - r, y - r, r * 2, r * 2);
    }
  }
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
    shadeBoards(g, w, h);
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
    shadeBoards(g, w, h);
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// Faint light below the lamps over the far half, only for the low camera of the menu: in a match it would cover the play. The camera always looks towards +x, so one flat shape per lamp is enough.
function buildRays() {
  const pos = [], color = [], idx = [], at = AREA_LIGHT.lamps, low = 3;
  for (let i = 4; i < at.nx; i++) for (let k = 0; k < at.nz; k++) {
    const x = at.x0 + i * at.dx, z = at.z0 + k * at.dz, first = pos.length / 3;
    for (const [y, wide, light] of [[at.y - 0.1, 0.5, 0.05], [(at.y + low) / 2, 1.3, 0.022], [low, 2.1, 0]]) {
      for (const s of [-1, 0, 1]) { pos.push(x, y, z + s * wide); const v = s ? 0 : light; color.push(v, v * 0.93, v * 0.78); }
    }
    for (const r of [0, 3]) for (const s of [0, 1]) { const a = first + r + s; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  m.renderOrder = 7; m.frustumCulled = false;
  return m;
}

function buildStands(scene, teams, look) {
  const b = new Builder();
  const step = look.steps, stairs = '#' + new THREE.Color(step[0]).lerp(new THREE.Color('#ffffff'), 0.28).getHexString();
  // Painted shade: dark where a step meets the next one. from = height where the visible part of the step starts
  const block = (sx, sz, x, z, low, top, color, back) => {
    const k = b.size;
    b.box(sx, top - low, sz, { color, at: [x, (low + top) / 2, z] });
    b.tint((px, py, pz, nx, ny) => (ny > 0.5 ? (back(px, pz) ? 0.7 : 1.3) : py < top - 0.01 ? 0.6 : 1.05), k);
  };
  for (let row = 0; row < ROWS; row++) {
    const h = rowTop(row), o = 5.7 + row * DEEP, c = step[row % 2], low = Math.max(0, h - RISE);
    const behindGoal = (x) => x > L + o, behindSide = (x, z) => Math.abs(z) > W + o;
    if (low) b.box(DEEP, low, 32, { color: step[1], at: [L + o, low / 2, 0] });
    block(DEEP, 32, L + o, 0, low, h, c, behindGoal);
    for (const i of STAIRS.goal) block(DEEP / 2, 0.8, L + o + DEEP / 4, -14.4 + i, h, h + RISE / 2, stairs, behindGoal);
    for (const s of [-1, 1]) {
      if (low) b.box(41, low, DEEP, { color: step[1], at: [4.5, low / 2, s * (W + o)] });
      block(41, DEEP, 4.5, s * (W + o), low, h, c, behindSide);
      for (const i of STAIRS.side) block(0.8, DEEP / 2, -14.4 + i, s * (W + o + DEEP / 4), h, h + RISE / 2, stairs, behindSide);
    }
  }
  // rail in front of the first row, open at the stairs
  const rail = (from, to, at) => { // at(q, y, length): place and size of a bar around q
    const y = rowTop(0), long = to - from;
    for (const q of [0.34, 0.56]) at((from + to) / 2, y + q, long, 0.045);
    const n = Math.max(1, Math.round(long / 2.6));
    for (let i = 0; i <= n; i++) at(from + long * i / n, y + 0.28, 0.05, 0.56);
  };
  const gaps = (list, n) => [-0.6, ...list.flatMap((i) => [i - 0.5, i + 0.5]), n - 0.4].map((i) => i - 14.4);
  const pairs = (g, draw) => { for (let i = 0; i < g.length; i += 2) draw(g[i], g[i + 1]); };
  const metal = '#b9c6d8';
  pairs(gaps(STAIRS.goal, 30), (from, to) => rail(from, to, (q, y, long, h) => b.box(0.045, h, long, { color: metal, at: [L + 5.24, y, q] })));
  for (const s of [-1, 1]) pairs(gaps(STAIRS.side, 38), (from, to) => rail(from, to, (q, y, long, h) => b.box(long, h, 0.045, { color: metal, at: [q, y, s * (W + 5.24)] })));
  // walls and roof, the walls get darker towards the floor
  const walls = b.size;
  b.box(0.4, 13, 60, { color: look.wall, at: [L + 14, 6.5, 0] });
  b.box(0.45, 1.2, 60, { color: look.band, at: [L + 13.95, 7.2, 0] });
  for (const s of [-1, 1]) {
    b.box(90, 13, 0.4, { color: look.side, at: [0, 6.5, s * (W + 14)] });
    b.box(90, 1.2, 0.45, { color: look.band, at: [0, 7.2, s * (W + 13.95)] });
  }
  b.tint((x, y) => 0.68 + 0.32 * Math.min(1, y / 7), walls);
  // pictures of the country on the three walls, above the band
  const mural = canvasTexture(1024, 256, (g, w, h) => { g.fillStyle = look.wall; g.fillRect(0, 0, w, h); look.mural(g, w, h); roughen(g, w, h); });
  mural.wrapS = THREE.RepeatWrapping;
  const picture = new THREE.MeshBasicMaterial({ map: mural, color: '#d8d8d8' });
  for (const [x, z, turn, width] of [[L + 13.7, 0, -Math.PI / 2, 48], [10, -W - 13.7, 0, 48], [10, W + 13.7, Math.PI, 48]]) {
    const geometry = new THREE.PlaneGeometry(width, 5.9), uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * width / 23.6);
    const m = new THREE.Mesh(geometry, picture); m.position.set(x, 10.75, z); m.rotation.y = turn; scene.add(m);
  }
  const roof = new Builder(); // hidden when the camera is higher, which happens on an iPad
  roof.box(90, 0.3, 50, { color: '#3b4d70', at: [0, 13, 0] });
  for (let x = -30; x <= 30; x += 7.5) roof.box(0.35, 0.5, 48, { color: '#8ea6c9', at: [x, 12.2, 0] });
  // benches, one per team on the side of the suspended players; the back has the team colour
  const backs = teams.map((t, i) => {
    const x = i ? 7 : -7;
    b.box(6.2, 0.08, 0.5, { color: '#d9a066', at: [x, 0.48, W + 2.6] });
    for (const q of [-2.7, 0, 2.7]) b.box(0.1, 0.48, 0.4, { color: '#dfe6ee', at: [x + q, 0.24, W + 2.6] });
    const back = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 0.08), new THREE.MeshLambertMaterial());
    back.position.set(x, 0.85, W + 2.86); scene.add(back);
    return back;
  });
  const paint = polishWall(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const mesh = new THREE.Mesh(b.build(), paint), top = new THREE.Group();
  mesh.frustumCulled = false;
  top.add(new THREE.Mesh(roof.build(), paint));
  scene.add(mesh, top);

  const lamps = new Builder();
  const at = AREA_LIGHT.lamps;
  for (let i = 0; i < at.nx; i++) for (let k = 0; k < at.nz; k++) lamps.box(3, 0.12, 0.7, { color: '#ffffff', at: [at.x0 + i * at.dx, at.y, at.z0 + k * at.dz] });
  const lm = new THREE.Mesh(lamps.build(), new THREE.MeshBasicMaterial({ color: '#fffbe8' }));
  lm.frustumCulled = false;
  const rays = buildRays();
  top.add(lm, rays);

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
  const boards = new THREE.MeshBasicMaterial({ map: makeBoards(teams, look), side: THREE.DoubleSide, color: '#e4e4e4', toneMapped: false });
  scene.add(new THREE.Mesh(bg, boards));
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
  return { top, rays, setTeams, update, endJoke, joking: () => !!funny };
}

// One seat for every place, also below the spectators.
function buildSeats(scene, look) {
  const b = new Builder();
  b.box(0.62, 0.36, 0.06, { at: [0, 0.4, -0.3] });
  b.add(new THREE.PlaneGeometry(0.62, 0.42), { at: [0, 0.23, -0.08], rot: [-Math.PI / 2, 0, 0] });
  b.tint((x, y) => (y > 0.5 ? 1.1 : 0.7));
  const seat = '#' + new THREE.Color(look.out).lerp(new THREE.Color(look.steps[0]), 0.35).getHexString();
  const list = [], o = new THREE.Object3D();
  places((x, y, z, face) => { o.position.set(x, y, z); o.rotation.y = face; o.updateMatrix(); list.push(o.matrix.clone()); });
  const m = new THREE.InstancedMesh(b.build(), new THREE.MeshLambertMaterial({ vertexColors: true, color: linear(seat) }), list.length);
  list.forEach((q, i) => m.setMatrixAt(i, q));
  m.frustumCulled = false; scene.add(m);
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
  body.tint((x, y) => 0.7 + 0.38 * Math.min(1, y / 0.6)); // darker towards the seat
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
  const frame = new THREE.Mesh(f.build(), fm); frame.castShadow = !own; frame.layers.enable(MIRRORED); group.add(frame);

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
// mirror: uniforms of createMirror()
export function buildHall(parent, teams, look, mirror) {
  const scene = new THREE.Group(); parent.add(scene);
  buildFloor(scene, look, mirror);
  const stands = buildStands(scene, teams, look), roof = stands.top;
  buildSeats(scene, look);
  const crowd = buildCrowd(scene, teams);
  const netTexture = canvasTexture(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const q = (i + 0.5) * w / 4; g.beginPath(); g.moveTo(q, 0); g.lineTo(q, w); g.moveTo(0, q); g.lineTo(w, q); g.stroke(); }
  });
  netTexture.wrapS = netTexture.wrapT = THREE.RepeatWrapping;
  const goals = [buildGoal(scene, -1, '#1f5fd0', netTexture), buildGoal(scene, 1, '#e02f3c', netTexture)];
  function dispose() {
    stands.endJoke();
    parent.remove(scene);
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.userData.surface?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }
  return { crowd, goals, dispose, joking: stands.joking, setTeams(list) { stands.setTeams(list); crowd.setTeams(list); }, update(dt, excitement, cameraHeight, rays) { roof.visible = cameraHeight < 11; stands.rays.visible = rays; stands.update(dt); crowd.update(dt, excitement); goals[0].update(dt); goals[1].update(dt); } };
}
