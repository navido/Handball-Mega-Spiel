// League career: the home screen. The table or the results on the left, the next match on the right.
// After a matchday the results come first. Then the teams move from their old places to the new ones.
import { inkOn } from '../../shared/color.js';
import { dressPair } from '../../shared/team.js';
import { t } from '../../shared/i18n.js';
import { arenaOf, isOver, leagueOf, matchday, nextMatch, overview, played, table } from '../../shared/league.js';
import { STARS } from '../../shared/world.js';
import { ICONS } from '../icons.js';
import { starRow } from '../stars.js';
import { cityOf, createChoice, createLeagues, fillTeam, leaguesHtml, levelHtml, teamFor } from './parts.js';

const GAP = 2; // px between two rows, also in the CSS
const BUS = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M4.500 4h13A3.500 3.500 0 0 1 21 7.500l1 5V17a1 1 0 0 1-1 1h-1.200a2.800 2.800 0 0 1-5.500 0H9.700a2.800 2.800 0 0 1-5.500 0H3a1 1 0 0 1-1-1V6.500A2.500 2.500 0 0 1 4.500 4zM4.500 7v4.500h4V7zm6 0v4.500h4V7zm6 0v4.500h3.200L19 7.800A1 1 0 0 0 18 7z"/></svg>';
const PLACE = { home: ICONS.home, away: BUS }; // where the child plays

// --- Decisions, without DOM ---

// How many rows each team has to move, by id. 2 = it was two rows further down, so it climbs.
export function climbs(before, after) {
  const old = new Map(before.map((r) => [r.id, r.place]));
  return Object.fromEntries(after.map((r) => [r.id, (old.get(r.id) ?? r.place) - r.place]));
}
// Before the first match of a season nobody has earned a place: the teams stand in the order of their names, without places and zones.
export const unranked = (rows, name) => [...rows].sort((a, b) => name(a.id).localeCompare(name(b.id), 'de')).map((r) => ({ ...r, place: null, zone: null }));
// After the first matchday there is no old place to come from, so nothing climbs or falls.
export const hasWay = (career, moved) => !!moved && played(career) > 1;
// Where a list has to stand so that this place is in the middle of the box, as far as the list allows. All in px.
// A whole row is at the top, a cut one only at the bottom: it shows that there is more.
export const scrollFor = (place, rows, row, box) => Math.max(0, Math.min(Math.round(((place - 0.5) * row - box / 2) / row) * row, rows * row - GAP - box));
// Names with a long word get smaller letters beside the large crest, so that the word stays in one piece.
export const isFull = (name) => name.length > 13; // needs the whole width of a row on a small phone
// A child may type only capitals: 13 of them need still smaller letters on a small phone.
export const isWide = (name) => [...name].reduce((sum, c) => sum + (/[\p{Lu}mw]/u.test(c) ? 1 : 0.7), 0) > 12.8;
// Letters are not equally wide: "Blitzfüchse" fits, "Orangenburg" does not.
const widthOf = (word) => [...word].reduce((sum, c) => sum + (/[\p{Lu}mw]/u.test(c) ? 1 : /[fijlrt]/.test(c) ? 0.45 : 0.7), 0);
export const isLong = (name) => name.split(/[\s-]/).some((word) => word.length > 11 || widthOf(word) > 7.3);
// The symbol of a place: up, down, or the cup for the first of league 1.
export const markOf = (row, league) => row.zone || (league === 1 && row.place === 1 ? 'first' : null);
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
// What a screen reader says for a row of the table and for a result.
export function rowText(row, name, league) {
  if (!row.place) return [t('career.table.rowNew', { team: name }), row.mine && t('career.table.you')].filter(Boolean).join(' ');
  const mark = markOf(row, league);
  return [t('career.table.row', { n: row.place, team: name, played: row.played, diff: signed(row.diff), points: row.points }), row.mine && t('career.table.you'), mark && `(${t(`career.table.${mark}`)})`].filter(Boolean).join(' ');
}
export const resultText = ({ goals, place }, first, second) => [place && `${t(`career.${place}`)}.`, t('career.table.result', { home: first, away: second, a: goals[0], b: goals[1] })].filter(Boolean).join(' ');
// How a result is shown: { ids: [left, right], goals: [left, right], place }. The home team stands first. Only in the child's own match
// the child does, as in the match and on the end card. Then place says where it was: 'home' | 'away', otherwise null.
export function sides({ home, away, goals: [a, b], mine }, team) {
  const turned = mine && home !== team;
  return { ids: turned ? [away, home] : [home, away], goals: turned ? [b, a] : [a, b], place: mine ? (turned ? 'away' : 'home') : null };
}
// The match of the child comes first.
export const ownFirst = (matches) => [...matches.filter((m) => m.mine), ...matches.filter((m) => !m.mine)];
// The result for the child: 'win' | 'draw' | 'loss'
export function outcome({ home, goals: [a, b] }, team) {
  const d = home === team ? a - b : b - a;
  return d > 0 ? 'win' : d < 0 ? 'loss' : 'draw';
}
// The way of the child's team: 'climb' | 'fall' | 'same'
export const wayOf = (from, to) => (to < from ? 'climb' : to > from ? 'fall' : 'same');
// What the screen shows first. Without motion the finished table is simply there.
export const firstView = ({ career, moved }, calm) => (moved && played(career) > 0 && !calm ? 'results' : 'table');
// How long the results stay before the table comes, in ms. A tap goes on at once.
export const readingTime = (matches) => 2600 + 250 * matches;

