// Where the walking fans are. No three.js here, so that a test can check that nobody walks on the court.
export const AISLES = [-8.5, 5.5, 19.5]; // x of the stairs in the two long stands
const STREET = 96, STAIRS = 12, GANG = 60;
const mod = (a, n) => ((a % n) + n) % n;
const part = (i, k) => mod(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453, 1); // a fixed number 0..1 for every fan

// Fans outside: from far away along the path into the entrance. On a roof they walk around the stadium.
export function streetFan(i, t, roof, out = {}) {
  const speed = 2.1 + part(i, 1) * 1.1;
  if (roof) {
    const dir = i % 2 ? 1 : -1, a = part(i, 2) * Math.PI * 2 + dir * t * speed / 40, c = Math.cos(a), s = Math.sin(a), k = (v) => Math.sign(v) * Math.abs(v) ** 0.25, wide = 2.5 + part(i, 3) * 4;
    out.x = k(c) * (38 + wide); out.z = k(s) * (27 + wide); out.y = 0; out.face = Math.atan2(-s * dir * 1.2, c * dir); out.size = 1.25;
    return out;
  }
  const u = mod(part(i, 2) * STREET + t * speed, STREET);
  out.x = -136 + u; out.z = (part(i, 3) - 0.5) * 9; out.y = 0; out.face = Math.PI / 2;
  out.size = 1.3 * Math.min(1, u / 4, (STREET - u) / 3); // appear far away, disappear in the door
  return out;
}

// Fans inside: behind the boards, and up and down the stairs between the seats.
// heightAt(d) = height of the step d metres behind the front edge
export function standFan(i, t, heightAt, out = {}) {
  const side = i % 2 ? 1 : -1, speed = 1.1 + part(i, 1) * 0.6, dir = part(i, 4) < 0.5 ? 1 : -1;
  out.size = 1;
  if (i % 3) { // stairs: up, a short look around, down
    const u = mod(part(i, 2) * STAIRS * 2 + t * speed * 0.6, STAIRS * 2), up = u < STAIRS, f = Math.min(1, Math.max(0, (up ? u : STAIRS * 2 - u) / (STAIRS - 3)));
    out.x = AISLES[Math.floor(i / 2) % AISLES.length] + (up ? 0.3 : -0.3); out.z = side * (15.1 + f * 6.2);
    out.y = heightAt(f * 6.2 - 0.08);
    out.face = f >= 1 ? (side > 0 ? Math.PI : 0) : (side > 0) === up ? 0 : Math.PI;
    out.walk = f > 0 && f < 1;
    return out;
  }
  const u = mod(part(i, 2) * GANG + t * speed * dir, GANG);
  out.x = -28 + u * 52 / GANG; out.z = side * 14.92; out.y = 0; out.face = dir * Math.PI / 2; out.walk = true;
  return out;
}
