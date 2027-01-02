// The scoreboard of a seven-metre shoot-out. It takes the place of the normal one, so that the goal stays free: both teams with a dot for
// every throw, the goals between them, and small below them the draw of the match.
// The team that throws next is bright and its next dot waits. Reads only state.shootout of the sim.
import { t } from '../shared/i18n.js';
import { THROWS } from '../shared/shootout.js';

const side = (i) => `<div class="side" data-side="${i}"><b data-kit="${i}" data-short="${i}"></b><span class="dots"></span></div>`;
export const shootoutHtml = `<div class="hms-shootout" role="img" hidden><div class="row">${side(0)}<div class="sum"><strong></strong><small></small></div>${side(1)}</div><em hidden></em></div>`;
export const shootoutCss = `
/* shoot-out */
.hms-shootout{position:absolute;left:50%;top:calc(5px + var(--st));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:3px;white-space:nowrap}
.hms-shootout .row{display:flex;align-items:center;gap:6px;padding:4px;border-radius:14px;background:var(--panel)}
.hms-shootout .sum{min-width:62px;display:flex;flex-direction:column;align-items:center;line-height:1;font-variant-numeric:tabular-nums}
.hms-shootout strong{font-size:22px;font-weight:900}
.hms-shootout small{font-size:11px;font-weight:700;opacity:.85}
.hms-shootout .side{display:flex;align-items:center;gap:7px;padding:3px 8px 3px 3px;border-radius:10px;opacity:.6;transition:opacity .25s}
.hms-shootout .side:last-child{flex-direction:row-reverse;padding:3px 3px 3px 8px}
.hms-shootout .side b{min-width:46px;padding:3px 6px;border-radius:8px;background:var(--c);color:var(--ink);font-size:15px;line-height:1.1;font-weight:900;text-align:center}
.hms-shootout .side.on{opacity:1;box-shadow:inset 0 0 0 3px var(--sun)}
.hms-shootout .dots{display:flex;gap:4px}
.hms-shootout i{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)}
.hms-shootout .in,.hms-shootout .off{display:grid;place-items:center;box-shadow:none;animation:hms-shootoutDot .35s backwards cubic-bezier(.2,1.7,.4,1)}
.hms-shootout .in{background:#4fdc86}.hms-shootout .off{background:#ff6b6b}
.hms-shootout .in::before{content:"";width:3px;height:6px;margin-top:-2px;border:solid #06351b;border-width:0 2px 2px 0;transform:rotate(42deg)}
.hms-shootout .off::before{content:"";width:8px;height:8px;background:linear-gradient(45deg,transparent 42%,#4b0a0a 42% 58%,transparent 58%),linear-gradient(-45deg,transparent 42%,#4b0a0a 42% 58%,transparent 58%)}
.hms-shootout .on .now{box-shadow:inset 0 0 0 3px var(--sun);animation:hms-pulse .5s infinite alternate}
.hms-shootout em{padding:2px 12px;border-radius:99px;background:var(--sun);color:var(--navy);font-style:normal;font-size:14px;font-weight:900}
/* the others make room. index.js sets the class */
.hms-hud.shootout .hms-bar{display:none}
.hms-hud.shootout .hms-turn{top:calc(50px + var(--st))}
.hms-hud.shootout .hms-msg.small{top:calc(76px + var(--st))}
.hms-hud.shootout .hms-hint.up p{top:auto;bottom:calc(8px + var(--sb))}
@keyframes hms-shootoutDot{from{transform:scale(.2)}}
`;

// What the dots show: 'in' | 'off' | '' = still to come. After five throws each there is always one more place, as long as nobody has won.
export function dotsOf(throws, over = false) {
  const longest = Math.max(...throws.map((l) => l.length)), next = !over && longest >= THROWS && throws.every((l) => l.length === longest);
  return throws.map((list) => Array.from({ length: Math.max(THROWS, longest + (next ? 1 : 0)) }, (_, i) => (list[i] === undefined ? '' : list[i] ? 'in' : 'off')));
}
// In a long shoot-out there is only room for the last ones. -> dots, and now = the place of the next throw
export function rowsOf({ throws, winner }) {
  return dotsOf(throws, winner !== null).map((dots) => dots.slice(-THROWS)).map((dots) => ({ dots, now: winner === null ? dots.indexOf('') : -1 }));
}

// update(state) every frame. The page changes only before and after a throw.
export function createShootoutUi(node) {
  const sides = [0, 1].map((i) => node.querySelector(`[data-side="${i}"]`)), score = node.querySelector('strong'), word = node.querySelector('em');
  let shown = null;
  return {
    clear() { shown = null; }, // another language
    update({ shootout: so, score: match, phase }) {
      const throwing = phase === 'seven', key = so ? `${JSON.stringify(so.throws)} ${so.team} ${so.winner} ${throwing}` : '';
      if (key === shown) return;
      shown = key; node.hidden = !so;
      if (!so) return;
      const rows = rowsOf(so), over = so.winner !== null;
      sides.forEach((el, i) => {
        const dots = el.querySelector('.dots'), { dots: list, now } = rows[i];
        el.classList.toggle('on', over ? so.winner === i : so.team === i);
        list.forEach((cls, k) => { // only what has changed, so that an old dot does not jump again
          const dot = dots.children[k] || dots.appendChild(node.ownerDocument.createElement('i')), name = k === now ? 'now' : cls;
          if (dot.className !== name) dot.className = name;
        });
      });
      score.textContent = so.score.join(' : '); score.nextElementSibling.textContent = match.join(' : ');
      word.hidden = (!so.sudden && !over) || throwing; // during a throw the goal is free
      word.textContent = over ? t(so.winner === 0 ? 'end.win' : 'end.loss') : t('hud.sudden');
      node.setAttribute('aria-label', [t('career.shootout', { a: so.score[0], b: so.score[1] }), !word.hidden && word.textContent].filter(Boolean).join('. '));
    },
  };
}
