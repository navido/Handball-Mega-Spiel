// The camera always looks towards +x. Its angle is fixed per situation, and the position follows from
// "all important points must be inside the picture". That can be solved directly, without searching.
import * as THREE from 'three';
import { AWAY, GOAL, HOME, offCourt } from '../shared/constants.js';
import { clamp, num, smooth } from './geo.js';
import { INTRO } from '../shared/intro.js';
import { flight } from './flight.js';
import { createZoom } from './impact.js';

const TOP_PX = 54, BOTTOM_PX = 14, SIDE_PX = 22; // free for HUD and rings
const FOV = 38;
const mix = (a, b, k) => a + (b - a) * k;
const FREE = 0.4; // right part of the picture that the team editor leaves free (.hms-panel in ui/css.js)

export function createRig() {
  const cam = new THREE.PerspectiveCamera(FOV, 2, 0.3, 1200);
  let W = 844, H = 390, tx = 1, tTop = 1, tBot = 1;
  // current and target: x, y, z, pitch, yaw + velocities
  const cur = new Float64Array(5), goal = new Float64Array(5), vel = new Float64Array(5);
  let first = true, mode = 'match', situation = '', before = '', soft = 0, menuT = 0, shake = 0, shakeT = 0;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const focus = new THREE.Vector3(), zoom = createZoom();
  let zoomed = 1;

  let sp = 0, cp = 1, aT = 0, aB = 0, aL = 0, aR = 0;
  const start = (pitch) => { goal[3] = pitch; sp = Math.sin(pitch); cp = Math.cos(pitch); aT = aB = aL = aR = -1e9; };
  const see = (x, y, z) => {
    const f = x * cp - y * sp, u = x * sp + y * cp;
    aT = Math.max(aT, u - tTop * f); aB = Math.max(aB, -u - tBot * f);
    aR = Math.max(aR, z - tx * f); aL = Math.max(aL, -z - tx * f);
  };
  const person = (p, pad) => { const x = num(p.x), z = num(p.z); see(x, 0, z - pad); see(x, 0, z + pad); see(x, 2.05, z); };
  // bias 0 = content at the bottom, 1 = at the top; wishZ = preferred side position
  const solve = (bias, wishZ) => {
    const f = Math.min(-(aT + aB) / (tTop + tBot), -(aR + aL) / (2 * tx));
    const uHigh = -aB - tBot * f, uLow = aT + tTop * f; // allowed range of the camera height axis
    const u = uLow + (uHigh - uLow) * (1 - bias);
    const zMin = aR + tx * f, zMax = -aL - tx * f;
    goal[0] = f * cp + u * sp; goal[1] = Math.max(1.5, -f * sp + u * cp);
    goal[2] = zMin > zMax ? (zMin + zMax) / 2 : clamp(wishZ, zMin, zMax);
    goal[4] = 0;
  };

  let bx = 0, bz = 0;
  // Position of the ball, or of its owner while it is held.
  const readBall = (state) => {
    const b = state.ball, c = (b && num(b.owner, -1) >= 0 && state.players[b.owner]) || b;
    bx = clamp(num(c && c.x), -20, 20); bz = clamp(num(c && c.z), -10, 10);
  };

  function attack(state) {
    readBall(state);
    let minX = Math.min(bx, 11);
    for (const p of state.players) if (p && p.team === HOME && p.role !== 'GK' && !offCourt(p) && num(p.x) > Math.min(bx, 12) - 5) minX = Math.min(minX, num(p.x));
    // far away from the goal: look flatter, so the player stays large
    start(0.56 - 0.26 * smooth(9, -8, minX));
    see(20, GOAL.height + 0.25, -GOAL.halfWidth - 0.4); see(20, GOAL.height + 0.25, GOAL.halfWidth + 0.4);
    see(bx - 0.75, 0, bz - 0.9); see(bx - 0.75, 0, bz + 0.9); see(bx, 2.2, bz);
    for (const p of state.players) if (p && p.team === HOME && p.role !== 'GK' && !offCourt(p) && num(p.x) > Math.min(bx, 12) - 5) person(p, 1.1);
    solve(0.5, bz * 0.35);
    focus.set((minX + 18) / 2, 0, bz * 0.3);
  }

  function defence(state) {
    readBall(state);
    // while the ball is still far away the camera stays closer to it and slides back to the own goal with the play
    const gx = Math.max(-20, bx - 16), away = smooth(-9, 2, bx);
    start(0.5 - 0.1 * away);
    see(bx, 2.3, bz); see(bx, 0, bz - 1); see(bx, 0, bz + 1);
    // own goal with keeper in the lower part
    for (const s of [-1, 1]) { see(gx - 0.25, 0, s * 2.1); see(gx, 2.2, s * 2.1); }
    for (const p of state.players) if (p && p.team === AWAY && p.role !== 'GK' && !offCourt(p) && num(p.x) < -5) person(p, 0.5);
    see(gx + 11, 2.1, 0);
    solve(0.1, bz * 0.1);
    focus.set(gx + 6 + away * 4, 0, 0);
  }

  function seven(state, side) {
    start(side > 0 ? 0.54 : 0.34);
    const g = side * 20, id = state.seven ? state.seven.shooter : null, p = id === null || id === undefined ? null : state.players[id] || null;
    for (const s of [-1, 1]) { see(g - (side < 0 ? 0.25 : 0), 0, s * 2.1); see(g, 2.35, s * (side > 0 ? 3.4 : 2.1)); }
    if (p) { person(p, 1.2); see(num(p.x) - 0.8, 0, num(p.z)); } else { see(side * 13, 0, 0); see(side * 13, 2.1, 0); }
    solve(side > 0 ? 0.5 : 0.1, 0);
    focus.set(side * 15, 0, 0);
  }

  function menu(dt) {
    menuT += dt * (calm ? 0.25 : 1);
    const a = menuT * 0.13;
    goal[0] = -9 + Math.sin(a) * 5; goal[1] = 3.4 + Math.sin(a * 1.7) * 1.1; goal[2] = Math.sin(a * 1.3 + 0.4) * 4.5;
    goal[3] = 0.16 + Math.sin(a * 1.7) * 0.05; goal[4] = -Math.atan2(goal[2], 16) * 0.9;
    focus.set(1, 0, 0);
  }

  // TV intro: the path is fixed, so the camera follows it without the spring. With reduced motion it is one still picture.
  let introT = 0, place = { open: false, flip: false };
  const path = new Float64Array(6);
  function intro(dt) {
    introT += dt;
    flight(calm ? 3.4 : introT, place.open, path);
    const s = place.flip ? -1 : 1, dx = path[3] - path[0], dy = path[4] - path[1], dz = (path[5] - path[2]) * s;
    goal[0] = path[0]; goal[1] = path[1]; goal[2] = path[2] * s;
    goal[3] = Math.atan2(-dy, Math.hypot(dx, dz)); goal[4] = Math.atan2(dz, dx);
    focus.set(0, 0, 0); first = true;
  }

  // Coin toss: the path comes from toss-film.js. [x, y, z, look x, y, z, lens], lens > 1 = closer
  let shot = null, lens = 1;
  function film() {
    const dx = shot[3] - shot[0], dy = shot[4] - shot[1], dz = shot[5] - shot[2];
    goal[0] = shot[0]; goal[1] = shot[1]; goal[2] = shot[2];
    goal[3] = Math.atan2(-dy, Math.hypot(dx, dz)); goal[4] = Math.atan2(dz, dx);
    lens = shot[6]; focus.set(0, 0, 0); first = true; // every picture is exact, and the match starts with a cut
  }

  // Team editor: the players stand at x = 0 and look at the camera.
  let close = false;
  function team() {
    const t = Math.tan(FOV * Math.PI / 360), half = t * (W / H);
    const width = close ? 1.3 : 3.7, height = close ? 2.75 : 3.1;
    const d = Math.max(width / (2 * half * FREE), height / (2 * t));
    goal[0] = -d; goal[1] = close ? 1.06 : 1.1; goal[2] = -(1 - FREE) * half * d; goal[3] = 0; goal[4] = 0;
    focus.set(1, 0, 0);
  }

  // The scorer of 7:6 or 6:7 from the front, whole body.
  const starOf = (state) => (state.phase === 'goal' && state.players.find((p) => p && p.anim === 'sixseven')) || null;
  function star(p) {
    goal[0] = num(p.x) - 4.4; goal[1] = 1.35; goal[2] = num(p.z); goal[3] = 0.07; goal[4] = 0;
    focus.set(num(p.x), 0, 0);
  }

  // Goal replay: low and close beside the thrower, then along with the ball to the goal. For a goal of AWAY from behind the own net.
  // It always looks towards +x, because only there are stands. info: { team, from: [x, z] of the throw, z of the goal, pictures }
  let replayInfo = null, replaySide = 1;
  function startReplay(clip) {
    replayInfo = clip;
    if (!clip) return;
    // the side with more free space, so that nobody stands in front of the camera
    const [x, z] = clip.from, at = clip.pictures[clip.pictures.length >> 1].players;
    const room = (s) => { let d = 9 - Math.abs(z + s * 2.4); for (const p of at) if (!offCourt(p) && p.id !== clip.player) d = Math.min(d, Math.hypot(p.x - (x - 2.6), p.z - (z + s * 1.6))); return d; };
    replaySide = room(1) >= room(-1) ? 1 : -1;
  }
  function replay(state) {
    readBall(state);
    const b = state.ball, home = replayInfo.team === HOME;
    let ax, ay, az;
    if (home) {
      goal[0] = Math.min(bx - 4.4, 15.2); goal[1] = 1.55; goal[2] = clamp(bz + replaySide * 2.3, -8.5, 8.5);
      ax = Math.min(20, bx + 3); ay = 1.15; az = mix(bz, replayInfo.z, 0.45);
    } else {
      goal[0] = -23.6; goal[1] = 2.5; goal[2] = replaySide * 1.5;
      ax = Math.max(-19, bx); ay = Math.max(0.8, num(b.y, 1) * 0.6 + 0.4); az = bz * 0.8;
    }
    const dx = ax - goal[0], dy = ay - goal[1], dz = az - goal[2];
    goal[3] = Math.atan2(-dy, Math.hypot(dx, dz)); goal[4] = Math.atan2(dz, dx);
    focus.set(bx, 0, bz);
  }

  function choose(state) {
    if (starOf(state)) return 'star';
    // keep the side after a goal or whistle until the next attack starts
    if (state.phase === 'seven' && state.seven) return state.seven.team === AWAY ? 'sevenDefence' : 'sevenAttack';
    if (state.shot && state.shot.team === AWAY) return situation === 'sevenDefence' ? situation : 'defence';
    if (state.shot && state.shot.team === HOME) return situation === 'sevenAttack' ? situation : 'attack';
    if ((state.phase === 'goal' || state.phase === 'halftime' || state.phase === 'end') && situation && situation !== 'menu') return situation === 'star' ? before || 'attack' : situation;
    return state.possession === AWAY ? 'defence' : 'attack';
  }

  return {
    cam, focus, calm,
    get introT() { return introT; },
    get outside() { return calm || introT < INTRO.inside; },
    setPlace(p) { place = p; },
    get side() { return situation; },
    setMode(m) {
      if (m === 'intro') introT = 0;
      if (m === mode) return;
      // from the end of the flight the camera glides on into the match, everything else is a cut
      first = !(mode === 'intro' && m === 'match' && !calm && introT > INTRO.inside + 1);
      mode = m; situation = '';
    },
    closeUp(on) { close = on; },
    setShot(path) { shot = path; },
    startReplay,
    shake(v) { if (!calm) shake = Math.max(shake, v); },
    kick(v) { if (!calm) zoom.kick(v); }, // short zoom, see impact.js
    resize(w, h) {
      W = w; H = h;
      const t = Math.tan(FOV * Math.PI / 360);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      tTop = t * (1 - 2 * TOP_PX / H); tBot = t * (1 - 2 * BOTTOM_PX / H); tx = t * (W / H) * (1 - 2 * SIDE_PX / W);
      first = true;
    },
    update(state, dt) {
      const s = mode === 'team' || mode === 'intro' || (mode === 'toss' && shot) || (mode === 'replay' && replayInfo && state) ? mode : mode === 'menu' || !state ? 'menu' : choose(state);
      if (s !== situation) { before = situation; situation = s; soft = s === 'star' ? 0 : 1; }
      lens = 1;
      if (s === 'menu') menu(dt);
      else if (s === 'toss') film();
      else if (s === 'team') team();
      else if (s === 'intro') intro(dt);
      else if (s === 'replay') replay(state);
      else if (s === 'star') star(starOf(state));
      else if (s === 'defence') defence(state);
      else if (s === 'attack') attack(state);
      else seven(state, s === 'sevenDefence' ? -1 : 1);
      soft = Math.max(0, soft - dt * 0.45);
      if (first) { cur.set(goal); vel.fill(0); first = false; soft = 0; } else {
        // critically damped spring: no overshoot, no sudden moves
        const time = 0.36 + soft * 0.4, w = 2 / time, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
        for (let i = 0; i < 5; i++) {
          const d = cur[i] - goal[i], q = (vel[i] + w * d) * dt;
          vel[i] = (vel[i] - w * q) * e; cur[i] = goal[i] + (d + q) * e;
        }
      }
      // hard at first, then it rings out softly
      shakeT += dt; shake *= Math.exp(-dt * 3.4); if (shake < 0.02) shake = 0;
      const j = shake * shake * 0.24;
      cam.position.set(cur[0], cur[1] + (Math.sin(shakeT * 47) * 0.7 + Math.sin(shakeT * 71 + 2) * 0.3) * j, cur[2] + (Math.sin(shakeT * 39 + 1) * 0.7 + Math.sin(shakeT * 63) * 0.3) * j);
      // the layout above always counts with FOV, the zoom only comes on top
      const near = (1 + zoom.update(dt)) * lens;
      if (near !== zoomed) { zoomed = near; cam.fov = Math.atan(Math.tan(FOV * Math.PI / 360) / near) * 360 / Math.PI; cam.updateProjectionMatrix(); }
      cam.rotation.order = 'YXZ';
      cam.rotation.set(-cur[3], -Math.PI / 2 - cur[4], 0);
      cam.updateMatrixWorld();
    },
  };
}
