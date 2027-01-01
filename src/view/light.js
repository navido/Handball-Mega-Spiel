// The light in the hall. No three.js here, so that a test can check the values.
// Light on the players in the hall of a country without own values: sky and ground light, main lamp. See polish.js.
const DAY = { sky: '#ffffff', ground: '#c79f7a', sun: '#ffecc8' };
export const lightOf = (look) => ({ ...DAY, ...look.light });
// Brightness of the stands and the crowd: 1 = as bright as the court. Shared by the shaders of the stands and the crowd.
export const house = { uHouse: { value: 0.72 } };
// Lamps, boards and wall pictures get no light from the scene. They follow the light show with this value, 1 = full light.
// uEve: 1 = evening for the coin toss, also in a stadium without a roof.
export const stage = { uDim: { value: 1 }, uEve: { value: 0 } };
export const DARKEST = 0.4; // light of the hall in the darkest moment of the light show
export const TOSS_DARK = 0.07; // and during the coin toss: only the spotlights are on

// Light of the court, the ball and the stands: lamp and its power, light from above and from the floor and their power, house = brightness of the stands.
// Warm, cool or sunny, but always pale and about equally bright, so that the court looks clear everywhere.
export const HALL_LIGHT = {
  germany: { sun: '#fff1d6', power: 0.72, sky: '#fbfbff', ground: '#c79f7a', fill: 0.77, house: 0.7 },
  australia: { sun: '#ffe6b8', power: 0.84, sky: '#f4f4ff', ground: '#cf9a6c', fill: 0.72, house: 0.78 },
  usa: { sun: '#ffe4dc', power: 0.75, sky: '#eceeff', ground: '#b095a0', fill: 0.78, house: 0.68 },
  japan: { sun: '#fff0e6', power: 0.72, sky: '#fff6fa', ground: '#c79f8a', fill: 0.78, house: 0.7 },
  brazil: { sun: '#fff0c4', power: 0.86, sky: '#f2fbff', ground: '#b8a878', fill: 0.72, house: 0.78 },
  kenya: { sun: '#ffeabc', power: 0.85, sky: '#f8f6ee', ground: '#c8a068', fill: 0.72, house: 0.78 },
  india: { sun: '#fff0dc', power: 0.74, sky: '#fff6f4', ground: '#c89a8c', fill: 0.78, house: 0.72 },
  iceland: { sun: '#fff0e2', power: 0.74, sky: '#eef4ff', ground: '#a8a0a4', fill: 0.79, house: 0.68 },
  egypt: { sun: '#ffe4b4', power: 0.85, sky: '#fbf2e6', ground: '#d0a070', fill: 0.73, house: 0.78 },
  norway: { sun: '#eef2ff', power: 0.74, sky: '#e8f0ff', ground: '#a8a4b4', fill: 0.8, house: 0.68 },
  france: { sun: '#ffecdc', power: 0.73, sky: '#f6f0ff', ground: '#bb9a98', fill: 0.78, house: 0.68 },
  denmark: { sun: '#ffe8c8', power: 0.76, sky: '#f8f8fa', ground: '#c79c74', fill: 0.77, house: 0.7 },
};

// The floor of the court has the mood of the country, in the TV flight and in the match. The players keep their own light, see polish.js.
// tint, edge = colour of the light in the middle and at the edge. lamp = colour of the floodlight, streak = how strongly the lamps shine on the varnish.
// flood = floodlight on the court during the flight: strong at night, weak in the sun.
export const FLOOR_LIGHT = {
  germany: { tint: '#f6e6d2', edge: '#92a8e0', lamp: '#ffd894', streak: 0.6, flood: 0.3 },
  australia: { tint: '#f6d6b2', edge: '#d88878', lamp: '#ffbe62', streak: 0.65, flood: 0.16 },
  usa: { tint: '#f2d0c0', edge: '#8f7cd6', lamp: '#ffb652', streak: 0.95, flood: 0.42 },
  japan: { tint: '#f6e0e0', edge: '#cc98cc', lamp: '#ffd09c', streak: 0.6, flood: 0.3 },
  brazil: { tint: '#fae8cc', edge: '#7cc8b0', lamp: '#ffe88a', streak: 0.6, flood: 0.1 },
  kenya: { tint: '#f8e0b4', edge: '#c49a68', lamp: '#ffd070', streak: 0.65, flood: 0.14 },
  india: { tint: '#f8e2d8', edge: '#d888b0', lamp: '#ffd488', streak: 0.75, flood: 0.26 },
  iceland: { tint: '#e6e6f4', edge: '#7a94cc', lamp: '#ffc49c', streak: 0.75, flood: 0.38 },
  egypt: { tint: '#f6d8a8', edge: '#c47e80', lamp: '#ffb850', streak: 0.7, flood: 0.14 },
  norway: { tint: '#dce4fa', edge: '#6c8ae0', lamp: '#bfe6ff', streak: 0.8, flood: 0.45 },
  france: { tint: '#f4dcda', edge: '#9c86de', lamp: '#ffc888', streak: 0.75, flood: 0.3 },
  denmark: { tint: '#f6e2c4', edge: '#c88c94', lamp: '#ffcf88', streak: 0.6, flood: 0.3 },
};
export const flood = { uFlood: { value: 0 } }; // floodlight at the moment, index.js moves it
// Lamps that shine on the floor. Open stadium: the front masts (places.js) and the lights over the far stand. Others: lamps under the roof.
export const MASTS = [[33, -29], [33, 29], [-24, -29], [-24, 29]], MAST_HIGH = 19;
export const lampsOf = (open) => (open ? [...MASTS.slice(0, 2).map(([x, z]) => [x, MAST_HIGH + 1.5, z]), [36, 14, -8], [36, 14, 8]] : [[13, 12.4, -9], [13, 12.4, 9], [29, 12.4, -9], [29, 12.4, 9]]);
