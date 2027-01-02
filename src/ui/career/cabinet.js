// League career: the trophy cabinet. Four shelves with everything that the career has won, and beside them a few numbers about it.
// Empty shelves show the outlines of what can be won. Going down is not mentioned anywhere.
import { t } from '../../shared/i18n.js';
import { cupWinner } from '../../shared/euro.js';
import { bestScorer, leagueOf, seasonEnd } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { fillTeam, teamFor } from './parts.js';

const BIG = 3; // so many prizes of one kind stand side by side. With more the newest stays big and the others get small

// --- Decisions, without DOM ---

// What the career has won, the newest first -> [{ season, kind, league }]
// kind: 'euro' (league null) | 'league' = first in league 1 | 'title' = first in league 2 or 3 | 'up' (league = the one that the team goes up to)
// The running season counts at once: a cup before the season is over, a title as soon as it is.
export function trophiesOf(career) {
  const end = seasonEnd(career), { season, history, team } = career;
  const now = { ...end, season: season.nr, euro: season.euro && { stage: cupWinner(season.euro) === team ? 'winner' : null } };
  return [...history, now].reverse().flatMap(({ season: nr, mark, league, place, euro }) => [
    euro?.stage === 'winner' && { season: nr, kind: 'euro', league: null },
    place === 1 && { season: nr, kind: league === 1 ? 'league' : 'title', league },
    mark === 'up' && { season: nr, kind: 'up', league: league - 1 },
  ].filter(Boolean));
}
// The shelves: [{ kind, prizes, empty: [leagues], dense }]. empty = the outlines on it: what was never won. 0 = any league.
export function shelvesOf(prizes) {
  return ['euro', 'title', 'league', 'up'].map((kind) => {
    const mine = prizes.filter((p) => p.kind === kind), dense = mine.length > BIG;
    const empty = kind === 'title' ? [2, 3].filter((n) => !dense && !mine.some((p) => p.league === n)).slice(0, BIG - mine.length) : mine.length ? [] : [0];
    return { kind, prizes: mine, empty, dense };
  });
}
// The best place at the end of a season -> { league, place } or null. A higher league counts more than any place.
export function bestPlace(career) {
  const all = [...career.history, seasonEnd(career)].filter(Boolean);
  return all.reduce((best, { league, place }) => (!best || league < best.league || (league === best.league && place < best.place) ? { league, place } : best), null);
}
// The child's best scorer in one season of the league -> { season, player: 0..6, goals } or null. With the same number the first one stays.
// Seasons of version 5.6 and older know none.
export function recordOf(career) {
  const all = [...career.history.map(({ season, best }) => best && { season, ...best }), { season: career.season.nr, ...bestScorer(career) }].filter((r) => r?.goals);
  return all.reduce((top, r) => (!top || r.goals > top.goals ? r : top), null);
}
// How wide the longest word of a name is, in capital letters. A name may take two lines, but a long word needs smaller letters.
export const widest = (name) => Math.max(...name.split(/[ -]/).map((word) => [...word].reduce((sum, c) => sum + (/[\p{Lu}mw]/u.test(c) ? 1 : 0.7), 0)));
// What a screen reader says for a prize
export const prizeText = ({ season, kind, league }) => t(`career.cabinet.${kind}${kind === 'title' ? league : ''}`, { n: season, league: league && t(`career.league.${league}`) });

// --- The prizes, drawn in a box of 60 x 72. They stand on its lower edge ---

const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const nr = (n, x, y, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}">${n}</text>`;
const star = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, l = i % 2 ? r * 0.45 : r; return `${(x + Math.sin(a) * l).toFixed(1)} ${(y - Math.cos(a) * l).toFixed(1)}`; }).join('L')}z`;
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0z`;

