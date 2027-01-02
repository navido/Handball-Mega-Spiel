// What the screens of the league career share: a team with its crest, and the choice of length and difficulty.
import { t } from '../../shared/i18n.js';
import { crestSvg } from '../../shared/crest.js';
import { clubTeam, OWN } from '../../shared/clubs.js';
import { leagueOf, LEAGUES, LENGTHS } from '../../shared/league.js';
import { STARS } from '../../shared/world.js';
import { ICONS } from '../icons.js';
import { starRow } from '../stars.js';

// own = the child's own team as a ready team (readyTeam() in shared/team.js). It is in the data of every screen.
export const teamFor = (id, own) => (id === OWN ? own : clubTeam(id));
export const cityOf = (id) => (id === OWN ? t('career.ownTeam') : t(`career.city.${id}`));
// Crest and name of a team inside of node. The name of the own team is typed by a child: text, never HTML.
export function fillTeam(node, team) {
  node.innerHTML = `<span class="cr">${crestSvg(team.crest)}</span><u></u>`;
  node.lastElementChild.textContent = team.name;
  return node;
}

// Two rows of buttons: the four lengths of a season, and the difficulty. createUI() hides the mode "legend" until it is open.
export const lengthHtml = `<div class="hms-seg hms-clen" role="radiogroup" data-l="career.length">${LENGTHS.map(({ id }) => `<button type="button" role="radio" data-length="${id}"><b></b><small></small></button>`).join('')}</div>`;
export const levelHtml = `<div class="hms-seg hms-diff" role="radiogroup" data-l="menu.difficulty">${Object.entries(STARS).map(([d, n]) =>
  `<button type="button" role="radio" data-level data-v="${d}"><span class="st">${starRow(n)}</span><span data-t="difficulty.${d}"></span></button>`).join('')}</div>`;

// Brings both rows inside of node to life. One of them may be missing.
// -> { value: { teams, legs, difficulty }, set(value), render() }. onChange(value) comes after every tap.
export function createChoice(node, onChange) {
  let value = { teams: LENGTHS[0].teams, legs: LENGTHS[0].legs, difficulty: 'easy' };
  const mark = (b, on) => { b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; };
  function render() {
    for (const b of node.querySelectorAll('[data-length]')) {
      const { id, teams, legs, matches } = LENGTHS.find((l) => l.id === b.dataset.length);
      b.children[0].textContent = t('career.matches', { n: matches });
      b.children[1].textContent = `${t('career.teams', { n: teams })}, ${t(`career.legs.${legs}`)}`;
      mark(b, id === `${value.teams}x${value.legs}`);
    }
    for (const b of node.querySelectorAll('[data-level]')) mark(b, b.dataset.v === value.difficulty);
  }
  node.addEventListener('click', (e) => {
    const b = e.target.closest('[data-length],[data-level]');
    if (!b) return;
    const length = LENGTHS.find((l) => l.id === b.dataset.length);
    value = length ? { ...value, teams: length.teams, legs: length.legs } : { ...value, difficulty: b.dataset.v };
    render(); onChange?.(value);
  });
  return {
    render,
    get value() { return { ...value }; },
    set({ teams, legs, difficulty }) { value = { teams, legs, difficulty }; render(); },
  };
}

// The choice of the league: a small quiet button that says which one is on the screen. It opens the three leagues.
export const leaguesHtml = `<div class="hms-cleague"><button type="button" class="now" data-leagues aria-expanded="false"><span></span>${ICONS.back}</button>
  <div class="hms-seg" role="radiogroup" data-l="career.leagues" hidden>${LEAGUES.map((n) => `<button type="button" role="radio" data-league="${n}"><span class="cr"></span><span data-t="career.league.${n}"></span></button>`).join('')}</div></div>`;

// Brings it to life. on: { pick(league), open() }   open is optional
// -> { render({ career, own }, league), close() }
export function createLeagues(node, on) {
  const now = node.querySelector('[data-leagues]'), list = now.nextElementSibling, doc = node.ownerDocument;
  const set = (open) => { list.hidden = !open; now.setAttribute('aria-expanded', String(open)); };
  const back = () => { set(false); now.focus({ preventScroll: true }); };
  node.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b === now) {
      set(list.hidden);
      if (!list.hidden) { on.open?.(); list.querySelector('[aria-checked=true]').focus({ preventScroll: true }); }
    } else if (b?.dataset.league) {
      on.pick(Number(b.dataset.league));
      if (e.detail > 0) back(); // the arrow keys may try several
    } else if (!list.contains(e.target)) set(false);
  });
  node.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'Escape') back();
    else if ((e.key === 'Enter' || e.key === ' ') && list.contains(e.target)) { e.preventDefault(); back(); } // the arrow keys have chosen already
  });
  list.addEventListener('focusout', (e) => { if (e.relatedTarget && e.relatedTarget !== now && !list.contains(e.relatedTarget)) set(false); });
  return {
    close: () => set(false),
    render({ career, own }, league) {
      const home = leagueOf(career), label = (n) => (n === home ? t('career.leagueMine', { league: t(`career.league.${n}`) }) : t(`career.league.${n}`));
      for (const b of list.children) {
        const n = Number(b.dataset.league), cr = b.firstElementChild;
        b.setAttribute('aria-checked', String(n === league)); b.tabIndex = n === league ? 0 : -1;
        b.setAttribute('aria-label', label(n));
        if (n === home) cr.innerHTML = fillTeam(doc.createElement('div'), teamFor(career.team, own)).firstChild.innerHTML; else cr.replaceChildren(); // the crest shows where the child plays
      }
      now.firstElementChild.textContent = t(`career.league.${league}`);
      now.setAttribute('aria-label', `${label(league)}. ${t('career.leagues')}`);
      now.classList.toggle('other', league !== home);
    },
  };
}

