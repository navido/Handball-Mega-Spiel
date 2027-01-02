// The looks of the 54 clubs are made by hand: crests, kits, players, styles. The form of a team and dressPair() are in clubs.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLUBS } from '../../src/shared/clubs.js';
import { lookOf } from '../../src/shared/club-looks.js';
import { TEAMS } from '../../src/shared/teams.js';
import { SHAPES, SYMBOLS } from '../../src/shared/crest.js';
import { cleanName, PATTERNS, PLAYER_NAME_MAX } from '../../src/shared/team.js';
import { STYLES } from '../../src/sim/tuning.js';

const unique = (list) => new Set(list).size === list.length;
const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const source = read('src/shared/club-looks.js'), looks = CLUBS.map((c) => [c, lookOf(c)]);

// SVG path data -> points on the line, close together. Throws when something cannot be read.
const SIZE = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 };
function pointsOf(d) {
  const tokens = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)|[^\s,]/gi), points = [];
  let i = 0, x = 0, y = 0, startX = 0, startY = 0, handle = null, cmd = '';
  const isLetter = (t) => /^[a-z]$/i.test(t), add = (px, py) => points.push([px, py]);
  assert.match(tokens[0], /^M$/, 'starts with M');
  while (i < tokens.length) {
    if (isLetter(tokens[i])) cmd = tokens[i++];
    else assert.ok(!/z/i.test(cmd), 'numbers after z');
    const type = cmd.toUpperCase(), size = SIZE[type], own = cmd === type;
    assert.ok(size !== undefined, `command ${cmd}`);
    const v = tokens.slice(i, i + size).map(Number);
    assert.ok(v.length === size && v.every(Number.isFinite), `${cmd} ${tokens.slice(i, i + size)}`);
    i += size;
    const fromX = x, fromY = y, abs = (k) => v[k] + (own ? 0 : k % 2 ? fromY : fromX);
    let next = null;
    if (type === 'Z') [x, y] = [startX, startY];
    else if (type === 'H') x = own ? v[0] : x + v[0];
    else if (type === 'V') y = own ? v[0] : y + v[0];
    else if (type === 'A') {
      // centre form of an arc without rotation, see the SVG specification
      const [rx0, ry0, turn, large, sweep] = v, toX = v[5] + (own ? 0 : x), toY = v[6] + (own ? 0 : y);
      assert.ok(rx0 > 0 && ry0 > 0 && turn === 0 && [0, 1].includes(large) && [0, 1].includes(sweep), `arc ${v}`);
      const hx = (x - toX) / 2, hy = (y - toY) / 2, grow = Math.max(1, Math.hypot(hx / rx0, hy / ry0)), rx = rx0 * grow, ry = ry0 * grow;
      const q = (hx / rx) ** 2 + (hy / ry) ** 2, k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / q - 1));
      const cx = k * rx * hy / ry + (x + toX) / 2, cy = -k * ry * hx / rx + (y + toY) / 2;
      const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
      let span = Math.atan2((toY - cy) / ry, (toX - cx) / rx) - a;
      if (sweep && span < 0) span += 2 * Math.PI;
      if (!sweep && span > 0) span -= 2 * Math.PI;
      for (let s = 1; s <= 32; s++) add(cx + rx * Math.cos(a + span * s / 32), cy + ry * Math.sin(a + span * s / 32));
      [x, y] = [toX, toY];
    } else if ('CSQ'.includes(type)) {
      const p = v.map((_, k) => abs(k));
      const [x1, y1, x2, y2] = type === 'C' ? p : type === 'S' ? [...(handle || [x, y]), p[0], p[1]] : [x + (p[0] - x) * 2 / 3, y + (p[1] - y) * 2 / 3, p[2] + (p[0] - p[2]) * 2 / 3, p[3] + (p[1] - p[3]) * 2 / 3];
      [x, y] = p.slice(-2);
      for (let s = 1; s <= 32; s++) {
        const t = s / 32, u = 1 - t, mix = (a, b, c, e) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * e;
        add(mix(fromX, x1, x2, x), mix(fromY, y1, y2, y));
      }
      if (type !== 'Q') next = [2 * x - x2, 2 * y - y2];
    } else [x, y] = [abs(0), abs(1)];
    if (type === 'M') { [startX, startY] = [x, y]; cmd = own ? 'L' : 'l'; }
    handle = next;
    add(x, y);
  }
  return points;
}

test('the path reader knows the form of an arc and finds broken data', () => {
  const box = (d) => [0, 1].flatMap((k) => { const l = pointsOf(d).map((p) => p[k]); return [Math.min(...l), Math.max(...l)].map((v) => Math.round(v * 10) / 10); });
  assert.deepEqual(box('M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0z'), [2, 22, 2, 22]);
  assert.deepEqual(box('M0 10A10 10 0 0 1 20 10z'), [0, 20, 0, 10]);
  assert.deepEqual(box('M1 1h3v4l-2-1.500.5.5z'), [1, 4, 1, 5]);
  for (const bad of ['5 5', 'M1', 'M1 1L2', 'M1 1k2 2', 'M1 1zNaN', 'M1 1zundefined', 'M1 1z2 2', 'M1 1a0 2 0 0 1 3 3']) assert.throws(() => pointsOf(bad), bad);
});

