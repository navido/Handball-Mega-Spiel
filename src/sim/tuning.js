// All balance numbers that depend on the difficulty. Chances are 0..1.
export const DIFFICULTY = {
  easy: {
    slowmo: 0.35, // time factor while an AWAY shot flies
    awayShotSpeed: 13.5, // m/s
    awayOff: 0.04, // chance that an AWAY shot misses the goal
    autoSave: 0.12, // HOME keeper without a save command
    goodSave: 0.92, // HOME keeper with a correct save command
    saveReach: 0.55, // how far the swipe may be off (1 = half a goal)
    sameSide: true, // swiping to the correct half is enough
    saveHeight: 9, // allowed height error (9 = height does not matter)
    keeperCorner: 0.19, // AWAY keeper against a shot into the corner
    keeperCentre: 0.9, // ... and against a shot at the body
    aimNoise: 0.02, // m; small, so that the ball goes where the child aims
    wall: 0.95, // strength of AWAY blocks
    intercept: 0.35, // AWAY interception of a completely covered pass
    defSpeed: 3.3, // how fast AWAY defenders shift
    cover: 0.4, // how exactly the AWAY defender stands in front of the ball carrier; less leaves one side open
    stepOut: 7.5, // how far AWAY defenders come out
    tackleRate: 0.42, // AWAY tackles per second next to the ball carrier
    tackleSteal: 0.3,
    steal: 0.12, // HOME tackle by command
    tapBlock: 0.5, // HOME block by command
    clearWait: 0.9, // seconds an AWAY player with a free way holds the ball before the shot
    pressureMiss: 0.15, // more AWAY misses with a HOME defender close to the shooter
  },
  normal: {
    slowmo: 0.42, awayShotSpeed: 15, awayOff: 0.04, autoSave: 0.14, goodSave: 0.76,
    saveReach: 0.5, sameSide: true, saveHeight: 0.75, keeperCorner: 0.27, keeperCentre: 0.93,
    aimNoise: 0.03, wall: 1.15, intercept: 0.5, defSpeed: 4, cover: 0.55, stepOut: 8.1,
    tackleRate: 0.48, tackleSteal: 0.32, steal: 0.13, tapBlock: 0.46, clearWait: 0.75, pressureMiss: 0.1,
  },
  hard: {
    slowmo: 0.5, awayShotSpeed: 16.5, awayOff: 0.03, autoSave: 0.13, goodSave: 0.8,
    saveReach: 0.6, sameSide: false, saveHeight: 0.6, keeperCorner: 0.27, keeperCentre: 0.95,
    aimNoise: 0.045, wall: 1.4, intercept: 0.65, defSpeed: 4.7, cover: 0.7, stepOut: 8.7,
    tackleRate: 0.52, tackleSteal: 0.38, steal: 0.12, tapBlock: 0.42, clearWait: 0.4, pressureMiss: 0,
  },
  legend: { // open after the first win in the last country. The opponent learns, see legend.js
    slowmo: 0.52, awayShotSpeed: 17.5, awayOff: 0.02, autoSave: 0.11, goodSave: 0.73,
    saveReach: 0.6, sameSide: false, saveHeight: 0.6, keeperCorner: 0.27, keeperCentre: 0.96,
    aimNoise: 0.045, wall: 1.5, intercept: 0.7, defSpeed: 5, cover: 0.75, stepOut: 8.9,
    tackleRate: 0.55, tackleSteal: 0.4, steal: 0.12, tapBlock: 0.42, clearWait: 0.3, pressureMiss: 0,
    memory: 0.45, // more saves at a place where the child has just thrown
    read: 0.8, // chance to shoot at the weaker side of the child
    press: 0.4, // part of the HOME attacks with two defenders at the ball
    rush: 0.5, // how much shorter the attacks are when AWAY is far behind
  },
};

// Two children against each other (`duel`). Both sides get the same numbers: these on top of 'normal'.
export const DUEL = {
  slowmo: 0.45, awayShotSpeed: 15.5, // every shot flies towards a child who has to swipe
  keeperCorner: 0.32, keeperCentre: 0.9, // chance of a save by an average child. The aim marker shows it
  wall: 0.9, steal: 0.2,
};
// The keeper of a child in a duel, from the chance above: a right swipe holds more, without a swipe only easy shots are held.
export const swiped = (chance) => 1 - (1 - chance) * 0.6;
export const unswiped = (chance) => Math.max(0, chance - 0.3);