// --- The screen ---

const radio = (attr, value, body) => `<button type="button" role="radio" data-${attr}="${value}">${body}</button>`;

export const tableHtml = `<div class="hms-screen hms-career hms-ctable" data-screen="careerTable" role="dialog" data-l="career.table.title" hidden>
  <header><button type="button" class="round" data-act="career" data-l="career.back">${ICONS.back}</button><h2></h2>
    <div class="hms-seg" role="radiogroup" data-l="career.table.views">${radio('view', 'table', '<span data-t="career.table.title"></span>')}${radio('view', 'results', '<span data-t="career.table.results"></span>')}</div>
    ${leaguesHtml}
    <button type="button" class="round" data-do="euro" data-l="career.cup">${ICONS.euro}</button>
    <button type="button" class="round" data-do="scorers" data-l="career.scorers.title">${ICONS.ball}</button>
    <button type="button" class="round" data-act="quit" data-l="common.menu">${ICONS.home}</button></header>
  <div class="both">
    <div class="list"><div class="top"><h3></h3><em></em><div class="cols" aria-hidden="true"><span data-t="career.table.played"></span><span data-t="career.table.diff"></span><span data-t="career.table.points"></span></div></div>
      <div class="scroll" tabindex="0" role="region"><ol role="list"></ol></div>
      <div class="key" aria-hidden="true"></div></div>
    <div class="next"><small></small><h3></h3><div class="who"></div><p></p>
      <button type="button" class="go" data-do="play">${ICONS.play}<span data-t="career.table.play"></span></button>
      <button type="button" class="go" data-do="end">${ICONS.podium}<span data-t="career.table.end"></span></button>
      <div class="foot"><button type="button" class="level" data-do="level" aria-expanded="false"><span class="st"></span><span></span></button>
        <button type="button" class="room" data-do="cabinet" data-l="career.cabinet.title">${ICONS.cabinet}</button></div>
      <div class="levels" hidden>${levelHtml}</div></div>
  </div>
  <div class="sr" role="status"></div>
</div>`;

