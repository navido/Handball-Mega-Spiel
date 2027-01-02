// The ceremony of the Eurotops: the night of the final in a full arena. A round stage, a gate of light and stars, flags, beams, fans, confetti cannons.
// It has a scene, a camera and figures of its own, like podium.js. Places and times come from shared/ceremony.js, so the sound fits both.
// What is different: the cup lands in front of the captain, and at CUP.lands the team lifts it. Then the cannons fire.
import * as THREE from 'three';
import { CAPTAIN, CUP, DONE, STEPS, lineUp, risen } from '../shared/ceremony.js';
import { animate, newMotion } from './anim.js';
import { EURO_CUP, createEuroCup, starShape } from './euro-cup.js';
import { drawCrest } from '../shared/crest.js';
import { B, HAND, makeFigure, makeShirtTexture } from './figure.js';
import { Builder, canvasTexture, clamp, linear, smooth } from './geo.js';
import { mark, painted, time } from './paint.js';
import { polishFigure, setPolish } from './polish.js';
import { beam, dice, disc, loft, post, quad } from './shapes.js';

const BIG = 6; // see podium.js: post.js and paint.js are made for buildings
const FOV = 30, DEEP = 2.5;
const MOOD = { light: '#fff0dc', power: 1.3, sky: '#d6ccff', earth: '#8a5fa8', fill: 0.78, back: '#ff6ad0', mist: ['#4a2f9c', 0.0012, 9, 0.0003], shade: '#1d1560', warm: '#ffe9c4' };
const GOLD = '#ffc933', METAL = [GOLD, '#dfe8f6', '#e08a4c'], NAVY = '#1c2468', GATE = { y: 4.4, z: -4.4, r: 3.05 };

// The way of the cup. It comes down from the lights, the captain takes it in front of the body, and the lift ends exactly at CUP.lands.
export const LIFT = { takes: CUP.at + 0.85, up: CUP.lands };
export const cupDown = (t) => (1 - clamp((t - CUP.at) / (LIFT.takes - CUP.at), 0, 1)) ** 2; // 1 = in the lights, 0 = in the hands
export const lifted = (t) => smooth(LIFT.takes + 0.1, LIFT.up, t); // 0 = in front of the body, 1 = over the head

// Flags of Europe made of stripes and crosses: { h: stripes from the top }, { v: stripes from the pole }, { x: ground, cross, inner cross }
export const FLAGS = [
  { h: ['#1b1b1f', '#d81e2c', '#ffce1f'] }, { v: ['#2346a8', '#ffffff', '#e23040'] }, { x: ['#1f5fb0', '#ffce1f'] }, { h: ['#d8303a', '#ffffff', '#2f7d4a'] }, { h: ['#c92434', '#ffc81f', '#ffc81f', '#c92434'] },
  { x: ['#d3202f', '#ffffff'] }, { v: ['#1f4aa8', '#ffd21f', '#d3283a'] }, { h: ['#ffffff', '#ffffff', '#dc2f45'] }, { x: ['#cf2436', '#ffffff', '#1f3f8a'] }, { v: ['#2a8a4a', '#2a8a4a', '#d8303a', '#d8303a', '#d8303a'] },
  { h: ['#d8303a', '#ffffff', '#2f5fc0'] }, { v: ['#2a9a52', '#ffffff', '#dc3040'] }, { v: ['#1b1b1f', '#ffd21f', '#d8303a'] }, { h: ['#2f9a5a', '#ffffff', '#ff8a2a'] },
];
// A cloth in the plane of x and y with the corner at the pole. at(u, v) -> [x, y, z], v goes down. gloss = how far a point swings
function flag(b, look, at, swing) {
  const piece = (u0, v0, u1, v1, color) => {
    const from = b.size; quad(b, at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0), color);
    [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].forEach(([u, v], i) => { b.gloss[from + i] = swing(u, v); });
  };
  const N = 6, cut = (edges) => edges.slice(1).map((e, i) => [edges[i], e]);
  if (look.h) look.h.forEach((c, i, { length: n }) => { for (let k = 0; k < N; k++) piece(k / N, i / n, (k + 1) / N, (i + 1) / n, c); });
  else if (look.v) look.v.forEach((c, i, { length: n }) => { for (let k = 0; k < 2; k++) for (let q = 0; q < 2; q++) piece((i + k / 2) / n, q / 2, (i + (k + 1) / 2) / n, (q + 1) / 2, c); });
  else { // the inner cross is part of the cut, so nothing lies in the same plane
    const [ground, cross, inner = cross] = look.x, band = (v, a, d) => v > a && v < d;
    for (const [a, c] of cut([0, 0.15, 0.28, 0.33, 0.4, 0.45, 0.65, 0.83, 1])) for (const [d, e] of cut([0, 0.38, 0.45, 0.55, 0.62, 1])) { const u = (a + c) / 2, v = (d + e) / 2; piece(a, d, c, e, band(u, 0.33, 0.4) || band(v, 0.45, 0.55) ? inner : band(u, 0.28, 0.45) || band(v, 0.38, 0.62) ? cross : ground); }
  }
}

