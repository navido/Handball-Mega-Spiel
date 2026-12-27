// Light on the players in the hall of a country without own values: sky and ground light, main lamp. See polish.js.
const DAY = { sky: '#ffffff', ground: '#c79f7a', sun: '#ffecc8' };
export const lightOf = (look) => ({ ...DAY, ...look.light });
