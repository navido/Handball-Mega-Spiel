// Sound with the Web Audio API only: no files, no network. Kit adapted from kick-manager/z_sound.js (same owner, MIT).
// Without AudioContext every call is a silent no-op.
import { introStage } from '../shared/intro.js';

const LEVEL = 0.7;

export function createAudio() {
  const win = globalThis.window, doc = globalThis.document;
  let ctx = null, master = null, noiseBuffer = null, crowd = null, rotor = null, introPart = null;
  let on = true, paused = false, crowdLevel = 0, holdUntil = 0, lastUpdate = 0;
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
    // crowd bed: filtered noise, slowly swelling
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer; src.loop = true; src.playbackRate.value = 0.83;
    filter.type = 'bandpass'; filter.frequency.value = 620; filter.Q.value = 0.6; gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(master); src.start();
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 0.13; depth.gain.value = 90; lfo.connect(depth); depth.connect(filter.frequency); lfo.start();
    crowd = { gain, filter };
    // helicopter of the TV intro: deep noise, chopped 11 times per second
    const wind = ctx.createBufferSource(), low2 = ctx.createBiquadFilter(), chop = ctx.createGain(), blades = ctx.createOscillator(), depth2 = ctx.createGain();
    wind.buffer = noiseBuffer; wind.loop = true; wind.playbackRate.value = 0.6;
    low2.type = 'lowpass'; low2.frequency.value = 240; chop.gain.value = 0.5; blades.frequency.value = 11; depth2.gain.value = 0.5;
    rotor = ctx.createGain(); rotor.gain.value = 0;
    wind.connect(low2); low2.connect(chop); blades.connect(depth2); depth2.connect(chop.gain); chop.connect(rotor); rotor.connect(master); wind.start(); blades.start();
    return ctx;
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

  const ready = () => !!ctx && on && !paused && ctx.state === 'running';
  const every = (key, ms) => { const n = Date.now(); if (last[key] && n - last[key] < ms) return false; last[key] = n; return true; };
  function envelope(g, t, attack, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  }
  function tone(f, dur, { at = 0, type = 'sine', to, v = 0.1, a = 0.005, lp } = {}) {
    const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + a + dur);
    envelope(g, t0, a, v, dur);
    o.connect(g);
    let out = g;
    if (lp) { out = ctx.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = lp; g.connect(out); }
    out.connect(master); o.start(t0); o.stop(t0 + a + dur + 0.05);
  }
  function noise(dur, { at = 0, type = 'bandpass', f = 1000, to, q = 1, v = 0.1, a = 0.005 } = {}) {
    const t0 = ctx.currentTime + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0);
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t0 + a + dur);
    envelope(g, t0, a, v, dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t0, Math.random() * 1.5); s.stop(t0 + a + dur + 0.05);
  }

  const sfx = {
    whistle(blasts = 1, long = false) {
      for (let i = 0; i < blasts; i++) {
        const at = i * 0.36, d = long && i === blasts - 1 ? 0.75 : 0.22;
        tone(2350, d, { v: 0.05, at, a: 0.015 }); tone(2440, d, { v: 0.035, at, a: 0.015 });
        noise(d, { f: 2400, q: 8, v: 0.03, at, a: 0.015 });
      }
    },
    bounce() { tone(170, 0.08, { to: 75, v: 0.13, lp: 700 }); noise(0.03, { type: 'lowpass', f: 1100, v: 0.035 }); },
    toss() { noise(0.16, { f: 500, to: 1500, q: 0.9, a: 0.04, v: 0.07 }); },
    shot() { noise(0.26, { f: 380, to: 2400, q: 0.8, a: 0.05, v: 0.16 }); tone(120, 0.1, { to: 60, v: 0.1 }); },
    catch() { noise(0.05, { type: 'lowpass', f: 1500, v: 0.11 }); tone(240, 0.05, { to: 140, v: 0.07 }); },
    slap() { noise(0.09, { f: 1300, q: 0.7, v: 0.28 }); tone(190, 0.12, { to: 80, v: 0.2 }); },
    net() { noise(0.35, { f: 3200, to: 1100, q: 0.6, a: 0.02, v: 0.14 }); },
    post() { for (const [f, v] of [[610, 0.12], [1240, 0.07], [2170, 0.035]]) tone(f, 0.5, { type: 'triangle', v }); noise(0.03, { f: 2500, v: 0.12 }); },
    nice() { tone(660, 0.12, { type: 'triangle', v: 0.06 }); tone(880, 0.2, { type: 'triangle', v: 0.06, at: 0.08 }); },
    sigh() { noise(1, { type: 'lowpass', f: 800, to: 350, v: 0.09, a: 0.15 }); },
    cheer(size = 1) {
      swell(0.13 + 0.17 * size, 1 + 2 * size);
      noise(1 + 1.4 * size, { f: 1000, to: 650, q: 0.5, v: 0.16 * size, a: 0.15 });
      for (let i = 0; i < 12 * size; i++) noise(0.045, { f: 1700, q: 1.4, v: 0.05, at: 0.5 + i * 0.13 + Math.random() * 0.07 });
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
  function swell(level, seconds) {
    const t0 = ctx.currentTime, g = crowd.gain.gain;
    g.cancelScheduledValues(t0); g.setTargetAtTime(level, t0, 0.12);
    holdUntil = Date.now() + seconds * 1000;
  }

  const play = {
    whistle: () => every('whistle', 400) && sfx.whistle(),
    bounce: () => every('bounce', 90) && sfx.bounce(),
    pass: () => sfx.toss(),
    catch: () => every('catch', 80) && sfx.catch(),
    intercept: (e) => { sfx.catch(); if (e.team === 0) sfx.nice(); },
    steal: (e) => { sfx.catch(); if (e.team === 0) sfx.nice(); },
    shot: () => sfx.shot(),
    save: (e) => { sfx.slap(); if (e.team === 0) sfx.cheer(0.6); else sfx.sigh(); },
    stop: () => sfx.slap(),
    block: (e) => { sfx.slap(); if (e.team === 0) sfx.nice(); },
    post: () => { sfx.post(); sfx.sigh(); },
    miss: () => sfx.sigh(),
    goal: (e) => { sfx.net(); if (e.team === 0) { sfx.cheer(1); sfx.fanfare(); } else sfx.sigh(); },
    halftime: () => every('whistle', 400) && sfx.whistle(2, true),
    end: (e) => {
      if (every('whistle', 400)) sfx.whistle(3, true);
      setTimeout(() => {
        if (!ready()) return;
        if (e.score && e.score[0] > e.score[1]) { sfx.win(); sfx.cheer(0.8); } else sfx.end();
      }, 1500);
    },
  };

  function setCrowd(level) {
    if (!ctx || Math.abs(level - crowdLevel) < 0.004) return;
    crowdLevel = level;
    crowd.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.5);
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
      const now = Date.now();
      if (!ready() || now - lastUpdate < 200) return;
      lastUpdate = now;
      if (now < holdUntil) { crowdLevel = -1; return; }
      const live = state && (state.phase === 'play' || state.phase === 'seven');
      const near = live ? Math.max(0, (Math.abs(state.ball.x) - 6) / 14) : 0;
      setCrowd(live ? 0.035 + Math.min(1, near) * 0.07 + (state.phase === 'seven' ? 0.02 : 0) : 0.03);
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
      crowdLevel = -1; holdUntil = 0;
      const g = crowd.gain.gain;
      g.cancelScheduledValues(ctx.currentTime);
      g.setTargetAtTime(paused ? 0 : 0.03, ctx.currentTime, 0.15);
    },
  };
}
