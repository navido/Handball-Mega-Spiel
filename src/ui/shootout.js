// The score of a seven-metre shoot-out in the match: the goals, and a dot for every throw. state.shootout comes from the sim.
// STUB: works, but plain. Belongs to the integrator.
import { t } from '../shared/i18n.js';
import { THROWS } from '../shared/shootout.js';

export const shootoutHtml = '<div class="hms-shootout" role="img" hidden><div data-side="0"></div><b></b><div data-side="1"></div></div>';
export const shootoutCss = `
/* shoot-out */
.hms-shootout{position:absolute;left:50%;top:calc(58px + var(--st));transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:4px 14px;border-radius:99px;background:var(--panel);font-size:20px;font-weight:900}
.hms-shootout div{display:flex;gap:4px}
.hms-shootout i{width:11px;height:11px;border-radius:50%;box-shadow:inset 0 0 0 2px #fff}
.hms-shootout .in{background:#5fe08f}.hms-shootout .off{background:#ff6b6b}
`;

// What the dots show: 'in' | 'off' | '' = still to come. After five throws each there is always one more place.
export const dotsOf = (throws) => throws.map((list) => Array.from({ length: Math.max(THROWS, ...throws.map((l) => l.length)) }, (_, i) => (list[i] === undefined ? '' : list[i] ? 'in' : 'off')));

// update(state) every frame. The page changes only after a throw.
export function createShootoutUi(node) {
  let shown = null;
  return {
    update({ shootout }) {
      const now = shootout ? JSON.stringify(shootout.throws) : '';
      if (now === shown) return;
      shown = now; node.hidden = !shootout;
      if (!shootout) return;
      dotsOf(shootout.throws).forEach((dots, i) => { node.querySelector(`[data-side="${i}"]`).innerHTML = dots.map((c) => `<i class="${c}"></i>`).join(''); });
      node.querySelector('b').textContent = shootout.score.join(' : ');
      node.setAttribute('aria-label', t('career.shootout', { a: shootout.score[0], b: shootout.score[1] }));
    },
  };
}
