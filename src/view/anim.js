// Turns the animation name from the match state into joint angles.
import { B, HIP, LEG, KNEE, ANKLE } from './figure.js';
import { clamp, smooth, num } from './geo.js';

// Pose = joint angles. Arms: -x swings forward and up. "out" moves a limb away from the body.
export const J = {
  y: 0, rx: 1, ry: 2, rz: 3, tx: 4, ty: 5, tz: 6, hx: 7, hy: 8,
  aRx: 9, aRo: 10, eR: 11, aLx: 12, aLo: 13, eL: 14,
  lRx: 15, lRo: 16, kR: 17, lLx: 18, lLo: 19, kL: 20,
};
const COUNT = 21;
const PI = Math.PI;
const SHIN = KNEE - ANKLE;

export function newMotion() {
  return {
    cur: new Float32Array(COUNT), to: new Float32Array(COUNT),
    phase: 0, amp: 0, clock: 0, sinceRelease: 9, hadBall: false, anim: '', animClock: 0, dribble: 0, tail: 0, fresh: true, saveHigh: 0.5,
  };
}

const arms = (P, rx, ro, re, lx, lo, le) => { P[J.aRx] = rx; P[J.aRo] = ro; P[J.eR] = re; P[J.aLx] = lx; P[J.aLo] = lo; P[J.eL] = le; };
const legs = (P, rx, ro, rk, lx, lo, lk) => { P[J.lRx] = rx; P[J.lRo] = ro; P[J.kR] = rk; P[J.lLx] = lx; P[J.lLo] = lo; P[J.kL] = lk; };

