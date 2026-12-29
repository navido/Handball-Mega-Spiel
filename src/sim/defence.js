// The defence of a child: always HOME, in a duel also AWAY. gx = the own goal. The computer closes gaps, so that the child can go for the ball.
//   1. The active defender goes to the ball carrier, or follows the thumb.
//   2. If the way to the goal is open behind this one, the next defender closes it.
//   3. The others mark the remaining opponents, the most dangerous ones first.
import { COURT } from '../shared/constants.js';
import { arcPoint, clamp, dirOf, dist, goalDist, lerp, lineGap, thetaOf } from './geometry.js';
import { fieldPlayers, goTo } from './movement.js';
import { SPEED } from './tuning.js';

const goalOf = (team) => -dirOf(team) * COURT.halfLength; // the goal that this team defends
const depth = (p, gx) => goalDist(p.x, p.z, gx);

// The spot between an opponent and the goal, `gap` metres away from the opponent.
function guardSpot(p, gx, gap, max = 20) {
  return arcPoint(thetaOf(p, gx), clamp(depth(p, gx) - gap, 6.3, max), gx);
}

// Does d stand in the way of p to the goal?
export function inTheWay(d, p, reach = 3.5) {
  const gx = goalOf(d.team);
  // At the 6 m line nobody fits in between: there it is enough to stand close.
  if (depth(p, gx) < 7.2 && dist(d, p) < 1.2) return true;
  const { u, gap } = lineGap(p, { x: gx, z: 0 }, d);
  return u > 0 && u < 1 && gap < 0.9 && dist(d, p) < reach;
}

// The opponent runs past the defender: he is closer to the goal and out of reach.
const beaten = (d, p) => depth(p, goalOf(d.team)) < depth(d, goalOf(d.team)) - 0.8 && dist(d, p) > 1.6;

// The active defender keeps the job until another one stands clearly better.
function pickActive(m, mine, carrier) {
  const { team } = mine[0], hand = m.hand[team], spot = guardSpot(carrier, goalOf(team), 1.1, 8);
  let best = mine[0];
  for (const p of mine) if (dist(p, spot) < dist(best, spot)) best = p;
  const old = mine.find((p) => p.id === m.out[team]);
  if (!old || old === best) return best;
  if (!hand.move && hand.still > 0 && hand.steeredId === old.id) return old; // the thumb was just lifted
  if (hand.move && m.outFor === carrier.id && dist(old, carrier) < 6 && !beaten(old, carrier)) return old;
  return dist(old, spot) < dist(best, spot) + 1.3 ? old : best;
}

// Where to stand against an opponent without the ball.
function markSpot(m, p, gx) {
  const { ball } = m.state;
  if (depth(p, gx) < 7.6) {
    // At the 6 m line nobody fits between him and the goal: stand in the way of the pass.
    const d = dist(ball, p) || 1;
    const at = { x: p.x + ((ball.x - p.x) / d) * 0.9, z: p.z + ((ball.z - p.z) / d) * 0.9 };
    return arcPoint(thetaOf(at, gx), Math.max(6.3, depth(at, gx)), gx);
  }
  return arcPoint(lerp(thetaOf(p, gx), thetaOf(ball, gx), 0.18), 6.8, gx);
}

// Everybody gets one opponent. Tries all pairs: at most three defenders and three opponents.
function assign(m, free, rivals, gx) {
  const jobs = rivals.map((p) => ({ p, at: markSpot(m, p, gx), threat: 14 - depth(p, gx) - Math.abs(p.z) * 0.1 }));
  let best = null, cost = Infinity;
  const go = (i, used, sum, list) => {
    if (sum >= cost) return;
    if (i === free.length) { cost = sum; best = list; return; }
    let open = false;
    jobs.forEach((j, k) => {
      if (used & (1 << k)) return;
      open = true;
      const stay = m.marks[free[i].id] === j.p.id ? 1.5 : 0;
      go(i + 1, used | (1 << k), sum + dist(free[i], j.at) - stay - j.threat + 40, [...list, j]);
    });
    if (!open) go(i + 1, used, sum, [...list, null]);
  };
  go(0, 0, 0, []);
  return best;
}

// The thumb steers. Who pushes roughly towards the ball gets help: the defender
// runs in front of the opponent instead of past him.
function steer(m, p, carrier) {
  const hand = m.hand[p.team], { x, z } = hand.move, len = Math.hypot(x, z), speed = SPEED.step * Math.min(1, len);
  let tx = p.x + x * 4, tz = p.z + z * 4;
  const d = dist(p, carrier);
  if (d < 6) {
    const v = m.body[carrier.id];
    const at = guardSpot({ x: carrier.x + v.vx * 0.2, z: carrier.z + v.vz * 0.2 }, goalOf(p.team), 0.9);
    const towards = ((carrier.x - p.x) * x + (carrier.z - p.z) * z) / (d * len || 1);
    const toSpot = ((at.x - p.x) * x + (at.z - p.z) * z) / ((dist(p, at) || 1) * len);
    if (towards > 0.6 || toSpot > 0.6) { tx = at.x; tz = at.z; }
  }
  goTo(m, p, tx, tz, speed);
  m.body[p.id].steered = true;
  hand.steeredId = p.id;
}

export function moveChildDefence(m, team) {
  const s = m.state, { ball } = s, hand = m.hand[team], gx = goalOf(team);
  const mine = fieldPlayers(m, team);
  if (!mine.length) return;
  const run = (p, at, speed = SPEED.homeDef) => goTo(m, p, at.x, at.z, dist(p, at) > 3 ? SPEED.back : speed);
  const id = ball.owner ?? ball.target;
  const carrier = id !== null && s.players[id].team !== team && s.players[id].role !== 'GK' ? s.players[id] : null;
  let free = mine, rivals = fieldPlayers(m, 1 - team);
  if (carrier) {
    const active = mine.find((p) => m.tackle && p.id === m.tackle.id) || pickActive(m, mine, carrier);
    m.out[team] = active.id;
    m.outFor = carrier.id;
    if (!m.tackle) {
      if (hand.move) steer(m, active, carrier);
      else if (hand.still > 0 && hand.steeredId === active.id) {
        goTo(m, active, active.x, active.z, 1);
        m.body[active.id].steered = true;
      } else run(active, guardSpot(carrier, gx, 1.1, 8));
    }
    free = mine.filter((p) => p !== active);
    rivals = rivals.filter((p) => p !== carrier);
    if (free.length && !inTheWay(active, carrier)) {
      const at = guardSpot(carrier, gx, 1.1, 7.2);
      // The same helper stays, otherwise two defenders could change places all the time.
      const value = (p) => dist(p, at) - (p.id === m.helper ? 1 : 0);
      const helper = free.reduce((a, b) => (value(b) < value(a) ? b : a));
      m.helper = helper.id;
      run(helper, at, SPEED.run);
      free = free.filter((p) => p !== helper);
    } else m.helper = null;
  }
  assign(m, free, rivals, gx).forEach((job, i) => {
    const p = free[i];
    m.marks[p.id] = job ? job.p.id : null;
    run(p, job ? job.at : arcPoint(thetaOf(ball, gx), 6.6, gx));
  });
}
