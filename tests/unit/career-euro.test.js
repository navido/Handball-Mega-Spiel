// The screen of the Eurotops (src/ui/career/euro.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { careerIn, playUntil } from '../../dev/ui/states.js';
import { cupRound, groupTable, ROUNDS, roundsPlayed, winnerOfMatch } from '../../src/shared/euro.js';
import { getLanguage, setLanguage, t } from '../../src/shared/i18n.js';
import { canReach, euroCss, euroHtml, firstView, groupOf, isOwn, mainView, matchText, noteOf, ownFirst, rowText, shownRound, sidesOf, wordOf } from '../../src/ui/career/euro.js';

const inGerman = (fn) => { const old = getLanguage(); setLanguage('de'); try { fn(); } finally { setLanguage(old); } };
const key = (career) => noteOf(career).key.replace('career.euro.', '');
// The career with another cup: the results of the rounds are changed by hand
const withCup = (career, change) => { const c = structuredClone(career); change(c.season.euro); return c; };

test('the line says what the cup means for the child', () => {
  assert.deepEqual(['watch', 'qualified', 'draw', 'groups', 'quarter', 'final', 'won', 'out'].map((kind) => key(careerIn(kind))),
    ['goal', 'qualified', 'in', 'good', 'quarter', 'final', 'won', 'out']);
  const career = careerIn('draw');
  assert.equal(key({ ...career, season: { ...career.season, euro: null } }), 'soon');
  assert.deepEqual(['watch', 'draw', 'out'].map((kind) => noteOf(careerIn(kind)).tone), ['off', 'good', 'plain']);
  assert.equal(key(playUntil(careerIn('draw'), (c) => roundsPlayed(c.season.euro) >= 5)), 'final');
});

test('the line names the group, then the place', () => {
  const fresh = careerIn('draw'), { euro } = fresh.season;
  assert.equal(noteOf(fresh).vars.group, 'ABCD'[groupOf(euro, 'own')]);
  const lost = playUntil(fresh, (c) => roundsPlayed(c.season.euro) >= 1, (next) => (next.competition === 'euro' ? [5, 14] : [14, 5]));
  assert.equal(key(lost), 'need');
  const cup = lost.season.euro, row = groupTable(cup, groupOf(cup, 'own')).find((r) => r.id === 'own');
  assert.equal(noteOf(lost).vars.n, row.place);
});

test('who loses the final is second, not just out', () => {
  const lost = withCup(careerIn('won'), (cup) => { cup.results[5] = cup.results[5].map(([a, b]) => [b, a]); });
  assert.equal(key(lost), 'second');
});

test('the line never promises what cannot happen any more', () => {
  const row = (id, points, played = 2) => ({ id, points, played });
  assert.equal(canReach([row('a', 4), row('b', 4), row('own', 0), row('c', 0)], 'own'), false);
  assert.equal(canReach([row('a', 4), row('b', 2), row('c', 2), row('own', 0)], 'own'), true);
  assert.equal(canReach([row('a', 2, 1), row('b', 2, 1), row('own', 0, 1), row('c', 0, 1)], 'own'), true);
});

test('the screen opens on what matters now', () => {
  assert.deepEqual(['draw', 'groups', 'quarter', 'won'].map((k) => mainView(careerIn(k).season.euro)), ['groups', 'groups', 'tree', 'tree']);
  assert.equal(mainView(null), 'groups');
  const career = careerIn('groups');
  assert.equal(firstView({ career, moved: false }, false), 'groups');
  assert.equal(firstView({ career, moved: true }, false), 'matches', 'after a match its results come first');
  assert.equal(firstView({ career, moved: true }, true), 'groups', 'reduced motion: nothing changes by itself');
  assert.equal(firstView({ career: { ...career, season: { euro: null } }, moved: true }, false), 'groups');
  assert.deepEqual(['draw', 'groups', 'won'].map((k) => shownRound(careerIn(k).season.euro)), [1, 2, 6]);
});

