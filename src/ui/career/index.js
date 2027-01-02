// The eight screens of the league career in one place, for ui/index.js and ui/css.js. See docs/architecture.md, "League career".
import { cabinetCss, cabinetHtml, createCabinet } from './cabinet.js';
import { championCss, championHtml, createChampion } from './champion.js';
import { createEuro, euroCss, euroHtml } from './euro.js';
import { createPick, pickCss, pickHtml } from './pick.js';
import { createScorers, scorersCss, scorersHtml } from './scorers.js';
import { createSeason, seasonCss, seasonHtml } from './season.js';
import { createStart, startCss, startHtml } from './start.js';
import { createTable, tableCss, tableHtml } from './table.js';
import { keepFitting, partsCss } from './parts.js';

export const careerHtml = startHtml + pickHtml + tableHtml + seasonHtml + scorersHtml + euroHtml + cabinetHtml + championHtml;
export const careerCss = partsCss + startCss + pickCss + tableCss + seasonCss + scorersCss + euroCss + cabinetCss + championCss;

// screens: the nodes by name. show(name): opens a screen. call(name, ...values): calls an option of createUI()
export function createCareerUi(screens, show, call) {
  const start = createStart(screens.careerStart, { open: (slot) => call('onCareerOpen', slot), create: (slot) => call('onCareerNew', slot), remove: (slot) => call('onCareerDelete', slot) });
  const pick = createPick(screens.careerPick, { start: (slot, choice) => call('onCareerCreate', slot, choice) });
  let shown = null; // the data of the table
  const table = createTable(screens.careerTable, { scorers: (league) => api.showScorers({ ...shown, league }), euro: () => openEuro({ ...shown, moved: false }, 'table'), cabinet: () => openCabinet(shown, () => toTable('cabinet')), play: () => call('onCareerPlay'), end: () => call('onCareerEnd'), difficulty: (d) => call('onCareerDifficulty', d) });
  const season = createSeason(screens.careerSeason, { next: (choice) => call('onCareerNext', choice) });
  // Without set() the table stays as it was. The focus goes back to the button that has opened the list.
  const toTable = (button) => { show('careerTable'); screens.careerTable.querySelector(`[data-do=${button}]`).focus({ preventScroll: true }); };
  const scorers = createScorers(screens.careerScorers, { back: () => toTable('scorers') });
  // The Eurotops open from the table, or from main.js after a match of the child. Then the way back leads through main.js, which makes the table new.
  let cup = null, from = 'table';
  const euro = createEuro(screens.careerEuro, {
    back: () => (from === 'table' ? toTable('euro') : call('onCareerTable')),
    cabinet: () => openCabinet(cup, () => { show('careerEuro'); screens.careerEuro.querySelector('[data-do=cabinet]').focus({ preventScroll: true }); }),
    party: () => call('onCareerChampion'),
  });
  const openEuro = (data, way) => { cup = data; from = way; euro.set(data); show('careerEuro'); };
  // The cabinet opens from the table, from the Eurotops or from main.js after the ceremony, and leads back there.
  let leave = null;
  const cabinet = createCabinet(screens.careerCabinet, { back: () => leave() });
  const openCabinet = (data, back) => { leave = back; cabinet.set(data); show('careerCabinet'); };
  const champion = createChampion(screens.careerChampion, { done: () => call('onCareerChampionDone') });
  keepFitting(Object.entries(screens).filter(([name]) => name.startsWith('career')).map(([, node]) => node));
  const open = (part, name) => (data) => { part.set(data); show(name); };
  const api = {
    render() { for (const part of [start, pick, table, season, scorers, euro, cabinet, champion]) part.render(); },
    showStart: open(start, 'careerStart'), // { slots, own }
    showPick: open(pick, 'careerPick'), // { slot, own, difficulty }
    showTable(data) { shown = data; open(table, 'careerTable')(data); }, // { career, own, moved }
    showSeason: open(season, 'careerSeason'), // { career, own }
    showScorers: open(scorers, 'careerScorers'), // { career, own, league }. The button of the table opens it, and its own one leads back
    showEuro: (data) => openEuro(data, 'main'), // { career, own, moved }
    showCabinet: (data) => openCabinet(data, () => call('onCareerTable')), // { career, own }
    showChampion: open(champion, 'careerChampion'), // { career, own }
  };
  return api;
}
