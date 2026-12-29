// What makes a hit feel heavy: the short stop, the zoom, the swing of the net, the trail and the sparks.
// Only numbers, no three.js, so it can be tested. effects.js, hall.js and camera.js draw it.

export const HOLD = { save: 0.075, post: 0.07, block: 0.055, goal: 0.08 }; // seconds of the stop
export const BACK = 0.07; // seconds until the normal speed is back
const STILL = 0.04, PAUSE = 0.4; // speed during the stop, shortest time between two stops

// The short stop. It counts real seconds, so it always ends, whatever the game time does.
export function createFreeze() {
  let left = 0, rest = 0; // seconds of stop and return, and until the next stop is allowed
  return {
    hit(kind) { if (HOLD[kind] && rest <= 0) { left = HOLD[kind] + BACK; rest = left + PAUSE; } },
    update(dt) { if (dt > 0) { left = Math.max(0, left - dt); rest = Math.max(0, rest - dt); } },
    /** 0..1: factor for the game time. */
    scale() {
      if (left <= 0) return 1;
      const u = 1 - Math.min(1, left / BACK);
      return STILL + (1 - STILL) * u * u * (3 - 2 * u);
    },
  };
}

// The quick zoom: 0.03 = 3 percent larger. Never more than ZOOM_MAX, so aiming and tapping stay exact.
export const ZOOM_MAX = 0.04;
export function createZoom() {
  let pull = 0, value = 0;
  return {
    kick(v) { pull = Math.max(pull, Math.min(ZOOM_MAX, v)); },
    update(dt) {
      pull *= Math.exp(-dt * 5.5);
      value += (pull - value) * (1 - Math.exp(-dt * 32));
      if (pull < 1e-4 && value < 1e-4) pull = value = 0;
      return value;
    },
  };
}

// The net: how far a point is pushed out. d = metres to the hit point, t = seconds since the hit.
export const NET_TIME = 2.4, NET_MAX = 0.85;
export function netPush(d, t, strength) {
  if (t <= 0 || t >= NET_TIME) return 0;
  const rise = Math.min(1, t / 0.07), end = 1 - t / NET_TIME;
  const bag = rise * rise * (3 - 2 * rise) * Math.exp(-t * 2.8) * (0.76 + 0.24 * Math.cos(t * 12)) * 0.8 * Math.exp(-d * d * 1.5);
  // a wave runs outwards and becomes weaker
  const wave = Math.sin(t * 15 - d * 4.5) * Math.min(1, Math.max(0, t * 7 - d)) * Math.exp(-t * 2 - d * 0.55) * 0.17;
  return Math.max(-NET_MAX, Math.min(NET_MAX, (bag + wave) * end * strength));
}

// Trail: walks back from the ball along its old places and writes evenly spaced points. path[0..2] is the latest place.
// It works with metres, not seconds, so it looks the same at every frame rate, in slow motion and during the stop. Returns the length.
export function walkTrail(path, places, x, y, z, length, out, points) {
  let px = x, py = y, pz = z, all = 0;
  for (let i = 0; i < places; i++) {
    const k = i * 3; all += Math.hypot(path[k] - px, path[k + 1] - py, path[k + 2] - pz);
    px = path[k]; py = path[k + 1]; pz = path[k + 2];
  }
  const far = Math.min(length, all), step = far / (points - 1);
  px = x; py = y; pz = z;
  let i = 0;
  out[0] = x; out[1] = y; out[2] = z;
  for (let n = 1; n < points; n++) {
    let need = step;
    while (i < places && need > 0) {
      const k = i * 3, dx = path[k] - px, dy = path[k + 1] - py, dz = path[k + 2] - pz, d = Math.hypot(dx, dy, dz);
      if (d > need) { const q = need / d; px += dx * q; py += dy * q; pz += dz * q; need = 0; } else { need -= d; px = path[k]; py = path[k + 1]; pz = path[k + 2]; i++; }
    }
    out[n * 3] = px; out[n * 3 + 1] = py; out[n * 3 + 2] = pz;
  }
  return far;
}

// Finds the moment a player comes down after a jump. Returns 0, or how hard the landing is.
export function createLandings(count) {
  const top = new Float32Array(count), px = new Float32Array(count), pz = new Float32Array(count);
  return {
    step(i, x, y, z) {
      const near = Math.hypot(x - px[i], z - pz[i]) < 0.7; // further is a new line-up, not a jump
      px[i] = x; pz[i] = z;
      if (!near) top[i] = 0;
      if (y > 0.04) { top[i] = Math.max(top[i], y); return 0; }
      const h = top[i]; top[i] = 0;
      return h > 0.2 ? Math.min(1, h / 0.6) : 0;
    },
  };
}