// Each one: the outline for an empty place, from the back to the front, and the picture
// The Eurotops: the same cup as in the ceremony (view/euro-cup.js), silver with handles like a lyre, a blue band and golden stars
const HANDLE = (x) => `M${x(43)} 18C${x(50)} 13 ${x(56)} 17 ${x(55.5)} 28C${x(55)} 42 ${x(47)} 52 ${x(46.3)} 62C${x(46)} 67 ${x(43)} 69 ${x(38)} 69.300`;
const EURO = { ears: `${HANDLE((x) => x)}${HANDLE((x) => 60 - x)}`, bowl: 'M14.500 13.500h31c0 3-2.300 3.500-2.300 8v17c0 9-5.700 13.500-9.700 16.500h-7c-4-3-9.700-7.500-9.700-16.500v-17c0-4.500-2.300-5-2.300-8z', foot: 'M27.500 55h5l.5 5 6.500 5.500h-19L27 60z', base: 'M19.500 66h21l.800 6H18.700z' };
const DISH = { foot: 'M24 52h12l2 13h8v7H14v-7h8z', dish: disc(30, 29, 27) };
const SMALL = { ears: 'M18 31C9 30 9 42 20 44M42 31C51 30 51 42 40 44', foot: 'M28 52h4l1.500 7H37v4H23v-4h3.500z', bowl: 'M18 28H42V38C42 48 36 53 30 53S18 48 18 38z', base: 'M19 72v-7a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v7z' };
const FLAG = { pole: 'M28.500 47h3v21h-3z', foot: 'M18 72a3 3 0 0 1 3-4h18a3 3 0 0 1 3 4z', flag: 'M13 11H47V57L30 47 13 57z' };
const smallCup = (n, [light, main, dark]) => [
  `<path d="${SMALL.ears}" fill="none" stroke="${dark}" stroke-width="3.600"/>`, p(SMALL.foot, dark), p(SMALL.bowl, main), p('M21 30h4v10c0 5 2 9 4 12-5-1-8-6-8-13z', light),
  p('M17 25h26a1.800 1.800 0 0 1 0 4.500H17A1.800 1.800 0 0 1 17 25z', light), nr(n, 31, 46, 15, '#101a42'), p(SMALL.base, '#5b6aa8'), p('M19 66v-1a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v1z', '#8795cf'),
].join('');
const ART = {
  euro: [EURO, [
    `<path d="${EURO.ears}" fill="none" stroke="#7585b0" stroke-width="4.400" stroke-linecap="round"/>`, `<path d="${EURO.ears}" fill="none" stroke="#e9effb" stroke-width="2" stroke-linecap="round"/>`,
    ...[[17, 10, 4], [43, 10, 4], [23, 9.5, 4.600], [37, 9.5, 4.600], [30, 7.600, 7]].map(([x, y, r]) => p(star(x, y, r), '#ffd23f', 'stroke="#c98300" stroke-width=".8" stroke-linejoin="round"')),
    p(EURO.foot, '#8a99c2'), p(EURO.bowl, '#c3cfe8'), p('M37 17h6.500c-.300 2-.300 3-.300 4.500v17c0 9-5.700 13.500-9.700 16.500h-2c4-6 5.500-12 5.500-19z', '#8796bf'), p('M19.500 17h4v21c0 6 2 11 4.500 15-5-3-8.500-7-8.500-14z', '#ffffff'),
    '<path d="M24.500 41c.5 5 2 9 3.500 12M30 41v13M35.500 41c-.5 5-2 9-3.500 12" fill="none" stroke="#6f7fab" stroke-width="1"/>',
    p('M14.500 12.500h31a1.800 1.800 0 0 1 0 3.600h-31a1.800 1.800 0 0 1 0-3.600z', '#f3f6fd'), p('M16.300 29h27.400v10.500H16.300z', '#1b2f9c'), p('M16 27.800h28v2H16zM16 38.800h28v2H16z', '#ffd23f'),
    ...[[21, 34.400, 3], [30, 34.500, 3.800], [39, 34.400, 3]].map(([x, y, r]) => p(star(x, y, r), '#ffd23f')), ...[16.500, 43.500].map((x) => p(disc(x, 18, 2.300), '#ffc629')), ...[6, 54].map((x) => p(disc(x, 36, 2), '#ffc629')),
    p('M25.800 57a4.200 2.900 0 1 0 8.400 0a4.200 2.900 0 1 0-8.400 0z', '#ffc629'), p('M19.500 64.800h21v2h-21z', '#ffd23f'), p(EURO.base, '#1b2f9c'), p('M19.300 67h21.400l.2 1.300H19.100z', '#4660d8'),
  ].join('')],
  league: [DISH, [
    p(DISH.foot, '#a82a46'), p('M24 52h12l.800 6H23.200z', '#6e1830'), p('M14 65h32v2.500H14z', '#e0587a'), p(DISH.dish, '#e79a00'), p(disc(30, 28, 26), '#ffd23f'), p(disc(30, 28, 18.5), '#e79a00'), p(disc(30, 28, 17), '#f4f7ff'),
    p('M30 11a17 17 0 0 1 12 29A21 21 0 0 0 30 11z', '#cfd8ee'), ...Array.from({ length: 10 }, (_, i) => p(disc(+(30 + Math.sin(i * Math.PI / 5) * 22.3).toFixed(1), +(28 - Math.cos(i * Math.PI / 5) * 22.3).toFixed(1), 2.1), i % 2 ? '#fff6c9' : '#e0344f')),
    nr(1, 30, 37, 25, '#101a42'),
  ].join('')],
  title2: [SMALL, smallCup(2, ['#ffffff', '#cdd7ec', '#93a2c6'])],
  title3: [SMALL, smallCup(3, ['#ffd0a6', '#e89a60', '#b3663a'])],
  up: [FLAG, [
    p(FLAG.pole, '#c9d3ee'), p(FLAG.foot, '#8795cf'), p(FLAG.flag, '#27b36a'), p('M13 11h6v42.500L13 57z', '#5fe08f'), p('M9 7h42a2.200 2.200 0 0 1 0 4.500H9A2.200 2.200 0 0 1 9 7z', '#eef2ff'),
    p('M33 14.500 23.500 25H29v6h8v-6h5.500z', '#fff'),
  ].join('')],
};
const ids = ({ kind, league }) => (kind === 'title' ? `title${league}` : kind);
const defs = Object.entries(ART).map(([id, [shape, art]]) => `<g id="hms-ccabinet-${id}">${art}</g><g id="hms-ccabinet-${id}-free">${Object.values(shape).map((d) => `<path d="${d}"/>`).join('')}</g>`).join('');
// The flag also says which league comes next.
const art = (prize) => `<svg class="art" viewBox="0 0 60 72" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><use href="#hms-ccabinet-${ids(prize)}"/>${prize.kind === 'up' ? nr(prize.league, 33, 46, 15, '#fff') : ''}</svg>`;
const free = (id) => `<svg class="art" viewBox="0 0 60 72" preserveAspectRatio="xMidYMax meet"><use href="#hms-ccabinet-${id}-free"/></svg>`;

