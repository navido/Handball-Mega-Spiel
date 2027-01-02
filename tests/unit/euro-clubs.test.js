// The 14 European teams of the Eurotops: the list, and how they look (euro-looks.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CLUBS, clubOf, clubStyle, clubTeam, hallOf, OWN } from '../../src/shared/clubs.js';
import { EURO_CLUBS, euroClubOf, FINAL_HALL } from '../../src/shared/euro-clubs.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { cleanName, cleanTeam, dressPair, HAIR_COLORS, HAIR_STYLES, PALETTE, PATTERNS, PLAYER_NAME_MAX, readyTeam, SKINS } from '../../src/shared/team.js';
import { crestSvg, SHAPES, SYMBOLS } from '../../src/shared/crest.js';
import { tooClose } from '../../src/shared/color.js';
import { TEAMS } from '../../src/shared/teams.js';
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

// SVG path data -> points on the line. Throws when something cannot be read. club-looks.test.js has the same reader with tests of its own.
const SIZE = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 };
function pointsOf(d) {
  const tokens = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)|[^\s,]/gi), points = [];
  let i = 0, x = 0, y = 0, start = [0, 0], handle = null, cmd = '';
  assert.equal(tokens[0], 'M');
  while (i < tokens.length) {
    if (/^[a-z]$/i.test(tokens[i])) cmd = tokens[i++];
    else assert.ok(!/z/i.test(cmd), 'numbers after z');
    const type = cmd.toUpperCase(), own = cmd === type, size = SIZE[type], v = tokens.slice(i, i + size).map(Number), from = [x, y];
    assert.ok(size !== undefined && v.length === size && v.every(Number.isFinite), `${cmd} ${tokens.slice(i, i + size)}`);
    i += size;
    let next = null;
    if (type === 'Z') [x, y] = start;
    else if (type === 'H') x = own ? v[0] : x + v[0];
    else if (type === 'V') y = own ? v[0] : y + v[0];
    else if (type === 'A') {
      const [rx0, ry0, turn, large, sweep] = v, to = [v[5] + (own ? 0 : x), v[6] + (own ? 0 : y)];
      assert.ok(rx0 > 0 && ry0 > 0 && turn === 0 && [0, 1].includes(large) && [0, 1].includes(sweep), `arc ${v}`);
      const hx = (x - to[0]) / 2, hy = (y - to[1]) / 2, grow = Math.max(1, Math.hypot(hx / rx0, hy / ry0)), rx = rx0 * grow, ry = ry0 * grow;
      const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / ((hx / rx) ** 2 + (hy / ry) ** 2) - 1));
      const cx = k * rx * hy / ry + (x + to[0]) / 2, cy = -k * ry * hx / rx + (y + to[1]) / 2, a = Math.atan2((y - cy) / ry, (x - cx) / rx);
      let span = Math.atan2((to[1] - cy) / ry, (to[0] - cx) / rx) - a;
      if (sweep && span < 0) span += 2 * Math.PI;
      if (!sweep && span > 0) span -= 2 * Math.PI;
      for (let s = 1; s <= 32; s++) points.push([cx + rx * Math.cos(a + span * s / 32), cy + ry * Math.sin(a + span * s / 32)]);
      [x, y] = to;
    } else {
      const p = v.map((n, k) => n + (own ? 0 : from[k % 2]));
      [x, y] = p.slice(-2);
      if ('CSQ'.includes(type)) {
        const line = [from, ...(type === 'S' ? [handle || from] : []), ...Array.from({ length: size / 2 }, (_, k) => p.slice(2 * k, 2 * k + 2))];
        const at = (l, t) => (l.length === 1 ? l[0] : at(l.slice(1).map((q, k) => [0, 1].map((n) => l[k][n] + (q[n] - l[k][n]) * t)), t));
        for (let s = 1; s <= 32; s++) points.push(at(line, s / 32));
        if (type !== 'Q') next = [2 * x - p.at(-4), 2 * y - p.at(-3)];
      }
    }
    if (type === 'M') { start = [x, y]; cmd = own ? 'L' : 'l'; }
    handle = next;
    points.push([x, y]);
  }
  return points;
}

test('every team has a crest of its own, drawn by hand, that fits into the box', () => {
  const boxOf = (d) => [0, 1].flatMap((k) => { const l = pointsOf(d).map((p) => p[k]); return [Math.min(...l), Math.max(...l)].map((v) => Math.round(v * 10) / 10); });
  assert.deepEqual([boxOf('M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0z'), boxOf('M0 0C0 8 8 8 8 0S16-8 16 0z')], [[2, 22, 2, 22], [0, 16, -6, 6]]); // the reader works
  assert.ok(unique([...[...CLUBS, ...EURO_CLUBS].map((c) => clubTeam(c.id).crest.path), ...Object.values(SYMBOLS)]), 'drawings');
  for (const c of EURO_CLUBS) {
    const { path, symbol, shape } = clubTeam(c.id).crest, points = pointsOf(path);
    assert.ok(Object.hasOwn(SYMBOLS, symbol), c.id);
    for (const k of [0, 1]) {
      const l = points.map((p) => p[k]), min = Math.min(...l), max = Math.max(...l);
      assert.ok(min >= -0.01 && max <= 24.01, `${c.id} ${'xy'[k]} ${min.toFixed(2)} to ${max.toFixed(2)}`);
      assert.ok(max - min >= 18, `${c.id} is too small`);
    }
    assert.ok(EURO_CLUBS.filter((o) => clubTeam(o.id).crest.shape === shape).length <= 5, shape);
  }
});

