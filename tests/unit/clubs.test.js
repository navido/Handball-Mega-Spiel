// The 54 clubs of the league career: the list, and how they look (club-looks.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CITIES } from '../../src/view/cities/index.js';
import { CLUBS, clubOf, clubStyle, clubTeam, LEAGUE_LEVELS, OWN } from '../../src/shared/clubs.js';
import { lookOf } from '../../src/shared/club-looks.js';
import { cleanTeam, dressPair, dressTeams, HAIR_COLORS, HAIR_STYLES, PATTERNS, PLAYER_NAME_MAX, readyTeam, SKINS } from '../../src/shared/team.js';
import { crestSvg, SHAPES, SYMBOLS } from '../../src/shared/crest.js';
import { tooClose } from '../../src/shared/color.js';
import { COUNTRIES } from '../../src/shared/world.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { STYLES } from '../../src/sim/tuning.js';

const unique = (list) => new Set(list).size === list.length;
const at = (path) => new URL(`../../${path}`, import.meta.url);
// The approved list: | place | **name** | real club | city | colours | ...
const rows = readFileSync(at('docs/career-teams.md'), 'utf8').split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((s) => s.trim()));

test('54 clubs with unique ids, names and cities', () => {
  assert.equal(CLUBS.length, 54);
  for (const key of ['id', 'name', 'city']) assert.ok(unique(CLUBS.map((c) => c[key])), key);
  for (const c of CLUBS) {
    assert.match(c.id, /^[a-z]+$/);
    assert.ok([...c.name].length <= 16, c.name);
    assert.notEqual(c.id, OWN);
    assert.equal(clubOf(c.id), c);
  }
  for (const league of [1, 2, 3]) assert.deepEqual(CLUBS.filter((c) => c.league === league).map((c) => c.place), Array.from({ length: 18 }, (_, i) => i + 1));
  for (const bad of ['nope', undefined, null, 5, {}, 'constructor']) assert.deepEqual([clubOf(bad), clubTeam(bad)], [null, null]);
});

test('the clubs are the approved ones, and no name of a real club is in the game', () => {
  assert.equal(rows.length, 54);
  CLUBS.forEach((c, i) => {
    const [place, name, , city, colours] = rows[i];
    assert.deepEqual([c.place, c.name, TEXTS.en[`career.city.${c.id}`], c.colours.join(', ')], [Number(place), name.replaceAll('*', ''), city, colours]);
  });
  const code = readdirSync(at('src/'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f.replaceAll('\\', '/'), at('src/')), 'utf8')).join('\n');
  for (const [, , real] of rows) assert.ok(!code.includes(real), real);
});

test('every league is stronger than the one below, and every club has its own strength', () => {
  for (const league of [1, 2, 3]) {
    const list = CLUBS.filter((c) => c.league === league).map((c) => c.strength), [low, high] = LEAGUE_LEVELS[league];
    assert.deepEqual([list[0], list[17]], [high, low]);
    assert.ok(unique(list) && list.every((s, i) => !i || s < list[i - 1]), `league ${league}`);
  }
  for (const i of [0, 1]) assert.ok(LEAGUE_LEVELS[1][i] > LEAGUE_LEVELS[2][i] && LEAGUE_LEVELS[2][i] > LEAGUE_LEVELS[3][i]);
});

test('every club is a complete team', () => {
  assert.ok(unique(CLUBS.map((c) => clubTeam(c.id).short)), 'short names');
  for (const c of CLUBS) {
    const team = clubTeam(c.id), kits = [team.colors, ...team.spare];
    assert.equal(clubTeam(c.id), team); // always the same object
    assert.deepEqual(lookOf(c), lookOf(c));
    assert.deepEqual([team.id, team.name], [c.id, c.name]);
    assert.match(team.short, /^[A-ZÄÖÜ]{3}$/u, c.id);
    assert.ok(PATTERNS.includes(team.pattern), c.id);
    assert.ok(Object.hasOwn(SHAPES, team.crest.shape) && (team.crest.path || Object.hasOwn(SYMBOLS, team.crest.symbol)), c.id);
    assert.ok(!/undefined|NaN/.test(crestSvg(team.crest)), c.id);
    for (const colour of [team.crest.color, ...kits.flatMap((k) => [k.shirt, k.shorts, k.accent, k.keeper])]) assert.match(colour, /^#[0-9a-f]{6}$/, c.id);
    assert.equal(team.players.length, 7);
    assert.ok(unique(team.players.map((p) => p.nr)) && unique(team.players.map((p) => p.name)), c.id);
    for (const p of team.players) {
      assert.ok(p.name && [...p.name].length <= PLAYER_NAME_MAX && Number.isInteger(p.nr) && p.nr >= 1 && p.nr <= 99, `${c.id} ${p.name}`);
      assert.ok(SKINS.includes(p.look.skin) && HAIR_COLORS.includes(p.look.hair) && HAIR_STYLES.includes(p.look.hairStyle), `${c.id} ${p.name}`);
    }
    assert.ok(Object.hasOwn(STYLES, clubStyle(c.id)), c.id);
    assert.equal(CITIES[c.id]?.id, c.id, `${c.id}: every club has a stadium of its own`);
  }
  assert.equal(CITIES[OWN].id, OWN);
});

test('any two teams of a career can be told apart', () => {
  const clubs = CLUBS.map((c) => clubTeam(c.id));
  for (const own of [readyTeam(cleanTeam(null)), ...clubs]) for (const other of clubs) {
    if (own === other) continue;
    const [home, away] = dressPair(own, other), h = home.colors, a = away.colors, label = `${own.id} ${other.id}`;
    assert.equal(h.shirt, own.colors.shirt); // the child keeps its kit
    assert.ok(!tooClose(h.shirt, a.shirt), label);
    if (home.pattern !== 'sides') assert.ok(!tooClose(h.accent, a.shirt), label);
    assert.ok(h.keeper && a.keeper, label);
    for (const [x, y] of [[h.keeper, h.shirt], [h.keeper, a.shirt], [a.keeper, h.shirt], [a.keeper, a.shirt], [h.keeper, a.keeper]]) assert.ok(!tooClose(x, y, 180), `${label} ${x} ${y}`);
  }
  assert.deepEqual(dressTeams(cleanTeam(null), clubTeam('kiel')), dressPair(readyTeam(cleanTeam(null)), clubTeam('kiel')));
});
