// 3D view. Reads the match state, never changes it. See docs/architecture.md.
import { spinOf } from './anim-throw.js';
import { isSitting } from './bench.js';
import * as THREE from 'three';
import { AWAY, HOME, ROLES, offCourt } from '../shared/constants.js';
import { TEAMS } from '../shared/teams.js';
import { brightness } from '../shared/color.js';
import { decider } from '../shared/shootout.js';
import { Builder, clamp, num, smooth } from './geo.js';
import { B, HAND, makeFigure, makeShirtTexture } from './figure.js';
import { animate, newMotion } from './anim.js';
import { buildHall } from './hall.js';
import { crowdMood, newMood } from './fans.js';
import { clubPlan, countryPlan, isCountry } from './stadium.js';
import { createRig } from './camera.js';
import { INTRO } from '../shared/intro.js';
import { flood, house, stage } from './light.js';
import { createShow } from './show.js';
import { time } from './paint.js';
import { figureLight, lightFigures, polishFigure, setPolish, spotlight } from './polish.js';
import { MIRROR, createMirror, createPost } from './post.js';
import { createMarkers } from './markers.js';
import { FIRST, createReferees, refereeShirt } from './referee.js';
import { createTossScene } from './toss.js';
import { createTrophy } from './trophy.js';
import { createAtlas } from './atlas.js';
import { createEuroPodium } from './euro-podium.js';
import { createPodium } from './podium.js';
import { BALL_SIZE, createBall, createConfetti, createImpacts, createShadows } from './effects.js';
import { BACK, HOLD, createFreeze, createLandings } from './impact.js';

const PICK_RADIUS = 60;
const V = new THREE.Vector3(), V2 = new THREE.Vector3();

// Shown in the menu when there is no match yet.
function menuState() {
  const players = [];
  for (let i = 0; i < 14; i++) {
    const team = i < 7 ? HOME : AWAY, q = i % 7;
    players.push({ id: i, team, role: ROLES[q], x: team ? 4 : 0.6 - (q % 2) * 1.1, z: (q - 3) * (team ? 1.9 : 1.75), y: 0, face: -Math.PI / 2 + (q - 3) * 0.06, speed: 0, anim: q % 3 === 1 ? 'cheer' : 'idle', animT: 0, out: 0, side: 0 });
  }
  return { phase: 'menu', possession: HOME, controlled: null, players, ball: { x: 0.6, y: 1, z: 0, vx: 0, vy: 0, vz: 0, owner: 3, mode: 'held', target: null }, passOptions: [], shot: null, seven: null };
}

// The line-up behind the team editor: three players for the kit, or one player close up.
function editorState() {
  const s = menuState();
  s.players = s.players.map((p) => (p.team === HOME ? { ...p, anim: 'idle' } : null));
  s.ball = { ...s.ball, x: 1.6, y: 0.1, z: 0.62, owner: null, mode: 'loose' };
  return s;
}
const EDITOR_GROUP = [[2, 0, -1.05, 0.15], [3, 0, 0, Math.PI], [0, 0, 1.05, -0.15]]; // player, x, z, turn: front, back, keeper

function kitOf(team, i) {
  const c = team.colors, gk = i === 0, shirt = gk ? c.keeper : c.shirt, light = brightness(shirt) > 0.6;
  return {
    shirt, accent: c.accent, shorts: gk ? '#2a3040' : c.shorts, socks: gk ? c.keeper : c.shirt, keeper: gk, shoes: gk ? '#e94f64' : '#26304a',
    pattern: gk ? 'sides' : team.pattern, crest: team.crest,
    number: light ? '#16203c' : '#ffffff', numberEdge: light ? '#ffffff' : '#16203c',
  };
}

const REFEREE_LOOKS = [{ skin: '#e0a679', hair: '#5a3820', hairStyle: 'bun' }, { skin: '#8d5a3b', hair: '#17120f', hairStyle: 'short' }];
const PEOPLE = FIRST + REFEREE_LOOKS.length;
function refereeKit(teams) {
  const shirt = refereeShirt(teams), dark = '#1c1e26';
  return { shirt, accent: brightness(shirt) > 0.1 ? dark : '#ffffff', shorts: dark, socks: dark, shoes: '#ffffff', keeper: false, referee: true, pattern: 'sides', number: dark, numberEdge: dark, cell: FIRST, nr: '' };
}

