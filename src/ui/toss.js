// The coin toss on the screen: the question with the two sides of the coin, who has which side, and who throws off.
import { t } from '../shared/i18n.js';
import { SIDES } from '../shared/toss.js';
import { ICONS } from './icons.js';

const disc = (i) => `<span class="hms-disc" data-disc="${i}"></span>`;
export const tossHtml = (crest) => `
<div class="hms-screen hms-toss" data-screen="toss" hidden>
  <div class="hms-live-tv ink" aria-hidden="true"><i></i>LIVE</div>
  <div class="hms-ask" role="group" data-l="toss.ask" hidden><b class="ink" data-t="toss.ask"></b><div>${SIDES.map((s, i) =>
    `<button type="button" class="hms-coin ${s}" data-act="side" data-v="${i}" data-l="toss.${s}">${ICONS[s]}</button>`).join('')}</div></div>
  <div class="hms-lower" hidden><div class="tm" data-kit="0">${crest(0)}<b data-short="0"></b>${disc(0)}</div><div class="tm" data-kit="1">${disc(1)}<b data-short="1"></b>${crest(1)}</div></div>
  <div class="hms-won ink" hidden><b></b><span></span></div>
  <button type="button" class="hms-skip" data-act="tossDone"><span>${ICONS.play}<span data-t="toss.skip"></span></span></button>
</div>`;

// live = the line for screen readers
export function createTossUi(screen, live) {
  const ask = screen.querySelector('.hms-ask'), lower = screen.querySelector('.hms-lower'), won = screen.querySelector('.hms-won');
  let last = '';
  return {
    update(toss, teams) {
      const { stage, pick, up } = toss;
      if (stage + pick === last) return; // only touch the DOM when something has changed
      last = stage + pick;
      const show = stage === 'show';
      ask.hidden = stage !== 'ask'; lower.hidden = pick === null; won.hidden = !show;
      if (pick !== null) screen.querySelectorAll('[data-disc]').forEach((n, i) => { const s = SIDES[i ? 1 - pick : pick]; n.className = `hms-disc ${s}`; n.innerHTML = ICONS[s]; });
      lower.querySelectorAll('.tm').forEach((n, i) => n.classList.toggle('lost', show && toss.winner !== i));
      if (!show) return;
      won.children[0].textContent = t(up ? 'toss.itsBall' : 'toss.itsStar');
      won.children[1].textContent = toss.winner ? t('toss.them', { team: teams[1].name }) : t('toss.us');
      live.textContent = `${won.children[0].textContent} ${won.children[1].textContent}`;
    },
  };
}