const DIGITS = { 1: [[-0.15, 0.15], [0.03, 0.3], [0.03, -0.3]], 2: [[-0.17, 0.17], [-0.08, 0.29], [0.1, 0.29], [0.18, 0.14], [0.12, 0], [-0.18, -0.28], [0.2, -0.28]], 3: [[-0.17, 0.28], [0.15, 0.28], [-0.02, 0.05], [0.12, 0.02], [0.18, -0.12], [0.1, -0.26], [-0.06, -0.29], [-0.18, -0.2]] };
const star = (b, r, x, y, z, color, turn = 0, deep = 0.06) => b.add(new THREE.ExtrudeGeometry(starShape(r, 0.47), { depth: deep, bevelEnabled: false }), { color, at: [x, y, z], rot: [0, 0, turn] });

// A round block of blue glass with light around the top. body: painted, light: glows
function stepShapes(body, light, { place, wide, high }) {
  const w = wide / 2, f = DEEP / 2, metal = METAL[place - 1], o = { seg: 44, e: 5 };
  loft(body, [[0, w - 0.02, f - 0.02], [high - 0.13, w - 0.02, f - 0.02], [high - 0.13, w, f], [high, w, f], [high, 0, 0]].map((r, i) => [...r, i === 3 ? '#39479f' : i === 2 ? '#e9eeff' : i === 1 ? '#e9eeff' : NAVY]), o);
  loft(light, [[high - 0.17, w + 0.03, f + 0.03], [high - 0.08, w + 0.03, f + 0.03]], { ...o, color: metal });
  loft(light, [[0.04, w + 0.03, f + 0.03], [0.1, w + 0.03, f + 0.03]], { ...o, color: metal });
  const s = Math.min(1.25, high * 1.02), y = high * 0.47, pts = DIGITS[place].map(([u, v]) => [u * s, y + v * s]), z = f + 0.06;
  pts.forEach((p, i) => {
    light.add(new THREE.CylinderGeometry(0.066 * s, 0.066 * s, 0.1, 12), { color: metal, at: [p[0], p[1], z], rot: [Math.PI / 2, 0, 0] });
    if (i) { const a = pts[i - 1], l = Math.hypot(p[0] - a[0], p[1] - a[1]); light.box(l, 0.132 * s, 0.1, { color: metal, at: [(p[0] + a[0]) / 2, (p[1] + a[1]) / 2, z], rot: [0, 0, Math.atan2(p[1] - a[1], p[0] - a[0])] }); }
  });
  if (place === 1) {
    loft(body, [[high, 1.62, 0.5], [high + 0.42, 1.62, 0.5], [high + 0.42, 0, 0]].map((r, i) => [...r, i ? '#39479f' : NAVY]), { ...o, at: [0, 0, -0.62] }); // the bench of the second row
    loft(light, [[high + 0.34, 1.64, 0.52], [high + 0.4, 1.64, 0.52]], { ...o, color: metal, at: [0, 0, -0.62] });
    for (const e of [1, -1]) for (const [x, r] of [[0.72, 0.2], [1.15, 0.13]]) star(light, r, e * x, y, f - 0.02, metal, 0, 0.08);
  }
}

// Stands on a curve around the stage. row 0..ROWS - 1, a = angle, 0 = behind the stage
const ROWS = 9, MID = 3, rowAt = (row) => ({ r: 15.5 + row * 1.1, y: -0.75 + row * 0.74 });
const round = (r, a) => [Math.sin(a) * r, MID - Math.cos(a) * r];
export function fanSpots() { // the camera comes from the left, so there are more fans on the right
  const list = [], r = dice(505);
  for (let row = 0; row < ROWS; row++) { const s = rowAt(row), step = 0.92 / s.r; for (let a = -1.15 + (row % 2) * step / 2; a < 1.75; a += step) { const [x, z] = round(s.r + r(-0.1, 0.1), a + r(-0.1, 0.1) * step); list.push({ x, y: s.y, z, a, row, size: r(0.92, 1.14), mood: r(0, 1), pick: r(0, 1), skin: Math.floor(r(0, 5)) }); } }
  return list;
}

