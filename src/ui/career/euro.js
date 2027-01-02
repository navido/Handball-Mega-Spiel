// League career: the Eurotops. The matches of the last round, the four groups with their tables, and the knockout tree.
// After a match of the child the results of this round come first. Then the screen goes on to the groups or the tree.
import { inkOn } from '../../shared/color.js';
import { dressPair } from '../../shared/team.js';
import { t } from '../../shared/i18n.js';
import { cupRound, cupStatus, cupTree, cupWinner, groupTable, isCupOver, ROUNDS, roundsPlayed, winnerOfMatch } from '../../shared/euro.js';
import { seasonEnd } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';
import { climbs, isFull, isWide, outcome, readingTime, resultText, signed } from './table.js';

const GROUP_ROUNDS = ROUNDS.filter((stage) => stage === 'group').length;
const LETTERS = 'ABCD', GAP = 2; // px between two rows, also in the CSS

// --- Decisions, without DOM ---

// What matters now: the groups, and the tree as soon as the knockout teams are known.
export const mainView = (cup) => (cup && roundsPlayed(cup) >= GROUP_ROUNDS ? 'tree' : 'groups');
// What the screen shows first. Without motion nothing changes by itself.
export const firstView = ({ career: { season: { euro } }, moved }, calm) => (moved && euro && roundsPlayed(euro) && !calm ? 'matches' : mainView(euro));
// The round of the view "matches": the last one that was played, or the first one of a new cup
export const shownRound = (cup) => Math.max(1, roundsPlayed(cup));
export const isOwn = (match, team) => match.home === team || match.away === team;
export const groupOf = (cup, team) => cup.groups.findIndex((ids) => ids.includes(team));
// Can this team still be one of the best two? Only the points count, so a team with a small chance keeps it.
export function canReach(rows, team) {
  const me = rows.find((r) => r.id === team), most = me.points + 2 * (GROUP_ROUNDS - me.played);
  return rows.filter((r) => r.points > most).length < 2;
}
// The line about the child -> { key, vars, tone }. tone: 'good' | 'plain' | 'off' (not in the cup)
export function noteOf(career) {
  const { team, season: { euro: cup } } = career, note = (key, tone = 'plain', vars = {}) => ({ key: `career.euro.${key}`, vars, tone });
  const status = cup && cupStatus(cup, team);
  if (!status) return seasonEnd(career)?.euro.qualified ? note('qualified', 'good') : note(cup ? 'goal' : 'soon', 'off');
  const { stage, alive } = status, group = groupOf(cup, team);
  if (stage === 'winner') return note('won', 'good');
  if (!alive) return note(stage === 'final' ? 'second' : 'out');
  if (stage !== 'group') return note(stage, 'good');
  if (!roundsPlayed(cup)) return note('in', 'good', { group: LETTERS[group] });
  const rows = groupTable(cup, group), { place: n, zone } = rows.find((r) => r.id === team);
  return zone ? note('good', 'good', { n }) : note(canReach(rows, team) ? 'need' : 'last', 'plain', { n });
}
// How a match stands in the view "matches": { ids, goals, shootout }, each [left, right]. The child's team stands first, as in the match and in the table.
export function sidesOf({ home, away, goals, shootout }, team) {
  const turn = (pair) => pair && (away === team ? [pair[1], pair[0]] : [...pair]);
  return { ids: turn([home, away]), goals: turn(goals), shootout: turn(shootout) };
}
// The child's match first
export const ownFirst = (matches, team) => [...matches.filter((m) => isOwn(m, team)), ...matches.filter((m) => !isOwn(m, team))];
// The word beside the child's result: key of a text
export function wordOf(match, team) {
  return match.group === null ? `career.euro.${winnerOfMatch(match) !== team ? 'lost' : match.neutral ? 'champion' : 'through'}` : `career.table.${outcome(match, team)}`;
}
// What a screen reader says for a match. names: [home, away], null = nobody knows yet
export function matchText({ goals, shootout }, names) {
  const [home, away] = names.map((name) => name ?? t('career.euro.open'));
  if (!goals) return t('career.euro.versus', { home, away });
  return [resultText({ goals }, home, away), shootout && t('career.shootout', { a: shootout[0], b: shootout[1] })].filter(Boolean).join('. ');
}
// What a screen reader says for a row of a group
export function rowText(row, name, mine, started) {
  const text = started ? t('career.table.row', { n: row.place, team: name, played: row.played, diff: signed(row.diff), points: row.points }) : t('career.table.rowNew', { team: name });
  return [text, mine && t('career.table.you'), started && row.zone && `(${t('career.euro.next')})`].filter(Boolean).join(' ');
}

