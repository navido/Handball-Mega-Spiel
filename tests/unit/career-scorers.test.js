import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, recordMatchday, topScorers } from '../../src/shared/league.js';
import { getLanguage, setLanguage } from '../../src/shared/i18n.js';
import { rowText, scorersCss, scorersHtml, shownRows } from '../../src/ui/career/scorers.js';

test('the best ones are shown, and always the players of the child', () => {
  let career = createCareer({ team: 'own', teams: 18, legs: 1, difficulty: 'easy', seed: 5 });
  for (let i = 0; i < 6; i++) career = recordMatchday(career, [1, 12], [[0, 0, 0, 1, 0, 0, 0], null]);
  const all = topScorers(career), shown = shownRows(all, 10);
  assert.deepEqual(shown.slice(0, 10), all.slice(0, 10));
  assert.deepEqual(shown.slice(10), all.slice(10).filter((r) => r.mine));
  assert.deepEqual(shown.filter((r) => r.mine).map((r) => [r.player, r.goals]), [[3, 6]]);
  assert.ok(shownRows(topScorers(career, 1)).every((r) => !r.mine));
});

test('a screen reader hears the whole row', () => {
  const old = getLanguage(), row = { place: 2, goals: 12, mine: true };
  setLanguage('de');
  assert.equal(rowText(row, 'Mia', 'Blitzfüchse'), 'Platz 2: Mia, Blitzfüchse. Tore: 12. Spielt in deinem Team!');
  setLanguage('en');
  assert.equal(rowText({ ...row, mine: false }, 'Mia', 'Kassel MT'), 'Place 2: Mia, Kassel MT. Goals: 12.');
  setLanguage(old);
});

test('the screen keeps to the rules of the career screens', () => {
  assert.match(scorersHtml, /data-screen="careerScorers"/);
  assert.doesNotMatch(scorersHtml, /data-act/);
  for (const [, name] of scorersCss.matchAll(/@keyframes ([\w-]+)/g)) assert.match(name, /^hms-cscorers[A-Z]\w+$/);
  const rules = scorersCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^}]*\}/g)) for (const s of selectors.split(',')) assert.match(s.trim(), /^\.hms-cscorers/, s);
});
