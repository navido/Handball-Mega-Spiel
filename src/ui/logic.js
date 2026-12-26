// Pure decisions of the UI. Tested in tests/unit/ui.test.js.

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

export const HINTS = ['pass', 'shoot', 'defend', 'save'];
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
  return !learned.shoot && near ? 'shoot' : null;
}

export function resultOf([us, them]) { return us > them ? 'win' : us === them ? 'draw' : 'loss'; }
export const starsFor = (score) => ({ win: 3, draw: 2, loss: 1 })[resultOf(score)];

export function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds - 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Dark or white text, whichever is easier to read on this colour.
export function inkOn(hex) {
  const lin = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return 1.05 / (l + 0.05) >= 4 ? '#ffffff' : '#101a42';
}

// Event -> short message { key, sub, vars, kind, prio, ms } or null.
export function messageFor(ev, teams) {
  const us = ev.team === 0;
  const name = ev.player == null ? '' : teams[ev.player < 7 ? 0 : 1].players[ev.player % 7]?.name ?? '';
  const m = (key, kind, prio, ms, sub = null, vars = {}) => ({ key, kind, prio, ms, sub, vars: { name, ...vars } });
  switch (ev.type) {
    case 'goal': return us ? m('msg.goal', 'party', 9, 2200, name && 'msg.goalBy') : m('msg.conceded', 'calm', 9, 1900, 'msg.concededSub', { team: teams[1].name });
    case 'save': return us ? m('msg.save', 'party', 7, 1500, name && 'msg.saveSub') : m('msg.saveAway', 'small', 5, 1100);
    case 'seven': return m('msg.seven', 'big', 8, 1800, us ? 'msg.sevenUs' : 'msg.sevenThem');
    case 'suspension': return m('msg.suspension', 'small', 7, 1800, name && 'msg.suspensionSub');
    case 'post': return m('msg.post', 'small', 5, 1100);
    case 'miss': return m('msg.miss', 'small', 4, 1000);
    case 'block': return us ? m('msg.block', 'small', 4, 1000) : null;
    case 'steal': case 'intercept': return us ? m('msg.steal', 'small', 4, 1000) : m('msg.lost', 'small', 3, 800);
    case 'foul': return m('msg.foul', 'small', 3, 900);
    case 'kickoff': return m('msg.kickoff', 'small', 2, 1000);
    default: return null;
  }
}