test('every club has an entry of its own, and no entry is left over', () => {
  const ids = [...source.matchAll(/^ {2}([a-z]+): \{ \/\/ \S/gm)].map((m) => m[1]); // every block says what the crest shows
  assert.deepEqual(ids, CLUBS.map((c) => c.id));
  for (const key of ['short', 'crest', 'players']) assert.ok(unique(looks.map(([, l]) => JSON.stringify(l[key]))), key);
  assert.ok(unique(looks.map(([, l]) => `${l.colors.shirt} ${l.colors.accent} ${l.pattern}`)), 'kits');
});

test('short names are easy to tell apart', () => {
  const taken = Object.values(TEAMS).map((t) => t.short);
  // short forms that real clubs use
  const real = ['THW', 'SCM', 'SGF', 'TBV', 'RNL', 'HSV', 'HBW', 'GWD', 'BHC', 'HSG', 'TVB', 'TSV', 'TSG', 'VFL', 'HCE', 'FAG', 'MTV', 'TSB', 'EHV', 'OHV', 'WHV', 'ASV', 'HSC', 'DHV', 'TVG', 'TVE', 'TVH', 'MTM'];
  for (const [c, l] of looks) {
    assert.match(l.short, /^[A-ZÄÖÜ]{3}$/u, c.id);
    assert.ok(!taken.includes(l.short) && !real.includes(l.short), `${c.id} ${l.short}`);
    assert.ok(!l.short.startsWith('HC'), c.id);
  }
});

test('every crest has a drawing that fits into the box', () => {
  assert.ok(unique([...looks.map(([, l]) => l.crest.path), ...Object.values(SYMBOLS)]), 'drawings');
  for (const [c, { crest }] of looks) {
    assert.ok(Object.hasOwn(SHAPES, crest.shape) && Object.hasOwn(SYMBOLS, crest.symbol), c.id);
    const points = pointsOf(crest.path);
    for (const k of [0, 1]) {
      const l = points.map((p) => p[k]), min = Math.min(...l), max = Math.max(...l);
      assert.ok(min >= -0.01 && max <= 24.01, `${c.id} ${'xy'[k]} ${min.toFixed(2)} to ${max.toFixed(2)}`);
      assert.ok(max - min >= 15, `${c.id} is too small`);
    }
  }
  for (const shape of Object.keys(SHAPES)) assert.ok(looks.filter(([, l]) => l.crest.shape === shape).length >= 8, shape);
});

test('the kits have the approved colours', () => {
  const words = {
    green: ['#8fd14a', '#1f9d55', '#12805c', '#0f5f38'], blue: ['#6cc4f2', '#0a8fb8', '#1478d4', '#1f45b8', '#1f2a5a'], navy: ['#1f2a5a'],
    red: ['#ff5a3c', '#e0313d', '#b3202e', '#7d1628'], yellow: ['#ffd23f'], white: ['#ffffff'], black: ['#2b2b33'], purple: ['#7a3fc4'], orange: ['#ff7a1a'],
  };
  for (const [c, { colors, pattern }] of looks) {
    for (const part of ['shirt', 'shorts', 'accent']) assert.ok(c.colours.some((w) => words[w].includes(colors[part])), `${c.id} ${part}`);
    assert.notEqual(colors.shirt, colors.accent, c.id);
    assert.ok(PATTERNS.includes(pattern), c.id);
  }
});

test('the players have names and numbers that the game can show', () => {
  for (const [c, { players }] of looks) {
    assert.equal(players.length, 7);
    assert.ok(unique(players.map((p) => p.name)) && unique(players.map((p) => p.nr)), c.id);
    for (const p of players) {
      assert.match(p.name, /^\p{Lu}\p{Ll}+$/u);
      assert.equal(cleanName(p.name, PLAYER_NAME_MAX, ''), p.name, c.id);
      assert.ok(Number.isInteger(p.nr) && p.nr >= 1 && p.nr <= 99, `${c.id} ${p.name}`);
    }
    for (const part of ['skin', 'hair', 'hairStyle']) assert.ok(new Set(players.map((p) => p.look[part])).size >= 3, `${c.id} ${part}`);
  }
  assert.ok(new Set(looks.flatMap(([, l]) => l.players.map((p) => p.name))).size >= 250);
});

test('the clubs use all styles, and no style too often', () => {
  for (const style of Object.keys(STYLES)) {
    const count = looks.filter(([, l]) => l.style === style).length;
    assert.ok(count >= 3 && count <= 7, `${style} ${count}`);
  }
  assert.ok(looks.every(([, l]) => Object.hasOwn(STYLES, l.style)));
});

test('no name of a real club is in the file', () => {
  const real = read('docs/career-teams.md').split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|')[3].trim());
  assert.equal(real.length, 54);
  for (const name of real) assert.ok(!source.toLowerCase().includes(name.toLowerCase()), name);
});

test('Kassel MT has the five players the owner of the game asked for: Ollie in goal, Tamo a boy, Lotte, Leo and Lara girls', () => {
  const players = lookOf(CLUBS.find((c) => c.id === 'kassel')).players, style = (name) => players.find((p) => p.name === name)?.look.hairStyle;
  assert.equal(players.length, 7);
  assert.equal(players[0].name, 'Ollie');
  for (const boy of ['Ollie', 'Tamo']) assert.equal(style(boy), 'short', boy);
  for (const girl of ['Lotte', 'Leo', 'Lara']) assert.ok(['long', 'ponytail', 'bun'].includes(style(girl)), girl);
});
