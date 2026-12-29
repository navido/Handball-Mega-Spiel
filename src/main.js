// Owns the loop and connects sim, view, ui, input and audio. See docs/architecture.md.
import { HALF_SECONDS, STEP } from './shared/constants.js';
import { cleanTeam, dressTeams } from './shared/team.js';
import { cleanProgress, countryOf, isOpen, needsHelp, nextCountry, playable, recordResult, worldCup } from './shared/world.js';
import { LESSONS, PRACTICE, PRACTICE_HALF, cleanSchool, createTasks, drillStars, lessonOf, recordLesson } from './shared/school.js';
import { detectLanguage, setLanguage } from './shared/i18n.js';
import { createPlayer, createRecorder } from './shared/replay.js';
import { TEAMS } from './shared/teams.js';
import { AGAIN, CUP } from './shared/ceremony.js';
import { createMatch } from './sim/index.js';
import { createView } from './view/index.js';
import { createUI } from './ui/index.js';
import { createInput } from './input/index.js';
import { createAudio } from './audio/index.js';

const KEY = 'handball-mega-spiel-1';
const TEAM_KEY = 'handball-mega-spiel-team-1';
const WORLD_KEY = 'handball-mega-spiel-world-1';
const SCHOOL_KEY = 'handball-mega-spiel-school-1';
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
function loadProgress() {
  try { return cleanProgress(JSON.parse(localStorage.getItem(WORLD_KEY))); } catch { return cleanProgress(null); }
}
function saveProgress() {
  try { localStorage.setItem(WORLD_KEY, JSON.stringify(progress)); } catch { /* private mode: play without saving */ }
}
function loadSchool() {
  try { return cleanSchool(JSON.parse(localStorage.getItem(SCHOOL_KEY))); } catch { return cleanSchool(null); }
}
function saveSchool() {
  try { localStorage.setItem(SCHOOL_KEY, JSON.stringify(school)); } catch { /* private mode: play without saving */ }
}
function saveTeam() {
  try { localStorage.setItem(TEAM_KEY, JSON.stringify(myTeam)); } catch { /* private mode: play without saving */ }
}

let myTeam = loadTeam();
let progress = loadProgress();
let school = loadSchool();
let country = nextCountry(progress); // where the next or current match takes place
let teams = dressTeams(myTeam, countryOf(country).team);
const settings = loadSettings();
settings.difficulty = playable(progress, settings.difficulty);
setLanguage(settings.language);
const audio = createAudio();
audio.setOn(settings.sound);
const view = createView(canvas, { teams, hall: country });

let mode = 'menu'; // 'menu' | 'welcome' | 'world' | 'school' | 'team' | 'intro' | 'match' | 'replay' | 'pause' | 'halftime' | 'end' | 'final' | 'rank'
let match = null;
let lesson = null; // id of the running lesson of the training, null = a normal match
let tasks = null; // of the practice match
let rest = 0; // time that is not simulated yet
let recorder = null, clip = null, player = null, back = 'match'; // goal replay: last goal, running replay, mode after it

// A lesson is always easy, no matter what the child chose for the matches.
const newMatch = () => createMatch({
  seed: Number(params.get('seed')) || (Math.random() * 2 ** 31) | 0,
  teams,
  ...(lesson
    ? { difficulty: 'easy', help: true, drill: lesson === PRACTICE ? null : lesson }
    : { difficulty: settings.difficulty, level: countryOf(country).level, style: countryOf(country).style, help: needsHelp(progress, country) }),
  halfSeconds: Number(params.get('half')) || (lesson ? PRACTICE_HALF : HALF_SECONDS),
});

function setMode(next) {
  input.setEnabled(next === 'match'); // first, so that the sim still hears that the thumb is gone
  mode = next;
  audio.pause(mode === 'pause');
}

function dress() {
  teams = dressTeams(myTeam, countryOf(country).team);
  view.setTeams(teams);
  ui.setTeams(teams);
}

function travel(id) {
  if (id === country || !isOpen(progress, id)) return;
  country = id;
  dress();
  view.setHall(id);
}