// Texts in one line that get smaller instead of being cut, because every device has another font. Most of them fit as they are.
const FIT = 'u,.hms-cseason h2,.hms-cchampion h2,.hms-ccabinet h3,.hms-cseason [data-length] b,.hms-cpick [data-club] small,.hms-cscorers .who small,.hms-ceuro .note,.hms-ctable .next small,.hms-cpick .time span', SMALLEST = 0.75;
// Looks after all screens in nodes: when a text changes, when a screen opens and when the size of the window changes. It runs before the browser paints.
export function keepFitting(nodes) {
  const win = nodes[0].ownerDocument.defaultView;
  if (!win.ResizeObserver || !win.MutationObserver) return;
  const fit = (node) => {
    if (!node.clientWidth) return; // closed
    const text = node.ownerDocument.createRange(), first = new Map();
    let all = [...node.querySelectorAll(FIT)];
    for (const el of all) el.style.fontSize = '';
    // Some browsers round the size of the letters, so a text may still be too wide after the first step. Then it goes on in half pixels.
    for (let step = 0; step < 9 && all.length; step++) {
      const wide = all.map((el) => {
        text.selectNodeContents(el);
        const css = win.getComputedStyle(el), size = parseFloat(css.fontSize), has = el.getBoundingClientRect().width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight), needs = text.getBoundingClientRect().width;
        if (!first.has(el)) first.set(el, size);
        return has > 0 && needs > has + 0.05 && size > first.get(el) * SMALLEST + 0.01 ? [el, Math.max(first.get(el) * SMALLEST, step ? size - 0.5 : size * (has - 0.5) / needs)] : null;
      }).filter(Boolean);
      for (const [el, size] of wide) el.style.fontSize = `${size.toFixed(2)}px`;
      all = wide.map(([el]) => el);
    }
  };
  const resized = new win.ResizeObserver((list) => { for (const { target } of list) fit(target); });
  for (const node of nodes) {
    resized.observe(node);
    new win.MutationObserver(() => fit(node)).observe(node, { childList: true, characterData: true, subtree: true });
  }
}

export const partsCss = `
/* league career: what all its screens share */
.hms-career{font-size:16px;pointer-events:auto;background:rgba(16,26,66,.72);display:flex;flex-direction:column;gap:8px;padding:calc(8px + var(--st)) var(--sr) calc(8px + var(--sb)) var(--sl)}
.hms-career header{display:flex;align-items:center;gap:12px;flex:none}
.hms-career h2{font-size:26px;font-weight:900;line-height:1.1}
.hms-career u{text-decoration:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hms-career .scroll{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch}
.hms-career .go{font-size:22px}
.hms-cleague{position:relative;flex:none}
.hms .hms-cleague .now{min-height:48px;padding:0 6px 0 10px;gap:2px;background:none;color:#d5defc;font-size:15px;font-weight:800;white-space:nowrap}
.hms-cleague .now svg{width:16px;height:16px;transform:rotate(-90deg)}
.hms-cleague .now[aria-expanded=true] svg{transform:rotate(90deg)}
.hms .hms-cleague .now[aria-expanded=true]{background:rgba(255,255,255,.16)}
.hms .hms-cleague .other{color:var(--sun)} /* not the league of the child */
.hms-cleague .hms-seg{position:absolute;right:0;top:calc(100% + 4px);z-index:3;background:var(--navy);box-shadow:0 0 0 2px var(--sky),0 8px 22px rgba(0,0,0,.6)}
.hms .hms-cleague .hms-seg button{min-height:48px;padding:0 12px;gap:5px;font-size:16px;font-weight:800;white-space:nowrap}
.hms-cleague .cr{width:20px;height:20px}.hms-cleague .cr:empty{display:none}
.hms-clen button{flex-direction:column;gap:0;flex:1;line-height:1.1}
.hms-clen b{font-weight:900}.hms-clen small{font-size:12px}
`;