// Everything that stands still and never changes: solid = lit by the lamps, hall = dark and flat, glow = lamps (gloss = when they light up), moving = flags
export function arenaShapes() {
  const solid = new Builder(), hall = new Builder(), glow = new Builder({ gloss: true }), moving = new Builder({ gloss: true }), floor = new Builder(), r = dice(88), span = [Math.PI, Math.PI * 2]; // span = the half behind the stage
  const arc = (b, rows, o = {}) => loft(b, rows, { seg: 48, from: span[0] - 0.35, to: span[1] + 0.35, at: [0, 0, MID], ...o });
  const phase = (v, draw) => { glow.shiny = v; draw(); };
  // the hall: ground, steps of the stands, wall, roof
  disc(hall, 0, MID, 30, 30, '#0c0c33', -1.3);
  for (let i = 0; i < ROWS; i++) { const s = rowAt(i); arc(hall, [[s.y - 0.74, s.r - 0.55, s.r - 0.55, '#171a52'], [s.y, s.r - 0.55, s.r - 0.55, '#10123f'], [s.y, s.r + 0.56, s.r + 0.56]]); }
  const top = rowAt(ROWS);
  arc(hall, [[top.y - 0.74, top.r - 0.5, top.r - 0.5, '#2a2172'], [top.y + 1.2, top.r - 0.4, top.r - 0.4, '#1f1a60'], [top.y + 3.4, top.r, top.r, '#17154d'], [top.y + 6, top.r, top.r, '#100f3a'], [top.y + 10, top.r - 4, top.r - 4, '#0b0b2c'], [top.y + 12, 0, 0]]);
  for (const [y, k] of [[top.y + 1.16, 0], [top.y + 3.3, 0.5]]) phase(k, () => arc(glow, [[y, top.r - 0.62, top.r - 0.62], [y + 0.1, top.r - 0.62, top.r - 0.62]], { color: k ? '#35c8ff' : '#ff4fb4' }));
  // the stage
  loft(solid, [[-1.3, 7.6, 7.6, '#272f86'], [-0.16, 7.9, 7.9, '#dfe6ff'], [0, 7.9, 7.9, '#2c3696'], [0, 7.5, 7.5]], { seg: 56 });
  disc(floor, 0, 0, 7.6, 7.6, '#27308f', 0, 56); disc(floor, 0, 0, 6.5, 6.5, '#3440ac', 0.004, 56); disc(floor, 0, 0, 5.2, 5.2, '#2a3496', 0.008, 56); disc(floor, 0, 0.4, 4.5, 2.6, '#3f4cc0', 0.012, 56);
  phase(0.2, () => loft(glow, [[-0.14, 7.93, 7.93], [-0.05, 7.93, 7.93]], { seg: 56, color: '#4fe0ff' }));
  for (const [q, c] of [[7.15, '#35c8ff'], [5.85, '#ff4fb4']]) phase(0.6, () => glow.add(new THREE.RingGeometry(q - 0.05, q + 0.05, 64), { color: c, at: [0, 0.02, 0], rot: [-Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; glow.shiny = i / 22; glow.add(new THREE.ShapeGeometry(starShape(0.2, 0.47)), { color: GOLD, at: [Math.sin(a) * 6.5, 0.022, Math.cos(a) * 6.5], rot: [-Math.PI / 2, 0, a] }); }
  // the gate: a ring of light with stars, held by two towers
  const { y: gy, z: gz, r: gr } = GATE;
  solid.add(new THREE.TorusGeometry(gr + 0.16, 0.24, 8, 64), { color: '#2a2f86', at: [0, gy, gz] });
  phase(0, () => { glow.add(new THREE.TorusGeometry(gr - 0.05, 0.05, 6, 72), { color: '#ffffff', at: [0, gy, gz + 0.2] }); glow.add(new THREE.TorusGeometry(gr + 0.38, 0.045, 6, 72), { color: '#ff4fb4', at: [0, gy, gz + 0.1] }); });
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, big = i % 2 === 0; glow.shiny = i / 24 * 3 % 1; star(glow, big ? 0.3 : 0.17, Math.sin(a) * (gr + 0.17), gy + Math.cos(a) * (gr + 0.17), gz + 0.22, big ? GOLD : '#ffffff', -a, 0.08); }
  const truss = (x0, y0, x1, y1, z, w = 0.34) => { // lattice of thin tubes between two points
    const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, P = (s, e, q = 0) => [x0 + ux * s - uy * w * e, y0 + uy * s + ux * w * e, z + q], n = Math.round(l / 0.8);
    for (const e of [1, -1]) beam(solid, P(0, e), P(l, e), 0.08, '#8d96d8');
    for (let i = 0; i < n; i++) beam(solid, P(l * i / n, i % 2 ? 1 : -1, -0.03), P(l * (i + 1) / n, i % 2 ? -1 : 1, -0.03), 0.05, '#6670bd');
  };
  for (const e of [1, -1]) {
    truss(e * 5.1, 0, e * 5.1, 9, gz); solid.box(1.2, 0.4, 1, { color: '#1d2468', at: [e * 5.1, 0.2, gz] });
    for (const y of [2.1, 3.7, 5.3, 6.9]) { solid.ball(0.3, { color: '#14163f', at: [e * 5.1, y, gz + 0.22] }, 10, 7); glow.shiny = y / 8; glow.ball(0.2, { color: '#fff3c9', at: [e * 5.1, y, gz + 0.42], scale: [1, 1, 0.6] }, 10, 7); }
    // confetti cannons, and the pots of the fountains
    for (const [x, z, a] of [[4.75, 1.5, 0.42], [6.1, 0.3, 0.55]]) {
      solid.box(0.62, 0.2, 0.6, { color: '#151a50', at: [e * x, 0.1, z] });
      solid.add(new THREE.CylinderGeometry(0.2, 0.16, 0.85, 14, 1, true), { color: GOLD, at: [e * x, 0.52, z], rot: [0, 0, e * a * 0.9] });
      solid.add(new THREE.TorusGeometry(0.2, 0.045, 6, 16), { color: '#ffffff', at: [e * (x - Math.sin(a * 0.9) * 0.42), 0.52 + Math.cos(a * 0.9) * 0.42, z], rot: [Math.PI / 2, e * -a * 0.9, 0] });
    }
    for (const [x, z] of FOUNTAINS) post(solid, e * x, 0, z, 0.16, 0.22, '#11143f', 0.2, 10);
  }
  // the roof: a light bridge over the crowd, flags in front of it
  for (let i = -4; i <= 4; i++) { const a = i * 0.21, b = (i + 1) * 0.21; if (i === 4) break; const [x0, z0] = round(15, a), [x1, z1] = round(15, b); for (const y of [9.3, 9.8]) beam(solid, [x0, y, z0], [x1, y, z1], 0.1, '#7c86cf'); beam(solid, [x0, 9.3, z0], [x1, 9.8, z1], 0.06, '#5d67b2'); }
  let n = 0;
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { // hanging flags of many countries
    const a = e * (0.36 + i * 0.165), [x, z] = round(14.2, a), W = 1.95, H = 1.3, c = Math.cos(a), s = Math.sin(a), y = 7.9 - (i % 2) * 0.5;
    flag(moving, FLAGS[n++ % FLAGS.length], (u, v) => [x + (u - 0.5) * W * c, y - v * H, z + (u - 0.5) * W * s], (u, v) => 0.12 + v * 0.5);
    for (const u of [-0.48, 0.48]) beam(solid, [x + u * W * c, y, z + u * W * s], [x + u * W * c, 9.3, z + u * W * s], 0.03, '#8d96d8');
  }
  for (let i = 0; i < 16; i++) { // flags that fans wave
    const e = i % 2 ? 1 : -1, row = 1 + (i * 3) % 7, a = e * (0.3 + Math.floor(i / 2) * 0.13 + r(-0.03, 0.03)), s = rowAt(row), [x, z] = round(s.r - 0.3, a), h = s.y + 2.5;
    moving.shiny = 0; beam(moving, [x, s.y + 0.8, z], [x, h, z], 0.06, '#f4f4f8');
    flag(moving, FLAGS[n++ % FLAGS.length], (u, v) => [x + u * 1.5, h - v, z], (u) => u);
  }
  glow.shiny = 0; moving.shiny = 0;
  return { solid, hall, glow, moving, floor };
}
const FOUNTAINS = [[4.05, -1.2], [5.6, -2.3]]; // x on both sides, z

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // light. The alpha channel holds the mark, see post.js
const END = '\n#include <encodings_fragment>\n';
const copies = (geometry, count, parts) => { // many copies of a small shape in one draw call. parts: { name: [size, numbers] }
  const g = new THREE.InstancedBufferGeometry(); g.index = geometry.index; for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  for (const [k, [size, list]] of Object.entries(parts)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list), size));
  g.instanceCount = count; return g;
};

