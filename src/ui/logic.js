// Pure decisions of the UI. Tested in tests/unit/ui.test.js.
import { isSixSeven } from '../shared/constants.js';

// Whose turn is it? 'attack' | 'defend' | 'save' | 'throw' | 'ready' (their seven-metre throw comes) | null (nothing to do).
export function turnOf(state) {
  if (state.phase === 'seven') {
    if (!state.seven) return null;
    if (state.seven.team === 1) return state.shot ? 'save' : 'ready';
    return state.seven.ready && !state.shot ? 'throw' : null;
  }
  if (state.phase !== 'play') return null;
  if (state.shot) return state.shot.team === 1 ? 'save' : null;
  return state.possession === 1 ? 'defend' : 'attack';
}

export const HINTS = ['move', 'pass', 'shoot', 'defend', 'save'];
const SHOOT_FROM = 8; // metres from the middle line

// learned: { pass: bool, … }. waited: seconds the child has had the ball without a hint being followed.
export function chooseHint(state, learned, waited = 0) {
  const turn = turnOf(state);
  if (turn === 'save' || turn === 'ready') return learned.save ? null : 'save';
  if (turn === 'throw') return learned.shoot ? null : 'shoot';
  if (turn === 'defend') return learned.defend ? null : 'defend';
  if (turn !== 'attack') return null;
  const carrier = state.players[state.controlled];
  if (!carrier || state.ball.mode !== 'held') return null;
  const near = carrier.x >= SHOOT_FROM;
  if (!learned.pass && state.passOptions?.length && !(near && !learned.shoot && waited > 5)) return 'pass';
  if (!learned.move && !(near && waited > 5)) return 'move';
  return !learned.shoot && near ? 'shoot' : null;
}

export function resultOf([us, them]) { return us > them ? 'win' : us === them ? 'draw' : 'loss'; }

// The score on the cards counts up. q = 0..1, part of the time that is over. At 1 it is exactly the score.
export function countUp(score, q) {
  if (!(q < 1)) return [...score];
  const k = 1 - (1 - Math.max(0, q)) ** 2; // fast at first, slow at the end
  return score.map((n) => Math.min(n, Math.floor(n * k)));
}

// From a goal to the throw-off the clock is slow or stands still. Then it is paler, so that it looks calm and not broken.
export const isClockCalm = (state) => state.phase === 'goal' || state.phase === 'kickoff';

export function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds - 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// The tip of a drill. After the first success some lessons teach one thing more.
const MORE = ['shoot', 'defend', 'seven'];
export const tipOf = (id, done) => `${done > 0 && MORE.includes(id) ? 'more' : 'tip'}.${id}`;

// Event -> short message { key, sub, vars, kind, prio, ms } or null.
export function messageFor(ev, teams) {
  const us = ev.team === 0;
  const name = ev.player == null ? '' : teams[ev.player < 7 ? 0 : 1].players[ev.player % 7]?.name ?? '';
  const m = (key, kind, prio, ms, sub = null, vars = {}) => ({ key, kind, prio, ms, sub, vars: { name, ...vars } });
  switch (ev.type) {
    case 'goal':
      if (ev.shootout) return us ? m('msg.goal', 'party', 9, 1000, name && 'msg.goalBy') : m('msg.conceded', 'calm', 9, 1000, null, { team: teams[1].name }); // short: the next one is already on the way
      if (ev.score && isSixSeven(ev.score)) return m('msg.sixSeven', 'star', 9, 3500, us ? name && 'msg.goalBy' : 'msg.conceded', { team: teams[1].name });
      if (us && ev.fire) return m('msg.superGoal', 'party', 9, 2400, name && 'msg.goalBy');
      return us ? m('msg.goal', 'party', 9, 2200, name && 'msg.goalBy') : m('msg.conceded', 'calm', 9, 1900, 'msg.concededSub', { team: teams[1].name });
    case 'fire': return us ? m('msg.fire', 'party', 8, 1500, 'msg.fireSub') : m('msg.fireThem', 'calm', 8, 1500, 'msg.fireThemSub', { team: teams[1].name });
    case 'save': return us ? m('msg.save', 'party', 7, 900, name && 'msg.saveSub') : m('msg.saveAway', 'small', 5, 1100);
    // A shoot-out has a row of throws: then a short word is enough.
    case 'shootout': return m('msg.shootout', 'call', 10, 2300, us ? 'msg.shootoutUs' : 'msg.shootoutThem', { team: teams[1].name });
    case 'sudden': return m('msg.sudden', 'call', 10, 1600, 'msg.suddenSub');
    case 'seven': return ev.shootout ? m(us ? 'msg.throwUs' : 'msg.throwThem', 'small', 6, 1100) : m('msg.seven', 'big', 8, 1800, us ? 'msg.sevenUs' : 'msg.sevenThem');
    case 'suspension': return m('msg.suspension', 'small', 7, 1800, name && 'msg.suspensionSub');
    case 'post': return m('msg.post', 'small', 5, 1100);
    case 'miss': return m('msg.miss', 'small', 4, 1000);
    case 'block': return us ? m('msg.block', 'small', 4, 1000) : null;
    case 'steal': case 'intercept': return us ? m('msg.steal', 'small', 4, 1000) : m('msg.lost', 'small', 3, 800);
    case 'stop': return m('msg.stop', 'small', 3, 800);
    case 'foul': return m('msg.foul', 'small', 3, 900);
    case 'passive': return us ? m('msg.passive', 'small', 6, 1800, 'msg.passiveUs') : null;
    case 'tactic': return ev.plan === 'press' ? m('legend.press', 'small', 6, 1500, 'legend.pressSub') : ev.plan === 'memory' ? m('legend.known', 'small', 6, 1700, 'legend.knownSub') : null; // mode "legend"
    // The training: a mistake gets a tip. It replaces the normal message of the same moment.
    case 'drill':
      if (!ev.good) return m('school.again', 'calm', 10, 1700, tipOf(ev.id, ev.done));
      return ev.id === 'move' || ev.id === 'pass' ? m('school.good', 'small', 2, 700) : null;
    case 'first': return us ? m('toss.us', 'small', 6, 1600) : m('toss.them', 'small', 6, 1600, null, { team: teams[1].name }); // who throws off
    case 'kickoff': return m('msg.kickoff', 'small', 2, 1000);
    default: return null;
  }
}
