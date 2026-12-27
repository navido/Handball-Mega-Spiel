// The light in the hall. No three.js here, so that a test can check the values.
// Light on the players in the hall of a country without own values: sky and ground light, main lamp. See polish.js.
const DAY = { sky: '#ffffff', ground: '#c79f7a', sun: '#ffecc8' };
export const lightOf = (look) => ({ ...DAY, ...look.light });
// Brightness of the stands and the crowd: 1 = as bright as the court. Shared by the shaders of the stands and the crowd.
export const house = { uHouse: { value: 0.72 } };
// Lamps, boards and wall pictures get no light from the scene. They follow the light show with this value, 1 = full light.
export const stage = { uDim: { value: 1 } };
export const DARKEST = 0.4; // light of the hall in the darkest moment of the light show

// Light of the court, the ball and the stands: lamp and its power, light from above and from the floor and their power, house = brightness of the stands.
// Warm, cool or sunny, but always pale and about equally bright, so that the court looks clear everywhere.
export const HALL_LIGHT = {
  germany: { sun: '#fff1d6', power: 0.72, sky: '#fbfbff', ground: '#c79f7a', fill: 0.77, house: 0.7 },
  australia: { sun: '#ffe6b8', power: 0.84, sky: '#f4f4ff', ground: '#cf9a6c', fill: 0.72, house: 0.78 },
  usa: { sun: '#ffe4dc', power: 0.75, sky: '#eceeff', ground: '#b095a0', fill: 0.78, house: 0.68 },
  japan: { sun: '#fff0e6', power: 0.72, sky: '#fff6fa', ground: '#c79f8a', fill: 0.78, house: 0.7 },
  brazil: { sun: '#fff0c4', power: 0.86, sky: '#f2fbff', ground: '#b8a878', fill: 0.72, house: 0.78 },
  egypt: { sun: '#ffe4b4', power: 0.85, sky: '#fbf2e6', ground: '#d0a070', fill: 0.73, house: 0.78 },
  norway: { sun: '#eef2ff', power: 0.74, sky: '#e8f0ff', ground: '#a8a4b4', fill: 0.8, house: 0.68 },
  france: { sun: '#ffecdc', power: 0.73, sky: '#f6f0ff', ground: '#bb9a98', fill: 0.78, house: 0.68 },
  denmark: { sun: '#ffe8c8', power: 0.76, sky: '#f8f8fa', ground: '#c79c74', fill: 0.77, house: 0.7 },
};
