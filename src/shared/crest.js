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
  // to be won on the world trip, see world.js
  anchor: 'M12 1a3.200 3.200 0 0 0-1.500 6v2h-4v2.800h4V19c-3-.5-5-2.300-5.700-5L2 17c1.500 4 5.500 6 10 6s8.500-2 10-6l-2.800-3c-.7 2.700-2.700 4.500-5.700 5v-7.200h4V9h-4V7A3.200 3.200 0 0 0 12 1zM12 3a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400z',
  boomerang: 'M3 5c6-3 14-3 18 1 1.500 5-1 12-4 17-1.500.8-3.500 0-3.500-2 2-4 2.500-8 1.500-10.500C12 9 8 8.800 4.500 9.500 2.500 9.300 1.500 6.500 3 5z',
  crane: 'M1 3.500 8.500 10 13 1.500 15.500 10 23 6.500 18 16l-6 6.500L7.500 16 1 13.500l5-1z',
  lion: 'M12.0 1.0L14.2 3.7L17.5 2.5L18.1 5.9L21.5 6.5L20.3 9.8L23.0 12.0L20.3 14.2L21.5 17.5L18.1 18.1L17.5 21.5L14.2 20.3L12.0 23.0L9.8 20.3L6.5 21.5L5.9 18.1L2.5 17.5L3.7 14.2L1.0 12.0L3.7 9.8L2.5 6.5L5.9 5.9L6.5 2.5L9.8 3.7zM12 5.2a6.8 6.8 0 1 0 0 13.6a6.8 6.8 0 1 0 0-13.6zM12 6.8a5.2 5.2 0 1 1 0 10.4a5.2 5.2 0 1 1 0-10.4zM9.0 10.8a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0-1.8 0zM13.2 10.8a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0-1.8 0zM10.4 13h3.2L12 15z',
  lotus: 'M12.0 18.6C16.0 13.9 16.0 7.8 12.0 2.5C8.0 7.8 8.0 13.9 12.0 18.6zM12.7 19.1C17.6 17.9 20.7 13.9 20.9 8.6C15.8 10.1 12.7 14.1 12.7 19.1zM11.3 19.1C11.3 14.1 8.2 10.1 3.1 8.6C3.3 13.9 6.4 17.9 11.3 19.1zM12.9 19.7C16.6 20.9 20.4 19.5 22.8 16.1C18.7 15.0 15.0 16.4 12.9 19.7zM11.1 19.7C9.0 16.4 5.3 15.0 1.2 16.1C3.6 19.5 7.4 20.9 11.1 19.7zM5 20.8h14v1.900H5z',
  volcano: 'M8.500 9h7L23 22.500H1zM10 11l-1.500 5 2-1.200L12 19l1.300-4.700 2.200 1.700L14 11zM10.1 5.4a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0zM5.9 3.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM14.6 3.2a2 2 0 1 0 4 0a2 2 0 1 0-4 0z',
  pyramid: 'M10.500 3 1 20.500h9.500zM12.500 3v17.500H23z',
  tower: 'M11 1h2l.8 8h1.700v2h-1.300l1 5h2.300v2h-1.800l1.800 5h-3.800c0-2-.7-3-1.700-3s-1.700 1-1.700 3H6.500l1.800-5H6.500v-2h2.300l1-5H8.500V9h1.700z',
  helmet: 'M5 14a7 7 0 0 1 14 0v2H5zM4.500 17.500h15V21h-15zM4 13C1 11 .5 6 2.500 2 3 6 5 7.500 7 8c-1.500 1.300-2.500 3-3 5zM20 13c3-2 3.500-7 1.500-11-.5 4-2.500 5.500-4.500 6 1.500 1.300 2.500 3 3 5z',
  cup: 'M6 2h12v2h4c0 5-2 7.500-5 8-1 1.800-2.200 2.700-3.500 3v3H17v4H7v-4h3.500v-3C9.200 14.700 8 13.800 7 12c-3-.5-5-3-5-8h4zM4.200 6c.2 1.800.8 3 1.800 3.700V6zM18 6v3.700c1-.7 1.600-1.900 1.800-3.700z',
};
const SCALE = 0.56, SHIFT = 12 - 12 * SCALE - 0.3;

// crest: { shape, symbol, color, path? }. path = a symbol of its own in the 24 x 24 box, used instead of SYMBOLS[symbol] (clubs of the league career)
export function crestSvg({ shape, symbol, color, path }, cls = '') {
  const ink = inkOn(color);
  return `<svg class="crest ${cls}" viewBox="-1 -1 26 26" aria-hidden="true" focusable="false"><path d="${SHAPES[shape]}" fill="${color}" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/>`
    + `<path transform="translate(${12 - 12 * SCALE} ${SHIFT}) scale(${SCALE})" d="${path || SYMBOLS[symbol]}" fill="${ink}" fill-rule="evenodd"/></svg>`;
}

// Draws the crest on a 2D canvas, centred at x, y.
export function drawCrest(g, { shape, symbol, color, path }, x, y, size) {
  g.save();
  g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  const outline = new Path2D(SHAPES[shape]);
  g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(outline);
  g.fillStyle = color; g.fill(outline);
  g.translate(12 - 12 * SCALE, SHIFT); g.scale(SCALE, SCALE);
  g.fillStyle = inkOn(color); g.fill(new Path2D(path || SYMBOLS[symbol]), 'evenodd');
  g.restore();
}
