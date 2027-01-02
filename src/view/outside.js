// The stadium from the outside and the land around it. What a country looks like is in places.js.
import * as THREE from 'three';
import { Builder, linear } from './geo.js';
import { loft, post, quad } from './shapes.js';
import { signMesh } from './kit/stadium.js';
import { ground, painted, shining, skyMaterial } from './paint.js';
import { createBeams, createWeather } from './weather.js';
import { MIRROR } from './post.js';

const L = 20, W = 10, ROWS = 6; // court and stands, see hall.js

// The fourth side of the stands. During a match the camera is there, so it exists only for the flight.
function backStand(b, look) {
  const shirts = ['#f4f1e8', '#ffd23f', '#e3587a', '#46b48c', '#7a68c9', '#5f8fd0'];
  let r = 5; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let row = 0; row < ROWS; row++) {
    const h = 0.75 + row * 0.62, o = row * 1.05, c = look.steps[row % 2];
    b.box(1.05, h, 32, { color: c, at: [-(L + 5.7 + o), h / 2, 0] });
    for (let i = 0; i < 28; i++) if (rnd() < 0.85) b.box(0.5, 0.95, 0.55, { color: shirts[Math.floor(rnd() * 6)], at: [-(L + 5.6 + o), h + 0.5, -14 + i] });
    for (const s of [-1, 1]) {
      b.box(9.2, h, 1.05, { color: c, at: [-20.5, h / 2, s * (W + 5.7 + o)] });
      for (let i = 0; i < 8; i++) if (rnd() < 0.85) b.box(0.55, 0.95, 0.5, { color: shirts[Math.floor(rnd() * 6)], at: [-24 + i, h + 0.5, s * (W + 5.6 + o)] });
      loft(b, [[0, 0.18 + o + 1.05, 0.18 + o + 1.05, c], [h, 0.18 + o + 1.05, 0.18 + o + 1.05, c], [h, 0.18 + o, 0.18 + o]], { seg: 6, at: [-25, 0, s * 15.1], from: s > 0 ? Math.PI / 2 : Math.PI, to: s > 0 ? Math.PI : Math.PI * 1.5 });
    }
  }
}

export function buildOutside(parent, teams, plan) {
  const { place, mood, look } = plan, root = new THREE.Group(), shell = new THREE.Group();
  root.scale.z = place.flip ? -1 : 1;
  parent.add(root); root.add(shell);
  const p = Object.fromEntries(['ground', 'land', 'glow', 'shell', 'lamp', 'glass', 'air'].map((k) => [k, new Builder()]));
  place.build(p);
  if (place.open || place.glass) backStand(p.shell, look);
  const add = (group, builder, material, order = 0) => {
    if (!builder.i.length) return;
    const m = new THREE.Mesh(builder.build(), material); m.renderOrder = order; m.frustumCulled = false; group.add(m); return m;
  };
  const { DoubleSide } = THREE, flat = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, side: DoubleSide, ...o });
  const lit = () => painted(new THREE.MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  const solid = (group, b) => { const m = add(group, b, lit()); if (m) m.castShadow = m.receiveShadow = true; };
  const behind = { depthTest: false, depthWrite: false }; // painted before everything else, like the floor of the court
  const sky = new THREE.Mesh(new THREE.SphereGeometry(850, 24, 12), skyMaterial(mood)); sky.renderOrder = -20; sky.frustumCulled = false; sky.layers.enable(MIRROR); root.add(sky);
  add(root, p.ground, ground(flat({ ...behind, color: linear(mood.land || (mood.night ? '#8f98d8' : '#ffffff')) })), -15);
  // long shadows of the building and the trees on the painted ground
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), new THREE.ShadowMaterial({ color: linear(mood.shade), opacity: 0.55, ...behind }));
  shade.rotation.x = -Math.PI / 2; shade.renderOrder = -14; shade.receiveShadow = true; shade.material.transparent = false; shade.material.blending = THREE.CustomBlending; shell.add(shade);
  // The court has no depth. This invisible plate hides what lies below it, such as the streets under a roof.
  const plate = new Builder(); loft(plate, [[-0.06, 48.5, 36.5], [-0.06, 0, 0]], { e: 8, seg: 48 });
  add(root, plate, flat({ colorWrite: false }), -9);
  solid(root, p.land); add(root, p.glow, shining(flat()));
  add(root, p.air, flat({ transparent: true, opacity: 0.38, depthWrite: false }));
  solid(shell, p.shell); add(shell, p.lamp, shining(flat()));
  add(shell, p.glass, flat({ transparent: true, opacity: 0.26, depthWrite: false }), 7);
  if (plan.signs?.length) shell.add(signMesh(plan.signs));
  // flags in the colours of both teams along the way to the entrance
  const poles = new Builder();
  const flags = teams.map((_, i) => {
    const b = new Builder(), s = i ? -1 : 1;
    for (let q = 0; q < plan.flags; q++) {
      const x = -52 - q * 11, z = s * 20; post(poles, x, 0, z, 0.22, 13, '#eef2f7', 0.16, 5);
      quad(b, [x, 8.4, z], [x + 2.6, 8.1, z + 0.5], [x + 2.6, 12.5, z + 0.5], [x, 12.8, z], '#ffffff'); quad(b, [x + 2.6, 8.1, z + 0.5], [x + 5.4, 8.5, z - 0.2], [x + 5.4, 12.9, z - 0.2], [x + 2.6, 12.5, z + 0.5], '#e4e4e4');
    }
    const m = new THREE.Mesh(b.build(), flat()); m.frustumCulled = false; if (plan.flags) shell.add(m); return m;
  });
  if (plan.flags) solid(shell, poles);
  // the air: weather in the open, dust in the light of the lamps under a roof
  const weather = mood.weather ? createWeather(parent, mood.weather) : null, motes = place.open ? null : createWeather(parent, 'motes');
  const spots = place.open ? [[33, -28], [33, 28]].map(([x, z]) => [[x, 20, z], [x * 0.25, 0, z * 0.1], 1.6, 9]) : [-15, 0, 15, 27].flatMap((x) => [[[x, plan.lampHigh, -9], [x - 2, 0, -5], 0.7, 4.2], [[x, plan.lampHigh, 9], [x - 2, 0, 5], 0.7, 4.2]]);
  const beams = createBeams(parent, spots, place.open ? '#fff0c8' : '#ffe2b0', place.open ? 0.16 : 0.13);
  const setTeams = (list) => flags.forEach((m, i) => m.material.color.copy(linear(list[i].colors.shirt)));
  setTeams(teams);
  return {
    shell, open: !!place.open, mood, glass: !!place.glass, flip: !!place.flip, setTeams,
    // from outside everything is there. Inside, only an open stadium and a glass roof show the land
    show(outside) {
      shell.visible = outside; root.visible = outside || !!place.open || !!place.glass;
      if (weather) { weather.mesh.visible = outside || !!place.open; weather.strength(outside ? 1 : 0.5, outside ? 60 : 34); }
      if (motes) motes.mesh.visible = !outside;
      beams.visible = !outside || !!place.open;
    },
  };
}
