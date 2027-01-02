// The page behind scripts/stadium-preview.mjs: pictures of the stadiums with the real view code. Every picture is a data URL.
import * as THREE from 'three';
import { createView } from '../../src/view/index.js';
import { CITIES } from '../../src/view/cities/index.js';
import { Builder } from '../../src/view/geo.js';
import { PLOT, WAY } from '../../src/view/kit/rules.js';
import { shapesOf } from '../../src/view/kit/stadium.js';
import { painted } from '../../src/view/paint.js';
import { setLanguage } from '../../src/shared/i18n.js';
import { clubTeam } from '../../src/shared/clubs.js';
import { TEAMS } from '../../src/shared/teams.js';
import { PARTS } from './parts.js';
import { STATES } from './states.js';

const canvas = document.getElementById('c');
let view = null, club = '', flying = false;
setLanguage('de');
const teamsOf = (id) => [clubTeam(id) || TEAMS.blitz, TEAMS.germany].map((t, i) => (i && clubTeam(id) && id !== 'kiel' ? clubTeam('kiel') : t));
function stand(id, size, fill, quality = 'high') {
  flying = false;
  if (!view) { view = createView(canvas, { teams: teamsOf(id) }); view.resize(844, 390); }
  view.setQuality(quality); if (club !== id) { view.setTeams(teamsOf(id)); club = id; }
  const t = performance.now(); view.setStadium(id, { size, fill }); return Math.round(performance.now() - t);
}
// what: { out: seconds of the TV flight } | { match: name in states.js } | { menu: true } | { roof: true } | { replay: true }
function shoot(what) {
  const state = what.match ? STATES[what.match]() : STATES.attack();
  const on = flying && what.out !== undefined && view.intro().t <= what.out; flying = what.out !== undefined;
  if (!on) view.setMode('team'); // a cut, but one flight serves several pictures
  if (flying) { if (!on) view.setMode('intro'); view.resize(84, 39); while (view.intro().t < what.out - 0.11) view.render(state, 0.1); view.resize(844, 390); view.render(state, 0.1); } else if (what.menu) { view.setMode('menu'); view.render(null, 0.1); view.render(null, 0.01); } else if (what.roof) { // the camera of a replay behind the own goal follows a ball that flies up to the roof
    const ball = { ...state.ball, x: 2, y: 22, z: 0, owner: null, mode: 'loose' }, up = { ...state, players: state.players.map((p) => ({ ...p, anim: 'idle' })), ball, passOptions: [], controlled: null };
    view.startReplay({ team: 1, from: [0, 0], z: 0, player: 10, pictures: [up] }); for (let i = 0; i < 3; i++) view.render(up, 0.02);
  } else if (what.replay) {
    view.startReplay({ team: 0, from: [12, 1], z: 1, player: 3, pictures: [state] }); for (let i = 0; i < 3; i++) view.render(state, 0.02);
  } else { view.setMode('match'); for (let i = 0; i < 9; i++) view.render(state, 0.1); }
  view.render(state, 0.001);
  const { calls, triangles } = view.stats(); return { url: canvas.toDataURL('image/png'), calls, triangles };
}

// A simple light without the view, for single shapes. take(list, camera, name): list = [[Builder, shines by itself, order], ...]
function studio(W = 760, H = 480) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputEncoding = THREE.sRGBEncoding; r.setSize(W, H);
  const out = [];
  const take = (list, cam, name, extra = []) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#9cc4e4').convertSRGBToLinear();
    scene.add(new THREE.HemisphereLight('#dfeaff', '#8a8070', 0.75)); const sun = new THREE.DirectionalLight('#fff0d4', 0.85); sun.position.set(-0.6, 0.7, 0.6); scene.add(sun);
    for (const [b, glow, order = 0] of list) if (b.i.length) { const m = new THREE.Mesh(b.build(), glow ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: order >= 0, depthWrite: order >= 0 }) : painted(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.renderOrder = order; scene.add(m); }
    for (const m of extra) scene.add(m); r.render(scene, cam); out.push({ name, url: r.domElement.toDataURL('image/png') });
  };
  const look = (from, to, fov = 32) => { const c = new THREE.PerspectiveCamera(fov, W / H, 1, 2000); c.position.set(...from); c.lookAt(...to); c.updateMatrixWorld(); return c; };
  return { r, out, take, look };
}
// The landmark alone, the plan from above, the three fronts and the wall picture
function studies(id) {
  const file = CITIES[id], { r, out, take, look } = studio(), shapes = [1, 2, 3].map((size) => shapesOf(file, size));
  const s = shapes[2], g = s.landmark.build(); g.computeBoundingBox(); const box = g.boundingBox, m = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() * 0.95 + 4;
  const pair = [[s.landmark, false], [s.landmarkGlow, true]], h = file.landmark.name.de;
  const line = (x0, x1, z, color) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[x0, -z], [x1, -z], [x1, z], [x0, z]].map(([x, q]) => new THREE.Vector3(x, 60, q))), new THREE.LineBasicMaterial({ color }));
  take(pair, look([m.x - R * 0.75, m.y + R * 0.3, m.z + R * 1.4], m.toArray()), `${h}, as in the flight`); take(pair, look([m.x + R * 0.2, m.y + R * 0.12, m.z + R * 1.55], m.toArray()), `${h}, from the long side`);
  const top = new THREE.OrthographicCamera(-228, 228, 144, -144, 1, 900); top.position.set(20, 500, -30); top.up.set(0, 0, -1); top.lookAt(20, 0, -30); top.updateMatrixWorld();
  const all = (q) => [[q.outside.ground, true, -5], [q.outside.land], [q.outside.glow, true], [q.outside.shell], [q.outside.lamp, true], [q.outside.glass, true]];
  take(all(s), top, 'Plan: red = plot of the sizes 1 to 3, yellow = way of the fans', [...PLOT.x1.map((x, i) => line(PLOT.x0, x, PLOT.z[i], '#ff3030')), line(WAY.x0, WAY.x1, WAY.z, '#ffe000')]);
  shapes.forEach((q, i) => take(all(q), look([-150, 46, 92], [0, 8, 0], 36), `size ${i + 1}`));
  r.dispose();
  const [w, hh] = file.art || [1024, 256], c = document.createElement('canvas'); c.width = w; c.height = hh; if (file.mural) { file.mural(c.getContext('2d'), w, hh); out.push({ name: 'wall picture', url: c.toDataURL('image/png') }); }
  return out;
}
// The larger parts of the kit, see parts.js beside this file
function parts() {
  const { r, out, take, look } = studio(600, 420);
  for (const [name, build, from = [-0.55, 0.3, 1]] of PARTS) {
    const b = new Builder(), air = new Builder(); build(b, air); const box = new THREE.Box3(); for (const q of [b, air]) if (q.i.length) { const g = q.build(); g.computeBoundingBox(); box.union(g.boundingBox); }
    const m = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() * 1.6;
    take([[b], [air, true]], look(from.map((v, a) => m.getComponent(a) + v * R), m.toArray()), name); Object.assign(out[out.length - 1], { triangles: (b.i.length + air.i.length) / 3, code: String(build).replace(/^\([^)]*\) => /, '') });
  }
  r.dispose(); return out;
}
window.stadium = { stand, shoot, studies, parts, ids: () => Object.keys(CITIES), names: (id) => [CITIES[id].name.de, CITIES[id].landmark.name.de, !!CITIES[id].stub], add(file) { CITIES[file.id] = file; return file.id; } };
