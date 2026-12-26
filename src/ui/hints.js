// The finger that shows how to play. Each hint disappears for good once the child has done it.
import { t } from '../shared/i18n.js';
import { HINTS } from './logic.js';

const KEY = 'hms-hints';
const TRIES = { pass: 1, shoot: 1, defend: 4, save: 4 }; // gestures that also count without success

export function createHints(box, { project, win }) {
  const spot = box.querySelector('.hms-spot'), label = box.querySelector('p');
  let memory = {};
  try { memory = JSON.parse(win.localStorage.getItem(KEY)) || {}; } catch { /* private mode: teach again */ }
  const learned = () => Object.fromEntries(HINTS.map((k) => [k, (memory[k] || 0) >= TRIES[k]]));
  let known = learned(), kind = null, since = 0, quietUntil = 0, again = null, target = null, last = '';

  function learn(k, points) {
    if (known[k]) return;
    memory[k] = Math.min(TRIES[k], (memory[k] || 0) + points);
    known = learned();
    try { win.localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* ignore */ }
  }
  function hide() { if (kind) { kind = null; target = null; last = ''; box.hidden = true; } }

  // Where the finger starts and, for a swipe, how far it goes. Screen pixels.
  function place(state) {
    const w = win.innerWidth, h = win.innerHeight;
    const at = (p, y) => { const s = project(p.x, (p.y || 0) + y, p.z); return [s.sx, s.sy]; };
    const inside = ([x, y]) => [Math.min(w - 50, Math.max(50, x)), Math.min(h - 120, Math.max(70, y))];
    if (kind === 'save') {
      const len = h * 0.3, start = [w / 2, h * 0.62];
      const side = state.shot ? Math.max(-1, Math.min(1, state.shot.z / 1.2)) : 0.8, up = state.shot ? Math.min(1, state.shot.y / 1.6) : 0.8;
      const n = Math.hypot(side, up) || 1; // the finger shows the way to the ball
      return [...start, (side / n) * len, (-up / n) * len];
    }
    if (kind === 'shoot') {
      if (!project) return [w / 2, h * 0.62, w * 0.05, -h * 0.3];
      const shooter = state.players[state.phase === 'seven' ? state.seven.shooter : state.controlled] || state.ball;
      const [x, y] = inside(at(shooter, 1)), g = project(20, 1.2, shooter.z > 0 ? -0.9 : 0.9);
      const dx = g.sx - x, dy = Math.min(-20, g.sy - y), len = Math.hypot(dx, dy) || 1, use = Math.min(h * 0.38, Math.max(80, len * 0.8));
      return [x, y, (dx / len) * use, (dy / len) * use];
    }
    if (!project) return [w * (kind === 'pass' ? 0.68 : 0.5), h * 0.45];
    if (kind === 'pass') {
      if (!state.passOptions.some((o) => o.id === target)) target = state.passOptions.reduce((a, b) => (b.open > a.open ? b : a)).id;
      return inside(at(state.players[target], 1));
    }
    return inside(at(state.players[state.ball.owner] || state.ball, 1));
  }

  return {
    hide,
    refresh() { last = ''; if (kind) label.textContent = t(`hint.${kind}`); },
    update(state, choose) {
      const now = Date.now();
      const missing = again && now < again.until ? { ...known, [again.kind]: false } : known;
      const next = now < quietUntil ? null : choose(state, missing, kind ? (now - since) / 1000 : 0);
      if (next !== kind) {
        // 'shoot' follows 'pass' after some seconds of waiting; keep it instead of flickering back
        if (kind !== 'shoot' || next !== 'pass' || choose(state, { ...missing, pass: true }) !== 'shoot') {
          hide();
          if (!next) return;
          kind = next; since = now;
          spot.className = `hms-spot ${kind === 'pass' || kind === 'defend' ? 'tap' : 'swipe'}`;
          label.textContent = t(`hint.${kind}`);
          box.classList.toggle('up', kind === 'defend' || kind === 'save'); // the own goal is at the bottom
          box.hidden = false;
        }
      }
      if (!kind) return;
      const [x, y, dx = 0, dy = 0] = place(state).map((v) => Math.round(v / 2) * 2);
      const key = `${x},${y},${dx},${dy}`;
      if (key === last) return;
      last = key;
      spot.style.transform = `translate(${x}px,${y}px)`;
      if (dx || dy) {
        spot.style.setProperty('--dx', `${dx}px`); spot.style.setProperty('--dy', `${dy}px`);
        spot.style.setProperty('--len', `${Math.hypot(dx, dy)}px`); spot.style.setProperty('--ang', `${Math.atan2(dy, dx)}rad`);
      }
    },
    // From the input: the child made the gesture (ok) or tried the wrong one (not ok).
    done(k, ok) {
      if (!HINTS.includes(k)) return;
      if (!ok) { again = { kind: k, until: Date.now() + 2500 }; return; }
      if (again?.kind === k) again = null;
      learn(k, 1);
      if (kind === k) { hide(); quietUntil = Date.now() + 700; }
    },
    // From the match: success counts fully, even if nobody connected onHint.
    event(ev) {
      if (ev.team !== 0) return;
      const k = { pass: 'pass', shot: 'shoot', steal: 'defend', block: 'defend', save: 'save' }[ev.type];
      if (!k || (kind !== k && !memory[k])) return; // the keeper may also save alone
      learn(k, TRIES[k]);
      if (kind === k) hide();
    },
  };
}
