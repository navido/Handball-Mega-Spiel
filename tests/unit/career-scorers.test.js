import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, played, recordMatchday, topScorers } from '../../src/shared/league.js';
import { getLanguage, setLanguage } from '../../src/shared/i18n.js';
import { bestOf, cardsOf, isCut, isWide, medalOf, noteOf, rowText, scorersCss, scorersHtml, shownRows } from '../../src/ui/career/scorers.js';

test('the best ones are shown, and always the players of the child', () => {
  let career = createCareer({ team: 'own', teams: 18, legs: 1, difficulty: 'easy', seed: 5 });
  for (let i = 0; i < 6; i++) career = recordMatchday(career, [1, 12], [[0, 0, 0, 1, 0, 0, 0], null]);
  const all = topScorers(career), shown = shownRows(all, 10);
  assert.deepEqual(shown.slice(0, 10), all.slice(0, 10));
  assert.deepEqual(shown.slice(10), all.slice(10).filter((r) => r.mine));
  assert.deepEqual(shown.filter((r) => r.mine).map((r) => [r.player, r.goals]), [[3, 6]]);
  assert.ok(shownRows(topScorers(career, 1)).every((r) => !r.mine));
});

test('a line shows where somebody is missing above the players of the child', () => {
  const rows = [1, 2, 3, 9, 12].map((place) => ({ place }));
  assert.deepEqual(rows.map((r, i) => isCut(rows, i, 3)), [false, false, false, true, false]);
  assert.equal(isCut([{ place: 1 }, { place: 2 }, { place: 3 }], 2, 2), false, 'the next place directly below');
});

test('only wide names get smaller letters', () => {
  assert.deepEqual(['MAXIMILIA', 'Annemarie', 'Ferdinand', 'Mia'].map((name) => isWide(name)), [true, false, false, false]);
  assert.deepEqual(['HC Punktesammler', 'WILDWASSERWÖLF', 'Blitzfüchse'].map((name) => isWide(name, 12)), [true, true, false]);
});

test('the first three places get a medal', () => {
  assert.deepEqual([1, 2, 3, 4, 20].map(medalOf), ['gold', 'silver', 'bronze', '', '']);
});

test('the cards answer: who is the best, and who is my best', () => {
  const a = { id: 'a', goals: 9, place: 1 }, b = { id: 'b', goals: 9, place: 1 }, me = { id: 'own', goals: 7, place: 3, mine: true }, me2 = { ...me, player: 2 };
  assert.deepEqual(cardsOf([a, b, me, me2], true), [{ title: 'best', best: { row: a, more: 1 } }, { title: 'star', best: { row: me, more: 1 } }]);
  assert.deepEqual(cardsOf([a], true), [{ title: 'best', best: { row: a, more: 0 } }, { title: 'star', best: null }], 'no goal yet');
  assert.deepEqual(cardsOf([a], false).map((c) => c.title), ['best'], 'another league');
  const top = { ...me, goals: 9, place: 1 };
  assert.deepEqual(cardsOf([a, top], true), [{ title: 'both', best: { row: top, more: 1 } }], 'the child goes first among equals');
  assert.deepEqual(cardsOf([], true), []);
  assert.equal(bestOf([]), null);
});

test('a few words say why the list is empty or starts late', () => {
  const play = (career, days) => { while (played(career) < days) career = recordMatchday(career, [9, 7]); return career; };
  const fresh = createCareer({ team: 'own', teams: 10, legs: 1, difficulty: 'easy', seed: 5 });
  const old = (days) => { const c = play(fresh, days); return { ...c, season: { ...c.season, scorers: c.season.results.map(() => null) } }; }; // as version 5.5 left it
  assert.deepEqual(noteOf(fresh), ['none']);
  assert.equal(noteOf(play(fresh, 3)), null);
  assert.deepEqual(noteOf(old(4)), ['soon']);
  assert.deepEqual(noteOf(old(9)), ['nextSeason']);
  assert.deepEqual(noteOf(play(old(4), 6)), ['since', { n: 5 }]);
});

test('a screen reader hears the whole row', () => {
  const old = getLanguage(), row = { place: 2, goals: 12, mine: true }, mia = { name: 'Mia', nr: 7 };
  setLanguage('de');
  assert.equal(rowText(row, mia, 'Blitzfüchse'), 'Platz 2: Mia, Nummer 7, Blitzfüchse. Tore: 12. Spielt in deinem Team!');
  setLanguage('en');
  assert.equal(rowText({ ...row, mine: false }, mia, 'Kassel MT'), 'Place 2: Mia, number 7, Kassel MT. Goals: 12.');
  setLanguage(old);
});

test('the way back is the main button, so it gets the focus', () => {
  assert.equal(scorersHtml.match(/class="go"/g).length, 1);
  assert.match(scorersHtml, /class="go" data-do="back"/);
});

test('the screen keeps to the rules of the career screens', () => {
  assert.match(scorersHtml, /data-screen="careerScorers"/);
  assert.doesNotMatch(scorersHtml, /data-act/);
  for (const [, name] of scorersCss.matchAll(/@keyframes ([\w-]+)/g)) assert.match(name, /^hms-cscorers[A-Z]\w+$/);
  const rules = scorersCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^}]*\}/g)) for (const s of selectors.split(',')) assert.match(s.trim(), /^\.hms-cscorers/, s);
});
