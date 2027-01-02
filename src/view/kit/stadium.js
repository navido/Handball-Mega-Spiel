// Turns the file of a club (src/view/cities/<id>.js) into the plan of a stadium in one size, for buildHall() in hall.js.
// The form of the file is in "Stadiums of the clubs" in docs/architecture.md.
import * as THREE from 'three';
import { getLanguage } from '../../shared/i18n.js';
import { Builder, canvasTexture } from '../geo.js';
import { lightOf } from '../light.js';
import { dimmed, walled } from '../paint.js';
import { MIRROR } from '../post.js';
import { dice, field } from '../shapes.js';
import { floorOf, lightOfHall, moodOf } from './moods.js';
import { put } from './parts.js';
import { makeRoom } from './room.js';
import { FILL, NEAR, PLOT, WAY } from './rules.js';
import { makeStands, seated } from './stands.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// What every function of a stadium file gets, next to its own builders.
// size 1..3, pick(small, middle, big), grow 0 | 0.5 | 1, rnd() = 0..1 and rnd(a, b), always the same numbers, dice(seed), colors = of the file, X, Z, H = inner size of the hall
function toolsOf(file, size) {
  const pick = (...list) => list[Math.min(size, list.length) - 1], room = { x: pick(30, 34, 41), z: pick(20.5, 24, 31), h: pick(13, 14, 18), ...file.hall?.({ size, pick }) };
  const tools = (seed) => ({ size, pick, grow: (size - 1) / 2, rnd: dice(seed), dice, colors: file.colors, X: room.x, Z: room.z, H: room.h });
  return { room, tools };
}

// The outside: building, land and landmark, one Builder per material like in places.js. Returns the pictures of the signs.
function outside(file, tools, p, name) {
  const signs = [], box = { x0: PLOT.x0, x1: PLOT.x1[2], z: PLOT.z[2] };
  const o = {
    ...tools(11), ...p,
    // true = nothing of any size of the stadium, no way and no flag stands at x, z. m = metres of distance
    free: (x, z, m = 4) => (x < box.x0 - m || x > box.x1 + m || Math.abs(z) > box.z + m) && !(x < WAY.x1 + m && x > WAY.x0 - 6 && Math.abs(z) < 26 + m),
    // Words on the building, at most 4. text: without one the name of the stadium. turn as in put(): -PI / 2 = over the entrance, 0 = on the long side
    sign({ text = name, at, w = 16, h = 2.4, turn = -Math.PI / 2, back = '#1d2c50', ink = '#ffffff' }) { signs.push({ text, at, w, h, turn, back, ink }); },
  };
  file.ground(o);
  file.house({ ...o, rnd: dice(23) });
  const { at, turn = 0, scale = 1, build } = file.landmark, [x, z, y = 0] = typeof at === 'function' ? at(o) : at;
  put([p.land, p.glow], { at: [x, y, z], turn, scale }, ([land, glow]) => build({ ...tools(37), land, glow }));
  return signs;
}

// One picture for all signs, so they need one draw call
export function signMesh(signs) {
  const rows = 4, p = [], uv = [], idx = [], box = new Builder();
  signs.slice(0, rows).forEach(({ at, w, h, turn }, i) => {
    put(box, { at, turn }, (b) => { for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) b._vertex(x, y, 0.1, 0, 0, 1, { r: 1, g: 1, b: 1 }); });
    const k = i * 4, v = 1 - i / rows; uv.push(0, v - 1 / rows, 1, v - 1 / rows, 1, v, 0, v); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  p.push(...box.p);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const map = canvasTexture(1024, 512, (c, W, H) => signs.slice(0, rows).forEach(({ text, w, h, back, ink }, i) => {
    const row = H / rows; c.save(); c.beginPath(); c.rect(0, i * row, W, row); c.clip(); c.fillStyle = back; c.fillRect(0, i * row, W, row);
    c.translate(W / 2, (i + 0.5) * row); c.scale(W / w / (row / h), 1); c.fillStyle = ink; c.font = '900 84px "Arial Black", "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(text), 0, 6, row * w / h * 0.9); c.restore();
  }));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide })); m.frustumCulled = false; return m;
}