test('short names are different from the world trip and from short forms of real clubs', () => {
  const taken = [...Object.values(TEAMS).map((t) => t.short), 'FCB', 'BAR', 'VES', 'PSG', 'AAH', 'SCP', 'SPO', 'SZE', 'HBC', 'NAN', 'KSK', 'KIE', 'KOL', 'DIN', 'ZAG', 'AEK', 'FCP', 'POR', 'IKS', 'THW'];
  for (const c of EURO_CLUBS) assert.ok(!taken.includes(clubTeam(c.id).short), c.id);
});

test('the kits have the colours of the document, and all 68 kits are different', () => {
  const words = {
    green: ['#1f9d55', '#12805c'], blue: ['#0a8fb8', '#1478d4', '#1f45b8', '#1f2a5a'], navy: ['#1f2a5a'], red: ['#ff5a3c', '#e0313d', '#b3202e', '#7d1628'],
    yellow: ['#ffd23f'], white: ['#ffffff'], black: ['#2b2b33'], purple: ['#7a3fc4'],
  };
  for (const c of EURO_CLUBS) {
    const { colors, spare, crest } = clubTeam(c.id), used = [colors.shirt, colors.shorts, colors.accent];
    for (const colour of [...used, crest.color]) assert.ok(c.colours.some((w) => words[w].includes(colour)), `${c.id} ${colour}`);
    for (const w of c.colours) assert.ok(used.some((colour) => words[w].includes(colour)), `${c.id} has no ${w}`);
    for (const k of [colors, ...spare]) assert.ok(k.shirt !== k.accent && !tooClose(k.keeper, k.shirt, 180), c.id);
  }
  assert.ok(unique([...CLUBS, ...EURO_CLUBS].map((c) => clubTeam(c.id)).map((t) => `${t.colors.shirt} ${t.colors.accent} ${t.pattern}`)));
  assert.equal(new Set(EURO_CLUBS.map((c) => clubTeam(c.id).pattern)).size, PATTERNS.length);
});

test('the players are mixed, and every team has its own', () => {
  const teams = EURO_CLUBS.map((c) => clubTeam(c.id)), names = teams.flatMap((t) => t.players.map((p) => p.name));
  assert.ok(unique(names), 'a name comes twice');
  for (const t of teams) {
    for (const p of t.players) {
      assert.match(p.name, /^\p{Lu}\p{Ll}+$/u);
      assert.equal(cleanName(p.name, PLAYER_NAME_MAX, ''), p.name);
    }
    for (const part of ['skin', 'hair', 'hairStyle']) assert.ok(new Set(t.players.map((p) => p.look[part])).size >= 3, `${t.id} ${part}`);
  }
});

test('the teams use every style, and no style more than twice', () => {
  for (const style of Object.keys(STYLES)) assert.ok([1, 2].includes(EURO_CLUBS.filter((c) => clubStyle(c.id) === style).length), style);
});

test('any team of a career and any European team can be told apart', () => {
  const europe = EURO_CLUBS.map((c) => clubTeam(c.id));
  // every shirt the child can choose: 'sides' stands for a small pattern, 'half' for all large ones, see dressPair()
  const colours = Object.keys(PALETTE), mine = colours.flatMap((shirt) => colours.flatMap((accent) => ['sides', 'half'].map((pattern) => readyTeam(cleanTeam({ kit: { shirt, accent, shorts: 'navy', pattern } })))));
  for (const own of [...mine, ...CLUBS.map((c) => clubTeam(c.id))]) for (const other of europe) {
    const [home, away] = dressPair(own, other), h = home.colors, a = away.colors, label = `${own.id} ${own.colors.shirt} ${own.colors.accent} ${own.pattern} ${other.id}`;
    assert.ok(!tooClose(h.shirt, a.shirt), label);
    if (home.pattern !== 'sides') assert.ok(!tooClose(h.accent, a.shirt), label);
    for (const [x, y] of [[h.keeper, h.shirt], [h.keeper, a.shirt], [a.keeper, h.shirt], [a.keeper, a.shirt], [h.keeper, a.keeper]]) assert.ok(x && y && !tooClose(x, y, 180), `${label} ${x} ${y}`);
  }
});
