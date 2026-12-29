// Shared by all modules. Units: metres and seconds. See docs/architecture.md.
export const COURT = { halfLength: 20, halfWidth: 10 };
export const GOAL = { halfWidth: 1.5, height: 2, depth: 1 };
export const AREA = { radius: 6, freeThrow: 9, seven: 7, keeperLine: 4 };
export const BALL_RADIUS = 0.1;
export const STEP = 1 / 60;
export const HALF_SECONDS = 90; // length of a half
export const HOME = 0; // the child's team, always attacks towards +x
export const AWAY = 1; // the computer's team, always attacks towards -x
// 7:6 or 6:7: the scorer does the six seven gesture into the camera.
export const isSixSeven = ([a, b]) => (a === 6 && b === 7) || (a === 7 && b === 6);
export const ROLES = ['GK', 'LW', 'LB', 'CB', 'RB', 'RW', 'PV'];
// 4 against 4 plus keepers. All seven players of a team play: two change at half time.
// Role -> place on the court. Who is missing sits on the bench.
export const LINEUP = {
  1: { GK: 'GK', LW: 'LW', CB: 'CB', RW: 'RW', PV: 'PV' },
  2: { GK: 'GK', LB: 'LW', CB: 'CB', RB: 'RW', PV: 'PV' },
};
// Suspended or on the bench.
export const offCourt = (p) => p.out > 0 || !!p.bench;
