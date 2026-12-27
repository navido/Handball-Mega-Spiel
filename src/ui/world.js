// The world map: markers for nine countries and a card for the chosen one. The 3D map behind them is the view (view/atlas.js).
import { t } from '../shared/i18n.js';
import { crestSvg } from '../shared/crest.js';
import { inkOn } from '../shared/color.js';
import { cleanProgress, COUNTRIES, countryOf, isLegendOpen, isOpen, legendWins, MAX_STARS, placeOf, totalStars } from '../shared/world.js';
import { ICONS, rewardIcon, symbolIcon } from './icons.js';
import { starRow, starText } from './stars.js';
import { H, PLACES, W } from '../shared/map.js';

export const worldHtml = (difficulty) => `<div class="hms-screen hms-world" data-screen="world" role="dialog" data-l="world.title" hidden>
<div class="hms-map">  <div role="radiogroup" data-l="world.title">${COUNTRIES.map((c, i) => `<button type="button" role="radio" data-land="${c.id}" style="left:${PLACES[c.id][0] / W * 100}%;top:${PLACES[c.id][1] / H * 100}%">${crestSvg(c.team.crest)}<em>${ICONS.lock}</em><i>${i + 1}</i><span></span></button>`).join('')}</div>
  <button type="button" class="round hms-back" data-act="quit" data-l="common.menu">${ICONS.home}</button>
  <button type="button" class="hms-rankpill" data-act="rank">${ICONS.podium}<b></b></button>
  <div class="hms-total">${ICONS.star}<b></b><span class="leg" hidden>${symbolIcon('crown')}<b></b></span></div></div>
<div class="hms-place">
  <div class="who"><span class="cr"></span><div><h2></h2><b></b></div></div>
  <p class="how"></p><p class="gift"></p>
  ${difficulty}
  <button type="button" class="go" data-act="play">${ICONS.play}<span data-t="world.play"></span></button>
</div></div>`;

export function createWorld(node, onChoose) {
  const card = node.querySelector('.hms-place');
  let progress = cleanProgress(null), chosen = COUNTRIES[0].id, difficulty = 'easy';
  const $ = (sel) => node.querySelector(sel);
  const markers = Object.fromEntries([...node.querySelectorAll('[data-land]')].map((b) => [b.dataset.land, b]));

  function render() {
    const c = countryOf(chosen), open = isOpen(progress, chosen), won = progress.stars[chosen] || 0;
    for (const b of node.querySelectorAll('[data-land]')) {
      const id = b.dataset.land, n = progress.stars[id] || 0, free = isOpen(progress, id);
      b.className = free ? (n ? 'won' : 'open') : 'shut';
      b.setAttribute('aria-checked', String(id === chosen)); b.tabIndex = id === chosen ? 0 : -1;
      b.setAttribute('aria-label', `${t(`country.${id}`)}, ${free ? starText(n) : t('world.locked')}`);
      b.lastElementChild.innerHTML = free ? starRow(n) : '';
    }
    const [sum, crowns] = node.querySelectorAll('.hms-total b');
    sum.textContent = `${totalStars(progress)}/${MAX_STARS}`; crowns.textContent = `${legendWins(progress)}/${COUNTRIES.length}`;
    crowns.parentNode.hidden = !isLegendOpen(progress);
    $('.hms-rankpill b').textContent = t('rank.place', { n: placeOf(progress) });
    $('.hms-rankpill').setAttribute('aria-label', `${t('rank.title')}: ${t('rank.place', { n: placeOf(progress) })}`);
    const color = c.team.colors.shirt;
    card.style.setProperty('--c', color); card.style.setProperty('--ink', inkOn(color));
    card.classList.toggle('shut', !open);
    $('h2').textContent = t(`country.${chosen}`);
    $('.who .cr').innerHTML = crestSvg(c.team.crest);
    $('.who b').textContent = c.team.name;
    $('.how').textContent = open ? t(difficulty === 'legend' ? 'legend.how' : `style.${c.style}`) : t('world.first', { land: t(`country.${COUNTRIES[COUNTRIES.indexOf(c) - 1].id}`) });
    $('.gift').innerHTML = `${won ? ICONS.check : ''}<span></span>${[...c.rewards.symbols, ...c.rewards.patterns].map(rewardIcon).join('')}`;
    $('.gift span').textContent = t(won ? 'world.have' : 'world.prize');
    $('.go').disabled = !open;
  }

  node.addEventListener('click', (e) => { const b = e.target.closest('[data-land]'); if (!b) return;
    const other = chosen !== b.dataset.land;
    chosen = b.dataset.land; render(); onChoose?.(chosen);
    if (!other) return;
    card.classList.remove('turn'); void card.offsetWidth; card.classList.add('turn'); // restarts the short animation
  });
  return {
    render,
    get chosen() { return chosen; },
    setDifficulty(next) { if (next !== difficulty) { difficulty = next; render(); } },
    set(next, id) { progress = next; if (id) chosen = id; render(); },
    // Where the markers stand: view.mapSpots(). Only touches the DOM when a marker has moved.
    move(spots) {
      for (const { id, x, y } of spots) {
        const b = markers[id], to = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
        if (b.dataset.to !== to) { b.dataset.to = to; b.style.left = b.style.top = '0'; b.style.transform = to; }
      }
    },
  };
}
