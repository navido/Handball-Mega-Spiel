// The two referees: where they run, what they show and what they wear. No three.js, no draw calls.
// They belong to the picture only. The match does not know them, so they never touch the ball or a player.
import { COURT, HOME } from '../shared/constants.js';
import { colorDistance, tooClose } from '../shared/color.js';

export const FIRST = 14; // the players have the ids 0 to 13
const L = COURT.halfLength;
// Every referee runs on a track of their own: behind the goal line, round the corner and along the side line.
// It lies outside the court, so they never meet a player and never have to dodge.
const LINE = [L + 0.8, 5.4]; // goal referee: beside the goal
const SIDE = [10.9, 10.25]; // court referee: at -z and at +z, where the benches are
const TURN = 1.2, FAST = 7.5; // radius of the corner, metres per second
const ARC = TURN * Math.PI / 2;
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

// The place u metres along the track of referee i, starting beside the goal.
export function track(i, u, out = {}) {
  const s = i ? 1 : -1, a = SIDE[i] - TURN - LINE[1], v = u - a;
  let x = LINE[0], z = LINE[1] + u;
  if (v > ARC) { x = LINE[0] - TURN - (v - ARC); z = SIDE[i]; }
  else if (v > 0) { const w = v / TURN; x = LINE[0] - TURN * (1 - Math.cos(w)); z = SIDE[i] - TURN * (1 - Math.sin(w)); }
  out.x = s * x; out.z = s * z;
  return out;
}
// How far along the track is this x on the side line?
const along = (i, x) => Math.max(0, SIDE[i] - TURN - LINE[1] + ARC + LINE[0] - TURN - (i ? 1 : -1) * x);

export function createReferees() {
  const list = [0, 1].map((i) => ({ id: FIRST + i, x: 0, y: 0, z: 0, face: 0, speed: 0, anim: 'idle', animT: 0, side: 0 }));
  const left = [0, 0], rank = [0, 0], at = [0, 0], pace = [0, 0], going = [false, false], running = [false, false], next = {};
  let known = null;

  // Where on the track the referee wants to be
  function wish(i, state) {
    if (isLine(i, state)) return 0;
    const d = state.possession === HOME ? 1 : -1;
    let x = clamp(state.ball.x - d * 3.5, -L + 2, L - 2);
    if (d * x > 9) x = d * 9;
    const star = state.players.find((p) => p.anim === 'sixseven');
    if (star && Math.abs(star.z - (i ? 1 : -1) * SIDE[i]) < 3.5 && x < star.x + 3) x = star.x + 3; // not in front of the camera
    return along(i, x);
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
        const to = wish(i, state);
        if (fresh) { left[i] = 0; at[i] = to; pace[i] = 0; going[i] = running[i] = false; }
        r.animT += dt; left[i] -= dt;
        // passive play: the arm stays up, also while the referee runs
        const rest = state.passive ? 'passive' : 'idle';
        if (left[i] <= 0 && r.anim !== rest) { r.anim = rest; r.animT = 0; }
        // Starts only for a real distance and then goes all the way, so small moves of the ball do not make anybody tremble.
        const far = to - at[i];
        if (Math.abs(far) > 1.4) going[i] = true; else if (Math.abs(far) < 0.12) going[i] = false;
        const want = left[i] > 0 || !going[i] ? 0 : Math.sign(far) * Math.min(FAST, Math.abs(far) * 1.8);
        pace[i] += clamp(want - pace[i], -11 * dt, 11 * dt);
        at[i] = Math.max(0, at[i] + pace[i] * dt);
        track(i, at[i], r);
        r.speed = Math.abs(pace[i]);
        // looks at the ball, but runs forwards over a long way
        running[i] = r.speed > (running[i] ? 1.6 : 3.2);
        const { x, z } = state.ball, d = state.possession === HOME ? 1 : -1;
        if (r.anim === 'freethrow') r.face = d > 0 ? 0 : Math.PI; // the left arm shows the direction of the attack
        else if (r.anim === 'seven') r.face = Math.atan2(d * (L - 7) - r.x, -r.z);
        else if (running[i]) { const e = Math.sign(pace[i]) * 0.1; track(i, at[i] + e, next); r.face = Math.atan2(next.x - r.x, next.z - r.z); } else r.face = Math.atan2(x - r.x, z - r.z);
      });
    },
  };
}
