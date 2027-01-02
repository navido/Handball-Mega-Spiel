// League career: the three saves. Continue one, start a new one, or delete one after a question.
import { t } from '../../shared/i18n.js';
import { overview, SLOTS } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

export const startHtml = `<div class="hms-screen hms-career hms-cstart" data-screen="careerStart" role="dialog" data-l="career.start.title" hidden>
  <header><button type="button" class="round" data-act="quit" data-l="common.menu">${ICONS.home}</button><h2 data-t="career.start.title"></h2><p class="hint" data-t="career.start.hint"></p></header>
  <div class="slots">${Array.from({ length: SLOTS }, (_, i) => `<div data-slot="${i}"></div>`).join('')}</div>
</div>`;

// The main button of a card covers the whole card with its ::after, so one tap anywhere continues. The bin lies above it.
// While it is pressed it must not move or get a filter: then ::after would shrink to the button and the tap would be lost.
export const startCss = `
/* league career: the three saves */
.hms-cstart .hint{font-size:17px;font-weight:800;color:var(--sky)}
.hms-cstart .slots{flex:1;min-height:0;display:flex;gap:12px;padding-bottom:4px}
.hms-cstart [data-slot]{position:relative;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 10px 12px;border-radius:20px;overflow:hidden;text-align:center;
background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 60%);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 6px 16px rgba(5,12,40,.45);transition:opacity .2s;animation:hms-cstartRise .4s backwards cubic-bezier(.2,1.3,.4,1)}
.hms-cstart [data-slot="1"]{animation-delay:.07s}.hms-cstart [data-slot="2"]{animation-delay:.14s}
.hms-cstart [data-slot]:has([data-do=open]:active,[data-do=create]:active){filter:brightness(1.2)}
.hms-cstart .band{align-self:stretch;flex:1 1 0;min-height:56px;margin:0 -10px;display:flex;align-items:center;justify-content:center;background:linear-gradient(105deg,rgba(255,255,255,.3),rgba(255,255,255,0) 60%) var(--c);border-bottom:5px solid var(--c2)}
.hms-cstart .band .cr{height:84%;width:auto;max-height:104px;aspect-ratio:1}
.hms-cstart .band .crest{filter:drop-shadow(0 0 1.5px rgba(16,26,66,.9)) drop-shadow(0 3px 3px rgba(16,26,66,.4))}
.hms-cstart u,.hms-cstart p,.hms-cstart .run{flex:none}
.hms-cstart u{max-width:100%;font-size:21px;font-weight:900;line-height:1.1;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.hms-cstart .rank{display:flex;align-items:center;justify-content:center;gap:8px;font-size:18px;font-weight:900;white-space:nowrap}
.hms-cstart .rank span{background:rgba(143,208,255,.2);color:var(--sky);border-radius:9px;padding:2px 9px}
.hms-cstart .run{align-self:stretch;display:grid;grid-template-columns:1fr auto;gap:4px;padding:0 6px;font-size:15px;line-height:1.15;text-align:left;margin-bottom:3px}
.hms-cstart .run span{white-space:nowrap}
.hms-cstart .run b{display:flex;align-items:center;gap:4px;font-weight:900;font-variant-numeric:tabular-nums}
.hms-cstart .run b svg{width:16px;height:16px}
.hms-cstart .run.over b{color:#5fe08f}
.hms-cstart .bar{grid-column:1/-1;height:9px;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden}
.hms-cstart .bar i{display:block;height:100%;border-radius:5px;background:var(--sun);transform-origin:0 50%;animation:hms-cstartFill .6s .3s backwards ease-out}
.hms-cstart .over .bar i{background:#5fe08f}
.hms-cstart [data-slot] .go{flex:none;max-width:100%;padding-left:.7em;padding-right:.9em;white-space:nowrap}
.hms-cstart [data-do=open]::after,.hms-cstart [data-do=create]::after{content:"";position:absolute;inset:0;border-radius:20px}
.hms-cstart [data-do=open]:active,.hms-cstart [data-do=create]:active{transform:none;filter:none}
.hms-cstart .bin{position:absolute;z-index:1;top:6px;right:6px;width:48px;height:48px;padding:0;border-radius:50%;background:rgba(16,26,66,.72)}
.hms-cstart .bin svg{width:24px;height:24px}
.hms-cstart .free{justify-content:center;gap:12px;padding:12px 10px;background:rgba(16,26,66,.6);box-shadow:inset 0 0 0 3px rgba(143,208,255,.45)}
.hms-cstart .free .plus{width:84px;height:84px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(143,208,255,.2);color:var(--sky);animation:hms-cstartPop .45s .15s backwards cubic-bezier(.2,1.6,.4,1)}
.hms-cstart .free .plus svg{width:50px;height:50px}
.hms-cstart .free button{background:none;padding:0 4px;font-size:19px;font-weight:900}
.hms-cstart .free.first{box-shadow:inset 0 0 0 4px var(--sun)}
.hms-cstart .free.first .plus{background:var(--sun);color:var(--navy)}
.hms-cstart .free.first .go{background:linear-gradient(#ffe57a,var(--sun) 45%,#ffc21f);padding:.3em .8em .34em}
.hms-cstart .asked{background:linear-gradient(#5b1f3e,#2a1338);box-shadow:inset 0 0 0 4px #ff8a8a}
.hms-cstart .asking [data-slot]:not(.asked){opacity:.35}
.hms-cstart .asked .band{min-height:44px}
.hms-cstart .asked .sure{font-size:19px;white-space:nowrap;font-weight:900;line-height:1.1}
.hms-cstart .asked button{align-self:stretch;flex:none;font-size:18px;font-weight:900;padding:0 4px;gap:6px;white-space:nowrap;animation:hms-cstartPop .25s backwards ease-out}
.hms-cstart .asked .yes{background:#c22a3c;margin-top:5px}
.hms-cstart .asked .yes svg,.hms-cstart .asked .go svg{width:22px;height:22px}
@media (min-width:800px) and (min-height:370px){.hms-cstart .asked .yes{margin-top:12px}.hms-cstart u{font-size:24px}.hms-cstart .rank{font-size:20px}.hms-cstart .run{font-size:16px}.hms-cstart [data-slot] .go{font-size:24px}.hms-cstart .asked .sure,.hms-cstart .free[data-slot] [data-do]{font-size:21px}.hms-cstart .asked button,.hms-cstart .asked[data-slot] .go{font-size:20px}.hms-cstart .free .plus{width:100px;height:100px}.hms-cstart .free .plus svg{width:60px;height:60px}}
@media (max-width:740px){.hms-cstart .band .cr{max-height:82px}}
@media (max-width:640px){.hms-cstart .slots{gap:9px}.hms-cstart .band .cr{max-height:62px}.hms-cstart u{font-size:18px}.hms-cstart .rank{font-size:15px;gap:4px;letter-spacing:-.03em}.hms-cstart .rank span{padding:2px 5px}.hms-cstart .run{font-size:14px;letter-spacing:-.03em;padding:0}.hms-cstart [data-slot] .go{font-size:20px}.hms-cstart .free[data-slot] [data-do]{font-size:17px}.hms-cstart .asked .sure,.hms-cstart .asked button,.hms-cstart .asked[data-slot] .go{font-size:15px}}
@media (max-height:350px){.hms-cstart [data-slot]{gap:5px;padding-bottom:10px}.hms-cstart .free{gap:8px}}
@keyframes hms-cstartRise{from{transform:translateY(26px);opacity:0}}
@keyframes hms-cstartPop{from{transform:scale(.6);opacity:0}}
@keyframes hms-cstartFill{from{transform:scaleX(0)}}
`;