// c: { hasBall, defending, side (direction to the figure's left = +1), speed, back, seven, sitting }
export function animate(fig, m, p, c, dt) {
  const P = m.to;
  P.fill(0);
  m.clock += dt;
  if (p.anim !== m.anim) { m.anim = p.anim; m.animClock = 0; } else m.animClock += dt;
  const t = num(p.animT, m.animClock), T = m.clock;
  if (m.hadBall && !c.hasBall) m.sinceRelease = 0; else m.sinceRelease += dt;
  m.hadBall = c.hasBall;

  // legs follow the real movement
  const v = c.speed, run = smooth(0.3, 1.6, v);
  m.amp += (run - m.amp) * Math.min(1, dt * 10);
  m.phase += dt * (3.2 + Math.min(v, 7) * 1.55) * (v > 0.25 ? (c.back ? -1 : 1) : 0);
  const s = Math.sin(m.phase), k = Math.cos(m.phase), A = m.amp, big = clamp(0.45 + v * 0.1, 0.45, 1);
  const breathe = Math.sin(T * 2.2 + p.id) * 0.03;
  legs(P,
    -0.16 * (1 - A) + (-s * 0.95 * big - 0.12) * A, 0.12 * (1 - A), 0.3 * (1 - A) + (0.25 + Math.max(0, k) * 1.35 * big) * A,
    -0.16 * (1 - A) + (s * 0.95 * big - 0.12) * A, 0.12 * (1 - A), 0.3 * (1 - A) + (0.25 + Math.max(0, -k) * 1.35 * big) * A);
  arms(P, -0.35 * (1 - A) + s * 0.95 * big * A, 0.18, -0.75 - 0.55 * A, -0.35 * (1 - A) - s * 0.95 * big * A, 0.18, -0.75 - 0.55 * A);
  P[J.y] = Math.abs(k) * 0.045 * A;
  P[J.tx] = 0.08 + 0.16 * A * (c.back ? -0.4 : 1) + breathe; P[J.ty] = s * 0.16 * A; P[J.hx] = -0.06 - 0.1 * A;
  let rate = 14;

  if (c.sitting) {
    legs(P, -1.45, 0.14, 1.45, -1.45, 0.14, 1.45);
    arms(P, -0.75, 0.05, -0.55, -0.75, 0.05, -0.55);
    P[J.tx] = 0.28; P[J.hx] = 0.05 + breathe; P[J.y] = 0;
  } else switch (p.anim) {
    case 'dribble': {
      // the hand pushes the ball down, see dribbleHeight
      const u = m.dribble, press = Math.exp(-Math.pow((u < 0.5 ? u : u - 1) * 5, 2));
      P[J.aRx] = -0.62 - press * 0.12; P[J.aRo] = 0.28; P[J.eR] = -0.5 - press * 0.45; P[J.tx] += 0.1;
      break;
    }
    case 'pass': throwArm(P, m, c, t, 0.1); rate = 26; break;
    case 'shoot': throwArm(P, m, c, t, 0.2); rate = 26;
      P[J.lLx] = -0.55; P[J.kL] = 0.35; P[J.lRx] = 0.4; P[J.kR] = 0.35; break;
    case 'jumpshot': throwArm(P, m, c, t, 0.3); rate = 24;
      if (num(p.y) > 0.08) legs(P, -0.5, 0.25, 1.55, 0.1, 0.05, 0.35);
      break;
    case 'block': {
      const l = c.side * 0.28;
      arms(P, -2.95, 0.1 - l, -0.1, -2.95, 0.1 + l, -0.1); rate = 24;
      P[J.tx] = -0.05; P[J.hx] = -0.2; P[J.tz] = -c.side * 0.18;
      if (num(p.y) > 0.08) legs(P, 0.2, 0.06, 0.5, 0.05, 0.06, 0.25);
      break;
    }
    case 'tackle': {
      const q = Math.sin(clamp(t / 0.5, 0, 1) * PI * 0.8 + 0.3);
      arms(P, -1.5, 0.12, -0.3, -1.5, 0.12, -0.3); rate = 24;
      P[J.tx] = 0.3 + q * 0.2; P[J.hx] = -0.35;
      if (A < 0.5) legs(P, 0.45, 0.1, 0.35, -0.75, 0.1, 0.65);
      break;
    }
    case 'save': {
      rate = 26;
      const high = m.saveHigh, d = c.side, q = smooth(0, 0.18, t);
      if (!d) { // straight at the keeper: star jump or both hands low
        arms(P, high > 0.35 ? -2.3 : -0.9, 0.45, -0.25, high > 0.35 ? -2.3 : -0.9, 0.45, -0.25);
        legs(P, -0.35, 0.45, 0.4, -0.35, 0.45, 0.4);
      } else if (high > 0.42) {
        P[J.rz] = -d * 0.62 * q; P[J.y] = 0.02;
        arms(P, -2.95, d < 0 ? 0.5 : -0.05, -0.05, -2.95, d > 0 ? 0.5 : -0.05, -0.05);
        legs(P, 0.1, d < 0 ? 0.1 : 0.5, d < 0 ? 0.25 : 0.7, 0.1, d > 0 ? 0.1 : 0.5, d > 0 ? 0.25 : 0.7);
      } else { // long low step with the leg and hand to the ball
        P[J.tz] = -d * 0.55 * q;
        const near = 1.2 * q, far = 0.15;
        legs(P, -0.15, d < 0 ? near : far, d < 0 ? 0.05 : 1.35, -0.15, d > 0 ? near : far, d > 0 ? 0.05 : 1.35);
        arms(P, d < 0 ? -0.25 : -1.2, d < 0 ? 0.75 : 0.5, -0.1, d > 0 ? -0.25 : -1.2, d > 0 ? 0.75 : 0.5, -0.1);
      }
      P[J.tx] = 0.1; P[J.hx] = -0.1;
      break;
    }
    case 'cheer': {
      const h = Math.sin(T * 9 + p.id * 1.7);
      arms(P, -2.75 + h * 0.25, 0.3, -0.25, -2.75 - h * 0.25, 0.3, -0.25);
      P[J.y] = Math.abs(Math.sin(T * 5.5 + p.id)) * 0.24 * (1 - A * 0.6); P[J.hx] = -0.25; P[J.tx] = -0.06;
      break;
    }
    case 'sixseven': { // palms up, the hands go up and down in turn
      const h = Math.sin(T * 8);
      arms(P, -0.62 - h * 0.34, 0.3, -1.0 - h * 0.3, -0.62 + h * 0.34, 0.3, -1.0 + h * 0.3); rate = 24;
      P[J.tx] = -0.04; P[J.tz] = h * 0.08; P[J.hx] = -0.05; P[J.hy] = h * 0.14; P[J.y] = Math.abs(h) * 0.03;
      break;
    }
    case 'sad':
      arms(P, 0.05, 0.06, -0.15, 0.05, 0.06, -0.15);
      P[J.tx] = 0.24; P[J.hx] = 0.42; P[J.hy] = Math.sin(T * 1.5) * 0.2;
      break;
    default:
      if (c.hasBall) {
        if (c.seven) { arms(P, -1.9, 0.75, -1.35, -1.25, 0.2, -0.3); P[J.ty] = -0.45; P[J.hy] = 0.4; legs(P, 0.3, 0.1, 0.15, -0.35, 0.1, 0.25); }
        else { arms(P, -0.85, -0.05, -0.95, -0.85, -0.12, -0.95); P[J.tx] += 0.06; }
      } else if (c.keeper && c.defending) {
        const w = Math.sin(T * 5) * 0.05;
        arms(P, -1.7 + w, 0.75, -0.7, -1.7 - w, 0.75, -0.7); P[J.lRo] = P[J.lLo] = 0.26 * (1 - A * 0.5); P[J.tx] = 0.12;
        P[J.kR] += 0.2 * (1 - A); P[J.kL] += 0.2 * (1 - A);
      } else if (c.defending && A < 0.75) {
        const w = Math.sin(T * 4 + p.id) * 0.06;
        arms(P, -1.65 + w, 0.6, -0.95, -1.65 - w, 0.6, -0.95); P[J.lRo] = P[J.lLo] = 0.2; P[J.tx] = 0.16;
      } else if (c.asks) { // open team-mate shows a hand
        P[J.aLx] = -2.5 + Math.sin(T * 6 + p.id) * 0.12; P[J.aLo] = 0.25; P[J.eL] = -0.25;
      }
  }

  const C = m.cur, f = m.fresh ? 1 : 1 - Math.exp(-dt * rate);
  m.fresh = false;
  for (let i = 0; i < COUNT; i++) C[i] += (P[i] - C[i]) * f;
  apply(fig.bones, C, c.sitting);
  const tail = clamp(v * 0.09, 0, 0.6) + Math.abs(s) * 0.18 * A;
  m.tail += (tail - m.tail) * Math.min(1, dt * 8);
  fig.bones[B.tail].rotation.x = m.tail;
}

