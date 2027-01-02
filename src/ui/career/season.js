// League career: the end of a season. On the left what happened to the child's team, on the right the other teams and the next season.
// There are four moods (data-mood): champion, up, stay, down. Only the first two have a party. Going down is never a punishment.
import { t } from '../../shared/i18n.js';
import { crestSvg } from '../../shared/crest.js';
import { LEAGUES, LENGTHS, overview, seasonEnd } from '../../shared/league.js';
import { ICONS } from '../icons.js';
import { createChoice, fillTeam, lengthHtml, levelHtml, teamFor } from './parts.js';

const NEAR = 3; // up to this place the child was close to the goal
const PARTY = { champion: { confetti: 34, falling: 14, stars: 5 }, up: { confetti: 24, falling: 9, stars: 3 } };

// What the left side tells. end = seasonEnd(career)
// euro.qualified: the child plays in the Eurotops of the next season, the best news that there is.
// -> { mood, title, sub: keys of texts, from, to: leagues, confetti, falling, stars: numbers of elements }
export function story({ mark, place, league, nextLeague, euro }) {
  const top = !!euro?.qualified, text = mark !== 'stay' ? mark : top ? 'euro' : place <= NEAR ? 'near' : mark;
  return { mood: mark, title: `career.season.mark.${text}`, sub: `career.season.sub.${top ? 'euro' : text}`, from: league, to: nextLeague, ...(PARTY[mark] || { confetti: 0, falling: 0, stars: 0 }) };
}
// What the right side tells: who goes where. champion is null when it is the child, because the left side says so.
// Who rests and who comes back (10 teams) is left out: it only raises questions, and the table of the next season shows who plays.
export const newsOf = (end, team) => ({
  champion: end.champion === team ? null : end.champion,
  moves: [['up', 1, end.up[2]], ['down', 2, end.down[1]], ['up', 2, end.up[3]], ['down', 3, end.down[2]]].map(([way, to, ids]) => ({ way, to, ids })),
});
// Places for n pieces of confetti around the crest, in percent of its size from its middle. They leave the crest and the texts below it free.
export const ring = (n) => Array.from({ length: n }, (_, i) => {
  const side = i % 2 ? 1 : -1, low = (i * 0.5698) % 1; // both factors together spread the pieces evenly
  return { x: side * Math.round(62 + ((i * 0.7549) % 1) * 56), y: Math.round(-66 + low * 112), turn: (i * 67) % 180, late: (i % 6) * 40 };
});

const COLORS = ['#ffd23f', '#ff5d73', '#5fe08f', '#8fd0ff', '#ffffff', '#d58bff'];

export const seasonHtml = `<div class="hms-screen hms-career hms-cseason" data-screen="careerSeason" role="dialog" data-l="career.season.label" hidden>
  <div class="me"><div class="sky" aria-hidden="true"></div>
    <button type="button" class="round" data-act="career" data-l="career.back">${ICONS.back}</button><button type="button" class="round" data-act="quit" data-l="common.menu">${ICONS.home}</button>
    <div class="txt" id="hms-cseason-me"><p class="nr"></p>
      <div class="pic" aria-hidden="true"><i class="rays"></i><div class="bits"></div><span class="badge"></span><div class="arc"></div><ol class="way">${LEAGUES.map((n) => `<li data-n="${n}">${n}</li>`).join('')}<li class="now"></li></ol></div>
      <h2 class="ink"></h2><p class="sub ink"></p><p class="name"></p><p class="sum"><b></b><b></b></p></div></div>
  <div class="next"><div class="news scroll"><p class="best"></p><div class="moves"></div></div>
    ${lengthHtml}${levelHtml}<button type="button" class="go" data-do="next" aria-describedby="hms-cseason-me">${ICONS.play}<span data-t="career.season.go"></span></button></div>
</div>`;

