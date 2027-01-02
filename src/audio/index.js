// Sound with the Web Audio API, no network. Recordings from samples/ (CC0) for crowd, ball, net and whistle, the rest is synthetic.
// Every recording has a synthetic sound behind it for the time before it is decoded, or when that fails.
// Synthetic kit adapted from kick-manager/z_sound.js (same owner, MIT). Without AudioContext every call is a silent no-op.
import { CUP, RISE, STEPS } from '../shared/ceremony.js';
import { introStage } from '../shared/intro.js';
import { decider } from '../shared/shootout.js';
import { LOOP_START, LOOPS, SAMPLES } from './samples.js';
import { BEAT, drumming, excitement, layers, panOf, PHRASES, RHYTHM } from './mix.js';

const LEVEL = 0.7;

export function createAudio() {
  const win = globalThis.window, doc = globalThis.document;
  let ctx = null, master = null, noiseBuffer = null, echo = null, crowd = null, rotor = null, introPart = null;
  let on = true, paused = false, crowdLevel = 0, holdUntil = 0, lastUpdate = 0;
  let side = 0, beat = 0, nextBeat = 0, phrases = 0; // side = where the ball is, left or right
  const buffers = {}; // name -> { buffer, from }
  const last = {};

  function init() {
    const AC = win && (win.AudioContext || win.webkitAudioContext);
    if (ctx || !AC) return ctx;
    try { // play along with the family's music and respect the mute switch
      if (win.navigator.audioSession) win.navigator.audioSession.type = 'ambient';
    } catch { /* not supported */ }
    try { ctx = new AC(); } catch { return null; }
    master = ctx.createGain();
    master.gain.value = on ? LEVEL : 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    const loud = ctx.createGain(); // phone speakers are small
    loud.gain.value = 2.2;
    master.connect(comp); comp.connect(loud); loud.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; low = 0.97 * low + 0.03 * w; d[i] = w * 0.5 + low * 2; }
    // the hall answers: a short echo that gets darker
    echo = ctx.createConvolver();
    const answer = ctx.createBuffer(2, Math.round(ctx.sampleRate * 0.9), ctx.sampleRate), wet = ctx.createGain();
    for (let c = 0; c < 2; c++) {
      const e = answer.getChannelData(c);
      let soft = 0;
      for (let i = Math.round(ctx.sampleRate * 0.018); i < e.length; i++) { const q = i / e.length; soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.42 * q); e[i] = soft * Math.exp(-5.5 * q); }
    }
    echo.buffer = answer; wet.gain.value = 0.3; echo.connect(wet); wet.connect(master);
    // synthetic crowd bed: filtered noise, slowly swelling. Only heard without the recordings
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer; src.loop = true; src.playbackRate.value = 0.83;
    filter.type = 'bandpass'; filter.frequency.value = 620; filter.Q.value = 0.6; gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(master); src.start();
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 0.13; depth.gain.value = 90; lfo.connect(depth); depth.connect(filter.frequency); lfo.start();
    crowd = { synth: gain, calm: null, loud: null };
    load();
    // helicopter of the TV intro: deep noise, chopped 11 times per second
    const wind = ctx.createBufferSource(), low2 = ctx.createBiquadFilter(), chop = ctx.createGain(), blades = ctx.createOscillator(), depth2 = ctx.createGain();
    wind.buffer = noiseBuffer; wind.loop = true; wind.playbackRate.value = 0.6;
    low2.type = 'lowpass'; low2.frequency.value = 240; chop.gain.value = 0.5; blades.frequency.value = 11; depth2.gain.value = 0.5;
    rotor = ctx.createGain(); rotor.gain.value = 0;
    wind.connect(low2); low2.connect(chop); blades.connect(depth2); depth2.connect(chop.gain); chop.connect(rotor); rotor.connect(master); wind.start(); blades.start();
    return ctx;
  }

  function load() {
    for (const [name, data] of Object.entries(SAMPLES)) {
      try {
        const text = atob(data), bytes = new Uint8Array(text.length);
        for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
        // with callbacks, for the old webkitAudioContext. Newer browsers also return a promise
        ctx.decodeAudioData(bytes.buffer, (buffer) => { try { keep(name, buffer); } catch { /* synthetic sound */ } }, () => {})?.catch?.(() => {});
      } catch { /* synthetic sound */ }
    }
  }
  function keep(name, buffer) {
    if (LOOPS[name]) {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buffer; s.loop = true; s.loopStart = LOOP_START; s.loopEnd = LOOP_START + LOOPS[name]; g.gain.value = 0;
      s.connect(g); g.connect(master); s.start(0, LOOP_START); crowd[name] = g;
      if (!paused && Date.now() >= holdUntil) mixCrowd(crowdLevel < 0 ? 0.1 : crowdLevel, 0.6);
      return;
    }
    // MP3 decoders put some silence in front: a hit has to be heard at once
    const d = buffer.getChannelData(0);
    let i = 0;
    while (i < d.length && Math.abs(d[i]) < 0.02) i++;
    buffers[name] = { buffer, from: i < d.length ? Math.max(0, i / buffer.sampleRate - 0.002) : 0 };
  }
  // e = excitement 0..1, or null for silence
  function mixCrowd(e, time) {
    const t0 = ctx.currentTime, l = e === null ? { calm: 0, loud: 0, synth: 0 } : layers(e), real = crowd.calm && crowd.loud;
    for (const k of ['calm', 'loud', 'synth']) {
      const g = crowd[k]?.gain;
      if (!g) continue;
      g.cancelScheduledValues(t0); g.setTargetAtTime((k === 'synth') === !real ? l[k] : 0, t0, time);
    }
  }

  // iOS uses 'interrupted' after a call. Never resume while hidden, muted or closed.
  function resume() {
    if (!ctx || !on || doc?.hidden || ctx.state === 'running' || ctx.state === 'closed') return;
    try { ctx.resume()?.catch?.(() => {}); } catch { /* the next touch tries again */ }
  }
  function unlock() { if (on) { init(); resume(); } }
  if (win?.addEventListener) {
    for (const type of ['pointerup', 'touchend', 'keydown']) win.addEventListener(type, unlock, { capture: true, passive: true });
    win.addEventListener('pageshow', resume);
    win.addEventListener('focus', resume);
    doc.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (doc.hidden) { try { ctx.suspend()?.catch?.(() => {}); } catch { /* ignore */ } } else resume();
    });
  }

  // short click for every button, also on the pause card
  win?.addEventListener?.('click', (e) => {
    const b = e.target?.closest?.('button');
    if (!b || b.disabled || !ctx || !on || ctx.state !== 'running') return;
    try { if (b.classList.contains('go')) sfx.go(); else sfx.click(); } catch { /* ignore */ }
  }, { capture: true, passive: true });

  const ready = () => !!ctx && on && !paused && ctx.state === 'running';
  const every = (key, ms) => { const n = Date.now(); if (last[key] && n - last[key] < ms) return false; last[key] = n; return true; };
  function envelope(g, t, attack, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  }
  // pan -1..1, hall = with echo
  function send(node, pan, hall) {
    let end = node;
    if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; node.connect(end); }
    end.connect(master);
    if (hall) end.connect(echo);
  }
  // Plays a recording. false = not there, use the synthetic sound.
  function sample(name, { at = 0, v = 0.3, rate = 1, pan = 0, hall = true, lp } = {}) {
    const b = buffers[name];
    if (!b) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b.buffer; s.playbackRate.value = rate; g.gain.value = v;
    s.connect(g);
    let end = g;
    if (lp) { end = ctx.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = lp; g.connect(end); }
    send(end, pan, hall); s.start(ctx.currentTime + at, b.from);
    return true;
  }
  const vary = (amount) => 1 + (Math.random() - 0.5) * amount; // no two hits sound the same
  const one = (...names) => names[Math.floor(Math.random() * names.length)];
  const hit = (o) => sample(one('hit1', 'hit2', 'hit3'), { pan: side, ...o, rate: (o.rate || 1) * vary(0.14) });
  function tone(f, dur, { at = 0, type = 'sine', to, v = 0.1, a = 0.005, lp, pan = 0, hall = false } = {}) {
    const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + a + dur);
    envelope(g, t0, a, v, dur);
    o.connect(g);
    let out = g;
    if (lp) { out = ctx.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = lp; g.connect(out); }
    send(out, pan, hall); o.start(t0); o.stop(t0 + a + dur + 0.05);
  }
  function noise(dur, { at = 0, type = 'bandpass', f = 1000, to, q = 1, v = 0.1, a = 0.005, pan = 0, hall = false } = {}) {
    const t0 = ctx.currentTime + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0);
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + a + dur);
    envelope(g, t0, a, v, dur);
    s.connect(fl); fl.connect(g); send(g, pan, hall); s.start(t0, Math.random() * 1.5); s.stop(t0 + a + dur + 0.05);
  }

  const sfx = {
    // fire flares up: a rising rush and a crackle
    blaze(dur) { noise(dur, { f: 280, to: 1700, q: 0.7, v: 0.22, a: 0.08, hall: true }); for (let i = 0; i < 6; i++) noise(0.03, { at: 0.1 + Math.random() * dur, type: 'highpass', f: 2600, v: 0.08 }); },
    click() { tone(520, 0.05, { type: 'triangle', to: 760, v: 0.05, a: 0.002 }); },
    go() { tone(520, 0.07, { type: 'triangle', v: 0.06, a: 0.002 }); tone(780, 0.13, { type: 'triangle', v: 0.06, a: 0.002, at: 0.06 }); },
    whistle(blasts = 1, long = false) {
      for (let i = 0; i < blasts; i++) {
        const at = i * 0.36, last = long && i === blasts - 1, d = last ? 0.75 : 0.22;
        if (sample(last ? 'whistleLong' : 'whistle', { at, v: 0.16 })) continue;
        tone(2350, d, { v: 0.05, at, a: 0.015, hall: true }); tone(2440, d, { v: 0.035, at, a: 0.015 });
        noise(d, { f: 2400, q: 8, v: 0.03, at, a: 0.015 });
      }
    },
    bounce() {
      if (sample(one('bounce1', 'bounce2'), { v: 0.17, rate: 1.12 * vary(0.1), pan: side })) return; // a handball is smaller than a basketball
      tone(170, 0.08, { to: 75, v: 0.13, lp: 700, pan: side }); noise(0.03, { type: 'lowpass', f: 1100, v: 0.035, pan: side });
    },
    toss() { noise(0.16, { f: 500, to: 1500, q: 0.9, a: 0.04, v: 0.07, pan: side }); },
    shot() {
      noise(0.26, { f: 380, to: 2400, q: 0.8, a: 0.05, v: 0.16, pan: side }); tone(120, 0.1, { to: 60, v: 0.1, pan: side });
      hit({ v: 0.16, rate: 0.85 });
    },
    catch() { if (hit({ v: 0.2 })) return; noise(0.05, { type: 'lowpass', f: 1500, v: 0.11, pan: side }); tone(240, 0.05, { to: 140, v: 0.07, pan: side }); },
    slap() {
      const real = hit({ v: 0.42, rate: 0.8 });
      noise(0.09, { f: 1300, q: 0.7, v: real ? 0.1 : 0.28, pan: side, hall: true }); tone(190, 0.12, { to: 80, v: 0.2, pan: side });
    },
    net() {
      if (sample(one('net1', 'net2'), { v: 0.3, rate: 0.85, pan: side })) sample('net1', { v: 0.14, rate: 0.7, at: 0.09, pan: side });
      else noise(0.35, { f: 3200, to: 1100, q: 0.6, a: 0.02, v: 0.14, pan: side });
    },
    post() { for (const [f, v] of [[610, 0.12], [1240, 0.07], [2170, 0.035]]) tone(f, 0.5, { type: 'triangle', v, pan: side, hall: true }); noise(0.03, { f: 2500, v: 0.12, pan: side }); },
    nice() { tone(660, 0.12, { type: 'triangle', v: 0.06 }); tone(880, 0.2, { type: 'triangle', v: 0.06, at: 0.08 }); },
    sigh(v = 1) { if (!sample('sigh', { v: 0.2 * v, hall: false })) noise(1, { type: 'lowpass', f: 800, to: 350, v: 0.09 * v, a: 0.15 }); },
    // size 1 = own goal, about 0.6 = a save
    cheer(size = 1) {
      swell(0.5 + 0.5 * size, 1 + 2 * size);
      if (size > 0.75 ? sample('cheer', { v: 0.34 * size, hall: false }) : sample('yes', { v: 0.42 * size, hall: false })) {
        if (size > 0.75) sample('applause', { v: 0.2, at: 0.9, hall: false });
        return;
      }
      noise(1 + 1.4 * size, { f: 1000, to: 650, q: 0.5, v: 0.16 * size, a: 0.15 });
      for (let i = 0; i < 12 * size; i++) noise(0.045, { f: 1700, q: 1.4, v: 0.05, at: 0.5 + i * 0.13 + Math.random() * 0.07 });
    },
    // the other team scores: the hall sighs, and a few of their fans cheer far away
    theirs() {
      swell(0.3, 1.4); sfx.sigh();
      if (!sample('yes', { v: 0.1, at: 0.15, pan: -0.6, lp: 1800 })) noise(0.8, { f: 900, q: 0.8, v: 0.04, a: 0.2, at: 0.15, pan: -0.6 });
    },
    applause() { if (!sample('applause', { v: 0.24, hall: false })) for (let i = 0; i < 16; i++) noise(0.045, { f: 1700, q: 1.4, v: 0.05, at: i * 0.11 + Math.random() * 0.07 }); },
    drum(at = 0, v = 1) { if (!sample('drum', { at, v: 0.36 * v, pan: -0.25 })) tone(95, 0.22, { at, to: 48, v: 0.2 * v, pan: -0.25, hall: true }); },
    claps(at = 0) {
      for (let i = 0; i < 3; i++) { // three groups of fans, never exactly together
        const o = { at: at + i * 0.011 + Math.random() * 0.012, pan: (i - 1) * 0.55 };
        if (!sample(i % 2 ? 'clap2' : 'clap1', { ...o, v: 0.075, rate: vary(0.2) })) noise(0.05, { ...o, f: 1500, q: 1.2, v: 0.05, hall: true });
      }
    },
    fanfare() { [523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', v: 0.08, at: i * 0.09 })); },
    win() {
      [[523, 0], [523, 0.16], [659, 0.32], [784, 0.48], [659, 0.7], [784, 0.86], [1047, 1.02]].forEach(([f, at], i) => {
        const d = i === 6 ? 0.9 : 0.2;
        tone(f, d, { type: 'triangle', v: 0.1, at }); tone(f / 2, d, { type: 'square', v: 0.02, at, lp: 1200 });
      });
    },
    end() { [[523, 0], [659, 0.18], [587, 0.36], [784, 0.54]].forEach(([f, at]) => tone(f, 0.35, { type: 'triangle', v: 0.07, at })); },
  };
  // The coin toss: a quiet hall with a heartbeat, a drum roll while the coin flies, and the ring of the metal
  const ring = (v, at = 0) => { for (const [f, d] of [[2850, 0.9], [4270, 0.6], [6100, 0.35]]) tone(f, d, { at, v: v * d, a: 0.002, hall: true }); };
  const toss = {
    beat() { sfx.drum(0, 0.6); sfx.drum(0.2, 0.35); },
    throw() { ring(0.09); noise(0.3, { f: 900, to: 3000, q: 1, v: 0.05 }); for (let i = 0; i < 24; i++) sfx.drum(0.1 + i * 0.08, 0.15 + i * 0.014); },
    land({ floor }) { if (floor) for (let i = 0, at = 0; i < 9; i++) { ring(0.08 * 0.82 ** i, at); at += 0.26 * 0.78 ** i; } else { sfx.catch(); ring(0.03); } },
    show({ won }) { sfx.drum(0, 1.2); if (won) { sfx.cheer(0.8); sfx.fanfare(); } else sfx.applause(); },
  };
  function swell(e, seconds) {
    mixCrowd(e, 0.12);
    holdUntil = Date.now() + seconds * 1000;
  }
  // Drums and claps of the fans, planned a little ahead. A phrase is always played to its end.
  function drum(wanted) {
    const t0 = ctx.currentTime;
    if (!wanted) phrases = 0;
    if (beat === 0 && (!wanted || phrases >= PHRASES)) return;
    if (nextBeat < t0) nextBeat = t0 + 0.05;
    while (nextBeat < t0 + 0.45) {
      const at = nextBeat - t0;
      if (RHYTHM[beat] === 'D') sfx.drum(at); else if (RHYTHM[beat] === 'C') sfx.claps(at);
      nextBeat += BEAT; beat = (beat + 1) % RHYTHM.length;
      if (beat === 0 && (++phrases >= PHRASES || !wanted)) return;
    }
  }

  const play = {
    whistle: () => every('whistle', 400) && sfx.whistle(),
    bounce: () => every('bounce', 90) && sfx.bounce(),
    pass: () => sfx.toss(),
    catch: () => every('catch', 80) && sfx.catch(),
    intercept: (e) => { sfx.catch(); if (e.team === 0) sfx.nice(); },
    steal: (e) => { sfx.catch(); if (e.team === 0) sfx.nice(); },
    shot: (e) => { sfx.shot(); if (e.fire) sfx.blaze(0.5); },
    fire: (e) => { sfx.blaze(1.1); if (e.team === 0) sfx.cheer(0.7); },
    save: (e) => { sfx.slap(); if (e.team === 0) sfx.cheer(0.6); else sfx.sigh(); },
    stop: () => sfx.slap(),
    block: (e) => { sfx.slap(); if (e.team === 0) sfx.nice(); },
    post: () => { sfx.post(); sfx.sigh(); },
    miss: () => sfx.sigh(),
    goal: (e) => { sfx.net(); if (e.team === 0) { sfx.cheer(1); sfx.fanfare(); } else sfx.theirs(); },
    net: () => sfx.net(), // only from the goal replay
    ceremony: () => { for (const s of STEPS) { sfx.drum(s.at); sfx.drum(s.at + 0.22); sfx.drum(s.at + RISE); } for (let i = 0; i < 12; i++) sfx.drum(CUP.at + i * 0.13); }, // a step comes up, then the cup comes down
    toss: (e) => toss[e.part]?.(e),
    champion: () => { sfx.win(); sfx.cheer(1); }, // the ceremony of the World Cup
    shootout: () => { for (let i = 0; i < 10; i++) sfx.drum(0.9 + i * 0.13, 0.3 + i * 0.07); sfx.applause(); }, // everybody walks to the middle line
    sudden: () => { sfx.drum(0.5, 1.2); sfx.drum(0.75, 1.2); },
    drill: (e) => e.good && (e.id === 'move' || e.id === 'pass') && sfx.nice(), // the other lessons have their own sounds
    halftime: () => every('whistle', 400) && sfx.whistle(2, true),
    end: (e) => {
      if (every('whistle', 400)) sfx.whistle(3, true);
      setTimeout(() => {
        if (!ready()) return;
        const score = decider(e);
        if (score && score[0] > score[1]) { sfx.win(); sfx.cheer(0.9); } else { sfx.end(); sfx.applause(); }
      }, 1500);
    },
  };

  function setCrowd(level) {
    if (!ctx || Math.abs(level - crowdLevel) < 0.03) return;
    crowdLevel = level;
    mixCrowd(level, 0.5);
  }

  return {
    unlock,
    setOn(value) {
      on = !!value;
      if (!ctx) { // switched on by a button: that touch may start the sound
        if (on && win?.navigator.userActivation?.isActive) unlock();
        return;
      }
      const t0 = ctx.currentTime;
      master.gain.cancelScheduledValues(t0);
      master.gain.setValueAtTime(on ? LEVEL : 0, t0);
      if (on) resume(); else { try { ctx.suspend()?.catch?.(() => {}); } catch { /* ignore */ } }
    },
    event(ev) {
      if (!ready() || !ev || !play[ev.type]) return;
      try { play[ev.type](ev); } catch { /* a missing sound must never stop the game */ }
    },
    // Called every frame, works about 5 times per second.
    update(state) {
      side = panOf(state?.ball?.z);
      const now = Date.now();
      if (!ready() || now - lastUpdate < 200) return;
      lastUpdate = now;
      try { drum(drumming(state)); } catch { /* a missing sound must never stop the game */ }
      if (now < holdUntil) { crowdLevel = -1; return; }
      setCrowd(excitement(state));
    },
    // Every frame of the TV intro with view.intro(), and null at its end.
    intro(info) {
      const part = info && ready() ? (introStage(info.t, info.open).outside ? 'outside' : 'inside') : null;
      if (part === introPart || !ctx) return;
      introPart = part;
      rotor.gain.setTargetAtTime(part === 'outside' ? 0.2 : 0, ctx.currentTime, 0.3);
      if (part === 'outside') { try { sfx.fanfare(); } catch { /* ignore */ } }
      if (part === 'inside') { try { sfx.cheer(0.7); } catch { /* ignore */ } }
    },
    pause(value) {
      paused = !!value;
      if (!ctx) return;
      crowdLevel = -1; holdUntil = 0; beat = 0; phrases = 0;
      mixCrowd(paused ? null : 0.1, 0.15);
    },
  };
}
