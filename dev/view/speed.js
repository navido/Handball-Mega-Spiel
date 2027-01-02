// The page behind scripts/stadium-speed.mjs: what a stadium costs in the heaviest moments of the game, with the real view and a real match.
import './stadium.js';
import { clubTeam } from '../../src/shared/clubs.js';
import { HOME, STEP } from '../../src/shared/constants.js';
import { createMatch } from '../../src/sim/index.js';
import { CITIES } from '../../src/view/cities/index.js';
import { createView } from '../../src/view/index.js';

const copy = (state) => JSON.parse(JSON.stringify(state)), canvas = document.getElementById('c');
// The heaviest players: all of the child's team have curly hair, and no club has heavier ones than Lemgo
const curly = (team) => ({ ...team, players: team.players.map((p) => ({ ...p, look: { ...p.look, hairStyle: 'curly' } })) });
const teamsOf = (id) => [curly(clubTeam(id) || clubTeam('kassel')), clubTeam(id === 'lemgo' ? 'goeppingen' : 'lemgo')];

// One match with a shoot-out, as pictures: { play: [{ state }], goal: [{ state, events }], shootout: [...] }, ten per second. A simple child plays it.
function filmOf(seed) {
  const m = createMatch({ seed, halfSeconds: 30, shootout: true, first: HOME, difficulty: 'easy' }), film = { play: [], goal: [], shootout: [] };
  let events = [], saved = -1, cheer = 0;
  for (let i = 0; i < 60 * 400 && m.state.phase !== 'end'; i++) {
    const s = m.state;
    if (s.phase === 'halftime') m.command({ type: 'resume' });
    if (!s.shootout && s.clock < 1) s.score.splice(0, 2, 5, 5); // a draw
    if (s.phase === 'play' && s.possession === HOME && s.ball.x > 11 || s.phase === 'seven' && s.seven.ready && !s.shot && s.seven.team === HOME && s.phaseT > 1) m.command({ type: 'shoot', z: 0.9, h: 0.9 });
    if (s.shot?.team === 1 && s.shot.t > 0.1 && saved !== i) { saved = i; m.command({ type: 'save', z: Math.sign(s.shot.z) * 0.8, h: 0.5 }); }
    m.step(STEP); const now = m.drainEvents(); events.push(...now);
    if (now.some((e) => e.type === 'goal' && !e.shootout)) cheer = 210;
    if (i % 6) continue;
    const picture = { state: copy(s), events }; events = []; cheer -= 6;
    if (s.shootout) film.shootout.push(picture); else if (cheer > 0) film.goal.push(picture); else if (s.phase === 'play') film.play.push(picture);
  }
  return film;
}
let film = null, view = null;
const thin = (list, n) => list.filter((_, i) => Math.floor(i * n / list.length) !== Math.floor((i - 1) * n / list.length));
function start(quality = 'high') {
  if (!view) { view = createView(canvas, { teams: teamsOf('kassel') }); film = filmOf(5); }
  view.setQuality(quality); return view;
}
// -> ms to build it
function enter({ id, size, fill = 1, hall }) {
  start(); if (!hall) view.setTeams(teamsOf(id));
  const t = performance.now(); if (hall) view.setHall(hall); else view.setStadium(id, { size, fill }); return performance.now() - t;
}
// Only the numbers count here, so the graphics card draws nothing. three.js counts before that, and it is many times faster
const draws = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], real = {};
function dry(on) { const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')); for (const k of draws) if (gl[k]) { real[k] ||= gl[k]; gl[k] = on ? () => {} : real[k]; } }
// The largest numbers of each moment -> { flight: [calls, triangles], entrance, menu, play, goal, shootout }
function worst(stadium) {
  const ms = enter(stadium), out = {}; view.resize(844, 390); dry(true);
  const look = (name, state) => { view.render(state, 0.1); const { calls, triangles } = view.stats(), k = name || (view.intro().t < 6 ? 'flight' : 'entrance'), o = out[k] ||= [0, 0]; o[0] = Math.max(o[0], calls); o[1] = Math.max(o[1], triangles); };
  view.setMode('team'); view.setMode('intro'); for (let i = 0; i < 90; i++) look(null, film.play[0].state);
  view.setMode('menu'); for (let i = 0; i < 600; i++) look('menu', null); // the camera glides through the hall for a minute
  view.setMode('match'); for (const name of ['play', 'goal', 'shootout']) for (const { state, events } of film[name]) { for (const e of events) view.event(e); look(name, state); }
  dry(false); return { ms, frames: film.play.length + film.goal.length + film.shootout.length, ...out };
}
const gl = () => canvas.getContext('webgl2') || canvas.getContext('webgl'), pixel = new Uint8Array(4);
// Waits for the picture, because drawing goes on behind JavaScript
const finish = () => gl().readPixels(0, 0, 1, 1, 6408, 5121, pixel);
// ms per frame, the middle one of n. first = building and the first finished frame, as at the start of a match
function frames(stadium, n = 8, width = 844, height = 390) {
  view || start(); view.resize(width, height); const ms = enter(stadium), t = performance.now(); view.setMode('match');
  const list = thin(film.play, n).map((p) => p.state); view.render(list[0], 0.1); finish(); const first = performance.now() - t, took = [];
  for (const s of list) { view.render(s, 0.1); finish(); const a = performance.now(); view.render(s, 0.016); finish(); took.push(performance.now() - a); }
  took.sort((a, b) => a - b); return { ms, first, frame: took[took.length >> 1] };
}
// What stays after many matches in other stadiums
function visit(stadium) {
  enter(stadium); view.resize(216, 100); for (const mode of ['menu', 'intro', 'match']) { view.setMode(mode); for (let i = 0; i < 2; i++) view.render(film.play[0].state, 0.1); }
  const { shapes, pictures, shaders } = view.stats(); return { shapes, pictures, shaders };
}
window.speed = { worst, frames, visit, start, ids: () => Object.keys(CITIES) };
