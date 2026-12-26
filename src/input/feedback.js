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
  const part = (size, css) => {
    const n = doc.createElement('div');
    n.style.cssText = `position:absolute;left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;box-sizing:border-box;border-radius:50%;display:none;${css}`;
    canvas.appendChild(n);
    return n;
  };
  const base = part(108, 'border:4px solid rgba(255,255,255,.75);background:rgba(16,26,66,.28)');
  const knob = part(56, 'background:#ffd23f;border:4px solid #fff;box-shadow:0 2px 8px rgba(16,26,66,.5)');
  return {
    // The thumb stick. x = null hides it.
    stick(x, y, dx, dy) {
      base.style.display = knob.style.display = x === null ? 'none' : 'block';
      if (x === null) return;
      base.style.transform = `translate(${x}px,${y}px)`;
      knob.style.transform = `translate(${x + dx}px,${y + dy}px)`;
    },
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
