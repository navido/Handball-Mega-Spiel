// The world map: nine countries on one route and a card for the chosen one.
import { t } from '../shared/i18n.js';
import { crestSvg } from '../shared/crest.js';
import { inkOn } from '../shared/color.js';
import { cleanProgress, COUNTRIES, countryOf, isOpen, MAX_STARS, totalStars } from '../shared/world.js';
import { ICONS, rewardIcon } from './icons.js';
import { LAND } from './land.js';

// Real places on the map (land.js). The markers in crowded Europe stand beside them with a line to the place.
const PLACES = {
  germany: [448, 172, 545, 150], australia: [851, 449, 851, 440], usa: [97, 227, 105, 222], japan: [864, 240, 880, 232], brazil: [247, 404, 252, 396],
  egypt: [513, 274, 530, 285], norway: [445, 113, 400, 60], france: [424, 192, 345, 205], denmark: [446, 145, 525, 55],
};
const W = 1000, H = 535;
// One leg of the route: a dark bed, white dots, and a yellow line that draws itself once the country is open.
const route = COUNTRIES.slice(1).map((c, i) => {
  const [, , x0, y0] = PLACES[COUNTRIES[i].id], [, , x1, y1] = PLACES[c.id];
  const d = `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - Math.abs(x1 - x0) * 0.12} ${x1} ${y1}`;
  return `<g data-leg="${i}" style="--i:${i}"><path class="dots" d="${d}"/><path class="bed" pathLength="1" d="${d}"/><path class="run" pathLength="1" d="${d}"/></g>`;
}).join('');
const pins = Object.values(PLACES).map(([x, y, mx, my]) => `<path d="M${x} ${y}L${mx} ${my}"/><circle cx="${x}" cy="${y}" r="5"/>`).join('');

// Relief. The light comes from the top left: every mountain has a bright and a dark side and some snow.
const PEAKS = [ // x, y, size
  [30, 168, 17], [46, 196, 20], [62, 226, 18], [76, 254, 14], [166, 384, 15], [178, 424, 19], [187, 462, 20], [189, 500, 15],
  [612, 112, 12], [611, 142, 14], [612, 172, 12], [658, 252, 17], [682, 262, 23], [706, 272, 22], [728, 262, 16], [700, 236, 15],
  [402, 268, 12], [422, 262, 13], [540, 342, 16], [548, 366, 12], [512, 472, 14], [890, 452, 11], [894, 484, 12],
  [836, 100, 16], [862, 108, 18], [890, 116, 15], [770, 128, 14], [742, 142, 13],
];
const peaks = PEAKS.map(([x, y, s]) => `<path fill="#e9f3df" d="M${x} ${y - s}L${x - s * 0.8} ${y + s * 0.35}H${x}z"/><path fill="#3f8a63" d="M${x} ${y - s}L${x + s * 0.8} ${y + s * 0.35}H${x}z"/>`
  + `<path fill="#fff" d="M${x} ${y - s}l${-s * 0.32} ${s * 0.54} ${s * 0.18} ${-s * 0.1} ${s * 0.14} ${s * 0.16} ${s * 0.16} ${-s * 0.18} ${s * 0.18} ${s * 0.12}z"/>`).join('');
// Soft patches of colour: deserts, forests and ice. Gradients instead of blur filters, which are slow on phones.
const tint = (kind, list) => list.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#hms-${kind})"/>`).join('');
const patches = tint('sand', [[450, 298, 135, 44], [566, 298, 46, 40], [752, 220, 66, 26], [846, 462, 52, 34], [72, 262, 40, 30], [600, 250, 50, 26]])
  + tint('wood', [[216, 394, 70, 46], [488, 378, 52, 34], [800, 330, 60, 40], [170, 150, 90, 34], [650, 150, 130, 34], [500, 150, 60, 26]])
  + tint('ice', [[285, 40, 90, 80], [120, 60, 150, 50], [700, 50, 260, 46], [440, 90, 60, 40]]);
