// A duel has one sim. It runs on the phone that has invited, and there HOME is that child.
// The other child sees the same match in a mirror: x is turned round and the teams change places. So on both phones the own
// team is HOME and attacks +x, and view, ui, audio and input need no second version. z stays, so left and right stay too.
const flip = (id) => (id === null || id === undefined ? id : (id + 7) % 14);
const swap = ([a, b]) => [b, a];
const other = (team) => (team === 0 || team === 1 ? 1 - team : team);

// state of a duel -> what the child of AWAY sees
export function mirrorState(s) {
  const { away, ball } = s;
  const player = (p) => ({ ...p, id: flip(p.id), team: other(p.team), x: -p.x, face: p.anim === 'sixseven' ? p.face : -p.face }); // the six seven gesture is for the camera, on both sides
  return {
    ...s, score: swap(s.score), possession: other(s.possession), fire: other(s.fire), stats: swap(s.stats),
    controlled: flip(away.controlled), aim: away.aim, passOptions: away.passOptions.map((o) => ({ id: flip(o.id), open: o.open })),
    players: [...s.players.slice(7), ...s.players.slice(0, 7)].map(player),
    ball: { ...ball, x: -ball.x, vx: -ball.vx, owner: flip(ball.owner), target: flip(ball.target) },
    shot: s.shot && { ...s.shot, team: other(s.shot.team) },
    seven: s.seven && { ...s.seven, team: other(s.seven.team), shooter: flip(s.seven.shooter) },
    away: { controlled: flip(s.controlled), aim: s.aim, passOptions: s.passOptions.map((o) => ({ id: flip(o.id), open: o.open })) },
  };
}

export function mirrorEvent(ev) {
  const e = { ...ev };
  if ('team' in e) e.team = other(e.team);
  if ('player' in e) e.player = flip(e.player);
  if ('to' in e) e.to = flip(e.to);
  if (e.score) e.score = swap(e.score);
  return e;
}

const num = (v) => (Number.isFinite(v) ? v : 0);
const id = (v) => (Number.isInteger(v) && v >= 0 && v < 14 ? flip(v) : null);
// A command of the other phone -> the same command for the sim, or null. Only what is listed here gets through.
export function mirrorCommand(c) {
  switch (c?.type) {
    case 'move': return { type: 'move', x: -num(c.x), z: num(c.z) };
    case 'aim': return { type: 'aim', z: Number.isFinite(c.z) ? c.z : null, h: num(c.h) };
    case 'shoot': case 'save': return { type: c.type, z: num(c.z), h: num(c.h) };
    case 'pass': return id(c.to) === null ? null : { type: 'pass', to: id(c.to) };
    case 'defend': return { type: 'defend', target: id(c.target) };
    default: return null;
  }
}