// The decisions of the screen, without DOM.
// The card that gets the yellow button of a new career: the first one, but only when there is nothing to continue.
export const firstNew = (slots) => (slots.some(Boolean) ? -1 : 0);
// How much of the season is played, 0..100
export const percent = ({ played, of }) => (of > 0 ? Math.round(Math.min(1, played / of) * 100) : 0);
// Everything on the card in one sentence, for screen readers.
export function describe(name, o) {
  const run = o.over ? t('career.start.over') : t('career.start.played', { n: o.played, of: o.of });
  return [name, t(`career.league.${o.league}`), o.played > 0 && t('career.place', { n: o.place }), t('career.seasonNr', { n: o.season }), run].filter(Boolean).join(', ');
}

// data: { slots: [3 x career | null], own: ready team }
// on: { open(slot), create(slot), remove(slot) }   slot = 0..2. After remove() main.js calls show again with new data
export function createStart(node, on) {
  let data = null, asked = null; // the slot with the question
  const boxOf = (i) => node.querySelector(`[data-slot="${i}"]`);
  const button = (cls, act, icon, key) => `<button type="button" class="${cls}" data-do="${act}">${icon ? ICONS[icon] : ''}<span>${t(key)}</span></button>`;

  function fillFree(box, first) {
    box.className = `free${first ? ' first' : ''}`;
    box.innerHTML = `<span class="plus">${ICONS.plus}</span>${button(first ? 'go' : '', 'create', '', 'career.start.new')}`;
  }
  function fillUsed(box, i, career) {
    const team = teamFor(career.team, data.own), o = overview(career), ask = asked === i;
    box.className = ask ? 'asked' : 'used';
    box.style.setProperty('--c', team.colors.shirt); box.style.setProperty('--c2', team.colors.accent);
    box.innerHTML = `<div class="band"><span class="cr"></span></div><u></u>${ask
      ? `<p class="sure">${t('career.start.sure')}</p>${button('go', 'keep', 'back', 'career.start.no')}${button('yes', 'remove', 'trash', 'career.start.yes')}`
      : `<p class="rank" aria-hidden="true"><span>${t(`career.league.${o.league}`)}</span>${o.played > 0 ? t('career.place', { n: o.place }) : '' /* nobody has earned a place yet */}</p>
        <div class="run${o.over ? ' over' : ''}" aria-hidden="true"><span>${t('career.seasonNr', { n: o.season })}</span><b>${o.over ? `${ICONS.check}${t('career.start.over')}` : `${ICONS.ball}${o.played}/${o.of}`}</b><i class="bar"><i style="width:${percent(o)}%"></i></i></div>
        ${button('go', 'open', 'play', 'career.start.go')}<button type="button" class="bin" data-do="ask">${ICONS.trash}</button>`}`;
    // fillTeam() gives crest and name together; here they stand in two places
    const both = fillTeam(node.ownerDocument.createElement('div'), team);
    box.querySelector('.cr').replaceWith(both.firstElementChild);
    box.querySelector('u').replaceWith(both.lastElementChild);
    if (ask) return;
    box.querySelector('.go').setAttribute('aria-label', `${t('career.start.go')}: ${describe(team.name, o)}`);
    box.querySelector('.bin').setAttribute('aria-label', `${t('career.start.delete')}: ${team.name}`);
  }
  function render() {
    if (!data) return;
    const first = firstNew(data.slots);
    node.querySelector('.hint').hidden = first < 0;
    node.querySelector('.slots').classList.toggle('asking', asked !== null);
    data.slots.forEach((career, i) => {
      const box = boxOf(i);
      if (career) fillUsed(box, i, career); else fillFree(box, i === first);
      box.setAttribute('role', asked === i ? 'alertdialog' : 'group');
      box.setAttribute('aria-label', asked === i ? `${teamFor(career.team, data.own).name}: ${t('career.start.sure')}` : t('career.start.slot', { n: i + 1 }));
      box.inert = asked !== null && asked !== i; // only the question counts now
    });
  }
  // Opens or closes the question. The focus goes to the safe answer, and back to the bin.
  function ask(slot) {
    const before = asked;
    asked = slot; render();
    boxOf(slot ?? before).querySelector(slot === null ? '.bin' : '.go').focus({ preventScroll: true });
  }
  node.addEventListener('click', (e) => {
    const act = e.target.closest('[data-do]')?.dataset.do;
    const slot = Number(e.target.closest('[data-slot]')?.dataset.slot);
    if (act === 'open' || act === 'create' || act === 'remove') on[act](slot);
    else if (act === 'ask') ask(slot);
    else if (asked !== null && (act === 'keep' || !e.target.closest('.asked,button'))) ask(null); // also a tap beside the card
  });
  node.addEventListener('keydown', (e) => { if (e.key === 'Escape' && asked !== null) ask(null); });
  return { render, set(next) { data = next; asked = null; render(); } };
}
