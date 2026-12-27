// Plays the cuts of the trailer picture by picture. A cut starts anywhere: it runs up without drawing, and chance always gives the same numbers.
import { CINE, LOOKS } from './lens.js';
import * as THREE from 'three';
import { createView } from '../../src/view/index.js';
import { TEAMS } from '../../src/shared/teams.js';
import { light, setup } from './studio.js';
import { CUTS } from './cuts.js';

export const FPS = 30;
const W = 1080, H = 1920, LIN = new Float32Array(256).map((_, i) => (i / 255) ** 2.2);
let seed = 1; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let cut, view, props, at, w, h, sum, buf, out, canvas = null;

// One moment: t = seconds since the start of the cut.
function moment(t, dt, draw, j, steps, scale) {
  const s = cut.clock(t), look = cut.look?.(t) || 'night', since = cut.freeze !== undefined ? t - cut.freeze : -1, S = CINE.set;
  light({ ...cut, night: { ...cut.night, ...cut.lamps?.(t) } }, look);
  if (look === 'sticker') { CINE.dim = 1.15; CINE.beams = 0; }
  S.uLook.value = LOOKS[look]; S.uGrow.value = scale;
  // the sticker is pressed on: the white border grows a little too far and comes back
  const press = since < 0 ? 0 : 1 - Math.exp(-since * 11) * Math.cos(since * 21);
  S.uBorder.value = 20 * scale * press; S.uSeed.value = (Math.round(t * 997) % 61) + j * 0.37; S.uFade.value = cut.fade?.(t) ?? 1;
  const c = cut.camera(t, s), hit = since >= 0 ? 1 - 0.07 * Math.exp(-since * 9) * Math.cos(since * 24) : 1;
  CINE.shot = { ...c, fov: c.fov * hit };
  const a = j * 2.4, r = steps > 1 ? 0.45 * Math.sqrt((j + 0.5) / steps) : 0; CINE.jitter = [w, h, Math.cos(a) * r, Math.sin(a) * r, w, h];
  const real = view.renderer.render; if (!draw) view.renderer.render = () => {};
  props?.(t, s, view); view.render(cut.state(s), dt); view.renderer.render = real;
}

window.film = {
  cuts: CUTS.map((c) => ({ name: c.name, frames: c.frames })), pictures: [],
  async load(list, touches) { this.touches = touches; this.pictures = await Promise.all(list.map((d) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = d; }))); },
  open(name, scale) {
    cut = CUTS.find((c) => c.name === name); seed = 77; Math.random = chance; CINE.samples = 40; CINE.msaa = 4;
    w = Math.round(W * scale); h = Math.round(H * scale); sum = new Float32Array(w * h * 3); buf = new Uint8Array(w * h * 4);
    out = document.createElement('canvas'); out.width = w; out.height = h;
    const c = document.createElement('canvas'); (canvas || document.getElementById('c')).replaceWith(c); canvas = c; view?.renderer.dispose(); view?.renderer.forceContextLoss();
    setup(cut.hall, true); light(cut, 'night');
    const [ink, mid, paper] = cut.print, S = CINE.set; S.uInk.value.set(ink); S.uMid.value.set(mid); S.uPaper.value.set(paper);
    CINE.shot = cut.camera(0, cut.clock(0)); CINE.jitter = null;
    const [a, b] = cut.teams || ['blitz', cut.hall]; view = createView(c, { teams: [TEAMS[a], TEAMS[b]], hall: cut.hall });
    view.setMode(cut.mode || 'replay'); view.resize(w, h); props = cut.props?.(view, THREE, this);
    // poses, crowd and ball need a past
    const real = view.renderer.render; view.renderer.render = () => {};
    for (let i = 60; i > 0; i--) { const s = cut.clock(0) - i / 60; CINE.shot = cut.camera(0, s); view.render(cut.state(s), 1 / 60); } view.renderer.render = real;
    at = 0; this.done = cut.clock(0);
  },
  // Picture i of the open cut. steps = moments while the shutter is open
  frame(i, scale, want) {
    for (; at <= i; at++) {
      const draw = at === i, steps = Math.max(1, Math.round((cut.steps?.(at / FPS) ?? 1) * want)), open = (cut.shutter ?? 0.55) / FPS;
      if (draw) sum.fill(0);
      const sim = 6, gl = view.renderer.getContext(); let n = 0;
      // the scene always runs in the same small steps, only some of them are drawn
      for (let j = 0; j < sim; j++) {
        const still = cut.freeze !== undefined && at / FPS >= cut.freeze, t = at / FPS + (still ? 0 : (j / sim) / FPS), s = cut.clock(t), dt = Math.max(0, s - this.done); this.done = Math.max(s, this.done);
        for (const [when, ev] of cut.events || []) if (when > s - dt && when <= s) view.event(ev);
        const shown = draw && j / sim < open * FPS + 1e-6; const reps = !shown ? 0 : steps >= 4 ? (j < Math.min(4, steps) ? 1 : 0) : j < steps ? 1 : 0;
        moment(t, dt, reps > 0, n, steps, scale);
        if (reps) { gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf); n++; for (let k = 0, q = 0; k < buf.length; k += 4, q += 3) { sum[q] += LIN[buf[k]]; sum[q + 1] += LIN[buf[k + 1]]; sum[q + 2] += LIN[buf[k + 2]]; } }
      }
      if (!draw) continue;
      const g = out.getContext('2d'), img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0, q = (h - 1 - y) * w * 3, k = y * w * 4; x < w; x++, q += 3, k += 4) { for (let e = 0; e < 3; e++) img.data[k + e] = 255 * (sum[q + e] / n) ** (1 / 2.2) + 0.5; img.data[k + 3] = 255; }
      g.putImageData(img, 0, 0);
    }
    return out.toDataURL('image/jpeg', 0.96);
  },
};
