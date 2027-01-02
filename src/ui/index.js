// Menu, HUD, messages, hints and result screens. Plain DOM. See docs/architecture.md, "UI".
//
// Additions to the contract, both optional:
//   createUI(root, { project })  view.project, so that the hint finger points at real players
//   ui.hint(kind, ok)            from createInput's onHint
import { t, setLanguage, getLanguage } from '../shared/i18n.js';
import { CSS } from './css.js';
import { ICONS, rewardIcon } from './icons.js';
import { turnOf, chooseHint, resultOf, clockText, isClockCalm, countUp, messageFor } from './logic.js';
import { createHints } from './hints.js';
import { createTossUi, tossHtml } from './toss.js';
import { createWorld, worldHtml } from './world.js';
import { createRank, rankHtml } from './rank.js';
import { starRow, starText } from './stars.js';
import { createSchool, schoolHtml } from './school.js';
import { createLinkUi, linkHtml } from './link.js';
import { createShootoutUi, shootoutHtml } from './shootout.js';
import { careerHtml, createCareerUi } from './career/index.js';
import { createTeamEditor, teamHtml } from './team.js';
import { cityOf } from './career/parts.js';
import { OWN } from '../shared/clubs.js';
import { ROUNDS } from '../shared/euro.js';
import { introStage } from '../shared/intro.js';
import { decider } from '../shared/shootout.js';
import { VERSION } from '../shared/version.js';
import { cleanProgress, isLegendOpen, METALS, STARS } from '../shared/world.js';
import { crestSvg } from '../shared/crest.js';
import { inkOn } from '../shared/color.js';