const spot = (id, color, o) => `<radialGradient id="hms-${id}"><stop offset="0" stop-color="${color}" stop-opacity="${o}"/><stop offset=".55" stop-color="${color}" stop-opacity="${o * 0.7}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const waves = [[330, 250], [300, 300], [360, 340], [640, 420], [600, 470], [690, 380], [945, 330], [930, 200], [60, 380], [110, 470], [330, 480], [420, 470], [740, 500]]
  .map(([x, y]) => `<path d="M${x} ${y}q6-6 12 0t12 0M${x + 14} ${y + 9}q5-5 10 0t10 0"/>`).join('');
const ground = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><path id="hms-land" d="${LAND}"/><clipPath id="hms-cut"><use href="#hms-land"/></clipPath>
<linearGradient id="hms-grass" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#b4e08a"/><stop offset=".5" stop-color="#6cc46f"/><stop offset="1" stop-color="#45a86b"/></linearGradient>
${spot('sand', '#f3d58a', 0.95)}${spot('wood', '#2f9458', 0.75)}${spot('ice', '#ffffff', 0.95)}</defs>
<g class="waves">${waves}</g>
<g fill="none" stroke="#8fe0f2" stroke-linejoin="round"><use href="#hms-land" stroke-width="30" opacity=".13"/><use href="#hms-land" stroke-width="15" opacity=".22"/></g>
<use href="#hms-land" y="15" fill="#0a2f5e" opacity=".45"/><use href="#hms-land" y="8" fill="#2a7560"/><use href="#hms-land" y="4" fill="#358a68"/>
<use href="#hms-land" fill="url(#hms-grass)" stroke="#e2f5b8" stroke-width="2" stroke-linejoin="round"/>
<g clip-path="url(#hms-cut)">${patches}${peaks}</g></svg>`;

export const worldHtml = (difficulty) => `<div class="hms-screen hms-world" data-screen="world" role="dialog" data-l="world.title" hidden>
<div class="hms-map"><div class="in">${ground}<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="route">${route}</g><g class="pins">${pins}</g></svg>
  <div role="radiogroup" data-l="world.title">${COUNTRIES.map((c) => `<button type="button" role="radio" data-land="${c.id}" style="left:${PLACES[c.id][2] / W * 100}%;top:${PLACES[c.id][3] / H * 100}%">${crestSvg(c.team.crest)}<em>${ICONS.lock}</em><span></span></button>`).join('')}</div></div>
  <button type="button" class="round hms-back" data-act="quit" data-l="common.menu">${ICONS.home}</button>
  <div class="hms-total">${ICONS.star}<b></b></div></div>
<div class="hms-place">
  <div class="who"><span class="cr"></span><div><h2></h2><b></b></div></div>
  <p class="how"></p><p class="win"></p>
  ${difficulty}
  <button type="button" class="go" data-act="play">${ICONS.play}<span data-t="world.play"></span></button>
</div></div>`;

export function createWorld(node) {
  const card = node.querySelector('.hms-place');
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
    const color = c.team.colors.shirt;
    card.style.setProperty('--c', color); card.style.setProperty('--ink', inkOn(color));
    card.classList.toggle('shut', !open);
    $('h2').textContent = t(`country.${chosen}`);
    $('.who .cr').innerHTML = crestSvg(c.team.crest);
    $('.who b').textContent = c.team.name;
    $('.how').textContent = open ? t(`style.${c.style}`) : t('world.first', { land: t(`country.${COUNTRIES[COUNTRIES.indexOf(c) - 1].id}`) });
    $('.win').innerHTML = `${won ? ICONS.check : ''}<span></span>${[...c.rewards.symbols, ...c.rewards.patterns].map(rewardIcon).join('')}`;
    $('.win span').textContent = t(won ? 'world.have' : 'world.prize');
    $('.go').disabled = !open;
  }

  node.addEventListener('click', (e) => { const b = e.target.closest('[data-land]'); if (!b) return;
    const other = chosen !== b.dataset.land;
    chosen = b.dataset.land; render();
    if (!other) return;
    card.classList.remove('turn'); void card.offsetWidth; card.classList.add('turn'); // restarts the short animation
  });
  return {
    render,
    get chosen() { return chosen; },
    set(next, id) { progress = next; if (id) chosen = id; render(); },
  };
}
