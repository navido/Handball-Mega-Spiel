// Light and weather to choose from. A stadium file says { like: 'gold' } and changes what it wants: { like: 'gold', weather: 'leaves', sun: [...] }.
// mood = TV flight outside, see moods.js. light = match and stands, see HALL_LIGHT in light.js. floor = the court, see FLOOR_LIGHT there.
// The sun stands in front of the stadium (z > 0), so that the side in the picture is bright.
import { HALL_LIGHT, FLOOR_LIGHT } from '../light.js';
import { MOODS } from '../moods.js';

const mood = (top, low, cloud, clouds, sun, light, power, sky, earth, fill, land, mist, weather, shade, warm, night = 0) => ({ top, low, cloud, clouds, sun, light, power, sky, earth, fill, land, mist, weather, shade, warm, night });
export const CITY_MOODS = {
  morning: mood('#4f8ad8', '#ffdcc0', '#fff2ea', 0.35, [-0.7, 0.36, 0.5], '#ffdcae', 1.15, '#a8c4f4', '#8a8878', 0.62, '#f2ead8', ['#ffe0cc', 0.011, 5, 0.0009], null, '#2c4478', '#ffeccc'),
  day: mood('#2f78d4', '#bfe2f8', '#ffffff', 0.42, [-0.55, 0.6, 0.55], '#fff3d4', 1.22, '#a4ccf8', '#7c8c6c', 0.58, '#ffffff', ['#d8ecf8', 0.003, 7, 0.0006], null, '#24467a', '#fff4d8'),
  gold: mood('#33589c', '#ffc07c', '#ffdcb4', 0.4, [-0.72, 0.36, 0.52], '#ffbe78', 1.22, '#98b4ec', '#86706c', 0.6, '#f0dcc8', ['#ffc8a0', 0.007, 6, 0.0009], null, '#2c3a70', '#ffdca4'),
  dusk: mood('#2a2f7c', '#ff9a8c', '#d48cac', 0.5, [0.6, 0.38, 0.62], '#ffab90', 0.95, '#9498ee', '#645490', 0.68, '#c8b8e4', ['#e098b0', 0.009, 7, 0.001], null, '#221f66', '#ffceb0', 0.3),
  night: mood('#0c1440', '#3c5ca4', '#4a62a4', 0.3, [-0.5, 0.6, 0.6], '#b4c8fc', 0.8, '#8098ec', '#4c5a94', 0.66, '#8f98d8', ['#7088c8', 0.01, 7, 0.0009], null, '#10194e', '#ffe4b8', 0.9),
  grey: mood('#54759c', '#c8d4de', '#e0e6ec', 0.75, [-0.6, 0.5, 0.6], '#eee4d8', 1, '#b4c4dc', '#7c8480', 0.7, '#dce2e2', ['#ccd6de', 0.012, 8, 0.0012], 'rain', '#26405e', '#fff0dc'),
  winter: mood('#5c84c8', '#ffe0d4', '#f6f4fa', 0.5, [-0.6, 0.38, 0.6], '#ffe0c4', 1.08, '#b4c4f0', '#98a0b8', 0.66, '#f4f6ff', ['#e0e6f6', 0.012, 7, 0.0011], 'snow', '#2c3e70', '#ffeede', 0),
  autumn: mood('#4468a8', '#ffcc94', '#ffe4c8', 0.48, [0.68, 0.38, 0.5], '#ffc684', 1.18, '#a4b8e8', '#8c7054', 0.6, '#f6e2c4', ['#f4d0a8', 0.01, 6, 0.001], 'leaves', '#3a3464', '#ffe0ac'),
  spring: mood('#4a90dc', '#ffe0e4', '#ffffff', 0.38, [-0.58, 0.48, 0.6], '#fff0d0', 1.18, '#b0ccfa', '#7c946c', 0.6, '#fbfff0', ['#fbe4e8', 0.005, 5, 0.0007], 'petals', '#2c4a7c', '#fff0d4'),
  south: mood('#1f6ccc', '#ffe0b0', '#ffffff', 0.2, [0.66, 0.5, 0.52], '#ffe6b0', 1.28, '#9cc8fc', '#a88c64', 0.58, '#fff2dc', ['#ffe8c4', 0.003, 7, 0.0006], null, '#2a3c74', '#fff0c4'),
};
const PLACES = ['germany', 'australia', 'usa', 'japan', 'brazil', 'kenya', 'india', 'iceland', 'egypt', 'norway', 'france', 'denmark'];
// Light and floor by their character. The names of the countries work too, for all three
export const CITY_LIGHTS = { warm: HALL_LIGHT.germany, cool: HALL_LIGHT.norway, sunny: HALL_LIGHT.india, soft: HALL_LIGHT.japan, gold: HALL_LIGHT.denmark, show: HALL_LIGHT.usa };
export const CITY_FLOORS = { warm: FLOOR_LIGHT.germany, cool: FLOOR_LIGHT.norway, sunny: FLOOR_LIGHT.brazil, soft: FLOOR_LIGHT.japan, gold: FLOOR_LIGHT.denmark, show: FLOOR_LIGHT.usa, violet: FLOOR_LIGHT.france, rose: FLOOR_LIGHT.india, ice: FLOOR_LIGHT.iceland };

const choose = (own, lists, first) => { const { like = first, ...rest } = typeof own === 'string' ? { like: own } : own || {}, base = lists[0][like] || (PLACES.includes(like) && lists[1][like]); if (!base) throw new Error(`no light with the name "${like}"`); return { ...base, ...rest }; };
export const moodOf = (own) => choose(own, [CITY_MOODS, MOODS], 'day');
export const lightOfHall = (own) => choose(own, [CITY_LIGHTS, HALL_LIGHT], 'warm');
export const floorOf = (own) => choose(own, [CITY_FLOORS, FLOOR_LIGHT], 'warm');
