// Fake match states for looking at the view without the simulation.
import { LINEUP, ROLES } from '../../src/shared/constants.js';

const ATT = [[-19, 0], [12.4, -6.4], [0, 0], [9.6, 0.4], [0, 0], [12.4, 6.4], [13.4, 1.6]];
const DEF = [[19.2, 0.3], [14, -4.8], [0, 0], [12.6, -1], [0, 0], [14, 4.8], [13.3, 1.5]];

function base(home, away) {
  const players = [];
  for (let i = 0; i < 14; i++) {
    const [x, z] = i < 7 ? home[i] : away[i - 7];
    players.push({ id: i, team: i < 7 ? 0 : 1, role: ROLES[i % 7], nr: i, name: '', x, z, y: 0, face: i < 7 ? Math.PI / 2 : -Math.PI / 2, speed: 0, anim: 'idle', animT: 0, out: 0, bench: false, side: 0 });
    if (!LINEUP[1][ROLES[i % 7]]) Object.assign(players[i], { bench: true, x: (i < 7 ? -1 : 1) * (4 + (i % 7) * 0.9), z: 11, face: Math.PI });
  }
  return { phase: 'play', phaseT: 1, half: 1, clock: 60, score: [3, 2], possession: 0, slowmo: 1, controlled: null, players,
    ball: { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, owner: null, mode: 'held', target: null }, passOptions: [], shot: null, seven: null, stats: [{}, {}] };
}
const mirror = (a) => a.map(([x, z]) => [-x, -z]);

export const STATES = {
  attack() {
    const s = base(ATT, DEF); s.ball.owner = s.controlled = 3; s.players[3].anim = 'dribble';
    s.passOptions = [{ id: 1, open: 0.9 }, { id: 5, open: 0.3 }, { id: 6, open: 0.1 }];
    s.players[8].out = 20; s.players[8].x = 4.9; s.players[8].z = 11;
    return s;
  },
  aim() { const s = STATES.attack(); s.aim = { z: 1.2, y: 1.6, chance: 0.8 }; return s; },
  aimBad() { const s = STATES.attack(); s.aim = { z: 0, y: 0.8, chance: 0.1 }; return s; },
  break() {
    const s = base([[-19, 0], [-3, -8], [-8, -5], [-9, 0], [-9, 5], [-2, 8], [2, 2]], [[19, 0], [4, -5], [0, -3], [2, 0], [3, 3], [-1, 4], [5, 6]]);
    s.ball.owner = s.controlled = 3; s.players.forEach((p) => { if (p.id % 7) p.anim = p.id === 3 ? 'dribble' : 'run'; });
    s.passOptions = [{ id: 1, open: 0.9 }, { id: 6, open: 0.2 }]; s.vx = 5; return s;
  },
  homeShot() {
    const s = base(ATT, DEF); Object.assign(s.players[3], { anim: 'jumpshot', animT: 0.4, y: 0.6, x: 12 });
    Object.assign(s.players[10], { anim: 'block', y: 0.4 });
    Object.assign(s.players[7], { anim: 'save', animT: 0.2, side: 1, z: 0.6 });
    s.shot = { team: 0, y: 1.6, z: 1.1, t: 0.2, eta: 0.3 }; Object.assign(s.ball, { x: 16, y: 1.9, z: 0.8, vx: 18, mode: 'shot' }); return s;
  },
  defence() {
    const s = base(mirror(DEF), mirror(ATT)); s.possession = 1; s.ball.owner = 10; s.controlled = 3; s.players[10].anim = 'dribble'; s.players[3].x = -11.6; s.players[3].anim = 'tackle'; return s;
  },
  shot() {
    const s = STATES.defence(); s.ball.owner = null; Object.assign(s.players[10], { anim: 'jumpshot', animT: 0.4, y: 0.5, x: -12 }); s.players[3].anim = 'block'; s.players[3].y = 0.3; s.players[3].x = -13;
    s.shot = { team: 1, y: 1.5, z: 1, t: 0.4, eta: 0.6 }; Object.assign(s.ball, { x: -15.5, y: 1.8, z: 0.5, vx: -14, mode: 'shot' }); s.slowmo = 0.4; return s;
  },
  save() {
    const s = STATES.shot(); Object.assign(s.players[0], { anim: 'save', animT: 0.2, side: 1, y: 0.25, z: 0.45 }); s.ball.x = -18.8; s.ball.z = 0.9; s.ball.y = 1.6; return s;
  },
  saveLow() {
    const s = STATES.shot(); s.shot.y = 0.3; s.shot.z = -1.1; Object.assign(s.players[0], { anim: 'save', animT: 0.2, side: -1, z: -0.3 }); s.ball.x = -18.5; s.ball.z = -0.9; s.ball.y = 0.5; return s;
  },
  seven() {
    const s = base([[-19, 0], [10.5, -6], [10.2, -3], [12.8, 0], [10.2, 3], [10.5, 6], [10, 4.5]], [[18.5, 0], [10.8, -7], [10.6, -4.2], [10.4, -1.8], [10.4, 1.8], [10.8, 5.2], [10.9, 7.2]]);
    s.phase = 'seven'; s.ball.owner = s.controlled = 3; s.seven = { team: 0, shooter: 3, ready: true }; return s;
  },
  sevenAway() {
    const h = STATES.seven(), s = base(mirror(h.players.slice(7).map((p) => [p.x, p.z])), mirror(h.players.slice(0, 7).map((p) => [p.x, p.z])));
    s.phase = 'seven'; s.possession = 1; s.ball.owner = 10; s.seven = { team: 1, shooter: 10, ready: true }; return s;
  },
  goal() {
    const s = base(ATT, DEF); s.phase = 'goal'; s.players.forEach((p) => { if (p.id < 7) { p.anim = 'cheer'; p.face = p.id % 2 ? -1.2 : -1.9; } else p.anim = 'sad'; });
    Object.assign(s.ball, { x: 20.7, y: 0.2, z: 0.8, mode: 'loose' }); return s;
  },
  sixSeven() {
    const s = STATES.goal(); s.score = [7, 6]; s.players[3].anim = 'sixseven'; s.players[3].face = -Math.PI / 2; return s;
  },
  odd() { return { phase: 'play', possession: 0, controlled: 99, players: [null, { id: 1, team: 0, x: NaN, z: undefined, anim: 'dance', out: 0 }, { id: 2, team: 0, x: 3, z: 1 }], passOptions: [null, { id: 77 }], shot: { team: 1 }, ball: null }; },
  menu() { return null; },
};
