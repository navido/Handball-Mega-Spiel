// Owns the loop and connects sim, view, ui, input and audio. See docs/architecture.md.
import { AWAY, HALF_SECONDS, HOME, STEP } from './shared/constants.js';
import { cleanTeam, dressPair, dressTeams, readyTeam, rivalTeam } from './shared/team.js';
import { COUNTRIES, cleanProgress, countryOf, isOpen, needsHelp, nextCountry, playable, recordResult, worldCup } from './shared/world.js';
import { LESSONS, PRACTICE, PRACTICE_HALF, cleanSchool, createTasks, drillStars, isNewPlayer, lessonOf, recordLesson } from './shared/school.js';
import { detectLanguage, setLanguage } from './shared/i18n.js';
import { createPlayer, createRecorder } from './shared/replay.js';
import { createToss, nextScene } from './shared/toss.js';
import { TEAMS } from './shared/teams.js';
import { arenaOf, CAREER_KEY, cleanCareers, createCareer, nextMatch, nextSeason, pairing, putCareer, recordMatch, setDifficulty } from './shared/league.js';
import { clubTeam, OWN } from './shared/clubs.js';
import { cupStatus, podiumOf } from './shared/euro.js';
import { AGAIN, CUP } from './shared/ceremony.js';
import { createMatch } from './sim/index.js';
import { createView } from './view/index.js';
import { sizeOf } from './view/kit/rules.js';
import { createUI } from './ui/index.js';
import { createInput } from './input/index.js';
import { createAudio } from './audio/index.js';
import { createDuel } from './duel.js';
import { guestMatch, hostMatch } from './net/remote.js';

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
function loadCareers() {
  try { return cleanCareers(JSON.parse(localStorage.getItem(CAREER_KEY))); } catch { return cleanCareers(null); }
}
function saveCareers() {
  try { localStorage.setItem(CAREER_KEY, JSON.stringify(careers)); } catch { /* private mode: play without saving */ }
}
function saveTeam() {
  try { localStorage.setItem(TEAM_KEY, JSON.stringify(myTeam)); } catch { /* private mode: play without saving */ }
}

let myTeam = loadTeam();
let progress = loadProgress();
let school = loadSchool();
let careers = loadCareers(); // the league career
let after = null; // where the end card of a career match leads: null = the table, 'euro' = the Eurotops, 'champion' = the ceremony
careers.slots.forEach((c, i) => { if (c) careers = putCareer(careers, i, setDifficulty(c, playable(progress, c.difficulty))); }); // "legend" can be locked
let slot = null; // 0..2 while a career runs, null = the world trip, the training or a duel
let country = nextCountry(progress); // where the next or current match takes place
let rival = null; // team of the child on the other phone
let teams = dressTeams(myTeam, countryOf(country).team);
const settings = loadSettings();
settings.difficulty = playable(progress, settings.difficulty);
setLanguage(settings.language);
const audio = createAudio();
audio.setOn(settings.sound);
const view = createView(canvas, { teams, hall: country });

let mode = 'menu'; // 'menu' | 'welcome' | 'world' | 'school' | 'team' | 'link' | 'lobby' | 'career' | 'intro' | 'toss' | 'match' | 'replay' | 'pause' | 'halftime' | 'end' | 'final' | 'rank'
let match = null;
let lesson = null; // id of the running lesson of the training, null = a normal match
let tasks = null; // of the practice match
let scorers = null; // [[7 numbers], [7 numbers]], goals of each player in the running match of the league career, the child's team first
let dueling = null; // 'host' | 'guest' while a match of two phones runs
let rest = 0; // time that is not simulated yet
let recorder = null, clip = null, player = null, back = 'match'; // goal replay: last goal, running replay, mode after it

// A lesson is always easy, no matter what the child chose for the matches.
const seed = () => Number(params.get('seed')) || (Math.random() * 2 ** 31) | 0;
const newMatch = (first = HOME) => createMatch({
  seed: seed(), first,
  teams,
  ...opponent(),
  halfSeconds: Number(params.get('half')) || (lesson ? PRACTICE_HALF : HALF_SECONDS),
});
// How strong the other team plays, and how.
function opponent() {
  if (lesson) return { difficulty: 'easy', help: true, drill: lesson === PRACTICE ? null : lesson };
  const next = slot === null ? null : nextMatch(careers.slots[slot]);
  if (next) return { difficulty: next.difficulty, level: next.level, style: next.style, help: next.help, shootout: next.knockout };
  return { difficulty: settings.difficulty, level: countryOf(country).level, style: countryOf(country).style, help: needsHelp(progress, country) };
}