export function createUI(root, options) {
  const { onTeamOpen, onTeam, onTeamFocus, onTeamDone, onStart, onPause, onResume, onRestart, onQuit, onHalftimeDone, onSettings, onWorld, onSkip, onTossPick, onTossDone, onReplay, onReplayDone, onRank, onFinal, onChoose, onSchool, onLesson, onLink, onCareer, on = {}, project } = options;
  let teams = options.teams, progress = options.progress || cleanProgress(null);
  const doc = root.ownerDocument, win = doc.defaultView;
  const settings = { sound: true, difficulty: 'easy', language: getLanguage(), ...options.settings };
  if (!settings.language) settings.language = getLanguage();

  if (!doc.getElementById('hms-css')) {
    const style = doc.createElement('style');
    style.id = 'hms-css'; style.textContent = CSS;
    doc.head.appendChild(style);
  }

  // data-t: text key, data-l: aria-label key. applyTexts() fills them in the current language.
  const btn = (act, cls, icon, key, labelOnly) =>
    `<button type="button" class="${cls}" data-act="${act}" ${labelOnly ? `data-l="${key}"` : ''}>${ICONS[icon]}${labelOnly ? '' : `<span data-t="${key}"></span>`}</button>`;
  // Team names are typed by children: applyTeams() fills them in as text, never as HTML.
  const crest = (i) => `<span class="cr" data-crest="${i}"></span>`;
  const result = `<div class="hms-res" role="img"><div class="tm" data-kit="0">${crest(0)}<span data-short="0"></span></div><b data-r="score"></b><div class="tm" data-kit="1"><span data-short="1"></span>${crest(1)}</div></div>`;

  const difficulty = `<div class="hms-seg hms-diff" role="radiogroup" data-l="menu.difficulty">${Object.entries(STARS).map(([d, n]) =>
    `<button type="button" role="radio" data-act="difficulty" data-v="${d}"><span class="st">${starRow(n)}</span><span data-t="difficulty.${d}"></span></button>`).join('')}</div>`;

  const ui = doc.createElement('div');
  ui.className = 'hms';
  ui.dataset.ui = '';
  ui.innerHTML = `
<div class="hms-hud" data-screen="match" hidden>
  <div class="hms-glow"></div>
  <div class="hms-hint" aria-hidden="true" hidden><div class="hms-spot"><div class="ring"></div><div class="trail"></div><div class="hand">${ICONS.hand}</div></div><p></p></div>
  <div class="hms-turn" hidden></div>
  <div class="hms-bar" role="img"><div class="tm" data-kit="0" data-short="0"></div><div class="sc" data-r="s0">0</div>
    <div class="ck"><b data-r="clock">0:00</b><small data-r="half"></small></div>
    <div class="sc" data-r="s1">0</div><div class="tm" data-kit="1" data-short="1"></div></div>
  ${btn('pause', 'hms-pause', 'pause', 'hud.pause', true)}
  ${shootoutHtml}
  <div class="hms-task" role="img" hidden></div><div class="hms-tasks" hidden></div>
  <div class="hms-out h" data-kit="0"></div><div class="hms-out a" data-kit="1"></div>
  <div class="hms-msg" hidden><b class="ink"></b><span class="ink"></span></div>
  <button type="button" class="hms-watch" data-act="replay" hidden>${ICONS.again}<span data-t="replay.watch"></span></button>
</div>
<div class="hms-screen hms-replay" data-screen="replay" hidden>
  <div class="hms-live-tv ink"><i></i><span data-t="replay.title"></span></div>
  <div class="hms-lower"><div class="tm" data-r="kit"><b data-r="nr"></b><b data-r="name"></b></div><span class="why ink" data-r="why"></span></div>
  <button type="button" class="hms-skip" data-act="replayDone"><span>${ICONS.play}<span data-t="replay.skip"></span></span></button>
</div>
<div class="hms-screen hms-menu" data-screen="menu" hidden>
  <h1 class="hms-title ink"><span data-t="title.a"></span><span data-t="title.b"></span></h1>
  <div class="hms-versus ink">${crest(0)}<span data-name="0"></span><i>–</i>${crest(1)}<span data-name="1"></span></div>
  <div class="hms-modes"><div class="hms-row">${btn('world', 'go', 'play', 'menu.play')}${btn('career', 'hms-mine', 'table', 'career.menu')}</div>
  <div class="hms-row"><button type="button" class="hms-mine" data-act="team">${crest(0)}<span data-t="menu.team"></span></button>${btn('school', 'hms-mine', 'school', 'menu.school')}${btn('link', 'hms-mine', 'duel', 'menu.duel')}</div></div>
  <small class="hms-version ink">v${VERSION}</small>
  <div class="hms-corner"><button type="button" class="round" data-act="sound"></button>
    <div class="hms-seg" role="radiogroup" data-l="language.label">${['de', 'en'].map((l) =>
    `<button type="button" role="radio" data-act="language" data-v="${l}" aria-label="${l === 'de' ? 'Deutsch' : 'English'}">${l.toUpperCase()}</button>`).join('')}</div></div>
</div>
${worldHtml(difficulty)}
${rankHtml}
${schoolHtml(result)}
${teamHtml}
${linkHtml(btn, crest)}
${careerHtml}
<div class="hms-screen hms-intro" data-screen="intro" hidden>
  <div class="hms-wipe"><i data-kit="0"></i><i data-kit="1"></i></div>
  <div class="hms-live-tv ink" aria-hidden="true"><i></i>LIVE</div>
  <div class="hms-lower place" data-card="place" hidden><b data-r="hall"></b><span data-r="land"></span></div>
  <div class="hms-lower" data-card="teams" hidden><div class="tm" data-kit="0">${crest(0)}<b data-name="0"></b></div><i>–</i><div class="tm" data-kit="1"><b data-name="1"></b>${crest(1)}</div></div>
  <button type="button" class="hms-skip" data-act="skip"><span>${ICONS.play}<span data-t="intro.skip"></span></span></button>
</div>
${tossHtml(crest)}
<div class="hms-screen hms-over" data-screen="pause" role="dialog" aria-modal="true" data-l="pause.title" hidden><div class="hms-card">
  <h2 data-t="pause.title"></h2>${btn('resume', 'go', 'play', 'pause.resume')}
  <button type="button" class="side" data-act="replay" hidden>${ICONS.again}<span data-t="replay.watch"></span></button>
  <div class="hms-row">${btn('restart', 'side', 'again', 'pause.restart')}${btn('quit', 'side', 'home', 'common.menu')}${btn('table', 'side', 'back', 'career.leave')}<button type="button" class="side round" data-act="sound"></button></div>
</div></div>
<div class="hms-screen hms-over" data-screen="halftime" role="dialog" aria-modal="true" data-l="half.title" hidden><div class="hms-card">
  <h2 data-t="half.title"></h2>${result}<p data-r="text"></p>${btn('halftime', 'go', 'play', 'half.next')}
</div></div>
<div class="hms-screen hms-over" data-screen="end" role="dialog" aria-modal="true" hidden><div class="hms-card">
  <div class="hms-stars" role="img" data-r="stars"></div><h2 data-r="title"></h2>${result}<p class="hms-pens" data-r="pens"></p>
  <div class="hms-stats" data-r="stats"></div><div class="hms-prize" data-r="prize"></div><p data-r="text"></p>
  <div class="hms-row">${btn('final', 'go', 'cup', 'cup.get')}${btn('world', 'go', 'globe', 'end.next')}${btn('restart', 'go', 'again', 'end.again')}${btn('world', 'side', 'globe', 'end.map')}${btn('lobby', 'side', 'globe', 'lobby.change')}${btn('quit', 'side', 'home', 'common.menu')}${btn('table', 'go', 'table', 'career.toTable')}</div>
</div></div>
<div class="hms-rotate" role="alert">${ICONS.phone}<span data-t="rotate.text"></span></div>
<div class="hms-live" aria-live="polite"></div>`;
  root.appendChild(ui);

  const $ = (sel, from = ui) => from.querySelector(sel);
  const screens = Object.fromEntries([...ui.querySelectorAll('[data-screen]')].map((n) => [n.dataset.screen, n]));
  const ref = (screen, name) => $(`[data-r="${name}"]`, screens[screen]);
  const hud = {
    bar: $('.hms-bar'), s0: ref('match', 's0'), s1: ref('match', 's1'), clock: ref('match', 'clock'), half: ref('match', 'half'),
    ck: $('.hms-bar .ck'), turn: $('.hms-turn'), glow: $('.hms-glow'), out: [$('.hms-out.h'), $('.hms-out.a')], msg: $('.hms-msg'), live: $('.hms-live'),
  };
  const coin = createTossUi(screens.toss, hud.live);
  const wipeBand = $('.hms-wipe');
  const editor = createTeamEditor(screens.team, {
    team: options.team, onFocus: (i) => onTeamFocus?.(i),
    onChange: (team) => onTeam?.(team),
  });
  const world = createWorld(screens.world, (id) => onChoose?.(id)), rank = createRank(screens.final, screens.rank);
  const school = createSchool(ui, { task: $('.hms-task'), tasks: $('.hms-hud .hms-tasks') });
  const link = createLinkUi(screens, show, (text) => on.take?.(text));
  const career = createCareerUi(screens, show, (name, ...values) => options[name]?.(...values));
  const shootout = createShootoutUi($('.hms-shootout'));
  const hints = createHints($('.hms-hint'), { project, win });
  let screen = null, shown = {}, lastState = null, message = null, messageTimer = 0, later = 0, shownAt = -Infinity, guard = 0; // guard: ms after shownAt in which no tap counts

  // Runs fn only when the value for this key changed.
  function changed(key, value, fn) { if (shown[key] !== value) { shown[key] = value; fn(value); } }

  function applyTeams() {
    teams.forEach((team, i) => {
      const c = team.colors.shirt;
      for (const n of ui.querySelectorAll(`[data-short="${i}"]`)) n.textContent = team.short;
      for (const n of ui.querySelectorAll(`[data-name="${i}"]`)) n.textContent = team.name;
      for (const n of ui.querySelectorAll(`[data-crest="${i}"]`)) n.innerHTML = crestSvg(team.crest);
      for (const n of ui.querySelectorAll(`[data-kit="${i}"]`)) { n.style.setProperty('--c', c); n.style.setProperty('--ink', inkOn(c)); }
    });
    rank.setHome(teams[0]);
    ui.style.setProperty('--home', teams[0].colors.shirt);
    ui.style.setProperty('--homeInk', inkOn(teams[0].colors.shirt));
    shown = {};
  }

  function applyTexts() {
    doc.documentElement.lang = getLanguage();
    for (const n of ui.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
    for (const n of ui.querySelectorAll('[data-l]')) n.setAttribute('aria-label', t(n.dataset.l));
    applySettings();
    editor.render(); link.render(); world.render(); rank.render(); school.render(); career.render();
    shown = {}; shootout.clear();
    message = null; hud.msg.hidden = true;
    hints.refresh();
    if (lastState) {
      if (screen === 'match') api.update(lastState);
      if (screen === 'halftime') fillHalftime(lastState);
      if (screen === 'end') fillEnd(lastState);
    }
  }
  function applySettings() {
    for (const b of ui.querySelectorAll('[data-act="sound"]')) {
      b.innerHTML = settings.sound ? ICONS.sound : ICONS.mute;
      b.setAttribute('aria-label', t(settings.sound ? 'sound.on' : 'sound.off'));
      b.setAttribute('aria-pressed', String(settings.sound));
    }
    for (const [act, value] of [['difficulty', settings.difficulty], ['language', getLanguage()]]) {
      for (const b of ui.querySelectorAll(`[data-act="${act}"]`)) {
        b.setAttribute('aria-checked', String(b.dataset.v === value));
        b.tabIndex = b.dataset.v === value ? 0 : -1;
      }
    }
    for (const b of ui.querySelectorAll('[data-v="legend"]')) b.hidden = !isLegendOpen(progress);
    world.setDifficulty(settings.difficulty);
  }

  function show(name) {
    screen = name;
    // the match HUD stays visible behind the pause card
    for (const [k, n] of Object.entries(screens)) n.hidden = !(k === name || (k === 'match' && name === 'pause'));
    screens.match.inert = name !== 'match';
    if (name !== 'match') { hints.hide(); clearMessage(); clearTimeout(later); hud.glow.classList.remove('on'); hud.turn.hidden = true; shown.turn = undefined; }
    // A child who still swipes when a card appears must not press a button by accident.
    shownAt = performance.now();
    guard = name === 'match' ? 0 : name === 'menu' || name === 'team' || name === 'world' || name === 'rank' || name === 'school' || name === 'link' || name.startsWith('career') ? 150 : 500;
    if (name !== 'match') [...screens[name].querySelectorAll('.go,.hms-skip')].find((b) => !b.hidden && !b.disabled)?.focus({ preventScroll: true });
    else if (ui.contains(doc.activeElement)) doc.activeElement.blur();
  }

  function clearMessage() { clearTimeout(messageTimer); message = null; hud.msg.hidden = true; }
  function showMessage(m) {
    const now = Date.now();
    if (message && m.prio < message.prio && now < message.until) return;
    clearTimeout(messageTimer);
    message = { prio: m.prio, until: now + m.ms };
    const [b, sub] = hud.msg.children;
    b.textContent = t(m.key, m.vars);
    sub.textContent = m.sub ? t(m.sub, m.vars) : '';
    hud.live.textContent = `${b.textContent} ${sub.textContent}`;
    hud.msg.className = `hms-msg ${m.kind}`;
    hud.msg.hidden = false;
    void hud.msg.offsetWidth; // restart the animation
    hud.msg.classList.add('pop');
    messageTimer = setTimeout(clearMessage, m.ms);
  }

  const scoreText = (s) => `${s[0]} : ${s[1]}`;
  // The score of a card. Screen readers get the right one at once, the numbers count up to it in 0.7 seconds.
  let counting = 0;
  const calm = win.matchMedia('(prefers-reduced-motion: reduce)');
  function fillScore(name, score, count) {
    const b = ref(name, 'score'), goal = [...score], start = Date.now();
    clearInterval(counting);
    b.parentNode.setAttribute('aria-label', t('hud.score', { home: teams[0].name, a: goal[0], away: teams[1].name, b: goal[1] }));
    const step = () => {
      const q = (Date.now() - start) / 700;
      b.textContent = scoreText(countUp(goal, q));
      if (q >= 1) { clearInterval(counting); b.classList.add('done'); }
    };
    b.classList.remove('done');
    if (!count || calm.matches || goal[0] + goal[1] === 0) { b.textContent = scoreText(goal); return; }
    step(); counting = setInterval(step, 40);
  }
  function fillHalftime(state, count) {
    fillScore('halftime', state.score, count);
    ref('halftime', 'text').textContent = t({ win: 'half.lead', draw: 'half.draw', loss: 'half.behind' }[resultOf(state.score)]);
  }
  // trip: { stars, next, rewards, finished, cup } from recordResult(). After a duel: { duel: 'host' | 'guest' }. In the league career: { career: true },
  // after a match of the Eurotops with euro: { round: 1..6, stage, alive }, see cupStatus() in shared/euro.js
  let trip = {};
  function euroText(euro) {
    if (!euro || euro.round < 3) return null; // the first two group matches bring points like in the league
    if (euro.stage === 'winner') return t('career.end.cup');
    return euro.alive ? t('career.end.next', { round: t(`career.round.${ROUNDS.indexOf(euro.stage) + 1}`) }) : t('career.end.out');
  }
  function fillEnd(state, count) {
    const r = resultOf(decider(state)), n = trip.stars || 0, mine = state.stats?.[0] || {};
    const [cup, onward, again, map, hall, menu, table] = screens.end.querySelectorAll('.hms-row button');
    cup.hidden = !trip.cup; onward.hidden = !trip.next; map.hidden = !!trip.next || !!trip.cup || !!trip.duel || !!trip.career;
    hall.hidden = trip.duel !== 'host';
    again.hidden = menu.hidden = !!trip.cup || !!trip.career; // a new World Cup: the ceremony comes first. A career goes on with the table
    table.hidden = !trip.career;
    const way = table.querySelector('span'); way.dataset.t = !trip.euro ? 'career.toTable' : trip.euro.stage === 'winner' ? 'career.toCup' : 'career.toEuro'; way.textContent = t(way.dataset.t);
    table.firstElementChild.outerHTML = trip.euro ? ICONS.euro : ICONS.table;
    again.className = trip.next ? 'side' : 'go';
    ref('end', 'stars').hidden = !n; // a defeat shows no empty stars
    ref('end', 'stars').innerHTML = starRow(n);
    ref('end', 'stars').setAttribute('aria-label', starText(n));
    ref('end', 'title').textContent = t(`end.${r}`);
    screens.end.setAttribute('aria-label', t(`end.${r}`));
    const pens = state.shootout?.score; // a draw, and the shoot-out that has decided it
    ref('end', 'pens').hidden = !pens; ref('end', 'pens').textContent = pens ? t('career.pens', { a: pens[0], b: pens[1] }) : '';
    ref('end', 'text').textContent = trip.career ? euroText(trip.euro) || t(`career.end.${r}`) : trip.finished ? t('end.finished') : trip.cup ? t('end.cup', { cup: t('cup.name', { metal: t(`metal.${METALS[trip.cup - 1]}`) }) }) : trip.next ? t('end.opened', { land: t(`country.${trip.next}`) }) : t(`end.${r}Sub`);
    const won = trip.rewards ? [...trip.rewards.symbols, ...trip.rewards.patterns] : [];
    ref('end', 'prize').innerHTML = won.length ? `<span></span>${won.map(rewardIcon).join('')}` : '';
    if (won.length) ref('end', 'prize').firstChild.textContent = t('end.prize');
    fillScore('end', state.score, count);
    screens.end.classList.toggle('cup', n > 0); // room for the cup of view.trophy()
    ref('end', 'stats').hidden = won.length > 0; // the prize matters more
    ref('end', 'stats').innerHTML = [['save', 'saves'], ['ball', 'steals']]
      .filter(([, k]) => mine[k] > 0) // a zero would only discourage
      .map(([icon, k]) => `<div>${ICONS[icon]}<b>${Number(mine[k])}</b>${t(`stat.${k}`)}</div>`).join('')
      // in the career: who has won has more fans. A defeat does not show that a few stay away
      + (trip.fans?.now > trip.fans?.before ? `<div class="fans">${ICONS.fans}<b>${t('career.percent', { n: Math.round(trip.fans.now * 100) })}</b>${t(trip.fans.now === 1 ? 'career.fansFull' : 'career.fansUp')}</div>` : '');
  }

  function updateOut(state, team) {
    const out = state.players.filter((p) => p.team === team && p.out > 0);
    changed(`out${team}`, out.map((p) => `${p.id}:${Math.ceil(p.out)}`).join(), () => {
      hud.out[team].replaceChildren(...out.map((p) => {
        const d = doc.createElement('div'), s = Math.ceil(p.out);
        d.setAttribute('role', 'img');
        d.setAttribute('aria-label', t('hud.out', { name: teams[team].players[p.id % 7].name, s }));
        d.innerHTML = `<b>${Number(p.nr)}</b><u></u><span>${s}</span>`;
        d.children[1].textContent = teams[team].players[p.id % 7].name;
        return d;
      }));
    });
  }

  const set = (patch) => { Object.assign(settings, patch); applySettings(); onSettings?.({ ...settings }); };
  const actions = {
    world: () => onWorld?.(),
    link: () => onLink?.(),
    career: () => onCareer?.(),
    table: () => options.onCareerTable?.(),
    ...Object.fromEntries(['host', 'join', 'answer', 'copy', 'lobby', 'kick', 'hallBefore', 'hallAfter'].map((k) => [k, () => on[k]?.()])),
    rank: () => onRank?.(),
    final: () => onFinal?.(),
    school: () => onSchool?.(),
    lesson: (v) => onLesson?.(v || school.next),
    skip: () => onSkip?.(),
    side: (v) => onTossPick?.(Number(v)),
    tossDone: () => onTossDone?.(),
    replay: () => onReplay?.(),
    replayDone: () => onReplayDone?.(),
    play: () => onStart?.({ country: world.chosen, difficulty: settings.difficulty }),
    team: () => onTeamOpen?.(),
    teamDone: () => onTeamDone?.(),
    pause: () => onPause?.(),
    resume: () => onResume?.(),
    restart: () => onRestart?.(),
    quit: () => onQuit?.(),
    halftime: () => onHalftimeDone?.(),
    sound: () => set({ sound: !settings.sound }),
    difficulty: (v) => set({ difficulty: v }),
    language: (v) => { api.setLanguage(v); set({ language: v }); },
  };
  // One press = one action, also for a double tap on a button that opens another screen. The time of the tap decides, not a
  // timer: on a slow device a timer comes late, and then a good tap would be lost.
  ui.addEventListener('click', (e) => {
    if (e.detail > 0 && e.timeStamp - shownAt < guard && e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  ui.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    actions[b.dataset.act](b.dataset.v);
  });
  ui.addEventListener('keydown', (e) => { // arrow keys inside a radio group
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const b = e.target.closest?.('[role=radio]');
    if (!step || !b) return;
    e.preventDefault();
    const all = [...b.parentNode.children].filter((n) => !n.hidden), next = all[(all.indexOf(b) + step + all.length) % all.length];
    next.focus(); next.click();
  });
  ui.addEventListener('contextmenu', (e) => e.preventDefault());

  // Turning the phone upright covers the field, so the match has to stop.
  const upright = win.matchMedia('(orientation:portrait) and (max-width:600px)');
  const onUpright = () => { if (upright.matches && screen === 'match') onPause?.(); };
  if (upright.addEventListener) upright.addEventListener('change', onUpright); else upright.addListener?.(onUpright);

  const api = {
    get ready() { return performance.now() - shownAt >= guard; }, // taps count again after a new screen
    showMenu() { lastState = null; school.aim('world'); show('menu'); },
    showTeam() { editor.open(); show('team'); },
    showWelcome(to) { school.aim(to); show('welcome'); }, // to: 'world' | 'career', where the child wanted to go
    showSchool() { lastState = null; show('school'); },
    // Before showMatch(): the match is a lesson, or null = a normal match.
    startLesson(id) {
      const lesson = school.start(id);
      hud.bar.hidden = !!lesson && lesson.hints !== null;
      screens.match.classList.toggle('drill', hud.bar.hidden);
      hints.coach(lesson?.hints ?? null);
    },
    // result: recordLesson() with { id, tasks }
    showLesson(state, result) { lastState = state; school.show(result); fillScore('lesson', state.score, true); show('lesson'); },
    setTasks(list) { school.tasks(list); },
    setSchool(next) { school.set(next); },
    showMatch() { show('match'); if (upright.matches) onUpright(); },
    // place: a country of the world trip, or { club: id of the home team, mine: it is the child's } in the league career,
    // hall: the name of the stadium. In the Eurotops also round: 1..6 and neutral: the final, where nobody is at home
    showIntro(place) {
      const { club, mine, round, neutral, hall } = place;
      const what = round ? `${t('career.cup')}: ${t(`career.round.${round}`)}` : t(mine ? 'career.home' : 'career.away');
      const city = club && club !== OWN && !hall.includes(cityOf(club)) ? cityOf(club) : ''; // "Arena Kiel" says it already, and the own team has none
      ref('intro', 'hall').textContent = club ? hall : t(`hall.${place}`);
      ref('intro', 'land').textContent = !club ? t(`country.${place}`) : neutral ? [t('career.cup'), t('career.finalIn', { city: cityOf(club) })].join(': ') : [city, what].filter(Boolean).join(' · ');
      shown.card = undefined; lastState = null; show('intro');
    },
    // every frame of the flight, with view.intro()
    updateIntro({ t: time, open }) {
      const { card, wipe } = introStage(time, open);
      changed('card', card, () => { for (const n of screens.intro.querySelectorAll('[data-card]')) n.hidden = n.dataset.card !== card; });
      wipeBand.hidden = wipe === null;
      if (wipe !== null) wipeBand.style.transform = `translateX(${wipe * 125}%) skewX(-14deg)`;
    },
    showToss(toss) { lastState = null; show('toss'); coin.update(toss, teams); },
    updateToss(toss) { coin.update(toss, teams); }, // every frame of the coin toss
    // duel: two phones. Nobody restarts a match that the other child is winning. career: the way out leads to the table, not to the menu
    showPause({ duel = false, career: league = false } = {}) {
      for (const [act, off] of [['restart', duel], ['quit', league], ['table', !league]]) screens.pause.querySelector(`[data-act=${act}]`).hidden = off;
      show('pause');
    },
    link, // the screens that connect two phones, see link.js
    career, // the screens of the league career, see career/index.js
    // The button for the last goal. now: also on the court, right after the goal. The pause card has it as long as there is a goal.
    offerReplay(any, now) {
      changed('watch', now, () => { screens.match.querySelector('[data-act=replay]').hidden = !now; });
      changed('watchPause', any, () => { screens.pause.querySelector('[data-act=replay]').hidden = !any; });
    },
    showReplay({ team, player, why }) {
      const p = teams[team].players[player % 7], kit = ref('replay', 'kit'), c = teams[team].colors.shirt;
      kit.style.setProperty('--c', c); kit.style.setProperty('--ink', inkOn(c));
      ref('replay', 'nr').textContent = p.nr; ref('replay', 'name').textContent = p.name;
      ref('replay', 'why').textContent = why ? t(`replay.${why}`) : '';
      show('replay');
    },
    showHalftime(state) { lastState = state; fillHalftime(state, true); show('halftime'); },
    showWorld(id) { world.set(progress, id); show('world'); },
    moveMap(spots) { world.move(spots); },
    showRank() { rank.open(); show('rank'); },
    showFinal() { rank.celebrate(!!trip.finished); trip = {}; show('final'); },
    showEnd(state, result = {}) { trip = result; lastState = state; fillEnd(state, true); show('end'); },

    update(state) {
      lastState = state;
      if (screen !== 'match' && screen !== 'pause') return;
      const clock = clockText(state.clock);
      changed('s0', state.score[0], (v) => { hud.s0.textContent = v; });
      changed('s1', state.score[1], (v) => { hud.s1.textContent = v; });
      changed('clock', clock, (v) => { hud.clock.textContent = v; });
      changed('calm', isClockCalm(state), (v) => hud.ck.classList.toggle('calm', v));
      changed('late', state.clock <= 10, (v) => hud.ck.classList.toggle('late', v));
      changed('half', state.half, (n) => { hud.half.textContent = t('hud.halfShort', { n }); });
      changed('label', scoreText(state.score) + state.half, () => hud.bar.setAttribute('aria-label',
        `${t('hud.score', { home: teams[0].name, a: state.score[0], away: teams[1].name, b: state.score[1] })}. ${t('hud.half', { n: state.half })}`));
      changed('shootout', !!state.shootout, (v) => screens.match.classList.toggle('shootout', v));
      school.update(state); shootout.update(state);
      updateOut(state, 0); updateOut(state, 1);
      if (screen !== 'match') return;
      const turn = turnOf(state);
      changed('turn', turn, () => {
        hud.turn.hidden = !turn;
        hud.glow.classList.toggle('on', turn === 'save');
        if (!turn) return;
        hud.turn.className = `hms-turn ${turn}`;
        hud.turn.innerHTML = `${ICONS[{ throw: 'ball', ready: 'save' }[turn] || turn]}<span>${t(`turn.${turn}`)}</span>`;
      });
      hints.update(state, chooseHint);
    },

    event(ev) {
      hints.event(ev);
      if (ev.type === 'drill' && !ev.good && school.running?.hints) hints.coach(school.running.hints); // show it again
      if (screen !== 'match') return;
      const m = messageFor(ev, teams);
      if (ev.type === 'sudden') later = setTimeout(() => { if (screen === 'match') showMessage(m); }, 800); // first the joy about the goal
      else if (m) showMessage(m);
    },
    hint(kind, ok = true) { hints.done(kind, ok); },
    setProgress(next) { progress = next; applySettings(); world.set(next); rank.set(next); editor.setProgress(next); },
    setTeams(next) { teams = next; applyTeams(); },
    setLanguage(lang) { setLanguage(lang); settings.language = getLanguage(); applyTexts(); },
  };

  applyTeams();
  api.setProgress(progress);
  api.setLanguage(settings.language);
  return api;
}