export const seasonCss = `
/* league career: end of a season. --u is the size of the crest */
.hms-cseason{--u:min(32vh,19vw);--glow:rgba(143,208,255,.34);flex-direction:row;gap:12px;background:linear-gradient(90deg,rgba(16,26,66,.62),rgba(16,26,66,.86) 52%)}
.hms-cseason[data-mood=champion]{--glow:rgba(255,210,63,.6);background:linear-gradient(90deg,rgba(120,72,0,.66),rgba(16,26,66,.88) 52%)}
.hms-cseason[data-mood=up]{--glow:rgba(95,224,143,.5);background:linear-gradient(90deg,rgba(8,92,84,.68),rgba(16,26,66,.88) 52%)}
.hms-cseason .me{position:relative;flex:1;min-width:0;display:flex;align-items:center;justify-content:center;text-align:center}
.hms-cseason .txt{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(1.9vh,8px)}
.hms-cseason .txt>*{position:relative;z-index:1;flex:none}
.hms-cseason .nr{font-size:15px;line-height:1.15;color:#dbe4ff;max-width:calc(100% - 104px);text-wrap:balance} /* between the two buttons */
/* the way out: quiet, in the upper corners beside the title */
.hms .hms-cseason .round{position:absolute;z-index:2;top:0;left:0;background:rgba(16,26,66,.55);color:#dbe4ff}
.hms .hms-cseason .round[data-act=quit]{left:auto;right:0}
.hms-cseason .txt>.pic{z-index:0;width:var(--u);height:var(--u);flex:none;margin:calc(var(--u)*.06) 0 calc(var(--u)*.05)}
.hms-cseason[data-mood=champion] .pic,.hms-cseason[data-mood=up] .pic{margin-top:calc(var(--u)*.27)} /* room for the stars */
.hms-cseason .pic>*{position:absolute}
.hms-cseason .rays{inset:-62%;border-radius:50%;background:radial-gradient(circle,var(--glow),transparent 66%)}
.hms-cseason .rays::before{content:none;position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(var(--glow) 0 10deg,transparent 10deg 24deg);-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%);animation:hms-cseasonRays 50s linear infinite}
.hms-cseason[data-mood=champion] .rays::before,.hms-cseason[data-mood=up] .rays::before{content:""}
.hms-cseason .badge{inset:0;animation:hms-cseasonCrest .5s backwards cubic-bezier(.2,1.5,.4,1)}
.hms-cseason .badge svg{width:100%;height:100%}
.hms-cseason .bits{left:50%;top:50%}
.hms-cseason .bits i{position:absolute;left:calc(var(--x)*var(--u)/100);top:calc(var(--y)*var(--u)/100);width:9px;height:6px;margin:-3px;border-radius:2px;background:var(--c);transform:rotate(var(--turn));animation:hms-cseasonBurst .9s calc(.25s + var(--late)) backwards cubic-bezier(.1,.8,.3,1)}
.hms-cseason .bits i:nth-child(3n){width:7px;height:7px;border-radius:50%}
/* falling confetti is over after a few rounds. Without animation it is not there */
.hms-cseason .sky{position:absolute;inset:calc(-8px - var(--st)) 0 calc(-8px - var(--sb)) calc(0px - var(--sl));overflow:hidden}
.hms-cseason .sky i{position:absolute;top:-14px;left:var(--x);width:9px;height:12px;border-radius:2px;background:var(--c);animation:hms-cseasonFall 3.6s var(--late) 4 linear}
.hms-cseason .arc{inset:0;color:var(--sun)}
.hms-cseason .arc span{position:absolute;left:50%;top:50%;width:0;height:0;transform:rotate(var(--a)) translateY(calc(var(--u)*-.63))}
.hms-cseason .arc svg{width:calc(var(--u)*.24);height:calc(var(--u)*.24);margin:calc(var(--u)*-.12);filter:drop-shadow(0 2px 0 var(--sunDeep));animation:hms-star .35s calc(.45s + var(--late)) backwards ease-out}
/* the way through the leagues: the yellow one is where the team plays next */
.hms-cseason .way{z-index:1;--s:calc(var(--u)*.3);right:calc(100% + var(--u)*.28);top:50%;margin-top:calc(var(--s)*-1.5 - 5px);padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}
.hms-cseason .way li{width:var(--s);height:var(--s);border-radius:50%;display:grid;place-items:center;font-size:calc(var(--s)*.56);line-height:1;font-weight:900;color:#c9d6ff;background:#1b2757;box-shadow:inset 0 0 0 2px rgba(255,255,255,.28)}
.hms-cseason .way .to{color:var(--navy);position:relative;z-index:1;background:none;box-shadow:none}
.hms-cseason .way .now{position:absolute;left:0;top:calc((var(--to) - 1)*(var(--s) + 5px));background:var(--sun);box-shadow:0 0 0 3px rgba(255,210,63,.35);animation:hms-cseasonWay .7s .7s backwards cubic-bezier(.5,0,.2,1)}
.hms-cseason h2{max-width:100%;white-space:nowrap;font-size:min(5.2vw,11vh,42px);line-height:1.05;color:#fff}
.hms-cseason[data-mood=champion] h2,.hms-cseason[data-mood=up] h2{color:var(--sun);font-size:min(5.6vw,12vh,48px);animation:hms-prize .4s .3s backwards ease-out}
.hms-cseason .sub{font-size:min(5.3vh,21px);font-weight:800;line-height:1.15;max-width:15em;text-wrap:balance}
.hms-cseason .cup{display:flex;align-items:center;gap:.4em;max-width:none;padding:.25em .9em .3em .5em;border-radius:99px;font-size:min(5vh,2.25vw,18px);white-space:nowrap;background:linear-gradient(100deg,#5a35ee,#e0389c);box-shadow:0 0 0 3px var(--sun),0 4px 14px rgba(0,0,0,.45);text-align:left;font-weight:900;animation:hms-prize .5s 1s backwards cubic-bezier(.2,1.6,.4,1)}
.hms-cseason .cup svg{flex:none;width:1.700em;height:1.700em;color:var(--sun)}
.hms-cseason .name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:min(5.3vh,21px);font-weight:900;line-height:1.2}
.hms-cseason .sum{display:flex;gap:8px;font-size:min(5.3vh,20px)}
.hms-cseason .sum b{padding:3px 14px;border-radius:99px;background:var(--panel);font-weight:900;white-space:nowrap}
.hms-cseason .sum b:first-child{background:#fff;color:var(--navy)}
.hms-cseason .next{width:58%;max-width:450px;flex:none;display:flex;flex-direction:column;gap:6px}
.hms-cseason .news{display:flex;flex-direction:column;justify-content:space-evenly;gap:3px;font-size:13px;line-height:1.2;padding:3px 8px;border-radius:16px;background:rgba(255,255,255,.09)}
.hms-cseason .best{display:flex;align-items:center;gap:6px;min-width:0;color:var(--sun)}
.hms-cseason .best>svg,.hms-cseason h3 svg{width:17px;height:17px}
.hms-cseason .best>span{display:flex;align-items:center;gap:5px;min-width:0;color:#fff}
.hms-cseason .moves{display:grid;grid-template-columns:1fr 1fr;gap:3px 8px}
.hms-cseason .moves>div{min-width:0}
.hms-cseason h3{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:900;line-height:1.2;color:#7df0a8}
.hms-cseason .down h3{color:#ffb199}
.hms-cseason ul{list-style:none;padding:0}
.hms-cseason ul li{display:flex;align-items:center;gap:5px;padding:0 4px 0 0;border-radius:8px}
.hms-cseason .news .cr{width:16px;height:16px}
.hms-cseason ul .mine{background:var(--sun);color:var(--navy)}
.hms-cseason .hms-seg{flex:none;flex-wrap:nowrap;padding:3px;gap:2px}
.hms .hms-cseason .hms-seg button{flex:1 1 0;min-width:0;min-height:48px;padding:0 2px;flex-direction:column;gap:1px;font-size:13px;line-height:1.1;white-space:nowrap}
.hms-cseason .go{flex:none;width:100%;margin-top:3px}
@media (max-width:640px){.hms-cseason .nr{font-size:13px;max-width:calc(100% - 88px)}.hms .hms-cseason .round{left:-4px}.hms .hms-cseason .round[data-act=quit]{right:-4px}.hms .hms-cseason .hms-clen b{font-size:12px}}
.hms-cseason .hms-clen b{max-width:100%}
@media (min-height:360px){.hms-cseason .next{gap:8px}.hms-cseason .news{font-size:16px;padding:6px 12px}.hms-cseason h3{font-size:14px}.hms-cseason .news .cr{width:20px;height:20px}.hms .hms-cseason .hms-seg button{font-size:15px}.hms-cseason .go{font-size:24px}}
@media (min-height:400px){.hms-cseason .moves{row-gap:12px}.hms-cseason ul li{padding:2px 4px 2px 2px}}
@media (min-height:360px) and (max-width:700px){.hms-cseason .news{font-size:15px;padding:6px 10px}}
/* a low phone with a home bar */
@media (max-height:359px){.hms-cseason{padding-top:calc(6px + var(--st));padding-bottom:max(8px,calc(6px + var(--sb)*.4))}.hms-cseason .next{gap:4px}}
@keyframes hms-cseasonRays{to{transform:rotate(360deg)}}
@keyframes hms-cseasonCrest{from{transform:scale(.3);opacity:0}}
@keyframes hms-cseasonBurst{from{transform:translate(calc(var(--x)*var(--u)/-100),calc(var(--y)*var(--u)/-100)) rotate(0) scale(.2);opacity:0}}
@keyframes hms-cseasonFall{from{transform:none}to{transform:translate(20px,110vh) rotate3d(1,.6,.4,900deg)}}
@keyframes hms-cseasonWay{from{transform:translateY(calc((var(--from) - var(--to))*(var(--s) + 5px)))}}
`;