export const tableCss = `
/* league career: tables and next match */
.hms-ctable .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hms-ctable header{gap:8px;justify-content:space-between}
.hms-ctable header .round{background:var(--panel)}
.hms-ctable header .hms-seg button{min-height:40px;min-width:0;padding:0 11px;font-weight:800;gap:5px;white-space:nowrap}
.hms-ctable .both{flex:1;min-height:0;display:flex;gap:10px}
.hms-ctable .list,.hms-ctable .next{border-radius:20px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 10px 26px rgba(5,12,40,.5)}
.hms-ctable .list{flex:1;min-width:0;display:flex;flex-direction:column;padding:6px 8px 8px}
.hms-ctable .top{flex:none;display:flex;align-items:center;gap:8px;height:28px;padding:0 10px 2px 8px;white-space:nowrap}
.hms-ctable .top h3{font-size:20px;font-weight:900}
.hms-ctable .top em{font-style:normal;font-size:15px;font-weight:900;display:flex;align-items:center;gap:2px;border-radius:99px;padding:1px 10px 1px 6px;background:#fff;color:var(--navy)}
.hms-ctable .top em:empty{display:none}
.hms-ctable .top em svg{width:16px;height:16px}
.hms-ctable .top .climb{background:#5fe08f}
.hms-ctable .top .win{background:#5fe08f}.hms-ctable .top .win,.hms-ctable .top .draw,.hms-ctable .top .loss{margin-left:auto;padding:1px 11px}
.hms-ctable .cols{margin-left:auto;display:flex;font-size:13px;letter-spacing:-.03em;color:#b9c6f5}
.hms-ctable .cols span,.hms-ctable .num{width:54px;text-align:right;line-height:20px;font-variant-numeric:tabular-nums}
.hms-ctable .scroll{border-radius:9px;overflow-x:hidden;scrollbar-width:none;outline-offset:-3px}
.hms-ctable .scroll::-webkit-scrollbar{display:none}
.hms-ctable .scroll:focus-visible{outline:4px solid var(--sky)}
.hms-ctable li{position:relative}
.hms-ctable ol{list-style:none;padding:0;display:flex;flex-direction:column;gap:${GAP}px;min-height:100%}
/* the place with its symbol stands still, the team beside it moves */
.hms-ctable .row{display:flex;flex:1 0 20px;max-height:44px;border-radius:9px;background:rgba(255,255,255,.05);font-weight:800;line-height:1}
.hms-ctable .many .row{flex:0 0 29px}
.hms-ctable .row i{width:45px;flex:none;display:flex;align-items:center;justify-content:flex-end;gap:3px;padding-right:6px;font-style:normal;font-weight:900;font-variant-numeric:tabular-nums}
.hms-ctable .row i svg{width:15px;height:15px}
.hms-ctable .up{background:rgba(70,214,125,.34)}.hms-ctable .up i svg{color:#6ff0a0}
.hms-ctable .down{background:rgba(255,92,92,.34)}.hms-ctable .down i svg{color:#ff9d9d}
.hms-ctable .first{background:rgba(255,210,63,.3)}.hms-ctable .first i svg{color:var(--sun)}
.hms-ctable .row div{flex:1;min-width:0;display:flex;align-items:center;padding-right:10px;border-radius:9px;background:#2b3a78}
.hms-ctable .row .cr{width:20px;height:20px;margin:0 8px 0 7px}
.hms-ctable .row u{flex:1;line-height:1.25}
.hms-ctable .num.p{font-size:17px;font-weight:900}
.hms-ctable .me{background:var(--sun);color:var(--navy);z-index:1}
.hms-ctable .me i svg{color:var(--navy)}
.hms-ctable .me div{color:var(--navy);background:linear-gradient(#ffe57a,var(--sun));box-shadow:0 2px 8px rgba(0,0,0,.4)}
.hms-ctable .climbing{animation:hms-ctableScroll 1.1s .6s backwards cubic-bezier(.5,0,.2,1)}
.hms-ctable .climbing .row div{animation:hms-ctableClimb 1.1s .6s backwards cubic-bezier(.5,0,.2,1)}
.hms-ctable .climbing .me{animation:hms-ctablePlace .3s 1.5s backwards}
.hms-ctable .top .pop{animation:hms-ctablePop .35s 1.7s backwards cubic-bezier(.2,1.7,.4,1)}
.hms-ctable .key{display:none;gap:16px;padding:5px 8px 0;font-size:13px;color:#d5defc}
.hms-ctable .key span{display:flex;align-items:center;gap:4px}
.hms-ctable .key svg{width:14px;height:14px}.hms-ctable .key .kup svg{color:#6ff0a0}.hms-ctable .key .kdown svg{color:#ff9d9d}.hms-ctable .key .kfirst svg{color:var(--sun)}
/* results */
.hms-ctable .games{gap:3px}
.hms-ctable .game{flex:1 0 21px;max-height:36px;border-radius:9px;background:rgba(255,255,255,.08);font-weight:800}
.hms-ctable .game>div{height:100%;display:flex;align-items:center}
.hms-ctable .tm{flex:1;min-width:0;display:flex;align-items:center;gap:6px;padding:0 7px;line-height:1.25}
.hms-ctable .tm:first-child{flex-direction:row-reverse;text-align:right}
.hms-ctable .game .cr{width:18px;height:18px}
.hms-ctable .game b{flex:none;min-width:52px;text-align:center;font-weight:900;font-variant-numeric:tabular-nums}
.hms-ctable .game.own{flex:1.6 0 56px;max-height:84px;margin-bottom:3px;overflow:hidden;background:#0b1233;box-shadow:inset 0 0 0 3px var(--sun);padding:3px;border-radius:13px}
.hms-ctable .own .tm{height:100%;padding:0 9px;font-weight:900;font-size:16px;line-height:1.1;background:linear-gradient(105deg,rgba(255,255,255,.24),rgba(255,255,255,0) 55%) var(--c);color:var(--ink)}
.hms-ctable .own .tm:first-child{border-radius:10px 0 0 10px}.hms-ctable .own .tm:last-child{border-radius:0 10px 10px 0}
.hms-ctable .own u{white-space:normal;overflow-wrap:anywhere}.hms-ctable .own .long u{font-size:13px}
.hms-ctable .game.own .cr{width:32px;height:32px}
.hms-ctable .game.own b{min-width:112px;font-size:27px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.hms-ctable .game.own b svg{width:20px;height:20px;color:var(--sun)}
.hms-ctable .none{margin:auto;font-size:18px;text-align:center}
.hms-ctable .fresh .game{animation:hms-ctableIn .3s calc(.5s + var(--i)*.09s) backwards ease-out}
.hms-ctable .fresh .own{animation:hms-ctableOwn .4s .1s backwards cubic-bezier(.2,1.5,.4,1)}
/* the next match */
.hms-ctable .next{position:relative;flex:none;width:36%;max-width:330px;padding:9px 12px 8px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:5px;text-align:center}
.hms-ctable .next small{max-width:100%;font-size:14px;color:#b9c6f5}
.hms-ctable .euro{background:linear-gradient(165deg,#7a5a00,rgba(16,26,66,.97) 52%)}.hms-ctable .euro small{color:var(--sun);font-weight:900;white-space:nowrap}
.hms-ctable .next h3{font-size:19px;font-weight:900;line-height:1.1}
.hms-ctable .who{align-self:stretch;display:flex;align-items:center;gap:10px;text-align:left;line-height:1.12;background:linear-gradient(105deg,rgba(255,255,255,.22),rgba(255,255,255,0) 60%) var(--c);color:var(--ink);border-radius:14px;padding:9px 10px;box-shadow:0 4px 0 rgba(0,0,0,.28)}
.hms-ctable .who .cr{width:50px;height:50px}
.hms-ctable .who>div{min-width:0}
.hms-ctable .who u{display:block;white-space:normal;overflow-wrap:anywhere;font-size:20px;font-weight:900}
.hms-ctable .who.long u{font-size:16px}
.hms-ctable .who .city{display:block;font-size:15px}
.hms-ctable .next p{display:flex;align-items:center;gap:7px;font-size:17px;font-weight:900}
.hms-ctable .next p svg{color:var(--sun)}
.hms-ctable .next .go{font-size:26px;white-space:nowrap}
.hms-ctable .next .go:focus-visible{outline-offset:1px}
.hms-ctable .next [data-do=end]{font-size:21px}
.hms-ctable .call{animation:hms-ctableCall .45s 2.300s 4 alternate ease-in-out}
.hms-ctable .next p{max-width:100%}.hms-ctable .next p .fans{display:flex;align-items:center;gap:3px;margin-left:3px;padding:2px 8px 2px 6px;border-radius:99px;background:rgba(255,255,255,.14);font-size:.88em;white-space:nowrap}
.hms-ctable .next p .fans svg{width:18px;height:18px;color:var(--sky)}
.hms-ctable .foot{align-self:stretch;display:flex;align-items:center;justify-content:center}
.hms-ctable .foot .level{margin:0 auto}
.hms-ctable .foot .room{flex:none;min-width:48px;min-height:44px;padding:0;background:none;color:#d5defc}
.hms-ctable .room svg{width:26px;height:26px}
.hms-ctable .level{min-height:44px;padding:0 12px;background:none;font-size:14px;gap:7px;color:#d5defc}
.hms-ctable .level .st{display:flex;color:#4a5890}.hms-ctable .level .st .on{color:var(--sun)}
.hms-ctable .level svg{width:17px;height:17px}
.hms-ctable .level[aria-expanded=true]{background:rgba(255,255,255,.16)}
.hms-ctable .levels{position:absolute;left:6px;right:6px;bottom:56px;z-index:2;border-radius:16px;background:var(--navy);box-shadow:0 0 0 2px var(--sky),0 8px 22px rgba(0,0,0,.6)}
.hms-ctable .levels button{flex:1;min-width:0;padding:.2em 0;font-size:14px}
@media (min-height:370px){.hms-ctable .key:not(:empty){display:flex}.hms-ctable .row .cr{width:22px;height:22px}.hms-ctable .who .cr{width:60px;height:60px}}
@media (max-width:900px){.hms-ctable header h2{font-size:20px;white-space:nowrap}.hms-ctable header .hms-seg button{padding:0 6px}}
@media (max-width:740px){.hms-ctable header h2{display:none}.hms-ctable header{gap:5px}.hms-ctable header .hms-seg{gap:1px}.hms-ctable header .hms-seg button{padding:0 7px;font-size:15px}.hms-ctable .list{padding:5px 6px 6px}
.hms-ctable .row,.hms-ctable .game{font-size:14px}.hms-ctable .cols{font-size:11px;letter-spacing:-.03em}.hms-ctable .row .cr{width:18px;height:18px;margin:0 6px 0 5px}
.hms-ctable .row i{width:38px;padding-right:5px}.hms-ctable .row i svg{width:13px;height:13px}.hms-ctable .row div{padding-right:6px}.hms-ctable .top{padding-right:6px;gap:6px}
.hms-ctable .cols span,.hms-ctable .num{width:46px}.hms-ctable .cols span:first-child,.hms-ctable .num:nth-child(3){width:36px}.hms-ctable .cols span:nth-child(2),.hms-ctable .num:nth-child(4){width:46px}
.hms-ctable .game{font-size:13px}.hms-ctable .game b{min-width:42px}.hms-ctable .tm{padding:0 4px;gap:4px}.hms-ctable .game .cr{width:16px;height:16px}.hms-ctable .game.own b{min-width:78px;font-size:22px}.hms-ctable .game.own .cr{width:25px;height:25px}
.hms-ctable .own .tm,.hms-ctable .own .tm:first-child{flex-direction:column;justify-content:center;gap:1px;padding:0 3px;font-size:14px;text-align:center}.hms-ctable .own u{flex:none;max-width:100%;white-space:nowrap}
.hms-ctable .who .cr{width:40px;height:40px}.hms-ctable .who{padding:7px 6px 7px 8px;gap:7px}.hms-ctable .who u{font-size:16px}.hms-ctable .who.long u{font-size:12px;letter-spacing:-.04em}.hms-ctable .who.long .cr{width:30px;height:30px}.hms-ctable .full u{font-size:12.500px;letter-spacing:-.01em}.hms-ctable .game .full u{font-size:12px;letter-spacing:-.035em}.hms-ctable .row .wide u{font-size:11px;letter-spacing:-.04em}.hms-ctable .who .city{font-size:14px}.hms-ctable .next p{font-size:15px}.hms-ctable .next{padding:8px 9px 5px}
.hms-ctable .next{width:34.5%;gap:3px}.hms-ctable .next small{font-size:13px}.hms-ctable .next .go{font-size:22px}.hms-ctable .next h3{font-size:16px}.hms-ctable .next [data-do=end]{font-size:17px;padding-left:.6em;padding-right:.7em}.hms-ctable .levels button{font-size:12px;letter-spacing:-.04em}}
@media (max-width:600px){.hms-ctable .next [data-do=end]{font-size:15px;gap:5px}.hms-ctable .game:not(.own) .tm{padding:0 2px;gap:3px}.hms-ctable .game:not(.own) b{letter-spacing:-.02em}.hms-ctable .game .full u{font-size:11.500px}.hms-ctable .own .full u{font-size:12px}.hms-ctable .next p{gap:5px}.hms-ctable .next .in{gap:3px;font-size:13px;letter-spacing:-.02em;white-space:nowrap}.hms-ctable .next p .fans{margin:0;padding:0;gap:2px;background:none}.hms-ctable .next p .fans svg{width:16px;height:16px}.hms-ctable header{gap:3px}.hms-ctable header .hms-seg button{padding:0 4px;font-size:14px}}
@media (max-height:350px){.hms-ctable{gap:6px}.hms-ctable .top{height:24px}.hms-ctable .row{flex-basis:18px}.hms-ctable .num{line-height:17px}.hms-ctable .game{flex-basis:20px}.hms-ctable .next .go{min-height:46px;padding-top:.2em;padding-bottom:.24em}.hms-ctable .next p svg{width:20px;height:20px}.hms-ctable .next .level,.hms-ctable .foot .room{min-height:40px}}
@keyframes hms-ctableScroll{from{transform:translateY(var(--shift))}}
@keyframes hms-ctableClimb{from{transform:translateY(calc(var(--way)*(100% + ${GAP}px)))}}
@keyframes hms-ctablePlace{from{background:rgba(255,255,255,.05);color:#fff}}
@keyframes hms-ctablePop{from{transform:scale(.3);opacity:0}}
@keyframes hms-ctableIn{from{opacity:0;transform:translateY(10px)}}
@keyframes hms-ctableOwn{from{opacity:0;transform:scale(.8)}}
@keyframes hms-ctableCall{to{transform:scale(1.07)}}
`;

