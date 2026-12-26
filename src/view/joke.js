// Decides when the boards show the "six seven" joke. It comes as a surprise and leaves again.
export const JOKE = { first: [10, 25], pause: [25, 50], show: 6.7, beat: 0.4 };

/** random() gives 0..1. update(dt) returns null while the joke is away, otherwise the picture 0 or 1. */
export function createJoke(random = Math.random) {
  const between = ([a, b]) => a + random() * (b - a);
  let wait = between(JOKE.first), shown = 0;
  return {
    update(dt) {
      if (wait > 0) {
        wait -= dt;
        if (wait > 0) return null;
        shown = 0;
      } else shown += dt;
      if (shown >= JOKE.show) { wait = between(JOKE.pause); return null; }
      return Math.floor(shown / JOKE.beat) % 2;
    },
  };
}