// Fans: a body, a head, two arms in the air, and for some of them a small light in the hand.
function createFans(colors, high, u) {
  const b = new Builder({ gloss: true }), spots = fanSpots().filter((s) => high || s.pick > 0.3);
  b.shiny = 1; loft(b, [[0, 0.3, 0.24], [0.62, 0.27, 0.2], [0.98, 0.1, 0.1]], { seg: 5 });
  for (const e of [1, -1]) { const P = (a, d) => [e * a, d, 0.02]; b.shiny = 1; quad(b, P(0.17, 0.84), P(0.31, 0.78), P(0.46, 1.38), P(0.36, 1.4), '#ffffff'); b.shiny = 2; b.ball(0.08, { at: [e * 0.42, 1.44, 0.02] }, 4, 2); }
  b.shiny = 2; b.ball(0.2, { at: [0, 1.16, 0] }, 7, 4); b.shiny = 4; b.add(new THREE.SphereGeometry(0.222, 7, 2, 0, Math.PI * 2, 0, 1.35), { at: [0, 1.19, -0.03] });
  b.shiny = 3; b.add(new THREE.PlaneGeometry(0.15, 0.2), { at: [0.42, 1.62, 0.04] });
  const cloth = [colors.shirt, colors.shirt, colors.shirt, colors.accent, '#ff4f8b', '#35c8ff', GOLD, '#ffffff', '#58d68a'].map(linear), skins = ['#f3c9a5', '#8d5a3b', '#e0a679', '#5d3a26', '#f7d7bd'].map(linear), hair = ['#3a2414', '#17141c', '#c98a3a', '#7a3b1c'].map(linear);
  const g = copies(b.build(), spots.length, {
    at: [4, spots.flatMap((s) => [s.x, s.y, s.z, s.size])], who: [3, spots.flatMap((s) => [s.a, s.mood, s.row])],
    shirt: [3, spots.flatMap((s) => cloth[Math.floor(s.pick * cloth.length)].toArray())], skin: [3, spots.flatMap((s) => skins[s.skin].toArray())], hair: [3, spots.flatMap((s, i) => hair[(i * 7 + s.skin) % 4].toArray())],
  });
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: time, uHop: u.hop, uMark: mark },
    vertexShader: `attribute vec4 at; attribute vec3 who, shirt, skin, hair; attribute float gloss; uniform float uTime, uHop; varying vec3 vC; varying float vInk; // the rows at the back get no ink lines, so they stay calm
      void main() { vec3 p = position; float beat = uTime * 5.2 + who.y * 2.4, hop = abs(sin(beat));
        if (gloss > 2.5 && gloss < 3.5 && who.y < .72) p = vec3(0., 1., 0.);
        if (p.y > .8 && abs(p.x) > .2) p.x += sin(uTime * 2.6 + who.x * 3. + who.y) * .14 * (p.y - .8);
        p *= at.w; p.y += hop * .24 * uHop;
        float c = cos(who.x), s = sin(who.x); vec3 w = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c) + at.xyz;
        float shade = .5 + .5 * normal.z + .22 * normal.y, sweep = pow(.5 + .5 * sin(who.x * 5. - uTime * 1.5 + who.z * .35), 3.);
        vec3 light = mix(vec3(.3, .26, .74), vec3(1.1, .95, .95), sweep) * (.4 + .4 * shade) * (1. - who.z * .055); vInk = step(2.5, who.z);
        vC = gloss > 3.5 ? hair * light : gloss > 2.5 ? vec3(1., .98, .86) : (gloss > 1.5 ? skin : shirt) * light;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uMark; varying vec3 vC; varying float vInk; void main() { gl_FragColor = vec4(vC, 1. - uMark * vInk);${END}}`,
  }));
}

