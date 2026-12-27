// The ten shots of the trailer. A shot is a small scene in time: state(t) and camera(t). `time` is the moment of the storyboard picture.
// Units and angles as in docs/architecture.md: face 0 looks to +z, PI/2 to +x. print = dark, middle and paper colour of the look "sticker".
const E = Math.PI / 2, JUMP = 0.62;
const AWAY = [0, 60, 0.01]; // a lamp that is not needed
export const ease = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
export const hop = (t, high, long = JUMP) => (t <= 0 || t >= long ? 0 : high * 4 * (t / long) * (1 - t / long));

// players: { id: { x, z, face, anim, ... } }. Everybody else is not in the picture.
export function scene(players, ball, more = {}) {
  const list = Array(14).fill(null);
  for (const [id, p] of Object.entries(players)) list[id] = { id: +id, team: id < 7 ? 0 : 1, role: ['GK', 'LW', 'LB', 'CB', 'RB', 'RW', 'PV'][id % 7], x: 0, z: 0, y: 0, face: id < 7 ? E : -E, speed: 0, anim: 'idle', animT: 0, out: 0, bench: false, side: 0, ...p };
  return { phase: 'play', phaseT: 1, half: 2, clock: 5, score: [6, 6], possession: 0, slowmo: 1, controlled: null, players: list, passOptions: [], aim: null, shot: null, seven: null, stats: [{}, {}],
    ball: { x: 0, y: 0.155, z: 0, vx: 0, vy: 0, vz: 0, owner: null, mode: 'loose', target: null, ...ball }, ...more };
}

