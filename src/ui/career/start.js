// League career: the three saves. Continue one, start a new one, or delete one after a question.
// STUB: it works, but it has no design. The agent "Menu start" owns this file and src/shared/texts/career-start.js.
import { t } from '../../shared/i18n.js';
import { overview, SLOTS } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

export const startHtml = `<div class="hms-screen hms-career hms-cstart" data-screen="careerStart" role="dialog" data-l="career.start.title" hidden>
  <header><button type="button" class="round" data-act="quit" data-l="common.menu">${ICONS.home}</button><h2 data-t="career.start.title"></h2></header>
  <div class="slots">${Array.from({ length: SLOTS }, (_, i) => `<div data-slot="${i}"></div>`).join('')}</div>
</div>`;

export const startCss = `
/* league career: the three saves */
.hms-cstart .slots{flex:1;display:flex;gap:10px}
.hms-cstart .slots>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:18px;background:var(--panel);text-align:center}
.hms-cstart .who{display:flex;align-items:center;gap:6px;max-width:100%}
`;

// data: { slots: [3 x career | null], own: ready team }
// on: { open(slot), create(slot), remove(slot) }   slot = 0..2. After remove() main.js calls show again with new data
export function createStart(node, on) {
  let data = null, asked = null; // the slot with the question
  const button = (cls, act, icon, key) => `<button type="button" class="${cls}" data-do="${act}">${ICONS[icon]}<span>${t(key)}</span></button>`;

  function render() {
    if (!data) return;
    data.slots.forEach((career, i) => {
      const box = node.querySelector(`[data-slot="${i}"]`);
      if (!career) { box.innerHTML = button('side', 'create', 'plus', 'career.start.new'); return; }
      const { season, league, place } = overview(career);
      box.innerHTML = `<div class="who"></div><p>${t(`career.league.${league}`)}, ${t('career.place', { n: place })}<br>${t('career.seasonNr', { n: season })}</p>${asked === i
        ? `<b>${t('career.start.sure')}</b>${button('side', 'remove', 'trash', 'career.start.yes')}${button('side', 'keep', 'back', 'career.start.no')}`
        : `${button('go', 'open', 'play', 'career.start.go')}${button('side', 'ask', 'trash', 'career.start.delete')}`}`;
      fillTeam(box.firstElementChild, teamFor(career.team, data.own));
    });
  }
  node.addEventListener('click', (e) => {
    const act = e.target.closest('[data-do]')?.dataset.do;
    if (!act) return;
    const slot = Number(e.target.closest('[data-slot]').dataset.slot);
    asked = act === 'ask' ? slot : null;
    if (act === 'ask' || act === 'keep') render(); else on[act](slot);
  });
  return { render, set(next) { data = next; asked = null; render(); } };
}