// The picture in the gate: rays that turn, and light that runs to the edge.
const gateMaterial = (u) => new THREE.ShaderMaterial({
  uniforms: { uTime: time, uUp: u.up },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uTime, uUp; varying vec2 vUv;
    void main() { float r = length(vUv), a = atan(vUv.y, vUv.x), ray = smoothstep(-.12, .12, sin(a * 11. + uTime * .35)), ring = smoothstep(.75, 1., sin(r * 15. - uTime * 2.4));
      vec3 c = mix(vec3(.2, .045, .62), vec3(.035, .02, .24), smoothstep(.1, 1., r));
      c = mix(c, mix(vec3(.72, .1, .62), vec3(.1, .16, .85), smoothstep(.25, .95, r)), ray * (.45 + .4 * uUp));
      c += vec3(.12, .2, .5) * ring * .5; c += vec3(1., .42, .22) * exp(-r * r * 7.) * (.35 + .75 * uUp);
      gl_FragColor = vec4(c, 1.);${END}}`,
});
const glowMaterial = (u) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uTime: time, uUp: u.up },
  vertexShader: 'attribute vec3 color; attribute float gloss; uniform float uTime, uUp; varying vec3 vC; void main() { float k = .5 + .5 * sin(uTime * 3.2 - gloss * 6.283); vC = color * mix(.72 + .28 * k, .55 + .6 * k * k, uUp); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.);${END}}`,
});
const flagMaterial = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uTime: time },
  vertexShader: `attribute vec3 color; attribute float gloss; uniform float uTime; varying vec3 vC;
    void main() { vec3 p = position; float w = p.x * 2.4 + p.y * .8 - uTime * 3.6; p.z += sin(w) * .26 * gloss; p.y += sin(w * .7) * .1 * gloss; vC = color * (.72 + .2 * cos(w) * min(1., gloss * 2.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.);${END}}`,
});

// Beams of light that swing, and the one in which the cup comes down.
function createBeams(u) {
  const b = new Builder(), L = 13, list = [], c = ['#35c8ff', '#ff4fb4', '#ffe9a8', '#7a6bff'].map(linear);
  loft(b, [[0, 0.05, 0.05], [1, 1, 1]], { seg: 16 });
  for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const [x, z] = round(14.4, e * (0.13 + i * 0.17)); list.push([x, 9.3, z, 0.95, ...c[(i + (e > 0 ? 0 : 2)) % 4].toArray(), e * (0.12 - i * 0.1), i * 1.3 + (e > 0 ? 0 : 0.7), 0.3]); }
  list.push([0, 12, 0.9, 1.15, ...linear('#fff3cf').toArray(), 0, 0, 0]);
  const g = copies(b.build(), list.length, { at: [4, list.flatMap((l) => l.slice(0, 4))], tint: [3, list.flatMap((l) => l.slice(4, 7))], way: [3, list.flatMap((l) => l.slice(7, 10))] });
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    ...ADD, side: THREE.DoubleSide, uniforms: { uTime: time, uCup: u.beam, uUp: u.up },
    vertexShader: `attribute vec4 at; attribute vec3 tint, way; uniform float uTime, uCup, uUp; varying vec4 vC; varying vec3 vN, vE;
      void main() { float a = way.x + way.z * sin(uTime * .8 + way.y), f = way.z * (1.5 + sin(uTime * .55 + way.y * 2.)); // to the side, and to the stage
        float l = position.y * ${L.toFixed(1)}; vec3 p = vec3(position.x * at.w, -l, position.z * at.w), n = normal;
        mat3 m = mat3(cos(a), sin(a), 0., -sin(a), cos(a), 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cos(f), -sin(f), 0., sin(f), cos(f));
        vec4 q = modelViewMatrix * vec4(m * p + at.xyz, 1.); vN = normalMatrix * (m * n); vE = -q.xyz;
        vC = vec4(tint, (1. - position.y * .85) * (way.z > 0. ? .34 + .16 * uUp : .3 * uCup)); gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec4 vC; varying vec3 vN, vE; void main() { float k = abs(dot(normalize(vN), normalize(vE))); gl_FragColor = vec4(vC.rgb, vC.a * k * k);${END}}`,
  }));
}

