import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, matchday, played, recordMatchday, table } from '../../src/shared/league.js';
import { getLanguage, setLanguage } from '../../src/shared/i18n.js';
import { climbs, firstView, hasWay, isFull, isLong, isWide, markOf, outcome, ownFirst, readingTime, resultText, rowText, scrollFor, sides, signed, tableCss, tableHtml, unranked, wayOf } from '../../src/ui/career/table.js';

const play = (teams, days, score = [9, 7]) => { let c = createCareer({ team: 'own', teams, legs: 1, difficulty: 'easy', seed: 5 }); while (played(c) < days) c = recordMatchday(c, score); return c; };
const inLanguage = (lang, fn) => { const old = getLanguage(); setLanguage(lang); try { fn(); } finally { setLanguage(old); } };

test('every team moves from its old place to the new one', () => {
  for (const [teams, days] of [[10, 1], [10, 5], [18, 8]]) {
    const career = play(teams, days), before = table(career, 3, days - 1), after = table(career, 3), way = climbs(before, after);
    assert.ok(Object.values(way).some(Boolean), 'somebody moves');
    // the old places that the animation starts from are all the places, each once
    assert.deepEqual(after.map((r) => r.place + way[r.id]).sort((a, b) => a - b), before.map((r) => r.place));
    for (const r of before) assert.equal(after.find((x) => x.id === r.id).place + way[r.id], r.place);
  }
  assert.deepEqual(climbs([{ id: 'a', place: 1 }, { id: 'b', place: 2 }], [{ id: 'b', place: 1 }, { id: 'a', place: 2 }]), { b: 1, a: -1 });
  assert.deepEqual(climbs([], [{ id: 'new', place: 4 }]), { new: 0 });
  assert.deepEqual([wayOf(5, 3), wayOf(3, 5), wayOf(4, 4)], ['climb', 'fall', 'same']);
});

test("the child's row is completely visible on every place", () => {
  for (const [rows, row, box] of [[18, 31, 208], [18, 31, 250], [18, 31, 330], [10, 21, 208], [10, 21, 150]]) {
    for (let place = 1; place <= rows; place++) {
      const top = scrollFor(place, rows, row, box), y = (place - 1) * row;
      assert.ok(top >= 0 && top <= Math.max(0, rows * row - 2 - box), `${place}: inside of the list`);
      assert.ok(y >= top && y + row - 2 <= top + box, `place ${place} of ${rows} in ${box}px`);
    }
  }
  assert.equal(scrollFor(10, 10, 21, 300), 0, 'a list that fits does not scroll');
  assert.equal(scrollFor(9, 18, 31, 208) % 31, 0, 'a whole row is at the top');
});

test('the zones have a symbol, and league 1 a cup for the first', () => {
  const career = play(18, 3), marks = (league) => table(career, league).map((r) => markOf(r, league));
  assert.deepEqual(marks(3).slice(0, 3), ['up', 'up', null]);
  assert.equal(marks(3).includes('down'), false);
  assert.deepEqual(marks(2).slice(-3), [null, 'down', 'down']);
  assert.deepEqual([marks(1)[0], marks(1)[1], marks(1)[17]], ['first', null, 'down']);
});

test('a screen reader hears the whole row and the result', () => {
  const row = { place: 2, mine: true, played: 4, diff: -3, points: 5, zone: 'up' };
  inLanguage('de', () => {
    assert.equal(rowText(row, 'Blitzfüchse', 3), 'Platz 2: Blitzfüchse. Spiele: 4. Tordifferenz: −3. Punkte: 5. Das bist du! (steigt auf)');
    assert.equal(rowText({ ...row, mine: false, zone: null }, 'Tee Titanen', 3), 'Platz 2: Tee Titanen. Spiele: 4. Tordifferenz: −3. Punkte: 5.');
    assert.equal(resultText({ goals: [9, 12] }, 'A', 'B'), 'A gegen B: 9 zu 12');
  });
  inLanguage('en', () => assert.match(rowText(row, 'Blitzfüchse', 3), /^Place 2: .*This is you! \(goes up\)$/));
  assert.deepEqual([signed(4), signed(0), signed(-4)], ['+4', '0', '−4']);
});

