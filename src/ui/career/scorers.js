// League career: the top scorers of each league. The list on the left. On the right the best of the league and the best of the child.
import { inkOn } from '../../shared/color.js';
import { t } from '../../shared/i18n.js';
import { isOver, leagueOf, LEAGUES, played, scorerDays, scorersOf, topScorers } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

const SHOWN = 20; // so many rows, and after them the players of the child

// --- Decisions, without DOM ---

// The best ones, and below them every player of the child who is not among them. rows = topScorers()
export const shownRows = (rows, max = SHOWN) => rows.filter((r, i) => i < max || r.mine);
// Is there a hole in the list above this row? Then a line shows that somebody is missing.
export const isCut = (rows, i, max = SHOWN) => i === max && rows[i].place > rows[i - 1].place + 1;
// The first three places get a medal. Two with the same number of goals get the same one.
export const medalOf = (place) => ['gold', 'silver', 'bronze'][place - 1] || '';
// The best of a list and how many others have just as many goals. A player of the child goes first.
export function bestOf(rows) {
  const same = rows.filter((r) => r.goals === rows[0].goals);
  return same.length ? { row: same.find((r) => r.mine) || same[0], more: same.length - 1 } : null;
}
// The cards beside the list: [{ title, best }]. best = null: the child's team has no goal yet.
export function cardsOf(rows, mine) {
  const best = bestOf(rows), star = bestOf(rows.filter((r) => r.mine));
  if (!best) return [];
  if (best.row.mine) return [{ title: 'both', best }];
  return [{ title: 'best', best }, ...(mine ? [{ title: 'star', best: star }] : [])];
}
// Why the list is empty, or why it starts later than the season: [key, variables] or null. Version 5.5 did not store who scored.
export function noteOf(career) {
  const days = played(career), known = scorerDays(career);
  if (!days) return ['none'];
  if (!known) return [isOver(career) ? 'nextSeason' : 'soon'];
  if (known === days) return null;
  let first = 1;
  while (!scorersOf(career, first)) first++;
  return first > 1 ? ['since', { n: first }] : null;
}
// A name in capitals needs smaller letters on a small phone, a player's or (max = 12) a team's.
export const isWide = (name, max = 7.8) => [...name].reduce((sum, c) => sum + (/[\p{Lu}mw]/u.test(c) ? 1 : 0.7), 0) > max;
// What a screen reader says for a row.
export const rowText = (row, player, team) => [t('career.scorers.row', { n: row.place, name: player.name, nr: player.nr, team, goals: row.goals }), row.mine && t('career.scorers.you')].filter(Boolean).join(' ');

// --- The screen ---

// The only way on is back to the table. So this button is the main one: it gets the focus when the screen opens.
export const scorersHtml = `<div class="hms-screen hms-career hms-cscorers" data-screen="careerScorers" role="dialog" data-l="career.scorers.title" hidden>
  <header><button type="button" class="go" data-do="back">${ICONS.back}<span data-t="career.scorers.back"></span></button><h2 data-t="career.scorers.title"></h2>
    <div class="hms-seg" role="radiogroup" data-l="career.scorers.leagues">${LEAGUES.map((n) => `<button type="button" role="radio" data-league="${n}"><span class="cr"></span><span data-t="career.league.${n}"></span></button>`).join('')}</div></header>
  <div class="both">
    <div class="list"><div class="top"><h3></h3><em></em><span class="cols" data-t="career.scorers.goals" aria-hidden="true"></span></div>
      <div class="scroll" tabindex="0" role="region"><ol role="list"></ol></div></div>
    <div class="side"></div>
    <div class="none">${ICONS.ball}<p></p></div>
  </div>
</div>`;

