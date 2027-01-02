// The 14 European teams of the Eurotops: the list, and how they look (euro-looks.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CLUBS, clubOf, clubStyle, clubTeam, hallOf, OWN } from '../../src/shared/clubs.js';
import { EURO_CLUBS, euroClubOf, FINAL_HALL } from '../../src/shared/euro-clubs.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { cleanTeam, dressPair, HAIR_COLORS, HAIR_STYLES, PATTERNS, PLAYER_NAME_MAX, readyTeam, SKINS } from '../../src/shared/team.js';
import { crestSvg, SHAPES, SYMBOLS } from '../../src/shared/crest.js';
import { tooClose } from '../../src/shared/color.js';
import { COUNTRIES } from '../../src/shared/world.js';
import { STYLES } from '../../src/sim/tuning.js';

const unique = (list) => new Set(list).size === list.length;
const at = (path) => new URL(`../../${path}`, import.meta.url);
// | place | **name** | real club | country | city | colours | landmark | joke | hall |
const rows = readFileSync(at('docs/career-europe.md'), 'utf8').split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((s) => s.trim()));

test('the 14 teams are the ones of the document, and no name of a real club is in the game', () => {
  assert.equal(rows.length, 14);
  assert.equal(EURO_CLUBS.length, 14);
  EURO_CLUBS.forEach((c, i) => {
    const [place, name, , country, city, colours, , , hall] = rows[i];
    assert.deepEqual([String(c.place), c.name, c.country, c.cityEn, c.colours.join(', '), c.hall], [place, name.replaceAll('*', ''), country.toLowerCase(), city, colours, hall.toLowerCase()]);
  });
  const code = readdirSync(at('src/'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f.replaceAll('\\', '/'), at('src/')), 'utf8')).join('\n');
  for (const [, , real] of rows) assert.ok(!code.includes(real), real);
});

test('ids, names and cities are unique among all 68 teams, and every city has a text', () => {
  const all = [...CLUBS, ...EURO_CLUBS];
  for (const key of ['id', 'name', 'city']) assert.ok(unique(all.map((c) => c[key])), key);
  for (const c of EURO_CLUBS) {
    assert.match(c.id, /^[a-z]+$/);
    assert.ok([...c.name].length <= 16, c.name);
    assert.ok(c.id !== OWN && !COUNTRIES.some((l) => l.id === c.id));
    assert.deepEqual([clubOf(c.id), euroClubOf(c.id)], [null, c]); // never in a league
    assert.deepEqual([TEXTS.de[`career.city.${c.id}`], TEXTS.en[`career.city.${c.id}`]], [c.city, c.cityEn]);
  }
  for (const bad of ['nope', 'kiel', undefined, null, {}, 'constructor']) assert.equal(euroClubOf(bad), null);
});

test('a European team plays in the borrowed hall of the document', () => {
  const halls = COUNTRIES.map((c) => c.id);
  for (const c of EURO_CLUBS) assert.ok(hallOf(c.id) === c.hall && halls.includes(c.hall), c.id);
  assert.ok(halls.includes(FINAL_HALL));
});

test('every European team is a complete team', () => {
  assert.ok(unique([...CLUBS, ...EURO_CLUBS].map((c) => clubTeam(c.id).short)), 'short names');
  for (const c of EURO_CLUBS) {
    const team = clubTeam(c.id);
    assert.equal(clubTeam(c.id), team); // always the same object
    assert.deepEqual([team.id, team.name], [c.id, c.name]);
    assert.match(team.short, /^[A-ZÄÖÜ]{3}$/u, c.id);
    assert.ok(PATTERNS.includes(team.pattern) && Object.hasOwn(STYLES, clubStyle(c.id)), c.id);
    assert.ok(Object.hasOwn(SHAPES, team.crest.shape) && (team.crest.path || Object.hasOwn(SYMBOLS, team.crest.symbol)), c.id);
    assert.ok(!/undefined|NaN/.test(crestSvg(team.crest)), c.id);
    for (const colour of [team.crest.color, ...[team.colors, ...team.spare].flatMap((k) => [k.shirt, k.shorts, k.accent, k.keeper])]) assert.match(colour, /^#[0-9a-f]{6}$/, c.id);
    assert.equal(team.players.length, 7);
    assert.ok(unique(team.players.map((p) => p.nr)) && unique(team.players.map((p) => p.name)), c.id);
    for (const p of team.players) {
      assert.ok(p.name && [...p.name].length <= PLAYER_NAME_MAX && Number.isInteger(p.nr) && p.nr >= 1 && p.nr <= 99, `${c.id} ${p.name}`);
      assert.ok(SKINS.includes(p.look.skin) && HAIR_COLORS.includes(p.look.hair) && HAIR_STYLES.includes(p.look.hairStyle), `${c.id} ${p.name}`);
    }
  }
});

test('any team of a career and any European team can be told apart', () => {
  const europe = EURO_CLUBS.map((c) => clubTeam(c.id));
  for (const own of [readyTeam(cleanTeam(null)), ...CLUBS.map((c) => clubTeam(c.id))]) for (const other of europe) {
    const [home, away] = dressPair(own, other), h = home.colors, a = away.colors, label = `${own.id} ${other.id}`;
    assert.ok(!tooClose(h.shirt, a.shirt), label);
    if (home.pattern !== 'sides') assert.ok(!tooClose(h.accent, a.shirt), label);
    for (const [x, y] of [[h.keeper, h.shirt], [h.keeper, a.shirt], [a.keeper, h.shirt], [a.keeper, a.shirt], [h.keeper, a.keeper]]) assert.ok(x && y && !tooClose(x, y, 180), `${label} ${x} ${y}`);
  }
});