test('the match of the child comes first, and its result counts from the side of the child', () => {
  const career = play(10, 3), games = matchday(career, 3), list = ownFirst(games);
  assert.equal(list[0].mine, true);
  assert.deepEqual(list.slice(1), games.filter((m) => !m.mine));
  for (const [score, mark] of [[[9, 7], 'win'], [[7, 7], 'draw'], [[6, 7], 'loss']]) {
    const c = play(10, 2, score), own = [1, 2].map((day) => matchday(c, day).find((m) => m.mine));
    assert.equal(new Set(own.map((m) => m.home === 'own')).size, 2, 'once at home, once away');
    for (const m of own) assert.equal(outcome(m, 'own'), mark);
  }
});

test("the child's own match reads the same everywhere: the child first. The others keep the home team first", () => {
  const away = { home: 'kassel', away: 'own', goals: [6, 9], mine: true }, home = { home: 'own', away: 'kassel', goals: [9, 6], mine: true };
  assert.deepEqual(sides(away, 'own'), { ids: ['own', 'kassel'], goals: [9, 6], place: 'away' });
  assert.deepEqual(sides(home, 'own'), { ids: ['own', 'kassel'], goals: [9, 6], place: 'home' });
  assert.deepEqual(sides({ home: 'kassel', away: 'kiel', goals: [6, 9], mine: false }, 'own'), { ids: ['kassel', 'kiel'], goals: [6, 9], place: null });
  inLanguage('de', () => {
    assert.equal(resultText(sides(away, 'own'), 'Blitzfüchse', 'Kassel MT'), 'Auswärtsspiel. Blitzfüchse gegen Kassel MT: 9 zu 6');
    assert.equal(resultText(sides(home, 'own'), 'Blitzfüchse', 'Kassel MT'), 'Heimspiel. Blitzfüchse gegen Kassel MT: 9 zu 6');
  });
  inLanguage('en', () => assert.equal(resultText(sides(away, 'own'), 'A', 'B'), 'Away match. A against B: 9 to 6'));
});

test('the results come first only right after a matchday and only with motion', () => {
  const career = play(10, 2);
  assert.equal(firstView({ career, moved: true }, false), 'results');
  assert.equal(firstView({ career, moved: true }, true), 'table');
  assert.equal(firstView({ career, moved: false }, false), 'table');
  assert.equal(firstView({ career: play(10, 0), moved: true }, false), 'table');
  assert.ok(readingTime(9) > readingTime(5) && readingTime(9) < 6000);
});

test('before the first match nobody has a place, and after it nobody comes from one', () => {
  const name = (id) => ({ own: 'Zebras' }[id] || id), rows = table(play(10, 0), 3), list = unranked(rows, name);
  assert.deepEqual(list.map((r) => r.id).sort(), rows.map((r) => r.id).sort());
  assert.equal(list[9].id, 'own', 'the order of the names');
  for (const r of list) assert.deepEqual([r.place, r.zone, markOf(r, 1)], [null, null, null]);
  inLanguage('de', () => assert.equal(rowText(list[9], 'Zebras', 3), 'Zebras. Noch kein Spiel. Das bist du!'));
  assert.deepEqual([0, 1, 2].map((days) => hasWay(play(10, days), true)), [false, false, true]);
  assert.equal(hasWay(play(10, 5), false), false);
});

test('long names get smaller letters', () => {
  assert.deepEqual(['MAMMUTMONSTER!', 'Hauptstadt Hunde', 'Blitzfüchse'].map(isWide), [true, false, false]);
  assert.deepEqual(['Heinzelmännchen', 'HC Orangenburg', 'Hauptstadt Hunde', 'Tee Titanen', 'Blitzfüchse'].map(isLong), [true, true, false, false, false]);
  assert.deepEqual(['Hauptstadt Hunde', 'Tee Titanen'].map(isFull), [true, false]);
});

test('the screen keeps to the rules of the career screens', () => {
  assert.deepEqual([...tableHtml.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]).sort(), ['career', 'quit']);
  for (const [, name] of tableCss.matchAll(/@keyframes ([\w-]+)/g)) assert.match(name, /^hms-ctable[A-Z]\w+$/);
  const rules = tableCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const [, selectors] of rules.matchAll(/([^{}]+)\{[^}]*\}/g)) for (const s of selectors.split(',')) assert.match(s.trim(), /^\.hms-ctable/, s);
});
