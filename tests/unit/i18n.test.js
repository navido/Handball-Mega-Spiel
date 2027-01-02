import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CLUBS } from '../../src/shared/clubs.js';
import { EURO_CLUBS } from '../../src/shared/euro-clubs.js';
import { ROUNDS } from '../../src/shared/euro.js';
import { LEAGUES, MARKS } from '../../src/shared/league.js';
import { TEXTS, t, setLanguage, getLanguage, detectLanguage } from '../../src/shared/i18n.js';

// All files of the UI with their text, also in folders.
const UI = new URL('../../src/ui/', import.meta.url);
const UI_FILES = readdirSync(UI, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, UI), 'utf8')]);

test('German and English have the same keys and variables', () => {
  assert.deepEqual(Object.keys(TEXTS.de).sort(), Object.keys(TEXTS.en).sort());
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
  for (const k of Object.keys(TEXTS.de)) {
    assert.ok(TEXTS.de[k] && TEXTS.en[k], k);
    assert.deepEqual(vars(TEXTS.de[k]), vars(TEXTS.en[k]), k);
  }
});

test('every key used in the UI exists', () => {
  const code = UI_FILES.map(([, text]) => text).join('\n');
  const used = [...code.matchAll(/['"]((?:menu|title|sound|hud|turn|hint|msg|pause|half|end|stat|rotate|common|team|world|language|difficulty|cup|metal|rank|legend|school|lesson|tip|welcome|link|lobby|toss)\.\w+)['\"]/g)].map((m) => m[1]);
  assert.ok(used.length > 40);
  for (const k of used) assert.ok(k in TEXTS.de, k);
});

// The texts of the league career are in one file for each part, so that two people never change the same file.
const PARTS = ['common', 'start', 'pick', 'table', 'season', 'scorers', 'euro', 'cabinet', 'champion'];
const parts = Object.fromEntries(await Promise.all(PARTS.map(async (p) => [p, (await import(`../../src/shared/texts/career-${p}.js`)).default])));

test('every key of the league career that the UI uses exists', () => {
  assert.ok(UI_FILES.some(([name]) => name === 'career/start.js'), 'the folder career is part of it');
  const code = UI_FILES.map(([, text]) => text).join('\n');
  const used = [...code.matchAll(/['"](career\.[\w.]+)['"]/g)].map((m) => m[1]);
  assert.ok(used.length > 20);
  for (const k of used) assert.ok(k in TEXTS.de, k);
  // keys that the code puts together
  for (const k of [...[...CLUBS, ...EURO_CLUBS].map((c) => `career.city.${c.id}`), ...ROUNDS.map((_, i) => `career.round.${i + 1}`), ...['groups', 'tree'].map((v) => `career.euro.${v}`), ...['euro', 'league', 'up'].map((v) => `career.cabinet.${v}`), ...LEAGUES.map((n) => `career.league.${n}`), ...MARKS.map((m) => `career.season.mark.${m}`), 'career.legs.1', 'career.legs.2', ...['win', 'draw', 'loss'].map((r) => `career.end.${r}`)]) assert.ok(k in TEXTS.de, k);
});

test('the text files of the league career keep to their own keys', () => {
  assert.deepEqual(readdirSync(new URL('../../src/shared/texts/', import.meta.url)).sort(), PARTS.map((p) => `career-${p}.js`).sort());
  const seen = new Set();
  for (const [part, texts] of Object.entries(parts)) {
    assert.deepEqual(Object.keys(texts), ['de', 'en'], part);
    assert.deepEqual(Object.keys(texts.de), Object.keys(texts.en), part);
    for (const k of Object.keys(texts.de)) {
      if (part === 'common') assert.ok(k.startsWith('career.') && !PARTS.some((p) => k.startsWith(`career.${p}.`)), k);
      else assert.ok(k.startsWith(`career.${part}.`), k);
      assert.ok(!seen.has(k), k); seen.add(k);
      assert.equal(TEXTS.de[k], texts.de[k]); assert.equal(TEXTS.en[k], texts.en[k]);
    }
  }
});

test('the device language picks the start language, German is the default', () => {
  assert.equal(detectLanguage('de-DE'), 'de');
  assert.equal(detectLanguage('en-US'), 'en');
  assert.equal(detectLanguage('fr-FR'), 'de');
  assert.equal(detectLanguage(''), 'de');
});

test('t fills variables and survives unknown keys and languages', () => {
  setLanguage('en');
  assert.equal(t('msg.goalBy', { name: 'Mia' }), 'Mia scores!');
  setLanguage('xx');
  assert.equal(getLanguage(), 'en');
  setLanguage('de');
  assert.equal(t('msg.goalBy', { name: 'Mia' }), 'Mia trifft!');
  assert.equal(t('nope'), 'nope');
});
