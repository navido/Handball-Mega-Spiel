// The world map: nine countries on one route and a card for the chosen one.
import { t } from '../shared/i18n.js';
import { crestSvg } from '../shared/crest.js';
import { cleanProgress, COUNTRIES, countryOf, isOpen, MAX_STARS, totalStars } from '../shared/world.js';
import { ICONS, rewardIcon } from './icons.js';
import { LAND } from './land.js';

// Real places on the map (land.js). The markers in crowded Europe stand beside them with a line to the place.
const PLACES = {
  germany: [448, 172, 545, 150], australia: [851, 449, 851, 440], usa: [97, 227, 105, 222], japan: [864, 240, 880, 232], brazil: [247, 404, 252, 396],
  egypt: [513, 274, 530, 285], norway: [445, 113, 400, 60], france: [424, 192, 345, 205], denmark: [446, 145, 525, 55],
};
const W = 1000, H = 535;
const route = COUNTRIES.slice(1).map((c, i) => {
  const [, , x0, y0] = PLACES[COUNTRIES[i].id], [, , x1, y1] = PLACES[c.id];
  return `<path data-leg="${i}" d="M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - Math.abs(x1 - x0) * 0.12} ${x1} ${y1}"/>`;
}).join('');
const pins = Object.values(PLACES).map(([x, y, mx, my]) => `<path d="M${x} ${y}L${mx} ${my}"/><circle cx="${x}" cy="${y}" r="5"/>`).join('');

export const worldHtml = (difficulty) => `<div class="hms-screen hms-world" data-screen="world" role="dialog" data-l="world.title" hidden>
<div class="hms-map"><div class="in"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="land" d="${LAND}"/><g class="route">${route}</g><g class="pins">${pins}</g></svg>
  <div role="radiogroup" data-l="world.title">${COUNTRIES.map((c) => `<button type="button" role="radio" data-land="${c.id}" style="left:${PLACES[c.id][2] / W * 100}%;top:${PLACES[c.id][3] / H * 100}%">${crestSvg(c.team.crest)}<em>${ICONS.lock}</em><span></span></button>`).join('')}</div></div>
  <button type="button" class="round hms-back" data-act="quit" data-l="common.menu">${ICONS.home}</button>
  <div class="hms-total">${ICONS.star}<b></b></div></div>
<div class="hms-place">
  <h2></h2><div class="who"><span class="cr"></span><b></b></div><p class="how"></p>
  <p class="win"></p>
  ${difficulty}
  <button type="button" class="go" data-act="play">${ICONS.play}<span data-t="world.play"></span></button>
</div></div>`;

export function createWorld(node) {
  let progress = cleanProgress(null), chosen = COUNTRIES[0].id;
  const $ = (sel) => node.querySelector(sel);

  function render() {
    const c = countryOf(chosen), open = isOpen(progress, chosen), won = progress.stars[chosen] || 0;
    for (const b of node.querySelectorAll('[data-land]')) {
      const id = b.dataset.land, n = progress.stars[id] || 0, free = isOpen(progress, id);
      b.className = free ? (n ? 'won' : 'open') : 'shut';
      b.setAttribute('aria-checked', String(id === chosen)); b.tabIndex = id === chosen ? 0 : -1;
      b.setAttribute('aria-label', `${t(`country.${id}`)}, ${free ? t('end.stars', { n }) : t('world.locked')}`);
      b.lastElementChild.innerHTML = free ? [1, 2, 3].map((i) => ICONS.star.replace('<svg', `<svg class="${i <= n ? 'on' : ''}"`)).join('') : '';
    }
    node.querySelectorAll('[data-leg]').forEach((p, i) => p.classList.toggle('on', isOpen(progress, COUNTRIES[i + 1].id)));
    $('.hms-total b').textContent = `${totalStars(progress)}/${MAX_STARS}`;
    $('h2').textContent = t(`country.${chosen}`);
    $('.who .cr').innerHTML = crestSvg(c.team.crest);
    $('.who b').textContent = c.team.name;
    $('.how').textContent = open ? t(`style.${c.style}`) : t('world.first', { land: t(`country.${COUNTRIES[COUNTRIES.indexOf(c) - 1].id}`) });
    $('.win').innerHTML = `${won ? ICONS.check : ''}<span></span>${[...c.rewards.symbols, ...c.rewards.patterns].map(rewardIcon).join('')}`;
    $('.win span').textContent = t(won ? 'world.have' : 'world.prize');
    $('.go').disabled = !open;
  }

  node.addEventListener('click', (e) => { const b = e.target.closest('[data-land]'); if (b) { chosen = b.dataset.land; render(); } });
  return {
    render,
    get chosen() { return chosen; },
    set(next, id) { progress = next; if (id) chosen = id; render(); },
  };
}