// How the teams of the world trip play. Numbers are factors on DIFFICULTY and on the values in NEUTRAL.
const NEUTRAL = { awaySprint: 1, passTempo: 1, patience: 1, jump: 1, homeBlock: 0.3, memory: 0, read: 0, press: 0, rush: 0 };
export const STYLES = {
  balanced: {},
  jump: { jump: 1.6, homeBlock: 0.8 }, // jump shots over the block
  wall: { wall: 1.15, stepOut: 1.05, tackleRate: 1.2, awayShotSpeed: 0.95 }, // strong defence
  tempo: { awaySprint: 1.15, passTempo: 0.75, defSpeed: 1.15, awayShotSpeed: 0.92 }, // always fast, weaker shots
  passes: { passTempo: 0.55, patience: 1.1 }, // the ball never rests
  sprint: { awaySprint: 1.25, defSpeed: 1.08, awayShotSpeed: 0.95 }, // run away from everybody
  counter: { awaySprint: 1.22, patience: 0.75 }, // fast breaks
  catch: { intercept: 1.25 }, // jump into the passes
  early: { patience: 0.7, awayShotSpeed: 1.05 }, // short attacks
  keeper: { keeperCorner: 1.2, wall: 0.9 }, // great goalkeeper
  moves: { passTempo: 0.75, defSpeed: 1.12, homeBlock: 0.85 },
  power: { awayShotSpeed: 1.12, homeBlock: 0.9 }, // hard shots
};
const CHANCES = ['awayOff', 'autoSave', 'goodSave', 'keeperCorner', 'keeperCentre', 'intercept', 'tackleSteal', 'steal', 'tapBlock'];
const GROWING = [...CHANCES, 'awayShotSpeed', 'aimNoise', 'wall', 'defSpeed', 'cover', 'stepOut', 'tackleRate'], MORE = ['slowmo', 'clearWait', 'pressureMiss'];
const GROWTH = 1.1, LEGEND_GROWTH = 0.6;

// difficulty: the child's choice. level 0..1: strength of the country, 1 = GROWTH steps towards the next difficulty.
// The mode "legend" is hard from the start, so it grows more slowly (LEGEND_GROWTH) and only in GROWING, not in MORE.
// help: a little easier after defeats.
export function tune({ difficulty = 'normal', level = 0, style = 'balanced', help = false } = {}) {
  const d = { ...NEUTRAL, ...(DIFFICULTY[difficulty] || DIFFICULTY.normal) };
  const legend = difficulty === 'legend', k = (legend ? LEGEND_GROWTH : GROWTH) * level - (help ? 0.6 : 0);
  for (const n of legend ? GROWING : [...GROWING, ...MORE]) d[n] += k * (DIFFICULTY.hard[n] - DIFFICULTY.easy[n]) / 2;
  for (const [n, f] of Object.entries(STYLES[style] || {})) d[n] *= f;
  for (const n of CHANCES) d[n] = Math.min(0.97, Math.max(0.02, d[n]));
  d.awayShotSpeed = Math.min(20.5, d.awayShotSpeed); // a child must still see the ball
  d.clearWait = Math.max(0.15, d.clearWait);
  d.pressureMiss = Math.max(0, d.pressureMiss);
  return d;
}

export const SPEED = { sprint: 8.2, back: 7.8, ball: 7, set: 4.1, homeDef: 4.6, step: 7.5, run: 5.6 };
export const TIME = {
  goal: 2.5, // celebration
  slowClock: 0.5, // pace of the clock from a goal to the throw-off. It stands still during the six seven gesture
  lastKickoff: 1, // with less than this on the clock the throw-off is not taken any more: the teams wait for the whistle
  sixSeven: 3.6, // six seven gesture: 0.6 for the camera to arrive, then 3 seconds
  idle: 12, // seconds without a command until the HOME carrier acts alone
  idleNext: 3, // ... and until it acts again
  passiveWarn: 12, // length of an attack until the referees raise an arm for passive play
  passive: 18, // longest HOME attack before the shot is forced
  suspension: 13,
  windup: 0.28, // HOME: from lifting the finger to the release
  awayWindup: 0.45, // AWAY: longer, so that a child sees the shot coming
  aimSlow: 1, // seconds of match time in slow motion while the child aims, once per ball carrier
  still: 0.7, // a steered player stands this long before running alone again
  sevenAuto: 9, // HOME seven-metre throw without a command
};
// A shot that the child did not ask for: slow, towards the middle, and the keeper nearly always holds it.
// Waiting must never be better than shooting.
export const WEAK = { hold: 0.97, corner: 0.45, speed: 15 };
// Part of the saves where the ball bounces off the keeper, [child, computer]. Then both teams can get it.
export const PARRY = [0.45, 0.2];
export const AIM_SLOWMO = 0.45;
// A team burns after `streak` goals in a row, until the other team scores. Then every throw is a spin throw:
// the ball flies faster, more shots go in (factor on the chance of a goal), passes are faster, and HOME may shoot from further away.
export const FIRE = { streak: 3, windup: [0.36, 0.45], speed: 1.2, goal: 1.2, pass: 1.1, range: 20 };
