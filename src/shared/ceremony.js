// The times and places of the World Cup ceremony. No three.js and no DOM: view, audio, ui and the tests use the same values.
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// One step of the podium per place. x, wide, high in metres. at = second in which it comes out of the ground.
export const STEPS = [
  { place: 1, x: 0, wide: 3.5, high: 1.75, at: 2.5 },
  { place: 2, x: -2.85, wide: 2.2, high: 1.15, at: 1.5 },
  { place: 3, x: 2.85, wide: 2.2, high: 0.7, at: 0.5 },
];
export const RISE = 0.75; // seconds until a step stands
export const CUP = { at: 3.6, lands: 5.2 }; // the cup comes down into the hands of the captain
export const DONE = CUP.lands + 0.6; // from here on nothing new happens. With reduced motion the picture starts here
export const AGAIN = 4.4; // seconds between two bursts of confetti

// 0 = in the ground .. 1 = up, a little more on the way
export function risen(step, t) {
  const q = clamp((t - step.at) / RISE) - 1;
  return 1 + 2.2 * q * q * q + 1.2 * q * q;
}
// 1 = high in the sky .. 0 = in the hands, soft at the end
export const cupHeight = (t) => (1 - clamp((t - CUP.at) / (CUP.lands - CUP.at))) ** 2.2;

// Who stands where: { team: 0 child's team, 1 second, 2 third; index in the team; step; x, z on the step; up = height of the bench }
export const CAPTAIN = 3;
export function lineUp() {
  const list = [];
  for (const [index, x, z, up] of [[CAPTAIN, 0, 0.62, 0], [1, -0.98, 0.55, 0], [5, 0.98, 0.55, 0], [0, -1.36, -0.5, 0.42], [2, -0.52, -0.6, 0.42], [4, 0.52, -0.6, 0.42], [6, 1.36, -0.5, 0.42]]) list.push({ team: 0, index, step: 0, x, z, up });
  for (const team of [1, 2]) for (const [index, x, z] of [[1, 0, 0.45], [2, -0.7, 0], [3, 0.7, 0]]) list.push({ team, index, step: team, x, z, up: 0 });
  return list;
}