function setMode(next) {
  input.setEnabled(next === 'match'); // first, so that the sim still hears that the thumb is gone
  mode = next;
  audio.pause(mode === 'pause');
}

function dress() {
  teams = slot === null ? dressTeams(myTeam, rival || countryOf(country).team) : dressPair(careerTeam(careers.slots[slot].team), careerTeam(pairing(careers.slots[slot]).opponent));
  view.setTeams(teams);
  ui.setTeams(teams);
}

function travel(id) {
  if (id !== country && isOpen(progress, id)) moveTo(id);
}
function moveTo(id) {
  const other = id !== country;
  country = id;
  dress();
  if (other) view.setHall(id);
}

function finish() {
  if (lesson) { finishLesson(); return; }
  if (slot !== null) { finishCareerMatch(); return; } // never touches the world trip
  if (dueling) { setMode('end'); ui.showEnd(match.state, { duel: dueling }); return; } // counts for nothing but the fun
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

// The league career, see docs/architecture.md. `slot` says which one runs. Everything that changes it is stored at once.
const own = () => readyTeam(myTeam);
const careerTeam = (id) => (id === OWN ? own() : clubTeam(id));
function changeCareer(next) { careers = putCareer(careers, slot, next); saveCareers(); }
// The teams and the stadium of the next match already stand behind the screens of the career, so the match starts without a wait.
// In the Eurotops the boards greet with the name of the cup, in every city.
function prepare() {
  const career = careers.slots[slot], next = nextMatch(career);
  dress();
  const arena = arenaOf(career);
  view.setStadium(arena.id, { size: sizeOf(arena.league), fill: arena.fill, hello: next?.competition === 'euro' ? 'EUROTOPS!' : null });
  match = newMatch();
  view.setMode('menu'); setMode('career');
  return { career, own: own() };
}
// The home screen
function showCareer(moved = false) { after = null; ui.career.showTable({ ...prepare(), moved }); }
function showEuro(moved = false) { after = null; ui.career.showEuro({ ...prepare(), moved }); }
function finishCareerMatch() {
  const { competition, round } = nextMatch(careers.slots[slot]), { fans } = careers.slots[slot];
  changeCareer(recordMatch(careers.slots[slot], { score: match.state.score, shootout: match.state.shootout?.score, scorers }));
  const { team, season } = careers.slots[slot], euro = competition === 'euro' ? { round, ...cupStatus(season.euro, team) } : null;
  after = !euro ? null : euro.stage === 'winner' ? 'champion' : 'euro';
  setMode('end');
  ui.showEnd(match.state, { career: true, euro, fans: { now: careers.slots[slot].fans, before: fans } });
}
// The cup that was just won stands in the trophy cabinet. The way back from there leads to the home screen.
function showCabinet() { after = null; ui.career.showCabinet(prepare()); }
// The ceremony of the Eurotops, after the final and again from the screen of the Eurotops.
function showChampion() {
  const { career, own: mine } = prepare(), [first, second, third] = podiumOf(career.season.euro).map(careerTeam);
  view.setPodium([first, dressPair(first, second)[1], dressPair(first, third)[1]], 3, 'euro');
  view.setMode('podium'); ui.career.showChampion({ career, own: mine }); setMode('final');
  party = view.calm ? 0 : CUP.lands;
  if (!view.calm) audio.event({ type: 'ceremony' });
}
function showSaves() {
  leaveCareer();
  lesson = null;
  match = newMatch();
  view.setMode('menu'); ui.career.showStart({ slots: careers.slots, own: own() }); setMode('career');
}
// Everything as it was before: the teams and the hall of the world trip.
function leaveCareer() {
  if (slot === null) return;
  slot = null;
  dress();
  view.setHall(country);
}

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
// to: 'world' | 'career', where the child wanted to go. After the answer the same button leads there. -> true when the question is on the screen
function askNew(to) {
  if (params.get('welcome') === '0' || !isNewPlayer(school, progress, careers)) return false;
  school = { ...school, asked: true };
  saveSchool();
  view.setMode('menu'); ui.showWelcome(to); setMode('welcome');
  return true;
}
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

// The flight around the stadium, then the coin toss. A tap ends the flight. '?intro=0' leaves both out, for tests.
function startIntro() {
  if (noShow) { start(); return; }
  audio.unlock();
  match = newMatch();
  view.setMode('intro');
  if (slot === null) ui.showIntro(country);
  else { const career = careers.slots[slot], { id, neutral } = arenaOf(career); ui.showIntro({ club: id, mine: id === career.team, round: nextMatch(career).round, neutral, hall: view.stadium.name }); }
  setMode('intro');
}
function endIntro() {
  if (mode !== 'intro') return;
  audio.intro(null);
  startToss();
}

// The coin decides who throws off. Before every match against the computer there is a scene, and a button ends it early.
// For tests: '?scene=0..2' chooses the scene, '?first=0|1' the team when there is none.
const noShow = params.get('intro') === '0';
const coin = () => (params.has('first') ? Number(params.get('first')) === 1 : !noShow && Math.random() < 0.5) ? AWAY : HOME;
let toss = null;
function startToss() {
  if (noShow) { start(); return; }
  audio.unlock();
  match = newMatch();
  settings.scene = params.has('scene') ? Number(params.get('scene')) % 3 || 0 : nextScene(settings.scene);
  saveSettings();
  toss = createToss({ scene: settings.scene });
  view.startToss(toss);
  ui.showToss(toss);
  setMode('toss');
}
function runToss(dt) {
  for (const part of toss.step(dt)) audio.event({ type: 'toss', part, won: toss.winner === HOME, floor: toss.scene === 1 });
  ui.updateToss(toss);
  if (toss.done) endToss();
}
function endToss() {
  if (mode !== 'toss') return;
  const seen = toss.stage === 'show', first = toss.finish();
  toss = null;
  start(first, seen);
}

// told: the child knows already who throws off
function start(first = lesson ? HOME : coin(), told = !!lesson) {
  audio.unlock();
  match = newMatch(first);
  kickoff(told);
}
function kickoff(told = false) {
  rest = 0;
  recorder = dueling ? null : createRecorder(); clip = null; // two phones cannot wait for a replay
  tasks = lesson === PRACTICE ? createTasks() : null;
  scorers = [0, 1].map(() => Array(7).fill(0));
  view.setMode('match');
  ui.startLesson(lesson);
  if (tasks) ui.setTasks(tasks.list);
  ui.showMatch();
  setMode('match');
  if (!told) ui.event({ type: 'first', team: match.state.possession });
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
  if (back === 'pause') { setMode('pause'); ui.showPause({ career: slot !== null }); } else { ui.showMatch(); setMode('match'); }
}
function runReplay(dt) {
  for (const ev of player.step(dt)) {
    view.event(ev);
    audio.event(ev.type === 'goal' ? { type: 'net' } : ev); // the fans cheer only once
  }
  if (player.done) endReplay();
}

// Two phones, see duel.js. The host runs the sim and chooses the hall, the guest sees the match mirrored (net/mirror.js).
let hall = COUNTRIES[0].id;
const duel = createDuel({
  ui: { link: o => ui.link.link(o), warn: key => ui.link.warn(key), copied: () => ui.link.copied(), get video() { return ui.link.video; } },
  getTeam: () => myTeam,
  onHello(team) { rival = rivalTeam(team, myTeam.name); if (!isOpen(progress, hall)) hall = COUNTRIES[0].id; showLobby(); },
  onLost() { endDuel(); view.setMode('menu'); setMode('link'); },
  onMessage(d) {
    const host = duel.role === 'host';
    if (d.t === 'pause') { if (mode === 'match') { setMode('pause'); ui.showPause({ duel: true }); } } else if (d.t === 'resume') resume();
    else if (host) {
      if (d.t === 'c' && dueling) match.remote(d.c, mode === 'match');
      if (d.t === 'next') nextHalf();
      if (d.t === 'again' && dueling && mode === 'end') startDuel();
    } else if (d.t === 'lobby') {
      hall = countryOf(d.hall)?.id || COUNTRIES[0].id; // a hall may be closed on this phone
      showLobby();
    } else if (d.t === 'start') {
      hall = countryOf(d.hall)?.id || COUNTRIES[0].id;
      lesson = null; moveTo(hall);
      const next = guestMatch(d.s, teams, duel);
      if (next) { dueling = 'guest'; match = next; kickoff(); }
    } else if (dueling) {
      if (d.t === 'next') { if (match.set(d.s)) { ui.showMatch(); setMode('match'); } } else match.receive(d);
    }
  },
});
function showLobby() {
  dueling = null; lesson = null;
  moveTo(hall);
  match = newMatch();
  view.setMode('menu'); setMode('lobby');
  const host = duel.role === 'host';
  ui.link.lobby({ hall, host, choice: COUNTRIES.filter(c => isOpen(progress, c.id)).length > 1 });
  if (host) duel.send({ t: 'lobby', hall });
}
function changeHall(step) {
  if (mode !== 'lobby' || duel.role !== 'host') return;
  const open = COUNTRIES.map(c => c.id).filter(id => isOpen(progress, id));
  hall = open[(open.indexOf(hall) + step + open.length) % open.length];
  showLobby();
}
function startDuel() {
  if (duel.role !== 'host' || !rival) return;
  audio.unlock();
  dueling = 'host';
  match = hostMatch(createMatch({ seed: seed(), teams, duel: true, first: coin(), halfSeconds: Number(params.get('half')) || HALF_SECONDS }), duel);
  duel.send({ t: 'start', hall, s: match.snapshot() });
  kickoff();
}
// Everything as it was before: the own world trip goes on.
function endDuel() {
  duel.close();
  const was = rival;
  dueling = null; rival = null;
  if (was) { moveTo(nextCountry(progress)); goal = country; }
  match = newMatch();
}
function resume() { if (mode === 'pause') { ui.showMatch(); setMode('match'); } }
function nextHalf() {
  if (mode !== 'halftime') return;
  if (dueling === 'guest') { duel.send({ t: 'next' }); return; } // the host answers with a picture of the new half
  match.command({ type: 'resume' });
  if (dueling) duel.send({ t: 'next', s: match.snapshot() });
  ui.showMatch(); setMode('match');
}

function pause() {
  if (mode === 'replay') { back = 'pause'; endReplay(); return; }
  if (mode !== 'match') return;
  setMode('pause');
  ui.showPause({ duel: !!dueling, career: slot !== null });
  if (dueling) duel.send({ t: 'pause' });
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
  onTossPick: side => { if (mode === 'toss') toss.choose(side); },
  onTossDone: endToss,
  onReplay: () => startReplay(),
  onReplayDone: endReplay,
  onWorld() {
    audio.unlock();
    lesson = null;
    match = newMatch();
    if (askNew('world')) return;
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
  onCareer() { audio.unlock(); if (!askNew('career')) showSaves(); },
  onCareerOpen(i) { slot = i; showCareer(); },
  onCareerNew(i) { ui.career.showPick({ slot: i, own: own(), difficulty: settings.difficulty }); },
  onCareerDelete(i) { careers = putCareer(careers, i, null); saveCareers(); showSaves(); },
  onCareerCreate(i, choice) { slot = i; changeCareer(createCareer({ ...choice, seed: seed() })); showCareer(); },
  onCareerDifficulty(d) { changeCareer(setDifficulty(careers.slots[slot], d)); },
  onCareerPlay() { startIntro(); },
  onCareerTable() { // from the end card, or out of a match that then does not count, or back from the Eurotops
    if (mode !== 'end') showCareer(); else if (after === 'champion') showChampion(); else if (after === 'euro') showEuro(true); else showCareer(true);
  },
  onCareerChampion: showChampion,
  onCareerChampionDone: showCabinet,
  onCareerEnd() { ui.career.showSeason({ career: careers.slots[slot], own: own() }); },
  onCareerNext(choice) { changeCareer(nextSeason(careers.slots[slot], choice)); showCareer(); },
  onLesson(id) { lesson = lessonOf(id)?.id ?? LESSONS[0].id; start(); },
  onTeamOpen() { audio.unlock(); view.setMode('team'); ui.showTeam(); setMode('team'); },
  onTeam(team) {
    myTeam = team;
    dress();
    saveTeam();
  },
  onTeamFocus: index => view.showPlayer(index),
  onTeamDone() { view.setMode('menu'); ui.showMenu(); setMode('menu'); },
  onPause: pause,
  onResume() { resume(); if (dueling) duel.send({ t: 'resume' }); },
  onRestart() { if (dueling === 'host') startDuel(); else if (dueling) duel.send({ t: 'again' }); else if (lesson) start(); else startToss(); },
  onQuit() { leaveCareer(); lesson = null; endDuel(); view.setMode('menu'); ui.showMenu(); setMode('menu'); },
  onHalftimeDone: nextHalf,
  onLink() { audio.unlock(); lesson = null; view.setMode('menu'); setMode('link'); duel.open(); },
  on: {
    host: () => duel.host(), join: () => duel.join(), answer: () => duel.answer(), copy: () => duel.copy(), take: code => duel.take(code),
    lobby: () => { if (duel.role === 'host') showLobby(); }, kick: () => { if (mode === 'lobby') startDuel(); },
    hallBefore: () => changeHall(-1), hallAfter: () => changeHall(1),
  },
  onSettings(changed) {
    Object.assign(settings, changed, { scene: settings.scene }); // the ui does not know the last scene of the coin toss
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
  if (dueling === 'guest') { match.step(seconds); happen(); return; } // pictures of the host, already with its slow motion
  rest += seconds * (match.state.slowmo || 1);
  while (rest >= STEP && mode === 'match') {
    rest -= STEP;
    match.step(STEP);
    happen();
  }
  if (dueling && mode === 'match') match.tick(seconds);
}
// After every step: tells everybody what has happened.
function happen() {
  const events = match.drainEvents(), goalClip = recorder?.step(match.state, match.state.shootout ? [] : events); // no replay of a shoot-out: the next throw comes at once
  for (const ev of events) {
    if (ev.type === 'goal' && !ev.shootout) { clip = null; scorers[ev.team][ev.player % 7]++; } // the button must not show an older goal
    view.event(ev);
    ui.event(ev);
    audio.event(ev);
    if (tasks) { tasks.event(ev); ui.setTasks(tasks.list); }
  }
  if (goalClip && !match.state.drill) { clip = goalClip; if (clip.why && autoReplay && match.state.phase === 'goal') startReplay(clip.why); }
  if (match.state.phase === 'halftime') { setMode('halftime'); ui.showHalftime(match.state); }
  if (match.state.phase === 'end') finish();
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
  else advance(dueling ? Math.min(0.25, real) : dt * view.timeScale()); // two phones keep the same time
  draw(mode === 'pause' ? 0 : dt);
  if (mode === 'match') { ui.update(match.state); audio.update(match.state); }
}
function draw(dt) {
  if (mode === 'final') celebrate();
  if (mode === 'toss') runToss(dt);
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
if (location.hash.length > 10) { // the camera app has opened the link of an invitation
  const given = location.hash.slice(1);
  history.replaceState(null, '', location.pathname + location.search);
  setMode('link'); duel.join(given);
}
requestAnimationFrame(t => { last = t; frame(t); });

// For tests and for looking into a running game from the console.
window.__game = {
  get state() { return match.state; },
  get mode() { return mode; },
  get teams() { return teams; },
  get country() { return country; },
  get progress() { return progress; },
  get school() { return school; },
  get careers() { return careers; },
  get career() { return slot === null ? null : careers.slots[slot]; }, // the running one
  get ready() { return ui.ready; },
  get toss() { return toss; },
  get duel() { return { role: duel.role, code: duel.code, running: dueling, hall }; },
  view,
  command: cmd => match.command(cmd),
  manual(on) { manual = on; last = performance.now(); },
  /** Runs the game for some game seconds and draws one frame at the end. During the intro and the coin toss it draws every step. */
  run(seconds) {
    if (mode === 'intro' || mode === 'toss') { const now = mode; for (let t = 0; t < seconds - 1e-6 && mode === now; t += 0.1) draw(0.1); return; }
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