// --- The screen ---

// The only way on is back. So this button is the main one: it gets the focus when the screen opens.
export const cabinetHtml = `<div class="hms-screen hms-career hms-ccabinet" data-screen="careerCabinet" role="dialog" data-l="career.cabinet.title" hidden>
  <svg class="defs" aria-hidden="true" focusable="false"><defs>${defs}</defs></svg>
  <header><button type="button" class="go" data-do="back">${ICONS.back}<span data-t="career.back"></span></button><h2 data-t="career.cabinet.title"></h2></header>
  <div class="both">
    <div class="side"><div class="team"></div><dl></dl><p class="none" data-t="career.cabinet.none"></p></div>
    <div class="case"><div class="scroll" tabindex="0" role="region" data-l="career.cabinet.title"><div class="cols"><div class="col"></div><div class="col"></div></div></div><i class="more" aria-hidden="true">${ICONS.back}</i></div>
  </div>
</div>`;

export const cabinetCss = `
/* league career: trophy cabinet. --half: a shelf takes half of the height, so a cabinet with few prizes never scrolls. --row: one row of small prizes with its board */
.hms-ccabinet{--wood:#a8673a;--dark:#6d3d1f;--in:#22307a;--board:15px;--half:calc((100vh - 84px - var(--st) - var(--sb))/2);--row:calc((var(--half) - 22px)/2)}
.hms-ccabinet .defs{position:absolute;width:0;height:0}
.hms-ccabinet .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hms-ccabinet header{height:44px}
.hms-ccabinet header h2{padding-left:5px}
.hms-ccabinet header .go{min-height:44px;font-size:17px;padding:0 15px 0 8px;gap:3px;border-radius:14px;box-shadow:0 3px 0 var(--sunDeep);white-space:nowrap}
.hms-ccabinet .both{flex:1;min-height:0;display:flex;gap:10px}
/* the career in a few numbers */
.hms-ccabinet .side{flex:none;width:23%;max-width:210px;display:flex;flex-direction:column;justify-content:space-evenly;gap:6px;padding:8px 10px;text-align:center;border-radius:20px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 46%);box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 10px 26px rgba(5,12,40,.5)}
.hms-ccabinet .team{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:17px;font-weight:900;line-height:1.1}
.hms-ccabinet .team .cr{width:min(21vh,84px);height:min(21vh,84px)}
.hms-ccabinet .team u{max-width:100%;white-space:normal;text-wrap:balance;font-size:min(1em,calc(20vw/var(--wide)))}
.hms-ccabinet dl{display:flex;flex-direction:column;gap:6px}
.hms-ccabinet dl div{padding:3px 6px 4px;border-radius:12px;background:rgba(255,255,255,.1);line-height:1.15}
.hms-ccabinet dt{font-size:13px;color:#d5defc}
.hms-ccabinet dd{font-size:20px;font-weight:900}
.hms-ccabinet dd small{display:block;font-size:14px;font-weight:800;white-space:nowrap}
.hms-ccabinet .none{font-size:16px;font-weight:900;line-height:1.15;color:var(--sun);text-wrap:balance}
/* the cabinet */
.hms-ccabinet .case{flex:1;min-width:0;position:relative;display:flex;padding:8px;border-radius:16px;background:linear-gradient(#c88350,var(--wood) 30%,var(--dark));box-shadow:inset 0 2px 0 rgba(255,255,255,.4),inset 0 0 0 2px rgba(60,28,8,.45),0 10px 26px rgba(5,12,40,.6)}
.hms-ccabinet .scroll{border-radius:7px;background:var(--dark);scrollbar-width:none;overflow-x:hidden}
.hms-ccabinet .scroll::-webkit-scrollbar{display:none}
.hms-ccabinet .scroll:focus-visible{outline:4px solid var(--sky)}
.hms-ccabinet .cols{display:flex;gap:8px;min-height:100%}
.hms-ccabinet .col{flex:1 1 0;min-width:0;display:flex;flex-direction:column}
/* there is more further down */
.hms-ccabinet .more{position:absolute;left:50%;bottom:2px;width:26px;height:24px;margin-left:-13px;display:grid;place-items:center;border-radius:12px;background:var(--sun);color:var(--navy);box-shadow:0 2px 6px rgba(0,0,0,.5);pointer-events:none;opacity:0}
.hms-ccabinet .more svg{width:20px;height:20px;transform:rotate(-90deg)}
.hms-ccabinet .down .more{opacity:1;animation:hms-ccabinetMore .6s 1s 6 alternate backwards ease-in-out}
/* one side is fuller than the other: a closed drawer fills the rest */
.hms-ccabinet .col::after{content:"";flex:1;background:linear-gradient(var(--dark),var(--wood) 12px)}
.hms-ccabinet section{flex:none;min-height:var(--half);display:flex;flex-direction:column;background:linear-gradient(#3a4ba6,var(--in) 22px)}
.hms-ccabinet h3{flex:none;height:22px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:900;line-height:1;white-space:nowrap}
.hms-ccabinet h3 b{padding:2px 7px;border-radius:99px;background:var(--sun);color:var(--navy);font-weight:900}
.hms-ccabinet .place{flex:1;display:flex;justify-content:center;padding:0 5px;background:repeating-linear-gradient(transparent 0 calc(var(--tall) - var(--board)),#d8935e 0 calc(var(--tall) - var(--board) + 2px),var(--wood) 0 calc(var(--tall) - 2px),var(--dark) 0 var(--tall));--tall:calc(var(--row)*2)}
.hms-ccabinet ul{list-style:none;padding:0;display:flex;justify-content:center;min-width:0}
.hms-ccabinet li,.hms-ccabinet .free{position:relative;height:var(--tall);width:calc((var(--tall) - var(--board))*.95);min-width:0;display:flex;flex-direction:column;align-items:center}
.hms-ccabinet .free{padding-bottom:var(--board)}
.hms-ccabinet .art{width:100%;flex:1;min-height:0;position:relative;z-index:1;padding:0 2px;overflow:visible;filter:drop-shadow(0 2px 2px rgba(5,10,40,.5))}
.hms-ccabinet .free .art{fill:#2c3b90;stroke:#93a8f5;stroke-width:1.700;stroke-dasharray:4 3;stroke-linejoin:round;filter:none}
/* the plate on the board: the season */
.hms-ccabinet li>i{position:relative;z-index:1;flex:none;height:var(--board);display:flex;align-items:center;font-style:normal;white-space:nowrap}
.hms-ccabinet li>i b{min-width:20px;padding:0 5px;border-radius:4px;background:linear-gradient(#fff3bd,#f0c850);color:#3b2208;text-align:center;font-size:12px;font-weight:900;line-height:calc(var(--board) - 2px);font-variant-numeric:tabular-nums}
/* many of one kind: rows of small ones, the newest in front of them */
.hms-ccabinet .dense{--tall:var(--row)}
.hms-ccabinet .dense ul{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(calc((var(--row) - var(--board))*.95),1fr));grid-auto-rows:var(--row);align-content:start}
.hms-ccabinet .dense li{width:auto}
.hms-ccabinet .dense li:first-child{grid-area:span 2/span 2;height:auto;margin-left:-5px;padding-left:5px;background:linear-gradient(var(--in),var(--in)) 0 0/100% calc(100% - var(--board)) no-repeat}
/* the newest prize shines */
.hms-ccabinet .new::before{content:"";position:absolute;left:-12%;right:-12%;top:-4%;bottom:var(--board);background:radial-gradient(closest-side,rgba(255,226,122,.7),rgba(255,210,63,.25) 55%,transparent);animation:hms-ccabinetGlow 1.6s 6 alternate backwards ease-in-out}
.hms-ccabinet .new .art{animation:hms-ccabinetDrop .55s backwards cubic-bezier(.2,1.5,.4,1)}
.hms-ccabinet .new span svg{position:absolute;z-index:2;width:22%;height:auto;color:#fff;filter:drop-shadow(0 0 3px #ffd23f);animation:hms-ccabinetStar .7s .5s backwards ease-out}
.hms-ccabinet .new span svg:nth-child(1){left:2%;top:4%}
.hms-ccabinet .new span svg:nth-child(2){right:0;top:34%;width:16%;animation-delay:.7s}
.hms-ccabinet .new span svg:nth-child(3){left:10%;top:56%;width:13%;animation-delay:.9s}
@media (min-height:360px){.hms-ccabinet{--board:18px}.hms-ccabinet li>i b{font-size:14px}.hms-ccabinet h3{font-size:16px}.hms-ccabinet .team{font-size:20px}.hms-ccabinet dt{font-size:14px}.hms-ccabinet dd{font-size:24px}.hms-ccabinet dd small{font-size:16px}.hms-ccabinet .none{font-size:20px}}
@media (max-width:740px){.hms-ccabinet .both{gap:8px}.hms-ccabinet .side{padding:6px}.hms-ccabinet .case{padding:7px}.hms-ccabinet .cols{gap:6px}}
@keyframes hms-ccabinetGlow{from{opacity:.35;transform:scale(.85)}}
@keyframes hms-ccabinetDrop{from{transform:translateY(-30%) scale(.7);opacity:0}}
@keyframes hms-ccabinetMore{from{transform:translateY(-6px)}}
@keyframes hms-ccabinetStar{from{transform:scale(0) rotate(-90deg)}}
`;

