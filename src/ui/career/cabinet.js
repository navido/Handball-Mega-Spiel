// League career: the trophy cabinet. Everything that the career has won, season by season.
// STUB: a plain list. The agent "Trophy cabinet" makes the real screen.
import { t } from '../../shared/i18n.js';
import { cupWinner } from '../../shared/euro.js';
import { seasonEnd } from '../../shared/league.js';
import { ICONS } from '../icons.js';

// What the career has won, the newest first -> [{ season, kind: 'euro' | 'league' | 'up', league }]. league = the one that the team has won or goes up to.
// The running season counts at once: a cup before the season is over, a title as soon as it is.
export function trophiesOf(career) {
  const end = seasonEnd(career), { season, history, team } = career;
  const now = { season: season.nr, mark: end?.mark, league: end?.league, euro: season.euro && { stage: cupWinner(season.euro) === team ? 'winner' : null } };
  return [...history, now].flatMap(({ season: nr, mark, league, euro }) => [
    ...(mark === 'up' ? [{ season: nr, kind: 'up', league: league - 1 }] : mark === 'champion' ? [{ season: nr, kind: 'league', league }] : []),
    ...(euro?.stage === 'winner' ? [{ season: nr, kind: 'euro', league: null }] : []),
  ]).reverse();
}

export const cabinetHtml = `<div class="hms-screen hms-career hms-ccabinet" data-screen="careerCabinet" role="dialog" data-l="career.cabinet.title" hidden>
  <header><button type="button" class="go" data-do="back">${ICONS.back}<span data-t="career.back"></span></button><h2 data-t="career.cabinet.title"></h2></header>
  <p class="none" data-t="career.cabinet.none"></p><div class="scroll" tabindex="0" role="region" data-l="career.cabinet.title"><ul></ul></div>
</div>`;

export const cabinetCss = `
/* league career: trophy cabinet */
.hms-ccabinet header .go{min-height:44px;font-size:17px;padding:0 15px 0 8px;white-space:nowrap}
.hms-ccabinet ul{list-style:none;padding:0}
.hms-ccabinet li{display:flex;align-items:center;gap:10px;padding:6px 10px;margin-bottom:4px;border-radius:12px;background:var(--navy)}
.hms-ccabinet li svg{width:26px;height:26px;color:var(--sun)}
`;

// data: { career, own: ready team }
// on: { back() }   to the screen that has opened it
export function createCabinet(node, on) {
  let data = null;
  function render() {
    if (!data) return;
    const list = trophiesOf(data.career);
    node.querySelector('.none').hidden = list.length > 0;
    node.querySelector('ul').replaceChildren(...list.map(({ season, kind, league }) => {
      const li = node.ownerDocument.createElement('li');
      li.dataset.kind = kind;
      li.innerHTML = `${kind === 'up' ? ICONS.up : ICONS.cup}<b></b><span></span>`;
      li.children[1].textContent = t(`career.cabinet.${kind}`, { league: league && t(`career.league.${league}`) });
      li.children[2].textContent = t('career.seasonNr', { n: season });
      return li;
    }));
  }
  node.addEventListener('click', (e) => { if (e.target.closest('[data-do=back]')) on.back(); });
  return { render, set(next) { data = next; render(); } };
}
