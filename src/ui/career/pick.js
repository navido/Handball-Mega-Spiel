// League career: start a new one. Two short pages: first the team (54 clubs or the own one), then the length of the season and the difficulty.
import { t } from '../../shared/i18n.js';
import { CLUBS, OWN } from '../../shared/clubs.js';
import { crestSvg } from '../../shared/crest.js';
import { inkOn } from '../../shared/color.js';
import { LEAGUES, LENGTHS } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { cityOf, createChoice, fillTeam, levelHtml, teamFor } from './parts.js';

// What the grid shows for one league: the own team is always there and always first.
export const teamsIn = (league) => [OWN, ...CLUBS.filter((c) => c.league === league).map((c) => c.id)];
// The team that the tab key reaches: the chosen one, or the first one when the chosen one is in another league.
export const tabStop = (league, team) => (teamsIn(league).includes(team) ? team : OWN);
// The time of a season in words for children: minutes below one hour, then only full hours. -> [key, variables]
export function timeText(minutes) {
  const hours = Math.floor(minutes / 60);
  return hours < 1 ? ['career.pick.minutes', { n: minutes }] : hours < 2 ? ['career.pick.hour', {}] : ['career.pick.hours', { n: hours }];
}
// One dot for each match, so that the length can be seen without reading. The second half of home and away has another colour.
export const matchDots = ({ matches, legs }) => Array.from({ length: matches }, (_, i) => (legs === 2 && i >= matches / 2 ? 'back' : 'there'));
// A double tap on "next" must not press the start button, which is at the same place on the second page.
export const TURN_GUARD = 350;
export const isTooSoon = (turnedAt, { detail, timeStamp }) => detail > 0 && timeStamp - turnedAt < TURN_GUARD;

const SUGGESTED = LENGTHS[0]; // the shortest season
const clock = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.500l3.500 2"/></svg>';
// createChoice() in parts.js fills the first two children: the matches and the teams.
const lengthCard = (l) => `<button type="button" role="radio" data-length="${l.id}"><b></b><small></small><span class="dots" aria-hidden="true">${matchDots(l).map((c) => `<i class="${c}"></i>`).join('')}</span>`
  + `<span class="time" data-time="${l.minutes}">${clock}<span></span></span>${l === SUGGESTED ? '<em data-t="career.pick.tip"></em>' : ''}</button>`;

export const pickHtml = `<div class="hms-screen hms-career hms-cpick" data-screen="careerPick" role="dialog" data-l="career.pick.title" hidden>
<div class="page team" data-page="team" role="group" data-l="career.pick.title">
  <div class="left">
    <header><button type="button" class="round" data-act="career" data-l="career.back">${ICONS.back}</button><h2 data-t="career.pick.title"></h2></header>
    <div class="hms-seg" role="radiogroup" data-l="career.pick.leagues">${LEAGUES.map((n) => `<button type="button" role="radio" data-from="${n}"><span data-t="career.league.${n}"></span></button>`).join('')}</div>
    <div class="scroll" role="radiogroup" data-l="career.pick.title">${[OWN, ...CLUBS.map((c) => c.id)].map((id) => `<button type="button" role="radio" data-club="${id}"></button>`).join('')}</div>
  </div>
  <div class="card">
    <div class="mine"><span class="cr"></span><b></b><span class="city"></span></div>
    <p data-t="career.pick.start"></p>
    <button type="button" class="go" data-do="next">${ICONS.play}<span data-t="career.pick.next"></span></button>
  </div>
</div>
<div class="page season" data-page="season" role="group" data-l="career.pick.season" hidden>
  <header><button type="button" class="round" data-do="team" data-l="career.pick.other">${ICONS.back}</button><h2 data-t="career.pick.season"></h2><div class="chip"></div></header>
  <div class="lengths" role="radiogroup" data-l="career.pick.season">${LENGTHS.map(lengthCard).join('')}</div>
  <div class="foot">${levelHtml}<button type="button" class="go" data-do="create">${ICONS.play}<span data-t="career.pick.go"></span></button></div>
</div>
</div>`;