// --- The screen ---

const radio = (value) => `<button type="button" role="radio" data-view="${value}"><span data-t="career.euro.${value}"></span></button>`;
export const euroHtml = `<div class="hms-screen hms-career hms-ceuro" data-screen="careerEuro" role="dialog" data-l="career.euro.title" hidden>
  <header><button type="button" class="go" data-do="back">${ICONS.back}<span data-t="career.table.title"></span></button><h2 data-t="career.euro.title"></h2>
    <div class="hms-seg" role="radiogroup" data-l="career.euro.views">${['matches', 'groups', 'tree'].map(radio).join('')}</div>
    <button type="button" class="round" data-do="cabinet" data-l="career.cabinet.title">${ICONS.cabinet}</button></header>
  <div class="line"><span class="cr" aria-hidden="true"></span><p class="note" role="status"></p><span class="key">${ICONS.up}<span></span></span></div>
  <div class="scroll" tabindex="0" role="region"></div>
</div>`;

export const euroCss = `
/* league career: Eurotops */
.hms-ceuro .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hms-ceuro header{justify-content:space-between}
.hms-ceuro header .go{min-height:44px;font-size:17px;padding:0 15px 0 8px;gap:3px;border-radius:14px;box-shadow:0 3px 0 var(--sunDeep);white-space:nowrap}
.hms-ceuro header h2{flex:1;padding-left:5px;white-space:nowrap}
.hms-ceuro header .round{background:var(--panel);color:var(--sun)}
.hms-ceuro header .hms-seg button{min-height:40px;min-width:0;padding:0 13px;font-weight:800;white-space:nowrap}
/* the line about the child */
.hms-ceuro .line{flex:none;display:flex;align-items:center;gap:8px;min-height:32px;padding:0 12px 0 8px;border-radius:12px;background:#33458f;font-size:18px;font-weight:900;line-height:1.1}
.hms-ceuro .line>.cr{width:24px;height:24px}.hms-ceuro .line>.cr>svg{width:100%;height:100%}
.hms-ceuro .good{background:#1d8a4c}
.hms-ceuro .off>.cr{color:var(--sun)}
.hms-ceuro .note{flex:1;min-width:0;white-space:nowrap}
.hms-ceuro .key{flex:none;display:flex;align-items:center;gap:3px;font-size:14px;font-weight:800}
.hms-ceuro .key svg{width:15px;height:15px;color:#6ff0a0}.hms-ceuro .good .key svg{color:#fff}
.hms-ceuro .scroll{border-radius:12px;overflow-x:hidden;scrollbar-width:none;outline-offset:-3px}
.hms-ceuro .scroll::-webkit-scrollbar{display:none}
.hms-ceuro .scroll:focus-visible{outline:4px solid var(--sky)}
.hms-ceuro ol{list-style:none;padding:0}
.hms-ceuro section{min-width:0;display:flex;flex-direction:column}
/* no cup in this season */
.hms-ceuro.empty .line{flex:1;flex-direction:column;justify-content:center;gap:16px;font-size:24px;text-align:center;border-radius:20px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%)}
.hms-ceuro.empty .line>.cr{width:84px;height:84px}.hms-ceuro.empty .note{flex:none;white-space:normal;text-wrap:balance}
.hms-ceuro.empty header{justify-content:flex-start}
/* the groups */
.hms-ceuro .groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(min-content,1fr);gap:8px}
.hms-ceuro .groups section{padding:3px 8px 7px;border-radius:14px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 60%)}
.hms-ceuro .groups .mine{box-shadow:inset 0 0 0 3px var(--sun)}
.hms-ceuro .top{flex:none;display:flex;align-items:center;height:23px;padding:0 6px 0 4px;white-space:nowrap}
.hms-ceuro .top h3{flex:1;font-size:16px;font-weight:900}
.hms-ceuro .mine h3{color:var(--sun)}
.hms-ceuro .top span{font-size:12px;letter-spacing:-.04em;color:#b9c6f5;display:flex;justify-content:flex-end}
.hms-ceuro .top span,.hms-ceuro .num{width:46px;flex:none;text-align:right;font-variant-numeric:tabular-nums}
.hms-ceuro .groups ol{flex:1;display:flex;flex-direction:column;gap:${GAP}px}
.hms-ceuro .row{position:relative;display:flex;flex:1 0 20px;max-height:38px;border-radius:8px;background:rgba(255,255,255,.05);font-size:15px;font-weight:800;line-height:1.2}
.hms-ceuro .row i{width:38px;flex:none;display:flex;align-items:center;justify-content:flex-end;gap:3px;padding-right:6px;font-style:normal;font-weight:900}
.hms-ceuro .row i svg{width:14px;height:14px;color:#6ff0a0}
.hms-ceuro .zone{background:rgba(70,214,125,.38)}
.hms-ceuro .row div{flex:1;min-width:0;display:flex;align-items:center;padding-right:6px;border-radius:8px;background:#2b3a78}
.hms-ceuro .row .cr{width:20px;height:20px;margin:0 6px}
.hms-ceuro .row u{flex:1;line-height:1.35}
.hms-ceuro .num.p{font-size:16px;font-weight:900}
.hms-ceuro .row.me{background:var(--sun);color:var(--navy);z-index:1}.hms-ceuro .me i svg{color:var(--navy)}
.hms-ceuro .row.me div{background:linear-gradient(#ffe57a,var(--sun));box-shadow:0 2px 8px rgba(0,0,0,.4)}
.hms-ceuro .climbing .row div{animation:hms-ceuroClimb 1s .5s backwards cubic-bezier(.5,0,.2,1)}
/* the tree */
.hms-ceuro .tree{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 26px;--half:13px;padding:2px 7px 6px;background:linear-gradient(165deg,rgba(42,60,140,.9),rgba(16,26,66,.9) 46%)}
.hms-ceuro .tree h3{flex:none;height:22px;font-size:16px;font-weight:900;text-align:center;line-height:20px;color:#d5defc}
.hms-ceuro .tree ol{flex:1;display:flex;flex-direction:column}
.hms-ceuro .slot{position:relative;flex:1 0 48px;min-height:0;display:flex;flex-direction:column;justify-content:center;--l:#6d7fc4}
.hms-ceuro .duel{position:relative;z-index:1;display:flex;align-items:center;border-radius:11px;background:#22306c;box-shadow:0 0 0 1px rgba(255,255,255,.22);font-weight:800;font-size:15px;line-height:1.15}
.hms-ceuro .slot.me .duel{box-shadow:0 0 0 3px var(--sun)}
.hms-ceuro .pair{flex:1;min-width:0;padding:2px}
.hms-ceuro .tm{display:flex;align-items:center;gap:6px;height:21px;padding:0 6px;border-radius:8px}
.hms-ceuro .tm .cr{width:18px;height:18px}
.hms-ceuro .tm.lost{color:#b3bfec}.hms-ceuro .tm.lost:not(.you) .cr{opacity:.6}
.hms-ceuro .tm.won{background:#3d53a8;font-weight:900}
.hms-ceuro .duel .tm.you{background:linear-gradient(#ffe57a,var(--sun));color:var(--navy)}
.hms-ceuro .tm.open{color:#a9b7ec;font-size:13px;font-weight:700}
.hms-ceuro .tm.open .cr{border-radius:50%;border:2px dashed #7f90d6;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;line-height:1}
.hms-ceuro .tm u{flex:1;line-height:1.35}.hms-ceuro .duel s{flex:none;min-width:22px;text-align:right;text-decoration:none;font-size:18px;font-weight:900;font-variant-numeric:tabular-nums}
/* a shoot-out: its two numbers beside the draw, each in the row of its team, with the sign of the seven-metre throw between them */
.hms-ceuro .toss{flex:none;align-self:stretch;width:24px;margin:2px 2px 2px 0;display:flex;flex-direction:column;align-items:center;justify-content:space-around;border-radius:8px;background:#fff;color:var(--navy);font-size:15px;font-weight:900;line-height:1}
.hms-ceuro .toss svg{width:13px;height:13px;color:#c2410c}
.hms-ceuro .pens{display:flex;align-items:center;justify-content:center;gap:2px;font-size:13px;line-height:1.1;color:var(--sun)}
.hms-ceuro .pens svg{width:15px;height:15px}
/* the lines between the rounds: out of a match, and into the next one. The way of the child is yellow */
.hms-ceuro .slot.out::after{content:"";position:absolute;left:100%;width:var(--half);height:50%;border:0 solid var(--l)}
.hms-ceuro .slot.out:nth-child(odd)::after{top:calc(50% - 1px);border-width:3px 3px 0 0;border-top-right-radius:8px}
.hms-ceuro .slot.out:nth-child(even)::after{bottom:calc(50% - 1px);border-width:0 3px 3px 0;border-bottom-right-radius:8px}
.hms-ceuro .slot.into::before{content:"";position:absolute;right:100%;width:var(--half);top:calc(50% - 1px);height:3px;background:var(--l)}
.hms-ceuro .slot.wayout::after{--l:var(--sun);z-index:1}.hms-ceuro .slot.into.me::before{--l:var(--sun);z-index:1}
/* who has won the cup stands above the final */
.hms-ceuro .last{position:relative}
.hms-ceuro .champ{position:absolute;left:0;right:0;bottom:calc(50% + 27px);display:flex;flex-direction:column;align-items:center;gap:1px;font-weight:900;text-align:center;line-height:1.1}
.hms-ceuro .champ svg{width:46px;height:46px;color:#7f90d6}
.hms-ceuro .champ.there>svg{color:var(--sun);filter:drop-shadow(0 3px 8px rgba(255,210,63,.5))}
.hms-ceuro .champ div{max-width:100%;line-height:1.35;display:flex;align-items:center;gap:5px;font-size:17px}
.hms-ceuro .champ div.full{font-size:16px}.hms-ceuro .champ div.wide{font-size:14px;letter-spacing:-.02em}.hms-ceuro .champ .cr{width:24px;height:24px}.hms-ceuro .champ .cr svg{width:100%;height:100%;filter:none}
.hms-ceuro .champ.you div{color:var(--sun)}
.hms-ceuro .last [data-do=party]{position:absolute;left:50%;top:calc(50% + 50px);transform:translateX(-50%);min-height:44px;padding:0 13px 0 9px;gap:5px;border-radius:14px;background:#fff;color:var(--navy);font-size:16px;font-weight:900;white-space:nowrap}
.hms-ceuro .arrive .tm{animation:hms-ceuroArrive .45s .5s backwards cubic-bezier(.2,1.5,.4,1)}
/* the matches of one round */
.hms-ceuro .games{display:flex;flex-direction:column;padding:4px 8px 8px;border-radius:20px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%)}
.hms-ceuro .games .top{height:26px;gap:8px}.hms-ceuro .games h3{flex:none;font-size:19px}
.hms-ceuro .games em{margin-left:auto;font-style:normal;font-size:15px;font-weight:900;border-radius:99px;padding:1px 11px;background:#fff;color:var(--navy)}
.hms-ceuro .games em.win{background:#5fe08f}.hms-ceuro .games em:empty{display:none}
.hms-ceuro .games ol{flex:1;display:flex;flex-direction:column;justify-content:center;gap:3px}
.hms-ceuro .game{flex:1 0 19px;max-height:42px;display:flex;align-items:center;border-radius:9px;background:rgba(255,255,255,.08);font-weight:800;line-height:1.2}
.hms-ceuro .game>i{width:28px;flex:none;text-align:center;font-style:normal;font-weight:900;color:#b9c6f5}
.hms-ceuro .game .both{flex:1;min-width:0;height:100%;display:flex;align-items:center}
.hms-ceuro .game .tm{flex:1;min-width:0;height:auto;padding:0 7px}
.hms-ceuro .game .tm:first-child{flex-direction:row-reverse;text-align:right}
.hms-ceuro .game .tm.won{background:none}
.hms-ceuro .game b{flex:none;min-width:58px;display:flex;align-items:center;justify-content:center;gap:7px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.hms-ceuro .game.own{flex:1.5 0 52px;max-height:88px;overflow:hidden;padding:3px;border-radius:13px;background:#0b1233;box-shadow:inset 0 0 0 3px var(--sun)}
.hms-ceuro .own .tm{height:100%;font-size:18px;font-weight:900;background:linear-gradient(105deg,rgba(255,255,255,.24),rgba(255,255,255,0) 55%) var(--c);color:var(--ink)}
.hms-ceuro .own .tm:first-child{border-radius:10px 0 0 10px}.hms-ceuro .own .tm:last-child{border-radius:0 10px 10px 0}
.hms-ceuro .game.own .cr{width:34px;height:34px}
.hms-ceuro .game.own b{min-width:112px;font-size:27px;flex-direction:column;gap:0;line-height:1.05}
.hms-ceuro .own .pens{font-size:17px}.hms-ceuro .own .pens svg{width:20px;height:20px}
.hms-ceuro .fresh .game{animation:hms-ceuroIn .3s calc(.5s + var(--i)*.09s) backwards ease-out}
.hms-ceuro .fresh .own{animation:hms-ceuroOwn .4s .1s backwards cubic-bezier(.2,1.5,.4,1)}
@media (max-width:900px){.hms-ceuro .top span,.hms-ceuro .num{width:40px}.hms-ceuro .top span:last-child,.hms-ceuro .num.p{width:48px}.hms-ceuro .row .full u{font-size:14px}.hms-ceuro .duel .full u{font-size:14px;letter-spacing:-.03em}.hms-ceuro .duel .wide u{font-size:12.500px;letter-spacing:-.04em}}
@media (max-width:740px){.hms-ceuro header h2{display:none}.hms-ceuro header{gap:8px}.hms-ceuro header .go{font-size:16px;padding:0 12px 0 6px}.hms-ceuro header .hms-seg button{padding:0 11px;font-size:16px}.hms-ceuro.empty header h2{display:block}
.hms-ceuro .line{font-size:16px;min-height:28px;border-radius:10px}.hms-ceuro .line>.cr{width:20px;height:20px}.hms-ceuro .key{font-size:12px}.hms-ceuro .key svg{width:13px;height:13px}
.hms-ceuro .groups{gap:6px}.hms-ceuro .groups section{padding:2px 5px 5px}.hms-ceuro .groups .top{height:18px}.hms-ceuro .groups h3{font-size:14px}.hms-ceuro .top span{font-size:10.500px;letter-spacing:-.04em}
.hms-ceuro .row{font-size:13px;flex-basis:18px}.hms-ceuro .row i{width:29px;gap:1px;padding-right:4px}.hms-ceuro .row i svg{width:12px;height:12px}.hms-ceuro .row .cr{width:16px;height:16px;margin:0 4px}.hms-ceuro .row div{padding-right:4px}.hms-ceuro .top{padding-right:4px}
.hms-ceuro .top span,.hms-ceuro .num{width:36px}.hms-ceuro .top span:nth-of-type(1),.hms-ceuro .num:nth-of-type(2){width:19px}.hms-ceuro .top span:last-child,.hms-ceuro .num.p{width:42px}.hms-ceuro .num.p{font-size:14px}.hms-ceuro .row .full u{font-size:12px;letter-spacing:-.04em}.hms-ceuro .row .wide u{font-size:11px;letter-spacing:-.04em}
.hms-ceuro .tree{gap:0 14px;--half:7px;padding:1px 5px 4px}.hms-ceuro .tree h3{height:18px;font-size:14px;line-height:16px}.hms-ceuro .slot{flex-basis:44px}
.hms-ceuro .duel{font-size:13px}.hms-ceuro .duel .tm{height:18px;gap:4px;padding:0 3px}.hms-ceuro .tm .cr{width:16px;height:16px}.hms-ceuro .duel .full u{font-size:12px;letter-spacing:-.04em}.hms-ceuro .duel .wide u{font-size:11px;letter-spacing:-.04em}.hms-ceuro .duel .tm.open{font-size:12px}.hms-ceuro .tight .duel u{font-size:12px;letter-spacing:-.04em}.hms-ceuro .tight .duel .wide u{font-size:10px;letter-spacing:-.07em}.hms-ceuro .off .key{display:none}
.hms-ceuro .duel s{min-width:17px;font-size:15px}.hms-ceuro .toss{width:17px;border-radius:6px;font-size:12px}.hms-ceuro .toss svg{width:10px;height:10px}.hms-ceuro .pens{font-size:12px;gap:1px}.hms-ceuro .pens svg{width:13px;height:13px}
.hms-ceuro .champ svg{width:38px;height:38px}.hms-ceuro .champ div{font-size:15px}.hms-ceuro .champ div.full{font-size:13px;letter-spacing:-.02em}.hms-ceuro .champ div.wide{font-size:12px;letter-spacing:-.03em}.hms-ceuro .champ .cr{width:20px;height:20px}
.hms-ceuro .game{font-size:14px}.hms-ceuro .own .tm{font-size:15px}.hms-ceuro .game.own .cr{width:28px;height:28px}.hms-ceuro .game.own b{min-width:88px;font-size:22px}.hms-ceuro .own .pens{font-size:15px}.hms-ceuro .own .pens svg{width:17px;height:17px}}
@media (max-height:350px){.hms-ceuro{gap:6px}.hms-ceuro .games{padding:3px 8px 6px}.hms-ceuro .games ol{gap:2px}.hms-ceuro .game{flex-basis:18px}.hms-ceuro .game u{line-height:1.25}.hms-ceuro .game.own{flex-basis:42px}.hms-ceuro .games .top{height:22px}.hms-ceuro .games h3{font-size:17px}}
@media (min-height:410px){.hms-ceuro .duel .tm{height:25px}.hms-ceuro .champ{bottom:calc(50% + 32px)}.hms-ceuro .champ svg{width:58px;height:58px}}
@keyframes hms-ceuroClimb{from{transform:translateY(calc(var(--way)*(100% + ${GAP}px)))}}
@keyframes hms-ceuroArrive{from{opacity:0;transform:translateX(-18px)}}
@keyframes hms-ceuroIn{from{opacity:0;transform:translateY(10px)}}
@keyframes hms-ceuroOwn{from{opacity:0;transform:scale(.8)}}
`;

