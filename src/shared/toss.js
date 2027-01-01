// The coin toss before a match: who throws off? Main owns it, the view films it, the ui asks the child. No DOM, no three.js.
import { AWAY, HOME } from './constants.js';

export const SCENES = 3; // 0 = crane, caught in the hand. 1 = camera on the shoulder, the coin dances on the floor. 2 = camera under the roof, caught in the hand
export const SIDES = ['star', 'ball']; // the two sides of the coin
// ask: the buttons appear. wait: then the game chooses for the child.
// The others count from the choice. release: the coin leaves the hand. land: it is back. show: everybody sees it. winner: the camera shows who has won. done: the match starts
export const TOSS = { ask: 1.3, wait: 9, release: 0.6, land: 2.7, show: 3.5, winner: 4.7, done: 6.5 };
const BEAT = 1.15; // seconds between two drum beats while everybody waits

// Never the same scene twice in a row
export function nextScene(last, random = Math.random) {
  const list = [0, 1, 2].filter((i) => i !== last);
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))];
}

// scene 0..2. up = the side that will be on top. Both are known before the throw, but only the view may use "up" before 'show'.
export function createToss({ scene = 0, random = Math.random } = {}) {
  const up = random() < 0.5 ? 0 : 1, other = random() < 0.5 ? 0 : 1;
  let beat = 0;
  const toss = {
    scene, up, t: 0,
    since: -1, // seconds since the choice, -1 = not chosen yet
    pick: null, // side of HOME, 0 | 1. AWAY gets the other one
    get winner() { return toss.pick === null ? null : toss.pick === up ? HOME : AWAY; },
    get stage() { return toss.pick === null ? (toss.t < TOSS.ask ? 'come' : 'ask') : toss.since < TOSS.show ? 'throw' : 'show'; },
    get done() { return toss.since >= TOSS.done; },
    choose(side) {
      if (toss.pick !== null || (side !== 0 && side !== 1)) return false;
      toss.pick = side; toss.since = 0;
      return true;
    },
    /** Ends it at once. Returns the team that throws off. */
    finish() { toss.choose(other); return toss.winner; },
    /** Returns what has just happened: 'beat', 'throw', 'land', 'show' */
    step(dt) {
      const list = [], old = toss.since;
      toss.t += dt;
      if (toss.pick === null) {
        if (toss.t >= beat) { beat += BEAT; list.push('beat'); }
        if (toss.t >= TOSS.wait) toss.choose(other);
        return list;
      }
      toss.since += dt;
      for (const [name, at] of [['throw', TOSS.release], ['land', TOSS.land], ['show', TOSS.show]]) if (old < at && toss.since >= at) list.push(name);
      return list;
    },
  };
  return toss;
}
