// Simple children for the tests. They see only the public state and use only
// commands. All delays are in real seconds, so slow motion helps them.
import { createMatch } from '../../src/sim/index.js';
import { STEP } from '../../src/shared/constants.js';
import { TEAMS } from '../../src/shared/teams.js';

export const teams = [TEAMS.blitz, TEAMS.germany];

export const SKILL = {
  idle: null,
  // passEvery: seconds between passes. look: seconds between looking for a shot.
  // gap: how free the lane must be (m). save: chance of the right swipe.
  average: { passEvery: 1.8, look: 0.7, gap: 0.55, far: 10, corner: 0.7, save: 0.62, saveDelay: 0.75, tackleEvery: 4.5 },
  good: { passEvery: 1.5, look: 0.25, gap: 0.68, far: 9.6, corner: 0.95, save: 0.88, saveDelay: 0.5, tackleEvery: 3.5 },
};

function botRandom(seed) {
  let a = (seed * 7919 + 17) >>> 0;
  return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
}

// Smallest gap between the lane to a corner and the field players of AWAY.
export function laneGap(s, p, z) {
  let best = 9;
  const dx = 20 - p.x, dz = z - p.z;
  for (const o of s.players) {
    if (o.team !== 1 || o.role === 'GK' || o.out > 0) continue;
    const u = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (dx * dx + dz * dz);
    if (u > 0 && u < 1) best = Math.min(best, Math.hypot(p.x + dx * u - o.x, p.z + dz * u - o.z));
  }
  return best;
}

export function createBot(match, skill, seed) {
  const k = SKILL[skill], rnd = botRandom(seed), s = match.state;
  let pass = 1, look = 0.5, tackle = 2, save = null, sevenT = 0;
  return (real) => {
    if (s.phase === 'halftime') { match.command({ type: 'resume' }); return; }
    if (!k) return;
    const aim = () => {
      const z = (rnd() < 0.5 ? -1 : 1) * (k.corner + rnd() * (1 - k.corner));
      return { type: 'shoot', z, h: rnd() };
    };
    if (s.shot && s.shot.team === 1) {
      if (save === null) save = k.saveDelay * (0.7 + rnd() * 0.6);
      save -= real;
      if (save <= 0) {
        save = Infinity;
        const right = rnd() < k.save;
        match.command({ type: 'save', z: Math.sign(s.shot.z) * (right ? 0.8 : -0.8), h: Math.min(1, s.shot.y / 2) });
      }
      return;
    }
    save = null;
    if (s.phase === 'seven') {
      sevenT = s.seven.ready ? sevenT + real : 0;
      if (s.seven.team === 0 && sevenT > 1) { match.command(aim()); sevenT = 0; }
      return;
    }
    if (s.phase !== 'play') return;
    if (s.possession === 1) {
      tackle -= real;
      const c = s.players[s.ball.owner];
      if (tackle <= 0 && c && c.x < -8 && match.command({ type: 'defend', target: null })) tackle = k.tackleEvery * (0.6 + rnd() * 0.8);
      return;
    }
    const p = s.players[s.ball.owner];
    if (!p) return;
    pass -= real; look -= real;
    const gd = Math.hypot(20 - p.x, Math.max(0, Math.abs(p.z) - 1.5));
    if (look <= 0 && p.role !== 'GK' && gd < k.far) {
      look = k.look;
      const a = laneGap(s, p, -1.2), b = laneGap(s, p, 1.2);
      if (Math.max(a, b) > k.gap) {
        const cmd = aim();
        cmd.z = Math.abs(cmd.z) * (a > b ? -1 : 1);
        match.command(cmd);
        pass = k.passEvery;
        return;
      }
    }
    if (pass <= 0 && (gd < 13 || p.role === 'GK')) {
      const list = s.passOptions.filter((o) => o.open > 0.5);
      if (list.length) match.command({ type: 'pass', to: list[Math.floor(rnd() * list.length)].id });
      pass = k.passEvery * (0.7 + rnd() * 0.6);
    }
  };
}

// Plays a whole match. onStep(match, events) can check anything. opponent: { level, style, help }
export function playMatch({ seed, difficulty = 'easy', skill = 'average', halfSeconds = 90, onStep, ...opponent }) {
  const match = createMatch({ seed, difficulty, teams, halfSeconds, ...opponent });
  const bot = createBot(match, skill, seed);
  const events = [];
  let real = 0, steps = 0;
  while (match.state.phase !== 'end') {
    const dt = STEP / match.state.slowmo;
    bot(dt);
    match.step(STEP);
    real += dt;
    const now = match.drainEvents();
    for (const e of now) events.push(e);
    if (onStep) onStep(match, now);
    if (++steps > 60 * 900) throw new Error(`match ${seed} never ends`);
  }
  return { match, events, real, steps };
}
