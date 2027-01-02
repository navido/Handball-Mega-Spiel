// The ceremony of the Eurotops, for view.setPodium(teams, level, 'euro').
// STUB: the harbour and the golden World Cup of podium.js. The agent "Ceremony" builds a place and a cup of its own.
import { createPodium } from './podium.js';

// The same options and the same answer as createPodium(): { t, render.. }. teams: [winner, other finalist, third]
export const createEuroPodium = (options) => createPodium({ ...options, level: 3 });
