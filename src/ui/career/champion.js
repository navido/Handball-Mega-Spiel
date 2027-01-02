// League career: the ceremony after the final of the Eurotops. The podium with the cup is the view (src/view/euro-podium.js), on the right is the text.
// STUB: a headline and a button. The agent "Ceremony" makes the real screen.
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

export const championHtml = `<div class="hms-screen hms-career hms-cchampion" data-screen="careerChampion" role="dialog" data-l="career.champion.label" hidden>
  <div class="txt"><h2 class="ink" data-t="career.champion.title"></h2><div class="us ink"></div><p class="ink" data-t="career.champion.sub"></p>
  <button type="button" class="go" data-do="done">${ICONS.play}<span data-t="career.champion.go"></span></button></div>
</div>`;

export const championCss = `
/* league career: ceremony of the Eurotops */
.hms-cchampion{background:linear-gradient(90deg,rgba(16,26,66,0) 50%,rgba(16,26,66,.5) 78%)}
.hms-cchampion .txt{position:absolute;left:56%;right:var(--sr);top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}
.hms-cchampion h2{color:var(--sun)}
.hms-cchampion .us{display:flex;align-items:center;gap:8px;max-width:100%;font-size:20px}.hms-cchampion .cr{width:36px;height:36px}
`;

// data: { career, own: ready team }   the child has won the cup of this season
// on: { done() }
export function createChampion(node, on) {
  let data = null;
  const render = () => { if (data) fillTeam(node.querySelector('.us'), teamFor(data.career.team, data.own)); };
  node.addEventListener('click', (e) => { if (e.target.closest('[data-do=done]')) on.done(); });
  return { render, set(next) { data = next; render(); } };
}