// data: { career, own: ready team, moved: bool }   moved = a matchday was just played
// on: { play(), end(), scorers(league), euro(), cabinet(), difficulty(d) }   end = to the end of the season, only when isOver(career). difficulty = the child has changed it
export function createTable(node, on) {
  const $ = (sel) => node.querySelector(sel), all = (sel) => [...node.querySelectorAll(sel)];
  const doc = node.ownerDocument, win = doc.defaultView;
  const leagues = createLeagues(node, { pick: (n) => show(view, n), open: () => { if (timer) wait(); } }); // who chooses a league is not hurried by the table
  const box = $('.scroll'), list = $('ol'), level = $('.level'), levels = $('.levels'), status = $('[role=status]');
  // waiting: the move to the new places has not been shown yet. It comes as soon as the child's table is on the screen.
  let data = null, league = 3, view = 'table', waiting = false, timer = 0;
  const choice = createChoice(node, ({ difficulty }) => { on.difficulty(difficulty); renderLevel(); });
  const name = (id) => teamFor(id, data.own).name;
  const mine = () => league === leagueOf(data.career);

  function item(cls, text, html) {
    const li = doc.createElement('li');
    li.className = cls;
    li.innerHTML = `<span class="sr"></span>${html}`;
    li.firstChild.textContent = text;
    return li;
  }
  function paint(el, team) { el.style.setProperty('--c', team.colors.shirt); el.style.setProperty('--ink', inkOn(team.colors.shirt)); }

  function tableRow(r, way) {
    const mark = markOf(r, league), icon = { up: ICONS.up, down: ICONS.down, first: ICONS.cup }[mark] || '';
    const li = item(`row ${mark || ''} ${r.mine ? 'me' : ''}`, rowText(r, name(r.id), league), `<i aria-hidden="true">${icon}${r.place ?? ''}</i><div aria-hidden="true"></div>`);
    const team = fillTeam(li.lastChild, teamFor(r.id, data.own));
    team.insertAdjacentHTML('beforeend', `<span class="num">${r.played}</span><span class="num">${signed(r.diff)}</span><span class="num p">${r.points}</span>`);
    team.classList.toggle('full', isFull(name(r.id))); team.classList.toggle('wide', isWide(name(r.id)));
    li.style.setProperty('--way', way || 0);
    return li;
  }
  function gameRow(m, i) {
    const shown = sides(m, data.career.team), { ids, goals, place } = shown;
    const li = item(`game ${m.mine ? 'own' : ''}`, resultText(shown, ...ids.map(name)), `<div aria-hidden="true"><div class="tm"></div><b>${goals.join(' : ')}${PLACE[place] || ''}</b><div class="tm"></div></div>`);
    li.style.setProperty('--i', i);
    // the kits of the match, so that the two halves never have the same colour
    const kits = m.mine ? dressPair(...ids.map((id) => teamFor(id, data.own))) : null;
    ids.forEach((id, k) => { const el = li.querySelectorAll('.tm')[k], team = teamFor(id, data.own); fillTeam(el, team).classList.toggle('full', isFull(team.name)); el.classList.toggle('long', isLong(team.name)); if (m.mine) paint(el, kits[k]); });
    return li;
  }

  function renderTable(move) {
    const { career, moved } = data, rows = played(career) ? table(career, league) : unranked(table(career, league), name), me = rows.find((r) => r.mine), chip = $('.top em');
    const before = hasWay(career, moved) && me ? table(career, league, played(career) - 1) : null, ways = before ? climbs(before, rows) : {};
    list.className = `${rows.length > 10 ? 'many' : ''}`;
    list.replaceChildren(...rows.map((r) => tableRow(r, ways[r.id])));
    $('.cols').hidden = false;
    $('.top h3').textContent = me?.place ? t('career.place', { n: me.place }) : t(`career.league.${league}`);
    chip.className = ''; chip.replaceChildren();
    if (before) {
      const from = me.place + ways[me.id], way = wayOf(from, me.place);
      status.textContent = t(`career.table.${way}`, { from, to: me.place });
      if (way !== 'same') { chip.innerHTML = `${way === 'climb' ? ICONS.up : ICONS.down}${Math.abs(ways[me.id])}`; chip.className = `${way} ${move ? 'pop' : ''}`; }
    }
    const marks = [...new Set(rows.map((r) => markOf(r, league)).filter(Boolean))];
    $('.key').innerHTML = marks.map((m) => `<span class="k${m}">${{ up: ICONS.up, down: ICONS.down, first: ICONS.cup }[m]}${t(`career.table.${m}`)}</span>`).join('');
    const now = place();
    if (move && before) {
      list.style.setProperty('--shift', `${now - scrollTo(me.place + ways[me.id])}px`); // starts with the old place in the middle
      list.classList.add('climbing');
    }
  }
  function renderResults(fresh) {
    const { career } = data, day = played(career); $('.cols').hidden = true;
    const games = day ? ownFirst(matchday(career, day, league)) : [], own = games.find((m) => m.mine), chip = $('.top em');
    list.className = `games ${fresh ? 'fresh' : ''}`;
    list.replaceChildren(...games.map(gameRow));
    if (!day) { const li = doc.createElement('li'); li.className = 'none'; li.textContent = t('career.table.none'); list.append(li); }
    $('.top h3').textContent = day ? t('career.table.day', { n: day }) : t(`career.league.${league}`);
    chip.className = own ? outcome(own, career.team) : ''; chip.textContent = own ? t(`career.table.${chip.className}`) : '';
    $('.key').replaceChildren();
    box.scrollTop = 0;
  }

  const scrollTo = (n) => { const row = list.firstChild?.offsetHeight + GAP; return scrollFor(n, list.children.length, row, box.clientHeight); };
  // The child's row comes into the middle. While the screen is closed there is nothing to measure: then the observer calls again.
  function place() {
    if (!data || view !== 'table' || !box.clientHeight) return 0;
    const i = [...list.children].findIndex((li) => li.classList.contains('me'));
    return (box.scrollTop = i < 0 ? 0 : scrollTo(i + 1));
  }
  if (win.ResizeObserver) new win.ResizeObserver(place).observe(box);

  function renderLevel() {
    const d = choice.value.difficulty, text = t(`difficulty.${d}`);
    level.children[0].innerHTML = starRow(STARS[d]); level.children[1].textContent = text;
    level.setAttribute('aria-label', t('career.table.level', { level: text }));
  }
  function openLevels(open) { levels.hidden = !open; level.setAttribute('aria-expanded', String(open)); }

  function renderNext(call) {
    const { career, own } = data, next = nextMatch(career), over = isOver(career), { season, place: n, of } = overview(career);
    $('h2').textContent = t('career.seasonNr', { n: season });
    $('.next small').textContent = over ? t('career.seasonNr', { n: season }) : next.competition === 'euro' ? `${t('career.cup')}: ${t(`career.round.${next.round}`)}` : t('career.day', { n: next.day, of });
    $('.next').classList.toggle('euro', next?.competition === 'euro'); // not the league: another colour
    $('.next h3').textContent = t(over ? 'career.table.over' : 'career.table.next');
    const who = $('.who'), id = over ? career.team : next.opponent, team = teamFor(id, own), text = doc.createElement('div'), city = doc.createElement('span');
    fillTeam(who, team); paint(who, team); who.classList.toggle('long', isLong(team.name));
    city.className = 'city'; city.textContent = cityOf(id);
    text.append(who.lastChild, city); who.append(text);
    const p = $('.next p');
    p.innerHTML = `${over ? ICONS.table : next.neutral ? ICONS.euro : PLACE[next.home ? 'home' : 'away']}<span></span>`;
    p.lastChild.textContent = over ? t('career.place', { n }) : next.neutral ? t('career.finalIn', { city: cityOf(arenaOf(career).id) }) : t(next.home ? 'career.home' : 'career.away');
    const home = !over && next.home && !next.neutral; p.className = home ? 'in' : '';
    if (home) { // at home: how full the stadium will be
      const fans = doc.createElement('span'), n = t('career.percent', { n: Math.round(career.fans * 100) });
      fans.className = 'fans'; fans.innerHTML = `${ICONS.fans}<span aria-hidden="true">${n}</span><span class="sr">${t('career.fans', { n })}</span>`;
      p.append(fans);
    }
    for (const [act, off] of [['play', over], ['end', !over]]) { const b = $(`[data-do=${act}]`); b.hidden = off; b.classList.toggle('call', call); }
    level.hidden = over;
  }

  // move: the teams go to their new places. fresh: the results come in one after the other
  function render({ move = false, fresh = false } = {}) {
    if (!data) return;
    for (const b of all('[data-view]')) { const on_ = b.dataset.view === view; b.setAttribute('aria-checked', String(on_)); b.tabIndex = on_ ? 0 : -1; }
    leagues.render(data, league);
    box.setAttribute('aria-label', `${t(view === 'table' ? 'career.table.title' : 'career.table.results')}, ${t(`career.league.${league}`)}`);
    renderNext(move); renderLevel(); choice.render();
    if (view === 'table') renderTable(move); else renderResults(fresh);
  }
  function show(nextView, nextLeague = league) {
    win.clearTimeout(timer); timer = 0;
    view = nextView; league = nextLeague;
    const move = waiting && view === 'table' && mine();
    if (move) waiting = false;
    render({ move });
  }
  const wait = () => { win.clearTimeout(timer); timer = win.setTimeout(() => { timer = 0; if (!node.hidden) show('table'); }, readingTime(data.career.teams / 2)); };

  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!levels.hidden && (!b || (b !== level && (!levels.contains(b) || e.detail > 0)))) openLevels(false); // the arrow keys may try several
    if (!b) { if (timer && e.target.closest('.list')) show('table'); return; } // a tap on the results goes on
    if (b.dataset.view) show(b.dataset.view);
    else if (b === level) { openLevels(levels.hidden); if (!levels.hidden) levels.querySelector('[aria-checked=true]')?.focus({ preventScroll: true }); }
    else if (b.dataset.do) {
      win.clearTimeout(timer); timer = 0;
      // Who comes back from the top scorers finds the screen as it was: a movement that has been shown does not start again.
      for (const c of ['fresh', 'climbing', 'pop', 'call']) node.querySelector(`.${c}`)?.classList.remove(c);
      on[b.dataset.do](league);
    }
  });
  node.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !levels.hidden) { openLevels(false); level.focus(); } });
  box.addEventListener('scroll', () => { if (timer && box.scrollTop > 0) wait(); }); // still reading

  return {
    render: () => render(),
    set(next) {
      win.clearTimeout(timer); timer = 0;
      data = next; league = leagueOf(next.career);
      view = firstView(next, win.matchMedia('(prefers-reduced-motion: reduce)').matches);
      waiting = view === 'results';
      status.textContent = '';
      choice.set(next.career); openLevels(false); leagues.close();
      render({ fresh: waiting });
      if (waiting) wait();
    },
  };
}