export function createView(canvas, { teams, hall: hallId = 'germany' } = {}) {
  const readTeams = (list) => [0, 1].map((i) => {
    const t = list && list[i];
    return (typeof t === 'string' ? TEAMS[t] : t) || (i ? TEAMS.germany : TEAMS.blitz);
  });
  let T = readTeams(teams);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2f3f60').convertSRGBToLinear();
  const fill = new THREE.HemisphereLight('#ffffff', '#c79f7a', 0.78); scene.add(fill);
  const sun = new THREE.DirectionalLight('#fff4dd', 0.71);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.02; sun.shadow.radius = 1.4;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 2, far: 50 });
  scene.add(sun, sun.target);

  for (const l of [fill, sun]) l.layers.enable(MIRROR);
  const post = createPost(renderer), mirror = createMirror(renderer), size = new THREE.Vector2();
  if (!isCountry(hallId)) hallId = 'germany';
  let hall = buildHall(scene, T, countryPlan(hallId), mirror.uniforms), lit = '';
  const makeKits = () => Array.from({ length: PEOPLE }, (_, i) => {
    if (i >= FIRST) return refereeKit(T);
    const t = T[i < 7 ? 0 : 1];
    return { ...kitOf(t, i % 7), cell: i, nr: (t.players[i % 7] || {}).nr || i + 1 };
  });
  const lookOf = (i) => REFEREE_LOOKS[i - FIRST] || (T[i < 7 ? 0 : 1].players[i % 7] || {}).look || {};
  // what is part of the geometry; everything else is only in the shirt texture
  const shapeKey = (kit, look) => JSON.stringify([look, kit.shirt, kit.accent, kit.shorts, kit.socks]);
  const kits = makeKits();
  let shirtKey = JSON.stringify(kits);
  const material = polishFigure(new THREE.MeshLambertMaterial({ vertexColors: true, map: makeShirtTexture(kits.slice(0, FIRST + 1)), skinning: true }));
  const stoolGeometry = new Builder().box(0.42, 0.34, 0.38, { color: '#d9a066', at: [0, 0.17, -0.06] }).build(), stoolMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  // 0-13 = players, then the two referees
  const figures = kits.map((kit, i) => {
    const f = makeFigure(lookOf(i), kit, material);
    const stool = new THREE.Mesh(stoolGeometry, stoolMaterial); stool.visible = false; f.mesh.add(stool);
    scene.add(f.mesh);
    return { ...f, official: i >= FIRST, key: shapeKey(kit, lookOf(i)), stool, motion: newMotion(), x: 0, y: 0, z: 0, face: 0, vx: 0, vz: 0, ready: false, shown: false, sitting: false };
  });
  const shadows = createShadows(scene, PEOPLE), referees = createReferees(), ball = createBall(scene), markers = createMarkers(scene), confetti = createConfetti(scene);
  const impacts = createImpacts(scene), freeze = createFreeze(), landings = createLandings(14);
  let shotPace = 0; // speed of the last shot, metres per second
  let atlas = null; // the world map, built when it opens for the first time
  let podium = null; // the ceremony of the World Cup, only while it is shown
  const rig = createRig(), trophy = createTrophy(scene);
  rig.setPlace(hall);
  const centre = createTossScene(scene); // the coin toss
  const show = createShow(scene); show.setHall(hall); show.setTeams(T); post.film(hall.filmed);
  const mood = newMood(); // what the crowd feels, filled every frame
  const fallback = menuState(), editor = editorState();
  const editorPlayers = new Array(14).fill(null), editorView = { ...editor, players: editorPlayers };
  let shownPlayer = null, editorT = 0;
  // what animate() has to know about a player, see anim.js
  const ctx = { hasBall: false, defending: false, side: 0, vx: 0, vz: 0, face: 0, seven: false, sitting: false, keeper: false, asks: false, look: 0, lookUp: 0, sees: 0, goals: 0, star: false, joy: 0, tense: false, duel: false };
  let thrower = null; // had the ball last. In the phase 'goal' this is the scorer
  const ballPos = new THREE.Vector3(0, 1, 0), lastBall = new THREE.Vector3(0, 1, 0), offset = new THREE.Vector3();
  let W = 0, H = 0, quality = 'high', mode = 'match', lastOwner = null, last = null, ballStarted = false;

  const where = (id) => { const f = figures[id]; return f && f.shown && !f.sitting ? f : null; };

  function placePlayers(state, dt) {
    const list = Array.isArray(state.players) ? state.players : [], b = state.ball || fallback.ball, score = state.score;
    if (state.phase !== 'goal' && Number.isInteger(b.owner)) thrower = b.owner;
    if (mode !== 'replay' && score) ctx.goals = num(score[0]) + num(score[1]); // a replay has no score, and shows the same celebration again
    // the team that has a reason to be happy: 0, 1, 2 = both, -1 = none
    const final = decider(state); // a draw can have a winner
    const winner = state.phase === 'goal' && thrower !== null ? (thrower < 7 ? HOME : AWAY) : state.phase === 'end' && final ? (final[0] === final[1] ? 2 : final[0] > final[1] ? HOME : AWAY) : -1;
    ctx.tense = !!state.shot; ctx.duel = !!state.duel;
    for (let i = 0; i < 14; i++) {
      const f = figures[i], p = list[i];
      f.mesh.visible = f.shown = !!p;
      if (!p) { shadows.set(i, 0, 999, 0); f.ready = false; continue; }
      const sitting = isSitting(p);
      follow(f, p, dt);
      f.sitting = f.stool.visible = sitting;
      f.mesh.castShadow = !sitting; // the soft shadow is enough on the bench
      ctx.sitting = sitting; ctx.keeper = i % 7 === 0;
      ctx.hasBall = !!state.ball && state.ball.owner === i;
      ctx.defending = state.phase !== 'menu' && state.phase !== 'toss' && state.phase !== 'halftime' && state.phase !== 'end' && state.possession !== p.team;
      ctx.star = state.phase === 'goal' && thrower === i;
      ctx.joy = winner < 0 ? 0 : winner === 2 || winner === p.team ? 1 : -1;
      watch(f, b);
      if (state.phase === 'menu') ctx.sees = 0; // in the menu and the editor the players look at the child
      ctx.side = Math.sign(num(p.side)) * -Math.sign(Math.sin(f.face) || 1) || 0; // world z -> left or right of the figure
      ctx.seven = state.phase === 'seven';
      ctx.asks = p.team === HOME && isOpen(state, i);
      if (p.anim === 'save' && state.shot) f.motion.saveHigh = clamp(num(state.shot.y, 1) / 2, 0, 1);
      if (ctx.hasBall && p.anim === 'dribble') f.motion.dribble = (f.motion.dribble + dt * 2.1 * f.motion.rateNow) % 1;
      pose(f, p, i, dt);
    }
    placeReferees(state, b, dt);
    shadows.done();
  }

  // Only with a real match: neither the menu nor the team editor shows referees.
  function placeReferees(state, b, dt) {
    const on = state !== fallback && state !== editorView, toss = state === centre.state;
    if (on && !toss) referees.step(state, dt * num(state.slowmo, 1)); else referees.reset();
    Object.assign(ctx, { sitting: false, keeper: false, hasBall: false, defending: false, star: false, joy: 0, side: 0, seven: false, asks: false });
    referees.list.forEach((own, n) => {
      const i = FIRST + n, f = figures[i], r = toss ? state.players[i] : own;
      ctx.hasBall = toss && state.ball.owner === i;
      f.mesh.visible = f.shown = on;
      f.mesh.castShadow = false; // the soft shadow is enough, and it saves a draw call
      if (!on) { shadows.set(i, 0, 999, 0); f.ready = false; return; }
      follow(f, r, dt); watch(f, b); pose(f, r, i, dt);
    });
  }

  // Moves a figure softly to its person p.
  function follow(f, p, dt) {
    const x = num(p.x), z = num(p.z), y = Math.max(0, num(p.y));
    const jump = !f.ready || Math.hypot(x - f.x, z - f.z) > 2.5;
    const k = jump ? 1 : 1 - Math.exp(-dt * 32), ox = f.x, oz = f.z;
    f.x += (x - f.x) * k; f.z += (z - f.z) * k; f.y += (y - f.y) * (jump ? 1 : 1 - Math.exp(-dt * 45));
    let turn = num(p.face) - f.face; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    f.face += jump ? turn : turn * (1 - Math.exp(-dt * 14));
    if (jump) { f.vx = f.vz = 0; f.ready = f.motion.fresh = true; } else if (dt > 0) {
      const q = 1 - Math.exp(-dt * 12); f.vx += ((f.x - ox) / dt - f.vx) * q; f.vz += ((f.z - oz) / dt - f.vz) * q;
    }
  }

  // The eyes follow the ball b.
  function watch(f, b) {
    const bx = num(b.x) - f.x, bz = num(b.z) - f.z, far = Math.hypot(bx, bz), look = Math.atan2(bx, bz) - f.face;
    ctx.look = Math.atan2(Math.sin(look), Math.cos(look)); ctx.lookUp = Math.atan2(num(b.y, 1) - f.y - 1.6, Math.max(0.5, far));
    ctx.sees = smooth(0.4, 1, far);
  }

  function pose(f, p, i, dt) {
    ctx.vx = f.vx; ctx.vz = f.vz; ctx.face = f.face;
    animate(f, f.motion, p, ctx, dt);
    f.mesh.position.set(f.x, f.y, f.z); f.mesh.rotation.y = f.face + (p.anim === 'spinshot' ? spinOf(num(p.animT), p.team || ctx.duel) : 0);
    f.mesh.updateMatrixWorld(true);
    shadows.set(i, f.x, f.z, f.y);
  }

  function isOpen(state, id) {
    const o = state.passOptions;
    if (Array.isArray(o)) for (let i = 0; i < o.length; i++) if (o[i] && o[i].id === id) return num(o[i].open) > 0.55;
    return false;
  }

  function placeBall(state, dt) {
    const b = state.ball || fallback.ball, own = b.owner === null || b.owner === undefined ? null : figures[b.owner];
    const owner = own && own.shown ? b.owner : null;
    if (owner !== null) {
      const f = own, p = state.players[owner];
      f.bones[B.foreR].localToWorld(ballPos.copy(HAND));
      if (p.anim === 'dribble') {
        const u = Math.abs(2 * f.motion.dribble - 1), s = Math.sin(f.face), c = Math.cos(f.face), hand = Math.max(0.6, ballPos.y - 0.05);
        // out of the hand, to the floor beside the right foot and back
        ballPos.set(f.x + s * 0.5 - c * 0.36, BALL_SIZE + (hand - BALL_SIZE) * Math.pow(u, 0.75) + f.y, f.z + c * 0.5 + s * 0.36);
      }
    } else ballPos.set(num(b.x), Math.max(BALL_SIZE, num(b.y, 1)), num(b.z));
    // hand-over between hand and free flight without a visible jump
    if (owner !== lastOwner) { offset.copy(lastBall).sub(ballPos); if (offset.length() > 2.2 || !ballStarted) offset.set(0, 0, 0); lastOwner = owner; }
    offset.multiplyScalar(Math.exp(-dt * 16));
    ballPos.add(offset); ballStarted = true;
    const pace = owner !== null ? 0 : Math.hypot(num(b.vx), num(b.vy), num(b.vz));
    if (b.mode === 'shot') shotPace = pace;
    ball.update(ballPos, dt > 0 ? (ballPos.x - lastBall.x) / dt : 0, dt > 0 ? (ballPos.z - lastBall.z) / dt : 0, owner !== null ? 'held' : b.mode, dt, pace);
    if (b.fire) { ball.tint('#ff4a12'); impacts.flame(ballPos, dt, quality === 'low' || rig.calm); }
    lastBall.copy(ballPos);
  }

  // Dust under players who come down after a jump. Not while a team jumps for joy.
  function placeImpacts(state, dt) {
    const quiet = state.phase === 'goal' || state.phase === 'end' || state.phase === 'menu';
    for (let i = 0; i < 14; i++) {
      const f = figures[i], hard = landings.step(i, f.x, f.shown ? f.y : 0, f.z);
      if (hard && !quiet && f.shown && !f.sitting) impacts.dust(f.x, f.z, hard, quality === 'low');
    }
    impacts.update(dt);
  }

  // Everything that makes a hit heavy: stop, star, zoom. With reduced motion there is none of it.
  function smash(kind, color) {
    if (rig.calm) return;
    const b = (last && last.ball) || lastBall;
    freeze.hit(kind);
    if (kind !== 'goal') impacts.hit(num(b.x), Math.max(0.2, num(b.y, 1)), num(b.z), clamp(0.6 + shotPace / 50, 0.7, 1.1), color, quality === 'low');
    rig.kick(0.034);
  }

  // Changes the clothes of all players whose team or look changed.
  function dress() {
    const next = makeKits(), key = JSON.stringify(next);
    if (key !== shirtKey) { material.map.dispose(); material.map = makeShirtTexture(next.slice(0, FIRST + 1)); shirtKey = key; }
    figures.forEach((f, i) => {
      const k = shapeKey(next[i], lookOf(i));
      if (k === f.key) return;
      const n = makeFigure(lookOf(i), next[i], material);
      f.mesh.remove(f.stool); scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.skeleton.dispose();
      Object.assign(f, n, { key: k });
      f.mesh.add(f.stool); scene.add(f.mesh);
    });
  }

  function placeEditor(dt) {
    editorT += dt;
    editorPlayers.fill(null);
    if (shownPlayer === null) {
      for (const [i, x, z, turn] of EDITOR_GROUP) editorPlayers[i] = Object.assign(editor.players[i], { x, z, face: -Math.PI / 2 + turn });
    } else editorPlayers[shownPlayer] = Object.assign(editor.players[shownPlayer], { x: 0, z: 0, face: -Math.PI / 2 + Math.sin(editorT * 0.8) * 0.75 });
    return editorView;
  }

  // During the TV flight outside: the sun of the country with one large shadow picture.
  // In the match, menu and editor: the pale light of the hall (HALL_LIGHT), and it follows the play. The players have their own light, see polish.js.
  const glow = { sun: new THREE.Color(), sky: new THREE.Color(), earth: new THREE.Color(), power: 1, fill: 1, house: 1 }, bulbs = { power: 1, fill: 1 }; // bulbs: before the light show dims them
  function setLight(aerial, dt) {
    const plan = hall.plan, key = `${plan.key} ${aerial}`, m = hall.mood, q = plan.hall, s = hall.flip ? -1 : 1, c = sun.shadow.camera;
    let k = 1 - Math.exp(-dt * 2.6);
    if (key !== lit) {
      if (!(hall.open && !aerial && lit === `${plan.key} true`)) k = 1; // soft only when the camera dives into an open stadium
      lit = key;
      glow.sun.set(aerial ? m.light : q.sun); glow.power = aerial ? m.power : q.power; glow.house = aerial ? 1 : q.house;
      glow.sky.set(aerial ? m.sky : q.sky); glow.earth.set(aerial ? m.earth : q.ground); glow.fill = aerial ? m.fill : q.fill;
      const r = aerial ? 105 : 15; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 2, far: aerial ? 420 : 50 }); c.updateProjectionMatrix();
      sun.shadow.normalBias = aerial ? 0.25 : 0.02;
      sun.shadow.mapSize.setScalar(aerial ? 2048 : 1024); sun.shadow.map?.dispose(); sun.shadow.map = null;
      if (aerial) { sun.position.set(m.sun[0], m.sun[1], m.sun[2] * s).normalize().multiplyScalar(200); sun.target.position.set(0, 0, 0); }
      renderer.shadowMap.autoUpdate = !aerial; renderer.shadowMap.needsUpdate = true;
      post.mood(m, aerial, hall.open); lightFigures(plan.players);
    }
    sun.color.lerp(glow.sun, k); fill.color.lerp(glow.sky, k); fill.groundColor.lerp(glow.earth, k);
    bulbs.power += (glow.power - bulbs.power) * k; bulbs.fill += (glow.fill - bulbs.fill) * k; house.uHouse.value += (glow.house - house.uHouse.value) * k;
    ball.shine(show.dark);
    stage.uEve.value = spotlight.uStage.value = show.dark;
    sun.intensity = bulbs.power * show.dim; fill.intensity = bulbs.fill * show.dim; stage.uDim.value = show.dim;
    flood.uFlood.value += ((aerial ? plan.floor.flood : 0) - flood.uFlood.value) * k; mirror.uniforms.uGloss.value = quality === 'high' && !aerial ? 1 : 0; // no reflection of an old picture
    figureLight.uOwn.value += ((aerial ? 0 : 1) - figureLight.uOwn.value) * k; post.blend(k);
  }

  // Its scene has its own light. setLight() brings the light of the hall back, because lit is empty.
  function drawPodium(dt) {
    podium.update(dt);
    if (lit !== 'podium') { lit = 'podium'; figureLight.uOwn.value = 0; renderer.shadowMap.autoUpdate = true; post.mood(podium.mood, true, true); post.blend(1); }
    renderer.info.reset();
    if (quality !== 'low' && post.able) post.render(podium.scene, podium.cam, size.x, size.y); else renderer.render(podium.scene, podium.cam);
  }
  function closePodium() { if (podium) { podium.dispose(); podium = null; lit = ''; } }

  // The old stadium goes completely before the new one is built, so that there is never memory for two.
  // Another greeting on the boards, when the match is no match of this hall
  const greet = (plan, hello) => (hello ? { ...plan, key: `${plan.key} ${hello}`, look: { ...plan.look, hello }, guest: hello } : plan);
  function changeHall(plan) {
    if (plan.key === hall.plan.key) return;
    hall.dispose();
    const before = scene.children.length;
    try { hall = buildHall(scene, T, plan, mirror.uniforms); } catch (error) { // a mistake in one stadium must not end the career: the match goes on in the stadium that always works
      if (!plan.club || plan.id === 'own') throw error;
      console.warn(`stadium ${plan.id}: ${error.message}`);
      for (const o of scene.children.slice(before)) { scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); }
      hall = buildHall(scene, T, { ...greet(clubPlan('own', plan), plan.guest), key: plan.key, id: plan.id }, mirror.uniforms);
    }
    hallId = plan.id; rig.setPlace(hall); show.setHall(hall); post.film(hall.filmed);
  }

  function applyQuality() {
    const high = quality !== 'low';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, { high: 2, medium: 1.5, low: 1.25 }[quality]));
    lit = ''; mirror.uniforms.uGloss.value = quality === 'high' ? 1 : 0; if (quality === 'low') post.free();
    renderer.shadowMap.enabled = high; sun.castShadow = high; shadows.strength(high ? 0.4 : 0.6);
    scene.traverse((o) => { if (o.material) { setPolish(o.material, high); o.material.needsUpdate = true; } });
    if (W) view.resize(W, H);
  }

  let edge = [0, 0]; // free space for the notch on the left and the home bar at the bottom
  const view = {
    render(state, dt) {
      dt = clamp(num(dt, 1 / 60), 0, 0.1);
      if (mode === 'map' && atlas) {
        atlas.update(dt, rig.calm); time.value = (time.value + dt) % 3600;
        if (!atlas.due) return;
        renderer.info.reset();
        if (quality !== 'low' && post.able) { post.mood(atlas.mood, true, false); post.blend(1); lit = ''; post.render(atlas.scene, atlas.cam, size.x, size.y); } else renderer.render(atlas.scene, atlas.cam); // lit: setLight() gives the picture back to the hall
        return;
      }
      if (mode === 'podium' && podium) { drawPodium(dt); return; }
      if (mode === 'toss') centre.stand();
      const s = mode === 'team' ? placeEditor(dt) : mode === 'toss' ? centre.state : (mode === 'match' || mode === 'intro' || mode === 'replay') && state && Array.isArray(state.players) && state.players.length ? state : fallback; // the menu has its own line-up
      last = s;
      placePlayers(s, dt);
      placeBall(s, dt);
      placeImpacts(s, dt);
      freeze.update(dt); // real seconds
      if (mode === 'toss') { centre.film(figures, rig.calm); rig.setShot(centre.path); }
      rig.update(s === fallback || s === editorView ? null : s, dt);
      markers.update(mode === 'match' && s !== fallback ? s : null, where, dt);
      trophy.update(rig.cam, dt, rig.calm);
      const aerial = mode === 'intro' && rig.outside;
      time.value = (time.value + dt) % 3600;
      show.update(dt, mode === 'intro' && !aerial ? rig.introT : -1, quality !== 'low', rig.calm || aerial, mode === 'toss' ? centre.light() : null);
      setLight(aerial, dt);
      hall.update(dt, crowdMood(s, mode, mood), rig.cam.position.y, aerial, mode === 'match' && s !== fallback && Array.isArray(s.score) ? s.score : null, quality === 'low' ? null : post.picture());
      confetti.update(dt);
      if (!aerial) { const lx = Math.round(rig.focus.x / 2) * 2; sun.target.position.set(lx, 0, 0); sun.position.set(lx - 9, 17, -9); }
      renderer.info.reset();
      if (quality === 'high' && !aerial) {
        for (const f of figures) if (f.shown && !f.sitting && !f.official && mirror.sees(rig.cam, f.x, f.z)) f.mesh.layers.enable(MIRROR); else f.mesh.layers.disable(MIRROR);
        mirror.render(scene, rig.cam);
      }
      if (quality !== 'low' && post.able) post.render(scene, rig.cam, size.x, size.y); else renderer.render(scene, rig.cam);
    },

    event(ev) {
      if (!ev) return;
      show.event(ev);
      referees.event(ev, last && last !== fallback && last !== editorView ? last : null);
      const b = (last && last.ball) || lastBall, shirt = T[ev.team === AWAY ? 1 : 0].colors.shirt, few = quality === 'low';
      switch (ev.type) {
        case 'shot': ball.tint(shirt); if (ev.team !== AWAY) rig.kick(0.024); break; // no zoom while the child has to swipe for a save
        case 'pass': ball.tint(null); break;
        case 'bounce': if (ev.player === undefined) impacts.dust(num(b.x), num(b.z), clamp(Math.abs(num(b.vy)) / 5, 0.2, 1), few); break;
        case 'goal': {
          const home = ev.team !== AWAY, side = home ? 1 : -1;
          // the ball still needs the time of the stop and the way from the line to the net
          const wait = 0.7 / Math.max(5, Math.abs(num(b.vx))) + (rig.calm ? 0 : HOLD.goal + BACK / 2);
          hall.goals[home ? 1 : 0].hit(num(b.y, 1), num(b.z), clamp(0.35 + shotPace / 32, 0.6, 1.1), wait);
          smash('goal');
          const c = T[home ? 0 : 1].colors;
          confetti.burst(side * 19.4, 0, home ? [c.shirt, '#ffffff', '#ffe11a', '#ff4f8b', '#35d0ff'] : [c.shirt, '#ffffff', c.keeper], few);
          hall.crowd.cheer(home ? 1 : 0.8, ev.team); rig.shake(ev.fire ? 1.1 : home ? 0.8 : 0.5);
          break;
        }
        case 'save': smash('save', shirt); hall.crowd.cheer(0.8, ev.team); rig.shake(0.55); break;
        case 'post': smash('post', '#ffffff'); rig.shake(0.7); hall.crowd.cheer(0.4); break;
        case 'block': smash('block', shirt); rig.shake(0.4); hall.crowd.cheer(0.5, ev.team); break;
        case 'steal': case 'intercept': hall.crowd.cheer(0.5, ev.team); break;
        case 'suspension': case 'foul': rig.shake(0.3); break;
        case 'end': confetti.burst(clamp(rig.focus.x, -17, 17) + 2, 0, ['#ffe11a', '#ff4f8b', '#35d0ff', '#ffffff', '#25e06b'], few); { const s = decider(ev); hall.crowd.cheer(1, !s || s[0] === s[1] ? undefined : s[0] > s[1] ? HOME : AWAY); } break;
        case 'champion': if (podium) { podium.burst(few); break; } confetti.burst(clamp(rig.focus.x, -17, 17) + 2, 0, ['#ffe11a', T[HOME].colors.shirt, '#35d0ff', '#ffffff', '#ff4f8b'], few); hall.crowd.cheer(1, HOME); break; // the ceremony of the World Cup
        default:
      }
    },

    /** 0..1: factor for the game time of this frame. Below 1 only for a moment after a hit. */
    timeScale() { return freeze.scale(); },

    resize(width, height, left = edge[0], bottom = edge[1]) {
      edge = [left, bottom];
      W = Math.max(1, Math.round(num(width, 844))); H = Math.max(1, Math.round(num(height, 390)));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, { high: 2, medium: 1.5, low: 1.25 }[quality]));
      renderer.setSize(W, H, true); renderer.getDrawingBufferSize(size); mirror.resize(size.x, size.y); rig.resize(W, H); atlas?.resize(W, H, ...edge); podium?.resize(W, H);
    },

    project(x, y, z) {
      V.set(x, y, z).applyMatrix4(rig.cam.matrixWorldInverse);
      if (V.z > -0.05) V.z = -0.05; // behind the camera: far outside, but still a number
      V.applyMatrix4(rig.cam.projectionMatrix);
      return { sx: (V.x + 1) / 2 * W, sy: (1 - V.y) / 2 * H };
    },

    pick(sx, sy, { team, exclude } = {}) {
      let best = null, bestD = PICK_RADIUS;
      if (!last) return null;
      for (let i = 0; i < 14; i++) {
        const f = where(i);
        if (!f || offCourt(last.players[i]) || (team !== undefined && team !== null && last.players[i].team !== team)) continue;
        if (Array.isArray(exclude) ? exclude.includes(i) : exclude === i) continue;
        // distance to the line from the feet to the head
        V2.set(f.x, f.y + 0.05, f.z).project(rig.cam); if (V2.z > 1) continue;
        const ax = (V2.x + 1) / 2 * W, ay = (1 - V2.y) / 2 * H;
        V2.set(f.x, f.y + 1.75, f.z).project(rig.cam);
        const bx = (V2.x + 1) / 2 * W - ax, by = (1 - V2.y) / 2 * H - ay;
        const u = clamp(((sx - ax) * bx + (sy - ay) * by) / (bx * bx + by * by || 1), 0, 1);
        const d = Math.hypot(sx - ax - bx * u, sy - ay - by * u);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    },

    setMode(m) {
      const next = m === 'menu' || m === 'team' || m === 'intro' || m === 'replay' || m === 'map' || (m === 'podium' && podium) || (m === 'toss' && centre.on) ? m : 'match';
      if (next !== 'toss') centre.set(null);
      if (['replay', 'toss'].some((k) => (next === k) !== (mode === k))) { // a cut: nobody glides from the old place to the new one
        for (const f of figures) { f.ready = false; f.motion = newMotion(); }
        ballStarted = false; referees.reset();
      }
      if (next !== 'podium') closePodium();
      mode = next; rig.setMode(mode === 'map' || mode === 'podium' ? 'menu' : mode);
      trophy.set(0); // a cup belongs to one screen only
    },
    trophy(stars, where = 'card') { trophy.set(stars, where); }, // 1..3 = bronze, silver, gold. 0 = hide, see trophy.js
    // The world map, for the mode 'map'. { progress, chosen: countryId, color, open, fly }, see atlas.js
    setMap(info) {
      if (!atlas) { atlas = createAtlas(renderer); atlas.resize(W, H, ...edge); }
      atlas.set({ ...info, calm: rig.calm }); atlas.update(0, rig.calm);
    },
    // The ceremony, for the mode 'podium'. teams: first (the child), second, third. level: metal of the cup, 1 = bronze. See podium.js
    // cup: 'world' | 'euro' = the cup of the league career with a place of its own, see euro-podium.js
    setPodium(teams, level, cup = 'world') {
      closePodium();
      podium = (cup === 'euro' ? createEuroPodium : createPodium)({ teams, level, kitOf, high: quality !== 'low', calm: rig.calm }); podium.resize(W, H);
    },
    get podiumT() { return podium ? podium.t : -1; }, // seconds since the ceremony began, -1 = none
    mapSpots() { return atlas ? atlas.spots : []; }, // [{ id, x, y }] in CSS pixels: where the markers of the ui stand
    startToss(toss) { centre.set(toss); view.setMode('toss'); }, // the coin toss of shared/toss.js. Main moves its time
    startReplay(clip) { confetti.clear(); rig.startReplay(clip); view.setMode('replay'); },
    get calm() { return rig.calm; },
    intro() { return { t: rig.introT, open: hall.open, done: rig.introT >= (rig.calm ? INTRO.calm : INTRO.seconds) }; },
    showPlayer(index) { shownPlayer = Number.isInteger(index) && index >= 0 && index < 7 ? index : null; rig.closeUp(shownPlayer !== null); },
    get hallId() { return hallId; },
    get hello() { return hall.plan.look.hello; }, // the greeting on the boards
    // own: another greeting for a match whose home team is not from this country, null = the one of the hall
    setHall(id, own = null) { if (!isCountry(id)) return; changeHall(greet(countryPlan(id), own)); },
    // The stadium of a club, or 'own' = of the child's team. size: 1 = small (league 3) .. 3 = big (league 1). fill: 0..1, how full the stands are. hello as in setHall()
    setStadium(id, { size = 1, fill = 0.7, hello = null } = {}) { const c = T[HOME].colors; changeHall(greet(clubPlan(id, { size, fill }, [c.shirt, c.accent]), hello)); },
    // The stadium that stands now, or null in a country of the world trip. name, landmark: in the language of the game
    get stadium() { const { club, id, size, fill, name, landmark } = hall.plan; return club ? { id, size, fill, name, landmark } : null; },
    setTeams(list) { T = readTeams(list); dress(); hall.setTeams(T); show.setTeams(T); },
    setQuality(q) { const n = q === 'low' || q === 'medium' ? q : 'high'; if (n !== quality) { quality = n; applyQuality(); } },
    stats() { return { polished: figures.filter((f) => f.mesh.material.defines.POLISH !== undefined).length, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, shapes: renderer.info.memory.geometries, pictures: renderer.info.memory.textures, shaders: renderer.info.programs.length, joke: hall.joking() }; },
  };
  applyQuality();
  view.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  rig.update(null, 0);
  return view;
}
