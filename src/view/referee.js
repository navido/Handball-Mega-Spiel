// The two referees: where they run, what they show and what they wear. No three.js, no draw calls.
// They belong to the picture only. The match does not know them, so they never touch the ball or a player.
import { COURT, HOME, offCourt } from '../shared/constants.js';
import { colorDistance, tooClose } from '../shared/color.js';

export const FIRST = 14; // the players have the ids 0 to 13
const L = COURT.halfLength;
const LINE = [L + 0.8, 5.4]; // goal referee: behind the goal line, beside the goal
const SIDE = 9.3; // court referee: just inside the side line
const FAST = 7, ROOM = 1.5; // metres per second, metres to the next player
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Event -> what a referee shows. court, line: only this one shows it. rank: the more important signal wins.
const SIGNALS = {
  whistle: { court: 'whistle', time: 0.8, rank: 0 },
  foul: { court: 'freethrow', time: 1.3, rank: 1 },
  seven: { court: 'seven', line: 'seven', time: 1.8, rank: 2 },
  goal: { court: 'armup', line: 'armup', time: 1.8, rank: 2 },
  suspension: { court: 'armup', time: 2.2, rank: 3 },
  halftime: { court: 'armup', line: 'armup', time: 2.2, rank: 3 },
  end: { court: 'armup', line: 'armup', time: 2.2, rank: 3 },
};

// The first shirt that nobody on the court wears. If all are close to one, the most different.
export const SHIRTS = ['#1c1e26', '#c6f432', '#ff6fb5', '#7fe3e0', '#f4f6fa'];
export function refereeShirt(teams) {
  const worn = teams.flatMap((t) => [t.colors.shirt, t.colors.keeper]);
  const free = SHIRTS.find((s) => !worn.some((c) => tooClose(s, c)));
  const gap = (s) => Math.min(...worn.map((c) => colorDistance(s, c)));
  return free || SHIRTS.reduce((a, b) => (gap(b) > gap(a) ? b : a));
}

// Each referee keeps one half and one side: 0 the own half of HOME at -z, 1 the other half at +z.
// In the half of the attack the referee stands at the goal line, the other one follows the play. So they always stand diagonally.
const isLine = (i, state) => (state.possession === HOME) === (i === 1);

export function createReferees() {
  const list = [0, 1].map((i) => ({ id: FIRST + i, x: 0, y: 0, z: 0, face: 0, speed: 0, anim: 'idle', animT: 0, side: 0 }));
  const left = [0, 0], rank = [0, 0], spot = { x: 0, z: 0 };
  let known = null;

  function place(i, state) {
    const s = i ? 1 : -1, d = state.possession === HOME ? 1 : -1, b = state.ball;
    if (isLine(i, state)) { spot.x = d * LINE[0]; spot.z = s * LINE[1]; return; }
    // further back when the ball comes to this side line
    const near = clamp((s * b.z - 3) / 4, 0, 1);
    spot.x = clamp(b.x - d * (2.5 + 4 * near), -L + 2, L - 2); spot.z = s * SIDE;
    if (d * spot.x > 9) spot.x = d * 9;
    const star = state.players.find((p) => p.anim === 'sixseven');
    if (star && Math.abs(star.z - spot.z) < 3 && spot.x < star.x + 3) spot.x = star.x + 3; // not in front of the camera
  }

  // Makes room for players. The way out is along the side line, so a referee never goes into the play.
  function avoid(r, state) {
    for (const p of state.players) {
      const dx = r.x - p.x, dz = r.z - p.z;
      if (offCourt(p) || Math.hypot(dx, dz) > ROOM) continue;
      spot.x = p.x + (dx < 0 ? -1 : 1) * (ROOM + 0.6);
    }
  }

  return {
    list,
    /** The next step starts at the right place, without running there. */
    reset() { known = null; },
    event(ev, state) {
      const s = SIGNALS[ev.type];
      if (!s || !state) return;
      list.forEach((r, i) => {
        const anim = isLine(i, state) ? s.line : s.court;
        if (!anim || (left[i] > 0 && rank[i] > s.rank)) return;
        if (r.anim !== anim) r.animT = 0;
        r.anim = anim; left[i] = s.time; rank[i] = s.rank;
      });
    },
    step(state, dt) {
      const fresh = known !== state;
      known = state;
      list.forEach((r, i) => {
        place(i, state);
        if (fresh) { left[i] = 0; r.x = spot.x; r.z = spot.z; } else avoid(r, state);
        r.animT += dt; left[i] -= dt;
        // passive play: the arm stays up, also while the referee runs
        const rest = state.passive ? 'passive' : 'idle';
        if (left[i] <= 0 && r.anim !== rest) { r.anim = rest; r.animT = 0; }
        const dx = spot.x - r.x, dz = spot.z - r.z, far = Math.hypot(dx, dz);
        // speeds up and slows down softly, and stands still during a signal
        const wish = left[i] > 0 || far < 0.25 ? 0 : Math.min(FAST, far * 1.8);
        r.speed = fresh ? 0 : r.speed + clamp(wish - r.speed, -14 * dt, 9 * dt);
        const go = far > 0 ? Math.min(far, r.speed * dt) / far : 0;
        r.x += dx * go; r.z += dz * go;
        // looks at the ball, but runs forwards over a long way
        const { x, z } = state.ball, d = state.possession === HOME ? 1 : -1;
        if (r.anim === 'freethrow') r.face = d > 0 ? 0 : Math.PI; // the left arm shows the direction of the attack
        else if (r.anim === 'seven') r.face = Math.atan2(d * (L - 7) - r.x, -r.z);
        else r.face = r.speed > 3.2 ? Math.atan2(dx, dz) : Math.atan2(x - r.x, z - r.z);
      });
    },
  };
}