export const pickCss = `
/* league career: a new career. First the team, then the season */
.hms-cpick.hms-career{padding:0}
.hms-cpick .page{flex:1;min-height:0;display:flex;animation:hms-in .2s ease-out}
.hms-cpick .left{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px;padding:calc(8px + var(--st)) 10px 0 var(--sl)}
.hms-cpick .left .hms-seg{flex:none}
.hms-cpick .left .hms-seg button{flex:1;min-width:0;min-height:44px;padding:0 4px;font-weight:900}
/* the lower edge fades out: there is more to scroll */
.hms-cpick .scroll{display:grid;grid-template-columns:repeat(auto-fill,minmax(95px,1fr));grid-auto-rows:minmax(68px,max-content);align-content:start;gap:7px;margin:0 -5px;padding:5px 5px calc(22px + var(--sb));
-webkit-mask-image:linear-gradient(#000 calc(100% - 24px),transparent);mask-image:linear-gradient(#000 calc(100% - 24px),transparent)}
.hms-cpick [data-club]{min-width:0;flex-direction:column;gap:3px;padding:5px 2px 4px;border-radius:14px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 70%);touch-action:pan-y}
.hms-cpick [data-club] .cr{width:38px;height:38px}
.hms-cpick [data-club] small{max-width:100%;font-size:12px;font-weight:800;line-height:1.15;white-space:nowrap}
.hms-cpick [data-club=own]{grid-column:span 2;flex-direction:row;justify-content:flex-start;gap:9px;padding:5px 10px;text-align:left;box-shadow:inset 0 0 0 3px var(--sun)}
.hms-cpick [data-club=own] .cr{width:46px;height:46px}
.hms-cpick [data-club=own] div{min-width:0;display:flex;flex-direction:column}
.hms-cpick [data-club=own] small{font-size:13px;color:var(--sun)}
.hms-cpick [data-club=own] u{font-weight:900}
.hms-cpick [data-club][aria-checked=true]{background:linear-gradient(#ffe57a,var(--sun));color:var(--navy)}
.hms-cpick [data-club][aria-checked=true] small{color:inherit}
/* the chosen team */
.hms-cpick .card{width:37%;max-width:340px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px;text-align:center;padding:calc(12px + var(--st)) var(--sr) calc(14px + var(--sb)) 14px;background:linear-gradient(#1d2b6b,#101a42 55%);box-shadow:-8px 0 22px rgba(5,15,45,.5);animation:hms-panel .26s ease-out}
.hms-cpick .mine{align-self:stretch;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px;border-radius:20px;color:var(--ink);background:linear-gradient(155deg,rgba(255,255,255,.3),rgba(255,255,255,0) 60%) var(--c);box-shadow:inset 0 0 0 2px rgba(255,255,255,.25),0 4px 0 rgba(0,0,0,.28)}
.hms-cpick .mine .cr{width:min(34vh,150px);height:min(34vh,150px)}
.hms-cpick .mine b{max-width:100%;font-size:clamp(20px,2.900vw,26px);font-weight:900;line-height:1.05;overflow-wrap:anywhere}
.hms-cpick .mine .city{font-size:17px;font-weight:800}
.hms-cpick .mine.turn .cr{animation:hms-land .25s ease-out}
.hms-cpick .card p{font-size:16px;font-weight:800;line-height:1.15;color:var(--sun);text-wrap:balance}
.hms-cpick .card .go{font-size:24px}
/* the season */
.hms-cpick .season{flex-direction:column;gap:10px;padding:calc(8px + var(--st)) var(--sr) calc(14px + var(--sb)) var(--sl)}
.hms-cpick .chip{margin-left:auto;min-width:0;display:flex;align-items:center;gap:8px;padding:5px 14px 5px 8px;border-radius:16px;background:var(--panel);font-size:17px;font-weight:900}
.hms-cpick .chip .cr{width:34px;height:34px}
.hms-cpick header h2{flex:none}
.hms-cpick .lengths{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding-top:8px}
.hms-cpick .lengths button{position:relative;min-width:0;flex-direction:column;justify-content:space-evenly;gap:2px;padding:8px 4px;border-radius:18px;background:linear-gradient(165deg,rgba(42,60,140,.97),rgba(16,26,66,.97) 60%)}
.hms-cpick .lengths b{font-size:clamp(21px,3vw,27px);white-space:nowrap;font-weight:900;line-height:1.05}
.hms-cpick .lengths small{display:flex;align-items:center;min-height:2.3em;font-size:clamp(13px,1.700vw,16px);line-height:1.15;max-width:9em}
.hms-cpick .dots{--dot:clamp(8px,1.450vw,14px);display:grid;grid-template-columns:repeat(9,var(--dot));grid-template-rows:repeat(4,var(--dot));gap:clamp(3px,.5vw,5px)}
.hms-cpick .dots i{border-radius:50%;background:var(--sky)}
.hms-cpick .dots .back{background:#ff9f5a}
.hms-cpick .time{display:flex;align-items:center;gap:4px;font-size:clamp(13px,1.700vw,16px);font-weight:800;white-space:nowrap}
.hms-cpick .time{max-width:100%}.hms-cpick .time span{min-width:0}.hms-cpick .time svg{flex:none;width:1.150em;height:1.150em}
.hms-cpick .lengths em{position:absolute;left:50%;top:-10px;transform:translateX(-50%);padding:2px 11px;border-radius:99px;background:#1f9d55;box-shadow:0 0 0 2px #fff;color:#fff;font-style:normal;font-size:14px;font-weight:900;line-height:1.2;white-space:nowrap}
.hms-cpick .lengths [aria-checked=true]{background:linear-gradient(#ffe57a,var(--sun));color:var(--navy)}
.hms-cpick .lengths [aria-checked=true] .there{background:#1478d4}
.hms-cpick .lengths [aria-checked=true] .back{background:#d2481a}
.hms-cpick .foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px}
/* "legend" stays in the row of the other three: a second row has no room here */
.hms-cpick .foot .hms-diff{flex-wrap:nowrap}
.hms-cpick .foot .hms-diff button{min-width:min(5.400em,14.500vw);padding:.2em .3em}
.hms-cpick.hms-career .foot .hms-diff button[data-v=legend]{flex:none;flex-direction:column;gap:.1em}
.hms-cpick .foot .go{font-size:24px;white-space:nowrap}
@media (max-width:640px){.hms-cpick h2{font-size:22px}.hms-cpick .mine b{font-size:18px}.hms-cpick .lengths b{font-size:19px}.hms-cpick .foot .go,.hms-cpick .card .go{font-size:21px}.hms-cpick .foot .hms-diff{font-size:14px}}
@media (max-height:350px){.hms-cpick .left{gap:5px}.hms-cpick .card p{font-size:15px}}
`;

