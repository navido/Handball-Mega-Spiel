// League career: the ceremony after the final of the Eurotops. On the left is the podium of the view (src/view/euro-podium.js), on the right the text.
// The lines come with the scene, see shared/ceremony.js: each place with its step, the headline when the team lifts the cup.
// The button is there early, so nobody has to wait. Without motion (css.js) everything is there at once.
import { t } from '../../shared/i18n.js';
import { CUP, STEPS } from '../../shared/ceremony.js';
import { cupWinner, podiumOf } from '../../shared/euro.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

// What the ceremony tells -> { season, title: 1 = the first cup of this career, others: [second, third] }
export function honoursOf({ team, season, history }) {
  const before = history.filter((h) => h.euro?.stage === 'winner').length, now = season.euro && cupWinner(season.euro) === team ? 1 : 0;
  return { season: season.nr, title: Math.max(1, before + now), others: season.euro && podiumOf(season.euro)?.slice(1) || [] };
}
// Seconds until each line is there
export const TIMES = { go: 1.2, place3: STEPS.find((s) => s.place === 3).at + 0.5, place2: STEPS.find((s) => s.place === 2).at + 0.5, us: STEPS.find((s) => s.place === 1).at + 0.6, title: CUP.lands, more: CUP.lands + 0.5 };

export const championHtml = `<div class="hms-screen hms-career hms-cchampion" data-screen="careerChampion" role="dialog" data-l="career.champion.label" hidden>
  <div class="txt"><p class="nr"></p><h2 class="ink" data-t="career.champion.title"></h2><div class="us ink"></div><p class="sub ink" data-t="career.champion.sub"></p>
  <ol start="2" data-l="career.champion.places"><li value="2"><b>2</b><span></span></li><li value="3"><b>3</b><span></span></li></ol>
  <button type="button" class="go" data-do="done">${ICONS.cup}<span data-t="career.champion.go"></span></button></div>
</div>`;

const comes = (at, how = 'hms-prize .45s') => `animation:${how} ${at}s backwards ease-out`;
export const championCss = `
/* league career: ceremony of the Eurotops. The left half stays free for the podium */
.hms-cchampion{background:linear-gradient(90deg,rgba(14,12,60,0) 46%,rgba(14,12,60,.72) 72%)}
.hms-cchampion .txt{position:absolute;left:55%;right:var(--sr);top:var(--st);bottom:var(--sb);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(10px,2.4vh);text-align:center}
.hms-cchampion h2{font-size:min(40px,4.9vw);line-height:1;color:var(--sun);white-space:nowrap;max-width:100%;${comes(TIMES.title)}}
.hms-cchampion .us{display:flex;align-items:center;justify-content:center;gap:8px;max-width:100%;font-size:min(26px,3.6vw);font-weight:900;${comes(TIMES.us)}}
.hms-cchampion .us u{padding:.15em 0}
.hms-cchampion .us .cr{flex:none;width:min(46px,11vh);height:min(46px,11vh)}
.hms-cchampion .sub{font-size:min(20px,2.9vw);font-weight:800;${comes(TIMES.more)}}
.hms-cchampion .nr{padding:4px 14px;border-radius:99px;background:linear-gradient(100deg,#5a35ee,#e0389c);font-size:min(17px,2.7vw);font-weight:900;${comes(TIMES.more)}}
.hms-cchampion ol{list-style:none;padding:0;max-width:100%;display:flex;flex-direction:column;gap:4px;font-size:min(17px,2.6vw);font-weight:800}
.hms-cchampion li{display:flex;align-items:center;gap:8px;min-width:0;padding:2px 12px 2px 3px;border-radius:99px;background:rgba(255,255,255,.14);${comes(TIMES.place2)}}
.hms-cchampion li+li{animation-delay:${TIMES.place3}s}
.hms-cchampion li b{flex:none;width:24px;height:24px;border-radius:50%;line-height:24px;background:#dfe8f6;color:var(--navy);font-weight:900}
.hms-cchampion li+li b{background:#e08a4c}
.hms-cchampion li span:not(.cr){display:flex;align-items:center;gap:6px;min-width:0}
.hms-cchampion li .cr{flex:none;width:22px;height:22px}
.hms-cchampion .go{margin-top:2px;max-width:100%;font-size:min(22px,3.3vw);white-space:nowrap;${comes(TIMES.go)}}
`;

// data: { career, own: ready team }   the child has won the cup of this season
// on: { done() }   leads to the trophy cabinet, where the new cup stands
export function createChampion(node, on) {
  let data = null;
  function render() {
    if (!data) return;
    const { career, own } = data, { season, title, others } = honoursOf(career);
    fillTeam(node.querySelector('.us'), teamFor(career.team, own));
    node.querySelector('.nr').textContent = `${t('career.seasonNr', { n: season })}: ${title > 1 ? t('career.champion.again', { n: title }) : t('career.champion.first')}`;
    node.querySelectorAll('li').forEach((li, i) => { li.hidden = !others[i]; if (others[i]) fillTeam(li.lastElementChild, teamFor(others[i], own)); });
  }
  node.addEventListener('click', (e) => { if (e.target.closest('[data-do=done]')) on.done(); });
  return { render, set(next) { data = next; render(); } };
}