// The same data as in makeRoom() -> meshes
function roomMeshes(parent, file, tools, room, glass) {
  const all = new THREE.Group(), roof = new THREE.Group(); parent.add(all); all.add(roof);
  const { r, parts } = makeRoom(tools(53), room), { DoubleSide } = THREE; file.room(r);
  const add = (group, g, material, order = 0) => { const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.renderOrder = order; m.layers.enable(MIRROR); group.add(m); return m; };
  const under = new Builder(); field(under, -60, -40, 60, 40, '#3a4a66');
  if (!glass) add(all, under.build(), new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false }), -11);
  const lit = walled(new THREE.MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), flat = () => dimmed(new THREE.MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), 0.9);
  for (const [group, b, material] of [[all, parts.walls, lit], [all, parts.glow, flat()], [roof, parts.beams, lit], [roof, parts.lamps, flat()]]) if (b.i.length) add(group, b.build(), material); else material.dispose();
  if (parts.pictures.i.length) {
    const g = new THREE.BufferGeometry(), [w, h] = file.art || [1024, 256]; g.setAttribute('position', new THREE.Float32BufferAttribute(parts.pictures.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(parts.pictures.uv, 2)); g.setIndex(parts.pictures.i);
    add(all, g, dimmed(new THREE.MeshBasicMaterial({ map: canvasTexture(w, h, (c) => file.mural(c, w, h)), side: DoubleSide }), 0.8, 0.95)); // calmer than the shirts
  }
  return { all, roof };
}

// size 1..3, fill 0..1. Everything that hall.js, outside.js and index.js want to know about a stadium
export function planOf(file, { size = 1, fill = 0.7 } = {}) {
  size = clamp(Math.round(size) || 1, 1, 3); fill = Math.round(clamp(Number.isFinite(fill) ? fill : 0.7, 0, 1) * 100) / 100;
  const { room, tools } = toolsOf(file, size), say = (text) => text[getLanguage()] || text.de, name = say(file.name), lamp = room.h - 0.7, signs = [];
  return {
    id: file.id, key: `${file.id} ${size} ${fill} ${file.colors} ${getLanguage()}`, club: true, size, fill, name, landmark: say(file.landmark.name),
    look: { ...file.look, hello: say(file.hello) },
    mood: moodOf(file.mood), hall: lightOfHall(file.light), floor: floorOf(file.floor), players: lightOf({ light: {} }),
    place: { open: !!file.open, glass: !!file.glass, build(p) { signs.push(...outside(file, tools, p, name)); } },
    signs, flags: size + 1, street: Math.round(24 + 86 * (0.25 + 0.75 * fill) * (size / 3)), // flags on each side of the way, fans on it
    sealed: !file.open && !file.glass, // nobody can look in, so stands and crowd are not drawn in the flight
    lampHigh: Math.min(lamp, 16.5), hide: room.h - 2, // above this height the camera sees no roof
    lamps: file.open ? null : [[13, lamp, -9], [13, lamp, 9], [room.x - 5, lamp, -9], [room.x - 5, lamp, 9]],
    near: NEAR,
    stands(shirts) {
      const s = makeStands({ ...tools(7), shirts }); file.stands(s); const q = s.result();
      return { ...q, solid: s.solid, glow: s.glow, seats: seated(q.seats, FILL[0] + (FILL[1] - FILL[0]) * fill), places: q.seats.length };
    },
    room: file.open ? null : (parent, glass) => roomMeshes(parent, file, tools, room, glass),
  };
}

// The raw shapes of a stadium without three.js meshes, for the tests and the preview
export function shapesOf(file, size) {
  const { room, tools } = toolsOf(file, size), p = Object.fromEntries(['ground', 'land', 'glow', 'shell', 'lamp', 'glass', 'air'].map((k) => [k, new Builder()]));
  const mark = new Builder(), markGlow = new Builder(), { at, turn = 0, scale = 1, build } = file.landmark; // the landmark once more, alone
  const signs = outside(file, tools, p, file.name.de), o = { ...tools(11) }, [x, z, y = 0] = typeof at === 'function' ? at(o) : at;
  put([mark, markGlow], { at: [x, y, z], turn, scale }, ([land, glow]) => build({ ...tools(37), land, glow }));
  const s = makeStands({ ...tools(7), shirts: ['#ff7a1a', '#1a7ad9'] }); file.stands(s);
  const made = file.open ? null : makeRoom(tools(53), room); made && file.room(made.r);
  return { room, outside: p, signs, landmark: mark, landmarkGlow: markGlow, stands: { solid: s.solid, glow: s.glow, ...s.result() }, inside: made?.parts || null };
}
