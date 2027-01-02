import { SYMBOLS } from '../shared/crest.js';

// Inline SVG symbols, 24 x 24, drawn with currentColor.
const svg = (body, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;
const line = (body) => svg(body, 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"');
const solid = (body) => svg(body, 'fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"');

export const ICONS = {
  play: solid('<path d="M7 4.5v15l12.5-7.5z"/>'),
  pause: solid('<rect x="5.5" y="4.5" width="4" height="15" rx="1"/><rect x="14.5" y="4.5" width="4" height="15" rx="1"/>'),
  again: line('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M18 2.8v4.4h-4.4"/>'),
  home: solid('<path d="M12 3.5 3 11.5h2.5V20h5v-5h3v5h5v-8.500H21z"/>'),
  sound: line('<path fill="currentColor" d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.200a8 8 0 0 1 0 11.600"/>'),
  mute: line('<path fill="currentColor" d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/><path d="m16 9.500 5 5m0-5-5 5"/>'),
  star: solid('<path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>'),
  attack: line('<path d="M12 20V5M5.500 11.500 12 5l6.500 6.500"/>'),
  defend: solid('<path d="M12 3c2.500 1.600 5 2.300 7.500 2.400C20 12.500 17.500 18 12 21 6.500 18 4 12.500 4.500 5.400 7 5.300 9.500 4.600 12 3z"/>'),
  save: solid('<path d="M7 13V6.300a1.300 1.300 0 0 1 2.600 0V4.300a1.300 1.300 0 0 1 2.700 0v1a1.300 1.300 0 0 1 2.700 0v2a1.300 1.300 0 0 1 2.600 0V15c0 3.500-2.300 6-5.600 6-2.500 0-4-1-5.200-3L3.700 13.400c-.7-1.400 1-2.600 2.100-1.500z"/>'),
  ball: line('<circle cx="12" cy="12" r="8.500"/><path d="M4 9c5 0 8.500 4 8 11.300M12.500 3.600C12 8 15 12 20.400 12.500"/>'),
  undo: line('<path d="M8.500 4 4 8.500 8.500 13"/><path d="M4.500 8.500H14a5.500 5.500 0 0 1 0 11H8"/>'),
  dice: line('<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M8.300 8.300h.01M15.700 8.300h.01M12 12h.01M8.300 15.700h.01M15.700 15.700h.01"/>'),
  check: line('<path stroke-width="3.500" d="m4.500 12.500 5 5 10-11"/>'),
  lock: solid('<path fill="none" stroke-width="2.600" d="M8 11V7.500a4 4 0 0 1 8 0V11"/><rect x="5" y="11" width="14" height="10" rx="2"/>'),
  globe: line('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-6 5-6 13 0 18M12 3c6 5 6 13 0 18"/>'),
  cup: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${SYMBOLS.cup}" fill="currentColor" fill-rule="evenodd"/></svg>`,
  podium: solid('<path d="M9 9h6v11H9zM3 13h6v7H3zM15 15h6v5h-6z"/><path stroke-width=".8" d="m12 1.500 1 2.100 2.300.3-1.700 1.600.4 2.300-2-1.100-2 1.100.4-2.300-1.700-1.600 2.300-.3z"/>'),
  run: line('<path d="M12 3v18M3 12h18M9 5.500 12 2.700l3 2.800M9 18.500l3 2.800 3-2.800M5.500 9l-2.800 3 2.800 3M18.500 9l2.800 3-2.800 3"/>'),
  pass: line('<circle cx="5.500" cy="16.500" r="2.800"/><path d="M8.500 11.500C11 7.500 15 6.500 20 9.500M20.500 4.500v5.300h-5.300"/>'),
  seven: line('<path stroke-width="3.400" d="M4 5h8L7.500 19"/><path d="M14.500 19v-6.500m0 2c0-2.300 3-2.300 3 0V19m0-4.500c0-2.300 3-2.300 3 0V19"/>'),
  whistle: solid('<path d="M9.500 8H21v4h-5.200A6.500 6.500 0 1 1 9.500 8z"/><path fill="none" stroke-width="2.200" d="M12 5V2.500M8 5 6.800 3M16 5l1.200-2"/>'),
  school: solid('<path d="M12 4 1.500 9.500 12 15l10.500-5.500z"/><path fill="none" stroke-width="2.400" d="M6 12.500v4.700c3.500 2.700 8.500 2.700 12 0v-4.700M21.500 10v5.500"/>'),
  duel: line('<rect x="2.500" y="5" width="7.500" height="14" rx="1.800"/><rect x="14" y="5" width="7.500" height="14" rx="1.800"/><path d="M6.200 16h.01M17.800 16h.01"/>'),
  table: line('<path d="M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10"/>'),
  up: solid('<path d="M12 4 4.500 12.500H9V20h6v-7.500h4.500z"/>'),
  down: solid('<path d="M12 20l7.500-8.500H15V4H9v7.500H4.500z"/>'),
  back: line('<path stroke-width="3.200" d="M14.500 5 7.500 12l7 7"/>'),
  trash: line('<path d="M4 6.500h16M9 6V3.500h6V6M6.500 6.500l1 14h9l1-14M10.300 10.500v6M13.700 10.500v6"/>'),
  fans: solid('<circle cx="12" cy="7.500" r="3"/><path d="M6.800 19.500c0-4 2-6.300 5.200-6.300s5.200 2.300 5.200 6.300z"/><path stroke="none" d="M5.300 6.300a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM18.700 6.300a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM1.200 19.500c0-4.300 1.300-6.700 4.300-7-1.600 1.700-2.300 4-2.300 7zM22.800 19.500c0-4.300-1.300-6.700-4.300-7 1.600 1.700 2.300 4 2.300 7z"/>'),
  euro: solid('<path stroke="none" d="m12 .8 1.300 2.500 2.800.4-2 2 .5 2.800-2.600-1.300-2.600 1.300.5-2.800-2-2 2.800-.4z"/><path d="M7.500 10h9c0 4-1 6.500-3.500 8v1.500h2.500V22h-7v-2.500H11V18c-2.500-1.500-3.500-4-3.500-8z"/><path fill="none" stroke-width="1.800" d="M7 11C2.500 8.500 3 16 9 16.500M17 11c4.500-2.500 4 5-2 5.500"/>'),
  cabinet: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round" d="M3.200 2.500h17.600v17H3.200zM5 19.500V22M19 19.500V22"/><path transform="translate(5.400 4.600) scale(.55)" d="${SYMBOLS.cup}" fill="currentColor" fill-rule="evenodd"/></svg>`,
  plus: line('<path stroke-width="3.400" d="M12 5v14M5 12h14"/>'),
  phone: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="8" width="26" height="48" rx="5"/><path d="M29 49h6"/></svg>',
  hand: '<svg viewBox="0 0 64 72" aria-hidden="true" focusable="false"><path d="M25 9a7 7 0 0 1 14 0v19.500l13 3.300a8 8 0 0 1 6 9L55.500 55A13 13 0 0 1 43 66H34a13 13 0 0 1-9.500-4L10.300 46.300a6 6 0 0 1 8.200-8.700L25 43z" fill="#fff" stroke="#101a42" stroke-width="4" stroke-linejoin="round"/><path d="M39 29v9M47.500 31.500V40" stroke="#101a42" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg>',
};

// Hair styles in the team editor: hair behind, face, hair in front.
const head = (behind, front) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor">${behind}</g><circle cx="12" cy="13" r="6.500" fill="#f3c9a5"/><g fill="currentColor">${front}</g></svg>`;
const fringe = '<path d="M4.800 13C4 7 8 4.500 12 4.500S20 7 19.200 13c-1-3-2.500-4.500-4.500-5-2 1.500-5 2-7.200 2-1.200.7-2 1.700-2.700 3z"/>';
export const HAIR_ICONS = {
  short: head('', fringe),
  curly: head([[5, 11], [5.5, 15], [19, 11], [18.500, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.800"/>`).join(''), [[6, 8], [9, 5.500], [12, 4.700], [15, 5.500], [18, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join('')),
  long: head('<path d="M4 12c0-5 3.500-8 8-8s8 3 8 8v10h-4.500l-3.500-3-3.500 3H4z"/>', fringe),
  ponytail: head('<path d="M16 6c5-3 8 2 7 7-.5 3-2 5-3.500 6 .5-4 0-7-3-9z"/>', fringe),
  bun: head('<circle cx="12" cy="3.500" r="3.200"/>', fringe),
};

export const symbolIcon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${SYMBOLS[k]}" fill="currentColor" fill-rule="evenodd"/></svg>`;
export const patternIcon = (k) => `<i class="pat ${k}"></i>`;
// A prize of the world trip: a crest symbol or a shirt pattern.
export const rewardIcon = (k) => (k in SYMBOLS ? symbolIcon(k) : patternIcon(k));
