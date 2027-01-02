import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, matchdays, overview, recordMatchday, SLOTS } from '../../src/shared/league.js';
import { setLanguage } from '../../src/shared/i18n.js';
import { describe, firstNew, percent, startCss, startHtml } from '../../src/ui/career/start.js';

const career = (days = 0) => {
  let c = createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 1 });
  for (let i = 0; i < days; i++) c = recordMatchday(c, [9, 5]);
  return c;
};

test('a new career is the main button only when there is nothing to continue', () => {
  const c = career();
  assert.equal(firstNew([null, null, null]), 0);
  for (const slots of [[c, null, null], [null, null, c], [c, c, c]]) assert.equal(firstNew(slots), -1);
});

test('the bar shows how much of the season is played', () => {
  assert.equal(percent(overview(career(0))), 0);
  assert.equal(percent(overview(career(3))), 33);
  assert.equal(percent(overview(career(matchdays(career())))), 100);
  assert.equal(percent({ played: 0, of: 0 }), 0);
});

test('a screen reader hears everything that the card shows', () => {
  const o = { season: 2, league: 3, place: 4, played: 5, of: 9, over: false };
  setLanguage('de');
  assert.equal(describe('Blitz', o), 'Blitz, 3. Liga, Platz 4, Saison 2, 5 von 9 Spielen gespielt');
  assert.equal(describe('Blitz', { ...o, played: 9, over: true }), 'Blitz, 3. Liga, Platz 4, Saison 2, Fertig!');
  assert.equal(describe('Blitz', { ...o, played: 0 }), 'Blitz, 3. Liga, Saison 2, 0 von 9 Spielen gespielt'); // nobody has earned a place yet
  setLanguage('en');
  assert.equal(describe('Blitz', o), 'Blitz, League 3, Place 4, Season 2, 5 of 9 matches played');
  setLanguage('de');
});

test('the page has one card for each save, and only the button to the menu uses data-act', () => {
  assert.equal(startHtml.split('data-slot=').length - 1, SLOTS);
  assert.deepEqual([...startHtml.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]), ['quit']);
});

test('the styles stay on this screen', () => {
  const css = startCss.replace(/\/\*.*?\*\//gs, '').replace(/@keyframes [^{]+\{(?:[^{}]*\{[^}]*\})*\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const [, selectors] of css.matchAll(/([^{}]+)\{[^}]*\}/g)) assert.ok(selectors.trim().startsWith('.hms-cstart'), selectors);
  for (const [, name] of startCss.matchAll(/@keyframes ([\w-]+)/g)) assert.match(name, /^hms-cstart[A-Z]\w*$/);
});
