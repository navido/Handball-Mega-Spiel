// The seven-metre shoot-out after a draw in a knockout match of the Eurotops. The rules (who throws, when it is over) are in shared/shootout.js.
//
// STUB: every throw is decided at once by chance, and the match is over. The agent "Shoot-out" builds the real one, see "Shoot-out"
// in docs/architecture.md: the walk between two throws is the phase 'shootout', each throw is the phase 'seven' like in the match.
import { AWAY, HOME } from '../shared/constants.js';
import { goalsOf, nextTeam, throwAll, winnerOf } from '../shared/shootout.js';

// endHalf() in rules.js calls it instead of the end of the match.
export function startShootout(m) {
  const s = m.state, first = m.rng.chance(0.5) ? AWAY : HOME;
  m.setPhase('shootout');
  s.shootout = { first, team: first, throws: [[], []], score: [0, 0], winner: null };
  m.emit('shootout', { team: first });
  const all = throwAll(() => m.rng.chance(0.7), first);
  while (s.shootout.winner === null) {
    const { throws } = s.shootout, team = nextTeam(throws, first), good = all[team][throws[team].length];
    throws[team].push(good);
    Object.assign(s.shootout, { team, score: goalsOf(throws), winner: winnerOf(throws) });
    m.emit('throw', { team, player: team * 7 + 1 + ((throws[team].length - 1) % 6), good, score: [...s.shootout.score] });
  }
}
// Every step of the phase 'shootout'. end() = the end of the match, in rules.js
export function updateShootout(m, dt, end) {
  if (m.state.shootout.winner !== null) end(m);
}
