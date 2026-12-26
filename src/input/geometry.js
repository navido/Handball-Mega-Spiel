// Pure geometry of the gestures. Screen: CSS pixels, y grows downwards. Tested in tests/unit/input.test.js.
export const SWIPE_MIN = 28;    // px; less is a tap
export const SWIPE_MAX_MS = 900; // only the last 900 ms of a movement count
export const SLOPPY_TAP = 60;   // px; still a tap where a swipe has no meaning

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

// What a touch means right now. Contract: table "Input" in docs/architecture.md.
export function situation(state) {
  if (!state) return 'wait';
  if (state.phase === 'seven') {
    if (!state.seven) return 'wait';
    if (state.seven.team === 1) return 'save';
    return state.seven.ready && !state.shot ? 'throw' : 'wait';
  }
  if (state.phase !== 'play') return 'wait';
  if (state.shot) return state.shot.team === 1 ? 'save' : 'wait';
  return state.possession === 1 ? 'defend' : 'attack';
}

// points: [{ x, y, t }] oldest first. A finger that rested first starts its swipe where it rested.
export function swipeFrom(points, now) {
  let i = 0;
  while (i + 1 < points.length && points[i + 1].t <= now - SWIPE_MAX_MS) i++;
  const from = points[i];
  const to = points[points.length - 1];
  // time counts from the first real movement
  let j = i;
  while (j + 1 < points.length && Math.hypot(points[j + 1].x - from.x, points[j + 1].y - from.y) < 6) j++;
  let start = points[j].t;
  if (j + 1 < points.length) start = Math.max(start, points[j + 1].t - 32); // no events arrive while a finger rests
  const dx = to.x - from.x, dy = to.y - from.y;
  return { from, dx, dy, length: Math.hypot(dx, dy), ms: Math.max(8, to.t - start) };
}

// Length of a swipe that aims at the crossbar.
export const fullSwipe = (screenMin) => clamp(screenMin * 0.4, 110, 220);

// Short = low, long = high. A fast flick lifts the ball a little.
export function shotHeight(length, ms, screenMin) {
  const full = fullSwipe(screenMin);
  const byLength = clamp((length - SWIPE_MIN) / (full - SWIPE_MIN), 0, 1);
  const bySpeed = clamp((length / ms - 0.4) / 1.6, 0, 1);
  return 0.06 + 0.88 * clamp(byLength * 0.88 + bySpeed * 0.12, 0, 1);
}

// from: ball carrier on the screen. goal: { lb, rb, lt, rt } corners as { sx, sy }.
// The swipe is a ray from the ball carrier; z is where it crosses the goal line. This is measured as an angle
// between the posts: from the wing the goal looks narrow, and a true intersection would jump from post to post.
// Returns { z, h }, or null if the child swiped away from the goal.
const MIN_HALF_ANGLE = 17 * Math.PI / 180;
export function aimShot({ from, dx, dy, length, ms, goal, screenMin }) {
  const h = shotHeight(length, ms, screenMin);
  const to = (low, high) => Math.atan2(lerp(low.sy, high.sy, h) - from.sy, lerp(low.sx, high.sx, h) - from.sx);
  const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // signed, clockwise on the screen
  const left = to(goal.lb, goal.lt), width = turn(left, to(goal.rb, goal.rt));
  const off = turn(left + width / 2, Math.atan2(dy, dx));
  if (Math.abs(off) > 110 * Math.PI / 180) return null;
  const z = (off / Math.max(MIN_HALF_ANGLE, Math.abs(width) / 2)) * (width < 0 ? -1 : 1);
  // Gentle help: a swipe at the post still goes in, and nothing leaves the goal.
  return { z: clamp(z * 0.82, -0.92, 0.92), h };
}

// Swipe direction seen from the keeper: up = high middle, diagonal = high corner, sideways = low corner.
export function aimSave(dx, dy) {
  const angle = Math.abs(Math.atan2(dx, -dy)) * 180 / Math.PI; // 0 = up, 90 = sideways, 180 = down
  const side = dx < 0 ? -1 : 1;
  const fromVertical = Math.min(angle, 180 - angle);
  const z = side * 0.9 * clamp((fromVertical - 12) / 26, 0, 1) || 0;
  const h = lerp(0.9, 0.1, clamp((angle - 50) / 32, 0, 1));
  return { z, h };
}

// options: [{ id, open, sx, sy }] with sy at chest height. A free team-mate wins a close call.
export function nearestReceiver(x, y, options) {
  let best = null, bestD = Infinity;
  for (const o of options) {
    const d = Math.hypot(o.sx - x, (o.sy - y) * 0.8) - (o.open || 0) * 14;
    if (d < bestD) { bestD = d; best = o.id; }
  }
  return best;
}
