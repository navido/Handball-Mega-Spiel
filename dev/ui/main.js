// Dev page for UI, input and audio with fake states and a flat fake hall.
//   npx esbuild dev/ui/main.js --bundle --outfile=<scratch>/main.js && cp dev/ui/index.html <scratch>/
// In the console: dev.scene('attack'), dev.ui.event({ type: 'goal', team: 0, player: 2 }), dev.log
import { TEAMS } from '../../src/shared/teams.js';
import { cleanTeam, dressTeams } from '../../src/shared/team.js';
import { ROLES } from '../../src/shared/constants.js';
import { createUI } from '../../src/ui/index.js';
import { createInput } from '../../src/input/index.js';
import { createAudio } from '../../src/audio/index.js';

let teams = dressTeams(cleanTeam(null), TEAMS.germany);
const canvas = document.getElementById('court'), g = canvas.getContext('2d');
const log = [];
let cam = { x: -2, y: 7, pitch: 0.42 };

const view = { // pinhole camera that looks towards +x
  project(x, y, z) {
    const w = innerWidth, h = innerHeight, f = h * 1.05, dx = x - cam.x, dy = y - cam.y, c = Math.cos(cam.pitch), s = Math.sin(cam.pitch);
    const depth = Math.max(0.3, dx * c - dy * s), up = dy * c + dx * s;
    return { sx: w / 2 + (z / depth) * f, sy: h / 2 - (up / depth) * f };
  },
  pick(sx, sy, { team, exclude } = {}) {
    let best = null, d = 60;
    for (const p of state.players) {
      if (p.team !== team || p.id === exclude || p.out > 0) continue;
      const q = view.project(p.x, 1, p.z), e = Math.hypot(q.sx - sx, q.sy - sy);
      if (e < d) { d = e; best = p.id; }
    }
    return best;
  },
};

const ATTACK = [[-18, 0], [13, -8.5], [9, -5], [8.5, 0.5], [9, 5], [13, 8.5], [13.5, 1]];
const WALL = [[19, 0], [14.5, -6], [13.2, -3.5], [12.6, -1], [12.6, 1.8], [13.2, 4], [14.5, 6.5]];
function makeState(kind) {
  const home = kind === 'defend' || kind === 'save' || kind === 'seven-away';
  const players = [0, 1].flatMap((team) => ROLES.map((role, i) => {
    const [x, z] = (team === 0) === home ? WALL[i] : ATTACK[i], sign = home ? -1 : 1;
    return { id: team * 7 + i, team, role, nr: teams[team].players[i].nr, name: teams[team].players[i].name, x: x * sign, z, y: 0, out: 0, anim: 'idle', animT: 0, side: 0, face: 0, speed: 0 };
  }));
  const s = {
    phase: 'play', phaseT: 0, half: 1, clock: 64.2, score: [3, 2], possession: home ? 1 : 0, slowmo: 1, controlled: home ? 3 : 3, players,
    ball: { x: 0, y: 1.2, z: 0, vx: 0, vy: 0, vz: 0, owner: home ? 10 : 3, mode: 'held', target: null },
    passOptions: home ? [] : [{ id: 2, open: 0.9 }, { id: 4, open: 0.5 }, { id: 1, open: 0.4 }, { id: 5, open: 0.3 }, { id: 6, open: 0.1 }],
    shot: null, seven: null, stats: [{ shots: 8, goals: 5, saves: 4, steals: 3 }, { shots: 7, goals: 2, saves: 2, steals: 1 }],
  };
  const carrier = players[s.ball.owner];
  if (kind === 'build') { for (const p of players) if (p.team === 0 && p.id) p.x -= 7; }
  Object.assign(s.ball, { x: carrier.x + 0.4, z: carrier.z + 0.4 });
  if (kind === 'save') { s.shot = { team: 1, y: 1.6, z: 1, t: 0.2, eta: 0.6 }; Object.assign(s.ball, { x: -13, y: 1.5, z: 0.5, owner: null, mode: 'shot' }); s.slowmo = 0.4; }
  if (kind === 'seven-home') { s.phase = 'seven'; s.seven = { team: 0, shooter: 3, ready: true }; Object.assign(players[3], { x: 13, z: 0 }); Object.assign(s.ball, { x: 13.3, z: 0.3 }); }
  if (kind === 'seven-away') { s.phase = 'seven'; s.seven = { team: 1, shooter: 10, ready: true }; Object.assign(players[10], { x: -13, z: 0 }); }
  cam = home ? { x: -27, y: 5.5, pitch: 0.28 } : { x: (kind === 'build' ? -7 : -2), y: 7, pitch: 0.36 };
  return s;
}

