// All balance numbers that depend on the difficulty. Chances are 0..1.
export const DIFFICULTY = {
  easy: {
    slowmo: 0.35, // time factor while an AWAY shot flies
    awayShotSpeed: 13.5, // m/s
    awayOff: 0.13, // chance that an AWAY shot misses the goal
    autoSave: 0.25, // HOME keeper without a save command
    goodSave: 0.95, // HOME keeper with a correct save command
    saveReach: 0.55, // how far the swipe may be off (1 = half a goal)
    sameSide: true, // swiping to the correct half is enough
    saveHeight: 9, // allowed height error (9 = height does not matter)
    keeperCorner: 0.16, // AWAY keeper against a shot into the corner
    keeperCentre: 0.9, // ... and against a shot at the body
    aimNoise: 0.07,
    wall: 0.8, // strength of AWAY blocks
    intercept: 0.35, // AWAY interception of a completely covered pass
    defSpeed: 3.3, // how fast AWAY defenders shift
    stepOut: 7.5, // how far AWAY defenders come out
    tackleRate: 0.16, // AWAY tackles per second next to the ball carrier
    tackleSteal: 0.2,
    steal: 0.3, // HOME tackle by command
    tapBlock: 0.65, // HOME block by command
  },
  normal: {
    slowmo: 0.42, awayShotSpeed: 15, awayOff: 0.09, autoSave: 0.24, goodSave: 0.9,
    saveReach: 0.5, sameSide: true, saveHeight: 0.75, keeperCorner: 0.27, keeperCentre: 0.93,
    aimNoise: 0.09, wall: 0.95, intercept: 0.5, defSpeed: 4, stepOut: 8.1,
    tackleRate: 0.24, tackleSteal: 0.24, steal: 0.26, tapBlock: 0.52,
  },
  hard: {
    slowmo: 0.5, awayShotSpeed: 16.5, awayOff: 0.05, autoSave: 0.2, goodSave: 0.84,
    saveReach: 0.6, sameSide: false, saveHeight: 0.6, keeperCorner: 0.36, keeperCentre: 0.95,
    aimNoise: 0.11, wall: 1.1, intercept: 0.65, defSpeed: 4.7, stepOut: 8.7,
    tackleRate: 0.32, tackleSteal: 0.28, steal: 0.22, tapBlock: 0.42,
  },
};

// How the teams of the world trip play. Numbers are factors on DIFFICULTY and on the values in NEUTRAL.
const NEUTRAL = { awaySprint: 1, passTempo: 1, patience: 1, jump: 1, homeBlock: 0.55 };
export const STYLES = {
  balanced: {},
  jump: { jump: 1.6, homeBlock: 0.8 }, // jump shots over the block
  wall: { wall: 1.15, stepOut: 1.05, tackleRate: 1.2, awayShotSpeed: 0.95 }, // strong defence
  tempo: { awaySprint: 1.15, passTempo: 0.75, defSpeed: 1.15, awayShotSpeed: 0.92 }, // always fast, weaker shots
  passes: { passTempo: 0.55, patience: 1.1 }, // the ball never rests
  counter: { awaySprint: 1.22, patience: 0.75 }, // fast breaks
  keeper: { keeperCorner: 1.35, wall: 0.85 }, // great goalkeeper
  moves: { passTempo: 0.75, defSpeed: 1.12, homeBlock: 0.85 },
  power: { awayShotSpeed: 1.12, homeBlock: 0.9 }, // hard shots
};
const CHANCES = ['awayOff', 'autoSave', 'goodSave', 'keeperCorner', 'keeperCentre', 'intercept', 'tackleSteal', 'steal', 'tapBlock'];
const GROWING = [...CHANCES, 'awayShotSpeed', 'aimNoise', 'wall', 'defSpeed', 'stepOut', 'tackleRate'];

// difficulty: the child's choice. level 0..1: strength of the country, 1 = 60 % of the way to the next difficulty.
// help: a little easier after defeats.
export function tune({ difficulty = 'normal', level = 0, style = 'balanced', help = false } = {}) {
  const d = { ...NEUTRAL, ...(DIFFICULTY[difficulty] || DIFFICULTY.normal) };
  const k = 0.6 * level - (help ? 0.6 : 0);
  for (const n of GROWING) d[n] += k * (DIFFICULTY.hard[n] - DIFFICULTY.easy[n]) / 2;
  for (const [n, f] of Object.entries(STYLES[style] || {})) d[n] *= f;
  for (const n of CHANCES) d[n] = Math.min(0.97, Math.max(0.02, d[n]));
  return d;
}

export const SPEED = { sprint: 7.8, back: 7.5, ball: 6.7, set: 3.4, homeDef: 4.3, step: 7 };
export const TIME = {
  goal: 2.5, // celebration
  sixSeven: 3.6, // six seven gesture: 0.6 for the camera to arrive, then 3 seconds
  idle: 12, // seconds without a command until the HOME carrier acts alone
  idleNext: 3, // ... and until it acts again
  passive: 38, // longest HOME attack before the shot is forced
  suspension: 20,
  windup: 0.32, // HOME: from the swipe to the release
  awayWindup: 0.45, // AWAY: longer, so that a child sees the shot coming
  sevenAuto: 9, // HOME seven-metre throw without a command
};
