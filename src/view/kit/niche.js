// niche(): builds something in both corners beside the goal, turned by 45 degrees to the middle of the court. s and r have it, see stands.js and room.js.
import { put } from './parts.js';

// fn(builder, q, sit) builds at the origin with its front to +z. q = -1 in the left corner, 1 in the right one.
// m = metres from the corner of the court, along x and along z. sit(x, y, z) = a place for a fan in the same coordinates, only in stands(s)
export function nicheOf({ pick }, seat = null) {
  return (b, fn, { m = pick(2.2, 3.3, 5), y = 0, scale = 1 } = {}) => {
    for (const q of [-1, 1]) {
      const x = 25.1 + m, z = q * (15.1 + m), turn = -Math.PI / 2 - q * Math.PI / 4, c = Math.cos(turn), s = Math.sin(turn), [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale];
      put(b, { at: [x, y, z], turn, scale }, (k) => fn(k, q, seat && ((u, v, w) => seat([x + c * u * sx + s * w * sz, y + v * sy, z + c * w * sz - s * u * sx], turn))));
    }
  };
}
