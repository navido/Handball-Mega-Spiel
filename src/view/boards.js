// Where the boards stand. The picture on them holds SIGNS signs side by side and repeats.
import { COURT } from '../shared/constants.js';

export const SIGNS = 4;
const X = COURT.halfLength + 4.2, Z = COURT.halfWidth + 4.6;

// from, to: [x, z] of the left and the right end, seen from the court. first = first sign, count = number of signs
export const BOARDS = [
  { from: [X, -Z], to: [X, Z], first: 2, count: 5 }, // behind the goal
  { from: [-22, -Z], to: [X, -Z], first: 0, count: 8 },
  { from: [X, Z], to: [-22, Z], first: 0, count: 8 },
];
