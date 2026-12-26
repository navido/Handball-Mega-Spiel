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
  shirt: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m8.500 3-6 3.300L4.300 11l2.700-1v11h10V10l2.700 1 1.800-4.700-6-3.300c-1.300 2.300-5.700 2.300-7 0z" fill="var(--shirt)" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>',
  phone: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="8" width="26" height="48" rx="5"/><path d="M29 49h6"/></svg>',
  hand: '<svg viewBox="0 0 64 72" aria-hidden="true" focusable="false"><path d="M25 9a7 7 0 0 1 14 0v19.500l13 3.300a8 8 0 0 1 6 9L55.500 55A13 13 0 0 1 43 66H34a13 13 0 0 1-9.500-4L10.300 46.300a6 6 0 0 1 8.200-8.700L25 43z" fill="#fff" stroke="#101a42" stroke-width="4" stroke-linejoin="round"/><path d="M39 29v9M47.500 31.500V40" stroke="#101a42" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg>',
};