// Sparks, stars and dust in a fixed pool. The newest takes the place of the oldest.
export const DUST = 0, STAR = 1, SPARK = 2, FLAME = 3;
const FLASH_GAP = 0.4; // seconds: never more than 3 flashes per second
export function createSparks(size, random = Math.random) {
  const zeros = () => new Float32Array(size);
  const x = zeros(), y = zeros(), z = zeros(), vx = zeros(), vy = zeros(), vz = zeros(), age = zeros(), life = zeros(), big = zeros(), form = zeros(), angle = zeros(), rgb = new Float32Array(size * 3);
  // what the graphics card gets, without gaps: place + size, colour + strength, form + angle
  const at = new Float32Array(size * 4), look = new Float32Array(size * 4), kind = new Float32Array(size * 2);
  let next = 0, wait = 0;
  function add(f, px, py, pz, s, seconds, c) {
    const i = next; next = (next + 1) % size;
    x[i] = px; y[i] = py; z[i] = pz; vx[i] = vy[i] = vz[i] = 0; age[i] = 0; life[i] = seconds; big[i] = s; form[i] = f; angle[i] = random() * 6.28;
    rgb[i * 3] = c.r; rgb[i * 3 + 1] = c.g; rgb[i * 3 + 2] = c.b;
    return i;
  }
  return {
    size, at, look, kind,
    /** A star with sparks at the contact point. colors: [star, sparks, sparks] */
    hit(px, py, pz, power, count, colors) {
      if (wait > 0) return false;
      wait = FLASH_GAP;
      add(STAR, px, py, pz, 0.62 * power, 0.17, colors[0]);
      for (let n = 0; n < count; n++) {
        const i = add(SPARK, px, py, pz, 0.07 + random() * 0.05, 0.28 + random() * 0.2, colors[1 + n % 2]);
        const a = (n + random() * 0.7) / count * 6.28, v = (2.6 + random() * 2.6) * power;
        vx[i] = (random() - 0.5) * 3; vy[i] = Math.sin(a) * v + 1.2; vz[i] = Math.cos(a) * v; // a ring that faces the camera, which looks along x
      }
      return true;
    },
    /** A small cloud on the floor. */
    dust(px, pz, power, count, color) {
      for (let n = 0; n < count; n++) {
        const a = (n + random()) / count * 6.28, i = add(DUST, px, 0.07, pz, (0.13 + random() * 0.09) * (0.6 + power * 0.6), 0.36 + random() * 0.2, color);
        vx[i] = Math.cos(a) * (0.7 + power); vz[i] = Math.sin(a) * (0.7 + power); vy[i] = 0.25 + random() * 0.3;
      }
    },
    /** One tongue of fire at the burning ball. */
    flame(px, py, pz, color) {
      const a = random() * 6.28, i = add(FLAME, px + Math.cos(a) * 0.08, py + 0.04 + random() * 0.08, pz + Math.sin(a) * 0.08, 0.19 + random() * 0.12, 0.26 + random() * 0.2, color);
      vx[i] = Math.cos(a) * 0.35; vz[i] = Math.sin(a) * 0.35; vy[i] = 1.3 + random();
    },
    /** Moves everything and returns how many are alive. */
    update(dt) {
      wait = Math.max(0, wait - dt);
      let m = 0;
      for (let i = 0; i < size; i++) {
        if (age[i] >= life[i]) continue;
        age[i] += dt; if (age[i] >= life[i]) continue;
        const u = age[i] / life[i], f = form[i], drag = Math.exp(-dt * (f === DUST ? 4 : 2.5));
        vx[i] *= drag; vz[i] *= drag; vy[i] = vy[i] * drag - (f === SPARK ? dt * 7 : 0);
        x[i] += vx[i] * dt; y[i] = Math.max(0.04, y[i] + vy[i] * dt); z[i] += vz[i] * dt;
        at[m * 4] = x[i]; at[m * 4 + 1] = y[i]; at[m * 4 + 2] = z[i];
        at[m * 4 + 3] = big[i] * (f === DUST ? 0.6 + 1.1 * Math.sqrt(u) : f === STAR ? 1.15 - 0.5 * (1 - u) * (1 - u) : f === FLAME ? 1.15 - u : 1 - 0.7 * u);
        look[m * 4] = rgb[i * 3]; look[m * 4 + 1] = rgb[i * 3 + 1]; look[m * 4 + 2] = rgb[i * 3 + 2];
        look[m * 4 + 3] = f === DUST ? 0.42 * (1 - u) * Math.min(1, u * 8) : 1 - u * u;
        kind[m * 2] = f; kind[m * 2 + 1] = angle[i];
        m++;
      }
      return m;
    },
  };
}