export const scorersCss = `
/* league career: top scorers */
.hms-cscorers header{justify-content:space-between}
.hms-cscorers header .go{min-height:44px;font-size:17px;padding:0 15px 0 8px;gap:3px;border-radius:14px;box-shadow:0 3px 0 var(--sunDeep);white-space:nowrap}
.hms-cscorers header h2{flex:1;padding-left:5px;white-space:nowrap}
.hms-cscorers header .hms-seg button{min-height:40px;min-width:0;padding:0 11px;font-weight:800;gap:5px;white-space:nowrap}
.hms-cscorers header .cr{width:20px;height:20px}.hms-cscorers header .cr:empty{display:none}
.hms-cscorers .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hms-cscorers .both{flex:1;min-height:0;display:flex;gap:10px}
.hms-cscorers .list,.hms-cscorers .side,.hms-cscorers .none{border-radius:20px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 10px 26px rgba(5,12,40,.5)}
.hms-cscorers .list{flex:1;min-width:0;display:flex;flex-direction:column;padding:6px 8px 8px}
.hms-cscorers .top{flex:none;display:flex;align-items:center;gap:10px;height:28px;padding:0 10px 2px 8px;white-space:nowrap}
.hms-cscorers .top h3{font-size:20px;font-weight:900}
.hms-cscorers .top em{font-style:normal;font-size:14px;color:#d5defc}
.hms-cscorers .cols{margin-left:auto;font-size:13px;color:#b9c6f5}
.hms-cscorers .scroll{border-radius:9px;overflow-x:hidden;scrollbar-width:none;outline-offset:-3px}
.hms-cscorers .scroll::-webkit-scrollbar{display:none}
.hms-cscorers .scroll:focus-visible{outline:4px solid var(--sky)}
.hms-cscorers ol{list-style:none;padding:0;display:flex;flex-direction:column;gap:2px}
.hms-cscorers li{position:relative;border-radius:9px;background:#2b3a78;font-weight:800;line-height:1.25}
.hms-cscorers .row{display:flex;align-items:center;height:32px;padding-right:10px}
.hms-cscorers .row i{width:46px;flex:none;display:flex;justify-content:center;font-style:normal;font-weight:900;font-variant-numeric:tabular-nums}
.hms-cscorers .medal{width:25px;height:25px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--navy);box-shadow:inset 0 0 0 2px rgba(16,26,66,.28),0 0 0 1px rgba(16,26,66,.5)}
.hms-cscorers .gold{background:#ffd23f}.hms-cscorers .silver{background:#dfe6f2}.hms-cscorers .bronze{background:#eba56f}
.hms-cscorers .nr{width:26px;height:21px;flex:none;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;background:var(--c);color:var(--ink);box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),0 0 0 1px rgba(16,26,66,.5)}
.hms-cscorers .row>u{width:34%;flex:none;padding:0 8px;font-size:17px;font-weight:900}
.hms-cscorers .team{flex:1;min-width:0;display:flex;align-items:center;gap:7px}
.hms-cscorers .row .cr{width:22px;height:22px}
.hms-cscorers .row b{width:38px;flex:none;text-align:right;font-size:18px;font-weight:900;font-variant-numeric:tabular-nums}
.hms-cscorers .me{background:linear-gradient(#ffe57a,var(--sun));color:var(--navy)}
.hms-cscorers .cut{margin-top:11px}
.hms-cscorers .cut::before{content:"";position:absolute;left:12px;right:12px;top:-8px;border-top:3px dotted #8fa0dc}
/* the two that count: the best of the league, the best of the child */
.hms-cscorers .side{flex:none;width:36%;max-width:330px;padding:10px 12px 12px;display:flex;flex-direction:column;justify-content:space-evenly;gap:6px}
.hms-cscorers .side h3{display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:6px;font-size:18px;font-weight:900;line-height:1.1;text-align:center}
.hms-cscorers .side h3 svg{width:22px;height:22px;color:var(--sun)}
.hms-cscorers .who{display:flex;align-items:center;gap:10px;min-height:76px;line-height:1.15;background:linear-gradient(105deg,rgba(255,255,255,.22),rgba(255,255,255,0) 60%) var(--c);color:var(--ink);border-radius:14px;padding:8px 10px;box-shadow:0 4px 0 rgba(0,0,0,.28)}
.hms-cscorers .mine .who{box-shadow:0 0 0 3px var(--sun),0 6px 0 rgba(0,0,0,.28)}
.hms-cscorers .who .cr{width:46px;height:46px}
.hms-cscorers .who div{flex:1;min-width:0}
.hms-cscorers .who u{display:block;font-size:20px;font-weight:900}
.hms-cscorers .who small{display:block;font-size:14px}
.hms-cscorers .who b{flex:none;text-align:center;font-size:30px;font-weight:900;line-height:1}
.hms-cscorers .who b small{font-size:13px}
.hms-cscorers .side p{text-align:center;font-size:17px;font-weight:800}
.hms-cscorers .none{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;font-size:24px;font-weight:900;text-align:center;text-wrap:balance}
.hms-cscorers .none svg{width:76px;height:76px;color:var(--sun)}
@media (min-height:370px){.hms-cscorers .row{height:35px}.hms-cscorers .who{min-height:90px}.hms-cscorers .who .cr{width:56px;height:56px}}
@media (max-width:900px){.hms-cscorers .row i{width:38px}.hms-cscorers .row>u{width:114px;padding:0 6px}.hms-cscorers .row>.wide{font-size:15px;letter-spacing:-.02em}.hms-cscorers .team{gap:5px}.hms-cscorers .row b{width:35px}.hms-cscorers .row .full u{font-size:15px}.hms-cscorers .who .wide{font-size:17px}.hms-cscorers .who{gap:7px;padding:8px}.hms-cscorers .who .cr{width:44px;height:44px}.hms-cscorers .who small{font-size:13px}.hms-cscorers .who b{font-size:26px}}
@media (max-width:740px){.hms-cscorers header{gap:8px}.hms-cscorers header h2{font-size:19px}.hms-cscorers header .go{font-size:15px;padding:0 11px 0 5px}.hms-cscorers header .hms-seg{gap:1px}.hms-cscorers header .hms-seg button{padding:0 7px;font-size:15px}.hms-cscorers header .cr{width:17px;height:17px}
.hms-cscorers .list{padding:5px 6px 6px}.hms-cscorers .top{padding-right:6px;gap:8px}.hms-cscorers .top em{font-size:13px}.hms-cscorers .row{height:30px;padding-right:7px;font-size:13px}.hms-cscorers .row i{width:34px;font-size:14px}.hms-cscorers .medal{width:23px;height:23px}.hms-cscorers .nr{width:22px;height:19px;font-size:12px}.hms-cscorers .row>u{width:88px;padding:0 4px 0 5px;font-size:14px}.hms-cscorers .row>.wide{font-size:12px;letter-spacing:-.03em}.hms-cscorers .team{gap:5px}.hms-cscorers .row .cr{width:18px;height:18px}.hms-cscorers .row .full u{font-size:12px;letter-spacing:-.03em}.hms-cscorers .row b{width:33px;font-size:17px}
.hms-cscorers .side{width:34.5%;padding:8px 9px 10px}.hms-cscorers .side h3{font-size:15px}.hms-cscorers .side h3 svg{width:18px;height:18px}.hms-cscorers .side h3{margin-bottom:5px}
.hms-cscorers .who{display:grid;grid-template:auto auto auto/32px 1fr auto;gap:0 7px;min-height:0;padding:6px 8px}.hms-cscorers .who .cr{grid-area:1/1/3/2;width:32px;height:32px}.hms-cscorers .who div{display:contents}.hms-cscorers .who u{grid-area:1/2/2/4;font-size:17px}.hms-cscorers .who .wide{font-size:14px;line-height:19px;letter-spacing:-.03em}.hms-cscorers .who small{grid-area:2/2/3/4;font-size:12px;white-space:nowrap}.hms-cscorers .who small+small{grid-area:3/3/4/4;align-self:center}
.hms-cscorers .who b{grid-area:3/1/4/3;text-align:left;font-size:24px;margin-top:3px}.hms-cscorers .who b small{display:inline;font-size:14px;margin-left:5px}.hms-cscorers .side p{font-size:15px}}
@media (max-height:350px){.hms-cscorers{gap:6px}.hms-cscorers .top{height:24px}}
`;

