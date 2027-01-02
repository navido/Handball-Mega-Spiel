// League career: the Eurotops. The four groups with their tables, and the knockout tree.
// STUB: bare lists with the right data. The agent "Eurotops screens" makes the real screen.
import { t } from '../../shared/i18n.js';
import { cupRound, cupStatus, cupTree, cupWinner, groupTable, ROUNDS, roundsPlayed, winnerOfMatch } from '../../shared/euro.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

// What the screen shows first: the groups, and the tree as soon as the knockout teams are known.
export const firstView = (cup) => (cup && roundsPlayed(cup) >= 3 ? 'tree' : 'groups');
// The line about the child: key of a text
export function noteOf({ season: { euro }, team }) {
  if (!euro) return 'career.euro.soon';
  const status = cupStatus(euro, team);
  return !status ? 'career.euro.goal' : status.stage === 'winner' ? 'career.euro.won' : status.alive ? 'career.euro.in' : 'career.euro.out';
}

const radio = (value) => `<button type="button" role="radio" data-view="${value}"><span data-t="career.euro.${value}"></span></button>`;
export const euroHtml = `<div class="hms-screen hms-career hms-ceuro" data-screen="careerEuro" role="dialog" data-l="career.euro.title" hidden>
  <header><button type="button" class="go" data-do="back">${ICONS.back}<span data-t="career.back"></span></button><h2 data-t="career.euro.title"></h2>
    <div class="hms-seg" role="radiogroup" data-l="career.euro.views">${radio('groups')}${radio('tree')}</div>
    <button type="button" class="round" data-do="party" data-l="career.euro.party">${ICONS.play}</button>
    <button type="button" class="round" data-do="cabinet" data-l="career.cabinet.title">${ICONS.cup}</button></header>
  <p class="note"></p>
  <div class="scroll" tabindex="0" role="region" data-l="career.euro.title"></div>
</div>`;

export const euroCss = `
/* league career: Eurotops */
.hms-ceuro header{justify-content:space-between}
.hms-ceuro header .go{min-height:44px;font-size:17px;padding:0 15px 0 8px;white-space:nowrap}
.hms-ceuro header .hms-seg button{min-height:40px;padding:0 10px}
.hms-ceuro .scroll{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;align-content:start}
.hms-ceuro section{background:var(--navy);border-radius:12px;padding:6px 10px}
.hms-ceuro section>div{display:flex;align-items:center;gap:6px}
.hms-ceuro section span:has(u){flex:1;min-width:0;display:flex;align-items:center;gap:4px}.hms-ceuro section b{white-space:nowrap}
.hms-ceuro section u{flex:1}.hms-ceuro .cr{width:18px;height:18px}
.hms-ceuro .me{color:var(--sun)}.hms-ceuro .next{font-weight:900}
@media (max-width:740px){.hms-ceuro header h2{display:none}}
`;

// data: { career, own: ready team, moved: bool }   moved = a match of the child in the Eurotops was just played: show the results of this round first
// on: { back(), cabinet(), party() }   back = to the home screen. party = the ceremony again, only when the child has won the cup of this season
export function createEuro(node, on) {
  const $ = (sel) => node.querySelector(sel), make = (tag, text = '') => { const el = node.ownerDocument.createElement(tag); el.textContent = text; return el; };
  let data = null, view = 'groups';

  const team = (id) => { const el = make('span'); if (id) fillTeam(el, teamFor(id, data.own)); else el.textContent = t('career.euro.open'); return el; };
  function match(m) {
    const row = make('div'), { goals, shootout } = m;
    row.className = [m.home, m.away].includes(data.career.team) ? 'me' : '';
    row.append(team(m.home), make('b', goals ? goals.join(' : ') : '–'), team(m.away));
    if (shootout) row.append(make('small', `${shootout.join(' : ')} ${t('career.euro.shootout')}`));
    if (goals && winnerOfMatch(m)) row.dataset.winner = winnerOfMatch(m);
    return row;
  }
  function box(title, rows) { const el = make('section'); el.append(make('h3', title), ...rows); return el; }
  function groups(cup) {
    return cup.groups.map((_, g) => box(t('career.euro.group', { n: 'ABCD'[g] }), [
      ...groupTable(cup, g).map((r) => { const row = make('div'); row.className = `${r.zone || ''} ${r.id === data.career.team ? 'me' : ''}`; fillTeam(row, teamFor(r.id, data.own)); row.append(make('span', String(r.played)), make('span', String(r.diff)), make('b', String(r.points))); return row; }),
      ...[1, 2, 3].flatMap((round) => cupRound(cup, round).filter((m) => m.group === g).map(match)),
    ]));
  }
  const tree = (cup) => Object.entries(cupTree(cup)).map(([stage, list]) => box(t(`career.round.${ROUNDS.indexOf(stage) + 1}`), list.map(match)));

  function render() {
    if (!data) return;
    const cup = data.career.season.euro, winner = cup && cupWinner(cup);
    for (const b of node.querySelectorAll('[data-view]')) { const mine = b.dataset.view === view; b.setAttribute('aria-checked', String(mine)); b.tabIndex = mine ? 0 : -1; }
    $('.hms-seg').hidden = !cup; $('[data-do=party]').hidden = winner !== data.career.team;
    $('.note').textContent = [t(noteOf(data.career)), winner && t('career.euro.winner', { team: teamFor(winner, data.own).name })].filter(Boolean).join(' ');
    $('.scroll').replaceChildren(...(!cup ? [] : view === 'groups' ? groups(cup) : tree(cup)));
  }
  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.view) { view = b.dataset.view; render(); } else if (b?.dataset.do) on[b.dataset.do]();
  });
  return { render, set(next) { data = next; view = firstView(next.career.season.euro); render(); } };
}
