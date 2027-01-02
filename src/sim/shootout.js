// The seven-metre shoot-out after a draw in a knockout match of the Eurotops. The rules (who throws, when it is over) are in shared/shootout.js.
//
//   startShootout -> phase 'shootout': walk -> phase 'seven': the throw, the same code as in the match -> phase 'shootout': show -> walk, ... or the end
//
// HOME throws at +x and AWAY at -x as always. Who does not throw waits at the middle line, both keepers stay in their goals.
import { AREA, AWAY, COURT, HOME, offCourt } from '../shared/constants.js';
import { goalsOf, isSudden, nextTeam, throwerOf, winnerOf } from '../shared/shootout.js';
import { dirOf, dist, goalDist } from './geometry.js';
import { giveBall, throwPass } from './ball.js';
import { moveKeeper } from './ai.js';
import { fieldPlayers, goTo, setAnim } from './movement.js';
import { hop, startSeven } from './rules.js';
import { SPEED } from './tuning.js';

const TIME = {
  first: 2.6, // the first walk takes at least so long: everybody has to understand what happens now
  show: 1.1, // joy after a throw
  last: 2.2, // ... and after the last one
  ball: 0.4, // the keeper holds the ball so long before the pass to the next thrower
  walk: 9, // then the throw comes in any case
};
const line = (team) => ({ x: dirOf(team) * (COURT.halfLength - AREA.seven), z: 0 });
const ownGoal = (p) => -dirOf(p.team) * COURT.halfLength;

// endHalf() in rules.js calls it instead of the end of the match.
export function startShootout(m) {
  const s = m.state, first = m.rng.chance(0.5) ? AWAY : HOME;
  s.shootout = { first, team: first, player: null, throws: [[], []], score: [0, 0], sudden: false, winner: null };
  Object.assign(s, { fire: null, seven: null });
  Object.assign(m, { row: { team: null, n: 0 }, fireNews: false, hot: false, saveWish: null, freeThrow: 0 });
  if (s.ball.mode !== 'held') Object.assign(s.ball, { mode: 'loose', owner: null, target: null }); // the whistle ends a pass
  // All seven may throw: who is on the bench or suspended comes back over the side line.
  for (const p of s.players) {
    if (!offCourt(p)) continue;
    p.out = 0; p.bench = false;
    m.body[p.id].comingBack = true;
  }
  m.emit('shootout', { team: first });
  nextThrow(m);
}

// The next thrower goes to the line. Their keeper has just been in goal and brings the ball into play.
function nextThrow(m) {
  const s = m.state, so = s.shootout, { ball } = s;
  so.team = nextTeam(so.throws, so.first);
  so.player = throwerOf(so.team, so.throws[so.team].length);
  m.setPhase('shootout');
  m.show = null;
  s.possession = so.team;
  for (const p of s.players) if (p.anim === 'cheer' || p.anim === 'sad') setAnim(p, 'idle');
  if (so.player % 7 === 0) m.body[so.player].away = true;
  const gk = s.players[so.team * 7];
  if (ball.mode === 'loose' && goalDist(ball.x, ball.z, ownGoal(gk)) < 4 && dist(gk, ball) < 4) giveBall(m, gk);
}

// Who does not throw stands in a row at the middle line, each team on its own side.
export function waitAtMiddle(m, shooter) {
  for (const team of [HOME, AWAY]) {
    const side = team === HOME ? -1 : 1;
    for (const p of fieldPlayers(m, team)) if (p !== shooter) goTo(m, p, side * 0.7, side * (0.4 + 1.2 * (p.id % 7)), 6.5);
  }
}

// Every step of the phase 'shootout'. end() = the end of the match, in rules.js
export function updateShootout(m, dt, end) {
  if (m.show) return updateShow(m, end);
  const s = m.state, { ball, players, shootout: so } = s;
  const p = players[so.player], spot = line(so.team), rival = players[(1 - so.team) * 7];
  waitAtMiddle(m, p);
  moveKeeper(m, HOME); moveKeeper(m, AWAY);
  for (const gk of [players[0], players[7]]) if (gk !== p && Math.abs(gk.x - ownGoal(gk)) < 3.5) m.body[gk.id].away = false; // back home
  if (!m.body[p.id].comingBack) goTo(m, p, spot.x, spot.z, SPEED.ball);
  if (ball.owner !== p.id && ball.mode !== 'pass' && s.phaseT > TIME.ball) throwPass(m, players[ball.owner] || null, p, true);

  const early = s.phaseT < (so.throws[so.first].length ? 0 : TIME.first);
  const ready = ball.owner === p.id && dist(p, spot) < 1.6 && !m.body[rival.id].away;
  if (!early && (ready || s.phaseT > TIME.walk)) startSeven(m, p);
}

// The throw is over, called by moveShot() in ball.js. Nothing is played on.
export function onThrow(m, team, player, good) {
  const s = m.state, so = s.shootout, sudden = so.sudden;
  so.throws[team].push(good);
  Object.assign(so, { score: goalsOf(so.throws), winner: winnerOf(so.throws), sudden: sudden || isSudden(so.throws) });
  m.setPhase('shootout');
  s.possession = team; // the camera stays here until the next one walks
  m.show = { happy: good ? team : 1 - team, goal: good };
  if (good) m.emit('goal', { team, player, score: [...so.score], shootout: true });
  m.emit('throw', { team, player, good, score: [...so.score] });
  if (so.sudden && !sudden) m.emit('sudden', { score: [...so.score] });
}

function updateShow(m, end) {
  const s = m.state, { happy } = m.show;
  for (const p of s.players) {
    if (offCourt(p) || m.body[p.id].comingBack) continue;
    goTo(m, p, p.x, p.z, 1);
    const mood = p.team === happy ? 'cheer' : 'sad';
    if (p.anim !== mood && !(p.anim === 'save' && p.animT < 0.8)) setAnim(p, mood); // the dive of the keeper first
    if (p.team === happy) hop(m, p);
  }
  const over = s.shootout.winner !== null;
  if (s.phaseT < (over ? TIME.last : TIME.show)) return;
  if (over) end(m); else nextThrow(m);
}