function finish() {
  if (lesson) { finishLesson(); return; }
  const result = recordResult(progress, country, match.state.score, settings.difficulty);
  progress = result.progress;
  saveProgress();
  ui.setProgress(progress);
  setMode('end');
  ui.showEnd(match.state, result);
  view.trophy(result.stars || 0); // after setMode, which hides it
  goal = result.next || country;
}
const showMap = (chosen, more) => { view.setMap({ progress, chosen, color: teams[0].colors.shirt, ...more }); ui.moveMap(view.mapSpots()); };
let landed = nextCountry(progress); // where the plane stands. It flies once when a new country has opened
// A lesson counts only for the training, never for the world trip.
function finishLesson() {
  const result = recordLesson(school, lesson, tasks ? tasks.stars : drillStars(match.state.drill));
  school = result.school;
  saveSchool();
  ui.setSchool(school);
  setMode('end');
  ui.showLesson(match.state, { ...result, id: lesson, tasks: tasks?.list });
  if (result.finished) view.trophy(3); // after setMode, which hides it
}
// New players are asked once whether they want to learn the game first. '?welcome=0' leaves it out, for tests.
const isNew = () => !school.asked && params.get('welcome') !== '0' && !Object.keys({ ...school.stars, ...progress.stars, ...progress.losses }).length;
let goal = country; // the country that the map shows first

// The World Cup: first the ceremony, once for every new metal, and always in the ranking.
let party = 0; // time of the ceremony when the next confetti flies
function showFinal() {
  audio.unlock();
  match = newMatch();
  view.setPodium([teams[0], TEAMS.denmark, TEAMS.france].map((team, i) => (i ? dressTeams(myTeam, team)[1] : team)), worldCup(progress));
  view.setMode('podium'); ui.showFinal(); setMode('final');
  party = view.calm ? 0 : CUP.lands;
  if (!view.calm) audio.event({ type: 'ceremony' });
}
function showRank() {
  audio.unlock();
  match = newMatch(); view.setMode('menu');
  ui.showRank(); setMode('rank');
  view.trophy(worldCup(progress), 'table');
}
function celebrate() {
  const t = view.podiumT;
  if (t < party) return;
  if (party <= CUP.lands) audio.event({ type: 'champion' }); // the cup is there
  party = view.calm ? Infinity : t + AGAIN; // reduced motion: a still picture
  if (!view.calm) view.event({ type: 'champion' });
}

// The flight around the stadium. A tap ends it. '?intro=0' leaves it out, for tests.
function startIntro() {
  if (params.get('intro') === '0') { start(); return; }
  audio.unlock();
  match = newMatch();
  view.setMode('intro');
  ui.showIntro(country);
  setMode('intro');
}
function endIntro() {
  if (mode !== 'intro') return;
  audio.intro(null);
  kickoff();
}

function start() {
  audio.unlock();
  match = newMatch();
  kickoff();
}
function kickoff() {
  rest = 0;
  recorder = createRecorder(); clip = null;
  tasks = lesson === PRACTICE ? createTasks() : null;
  view.setMode('match');
  ui.startLesson(lesson);
  if (tasks) ui.setTasks(tasks.list);
  ui.showMatch();
  setMode('match');
}

// Goal replay. The match waits. It starts alone only after a special goal, see highlightOf(), otherwise with a button.
// '?replay=0' leaves out the automatic ones, for tests.
const autoReplay = params.get('replay') !== '0' && !view.calm;
function startReplay(why = null) {
  if (!clip || (mode !== 'match' && mode !== 'pause')) return;
  back = mode;
  player = createPlayer(clip);
  view.startReplay(clip);
  ui.showReplay({ ...clip, why });
  setMode('replay');
}
function endReplay() {
  if (mode !== 'replay') return;
  player = null;
  view.setMode('match');
  view.render(match.state, STEP); // the pause shows a still picture
  if (back === 'pause') { setMode('pause'); ui.showPause(); } else { ui.showMatch(); setMode('match'); }
}
function runReplay(dt) {
  for (const ev of player.step(dt)) {
    view.event(ev);
    audio.event(ev.type === 'goal' ? { type: 'net' } : ev); // the fans cheer only once
  }
  if (player.done) endReplay();
}

function pause() {
  if (mode === 'replay') { back = 'pause'; endReplay(); return; }
  if (mode !== 'match') return;
  setMode('pause');
  ui.showPause();
}