let state = makeState('attack');
function draw() {
  const w = canvas.width = innerWidth, h = canvas.height = innerHeight;
  const line = (pts, color, width, fill) => {
    g.beginPath(); pts.forEach(([x, y, z], i) => { const p = view.project(x, y, z); if (i) g.lineTo(p.sx, p.sy); else g.moveTo(p.sx, p.sy); });
    if (fill) { g.fillStyle = fill; g.closePath(); g.fill(); } if (color) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
  };
  g.fillStyle = '#5d6f8f'; g.fillRect(0, 0, w, h);
  const near = Math.max(-20, cam.x + 1);
  line([[near, 0, -10], [20, 0, -10], [20, 0, 10], [near, 0, 10]], '#fff', 3, '#e2ab62');
  line([[14, 0, -4], [14, 0, 4]], '#fff', 3);
  for (const x of [-20, 20]) if (x > cam.x) line([[x, 0, -1.5], [x, 2, -1.5], [x, 2, 1.5], [x, 0, 1.5]], '#d22', 5);
  for (const p of [...state.players].sort((a, b) => b.x - a.x)) {
    if (p.x < cam.x + 1 || p.out > 0) continue;
    const a = view.project(p.x, 0, p.z), b = view.project(p.x, 1.7, p.z), t = a.sy - b.sy;
    g.fillStyle = p.role === 'GK' ? teams[p.team].colors.keeper : teams[p.team].colors.shirt;
    g.fillRect(a.sx - t * 0.16, b.sy + t * 0.2, t * 0.32, t * 0.8);
    g.fillStyle = '#e0a679'; g.beginPath(); g.arc(a.sx, b.sy + t * 0.1, t * 0.12, 0, 7); g.fill();
  }
  const b = view.project(state.ball.x, state.ball.y, state.ball.z); g.fillStyle = '#ffef5e'; g.beginPath(); g.arc(b.sx, b.sy, 7, 0, 7); g.fill();
}

const audio = createAudio();
const ui = createUI(document.getElementById('ui'), {
  teams, team: cleanTeam(null), project: view.project,
  onWorld: () => { log.push(['world']); ui.showWorld('germany'); },
  onTeamOpen: () => { log.push(['teamOpen']); ui.showTeam(); },
  onTeam: (team) => { log.push(['team', team]); teams = dressTeams(team, TEAMS.germany); ui.setTeams(teams); },
  onTeamFocus: (i) => log.push(['teamFocus', i]),
  onTeamDone: () => { log.push(['teamDone']); ui.showMenu(); },
  settings: { sound: true, language: new URLSearchParams(location.search).get('lang') || undefined, difficulty: 'easy' },
  onStart: (o) => { log.push(['start', o]); state = makeState('attack'); ui.showMatch(); },
  onPause: () => { log.push(['pause']); audio.pause(true); ui.showPause(); },
  onResume: () => { log.push(['resume']); audio.pause(false); ui.showMatch(); },
  onRestart: () => { log.push(['restart']); ui.showMatch(); },
  onQuit: () => { log.push(['quit']); ui.showMenu(); },
  onHalftimeDone: () => { log.push(['halftimeDone']); ui.showMatch(); },
  onSettings: (s) => { log.push(['settings', s]); audio.setOn(s.sound); },
});
const input = createInput(canvas, {
  view, getState: () => state,
  onCommand: (cmd) => { log.push(['cmd', cmd]); return dev.accept; },
  onHint: (kind, ok) => { log.push(['hint', kind, ok]); ui.hint(kind, ok); },
});
const dev = window.dev = {
  ui, input, audio, view, log, accept: true, get state() { return state; },
  scene(kind) { state = makeState(kind); ui.showMatch(); return state; },
};
ui.showMenu();
(function loop() { draw(); ui.update(state); audio.update(state); requestAnimationFrame(loop); }());
