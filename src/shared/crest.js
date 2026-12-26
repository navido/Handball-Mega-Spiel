// Team crests: a shape with a symbol. The same path data is used for SVG (UI) and canvas (shirts, boards).
// Everything is drawn in a 24 x 24 box.
import { inkOn } from './color.js';

export const SHAPES = {
  shield: 'M12 1c3 1.800 6 2.400 10 2.500C22.500 13 19.500 19.500 12 23 4.500 19.500 1.500 13 2 3.500 6 3.400 9 2.800 12 1z',
  round: 'M1 12a11 11 0 1 0 22 0a11 11 0 1 0-22 0z',
  hexagon: 'M12 1 22 6.500v11L12 23 2 17.500v-11z',
  banner: 'M3 1h18v21.500l-9-4-9 4z',
};
const toe = (x, y) => `M${x - 2} ${y}a2 2.700 0 1 0 4 0a2 2.700 0 1 0-4 0z`;
export const SYMBOLS = {
  bolt: 'M14 1 4 14h6.500L9 23 20 9.500h-7z',
  fox: 'M2.500 2 9 6h6l6.500-4 .5 10.500L12 22.500 2 12.500zM6.500 11l1 3.200 3.500-.7zM17.500 11l-1 3.200-3.500-.7z',
  shark: 'M3 16.500C8 14 11 9 11.500 2.500c5.500 2.500 8.500 8 8.500 14zM1.500 18.500h21V22h-21z',
  paw: `M12 11.500c3 0 6 3.500 6 6.500 0 2-1.500 3-3 3-1.200 0-2-.6-3-.6s-1.800.6-3 .6c-1.500 0-3-1-3-3 0-3 3-6.500 6-6.500z${toe(4, 11)}${toe(9, 6)}${toe(15, 6)}${toe(20, 11)}`,
  star: 'M12 1.500l3.200 6.800 7.300.9-5.400 5.100 1.400 7.300L12 18l-6.500 3.600 1.400-7.300L1.500 9.200l7.300-.9z',
  crown: 'M3 20 1.500 7l6 4.500L12 3.500l4.500 8 6-4.500L21 20z',
  flame: 'M12 1c1 4.500 7.500 7 7.500 13.500A7.500 7.500 0 0 1 12 22.500a7.500 7.500 0 0 1-7.500-8c0-3 1.700-4.700 2.700-6.700.8 1.500 1.700 2.400 2.800 2.700C10.300 7 10.500 4 12 1z',
  heart: 'M12 21.500C5 16 1.500 12.500 1.500 8A5.300 5.300 0 0 1 12 6a5.300 5.300 0 0 1 10.500 2c0 4.500-3.500 8-10.500 13.500z',
};
const SCALE = 0.56, SHIFT = 12 - 12 * SCALE - 0.3;

// crest: { shape, symbol, color }
export function crestSvg({ shape, symbol, color }, cls = '') {
  const ink = inkOn(color);
  return `<svg class="crest ${cls}" viewBox="-1 -1 26 26" aria-hidden="true" focusable="false"><path d="${SHAPES[shape]}" fill="${color}" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/>`
    + `<path transform="translate(${12 - 12 * SCALE} ${SHIFT}) scale(${SCALE})" d="${SYMBOLS[symbol]}" fill="${ink}" fill-rule="evenodd"/></svg>`;
}

// Draws the crest on a 2D canvas, centred at x, y.
export function drawCrest(g, { shape, symbol, color }, x, y, size) {
  g.save();
  g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  const outline = new Path2D(SHAPES[shape]);
  g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(outline);
  g.fillStyle = color; g.fill(outline);
  g.translate(12 - 12 * SCALE, SHIFT); g.scale(SCALE, SCALE);
  g.fillStyle = inkOn(color); g.fill(new Path2D(SYMBOLS[symbol]), 'evenodd');
  g.restore();
}
