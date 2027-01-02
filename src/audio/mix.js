// Pure decisions of the sound mix. Tested in tests/unit/audio.test.js.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v) => (Number.isFinite(v) ? v : 0);

// How exciting is the play? 0..1
export function excitement(state) {
  if (state?.phase === 'shootout') return 0.45; // between two throws of a shoot-out the hall stays loud
  if (!state || (state.phase !== 'play' && state.phase !== 'seven')) return 0.1;
  const near = clamp((Math.abs(num(state.ball?.x)) - 6) / 12, 0, 1);
  const late = state.half === 2 && state.clock <= 15 && Math.abs(state.score[0] - state.score[1]) <= 1 ? 0.2 : 0;
  return clamp(0.12 + near * 0.5 + (state.shot ? 0.2 : 0) + (state.phase === 'seven' ? 0.3 : 0) + late, 0, 1);
}

// Loudness of the crowd: quiet talking, the loud hall above it, and the noise that replaces both without recordings.
export const layers = (e) => ({ calm: 0.17 - 0.09 * e, loud: 0.03 + 0.24 * e * e, synth: 0.03 + 0.085 * e });

// The fans of the child drum while the own team is near the goal.
export const drumming = (state) => !!state && num(state.ball?.x) > 8
  && ((state.phase === 'play' && state.possession === 0 && !state.shot) || (state.phase === 'seven' && state.seven?.team === 0));

// Boom, boom, clap clap clap. One letter = 0.23 seconds.
export const RHYTHM = 'D.D.CCC.';
export const BEAT = 0.23;
export const PHRASES = 4; // then the fans take a break until the next attack

// Left or right ear. Screen right is +z. Never fully on one side.
export const panOf = (z) => clamp(num(z) / 10, -1, 1) * 0.65;
