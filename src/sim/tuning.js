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

export const SPEED = { sprint: 7.8, back: 7.5, ball: 6.7, set: 3.4, homeDef: 4.3, step: 7 };
export const TIME = {
  goal: 2.5, // celebration
  idle: 12, // seconds without a command until the HOME carrier acts alone
  idleNext: 3, // ... and until it acts again
  passive: 38, // longest HOME attack before the shot is forced
  suspension: 20,
  windup: 0.32, // HOME: from the swipe to the release
  awayWindup: 0.45, // AWAY: longer, so that a child sees the shot coming
  sevenAuto: 9, // HOME seven-metre throw without a command
};
