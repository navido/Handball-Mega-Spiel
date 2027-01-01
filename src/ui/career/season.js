// League career: the end of a season. Who goes up and down, the champion, and the choices for the next season.
// STUB: it works, but it has no design. The agent "End of the season" owns this file and src/shared/texts/career-season.js.
import { t } from '../../shared/i18n.js';
import { seasonEnd } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { createChoice, lengthHtml, levelHtml, teamFor } from './parts.js';

export const seasonHtml = `<div class="hms-screen hms-career hms-cseason" data-screen="careerSeason" role="dialog" data-l="career.season.label" hidden>
  <header><h2></h2></header>
  <div class="scroll news"></div>
  <div class="hms-row">${lengthHtml}${levelHtml}<button type="button" class="go" data-do="next">${ICONS.play}<span data-t="career.season.go"></span></button></div>
</div>`;

export const seasonCss = `
/* league career: end of a season */
.hms-cseason .news{text-align:center}
`;

// data: { career, own: ready team }   the season is over: seasonEnd(career) is never null
// on: { next({ teams, legs, difficulty }) }
export function createSeason(node, on) {
  let data = null;
  const choice = createChoice(node), $ = (sel) => node.querySelector(sel);

  function render() {
    if (!data) return;
    const end = seasonEnd(data.career), names = (ids) => ids.map((id) => teamFor(id, data.own).name).join(', ');
    $('h2').textContent = t('career.season.title', { n: end.season });
    $('.news').replaceChildren(...[
      t(`career.season.mark.${end.mark}`), t('career.season.champion', { team: names([end.champion]) }),
      ...[2, 3].map((l) => `${t('career.season.up')}, ${t(`career.league.${l}`)}: ${names(end.up[l])}`),
      ...[1, 2].map((l) => `${t('career.season.down')}, ${t(`career.league.${l}`)}: ${names(end.down[l])}`),
    ].map((text) => { const p = node.ownerDocument.createElement('p'); p.textContent = text; return p; }));
    choice.render();
  }
  node.addEventListener('click', (e) => { if (e.target.closest('[data-do=next]')) on.next(choice.value); });
  return { render, set(next) { data = next; choice.set(next.career); render(); } };
}
