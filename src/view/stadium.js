// The plan of a stadium: everything that hall.js, outside.js and index.js need to know about it.
// Stadiums of the world trip come from halls.js, places.js, moods.js and light.js. Stadiums of the clubs come from cities/, see kit/stadium.js.
import { CITIES, EUROPE } from './cities/index.js';
import { HALLS } from './halls.js';
import { planOf } from './kit/stadium.js';
import { FLOOR_LIGHT, HALL_LIGHT, lightOf } from './light.js';
import { MOODS } from './moods.js';
import { PLACES } from './places.js';
import { buildRoom } from './room.js';
import { STAND_OF, buildSeats } from './stands.js';
import { Builder } from './geo.js';

export const isCountry = (id) => Object.hasOwn(HALLS, id);
export function countryPlan(id) {
  const look = HALLS[id], place = PLACES[id];
  return {
    id, key: id, club: false, look, place, mood: MOODS[id], hall: HALL_LIGHT[id], floor: FLOOR_LIGHT[id], players: lightOf(look),
    flags: id === 'usa' ? 0 : 4, street: 110, onRoof: id === 'usa', sealed: false, lampHigh: 12.4, hide: 11, lamps: null, near: Infinity, // one kind of fan
    stands(shirts) { const solid = new Builder(), glow = new Builder(); return { ...buildSeats(STAND_OF[id], solid, glow, look, shirts), solid, glow, video: STAND_OF[id] === 'arena' }; },
    room: place.open ? null : (parent, glass) => buildRoom(parent, look, glass),
  };
}
// options: { size: 1..3, fill: 0..1 }. The European clubs always have size 3.
// own: [shirt, accent] of the child's team, for its own stadium. An unknown club gets the same stadium.
export function clubPlan(id, options, own) {
  const file = CITIES[id] || CITIES.own;
  return planOf(file === CITIES.own && own ? { ...file, colors: own } : file, EUROPE.includes(id) ? { ...options, size: 3 } : options);
}