const ui = createUI(document.getElementById('ui'), {
  teams,
  team: myTeam,
  progress,
  settings,
  project: (x, y, z) => view.project(x, y, z),
  onStart(options) {
    if (options?.country) travel(options.country);
    if (options?.difficulty) settings.difficulty = options.difficulty;
    saveSettings();
    startIntro();
  },
  onSkip: endIntro,
  onReplay: () => startReplay(),
  onReplayDone: endReplay,
  onWorld() {
    audio.unlock();
    lesson = null;
    match = newMatch();
    if (isNew()) {
      school = { ...school, asked: true };
      saveSchool();
      view.setMode('menu'); ui.showWelcome(); setMode('welcome');
      return;
    }
    view.setMode('map');
    const next = nextCountry(progress);
    showMap(goal, { open: true, fly: landed !== next }); landed = next;
    ui.showWorld(goal); setMode('world');
  },
  onChoose: id => showMap(id),
  onRank: showRank,
  onFinal: showFinal,
  onSchool() {
    audio.unlock();
    lesson = null;
    match = newMatch();
    view.setMode('menu'); ui.showSchool(); setMode('school');
  },
  onLesson(id) { lesson = lessonOf(id)?.id ?? LESSONS[0].id; start(); },
  onTeamOpen() { audio.unlock(); view.setMode('team'); ui.showTeam(); setMode('team'); },
  onTeam(team) {
    myTeam = team;
    dress();
    saveTeam();
  },
  onTeamFocus: index => view.showPlayer(index),
  onTeamDone() { view.setMode('menu'); ui.showMenu(); setMode('menu'); },
  onSuper: () => mode === 'match' && match.command({ type: 'super' }),
  onPause: pause,
  onResume() { ui.showMatch(); setMode('match'); },
  onRestart: start,
  onQuit() { lesson = null; match = newMatch(); view.setMode('menu'); ui.showMenu(); setMode('menu'); },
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
    const events = match.drainEvents(), goalClip = recorder.step(match.state, events);
    for (const ev of events) {
      if (ev.type === 'goal') clip = null; // the button must not show an older goal
      view.event(ev);
      ui.event(ev);
      audio.event(ev);
      if (tasks) { tasks.event(ev); ui.setTasks(tasks.list); }
    }
    if (goalClip && !match.state.drill) { clip = goalClip; if (clip.why && autoReplay && match.state.phase === 'goal') startReplay(clip.why); }
    if (match.state.phase === 'halftime') { setMode('halftime'); ui.showHalftime(match.state); }
    if (match.state.phase === 'end') finish();
  }
}

// Lowers the picture quality in up to two steps when the device cannot keep up. '?quality=low' starts there.
let slow = 0;
const steps = ['low', 'medium'];
if (params.get('quality') === 'low') { steps.length = 0; view.setQuality('low'); }
function watchSpeed(dt) {
  if (!steps.length || mode !== 'match') return;
  slow = Math.max(0, slow + (dt > 1 / 40 ? dt : -dt));
  if (slow > 3) { slow = 0; view.setQuality(steps.pop()); }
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
  if (mode === 'replay') runReplay(dt);
  else advance(dt * view.timeScale());
  draw(mode === 'pause' ? 0 : dt);
  if (mode === 'match') { ui.update(match.state); audio.update(match.state); }
}
function draw(dt) {
  if (mode === 'final') celebrate();
  view.render(mode === 'replay' ? player.state : match.state, dt);
  if (mode === 'match') ui.offerReplay(!!clip, clip?.half === match.state.half && ['goal', 'kickoff'].includes(match.state.phase));
  if (mode === 'world') ui.moveMap(view.mapSpots());
  if (mode !== 'intro') return;
  const intro = view.intro();
  ui.updateIntro(intro);
  audio.intro(intro);
  if (intro.done) endIntro();
}

// The notch and the home bar of the phone cover a part of the picture. Only CSS knows how large they are.
const probe = document.body.appendChild(document.createElement('i'));
probe.style.cssText = 'position:fixed;visibility:hidden;padding:0 0 env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
function resize() { const s = getComputedStyle(probe); view.resize(window.innerWidth, window.innerHeight, parseFloat(s.paddingLeft) || 0, parseFloat(s.paddingBottom) || 0); }
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 300));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

ui.setSchool(school);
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
  get country() { return country; },
  get progress() { return progress; },
  get school() { return school; },
  view,
  command: cmd => match.command(cmd),
  manual(on) { manual = on; last = performance.now(); },
  /** Runs the game for some game seconds and draws one frame at the end. During the intro it draws every step. */
  run(seconds) {
    if (mode === 'intro') { for (let t = 0; t < seconds && mode === 'intro'; t += 0.1) draw(0.1); return; }
    for (let t = 0; t < seconds && mode === 'match'; t += STEP) advance(STEP);
    if (mode === 'replay') { for (let t = 0; t < seconds && mode === 'replay'; t += STEP) runReplay(STEP); }
    draw(STEP);
    if (mode === 'match') ui.update(match.state);
  },
};
document.documentElement.dataset.ready = '1';

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && document.querySelector('link[rel=manifest]')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
