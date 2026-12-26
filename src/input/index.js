// Touch input: tap and swipe. See docs/architecture.md, "Input".
//
// onCommand(cmd) should return what match.command returns; false = not accepted.
// onHint(kind, ok): kind 'pass'|'shoot'|'defend'|'save'. ok = true: the child did it.
//   ok = false: the gesture did not fit the situation, so the hint may help. Pass both on to ui.hint().
import { GOAL, COURT } from '../shared/constants.js';
import {
  SWIPE_MIN, SWIPE_MAX_MS, SLOPPY_TAP, situation, swipeFrom, fullSwipe, aimShot, aimSave, nearestReceiver,
} from './geometry.js';
import { createFeedback } from './feedback.js';

const STALL_MS = 130; // the finger stopped: the shot is meant
const UI = 'button,a,input,select,label,[data-ui]';

export function createInput(element, { view, getState, onCommand, onHint = () => {} }) {
  const doc = element.ownerDocument, win = doc.defaultView;
  const feedback = createFeedback(doc);
  const fingers = new Map(); // pointerId -> { points, startedIn, done, timer }
  let enabled = true;

  const onUI = (e) => !!e.target?.closest?.(UI);
  const local = (x, y) => { const r = element.getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; };
  const send = (cmd) => onCommand(cmd) !== false;

  function tap(f, x, y) {
    const state = getState(), now = situation(state), p = local(x, y);
    if (now === 'attack') {
      const options = (state.passOptions || []).map((o) => {
        const pl = state.players[o.id];
        return { ...o, ...view.project(pl.x, (pl.y || 0) + 1, pl.z) };
      });
      let to = view.pick(p.x, p.y, { team: 0, exclude: state.controlled });
      if (options.length && !options.some((o) => o.id === to)) to = nearestReceiver(p.x, p.y, options);
      if (to == null || to === state.controlled) return;
      feedback.tap(x, y);
      if (send({ type: 'pass', to })) onHint('pass', true);
    } else if (now === 'defend') {
      feedback.tap(x, y);
      if (send({ type: 'defend', target: view.pick(p.x, p.y, { team: 1 }) ?? null })) onHint('defend', true);
    } else if (now === f.startedIn && (now === 'save' || now === 'throw')) {
      onHint(now === 'save' ? 'save' : 'shoot', false);
    }
  }

  function shoot(f, s) {
    const state = getState();
    f.done = true;
    const shooter = state.players[state.phase === 'seven' ? state.seven.shooter : state.controlled] || state.ball;
    const corner = (y, side) => view.project(COURT.halfLength, y, side * GOAL.halfWidth);
    const aim = aimShot({
      from: view.project(shooter.x, 1, shooter.z), dx: s.dx, dy: s.dy, length: s.length, ms: s.ms,
      goal: { lb: corner(0, -1), rb: corner(0, 1), lt: corner(GOAL.height, -1), rt: corner(GOAL.height, 1) },
      screenMin: screenMin(),
    });
    if (!aim) { onHint('shoot', false); return; }
    feedback.swipe(s.from.x, s.from.y, s.dx, s.dy);
    if (send({ type: 'shoot', ...aim })) onHint('shoot', true);
  }

  const screenMin = () => { const r = element.getBoundingClientRect(); return Math.min(r.width, r.height); };

  // Fires a swipe as soon as its meaning is clear. final = the finger was lifted or stopped.
  function check(f, now, final) {
    if (f.done || !enabled) return;
    const s = swipeFrom(f.points, now), what = situation(getState());
    if (s.length < SWIPE_MIN) return;
    if (what === 'save') {
      const accepted = send({ type: 'save', ...aimSave(s.dx, s.dy) });
      if (accepted) {
        f.done = true;
        feedback.swipe(s.from.x, s.from.y, s.dx, s.dy);
        onHint('save', true);
      } else f.points = [f.points[f.points.length - 1]]; // too early: keep trying while the finger moves
    } else if (what === 'attack' || what === 'throw') {
      if (final || s.length >= fullSwipe(screenMin()) || s.ms >= SWIPE_MAX_MS) shoot(f, s);
    }
  }

  function down(e) {
    if (!enabled || onUI(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    fingers.set(e.pointerId, {
      points: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }], startedIn: situation(getState()), done: false, timer: 0,
    });
  }
  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f || f.done) return;
    const last = f.points[f.points.length - 1];
    if (last.x === e.clientX && last.y === e.clientY) return;
    f.points.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (f.points.length > 240) f.points.splice(0, 60);
    check(f, e.timeStamp, false);
    clearTimeout(f.timer);
    f.timer = setTimeout(() => check(f, f.points[f.points.length - 1].t, true), STALL_MS);
  }
  function up(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (e.type === 'pointerup') move(e);
    fingers.delete(e.pointerId);
    clearTimeout(f.timer);
    if (f.done || !enabled) return;
    const last = f.points[f.points.length - 1], first = f.points[0];
    check(f, last.t, true);
    if (f.done || e.type !== 'pointerup' || e.timeStamp - first.t > SWIPE_MAX_MS) return; // a resting thumb is no tap
    const moved = Math.hypot(last.x - first.x, last.y - first.y);
    const defending = situation(getState()) === 'defend';
    if (moved < SWIPE_MIN || (defending && moved < SLOPPY_TAP)) tap(f, first.x, first.y);
    else if (defending && f.startedIn === 'defend') {
      // a save swipe a moment too early: the sim remembers it if a shot may come
      if (!send({ type: 'save', ...aimSave(last.x - first.x, last.y - first.y) })) onHint('defend', false);
    }
  }
  function clear() {
    for (const f of fingers.values()) clearTimeout(f.timer);
    fingers.clear();
  }

  // iOS: no zoom, scroll, magnifier, callout or double-tap zoom on the playing field.
  const block = (e) => { if (!onUI(e) && e.cancelable) e.preventDefault(); };
  const blockAlways = (e) => { if (e.cancelable) e.preventDefault(); };
  const blockPinch = (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
  Object.assign(element.style, { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', webkitTapHighlightColor: 'transparent' });
  const active = { passive: false };
  const listeners = [
    [element, 'pointerdown', down], [win, 'pointermove', move], [win, 'pointerup', up], [win, 'pointercancel', up],
    [win, 'blur', clear], [element, 'touchstart', block, active], [element, 'touchmove', block, active], [element, 'touchend', block, active],
    [doc, 'touchmove', blockPinch, active], [doc, 'gesturestart', blockAlways, active], [doc, 'dblclick', blockAlways, active],
    [element, 'contextmenu', blockAlways], [element, 'selectstart', block], [element, 'dragstart', block],
  ];
  for (const [n, type, fn, opt] of listeners) n.addEventListener(type, fn, opt);

  return {
    setEnabled(on) { enabled = !!on; if (!on) clear(); },
    destroy() {
      clear();
      for (const [n, type, fn, opt] of listeners) n.removeEventListener(type, fn, opt);
      feedback.destroy();
    },
  };
}
