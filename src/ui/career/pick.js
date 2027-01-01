// League career: choose one of the 54 clubs or the own team, the length of the season and the difficulty.
// STUB: it works, but it has no design. The agent "Choice of team" owns this file and src/shared/texts/career-pick.js.
import { t } from '../../shared/i18n.js';
import { CLUBS, OWN } from '../../shared/clubs.js';
import { ICONS } from '../icons.js';
import { cityOf, createChoice, fillTeam, lengthHtml, levelHtml, teamFor } from './parts.js';

export const pickHtml = `<div class="hms-screen hms-career hms-cpick" data-screen="careerPick" role="dialog" data-l="career.pick.title" hidden>
  <header><button type="button" class="round" data-act="career" data-l="career.back">${ICONS.back}</button><h2 data-t="career.pick.title"></h2></header>
  <div class="scroll" role="radiogroup" data-l="career.pick.title">${[OWN, ...CLUBS.map((c) => c.id)].map((id) => `<button type="button" role="radio" data-club="${id}"></button>`).join('')}</div>
  <div class="hms-row">${lengthHtml}${levelHtml}<button type="button" class="go" data-do="create">${ICONS.play}<span data-t="career.pick.go"></span></button></div>
</div>`;

export const pickCss = `
/* league career: choice of the team */
.hms-cpick .scroll{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.hms-cpick .scroll button{min-width:0;justify-content:flex-start}
.hms-cpick [data-club][aria-checked=true]{background:var(--sun);color:var(--navy)}
`;

// data: { slot, own: ready team, difficulty: the first choice }
// on: { start(slot, { team, teams, legs, difficulty }) }   the back button needs nothing: data-act="career"
export function createPick(node, on) {
  let data = null, team = OWN;
  const choice = createChoice(node);

  function render() {
    if (!data) return;
    for (const b of node.querySelectorAll('[data-club]')) {
      const id = b.dataset.club, club = teamFor(id, data.own);
      fillTeam(b, club);
      b.setAttribute('aria-label', `${club.name}, ${cityOf(id)}`);
      b.setAttribute('aria-checked', String(id === team)); b.tabIndex = id === team ? 0 : -1;
    }
    choice.render();
  }
  node.addEventListener('click', (e) => {
    const b = e.target.closest('[data-club]');
    if (b) { team = b.dataset.club; render(); } else if (e.target.closest('[data-do=create]')) on.start(data.slot, { team, ...choice.value });
  });
  return { render, set(next) { data = next; team = OWN; choice.set({ ...choice.value, difficulty: next.difficulty }); render(); } };
}
