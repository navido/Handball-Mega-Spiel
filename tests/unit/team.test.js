import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, cleanTeam, defaultTeam, dressTeams, HAIR_COLORS, HAIR_STYLES, nextNumber, PALETTE, PATTERNS, shuffle, SKINS, TEAM_NAME_MAX } from '../../src/shared/team.js';
import { SHAPES, SYMBOLS, crestSvg } from '../../src/shared/crest.js';
import { tooClose } from '../../src/shared/color.js';
import { TEAMS } from '../../src/shared/teams.js';
import { COUNTRIES } from '../../src/shared/world.js';
import { TEXTS } from '../../src/shared/i18n.js';

const withKit = (kit) => ({ ...defaultTeam(), kit: { ...defaultTeam().kit, ...kit } });

test('the first own team looks like the Blitzfüchse', () => {
  assert.deepEqual(cleanTeam(null), defaultTeam());
  assert.deepEqual(cleanTeam(defaultTeam()), defaultTeam()); // every default value is a choice in the editor
  const [home, away] = dressTeams(defaultTeam(), TEAMS.germany);
  for (const k of ['name', 'short', 'pattern', 'crest', 'colors', 'players']) assert.deepEqual(home[k], TEAMS.blitz[k], k);
  assert.deepEqual(away.colors, TEAMS.germany.colors);
});

test('broken saved data becomes a complete team', () => {
  for (const raw of [undefined, 5, 'x', [], {}, { players: 'no' }, { players: [null, 7] }, { name: 9, crest: 1, kit: [] }]) assert.deepEqual(cleanTeam(raw), defaultTeam());
  const t = cleanTeam({ name: 'Löwen', crest: { shape: 'constructor', symbol: 'fox' }, kit: { shirt: 'toString', accent: 'pink' }, players: [{ nr: 7 }, { nr: 7 }, { nr: 0 }, { nr: 100 }, { nr: 1.5 }] });
  assert.equal(t.name, 'Löwen');
  assert.deepEqual(t.crest, { shape: 'shield', symbol: 'fox', color: 'navy' });
  assert.deepEqual([t.kit.shirt, t.kit.accent], ['orange', 'pink']);
  assert.equal(new Set(t.players.map((p) => p.nr)).size, 7);
});

test('names keep letters of all languages and never carry HTML', () => {
  assert.equal(cleanName('  Zoë   Ünal ', 14, 'x'), 'Zoë Ünal');
  assert.equal(cleanName('Łukasz', 9, 'x'), 'Łukasz');
  assert.equal(cleanName('<img src=x>', 14, 'x'), 'img srcx');
  assert.equal(cleanName('123456789012345678', TEAM_NAME_MAX, 'x').length, TEAM_NAME_MAX);
  for (const bad of ['', '  ', '...', '🦊', null, {}]) assert.equal(cleanName(bad, 9, 'Mia'), 'Mia');
});

test('shirt numbers stay unique', () => {
  const { players } = defaultTeam(); // 1, 7, 9, 10, 13, 17, 22
  assert.equal(nextNumber(players, 1, 1), 8);
  assert.equal(nextNumber(players, 2, 1), 11);
  assert.equal(nextNumber(players, 0, -1), 99);
  assert.equal(nextNumber([{ nr: 99 }, { nr: 1 }], 0, 1), 2);
});

test('teams and keepers can be told apart with every kit', () => {
  for (const { team } of COUNTRIES) for (const shirt of Object.keys(PALETTE)) for (const accent of Object.keys(PALETTE)) for (const pattern of PATTERNS) {
    const [home, away] = dressTeams(withKit({ shirt, accent, pattern }), team), label = `${team.id} ${shirt} ${accent} ${pattern}`;
    const h = home.colors, a = away.colors;
    assert.ok(!tooClose(h.shirt, a.shirt), label);
    if (pattern !== 'sides') assert.ok(!tooClose(h.accent, a.shirt), label);
    assert.ok(h.keeper && a.keeper, label);
    for (const [x, y] of [[h.keeper, h.shirt], [h.keeper, a.shirt], [a.keeper, h.shirt], [a.keeper, a.shirt], [h.keeper, a.keeper]]) assert.ok(!tooClose(x, y, 180), `${label} ${x} ${y}`);
  }
});

test('the dice change something and give valid teams', () => {
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const lang of ['de', 'en']) {
    const names = TEXTS[lang]['team.names'].split(',');
    let team = defaultTeam();
    for (let i = 0; i < 100; i++) for (const part of ['crest', 'kit', 'player']) {
      const next = shuffle(team, part, { index: i % 7, names, random });
      assert.notDeepEqual(next, team);
      assert.deepEqual(cleanTeam(next), next);
      if (part === 'player') assert.deepEqual(next.players.map((p) => p.name), team.players.map((p) => p.name));
      team = next;
    }
    for (const n of names) assert.equal(cleanName(n, TEAM_NAME_MAX, null), n); // fits into the field
  }
});

test('every choice has a text and a crest', () => {
  const lists = { color: Object.keys(PALETTE), shape: Object.keys(SHAPES), symbol: Object.keys(SYMBOLS), pattern: PATTERNS, hair: HAIR_STYLES };
  for (const [k, ids] of Object.entries(lists)) for (const id of ids) assert.ok(TEXTS.de[`${k}.${id}`], `${k}.${id}`);
  for (const shape of lists.shape) for (const symbol of lists.symbol) assert.ok(!/undefined|NaN/.test(crestSvg({ shape, symbol, color: '#1478d4' })));
  assert.equal(new Set([...SKINS, ...HAIR_COLORS]).size, 14);
});