// data: { career, own: ready team, moved: bool }   moved = a match of the child in the Eurotops was just played: show the results of this round first
// on: { back(), cabinet(), party() }   back = to the home screen. party = the ceremony again, only when the child has won the cup of this season
export function createEuro(node, on) {
  const $ = (sel) => node.querySelector(sel), doc = node.ownerDocument, win = doc.defaultView, box = $('.scroll');
  const make = (tag, cls = '', text = '') => { const el = doc.createElement(tag); el.className = cls; el.textContent = text; return el; };
  // waiting: the way to the new places has not been shown yet
  let data = null, view = 'groups', waiting = false, timer = 0;
  const team = (id) => teamFor(id, data.own), nameOf = (id) => id && team(id).name;
  const mark = (el, { name }) => { el.classList.toggle('full', isFull(name)); el.classList.toggle('wide', isWide(name) || name.length > 15); return el; };
  const pens = (shootout) => `<span class="pens">${ICONS.seven}${shootout.join(' : ')}</span>`;
  function item(cls, text, html) {
    const li = make('li', cls);
    li.innerHTML = `<span class="sr"></span>${html}`;
    li.firstChild.textContent = text;
    return li;
  }
  function section(title, cls, ...parts) { const el = make('section', cls), h = make('h3', '', title); el.append(h, ...parts); return el; }
  function list(items) { const ol = make('ol'); ol.setAttribute('role', 'list'); ol.append(...items); return ol; }

  // --- groups ---
  function groupCard(cup, g, move) {
    const me = data.career.team, started = roundsPlayed(cup) > 0, rows = groupTable(cup, g), mine = g === groupOf(cup, me);
    const ways = move && roundsPlayed(cup) > 1 ? climbs(groupTable(cup, g, roundsPlayed(cup) - 1), rows) : {};
    const ol = list(rows.map((r) => {
      const on_ = started && r.zone, li = item(`row ${on_ ? 'zone' : ''} ${r.id === me ? 'me' : ''}`, rowText(r, nameOf(r.id), r.id === me, started), `<i aria-hidden="true">${on_ ? ICONS.up : ''}${started ? r.place : ''}</i><div aria-hidden="true"></div>`);
      mark(fillTeam(li.lastChild, team(r.id)), team(r.id)).insertAdjacentHTML('beforeend', `<span class="num">${r.played}</span><span class="num">${signed(r.diff)}</span><span class="num p">${r.points}</span>`);
      li.style.setProperty('--way', ways[r.id] || 0);
      return li;
    }));
    const el = section(t(mine ? 'career.euro.mine' : 'career.euro.group', { n: LETTERS[g] }), mine ? 'mine' : '', ol), top = make('div', 'top');
    el.prepend(top); top.append(el.querySelector('h3'), ...['played', 'diff', 'points'].map((k) => { const s = make('span', '', t(`career.table.${k}`)); s.setAttribute('aria-hidden', 'true'); return s; }));
    return el;
  }

  // --- tree ---
  function seat(id, winner) {
    const el = make('div', `tm ${id === data.career.team ? 'you' : ''} ${winner ? (winner === id ? 'won' : 'lost') : ''}`);
    if (id) return mark(fillTeam(el, team(id)), team(id));
    el.classList.add('open'); el.append(make('span', 'cr', '?'), make('u', '', t('career.euro.open')));
    return el;
  }
  function slot(m, stage, arrive) {
    const winner = m.goals && winnerOfMatch(m), me = data.career.team, own = isOwn(m, me);
    const li = item(`slot ${own ? 'me' : ''} ${m.shootout ? 'tight' : ''} ${stage !== 'final' ? 'out' : ''} ${stage !== 'quarter' ? 'into' : ''} ${winner === me ? 'wayout' : ''} ${arrive ? 'arrive' : ''}`, matchText(m, [m.home, m.away].map(nameOf)),
      `<div class="duel" aria-hidden="true"><div class="pair"></div>${m.shootout ? `<div class="toss"><span>${m.shootout[0]}</span>${ICONS.seven}<span>${m.shootout[1]}</span></div>` : ''}</div>`);
    const seats = [m.home, m.away].map((id) => seat(id, winner));
    if (m.goals) seats.forEach((el, k) => el.append(make('s', '', String(m.goals[k]))));
    li.querySelector('.pair').append(...seats);
    return li;
  }
  function tree(cup, move) {
    const columns = Object.entries(cupTree(cup)).map(([stage, matches]) => {
      const round = ROUNDS.indexOf(stage) + 1;
      return section(t(`career.round.${round}`), stage === 'final' ? 'last' : '', list(matches.map((m) => slot(m, stage, move && round === roundsPlayed(cup) + 1))));
    });
    // The cup stands above the final. It waits for its winner.
    const winner = cupWinner(cup), you = winner === data.career.team, champ = make('div', `champ ${winner ? 'there' : ''} ${you ? 'you' : ''}`), ol = columns[2].lastChild;
    champ.innerHTML = ICONS.euro;
    if (winner) { const who = make('div'); champ.append(make('span', 'sr', `${t('career.euro.winner')}: `), mark(fillTeam(who, team(winner)), team(winner))); }
    ol.firstChild.append(champ);
    if (you) { const b = make('button'); b.type = 'button'; b.dataset.do = 'party'; b.innerHTML = `${ICONS.podium}<span></span>`; b.lastChild.textContent = t('career.euro.party'); ol.firstChild.append(b); }
    return columns;
  }

  // --- matches of one round ---
  function games(cup) {
    const round = shownRound(cup), me = data.career.team, matches = ownFirst(cupRound(cup, round), me), own = matches.find((m) => isOwn(m, me));
    const ol = list(matches.map((m, i) => {
      const mine = m === own, { ids, goals, shootout } = sidesOf(m, me), winner = m.goals && m.group === null && winnerOfMatch(m);
      const li = item(`game ${mine ? 'own' : ''}`, [!mine && m.group !== null && `${t('career.euro.group', { n: LETTERS[m.group] })}.`, matchText({ goals, shootout }, ids.map(nameOf))].filter(Boolean).join(' '),
        `${!mine && m.group !== null ? `<i aria-hidden="true">${LETTERS[m.group]}</i>` : ''}<div class="both" aria-hidden="true"><b>${goals ? goals.join(' : ') : '– : –'}${shootout ? pens(shootout) : ''}</b></div>`);
      const both = li.lastChild, seats = ids.map((id) => seat(id, mine ? null : winner)), kits = mine ? dressPair(...ids.map(team)) : null;
      both.prepend(seats[0]); both.append(seats[1]);
      if (mine) seats.forEach((el, k) => { const { shirt } = kits[k].colors; el.classList.remove('you'); el.style.setProperty('--c', shirt); el.style.setProperty('--ink', inkOn(shirt)); });
      li.style.setProperty('--i', i);
      return li;
    }));
    const top = make('div', 'top'), word = own?.goals ? wordOf(own, me) : '';
    top.append(make('h3', '', t(`career.round.${round}`)), make('em', /win|through|champion/.test(word) ? 'win' : '', word && t(word)));
    return [top, ol];
  }

  // move: the teams go to their new places. fresh: the results come in one after the other
  function render({ move = false, fresh = false } = {}) {
    if (!data) return;
    const { career } = data, cup = career.season.euro, { key, vars, tone } = noteOf(career), line = $('.line'), crest = line.firstChild;
    for (const b of node.querySelectorAll('[data-view]')) { const on_ = b.dataset.view === view; b.setAttribute('aria-checked', String(on_)); b.tabIndex = on_ ? 0 : -1; }
    node.classList.toggle('empty', !cup); $('.hms-seg').hidden = box.hidden = !cup;
    line.className = `line ${tone}`;
    if (tone === 'off') crest.innerHTML = ICONS.euro; else crest.innerHTML = fillTeam(make('div'), team(career.team)).firstChild.innerHTML;
    $('.note').textContent = t(key, vars);
    $('.key').hidden = !cup || view !== 'groups'; $('.key').lastChild.textContent = t(cup && roundsPlayed(cup) ? 'career.euro.next' : 'career.euro.rule');
    box.setAttribute('aria-label', t(`career.euro.${view}`));
    box.className = `scroll ${view === 'matches' ? 'games' : view} ${move ? 'climbing' : ''} ${fresh ? 'fresh' : ''}`;
    box.replaceChildren(...(!cup ? [] : view === 'groups' ? cup.groups.map((_, g) => groupCard(cup, g, move)) : view === 'tree' ? tree(cup, move) : games(cup)));
    box.scrollTop = 0;
  }
  const stop = () => { win.clearTimeout(timer); timer = 0; };
  function show(next) {
    stop(); view = next;
    const move = waiting && view === mainView(data.career.season.euro) && !isCupOver(data.career.season.euro);
    if (move) waiting = false;
    render({ move });
  }
  const goOn = () => show(mainView(data.career.season.euro));
  const wait = () => { stop(); timer = win.setTimeout(() => { timer = 0; if (!node.hidden) goOn(); }, readingTime(cupRound(data.career.season.euro, shownRound(data.career.season.euro)).length)); };

  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { if (timer && box.contains(e.target)) goOn(); return; } // a tap on the results goes on
    if (b.dataset.view) show(b.dataset.view);
    else if (b.dataset.do) {
      stop();
      box.classList.remove('fresh', 'climbing'); for (const el of node.querySelectorAll('.arrive')) el.classList.remove('arrive'); // who comes back sees no movement again
      on[b.dataset.do]();
    }
  });
  box.addEventListener('scroll', () => { if (timer && box.scrollTop > 0) wait(); }); // still reading
  return {
    render: () => render(),
    set(next) {
      stop(); data = next;
      view = firstView(next, win.matchMedia('(prefers-reduced-motion: reduce)').matches);
      waiting = view === 'matches';
      render({ fresh: waiting });
      if (waiting) wait();
    },
  };
}
