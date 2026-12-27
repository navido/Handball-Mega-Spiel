// The film studio: builds a shot, lets it run up to its key moment and returns the picture. See shots.js.
import { CINE, LOOKS } from './lens.js';
import * as THREE from 'three';
import { createView } from '../../src/view/index.js';
import { TEAMS } from '../../src/shared/teams.js';
import { HALL_LIGHT } from '../../src/view/light.js';
import { MOODS } from '../../src/view/moods.js';
import { SHOTS } from './shots.js';

const W = 1080, H = 1920, DT = 1 / 60;
const DAY = structuredClone(HALL_LIGHT), SKY = structuredClone(MOODS);
const DARK = { top: '#040820', low: '#12305c', cloud: '#1a2f5c', clouds: 0.3, night: 1 }; // the sky over an open stadium in the look "night"

export function light(shot, look) {
  const night = look === 'night', o = { ...(shot.light || {}), ...(night ? shot.night || {} : {}) };
  CINE.dim = o.dim ?? (night ? 0.2 : 1); CINE.beams = o.beams ?? (night ? 0.8 : 0);
  CINE.lift.value = night ? 1.5 : 1;
  if (o.spots) CINE.spots = o.spots;
  CINE.rim.uKey.value = o.key ?? (night ? 0.34 : 1);
  const [a, b] = o.rim || (night ? [['#ffd9b0', 2.2], ['#ff7a1a', 1.6]] : [['#fff0d8', 0.5], ['#fff0d8', 0.35]]);
  CINE.rim.uRimAC.value.set(a[0]).convertSRGBToLinear().multiplyScalar(a[1]); CINE.rim.uRimBC.value.set(b[0]).convertSRGBToLinear().multiplyScalar(b[1]);
  CINE.rimWorld[0].set(...(o.from?.[0] || [1, 0.7, 1.1])); CINE.rimWorld[1].set(...(o.from?.[1] || [1, 0.5, -1.1]));
  CINE.sun = o.sun || [-9, 17, -9];
  Object.assign(MOODS[shot.hall], SKY[shot.hall], night ? DARK : {});
  Object.assign(HALL_LIGHT[shot.hall], DAY[shot.hall], night ? { house: 0.6 } : {}, o.hall || {});
}

export const setup = (hall, night) => { Object.assign(MOODS[hall], SKY[hall], night ? DARK : {}); Object.assign(HALL_LIGHT[hall], DAY[hall], night ? { house: 0.6 } : {}); };

let view = null, canvas = document.getElementById('c');
window.studio = {
  names: Object.keys(SHOTS), SHOTS,
  take(name, look, scale, steps) {
    const shot = SHOTS[name], w = Math.round(W * scale), h = Math.round(H * scale);
    const c = document.createElement('canvas'); canvas.replaceWith(c); canvas = c; view?.renderer.dispose(); view?.renderer.forceContextLoss();
    light(shot, look);
    const S = CINE.set; S.uLook.value = LOOKS[look]; S.uBorder.value = (shot.border || 15) * scale; S.uGrow.value = scale;
    const [ink, mid, paper] = shot.print; S.uInk.value.set(ink); S.uMid.value.set(mid); S.uPaper.value.set(paper);
    const [a, b] = shot.teams || ['blitz', shot.hall], put = (t) => CINE.shot = { ...shot.camera(t), ...((look !== 'day' && shot.cameraOf?.[look]) || {}) };
    put(0);
    view = createView(c, { teams: [TEAMS[a], TEAMS[b]], hall: shot.hall });
    view.setMode(shot.mode || 'replay'); view.resize(w, h); shot.ready?.(view, THREE);
    const T = shot.time, n = Math.round((shot.run ?? 0.8) / DT);
    // run up without drawing every picture: the poses and the ball need their past
    const draw = view.renderer.render; let t = T - n * DT;
    for (let i = 0; i < n; i++, t += DT) { if (i < n - 1) view.renderer.render = () => {}; else view.renderer.render = draw; put(t); for (const [at, ev] of shot.events || []) if (at >= t && at < t + DT) view.event(ev); view.render(shot.state(t), DT); }
    // the open shutter: several moments become one picture
    const gl = view.renderer.getContext(), buf = new Uint8Array(w * h * 4), sum = new Float32Array(w * h * 3), open = (shot.shutter ?? 0.5) * DT;
    const lin = new Float32Array(256).map((_, i) => (i / 255) ** 2.2);
    for (let i = 0; i < steps; i++) {
      S.uSeed.value = i * 0.37; put(T + open * i / steps); view.render(shot.state(T + open * i / steps), i ? open / steps : 1e-4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      for (let k = 0, q = 0; k < buf.length; k += 4, q += 3) { sum[q] += lin[buf[k]]; sum[q + 1] += lin[buf[k + 1]]; sum[q + 2] += lin[buf[k + 2]]; }
    }
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const g = out.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = ((h - 1 - y) * w + x) * 3, k = (y * w + x) * 4; for (let e = 0; e < 3; e++) img.data[k + e] = 255 * (sum[q + e] / steps) ** (1 / 2.2) + 0.5; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    return out.toDataURL('image/png');
  },
};
