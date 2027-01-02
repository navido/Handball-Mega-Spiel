import test from 'node:test';
import assert from 'node:assert/strict';
import { isClockCalm, turnOf, chooseHint, resultOf, clockText, messageFor } from '../../src/ui/logic.js';
import { inkOn } from '../../src/shared/color.js';
import { situation } from '../../src/input/geometry.js';
import { TEAMS } from '../../src/shared/teams.js';
import { TEXTS } from '../../src/shared/i18n.js';
import { createAudio } from '../../src/audio/index.js';

const teams = [TEAMS.blitz, TEAMS.germany];
const none = { move: false, pass: false, shoot: false, defend: false, save: false };
const base = (o = {}) => ({ phase: 'play', possession: 0, shot: null, seven: null, controlled: 0, players: [{ x: 0 }], ball: { mode: 'held' }, passOptions: [{ id: 2, open: 1 }], ...o });

test('UI and input agree on whose turn it is', () => {
  const cases = [
    [base(), 'attack'], [base({ possession: 1 }), 'defend'],
    [base({ possession: 1, shot: { team: 1 } }), 'save'], [base({ shot: { team: 0 } }), null],
    [base({ phase: 'seven', seven: { team: 0, ready: true } }), 'throw'], [base({ phase: 'seven', seven: { team: 0, ready: false } }), null],
    [base({ phase: 'seven', seven: { team: 1, ready: false } }), 'ready', 'save'], [base({ phase: 'seven', seven: { team: 1 }, shot: { team: 1 } }), 'save'], [base({ phase: 'goal' }), null], [base({ phase: 'kickoff' }), null],
  ];
  for (const [state, want, input = want ?? 'wait'] of cases) {
    assert.equal(turnOf(state), want);
    assert.equal(situation(state), input);
  }
});

test('hints appear with the situation and stop once learned', () => {
  assert.equal(chooseHint(base(), none), 'pass');
  assert.equal(chooseHint(base(), { ...none, pass: true }), 'move');
  assert.equal(chooseHint(base(), { ...none, pass: true, move: true }), null);
  assert.equal(chooseHint(base({ players: [{ x: 11 }] }), { ...none, pass: true, move: true }), 'shoot');
  assert.equal(chooseHint(base({ players: [{ x: 11 }] }), none, 6), 'shoot');
  assert.equal(chooseHint(base({ possession: 1 }), none), 'defend');
  assert.equal(chooseHint(base({ shot: { team: 1 } }), none), 'save');
  assert.equal(chooseHint(base({ shot: { team: 1 } }), { ...none, save: true }), null);
  assert.equal(chooseHint(base({ controlled: null }), none), null);
});

test('the tactics of the mode "legend" tell the child what to do', () => {
  for (const plan of ['press', 'memory']) {
    const m = messageFor({ type: 'tactic', team: 1, plan }, teams);
    for (const lang of ['de', 'en']) assert.ok(TEXTS[lang][m.key] && TEXTS[lang][m.sub], plan);
  }
  assert.equal(messageFor({ type: 'tactic', team: 1, plan: 'other' }, teams), null);
});

test('the clock is paler while it is slow or stands still', () => {
  assert.deepEqual(['kickoff', 'play', 'seven', 'goal', 'halftime', 'end'].map((phase) => isClockCalm({ phase })), [true, false, false, true, false, false]);
});

test('result, clock and readable team colours', () => {
  assert.deepEqual([resultOf([3, 1]), resultOf([2, 2]), resultOf([0, 5])], ['win', 'draw', 'loss']);
  assert.deepEqual([clockText(90), clockText(59.2), clockText(0), clockText(-1)], ['1:30', '1:00', '0:00', '0:00']);
  assert.equal(inkOn('#ff7a1a'), '#101a42');
  assert.equal(inkOn('#1478d4'), '#ffffff');
});

test('every message has a text', () => {
  for (const type of ['goal', 'save', 'seven', 'suspension', 'post', 'miss', 'block', 'steal', 'intercept', 'foul', 'stop', 'passive', 'kickoff']) {
    for (const team of [0, 1]) {
      const m = messageFor({ type, team, player: team * 7 + 2 }, teams);
      if (!m) continue;
      assert.ok(TEXTS.de[m.key], m.key);
      if (m.sub) assert.ok(TEXTS.de[m.sub], m.sub);
    }
  }
  assert.equal(messageFor({ type: 'goal', team: 0, player: 2 }, teams).vars.name, 'Lina');
  const goal = (team, score) => messageFor({ type: 'goal', team, player: team * 7 + 2, score }, teams);
  for (const m of [goal(0, [7, 6]), goal(0, [6, 7]), goal(1, [7, 6]), goal(1, [6, 7])]) {
    assert.equal(m.key, 'msg.sixSeven');
    for (const lang of ['de', 'en']) assert.ok(TEXTS[lang][m.key] && TEXTS[lang][m.sub]);
  }
  assert.equal(goal(0, [7, 7]).key, 'msg.goal');
  assert.equal(messageFor({ type: 'bounce' }, teams), null);
});

test('audio without AudioContext is silent and does not throw', () => {
  const a = createAudio();
  a.unlock(); a.setOn(true); a.event({ type: 'goal', team: 0 }); a.update(base()); a.pause(true); a.setOn(false);
});

test('messages about fire and saves are gone quickly, so the court is free', () => {
  for (const team of [0, 1]) assert.ok(messageFor({ type: 'fire', team }, teams).ms <= 1500);
  assert.ok(messageFor({ type: 'save', team: 0, player: 0 }, teams).ms <= 900);
});
