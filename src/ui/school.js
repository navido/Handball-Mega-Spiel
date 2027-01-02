// The training: overview of the lessons, the welcome card, the result card, and what a lesson shows during the play.
import { t } from '../shared/i18n.js';
import { LESSONS, MAX_SCHOOL_STARS, PRACTICE, cleanSchool, lessonOf, nextLesson, schoolStars } from '../shared/school.js';
import { ICONS } from './icons.js';
import { tipOf } from './logic.js';

const ICON = { move: 'run', pass: 'pass', shoot: 'ball', defend: 'defend', save: 'save', seven: 'seven', match: 'whistle' };
const stars = (n) => [1, 2, 3].map((i) => ICONS.star.replace('<svg', `<svg class="${i <= n ? 'on' : ''}"`)).join('');

export const schoolHtml = (result) => `<div class="hms-screen hms-school" data-screen="school" role="dialog" data-l="school.title" hidden>
  <header><button type="button" class="round" data-act="quit" data-l="common.menu">${ICONS.home}</button><h2 class="ink" data-t="school.title"></h2><div class="sum">${ICONS.star}<b></b></div></header>
  <div class="list">${LESSONS.map(({ id }) => `<button type="button" data-act="lesson" data-v="${id}">${ICONS[ICON[id]]}<b data-t="school.${id}"></b><span class="st"></span></button>`).join('')}
    <button type="button" class="go" data-act="lesson">${ICONS.play}<span data-t="school.go"></span></button></div>
</div>
<div class="hms-screen hms-over" data-screen="welcome" role="dialog" aria-modal="true" data-l="welcome.title" hidden><div class="hms-card">
  <h2 data-t="welcome.title"></h2><div class="hms-road" aria-hidden="true">${LESSONS.map(({ id }) => ICONS[ICON[id]]).join('')}</div><p data-t="welcome.text"></p>
  <div class="hms-row"><button type="button" class="go" data-act="school">${ICONS.play}<span data-t="welcome.go"></span></button>${['world', 'career'].map((to) => `<button type="button" class="side" data-act="${to}"><span data-t="welcome.skip"></span></button>`).join('')}</div>
</div></div>
<div class="hms-screen hms-over" data-screen="lesson" role="dialog" aria-modal="true" data-l="school.done" hidden><div class="hms-card">
  <div class="hms-stars" role="img" data-r="stars"></div><h2 data-r="title"></h2><div data-r="result">${result}</div><div class="hms-tasks" data-r="tasks"></div><p data-r="text"></p>
  <div class="hms-row"><button type="button" class="go" data-act="lesson" data-r="next">${ICONS.play}<span></span></button><button type="button" class="go" data-act="world" data-r="world">${ICONS.globe}<span data-t="school.world"></span></button><button type="button" class="go" data-act="career" data-r="career">${ICONS.table}<span data-t="school.career"></span></button>
    <button type="button" class="side" data-act="restart">${ICONS.again}<span data-t="end.again"></span></button><button type="button" class="side round" data-act="school" data-l="school.all">${ICONS.school}</button></div>
</div></div>`;

const tasksHtml = (tasks) => tasks.map(({ id, done, need }) =>
  `<div class="${done >= need ? 'on' : ''}" role="img" aria-label="${t('school.progress', { name: t(`school.${id}`), a: done, b: need })}">${ICONS[ICON[id]]}<b>${done}/${need}</b></div>`).join('');

// root: all of the ui. hud: the two parts of a lesson inside the match screen.
export function createSchool(root, hud) {
  const $ = (sel) => root.querySelector(sel);
  const part = (name) => $(`[data-screen=lesson] [data-r=${name}]`);
  let school = cleanSchool(null), result = null, running = null, aim = 'world', shown = '', tasksShown = '';

  function render() {
    const next = nextLesson(school);
    for (const b of root.querySelectorAll('.hms-school .list [data-v]')) {
      const n = school.stars[b.dataset.v] || 0;
      b.classList.toggle('next', b.dataset.v === next); b.classList.toggle('won', n > 0);
      b.setAttribute('aria-label', `${t(`school.${b.dataset.v}`)}, ${t('end.stars', { n })}`);
      b.lastElementChild.innerHTML = stars(n);
    }
    for (const n of root.querySelectorAll('.hms-school .sum b')) n.textContent = `${schoolStars(school)}/${MAX_SCHOOL_STARS}`;
    $('.hms-menu [data-act=school]').classList.toggle('call', next !== null);
    shown = tasksShown = '';
    if (result) fill();
  }

  // result: { id, stars, next, finished, tasks } from main.js
  function fill() {
    const { id, next, finished, tasks } = result;
    part('stars').innerHTML = stars(result.stars); part('stars').setAttribute('aria-label', t('end.stars', { n: result.stars }));
    part('title').textContent = t(finished ? 'school.pro' : 'school.done');
    part('text').textContent = finished ? t(aim === 'career' ? 'school.proCareer' : 'school.proSub') : result.stars < 3 && id !== PRACTICE ? t(`tip.${id}`) : '';
    part('result').hidden = id !== PRACTICE;
    part('tasks').hidden = !tasks; part('tasks').innerHTML = tasks ? tasksHtml(tasks) : '';
    part('next').hidden = !next; for (const to of ['world', 'career']) part(to).hidden = !!next || to !== aim;
    part('next').dataset.v = next || '';
    part('next').lastElementChild.textContent = next ? t('school.next', { name: t(`school.${next}`) }) : '';
    $('[data-screen=lesson]').classList.toggle('cup', finished);
  }

  return {
    render,
    get running() { return running; },
    get next() { return nextLesson(school) || LESSONS[0].id; },
    set(next) { school = next; render(); },
    // Where the child wanted to go: 'world' | 'career'. The welcome card and the end of the training lead there.
    aim(to) { aim = to; for (const b of root.querySelectorAll('[data-screen=welcome] .side')) b.hidden = b.dataset.act !== to; },
    show(next) { result = next; fill(); },
    // A lesson starts, or null = a normal match.
    start(id) {
      running = lessonOf(id); result = null; shown = tasksShown = '';
      hud.task.hidden = !running || id === PRACTICE; hud.tasks.hidden = id !== PRACTICE;
      return running;
    },
    tasks(list) {
      const key = list.map((x) => x.done).join();
      if (key === tasksShown) return;
      tasksShown = key; hud.tasks.innerHTML = tasksHtml(list);
    },
    update({ drill }) {
      const key = drill ? `${drill.id}${drill.done}` : '';
      if (!drill || key === shown) return;
      shown = key;
      hud.task.innerHTML = `${ICONS[ICON[drill.id]]}<div><b>${t(`lesson.${drill.id}`)}</b><small>${t(tipOf(drill.id, drill.done))}</small></div><span class="pips">${Array.from({ length: drill.need }, (_, i) => ICONS.star.replace('<svg', `<svg class="${i < drill.done ? 'on' : ''}"`)).join('')}</span>`;
      hud.task.setAttribute('aria-label', t('school.progress', { name: t(`lesson.${drill.id}`), a: drill.done, b: drill.need }));
    },
  };
}