// data: { slot, own: ready team, difficulty: the first choice }
// on: { start(slot, { team, teams, legs, difficulty }) }   the back button of the first page needs nothing: data-act="career"
export function createPick(node, on) {
  const $ = (sel) => node.querySelector(sel), all = (sel) => [...node.querySelectorAll(sel)], grid = $('.scroll');
  let data = null, team = OWN, league = LEAGUES[0], page = 'team', turnedAt = -Infinity;
  const choice = createChoice(node);
  const mark = (b, on_, stop = on_) => { b.setAttribute('aria-checked', String(on_)); b.tabIndex = stop ? 0 : -1; };

  // Names and crests: only when the data or the language changes.
  function fill() {
    for (const b of all('[data-club]')) {
      const id = b.dataset.club, club = teamFor(id, data.own), city = cityOf(id);
      if (id === OWN) {
        b.innerHTML = `<span class="cr">${crestSvg(club.crest)}</span><div><small></small><u></u></div>`;
        b.querySelector('u').textContent = club.name;
      } else b.innerHTML = `<span class="cr">${crestSvg(club.crest)}</span><small></small>`;
      b.querySelector('small').textContent = city;
      b.setAttribute('aria-label', `${club.name}, ${city}`);
    }
    for (const s of all('[data-time]')) s.lastElementChild.textContent = t(...timeText(Number(s.dataset.time)));
    choice.render();
  }
  function update() {
    const club = teamFor(team, data.own), shown = teamsIn(league), stop = tabStop(league, team), card = $('.mine');
    for (const b of all('[data-from]')) mark(b, Number(b.dataset.from) === league);
    for (const b of all('[data-club]')) { const id = b.dataset.club; b.hidden = !shown.includes(id); mark(b, id === team, id === stop); }
    for (const p of all('[data-page]')) p.hidden = p.dataset.page !== page;
    card.style.setProperty('--c', club.colors.shirt); card.style.setProperty('--ink', inkOn(club.colors.shirt));
    $('.mine .cr').innerHTML = crestSvg(club.crest);
    $('.mine b').textContent = club.name;
    $('.mine .city').textContent = cityOf(team);
    fillTeam($('.chip'), club);
  }
  const render = () => { if (data) { fill(); update(); } };
  function turn(to, time) {
    page = to; turnedAt = time; update();
    $(`[data-page=${to}] .go`).focus({ preventScroll: true });
  }
  const act = {
    next: (e) => turn('season', e.timeStamp),
    team: (e) => turn('team', e.timeStamp),
    create: () => on.start(data.slot, { team, ...choice.value }),
  };

  // Comes before all other listeners of the page, also those of createChoice() and of data-act.
  node.addEventListener('click', (e) => { if (isTooSoon(turnedAt, e)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  node.addEventListener('click', (e) => {
    const b = e.target.closest('[data-club],[data-from],[data-do]');
    if (!b || !data) return;
    if (b.dataset.do) act[b.dataset.do](e);
    else if (b.dataset.from) { league = Number(b.dataset.from); update(); grid.scrollTop = 0; }
    else if (b.dataset.club !== team) {
      team = b.dataset.club; update();
      const card = $('.mine'); card.classList.remove('turn'); void card.offsetWidth; card.classList.add('turn'); // restarts the short animation
    }
  });
  return {
    render,
    set(next) {
      data = next; team = OWN; league = LEAGUES[0]; page = 'team'; turnedAt = -Infinity;
      choice.set({ teams: SUGGESTED.teams, legs: SUGGESTED.legs, difficulty: next.difficulty || 'easy' });
      render();
      node.ownerDocument.defaultView.requestAnimationFrame(() => { grid.scrollTop = 0; }); // a hidden element cannot scroll
    },
  };
}
