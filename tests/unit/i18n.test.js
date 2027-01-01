import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TEXTS, t, setLanguage, getLanguage, detectLanguage } from '../../src/shared/i18n.js';

test('German and English have the same keys and variables', () => {
  assert.deepEqual(Object.keys(TEXTS.de).sort(), Object.keys(TEXTS.en).sort());
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
  for (const k of Object.keys(TEXTS.de)) {
    assert.ok(TEXTS.de[k] && TEXTS.en[k], k);
    assert.deepEqual(vars(TEXTS.de[k]), vars(TEXTS.en[k]), k);
  }
});

test('every key used in the UI exists', () => {
  const dir = new URL('../../src/ui/', import.meta.url);
  const code = readdirSync(dir).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  const used = [...code.matchAll(/['"]((?:menu|title|sound|hud|turn|hint|msg|pause|half|end|stat|rotate|common|team|world|language|difficulty|cup|metal|rank|legend|school|lesson|tip|welcome|link|lobby|toss)\.\w+)['\"]/g)].map((m) => m[1]);
  assert.ok(used.length > 40);
  for (const k of used) assert.ok(k in TEXTS.de, k);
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