// data: { career, own: ready team }
// on: { back() }   to the screen that has opened it
export function createCabinet(node, on) {
  const $ = (sel) => node.querySelector(sel), make = (tag, cls = '', text = '') => { const el = node.ownerDocument.createElement(tag); el.className = cls; el.textContent = text; return el; };
  const box = $('.scroll'), more = () => $('.case').classList.toggle('down', box.scrollHeight - box.clientHeight - box.scrollTop > 8);
  let data = null;

  function item(prize, newest, short) {
    const li = make('li', newest ? 'new' : ''), plate = make('i');
    li.dataset.kind = prize.kind;
    li.innerHTML = `${newest ? `<span aria-hidden="true">${ICONS.star.repeat(3)}</span>` : ''}${art(prize)}`;
    plate.setAttribute('aria-hidden', 'true');
    plate.append(make('b', '', short ? String(prize.season) : t('career.seasonNr', { n: prize.season })));
    li.append(plate, make('span', 'sr', prizeText(prize)));
    return li;
  }
  function shelf({ kind, prizes, empty, dense }, newest) {
    const el = make('section'), h = make('h3', '', t(`career.cabinet.shelf.${kind}`)), place = make('div', `place${dense ? ' dense' : ''}`);
    if (prizes.length > 1) h.append(make('b', '', `${prizes.length}×`));
    if (prizes.length) { const ul = make('ul'); ul.setAttribute('role', 'list'); ul.append(...prizes.map((x, i) => item(x, x === newest, i > 0 && prizes.length >= BIG))); place.append(ul); } else place.append(make('span', 'sr', t('career.cabinet.free')));
    for (const n of empty) { const gap = make('div', 'free'); gap.setAttribute('aria-hidden', 'true'); gap.innerHTML = free(ids({ kind, league: n })); place.append(gap); }
    el.append(h, place);
    return el;
  }
  const fact = (key, value, small) => { const el = make('div'), dd = make('dd', '', value); dd.append(' ', make('small', '', small)); el.append(make('dt', '', t(key)), dd); return el; };
  function render() {
    if (!data) return;
    const { career, own } = data, prizes = trophiesOf(career), best = bestPlace(career), record = recordOf(career);
    const team = teamFor(career.team, own);
    fillTeam($('.team'), team).lastChild.style.setProperty('--wide', widest(team.name).toFixed(1));
    // there is room for two: the best place (in the first season where the team plays now), and the record or the word for an empty cabinet
    $('dl').replaceChildren(
      best ? fact('career.cabinet.best', t('career.place', { n: best.place }), t(`career.league.${best.league}`)) : fact('career.cabinet.now', t(`career.league.${leagueOf(career)}`), t('career.seasonNr', { n: career.season.nr })),
      ...(record && prizes.length ? [fact('career.cabinet.record', team.players[record.player].name, t('career.cabinet.goals', { n: record.goals }))] : []),
    );
    $('.none').hidden = prizes.length > 0;
    const boxes = shelvesOf(prizes).map((s) => shelf(s, prizes[0])), cols = node.querySelectorAll('.col');
    cols[0].replaceChildren(...boxes.slice(0, 2)); cols[1].replaceChildren(...boxes.slice(2));
    more();
  }
  box.addEventListener('scroll', more);
  new (node.ownerDocument.defaultView.ResizeObserver)(more).observe(box); // also when the screen opens: set() comes before it is visible
  node.addEventListener('click', (e) => { if (e.target.closest('[data-do=back]')) on.back(); });
  return { render, set(next) { data = next; render(); box.scrollTop = 0; } };
}