test('the match of the child comes first, and the child stands first in it', () => {
  for (const kind of ['groups', 'final']) {
    const cup = careerIn(kind).season.euro, matches = cupRound(cup, roundsPlayed(cup)), sorted = ownFirst(matches, 'own');
    assert.ok(isOwn(sorted[0], 'own'));
    assert.equal(sorted.length, matches.length);
    assert.equal(sidesOf(sorted[0], 'own').ids[0], 'own');
  }
  const match = { home: 'a', away: 'own', goals: [9, 8], shootout: [3, 4] };
  assert.deepEqual(sidesOf(match, 'own'), { ids: ['own', 'a'], goals: [8, 9], shootout: [4, 3] });
  assert.deepEqual(sidesOf(match, 'x'), { ids: ['a', 'own'], goals: [9, 8], shootout: [3, 4] });
  assert.deepEqual(sidesOf({ home: 'a', away: 'own', goals: null, shootout: null }, 'own'), { ids: ['own', 'a'], goals: null, shootout: null });
});

test('a word beside the result: points in the group, going on in the knockout, the cup after the final', () => {
  const match = { home: 'a', away: 'own', goals: [9, 9], shootout: null, group: 1, neutral: false }, knockout = { ...match, group: null, shootout: [3, 4] };
  assert.equal(wordOf(match, 'own'), 'career.table.draw');
  assert.equal(winnerOfMatch(knockout), 'own');
  assert.equal(wordOf(knockout, 'own'), 'career.euro.through');
  assert.equal(wordOf(knockout, 'a'), 'career.euro.lost');
  assert.equal(wordOf({ ...knockout, neutral: true }, 'own'), 'career.euro.champion');
});

test('a screen reader hears a match with its shoot-out, and who is not known yet', () => inGerman(() => {
  assert.equal(matchText({ goals: [9, 9], shootout: [4, 3] }, ['Blitzfüchse', 'Zimt Elche']), 'Blitzfüchse gegen Zimt Elche: 9 zu 9. Siebenmeter: 4 zu 3');
  assert.equal(matchText({ goals: [9, 7], shootout: null }, ['Blitzfüchse', 'Zimt Elche']), 'Blitzfüchse gegen Zimt Elche: 9 zu 7');
  assert.equal(matchText({ goals: null, shootout: null }, ['Zimt Elche', null]), 'Zimt Elche gegen noch offen');
}));

test('a screen reader hears a row, and who goes on', () => inGerman(() => {
  const row = { place: 2, played: 2, diff: -3, points: 2, zone: 'next' };
  assert.equal(rowText(row, 'Blitzfüchse', true, true), 'Platz 2: Blitzfüchse. Spiele: 2. Tordifferenz: −3. Punkte: 2. Das bist du! (kommt weiter)');
  assert.equal(rowText(row, 'Zimt Elche', false, false), 'Zimt Elche. Noch kein Spiel.');
}));

test('every line and word of the screen has a text', () => {
  const keys = ['soon', 'goal', 'qualified', 'in', 'good', 'need', 'last', ...new Set(ROUNDS.slice(3)), 'out', 'second', 'won', 'through', 'lost', 'champion'];
  for (const k of keys) assert.notEqual(t(`career.euro.${k}`), `career.euro.${k}`);
});

test('the screen keeps to the rules of the career screens', () => {
  assert.match(euroHtml, /data-screen="careerEuro"/);
  assert.match(euroHtml, /data-do="cabinet"/);
  assert.doesNotMatch(euroHtml, /data-act/);
  assert.equal(euroHtml.match(/class="go"/g).length, 1); // the way back gets the focus
  assert.match(euroHtml, /class="go" data-do="back"/);
  for (const [, name] of euroCss.matchAll(/@keyframes ([\w-]+)/g)) assert.match(name, /^hms-ceuro[A-Z]\w+$/);
  const rules = euroCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^}]*\}/g)) for (const s of selectors.split(',')) assert.match(s.trim(), /^\.hms-ceuro/, s);
});
