import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createAudio } from '../../src/audio/index.js';
import { drumming, excitement, layers, panOf, RHYTHM } from '../../src/audio/mix.js';

const play = (o = {}) => ({ phase: 'play', possession: 0, half: 1, clock: 60, score: [0, 0], shot: null, seven: null, ball: { x: 0, z: 0 }, ...o });
const EVENTS = ['whistle', 'bounce', 'pass', 'catch', 'intercept', 'steal', 'shot', 'save', 'stop', 'block', 'post', 'miss', 'goal', 'net', 'halftime', 'unknown'];

function useAll(audio) {
  audio.unlock(); audio.setOn(true);
  for (const type of EVENTS) for (const team of [0, 1]) audio.event({ type, team });
  audio.event(null);
  audio.update(play({ ball: { x: 15, z: -6 } })); audio.update(null);
  audio.intro({ t: 1, open: false }); audio.intro({ t: 8, open: false }); audio.intro(null);
  audio.pause(true); audio.pause(false); audio.setOn(false);
}

test('without AudioContext everything is silent and nothing throws', () => {
  assert.equal(globalThis.window, undefined);
  assert.doesNotThrow(() => useAll(createAudio()));
});

test('without recordings the synthetic sounds play', () => {
  const started = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (kind) => ({ gain: param(), frequency: param(), Q: param(), pan: param(), threshold: param(), ratio: param(), playbackRate: param(), connect() {}, start() { started.push(kind); }, stop() {} });
  class AudioContext {
    state = 'running'; sampleRate = 8000; currentTime = 0; destination = {};
    createGain() { return node('gain'); }
    createOscillator() { return node('tone'); }
    createBufferSource() { return node('noise'); }
    createBiquadFilter() { return node('filter'); }
    createDynamicsCompressor() { return node('compressor'); }
    createConvolver() { return node('echo'); }
    createBuffer(channels, length, sampleRate) { const data = new Float32Array(length); return { sampleRate, getChannelData: () => data }; }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  } // no createStereoPanner, as in Safari 14.0
  globalThis.window = { AudioContext, navigator: {}, addEventListener() {} };
  globalThis.document = { hidden: false, addEventListener() {} };
  try {
    const audio = createAudio();
    audio.unlock();
    const before = started.length;
    audio.event({ type: 'goal', team: 0 });
    assert.ok(started.length > before + 5);
    useAll(audio);
  } finally { delete globalThis.window; delete globalThis.document; }
});

test('the crowd follows the excitement', () => {
  const quiet = excitement(play()), near = excitement(play({ ball: { x: 18, z: 0 } })), shot = excitement(play({ ball: { x: 18, z: 0 }, shot: { team: 0 } }));
  assert.ok(quiet < near && near < shot && shot <= 1);
  assert.ok(excitement(play({ phase: 'halftime' })) <= quiet);
  assert.ok(excitement(null) >= 0);
  assert.ok(excitement(play({ half: 2, clock: 5, score: [6, 6] })) > excitement(play({ half: 2, clock: 5, score: [9, 1] })));
  assert.ok(layers(1).loud > layers(0.1).loud && layers(1).calm < layers(0.1).calm);
  for (const e of [0, 0.5, 1]) for (const v of Object.values(layers(e))) assert.ok(v > 0 && v < 0.3); // safe for small ears
});

test('drums only for the own attack near the goal', () => {
  assert.equal(drumming(play({ ball: { x: 14, z: 0 } })), true);
  assert.equal(drumming(play()), false);
  assert.equal(drumming(play({ ball: { x: -14, z: 0 }, possession: 1 })), false);
  assert.equal(drumming(play({ ball: { x: 14, z: 0 }, phase: 'seven', seven: { team: 0 } })), true);
  assert.equal(drumming(null), false);
  assert.match(RHYTHM, /^[DC.]+$/);
});

test('sounds come from the side of the ball, but never from one ear only', () => {
  assert.ok(panOf(8) > 0 && panOf(-8) < 0 && panOf(0) === 0 && Math.abs(panOf(99)) < 0.8);
  assert.equal(panOf(undefined), 0);
});

test('every recording is small and has its source and licence in CREDITS.md', () => {
  const dir = new URL('../../src/audio/samples/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.mp3')), credits = readFileSync(new URL('CREDITS.md', dir), 'utf8');
  assert.ok(files.length > 0);
  assert.ok(files.reduce((sum, f) => sum + statSync(new URL(f, dir)).size, 0) < 500 * 1024);
  for (const f of files) assert.ok(credits.includes(`\`${f.slice(0, -4)}\``), f);
  // every name in the code is listed, a typing mistake would silently use the synthetic sound
  const code = readFileSync(new URL('../index.js', dir), 'utf8');
  for (const [, name] of code.matchAll(/(?:sample|one)\('(\w+)'/g)) assert.ok(credits.includes(`\`${name}\``), name);
});
