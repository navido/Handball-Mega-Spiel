// Touch input: tap, swipe, aim and a thumb stick on the left. See docs/architecture.md, "Input".
//
// onCommand(cmd) should return what match.command returns; false = not accepted.
// onHint(kind, ok): kind 'move'|'pass'|'shoot'|'defend'|'save'. ok = true: the child did it.
//   ok = false: the gesture did not fit the situation, so the hint may help. Pass both on to ui.hint().
import {
  SWIPE_MIN, SWIPE_MAX_MS, SLOPPY_TAP, STICK_RADIUS, STICK_ZONE, situation, swipeFrom, aimDrag, stickMove, aimSave, nearestReceiver,
} from './geometry.js';
import { createFeedback } from './feedback.js';

const STICK_START = 10; // px until a finger on the left becomes the stick
const AIM_START = 14; // px until the aim marker appears
const UI = 'button,a,input,select,label,[data-ui]';

export function createInput(element, { view, getState, onCommand, onHint = () => {} }) {
  const doc = element.ownerDocument, win = doc.defaultView;
  const feedback = createFeedback(doc);
  const fingers = new Map(); // pointerId -> { points, startedIn, left, now, origin, aim, stick, stickAt, taught, done }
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

  const screenMin = () => { const r = element.getBoundingClientRect(); return Math.min(r.width, r.height); };

  // The finger drags the aim marker. The throw comes when the finger is lifted.
  function aim(f, x, y) {
    const dx = x - f.origin.x, dy = y - f.origin.y;
    const back = Math.hypot(dx, dy) < AIM_START; // back at the start: no shot
    if (!f.aim && back) return;
    f.aim = { type: 'aim', ...((!back && aimDrag(dx, dy, screenMin())) || { z: null }) };
    send(f.aim);
  }
  function shoot(f) {
    const { z, h } = f.aim;
    f.done = true;
    send({ type: 'aim', z: null });
    if (z === null) return; // pulled down or back: the child changed their mind
    const last = f.points[f.points.length - 1];
    feedback.swipe(f.origin.x, f.origin.y, last.x - f.origin.x, last.y - f.origin.y);
    onHint('shoot', send({ type: 'shoot', z, h }));
  }

  function moveStick(f, x, y) {
    let dx = x - f.stick.x, dy = y - f.stick.y;
    const far = Math.hypot(dx, dy) / STICK_RADIUS;
    if (far > 1) { // the base follows the thumb, so turning round is quick
      f.stick.x = x - dx / far; f.stick.y = y - dy / far;
      dx /= far; dy /= far;
    }
    feedback.stick(f.stick.x, f.stick.y, dx, dy);
    send({ type: 'move', ...stickMove(dx, dy) });
  }
  function dropStick(f) {
    if (!f.stick) return;
    f.stick = null;
    feedback.stick(null);
    send({ type: 'move', x: 0, z: 0 });
  }

  // Fires a save swipe as soon as its direction is clear.
  function save(f, now) {
    const s = swipeFrom(f.points, now);
    if (f.done || s.length < SWIPE_MIN) return;
    if (send({ type: 'save', ...aimSave(s.dx, s.dy) })) {
      f.done = true;
      feedback.swipe(s.from.x, s.from.y, s.dx, s.dy);
      onHint('save', true);
    } else f.points = [f.points[f.points.length - 1]]; // too early: keep trying while the finger moves
  }

  function down(e) {
    if (!enabled || onUI(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const r = element.getBoundingClientRect(), now = situation(getState()), at = { x: e.clientX, y: e.clientY };
    fingers.set(e.pointerId, {
      points: [{ ...at, t: e.timeStamp }], startedIn: now, now, origin: at, aim: null, stick: null, stickAt: 0, taught: false, done: false,
      left: e.clientX - r.left < r.width * STICK_ZONE && now !== 'save' && getState()?.phase !== 'seven',
    });
  }
  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f || !enabled) return;
    const last = f.points[f.points.length - 1], x = e.clientX, y = e.clientY;
    if (last.x === x && last.y === y) return;
    const now = situation(getState());
    if (now !== f.now) {
      // The game has changed under the finger: a new gesture starts here.
      f.now = now;
      if (f.aim) { f.aim = null; f.done = true; send({ type: 'aim', z: null }); }
      f.origin = { x: last.x, y: last.y };
      if (now === 'save') { f.points = [last]; f.done = false; } // every finger may save
    }
    f.points.push({ x, y, t: e.timeStamp });
    if (f.points.length > 240) f.points.splice(0, 60);
    if (now === 'save') save(f, e.timeStamp);
    if (f.left) {
      const others = [...fingers.values()].some((o) => o !== f && o.stick);
      if (!f.stick && !others && now !== 'save' && Math.hypot(x - f.points[0].x, y - f.points[0].y) > STICK_START) {
        f.stick = { x: f.points[0].x, y: f.points[0].y };
        f.stickAt = e.timeStamp;
      }
      if (f.stick) moveStick(f, x, y);
      if (f.stick && !f.taught && e.timeStamp - f.stickAt > 300) { f.taught = true; onHint('move', true); }
    } else if (!f.done && (now === 'attack' || now === 'throw')) aim(f, x, y);
  }
  function up(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (e.type === 'pointerup') move(e);
    fingers.delete(e.pointerId);
    if (!enabled) return;
    const last = f.points[f.points.length - 1], first = f.points[0], now = situation(getState());
    const moved = Math.hypot(last.x - first.x, last.y - first.y);
    if (f.stick) {
      dropStick(f);
      if (e.timeStamp - f.stickAt > 200 || moved >= SWIPE_MIN) { if (!f.taught) onHint('move', true); return; }
    }
    if (f.aim) {
      if (!f.done && e.type === 'pointerup' && now === f.now) {
        // a wobbly quick tap is still a pass
        if (now === 'attack' && moved < SWIPE_MIN && e.timeStamp - first.t < 250) { send({ type: 'aim', z: null }); tap(f, first.x, first.y); } else shoot(f);
      } else send({ type: 'aim', z: null });
      return;
    }
    if (f.done || e.type !== 'pointerup' || e.timeStamp - first.t > SWIPE_MAX_MS) return; // a resting thumb is no tap
    if (moved < SWIPE_MIN || (now === 'defend' && moved < SLOPPY_TAP)) tap(f, first.x, first.y);
    else if (now === 'defend' && f.startedIn === 'defend') {
      // a save swipe a moment too early: the sim remembers it if a shot may come
      if (!send({ type: 'save', ...aimSave(last.x - first.x, last.y - first.y) })) onHint('defend', false);
    }
  }
  function clear() {
    for (const f of fingers.values()) {
      dropStick(f);
      if (f.aim) send({ type: 'aim', z: null });
    }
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
    setEnabled(on) { if (!on) clear(); enabled = !!on; },
    destroy() {
      clear();
      for (const [n, type, fn, opt] of listeners) n.removeEventListener(type, fn, opt);
      feedback.destroy();
    },
  };
}