// Paper: shots of the cannons (from the time uShot on) and a soft rain from the roof. The places are worked out in the shader, so it costs the phone nothing.
function createPaper(colors, high, u) {
  const r = dice(4711), SHOT = high ? 420 : 200, RAIN = high ? 260 : 120, c = colors.map(linear), from = [], way = [], tint = [], look = [];
  for (let i = 0; i < SHOT + RAIN; i++) {
    const rain = i >= SHOT, e = i % 2 ? 1 : -1, far = (i >> 1) % 2, a = r(0.1, 0.75), v = r(9, 20);
    if (rain) { from.push(r(-9, 11), 10, r(-3.6, -0.9)); way.push(0, 0, 0); } else { from.push(e * (far ? 5.9 : 4.55), 1, far ? 0.3 : 1.5); way.push(-e * Math.sin(a) * v, Math.cos(a) * v, r(-4, 3)); }
    tint.push(...c[i % c.length].toArray()); look.push(rain ? r(0, 1) : -1 - r(0, 0.22), r(0, 6.3), r(2, 6), i % 5 === 0 ? 2 : 1); // when, turn, pace of the turn, length
  }
  const g = copies(new THREE.PlaneGeometry(0.14, 0.2), SHOT + RAIN, { from: [3, from], way: [3, way], tint: [3, tint], look: [4, look] });
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uTime: time, uShot: u.shot, uRain: u.rain, uMark: mark },
    vertexShader: `attribute vec3 from, way, tint; attribute vec4 look; uniform float uTime, uShot, uRain; varying vec3 vC;
      void main() { bool rain = look.x >= 0.; float t, size = 1.; vec3 p = from;
        if (rain) { float all = mod(uRain * .12 + look.x, 1.); t = all * 8.; size = uRain > 0. && uRain * .12 + look.x >= 1. ? 1. : 0.; p.y = 10. - all * 10.; p.x += sin(t * 1.3 + look.y) * .5; p.z += cos(t + look.y) * .3; }
        else { t = uShot + 1. + look.x; size = t > 0. ? 1. - smoothstep(4.2, 5., t) : 0.; float k = 1.7, d = (1. - exp(-k * t)) / k; p += way * d; p.y -= 1.5 * max(t - d, 0.); p.x += sin(t * 2. + look.y) * .18 * min(t, 1.); p.y = max(p.y, .05); }
        float a = look.y + t * look.z, b = look.y * 3. + t * look.z * .7, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
        vec3 q = vec3(position.x * mix(1., .55, look.w - 1.), position.y * look.w, 0.) * size, n; q = vec3(q.x * cb, q.y * ca, q.y * sa + q.x * sb); n = vec3(-sb, -sa, ca * cb);
        vC = tint * (.7 + .5 * abs(n.z)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + q, 1.); }`,
    fragmentShader: `uniform float uMark; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1. - uMark);${END}}`,
  }));
}

// Fountains of sparks at the stage, stronger with every shot, and stars that flash around the cup.
function createSparkle(high, u) {
  const r = dice(99), EACH = high ? 64 : 30, list = [];
  for (const e of [1, -1]) for (const [x, z] of FOUNTAINS) for (let i = 0; i < EACH; i++) list.push([e * x, 0.25, z, i / EACH, r(-0.6, 0.6), r(5.5, 8.5), r(-0.5, 0.5), 0]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4; list.push([Math.cos(a) * r(0.55, 1.0), Math.sin(a) * r(0.5, 0.95) + 0.1, 0.5, i / 9, 0, 0, 0, 1]); }
  const g = copies(new THREE.PlaneGeometry(2, 2), list.length, { from: [4, list.flatMap((l) => l.slice(0, 4))], way: [4, list.flatMap((l) => l.slice(4))] });
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    ...ADD, uniforms: { uTime: time, uShot: u.shot, uUp: u.up, uAt: u.cup },
    vertexShader: `attribute vec4 from, way; uniform float uTime, uShot, uUp; uniform vec3 uAt; varying vec2 vUv; varying vec3 vC; varying float vA, vStar;
      void main() { vUv = position.xy; vStar = way.w; vec3 p = from.xyz; float size;
        if (way.w > .5) { float k = pow(max(sin(uTime * 2.3 + from.w * 40.), 0.), 4.); p += uAt; size = .34 * k * uUp; vA = k; vC = vec3(1., .95, .8); }
        else { float q = fract(uTime * 1.25 + from.w), t = q * .95, power = uUp * mix(.72, 1.15, exp(-uShot * .5)); p += vec3(way.x * t, way.y * power * t - 4.2 * t * t, way.z * t); p.y = max(p.y, .05); size = mix(.13, .05, q) * step(.01, uUp); vA = 1. - q * q; vC = mix(vec3(1., .85, .45), vec3(1., .3, .08), q); }
        vec4 e = modelViewMatrix * vec4(p, 1.); e.xy += position.xy * size * ${BIG.toFixed(1)}; gl_Position = projectionMatrix * e; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; varying float vA, vStar;
      void main() { float r = length(vUv), a = smoothstep(1., 0., r); if (vStar > .5) a = smoothstep(.16, 0., abs(vUv.x * vUv.y) * 9. * (.3 + r)) * smoothstep(1., .1, r);
        gl_FragColor = vec4(mix(vC, vec3(1.), smoothstep(.5, 0., r)), a * vA);${END}}`,
  }));
}

// A medal on the chest, in the metal of the place
function medalGeometry(color) {
  const b = new Builder(), y = 0.2;
  for (const e of [1, -1]) { quad(b, [e * 0.005, y, 0.152], [e * 0.045, y, 0.15], [e * 0.1, 0.4, 0.108], [e * 0.062, 0.41, 0.108], '#3a55e0'); }
  b.add(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 20), { color, at: [0, y - 0.03, 0.152], rot: [Math.PI / 2, 0, 0] }); star(b, 0.04, 0, y - 0.03, 0.16, '#a06a10', 0, 0.008);
  return b.build();
}

