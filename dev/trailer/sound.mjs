// Mixes the sound of the film: hall, drums, ball, crowd. The recordings are those of the game (CC0), the rest is synthetic.
//   node dev/trailer/sound.mjs <out.wav>
// Every time below is a second of the film. The cuts start at 0, 2.5, 5.5, 8.5, 10.5, 12, 15, 17.5, 20.5, 23 and 25. One beat = 0.5.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const files = Object.fromEntries(['clap1', 'clap2', 'drum', 'whistle', 'whistleLong'].map((n) => [n, readFileSync(new URL(`../../src/audio/samples/${n}.mp3`, import.meta.url)).toString('base64')]));
const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log(e.stack));
const data = await page.evaluate(async (files) => {
  const RATE = 48000, LONG = 30, c = new OfflineAudioContext(2, RATE * LONG, RATE), buf = {};
  for (const [n, b] of Object.entries(files)) buf[n] = await c.decodeAudioData(Uint8Array.from(atob(b), (x) => x.charCodeAt(0)).buffer);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, vary = (v) => 1 + (rnd() - 0.5) * v;
  const noise = c.createBuffer(1, RATE * 4, RATE); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const master = c.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 3.5; master.attack.value = 0.008; master.release.value = 0.16; master.connect(c.destination);
  // the echo of a big hall
  const room = c.createConvolver(), ir = c.createBuffer(2, RATE * 2.4, RATE); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let low = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; low += ((rnd() * 2 - 1) - low) * (0.5 * Math.exp(-t * 1.6) + 0.06); d[i] = low * Math.exp(-t * 2.9) * (t < 0.018 ? 0.15 : 1); } }
  room.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.5; room.connect(wet); wet.connect(master);
  const send = (node, pan, hall) => { const p = c.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(master); if (hall) { const g = c.createGain(); g.gain.value = hall; p.connect(g); g.connect(room); } };
  const env = (t, a, v, d) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; };
  const rec = (n, t, { v = 0.5, rate = 1, pan = 0, hall = 0.4, lp } = {}) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); let e = g; if (lp) { e = c.createBiquadFilter(); e.frequency.value = lp; g.connect(e); } send(e, pan, hall); s.start(t); };
  const tone = (t, f, to, d, { v = 0.3, a = 0.002, type = 'sine', pan = 0, hall = 0 } = {}) => { const o = c.createOscillator(), g = env(t, a, v, d); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + a + d); o.connect(g); send(g, pan, hall); o.start(t); o.stop(t + a + d + 0.05); };
  const hiss = (t, d, f, to, { v = 0.2, a = 0.005, q = 0.8, type = 'bandpass', pan = 0, hall = 0.2 } = {}) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = env(t, a, v, d); s.buffer = noise; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(to, t + a + d); s.connect(l); l.connect(g); send(g, pan, hall); s.start(t, rnd() * 3); s.stop(t + a + d + 0.05); };

  const big = (t, v = 1) => { rec('drum', t, { v: 0.95 * v, rate: 0.82, hall: 0.5 }); rec('drum', t + 0.012, { v: 0.5 * v, rate: 0.55, hall: 0.6 }); tone(t, 105, 38, 0.55, { v: 0.6 * v }); hiss(t, 0.05, 2600, 900, { v: 0.22 * v }); };
  const tom = (t, v = 1, rate = 1.35, pan = 0) => { rec('drum', t, { v: 0.62 * v, rate: rate * vary(0.04), pan, hall: 0.3 }); tone(t, 150 * rate, 70 * rate, 0.12, { v: 0.14 * v, pan }); };
  const rim = (t, v = 1, pan = 0) => { tone(t, 1900, 900, 0.025, { v: 0.1 * v, type: 'triangle', pan, hall: 0.3 }); hiss(t, 0.03, 4200, 2500, { v: 0.12 * v, pan }); };
  const clap = (t, v = 1) => { for (let i = 0; i < 5; i++) rec(rnd() < 0.5 ? 'clap1' : 'clap2', t + rnd() * 0.022, { v: 0.2 * v, rate: vary(0.24), pan: rnd() * 1.6 - 0.8, hall: 0.6 }); };
  const wood = (t, v = 1, k = 1, pan = 0) => { tone(t, 330 * k, 210 * k, 0.09, { v: 0.32 * v, type: 'triangle', pan, hall: 0.35 }); tone(t, 760 * k, 600 * k, 0.04, { v: 0.12 * v, pan }); hiss(t, 0.03, 1800, 900, { v: 0.2 * v, pan }); }; // a letter lands
  const stamp = (t) => { big(t, 0.95); hiss(t, 0.09, 1500, 500, { v: 0.6, q: 0.5 }); hiss(t + 0.03, 0.18, 5200, 2600, { v: 0.12, a: 0.02 }); tone(t, 240, 90, 0.1, { v: 0.35 }); }; // the sticker is pressed on
  const whoosh = (t, d, v = 1, up = true) => hiss(t, d * 0.25, up ? 350 : 1800, up ? 2600 : 300, { v: 0.34 * v, a: d * 0.75, q: 0.7, hall: 0.3 });
  const bounce = (t, v = 1) => { tone(t, 190, 78, 0.1, { v: 0.4 * v, hall: 0.35 }); hiss(t, 0.03, 900, 500, { v: 0.2 * v, type: 'lowpass' }); };
  const squeak = (t, v = 1, pan = 0) => { const f = 1500 * vary(0.3); tone(t, f, f * 1.25, 0.05, { v: 0.022 * v, a: 0.02, type: 'triangle', pan, hall: 0.6 }); };
  const slap = (t, v = 1) => { hiss(t, 0.07, 1500, 700, { v: 0.8 * v, q: 0.5, hall: 0.6 }); tone(t, 220, 70, 0.14, { v: 0.5 * v, hall: 0.3 }); rec('clap1', t, { v: 0.5 * v, rate: 0.7 }); };
  const heart = (t, v = 1) => { for (const [d, k] of [[0, 1], [0.2, 0.7]]) { tone(t + d, 74, 40, 0.2, { v: 0.95 * v * k }); tone(t + d, 150, 60, 0.05, { v: 0.22 * v * k }); } };
  // many voices at once: every one is a buzzing tone through the filters of an open mouth
  const crowd = (t, d, v = 1, n = 46, rise = 0.25) => {
    const mix = c.createGain(); mix.gain.setValueAtTime(0.0001, t); mix.gain.linearRampToValueAtTime(v, t + rise); mix.gain.setValueAtTime(v, t + d * 0.55); mix.gain.linearRampToValueAtTime(0.0001, t + d);
    for (const [f, q, g] of [[820, 3, 1], [1250, 4, 0.75], [2900, 5, 0.3]]) { const b = c.createBiquadFilter(), e = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; e.gain.value = g; mix.connect(b); b.connect(e); send(e, 0, 0.7); }
    for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), at = t + rnd() * 0.3, f = 230 + rnd() * 330, p = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, at); o.frequency.linearRampToValueAtTime(f * 1.15, at + 0.3 + rnd() * 0.3); for (let q = at + 0.7; q < t + d; q += 0.25) o.frequency.linearRampToValueAtTime(f * (1.05 + (rnd() - 0.5) * 0.22), q); g.gain.value = 0.05 + rnd() * 0.05; p.pan.value = rnd() * 1.6 - 0.8; o.connect(g); g.connect(p); p.connect(mix); o.start(at); o.stop(t + d); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = noise; s.loop = true; g.gain.value = 0.3; s.connect(g); g.connect(mix); s.start(t); s.stop(t + d);
    for (let q = t + 0.3; q < t + d - 0.3; q += 0.045 * vary(1)) rec(rnd() < 0.5 ? 'clap1' : 'clap2', q, { v: 0.07 * v * rnd(), rate: vary(0.35), pan: rnd() * 1.8 - 0.9, hall: 0.7 });
  };
  const bed = (t, d, f, v) => { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; l.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.3); g.gain.setValueAtTime(v, t + d - 0.12); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(l); l.connect(g); send(g, 0, 0.3); s.start(t); s.stop(t + d); };
  // one bar = two seconds of drums. k = 0..1 how full it is
  const bar = (t, k, beats = 4) => { for (let i = 0; i < beats * 4; i++) { const at = t + i * 0.125, s = i % 16; if ([0, 6, 8, 14].includes(s)) big(at, s % 8 ? 0.42 : 0.7); if ([3, 5, 10, 11, 13, 15].includes(s) && k > 0.4) tom(at, 0.55 + 0.35 * (s > 12), s > 9 ? 1.75 : 1.4, s % 2 ? 0.35 : -0.35); if (s % 2 === 0) rim(at, 0.55 + 0.4 * (s % 4 === 2), 0.2); if (s % 8 === 4) clap(at, 0.8 + 0.5 * k); } };

  // 1. The empty hall: air, humming lamps, then something comes
  bed(0, 2.6, 260, 0.1); for (const f of [100, 200, 300]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(0.016, 0.6); g.gain.linearRampToValueAtTime(0.0001, 2.5); o.connect(g); send(g, 0, 0.5); o.start(0); o.stop(2.5); }
  tone(0.6, 620, 560, 0.05, { v: 0.05, hall: 1 }); squeak(1.15, 0.8, 0.5); whoosh(1.7, 0.8, 1.2);
  // 2. The lamps go on with the drum
  bed(2.5, 3, 420, 0.05); big(2.5, 1.1); big(3, 1); hiss(2.5, 0.25, 6000, 3500, { v: 0.06 }); hiss(3, 0.25, 6000, 3500, { v: 0.06 });
  [0, 1, 2, 3].forEach((i) => { const t = 2.5 + 0.91 + i * 0.125; wood(t, 0.9, 0.8 + i * 0.08, i * 0.3 - 0.45); tom(t, 0.75, 1.2 + i * 0.12); }); [0, 1, 2, 3].forEach((i) => wood(3.9 + i * 0.07, 0.6, 1.2 + i * 0.1, i * 0.3 - 0.45));
  whoosh(4.15, 0.35, 0.8); stamp(4.5); tom(5, 0.8, 1.3); tom(5.125, 0.8, 1.5); tom(5.25, 0.9, 1.7); tom(5.375, 1, 1.9);
  // 3. Nine countries: a count that climbs
  bed(5.5, 3, 700, 0.05); whoosh(5.5, 0.5, 0.5, false); big(5.5, 0.6); for (let i = 0; i < 8; i++) { wood(5.85 + i * 0.13, 0.75, 1 + i * 0.12, i % 2 ? 0.4 : -0.4); tom(5.85 + i * 0.13, 0.5 + i * 0.05, 1.2 + i * 0.09); }
  big(6.89, 1.1); clap(6.89, 1.2); crowd(6.9, 1.7, 0.14, 24); for (let i = 0; i < 6; i++) wood(7.05 + i * 0.055, 0.6, 0.9 + i * 0.07, i * 0.25 - 0.6); big(7.5, 0.8); clap(7.75, 1); tom(7.875, 0.9, 1.6); whoosh(7.98, 0.52, 1.5); big(8, 0.8); for (let i = 0; i < 4; i++) tom(8 + 0.125 * i, 0.7 + i * 0.1, 1.4 + i * 0.15);
  // 4. and 5. The run and the pass
  bed(8.5, 3.5, 900, 0.05); bar(8.5, 1); for (const t of [0.02, 0.48, 0.97, 1.45, 1.93]) bounce(8.5 + t, 0.8); for (let t = 0.15; t < 1.9; t += 0.32) squeak(8.5 + t, 1, t % 0.64 > 0.3 ? 0.4 : -0.4); for (let i = 0; i < 5; i++) wood(8.78 + i * 0.085, 0.55, 1 + i * 0.09, 0.5 - i * 0.1); whoosh(10.02, 0.45, 1);
  big(10.5, 0.8); clap(10.75, 1); slap(10.8, 0.45); hiss(10.8, 0.45, 500, 1700, { v: 0.32, a: 0.6 }); for (let i = 0; i < 5; i++) wood(10.86 + i * 0.07, 0.65, 0.9 + i * 0.12, i * 0.25 - 0.5); big(11.25, 0.5); big(11.5, 0.7); tom(11.75, 0.8, 1.5); tom(11.875, 0.9, 1.8);
  // 6. The real game: the drums keep going, thinner, and every key has a click
  bed(12, 3, 900, 0.04); bar(12, 0.2, 6); whoosh(12, 0.3, 0.7, false); for (const t of [12.4, 13.13, 13.87]) { tone(t, 900, 620, 0.05, { v: 0.3, type: 'triangle' }); tone(t, 170, 90, 0.09, { v: 0.4 }); hiss(t, 0.02, 3500, 2500, { v: 0.3 }); }
  for (let i = 0; i < 6; i++) wood(12.4 + i * 0.05, 0.4, 1.1 + i * 0.05, i * 0.2 - 0.5); for (let i = 0; i < 5; i++) wood(12.9 + i * 0.05, 0.4, 1.2 + i * 0.05, i * 0.2 - 0.4); whoosh(13.87, 0.5, 0.8); hiss(14.42, 0.3, 3200, 1100, { v: 0.35, a: 0.02 }); crowd(14.45, 1, 0.22, 26, 0.1); rec('whistle', 14.55, { v: 0.12, hall: 0.4 }); whoosh(14.7, 0.3, 1);
  // 7. The save: slower and slower, then the hand
  bed(15, 2.5, 500, 0.05); big(15, 0.8); slap(15.2, 0.3); tone(15.2, 180, 46, 1.2, { v: 0.2, a: 0.1 }); whoosh(15.5, 1, 1.4); slap(16.5, 1); stamp(16.5); crowd(16.55, 1, 0.12, 24, 0.12); for (let i = 0; i < 5; i++) wood(16.62 + i * 0.045, 0.8, 0.85 + i * 0.09, i * 0.25 - 0.5); tom(17.25, 0.8, 1.5); tom(17.375, 0.9, 1.3);
  // 8. Four seconds left: only a heart and a clock
  bed(17.5, 5, 170, 0.12); big(17.5, 0.5); for (let i = 0; i < 3; i++) { heart(17.5 + i, 0.75 + 0.12 * i); if (i) { tone(17.5 + i, 1450, 1380, 0.05, { v: 0.16, type: 'triangle', hall: 0.6 }); wood(17.5 + i + 0.08, 0.35, 1.3); } } for (let i = 0; i < 3; i++) wood(17.72 + i * 0.12, 0.45, 0.8 + i * 0.1);
  // 9. The jump: everything rises, then nothing
  heart(20.5, 0.9); squeak(20.55, 1.6); tom(20.62, 0.7, 1.1); whoosh(20.6, 1.4, 1.9); tone(20.6, 60, 240, 0.12, { v: 0.16, a: 1.28, type: 'triangle', hall: 0.5 }); for (let i = 0, t = 21; t < 21.98; i++) { tom(t, 0.25 + 0.05 * i, 1.2 + 0.07 * i, i % 2 ? 0.4 : -0.4); t += 0.125 * (t > 21.5 ? 0.5 : 1); }
  stamp(22); wood(22.1, 0.4, 1.1); tone(22.5, 1450, 1380, 0.05, { v: 0.22, type: 'triangle', hall: 1 });
  // 10. The goal
  whoosh(23, 0.27, 1.3); slap(23.02, 0.5); hiss(23.27, 0.5, 3600, 1000, { v: 0.75, a: 0.015, hall: 0.5 }); big(23.27, 1.25); crowd(23.3, 3.4, 0.55, 60, 0.18); [0, 1, 2].forEach((i) => { const t = 23.69 + i * 0.13; big(t, 0.7); wood(t, 1, 0.7 + i * 0.15, i * 0.5 - 0.5); }); rec('whistle', 24.15, { v: 0.2, hall: 0.5 }); for (let i = 0; i < 4; i++) tom(24.5 + i * 0.125, 0.8 + i * 0.08, 1.3 + i * 0.15);
  // 11. Six Seven and the title
  bed(25, 5, 900, 0.05); bar(25, 1, 5); wood(25.15, 1, 1.1, -0.5); wood(25.4, 1, 1.35, 0.5); for (let i = 0; i < 6; i++) { tone(25.55 + i * 0.32, i % 2 ? 392 : 330, i % 2 ? 392 : 330, 0.12, { v: 0.14, type: 'triangle', pan: i % 2 ? 0.5 : -0.5, hall: 0.3 }); } whoosh(27.15, 0.35, 1.1);
  for (let i = 0; i < 8; i++) { wood(27.67 + i * 0.0625, 0.9, 0.75 + i * 0.06, i * 0.2 - 0.7); tom(27.67 + i * 0.0625, 0.75, 1.1 + i * 0.08); } big(28.37, 1.15); clap(28.37, 1.3); big(28.62, 1.3); clap(28.62, 1.5); crowd(28.4, 1.6, 0.42, 50, 0.15); tom(28.87, 0.8, 1.5); big(29, 1.2);
  const out = await c.startRendering(), n = out.length, l = out.getChannelData(0), r = out.getChannelData(1); let peak = 0, bad = 0; for (let i = 0; i < n; i++) { const k = Math.min(1, (n - i) / (RATE * 0.25)); l[i] *= k; r[i] *= k; peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i])); if (Number.isNaN(l[i])) bad++; }
  const pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[i * 2] = l[i] / peak * 32000; pcm[i * 2 + 1] = r[i] / peak * 32000; }
  let s = ''; const bytes = new Uint8Array(pcm.buffer); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { s: btoa(s), peak, bad };
}, files);
const pcm = Buffer.from(data.s, 'base64'), head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(48000, 24); head.writeUInt32LE(192000, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
writeFileSync(process.argv[2], Buffer.concat([head, pcm])); console.log('peak before scaling', data.peak.toFixed(2), 'broken samples', data.bad);
await browser.close();