// data: { career, own: ready team }   the season is over: seasonEnd(career) is never null
// on: { next({ teams, legs, difficulty }) }
export function createSeason(node, on) {
  let data = null;
  const $ = (sel) => node.querySelector(sel), make = (tag) => node.ownerDocument.createElement(tag);
  const choice = createChoice(node, () => shorten());

  // The number of matches and of teams says everything about the length. Screen readers also hear "home and away".
  function shorten() {
    for (const b of node.querySelectorAll('[data-length]')) {
      const { teams } = LENGTHS.find((l) => l.id === b.dataset.length), small = b.children[1];
      b.setAttribute('aria-label', `${b.children[0].textContent}, ${small.textContent}`);
      small.textContent = t('career.teams', { n: teams });
    }
  }
  const pieces = (list, style) => list.map((p, i) => { const el = make('i'); el.style.cssText = `--c:${COLORS[i % COLORS.length]};${style(p, i)}`; return el; });

  function render() {
    if (!data) return;
    const { career, own } = data, end = seasonEnd(career), s = story(end), news = newsOf(end, career.team), team = teamFor(career.team, own);
    const league = (n) => t(`career.league.${n}`);
    // the child's team
    node.dataset.mood = s.mood;
    $('.nr').textContent = t('career.season.title', { n: end.season });
    $('.badge').innerHTML = crestSvg(team.crest);
    $('h2').textContent = t(s.title);
    const sub = $('.sub'), words = make('span'), cup = !!end.euro.qualified; // a place in the Eurotops gets a ribbon of its own
    words.textContent = t(s.sub, { league: league(s.to) });
    sub.className = `sub ${cup ? 'cup' : 'ink'}`; sub.innerHTML = cup ? ICONS.euro : ''; sub.append(words);
    $('.name').textContent = team.name; // typed by a child: text, never HTML
    const [place, points] = $('.sum').children;
    place.textContent = t('career.place', { n: end.place }); points.textContent = t('career.points', { n: overview(career).points });
    $('.way').style.cssText = `--from:${s.from};--to:${s.to}`;
    for (const li of node.querySelectorAll('.way [data-n]')) li.className = Number(li.dataset.n) === s.to ? 'to' : '';
    $('.bits').replaceChildren(...pieces(ring(s.confetti), (p) => `--x:${p.x};--y:${p.y};--turn:${p.turn}deg;--late:${p.late}ms`));
    $('.sky').replaceChildren(...pieces(Array(s.falling).fill(0), (_, i) => `--x:${Math.round((i * 61.8 + 6) % 97)}%;--late:${(i * 0.77 % 3.6).toFixed(2)}s`));
    $('.arc').innerHTML = Array.from({ length: s.stars }, (_, i) => `<span style="--a:${(i - (s.stars - 1) / 2) * 27}deg;--late:${i * 90}ms">${ICONS.star}</span>`).join('');
    // the others
    const best = $('.best');
    best.hidden = !news.champion;
    if (news.champion) {
      best.innerHTML = `${ICONS.cup}<b></b><span></span>`;
      best.children[1].textContent = t('career.season.champion');
      fillTeam(best.children[2], teamFor(news.champion, own));
    }
    $('.moves').replaceChildren(...news.moves.map(({ way, to, ids }) => {
      const box = make('div'), h = make('h3'), ul = make('ul');
      box.className = way;
      h.innerHTML = `${ICONS[way]}<span></span>`; h.lastChild.textContent = t('career.season.to', { league: league(to) });
      h.setAttribute('aria-label', t(`career.season.${way}`, { league: league(to) }));
      ul.append(...ids.map((id) => { const li = fillTeam(make('li'), teamFor(id, own)); if (id === career.team) li.className = 'mine'; return li; }));
      box.append(h, ul);
      return box;
    }));
    choice.render(); shorten();
  }
  node.addEventListener('click', (e) => { if (e.target.closest('[data-do=next]')) on.next(choice.value); });
  return { render, set(next) { data = next; choice.set(next.career); render(); } };
}