// The boards in front of the stands. They run around the arena like in a match.
function boardPicture({ crest, colors }) {
  return canvasTexture(1024, 64, (g, w, h) => {
    const back = g.createLinearGradient(0, 0, w, 0); [['#3a1fb8', 0], ['#c0269a', 0.5], ['#3a1fb8', 1]].forEach(([c, at]) => back.addColorStop(at, c)); g.fillStyle = back; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 50px system-ui, sans-serif';
    for (const x of [0.25, 0.75]) { g.fillStyle = '#ffffff'; g.fillText('EUROTOPS', w * x, h / 2 + 3); }
    for (const x of [0, 0.5, 1]) { if (crest && x === 0.5) { g.fillStyle = colors.shirt; drawCrest(g, crest, w * x, h / 2, 52); } else { g.fillStyle = GOLD; g.fillText('★', w * x, h / 2 + 2); } }
  });
}

// teams: [winner, other finalist, third]. kitOf(team, index) comes from index.js. The cup has only one metal, so `level` is not used.
export function createEuroPodium({ teams, kitOf, high, calm }) {
  const scene = new THREE.Scene(), root = new THREE.Group(), cam = new THREE.PerspectiveCamera(FOV, 2, 2, 1200); root.scale.setScalar(BIG); scene.add(root);
  const u = { hop: { value: 0 }, up: { value: 0 }, beam: { value: 0 }, shot: { value: -9 }, rain: { value: 0 }, cup: { value: new THREE.Vector3() } };
  const wood = painted(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const put = (thing, material, { order = 0, parent = root, solid = false } = {}) => { const m = thing.isMesh ? thing : new THREE.Mesh(thing, material); m.renderOrder = order; m.frustumCulled = false; m.castShadow = m.receiveShadow = solid; parent.add(m); return m; };
  const key = new THREE.DirectionalLight(MOOD.light, MOOD.power), fill = new THREE.HemisphereLight(MOOD.sky, MOOD.earth, MOOD.fill), back = new THREE.DirectionalLight(MOOD.back, 0.55);
  key.position.set(-60, 115, 120); back.position.set(50, 70, -110); key.castShadow = high; key.shadow.mapSize.setScalar(1024); key.shadow.bias = -0.002; key.shadow.normalBias = 0.2; Object.assign(key.shadow.camera, { left: -50, right: 50, top: 45, bottom: -45, near: 10, far: 330 });
  scene.add(key, key.target, back, fill);

  const { solid, hall, glow, moving, floor } = arenaShapes(), lamps = glowMaterial(u);
  put(hall.build(), flat); put(solid.build(), wood, { solid: true }); put(floor.build(), new THREE.MeshLambertMaterial({ vertexColors: true })).receiveShadow = true;
  put(glow.build(), lamps); put(moving.build(), flagMaterial());
  put(new THREE.CircleGeometry(GATE.r, 64), gateMaterial(u)).position.set(0, GATE.y, GATE.z + 0.02);
  const board = new THREE.CylinderGeometry(14.8, 14.8, 0.95, 64, 1, true, Math.PI / 2 - 0.25, Math.PI + 0.5), boards = boardPicture(teams[0]); boards.wrapS = THREE.RepeatWrapping; boards.repeat.x = -5; // seen from inside
  put(board, new THREE.MeshBasicMaterial({ map: boards, side: THREE.DoubleSide })).position.set(0, -0.72, MID);
  put(createFans(teams[0].colors, high, u));
  const steps = STEPS.map((s) => { const body = new Builder(), light = new Builder({ gloss: true }), m = new THREE.Group(); stepShapes(body, light, s); put(body.build(), wood, { solid: true, parent: m }); put(light.build(), lamps, { parent: m }); m.position.x = s.x; root.add(m); return m; });
  const paper = put(createPaper([GOLD, teams[0].colors.shirt, '#ffffff', '#35d0ff', GOLD, '#ff4f8b', teams[0].colors.accent], high, u));
  put(createBeams(u), null, { order: 4 }); put(createSparkle(high, u), null, { order: 5 });

  // figures of this scene only, see podium.js
  const places = lineUp(), kits = places.map((p, i) => ({ ...kitOf(teams[p.team], p.index), cell: i, nr: (teams[p.team].players[p.index] || {}).nr || p.index + 1 }));
  const skin = polishFigure(new THREE.MeshLambertMaterial({ vertexColors: true, map: makeShirtTexture(kits), skinning: true })), compile = skin.onBeforeCompile;
  skin.onBeforeCompile = (s) => { compile(s); s.uniforms.uMark = { value: 0 }; }; // no mark: the players get ink lines like everything else
  setPolish(skin, high);
  const medals = METAL.map(medalGeometry), shine = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#3a3020' });
  const people = places.map((p, i) => {
    const f = makeFigure((teams[p.team].players[p.index] || {}).look || {}, kits[i], skin); root.add(f.mesh);
    put(medals[p.step], shine, { parent: f.bones[B.torso] });
    return { ...f, ...p, motion: newMotion(), p: { id: p.team * 7 - (p.team === 2 ? 3 : 0) + p.index, team: p.team ? 1 : 0, anim: 'idle', animT: 0, x: 0, y: 0, z: 0, face: 0 } };
  });
  const captain = people.find((f) => f.team === 0 && f.index === CAPTAIN), cup = createEuroCup(); root.add(cup);
  const ctx = { hasBall: false, defending: false, side: 0, vx: 0, vz: 0, face: 0, seven: false, sitting: false, keeper: false, asks: false, look: 0, lookUp: 0, sees: 0, goals: 0, star: false, joy: 0, tense: false };
  const left = new THREE.Vector3(), right = new THREE.Vector3(), SIZE = 1.25;
  let t = calm ? DONE + 0.35 : 0, aspect = 2, far = 14;
  if (calm) { u.shot.value = 1.05; u.rain.value = 30; } // the still picture shows the best moment

  function pose(f, dt) {
    const s = STEPS[f.step], up = risen(s, t), y = up * (s.high + 0.02) - (1 - up) * 2.6 + f.up; // the whole team comes up with its step
    const waits = f.step === 0 && t > CUP.at + 0.2 && t < LIFT.up - 0.15; // the winners hold their breath until the cup goes up
    const happy = !waits && t > s.at + 0.7 && (f.step === 0 || Math.sin(t * 0.9 + f.step * 2 + f.index) > -0.2), anim = happy && f !== captain ? 'cheer' : 'idle';
    if (anim !== f.p.anim) { f.p.anim = anim; f.p.animT = 0; } else f.p.animT += dt;
    ctx.goals = f.step === 0 ? Math.floor(Math.max(0, t - 2) / 5) : 3 + f.step; ctx.keeper = f.index === 0;
    animate(f, f.motion, f.p, ctx, dt);
    if (f === captain) { // both hands at the handles: first in front of the body, then high up
      const k = smooth(CUP.at, LIFT.takes, t), h = lifted(t), beat = Math.sin(t * 4.4) * 0.05 * h, mix = (a, b) => a + (b - a) * h, a = (bone, x, z) => { bone.rotation.x += (x - bone.rotation.x) * k; bone.rotation.z += (z - bone.rotation.z) * k; };
      a(f.bones[B.armR], mix(-0.75, -2.9) + beat, mix(-0.16, -0.24)); a(f.bones[B.armL], mix(-0.75, -2.9) + beat, mix(0.16, 0.24)); a(f.bones[B.foreR], mix(-0.75, -0.1), 0); a(f.bones[B.foreL], mix(-0.75, -0.1), 0);
      f.bones[B.head].rotation.x += k * mix(0.15, -0.2);
    }
    const jump = f === captain ? Math.abs(Math.sin(t * 2.2)) * 0.1 * smooth(LIFT.up, LIFT.up + 0.4, t) : 0;
    f.mesh.position.set(s.x + f.x, y + jump, f.z); f.mesh.rotation.y = -f.x * 0.12 + (f.step ? (s.x < 0 ? 0.14 : -0.06) : 0);
    f.mesh.visible = up > 0.02;
  }

  return {
    scene, cam, mood: MOOD,
    get t() { return t; },
    resize(w, h) {
      aspect = w / h; cam.aspect = aspect; cam.updateProjectionMatrix();
      far = Math.max(4.4 / 0.54 / aspect, 3.35) / Math.tan(FOV * Math.PI / 360) + 1; // the podium fills the left half of the picture, the text the right one
    },
    burst(few) { u.shot.value = 0; paper.geometry.instanceCount = paper.geometry.attributes.from.count; if (few) paper.geometry.instanceCount = Math.round(paper.geometry.instanceCount * 0.8); },
    update(dt) {
      const go = calm ? 0 : dt; t += go; time.value = (time.value + go) % 3600;
      u.hop.value = smooth(2.6, 3.4, t) * (1 - 0.75 * smooth(CUP.at, CUP.at + 0.3, t) * (1 - lifted(t))); u.up.value = lifted(t);
      u.beam.value = smooth(CUP.at - 0.5, CUP.at + 0.1, t) * (1 - 0.55 * smooth(LIFT.up, LIFT.up + 1.5, t)); u.shot.value += go; if (t > CUP.lands) u.rain.value += go;
      steps.forEach((m, i) => { const up = risen(STEPS[i], t); m.position.y = (up - 1) * (STEPS[i].high + 2.62); m.visible = up > 0.02; });
      for (const f of people) pose(f, go);
      root.updateMatrixWorld(true);
      captain.bones[B.foreR].localToWorld(left.copy(HAND)); captain.bones[B.foreL].localToWorld(right.copy(HAND)); left.add(right).multiplyScalar(0.5 / BIG);
      const q = cupDown(t); cup.visible = t > CUP.at; cup.scale.setScalar(SIZE);
      cup.position.set(left.x, left.y - EURO_CUP.grip[1] * SIZE + q * 8, left.z + 0.05); cup.rotation.y = q * 9; u.cup.value.copy(cup.position);
      // the camera: from high above the crowd to its place, a small step closer at the big moment, then it only sways
      const e = 1 - smooth(0, 3.3, t), near = smooth(CUP.at, LIFT.up + 0.3, t), sway = calm ? 0 : Math.sin(t * 0.32) * 0.045 * (1 - e), a = -0.62 * e + sway, d = far * (1 + 0.3 * e - 0.05 * near), half = Math.tan(FOV * Math.PI / 360) * (far - 1) * aspect, side = half * (aspect > 1.4 ? 0.44 : 0.2);
      cam.position.set(side + Math.sin(a) * d, 3.3 + 2.6 * e, Math.cos(a) * d).multiplyScalar(BIG); cam.lookAt(side * BIG, (2.95 - 0.2 * e) * BIG, 0); cam.updateMatrixWorld();
    },
    dispose() {
      const gone = new Set();
      scene.traverse((o) => { if (o.geometry) gone.add(o.geometry); if (o.material) { gone.add(o.material); if (o.material.map) gone.add(o.material.map); } if (o.skeleton) gone.add(o.skeleton); });
      for (const x of gone) x.dispose(); key.shadow.map?.dispose();
    },
  };
}
