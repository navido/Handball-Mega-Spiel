// The World Cup and the world ranking. The 3D cup of view.trophy() stands behind both screens:
// on the left of the ceremony (screen "final"), on the right of the table (screen "rank").
import { t } from '../shared/i18n.js';
import { crestSvg } from '../shared/crest.js';
import { cleanProgress, cupGoal, METALS, placeOf, ranking, worldCup } from '../shared/world.js';
import { ICONS } from './icons.js';
import { starRow } from './stars.js';

const metal = (level) => t(`metal.${METALS[level - 1]}`);

export const rankHtml = `<div class="hms-screen hms-final" data-screen="final" role="dialog" data-l="cup.title" hidden>
  <div class="txt"><div class="hms-stars" aria-hidden="true"></div><h2 class="ink" data-t="cup.champion"></h2>
  <div class="us ink"><span class="cr" data-crest="0"></span><b data-name="0"></b></div><p class="ink"></p><p class="new" data-t="legend.new" hidden></p>
  <button type="button" class="go" data-act="rank">${ICONS.podium}<span data-t="rank.open"></span></button></div>
</div>
<div class="hms-screen hms-rank" data-screen="rank" role="dialog" data-l="rank.title" hidden>
  <div class="list"><header><h2 data-t="rank.title"></h2><span data-t="rank.wins"></span></header><ol></ol></div>
  <div class="cup"><h3 class="ink" data-t="cup.title"></h3><button type="button" class="room" data-act="final" data-l="cup.show">${ICONS.play}</button><p></p>
    <button type="button" class="go" data-act="world">${ICONS.globe}<span data-t="end.map"></span></button></div>
</div>`;

export function createRank(final, table) {
  let progress = cleanProgress(null), home = null, seen = null;
  const news = final.querySelector('.new');

  function render(climb = 0) {
    if (!home) return;
    const level = worldCup(progress), goal = cupGoal(progress), doc = table.ownerDocument;
    table.querySelector('ol').replaceChildren(...ranking(progress).map((r) => {
      const li = doc.createElement('li'), team = r.team || home;
      li.innerHTML = `<b>${r.place}</b><span class="cr">${crestSvg(team.crest)}</span><u></u><span class="st">${r.stars ? starRow(r.stars) : ''}</span><b class="n">${r.wins}</b>`;
      li.children[2].textContent = team.name; // typed by a child: text, never HTML
      li.setAttribute('aria-label', t('rank.row', { n: r.place, team: team.name, wins: r.wins }));
      if (!r.id) li.className = 'me';
      // The child climbs over the teams that were just passed.
      const place = placeOf(progress), way = !r.id ? climb : r.place > place && r.place <= place + climb ? -1 : 0;
      if (way) { li.classList.add('move'); li.style.setProperty('--way', way); }
      return li;
    }));
    table.querySelector('.room').disabled = !level; // a tap on the cup shows the ceremony again
    const p = table.querySelector('p');
    p.innerHTML = goal ? `<b></b><span></span><i class="bar"><i style="width:${goal.done / goal.of * 100}%"></i></i><small>${goal.done}/${goal.of}</small>` : '<b></b>';
    p.firstChild.textContent = goal ? t('cup.next', { metal: metal(goal.level) }) : t('cup.done');
    if (goal) p.children[1].textContent = t(`cup.${METALS[goal.level - 1]}`);
    final.querySelector('.hms-stars').innerHTML = starRow(level);
    final.querySelector('p').textContent = level ? t('cup.name', { metal: metal(level) }) : '';
  }
  return {
    render: () => render(),
    // The ceremony. legend: the mode "legend" has just opened
    celebrate(legend) { news.hidden = !legend; render(); },
    set(next) { progress = next; seen ??= placeOf(next); render(); },
    setHome(team) { home = team; render(); },
    // The table opens: the first time after a win the child moves up.
    open() { const place = placeOf(progress), climb = Math.max(0, seen - place); seen = place; render(climb); },
  };
}
