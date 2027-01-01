// League career: the home screen. Next opponent, own place, tables of the three leagues, results of the last matchday.
// STUB: it works, but it has no design and nothing moves. The agent "Tables" owns this file and src/shared/texts/career-table.js.
import { t } from '../../shared/i18n.js';
import { isOver, leagueOf, LEAGUES, matchday, nextMatch, overview, played, table } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { cityOf, createChoice, fillTeam, levelHtml, teamFor } from './parts.js';

export const tableHtml = `<div class="hms-screen hms-career hms-ctable" data-screen="careerTable" role="dialog" data-l="career.table.title" hidden>
  <header><button type="button" class="round" data-act="career" data-l="career.back">${ICONS.back}</button><h2></h2>
    <div class="hms-seg" role="radiogroup" data-l="career.table.leagues">${LEAGUES.map((n) => `<button type="button" role="radio" data-league="${n}"><span data-t="career.league.${n}"></span></button>`).join('')}</div></header>
  <div class="both"><ol class="scroll"></ol><div class="scroll results"></div>
    <div class="next"><b></b><div class="who"></div><p></p>${levelHtml}
      <button type="button" class="go" data-do="play">${ICONS.play}<span data-t="career.table.play"></span></button>
      <button type="button" class="go" data-do="end">${ICONS.podium}<span data-t="career.table.end"></span></button></div></div>
</div>`;

export const tableCss = `
/* league career: tables and next match */
.hms-ctable .both{flex:1;min-height:0;display:flex;gap:10px}
.hms-ctable ol{list-style:none;padding:0;flex:1.3}
.hms-ctable li{display:flex;gap:8px;align-items:center;padding:2px 8px}
.hms-ctable li u{flex:1}
.hms-ctable li.me{background:var(--sun);color:var(--navy);border-radius:8px}
.hms-ctable li.up>b:first-child{color:#5fe08f}.hms-ctable li.down>b:first-child{color:#ff8a8a}
.hms-ctable .next{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center}
.hms-ctable .who{display:flex;align-items:center;gap:8px}
`;

// data: { career, own: ready team, moved: bool }   moved = a matchday was just played: show its results, then move the rows
//                                                   from table(career, league, played(career) - 1) to table(career, league)
// on: { play(), end(), difficulty(d) }   end = to the end of the season, only when isOver(career). difficulty = the child has changed it
export function createTable(node, on) {
  const $ = (sel) => node.querySelector(sel);
  let data = null, league = 3;
  const choice = createChoice(node, ({ difficulty }) => on.difficulty(difficulty));

  function render() {
    if (!data) return;
    const { career, own } = data, next = nextMatch(career), { place, season } = overview(career), doc = node.ownerDocument;
    $('h2').textContent = `${t('career.seasonNr', { n: season })}, ${t('career.place', { n: place })}`;
    for (const b of node.querySelectorAll('[data-league]')) { const on_ = Number(b.dataset.league) === league; b.setAttribute('aria-checked', String(on_)); b.tabIndex = on_ ? 0 : -1; }
    $('ol').replaceChildren(...table(career, league).map((r) => {
      const li = fillTeam(doc.createElement('li'), teamFor(r.id, own));
      li.insertAdjacentHTML('afterbegin', `<b>${r.place}</b>`);
      li.insertAdjacentHTML('beforeend', `<span>${r.goalsFor}:${r.goalsAgainst}</span><b>${r.points}</b>`);
      li.className = `${r.mine ? 'me' : ''} ${r.zone || ''}`;
      return li;
    }));
    $('.results').replaceChildren(...matchday(career, played(career), league).map(({ home, away, goals }) => {
      const p = doc.createElement('p');
      p.textContent = `${teamFor(home, own).name} ${goals.join(':')} ${teamFor(away, own).name}`;
      return p;
    }));
    $('.next>b').textContent = t(next ? 'career.table.next' : 'career.table.over');
    $('.next p').textContent = next ? `${cityOf(next.opponent)}, ${t(next.home ? 'career.home' : 'career.away')}. ${t('career.day', { n: next.day, of: next.of })}` : '';
    if (next) fillTeam($('.who'), teamFor(next.opponent, own)); else $('.who').replaceChildren();
    $('[data-do=play]').hidden = isOver(career); $('[data-do=end]').hidden = !isOver(career);
    choice.render();
  }
  node.addEventListener('click', (e) => {
    const b = e.target.closest('[data-league],[data-do]');
    if (!b) return;
    if (b.dataset.league) { league = Number(b.dataset.league); render(); } else on[b.dataset.do]();
  });
  return { render, set(next) { data = next; league = leagueOf(next.career); choice.set(next.career); render(); } };
}
