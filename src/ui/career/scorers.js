// League career: the top scorers of each league. STUB of the base: it works, but it is plain. See docs/architecture.md, "Screens".
import { t } from '../../shared/i18n.js';
import { leagueOf, LEAGUES, topScorers } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

const SHOWN = 20; // so many rows, and after them the players of the child

// --- Decisions, without DOM ---

// The best ones, and below them every player of the child who is not among them. rows = topScorers()
export const shownRows = (rows, max = SHOWN) => rows.filter((r, i) => i < max || r.mine);
// What a screen reader says for a row.
export const rowText = (row, name, team) => [t('career.scorers.row', { n: row.place, name, team, goals: row.goals }), row.mine && t('career.scorers.you')].filter(Boolean).join(' ');

// --- The screen ---

export const scorersHtml = `<div class="hms-screen hms-career hms-cscorers" data-screen="careerScorers" role="dialog" data-l="career.scorers.title" hidden>
  <header><button type="button" class="round" data-do="back" data-l="career.scorers.back">${ICONS.back}</button><h2 data-t="career.scorers.title"></h2>
    <div class="hms-seg" role="radiogroup" data-l="career.scorers.leagues">${LEAGUES.map((n) => `<button type="button" role="radio" data-league="${n}" data-t="career.league.${n}"></button>`).join('')}</div></header>
  <div class="scroll" tabindex="0" role="region" data-l="career.scorers.title"><ol role="list"></ol><p class="none"></p></div>
</div>`;

export const scorersCss = `
/* league career: top scorers */
.hms-cscorers header .round{background:var(--panel)}
.hms-cscorers header .hms-seg{margin-left:auto}
.hms-cscorers header .hms-seg button{min-height:40px;min-width:0;padding:0 11px;font-weight:800;white-space:nowrap}
.hms-cscorers .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hms-cscorers ol{list-style:none;padding:0;display:flex;flex-direction:column;gap:3px}
.hms-cscorers li{position:relative;border-radius:9px;background:#2b3a78;font-weight:800}
.hms-cscorers .row{display:flex;align-items:center;gap:10px;min-height:32px;padding:0 12px}
.hms-cscorers .row i{width:32px;flex:none;text-align:right;font-style:normal;font-weight:900}
.hms-cscorers .row u{flex:1}
.hms-cscorers .team{flex:1;min-width:0;display:flex;align-items:center;gap:6px}
.hms-cscorers .team .cr{width:22px;height:22px}
.hms-cscorers .row b{width:40px;flex:none;text-align:right;font-size:18px;font-weight:900;font-variant-numeric:tabular-nums}
.hms-cscorers .me{background:linear-gradient(#ffe57a,var(--sun));color:var(--navy)}
.hms-cscorers .none{margin:20px;font-size:18px;font-weight:800;text-align:center}
@media (max-width:640px){.hms-cscorers header h2{font-size:20px}.hms-cscorers header .hms-seg button{padding:0 7px;font-size:15px}}
`;

// data: { career, own: ready team, league: 1..3 or nothing = the league of the child }
// on: { back() }   to the table, which stays as the child has left it
export function createScorers(node, on) {
  const $ = (sel) => node.querySelector(sel), make = (tag) => node.ownerDocument.createElement(tag);
  let data = null, league = 3;

  function item(row) {
    const team = teamFor(row.id, data.own), name = team.players[row.player].name, li = make('li');
    li.className = row.mine ? 'me' : '';
    li.innerHTML = `<span class="sr"></span><div class="row" aria-hidden="true"><i>${row.place}</i><u></u><span class="team"></span><b>${row.goals}</b></div>`;
    li.firstChild.textContent = rowText(row, name, team.name);
    li.querySelector('u').textContent = name; // typed by a child: text, never HTML
    fillTeam(li.querySelector('.team'), team);
    return li;
  }
  function render() {
    if (!data) return;
    for (const b of node.querySelectorAll('[data-league]')) { const on_ = Number(b.dataset.league) === league; b.setAttribute('aria-checked', String(on_)); b.tabIndex = on_ ? 0 : -1; }
    const rows = shownRows(topScorers(data.career, league));
    $('ol').replaceChildren(...rows.map(item));
    $('.none').textContent = rows.length ? '' : t('career.scorers.none');
  }
  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.league) { league = Number(b.dataset.league); render(); $('.scroll').scrollTop = 0; } else if (b?.dataset.do === 'back') on.back();
  });
  return { render, set(next) { data = next; league = next.league || leagueOf(next.career); render(); } };
}
