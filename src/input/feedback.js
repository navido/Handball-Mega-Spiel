// Shows the child that a touch was seen: a ring for a tap, a comet tail for a swipe.
export function createFeedback(doc) {
  const canvas = doc.createElement('div');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:4';
  doc.body.appendChild(canvas);
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const show = (css, frames, ms) => {
    const n = doc.createElement('div');
    n.style.cssText = `position:absolute;box-sizing:border-box;${css}`;
    canvas.appendChild(n);
    if (n.animate) n.animate(frames, { duration: ms, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => n.remove(), ms);
  };
  return {
    tap(x, y) {
      show(`left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:5px solid #fff;box-shadow:0 0 0 2px rgba(16,26,66,.45)`,
        calm ? [{ opacity: 0.9 }, { opacity: 0 }] : [{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], 320);
    },
    swipe(x, y, dx, dy) {
      const len = Math.hypot(dx, dy) + 26, a = Math.atan2(dy, dx);
      show(`left:${x}px;top:${y - 9}px;width:${len}px;height:18px;border-radius:9px;transform-origin:0 50%;transform:rotate(${a}rad);background:linear-gradient(90deg,rgba(255,210,63,0),#ffd23f 70%,#fff)`,
        [{ opacity: 0.95 }, { opacity: 0 }], 380);
    },
    destroy() { canvas.remove(); },
  };
}
