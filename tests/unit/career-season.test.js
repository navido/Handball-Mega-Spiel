import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, isOver, nextSeason, recordMatchday, seasonEnd } from '../../src/shared/league.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { newsOf, ring, seasonCss, seasonHtml, story } from '../../src/ui/career/season.js';

// Plays a season. wins = how often the child wins, 0..1
function play(career, wins) {
  for (let sum = 0; !isOver(career);) { sum += wins; const won = sum >= 1; if (won) sum -= 1; career = recordMatchday(career, won ? [12, 6] : [5, 12]); }
  return career;
}
const start = (teams = 10) => createCareer({ team: 'own', teams, legs: 1, difficulty: 'easy', seed: 4 });
const inLeague = (league, teams) => { let c = start(teams); for (let l = 3; l > league; l--) c = nextSeason(play(c, 1)); return c; };

test('the four moods of a real career: a party for the title and for going up, none for the others', () => {
  for (const teams of [10, 18]) {
    const tell = (league, wins) => story(seasonEnd(play(inLeague(league, teams), wins)));
    const title = tell(1, 1), up = tell(3, 1), down = tell(2, 0), stay = tell(3, 0);
    assert.deepEqual([title, up, down, stay].map((s) => [s.mood, s.from, s.to]), [['champion', 1, 1], ['up', 3, 2], ['down', 2, 3], ['stay', 3, 3]]);
    assert.ok(title.confetti > up.confetti && title.stars > up.stars && up.confetti > 0 && up.stars > 0 && up.falling > 0);
    for (const s of [down, stay]) assert.deepEqual([s.confetti, s.falling, s.stars], [0, 0, 0]);
  }
});

test('who stays and was close gets other words', () => {
  const stay = (place) => story({ mark: 'stay', place, league: 2, nextLeague: 2 });
  assert.equal(stay(3).title, 'career.season.mark.near');
  assert.equal(stay(4).title, 'career.season.mark.stay');
  assert.equal(stay(3).mood, 'stay');
});

test('every mood has a headline and a line below it in both languages', () => {
  const ends = ['champion', 'up', 'down', 'stay'].flatMap((mark) => [1, 3, 9].map((place) => ({ mark, place, league: 2, nextLeague: 2 })));
  for (const { title, sub } of ends.map(story)) for (const lang of ['de', 'en']) {
    assert.ok(TEXTS[lang][title].length <= 14, `${title} fits into one line`);
    assert.match(TEXTS[lang][sub], /\{league\}/);
  }
});

test('the news name the league that a club goes to', () => {
  const end = seasonEnd(play(inLeague(2), 0)), { champion, moves } = newsOf(end, 'own');
  assert.equal(champion, end.champion);
  assert.deepEqual(moves.map(({ way, to, ids }) => [way, to, ids]), [['up', 1, end.up[2]], ['down', 2, end.down[1]], ['up', 2, end.up[3]], ['down', 3, end.down[2]]]);
  assert.ok(moves[3].ids.includes('own'));
  const next = nextSeason(play(inLeague(2), 0)); // and they really play there
  for (const { to, ids } of moves) for (const id of ids) assert.ok(next.leagues[to - 1].includes(id), id);
});

test('the champion is not told twice when it is the child', () => {
  assert.equal(newsOf(seasonEnd(play(inLeague(1), 1)), 'own').champion, null);
});

test('the confetti rests beside the crest, not on it and not on the headline', () => {
  const all = ring(34);
  assert.equal(all.length, 34);
  for (const { x, y } of all) assert.ok(Math.abs(x) >= 60 && y <= 50, `${x}, ${y}`);
  assert.deepEqual(ring(34), all);
});

test('the page part and the styles keep the contract of the career screens', () => {
  assert.match(seasonHtml, /data-screen="careerSeason"/);
  assert.match(seasonHtml, /class="go" data-do="next"/);
  assert.deepEqual([...seasonHtml.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]).sort(), ['career', 'quit']);
  const rules = seasonCss.replace(/\/\*.*?\*\//gs, '').split('\n').filter((l) => l && !l.startsWith('@'));
  for (const r of rules) for (const sel of r.split('{')[0].split(',')) assert.match(sel, /^(\.hms )?\.hms-cseason/, sel);
  for (const [, name] of seasonCss.matchAll(/@keyframes (\S+?)\{/g)) assert.match(name, /^hms-cseason[A-Z]\w*$/);
});
