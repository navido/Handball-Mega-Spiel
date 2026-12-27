// Noise that repeats without a visible seam. One small picture serves all surfaces; every surface reads it in several
// sizes on top of each other, so no pattern shows. Always the same numbers, no Math.random.

// period = number of cells per side
function layer(size, period, seed) {
  let r = seed;
  const cells = Float32Array.from({ length: period * period }, () => { r = (r * 16807) % 2147483647; return r / 2147483647; });
  const ease = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = x / size * period, v = y / size * period, i = Math.floor(u), k = Math.floor(v), a = ease(u - i), b = ease(v - k);
    const at = (p, q) => cells[(q % period) * period + (p % period)];
    return (at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) + (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b;
  };
}

// RGBA bytes: R = soft patches, G = fine grain, B and A = slope of the grain (128 = flat)
export function makeNoise(size = 128) {
  const soft = [4, 8, 16].map((p, i) => [layer(size, p, 101 + i), 1 / 2 ** i]), fine = [32, 64].map((p, i) => [layer(size, p, 201 + i), 1 / 2 ** i]);
  const sum = (list) => {
    const out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (const [f, w] of list) out[y * size + x] += f(x, y) * w;
    let min = Infinity, max = -Infinity;
    for (const v of out) { min = Math.min(min, v); max = Math.max(max, v); }
    return out.map((v) => (v - min) / (max - min));
  };
  const a = sum(soft), b = sum(fine), data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, right = b[y * size + (x + 1) % size], down = b[((y + 1) % size) * size + x];
    data.set([a[i] * 255, b[i] * 255, 128 + (b[i] - right) * 127, 128 + (b[i] - down) * 127], i * 4);
  }
  return data;
}
