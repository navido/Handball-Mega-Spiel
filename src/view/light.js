// Numbers about the light in the hall, shared by the lamps under the roof and their reflections on the floor.
import { COURT } from '../shared/constants.js';

export const AREA_LIGHT = {
  // mirror: height used for the reflections. Lower than the real lamps, so that they spread over the whole court
  lamps: { y: 11.85, mirror: 4.2, x0: -24, dx: 7.5, nx: 7, z0: -9, dz: 6, nz: 4 },
  pool: { x: COURT.halfLength + 2, z: COURT.halfWidth + 2, bright: 0.95, dark: 0.76 }, // light on the floor
  boards: { x: COURT.halfLength + 4.2, z: COURT.halfWidth + 4.6 }, // where the boards stand
};

// Light of a hall without own values: sky and ground light, main lamp, haze in the distance.
const DAY = { sky: '#ffffff', ground: '#c79f7a', sun: '#fff4dd', haze: '#a9bcdc' };
export const lightOf = (look) => ({ ...DAY, ...look.light });