// Overarm throw: cocked while the player still holds the ball, then a quick follow-through.
function throwArm(P, m, c, t, lead) {
  const go = c.hasBall ? 0 : smooth(-0.04, 0.12, Math.min(m.sinceRelease, Math.max(0, t)));
  const back = c.hasBall ? smooth(0, lead, t) : 1;
  P[J.aRx] = c.hasBall ? -0.9 - back * 1.25 : -2.15 + go * 1.55;
  P[J.aRo] = 0.6 * (1 - go) * back; P[J.eR] = -1.25 * (1 - go) - 0.15;
  P[J.aLx] = -1.35 * (1 - go) + 0.35 * go; P[J.aLo] = 0.25; P[J.eL] = -0.35;
  P[J.ty] = -0.55 * back * (1 - go) + 0.5 * go; P[J.hy] = -P[J.ty] * 0.8;
  P[J.tx] = -0.1 * back * (1 - go) + 0.34 * go;
}

function apply(b, C, sitting) {
  const dR = LEG * Math.cos(C[J.lRx]) * Math.cos(C[J.lRo]) + SHIN * Math.cos(C[J.lRx] + C[J.kR]) * Math.cos(C[J.lRo]);
  const dL = LEG * Math.cos(C[J.lLx]) * Math.cos(C[J.lLo]) + SHIN * Math.cos(C[J.lLx] + C[J.kL]) * Math.cos(C[J.lLo]);
  const down = Math.max(dR, dL) + ANKLE; // the lower foot stays on the floor
  b[B.root].position.y = (sitting ? 0.46 : Math.min(HIP, down)) + C[J.y];
  b[B.root].rotation.set(C[J.rx], C[J.ry], C[J.rz]);
  b[B.torso].rotation.set(C[J.tx], C[J.ty], C[J.tz]);
  b[B.head].rotation.set(C[J.hx], C[J.hy], 0);
  b[B.armR].rotation.set(C[J.aRx], 0, -C[J.aRo]); b[B.foreR].rotation.x = C[J.eR];
  b[B.armL].rotation.set(C[J.aLx], 0, C[J.aLo]); b[B.foreL].rotation.x = C[J.eL];
  b[B.legR].rotation.set(C[J.lRx], 0, -C[J.lRo]); b[B.shinR].rotation.x = C[J.kR];
  b[B.legL].rotation.set(C[J.lLx], 0, C[J.lLo]); b[B.shinL].rotation.x = C[J.kL];
}