// data: { career, own: ready team, league: 1..3 or nothing = the league of the child }
// on: { back() }   to the table, which stays as the child has left it
export function createScorers(node, on) {
  const $ = (sel) => node.querySelector(sel), make = (tag) => node.ownerDocument.createElement(tag);
  const box = $('.scroll');
  let data = null, league = 3;

  function paint(el, team) { el.style.setProperty('--c', team.colors.shirt); el.style.setProperty('--ink', inkOn(team.colors.shirt)); }

  function item(row, i, rows) {
    const team = teamFor(row.id, data.own), player = team.players[row.player], li = make('li'), medal = medalOf(row.place);
    li.className = `${row.mine ? 'me' : ''} ${isCut(rows, i) ? 'cut' : ''}`;
    li.innerHTML = `<span class="sr"></span><div class="row" aria-hidden="true"><i><span class="${medal && `medal ${medal}`}">${row.place}</span></i><span class="nr">${player.nr}</span><u></u><span class="team"></span><b>${row.goals}</b></div>`;
    li.firstChild.textContent = rowText(row, player, team.name);
    li.querySelector('u').textContent = player.name; // typed by a child: text, never HTML
    li.querySelector('u').className = isWide(player.name) ? 'wide' : '';
    paint(li.querySelector('.nr'), team);
    fillTeam(li.querySelector('.team'), team).classList.toggle('full', isWide(team.name, 12));
    return li;
  }
  function card({ title, best }) {
    const el = make('div');
    el.className = title === 'best' ? '' : 'mine';
    el.innerHTML = `<h3>${title === 'star' ? ICONS.star : ICONS.cup}<span></span></h3>`;
    el.querySelector('span').textContent = t(`career.scorers.${title}`);
    if (!best) { const p = make('p'); p.textContent = t('career.scorers.noStar'); el.append(p); return el; }
    const { row, more } = best, team = teamFor(row.id, data.own), player = team.players[row.player], who = make('div'), names = make('div'), sr = make('span');
    who.className = 'who'; who.setAttribute('aria-hidden', 'true'); paint(who, team);
    fillTeam(who, team).lastChild.replaceWith(names);
    const more_ = more ? t('career.scorers.more', { n: more }) : '';
    for (const [tag, text] of [['u', player.name], ['small', title === 'star' ? t('career.place', { n: row.place }) : team.name], more_ && ['small', more_]].filter(Boolean)) { const x = make(tag); x.textContent = text; names.append(x); }
    names.firstChild.className = isWide(player.name) ? 'wide' : '';
    who.insertAdjacentHTML('beforeend', `<b>${row.goals}<small></small></b>`);
    who.querySelector('b small').textContent = t(row.goals === 1 ? 'career.scorers.goal' : 'career.scorers.goals');
    sr.className = 'sr'; sr.textContent = [rowText(row, player, team.name), more_].filter(Boolean).join(' ');
    el.append(sr, who);
    return el;
  }
  function render() {
    if (!data) return;
    const { career, own } = data, home = leagueOf(career);
    for (const b of node.querySelectorAll('[data-league]')) {
      const n = Number(b.dataset.league), on_ = n === league, name = t(`career.league.${n}`), cr = b.firstElementChild;
      b.setAttribute('aria-checked', String(on_)); b.tabIndex = on_ ? 0 : -1;
      b.setAttribute('aria-label', n === home ? t('career.scorers.mine', { league: name }) : name);
      if (n === home) cr.innerHTML = fillTeam(make('div'), teamFor(career.team, own)).firstChild.innerHTML; else cr.replaceChildren(); // the crest shows where the child plays
    }
    const all = topScorers(career, league), rows = shownRows(all), note = noteOf(career), text = note ? t(`career.scorers.${note[0]}`, note[1]) : '', empty = !rows.length;
    $('.list').hidden = $('.side').hidden = empty; $('.none').hidden = !empty;
    $('.none p').textContent = empty ? text || t('career.scorers.none') : '';
    $('.top h3').textContent = t(`career.league.${league}`);
    $('.top em').textContent = text; $('.top em').hidden = empty || !text;
    box.setAttribute('aria-label', `${t('career.scorers.title')}, ${t(`career.league.${league}`)}`);
    $('ol').replaceChildren(...rows.map(item));
    $('.side').replaceChildren(...cardsOf(all, league === home).map(card));
  }
  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.league) { league = Number(b.dataset.league); render(); box.scrollTop = 0; } else if (b?.dataset.do === 'back') on.back();
  });
  return { render, set(next) { data = next; league = next.league || leagueOf(next.career); render(); } };
}