export const SHOTS = {
  // 1. The hall is asleep. Only the ball has light.
  silence: {
    hall: 'germany', time: 1, print: ['#0d2350', '#2f7de0', '#dff0ff'],
    light: { dim: 0.7 }, night: { dim: 0.13, beams: 0.62, key: 0.16, rim: [['#a9c8ff', 1.7], ['#a9c8ff', 1.3]], spots: [AWAY, AWAY, [0.3, 0, 1.2], AWAY, AWAY, AWAY] },
    state: () => scene({ 8: { x: 6.2, z: -2.9 }, 9: { x: 6.6, z: -1.45 }, 10: { x: 6, z: 0 }, 11: { x: 6.6, z: 1.45 }, 12: { x: 6.2, z: 2.9 } }, {}),
    camera: () => ({ cam: [-1.75, 0.2, 0.22], look: [2, 0.95, -0.02], focus: [0, 0.15, 0], fov: 56, aperture: 0.03 }),
  },
  // 2. The hero, very close. The hands hold the ball.
  hero: {
    hall: 'germany', time: 1, print: ['#1f2a5a', '#ff7a1a', '#fff0dc'], border: 18,
    light: { rim: [['#fff0d8', 0.9], ['#fff0d8', 0.6]] }, night: { key: 0.5, rim: [['#ffd9b0', 3], ['#5f9bff', 3.6]], beams: 0.6, spots: [[9, -4, 2.6], [9, 4, 2.6], [11, -3, 2.6], [11, 3, 2.6], [14, -4, 2.6], [14, 4, 2.6]] },
    state: () => scene({ 3: { x: 0, z: 0, face: -E - 0.1 }, 1: { x: 2.1, z: -1.05, face: -E }, 5: { x: 2.1, z: 0.95, face: -E } }, { owner: 3, mode: 'held', x: -0.3, y: 1 }),
    camera: () => ({ cam: [-1.75, 1.02, -0.32], look: [0, 1.32, -0.06], focus: [-0.2, 1.5, 0], fov: 50, aperture: 0.045 }),
  },
  // 3. The world is large. A flight to the next stadium.
  world: {
    hall: 'usa', mode: 'intro', time: 1, run: 0.1, print: ['#1b1c58', '#ff6a5a', '#ffe9b0'],
    light: { rim: [['#000', 0], ['#000', 0]] }, night: { key: 1, dim: 1, beams: 0, rim: [['#000', 0], ['#000', 0]] },
    state: () => scene({}, { x: 900 }),
    camera: () => ({ cam: [-92, 47, 15], look: [4, 25, 1], focus: [0, 8, 0], fov: 58, aperture: 0.1, near: 1 }),
  },
  // 4. Full speed. The camera runs along, close to the floor.
  sprint: {
    hall: 'brazil', time: 1, run: 1.2, shutter: 0.5, print: ['#0b4a5a', '#1fb488', '#fff3b0'], night: { key: 0.5, dim: 0.3, beams: 0.5, spots: [[0, -2, 3], [0, 3, 3], [5, -2, 3], [5, 3, 3], [9, -2, 3], [9, 3, 3]] },
    state: (t) => scene({ 1: { x: -8 + 7 * t, z: 0.6, anim: 'dribble' }, 8: { x: -9.7 + 7 * t, z: -2.1, face: E, anim: 'run' }, 11: { x: -10.6 + 7 * t, z: 1.75, face: E, anim: 'run' } }, { owner: 1, mode: 'held', x: -8 + 7 * t, z: 0.6, y: 1 }),
    camera: (t) => ({ cam: [-5.6 + 7 * t, 0.38, 2.75], look: [-8.35 + 7 * t, 1.12, 0.15], focus: [-8 + 7 * t, 1, 0.6], fov: 52, roll: -0.1, aperture: 0.026 }),
  },
  // 5. The pass flies through the picture. Cut on the ball: another country.
  pass: {
    hall: 'japan', time: 1, run: 0.5, shutter: 0.22, print: ['#5b1d44', '#f0668a', '#ffe9ef'], light: { dim: 0.85 }, night: { dim: 0.32, key: 0.5, beams: 0.35, spots: [[5, 1, 2.6], [9, -4, 2.6], [9, 4, 2.6], AWAY, AWAY, AWAY] },
    state: (t) => scene({ 3: { x: 4.3, z: 0.75, face: -E - 0.25, anim: 'pass', animT: Math.max(0, t - 0.86) }, 9: { x: 5.2, z: -0.75, face: -E, anim: 'block', animT: 0.4, y: 0.1 }, 6: { x: 8.6, z: 2.4, face: -E, anim: 'run' }, 10: { x: 8, z: -2, face: -E } },
      { x: 3.6 - 15 * (t - 0.86), y: 1.6 - 1.9 * (t - 0.86), z: 0.5 - 3.4 * (t - 0.86), vx: -15, vz: -3.4, mode: 'pass' }),
    camera: () => ({ cam: [0.35, 1.0, 0.1], look: [4, 1.5, 0.22], focus: [2.1, 1.4, 0.1], fov: 54, roll: 0.05, aperture: 0.022 }),
  },
  // 6. The keeper flies.
  save: {
    hall: 'norway', time: 1, run: 0.6, shutter: 0.35, print: ['#132a63', '#3f9fe0', '#eafbff'], night: { key: 0.46, dim: 0.26, beams: 0.6, rim: [['#bfe0ff', 2.8], ['#7fe0c0', 2.2]], spots: [[-13, -1, 2.4], [-11, 3, 2.4], [-6, -3, 2.4], [-6, 3, 2.4], AWAY, AWAY] },
    state: (t) => scene({ 0: { x: -18.5, z: 0.15 - 0.55 * ease(0.75, 1.02, t), y: hop(t - 0.7, 0.55), face: E, anim: 'save', animT: Math.max(0, t - 0.74), side: -1 }, 10: { x: -12.2, z: 0.9, face: -E, anim: 'jumpshot', animT: 0.62, y: 0.4 }, 3: { x: -13.4, z: 2.3, face: E, anim: 'run' }, 12: { x: -11, z: -3, face: -E, anim: 'run' } },
      { x: -18.1 + 15 * (1 - t), y: 2.3, z: -1.62 + 1.2 * (1 - t), vx: -15, mode: 'shot' }, { possession: 1, shot: { team: 1, y: 1.95, z: -1.3, t: 0.3, eta: 0.05 } }),
    camera: () => ({ cam: [-20.7, 0.62, 0.25], look: [-17.9, 1.62, -0.62], focus: [-18.5, 1.8, -0.8], fov: 64, roll: 0.05, aperture: 0.022 }),
  },
  // 7. The wall. 6:6, four seconds left. Nobody breathes.
  wall: {
    hall: 'denmark', time: 1, run: 0.6, print: ['#4a0f1c', '#e2383f', '#fff1dc'], night: { key: 0.5, dim: 0.24, beams: 0.75, rim: [['#ffd0a0', 3], ['#ff5a4a', 2.6]], spots: [[13, 0, 2.4], [16, -4, 2.4], [16, 4, 2.4], [11, -5, 2.4], [11, 6, 2.4], AWAY] },
    state: () => scene({ 3: { x: 8.6, z: -0.62 }, 8: { x: 11.7, z: -1.1 }, 9: { x: 11.5, z: -0.05 }, 11: { x: 11.5, z: 0.95 }, 12: { x: 11.7, z: 1.95 }, 7: { x: 19.2, z: 0 } }, { owner: 3, mode: 'held', x: 8.6, y: 1 }),
    camera: () => ({ cam: [6.55, 0.42, 0.2], look: [11, 1.62, -0.02], focus: [9.3, 1.2, 0], fov: 54, aperture: 0.02 }),
  },
  // 8. The jump. Everything stops.
  jump: {
    hall: 'denmark', time: 1, run: 0.6, shutter: 0.2, print: ['#4a0f1c', '#ff7a1a', '#fff1dc'], border: 16, teams: ['denmark', 'blitz'], light: { rim: [['#fff0d8', 0.9], ['#fff0d8', 0.7]] }, night: { key: 0.55, dim: 0.26, beams: 0.9, rim: [['#ffd9b0', 3.2], ['#ff5a3a', 2.8]], spots: [[-10, -1.4, 1.8], [-10, 1.6, 1.8], [-5, -3, 2.4], [-5, 3, 2.4], [1, -3, 2.4], [1, 3, 2.4]] },
    state: (t) => scene({ 10: { x: -11.7, z: 0.1, face: -E - 0.1, anim: 'jumpshot', animT: t - 0.61, y: 1.0 * ease(0.62, 0.95, t) }, 2: { x: -12.95, z: -0.72, face: E, anim: 'block', animT: 0.4, y: 0.3 }, 3: { x: -12.9, z: 0.76, face: E, anim: 'block', animT: 0.4, y: 0.22 } }, { owner: 10, mode: 'held', x: -11.7, y: 2 }, { possession: 1 }),
    camera: () => ({ cam: [-14.6, 0.62, 0.02], look: [-11.6, 2.12, 0.0], focus: [-11.8, 2.3, 0], fov: 56, roll: 0.06, aperture: 0.02 }),
  },
  // 9. Goal. Seen from behind the net.
  goal: {
    hall: 'denmark', time: 1, run: 0.6, shutter: 0.2, print: ['#4a0f1c', '#ff7a1a', '#fff1dc'], teams: ['denmark', 'blitz'], night: { key: 0.5, dim: 0.26, beams: 0.8, rim: [['#ffd9b0', 2.8], ['#ff5a3a', 2.4]], spots: [[-13, 0, 2.2], [-8, -3, 2.4], [-8, 3, 2.4], [-2, -3, 2.4], [-2, 3, 2.4], AWAY] },
    events: [[0.76, { type: 'goal', team: 1, player: 10 }]],
    state: (t) => scene({ 0: { x: -18.8, z: 0.35, y: 0.3, face: E, anim: 'save', animT: 0.3, side: -1 }, 10: { x: -13.4, z: 0.25, face: -E, anim: 'jumpshot', animT: 0.72, y: 0.35 }, 13: { x: -11, z: 2.2, face: -E, anim: 'cheer', animT: 0.9 }, 8: { x: -11.5, z: -2.6, face: -E, anim: 'cheer', animT: 0.9 } },
      { x: Math.max(-20.86, -20.2 - 12 * (t - 0.86)), y: 1.42, z: -0.55, vx: -18, mode: t > 0.93 ? 'loose' : 'shot' }, { possession: 1, shot: { team: 1, y: 1.6, z: -1, t: 0.4, eta: 0 } }),
    camera: () => ({ cam: [-23.3, 0.75, -0.75], look: [-18.5, 1.62, 0.1], focus: [-21.3, 1.4, -0.55], fov: 54, roll: -0.05, aperture: 0.014 }),
  },
  // 10. 7:6. The gesture that every child knows. Then the title.
  sixseven: {
    hall: 'denmark', time: 2.06, run: 1.6, shutter: 0.8, print: ['#1f2a5a', '#ff7a1a', '#ffe11a'], border: 18, night: { key: 0.62, dim: 0.3, beams: 0.75, rim: [['#ffd9b0', 2.8], ['#ff9a4a', 2.6]], spots: [[14, -2, 2.4], [14, 2, 2.4], [17, -5, 2.4], [17, 5, 2.4], [10, -6, 2.4], [10, 6, 2.4]] },
    events: [[0.9, { type: 'goal', team: 0, player: 3 }]],
    state: (t) => scene({ 3: { x: 12, z: 0, face: -E, anim: 'sixseven', animT: t }, 1: { x: 13.5, z: -1.2, face: -E, anim: 'cheer', animT: t + 1, y: 0.2 }, 5: { x: 13.7, z: 1.25, face: -E, anim: 'cheer', animT: t + 1 }, 6: { x: 15, z: 0.75, face: -E, anim: 'cheer', animT: t + 1, y: 0.45 }, 0: { x: 15.2, z: -0.7, face: -E, anim: 'cheer', animT: t, y: 0.35 } }, { x: 20.7, y: 0.2, z: 0.8 }, { phase: 'goal', score: [7, 6] }),
    camera: () => ({ cam: [9.0, 0.8, 0], look: [12, 1.62, 0], focus: [11.8, 1.3, 0], fov: 58, aperture: 0.024 }),
  },
};
