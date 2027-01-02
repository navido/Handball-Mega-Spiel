// The five screens of the league career in one place, for ui/index.js and ui/css.js. See docs/architecture.md, "League career".
import { createPick, pickCss, pickHtml } from './pick.js';
import { createScorers, scorersCss, scorersHtml } from './scorers.js';
import { createSeason, seasonCss, seasonHtml } from './season.js';
import { createStart, startCss, startHtml } from './start.js';
import { createTable, tableCss, tableHtml } from './table.js';
import { partsCss } from './parts.js';

export const careerHtml = startHtml + pickHtml + tableHtml + seasonHtml + scorersHtml;
export const careerCss = partsCss + startCss + pickCss + tableCss + seasonCss + scorersCss;

// screens: the nodes by name. show(name): opens a screen. call(name, ...values): calls an option of createUI()
export function createCareerUi(screens, show, call) {
  const start = createStart(screens.careerStart, { open: (slot) => call('onCareerOpen', slot), create: (slot) => call('onCareerNew', slot), remove: (slot) => call('onCareerDelete', slot) });
  const pick = createPick(screens.careerPick, { start: (slot, choice) => call('onCareerCreate', slot, choice) });
  let shown = null; // the data of the table
  const table = createTable(screens.careerTable, { scorers: (league) => api.showScorers({ ...shown, league }), play: () => call('onCareerPlay'), end: () => call('onCareerEnd'), difficulty: (d) => call('onCareerDifficulty', d) });
  const season = createSeason(screens.careerSeason, { next: (choice) => call('onCareerNext', choice) });
  // Without set() the table stays as it was. The focus goes back to the button that has opened the list.
  const scorers = createScorers(screens.careerScorers, { back: () => { show('careerTable'); screens.careerTable.querySelector('[data-do=scorers]').focus({ preventScroll: true }); } });
  const open = (part, name) => (data) => { part.set(data); show(name); };
  const api = {
    render() { for (const part of [start, pick, table, season, scorers]) part.render(); },
    showStart: open(start, 'careerStart'), // { slots, own }
    showPick: open(pick, 'careerPick'), // { slot, own, difficulty }
    showTable(data) { shown = data; open(table, 'careerTable')(data); }, // { career, own, moved }
    showSeason: open(season, 'careerSeason'), // { career, own }
    showScorers: open(scorers, 'careerScorers'), // { career, own, league }. The button of the table opens it, and its own one leads back
  };
  return api;
}
