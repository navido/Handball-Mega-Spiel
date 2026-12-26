// Owns the loop and connects sim, view, ui, input and audio. See docs/architecture.md.
import { STEP } from './shared/constants.js';
import { TEAMS } from './shared/teams.js';
import { cleanTeam, dressTeams } from './shared/team.js';
import { detectLanguage, setLanguage } from './shared/i18n.js';
import { createMatch } from './sim/index.js';
import { createView } from './view/index.js';
import { createUI } from './ui/index.js';
import { createInput } from './input/index.js';
import { createAudio } from './audio/index.js';

const KEY = 'handball-mega-spiel-1';
const TEAM_KEY = 'handball-mega-spiel-team-1';
const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');

function loadSettings() {
  const defaults = { sound: true, language: detectLanguage(), difficulty: 'easy' };
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return defaults; }
}
function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode: play without saving */ }
}

function loadTeam() {
  try { return cleanTeam(JSON.parse(localStorage.getItem(TEAM_KEY))); } catch { return cleanTeam(null); }
}
function saveTeam() {
  try { localStorage.setItem(TEAM_KEY, JSON.stringify(myTeam)); } catch { /* private mode: play without saving */ }
}

let myTeam = loadTeam();
let teams = dressTeams(myTeam, TEAMS.hafen);
const settings = loadSettings();
setLanguage(settings.language);
const audio = createAudio();
audio.setOn(settings.sound);
const view = createView(canvas, { teams });

let mode = 'menu'; // 'menu' | 'team' | 'match' | 'pause' | 'halftime' | 'end'
let match = null;
let rest = 0; // time that is not simulated yet

const newMatch = () => createMatch({
  seed: Number(params.get('seed')) || (Math.random() * 2 ** 31) | 0,
  difficulty: settings.difficulty,
  teams,
  halfSeconds: Number(params.get('half')) || 90,
});

function setMode(next) {
  input.setEnabled(next === 'match'); // first, so that the sim still hears that the thumb is gone
  mode = next;
  audio.pause(mode === 'pause');
}

function start() {
  audio.unlock();
  match = newMatch();
  rest = 0;
  view.setMode('match');
  ui.showMatch();
  setMode('match');
}

function pause() {
  if (mode !== 'match') return;
  setMode('pause');
  ui.showPause();
}

const ui = createUI(document.getElementById('ui'), {
  teams,
  team: myTeam,
  settings,
  project: (x, y, z) => view.project(x, y, z),
  onStart(options) {
    if (options?.difficulty) settings.difficulty = options.difficulty;
    saveSettings();
    start();
  },
  onTeamOpen() { audio.unlock(); view.setMode('team'); ui.showTeam(); setMode('team'); },
  onTeam(team) {
    myTeam = team;
    teams = dressTeams(myTeam, TEAMS.hafen);
    view.setTeams(teams);
    ui.setTeams(teams);
    saveTeam();
  },
  onTeamFocus: index => view.showPlayer(index),
  onTeamDone() { view.setMode('menu'); ui.showMenu(); setMode('menu'); },
  onPause: pause,
  onResume() { ui.showMatch(); setMode('match'); },
  onRestart: start,
  onQuit() { match = newMatch(); view.setMode('menu'); ui.showMenu(); setMode('menu'); },
  onHalftimeDone() { match.command({ type: 'resume' }); ui.showMatch(); setMode('match'); },
  onSettings(changed) {
    Object.assign(settings, changed);
    audio.unlock();
    audio.setOn(settings.sound);
    setLanguage(settings.language);
    ui.setLanguage(settings.language);
    saveSettings();
  },
});

const input = createInput(canvas, {
  view,
  getState: () => match.state,
  onCommand: cmd => mode === 'match' && match.command(cmd),
  onHint: (kind, ok) => ui.hint(kind, ok),
});

function advance(seconds) {
  if (mode !== 'match') return;
  rest += seconds * (match.state.slowmo || 1);
  while (rest >= STEP && mode === 'match') {
    rest -= STEP;
    match.step(STEP);
    for (const ev of match.drainEvents()) {
      view.event(ev);
      ui.event(ev);
      audio.event(ev);
    }
    if (match.state.phase === 'halftime') { setMode('halftime'); ui.showHalftime(match.state); }
    if (match.state.phase === 'end') { setMode('end'); ui.showEnd(match.state); }
  }
}

// Lowers the picture quality once when the device cannot keep up.
let slow = 0;
let lowered = false;
function watchSpeed(dt) {
  if (lowered || mode !== 'match') return;
  slow = Math.max(0, slow + (dt > 1 / 40 ? dt : -dt));
  if (slow > 3) { lowered = true; view.setQuality('low'); }
}

let last = 0;
let manual = false; // tests move time themselves
function frame(now) {
  requestAnimationFrame(frame);
  if (manual) return;
  const real = Math.min(0.25, (now - last) / 1000);
  last = now;
  watchSpeed(real);
  const dt = Math.min(0.05, real);
  advance(dt);
  view.render(match.state, mode === 'pause' ? 0 : dt);
  if (mode === 'match') { ui.update(match.state); audio.update(match.state); }
}

function resize() { view.resize(window.innerWidth, window.innerHeight); }
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 300));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

match = newMatch();
resize();
view.setMode('menu');
ui.showMenu();
setMode('menu');
requestAnimationFrame(t => { last = t; frame(t); });

// For tests and for looking into a running game from the console.
window.__game = {
  get state() { return match.state; },
  get mode() { return mode; },
  get teams() { return teams; },
  view,
  command: cmd => match.command(cmd),
  manual(on) { manual = on; last = performance.now(); },
  /** Runs the game for some game seconds and draws one frame at the end. */
  run(seconds) {
    for (let t = 0; t < seconds && mode === 'match'; t += STEP) advance(STEP);
    view.render(match.state, STEP);
    if (mode === 'match') ui.update(match.state);
  },
};
document.documentElement.dataset.ready = '1';

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && document.querySelector('link[rel=manifest]')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
