// How the clubs of the league career look and play. STUB: everything is generated from the colours of the club.
// The agent "Crests, kits, players" replaces the inside of this file. The form of the export stays:
//
//   lookOf(club) -> {                       // club = an entry of CLUBS in clubs.js. Always the same answer for the same club
//     short,                                // 3 capital letters, unique among the 54
//     pattern,                              // one of PATTERNS in team.js
//     crest: { shape, symbol, color, path? }, // shape of SHAPES, symbol of SYMBOLS in crest.js. path = a drawing of its own instead of the symbol
//     colors: { shirt, shorts, accent, keeper }, // '#rrggbb'
//     spare: [{ shirt, shorts, accent, keeper }], // other kits for dressPair(). At least one must differ from any other shirt
//     players: [7 x { name, nr, look: { skin, hair, hairStyle } }], // invented first names, girls and boys mixed, the first one is the keeper
//     style,                                // a key of STYLES in sim/tuning.js
//   }
//
// This file must not import clubs.js, which imports it.
const COLOUR = { green: '#1f9d55', red: '#e0313d', white: '#ffffff', black: '#2b2b33', blue: '#1478d4', yellow: '#ffd23f', navy: '#1f2a5a', purple: '#7a3fc4', orange: '#ff7a1a' };
const PATTERN = ['sides', 'sash', 'half', 'hoops', 'stripes'], SHAPE = ['shield', 'round', 'hexagon', 'banner'];
const SYMBOL = ['star', 'paw', 'flame', 'heart', 'crown', 'bolt', 'anchor'], STYLE = ['balanced', 'jump', 'wall', 'tempo', 'passes', 'sprint', 'counter', 'catch', 'early', 'keeper', 'moves', 'power'];
const SHORT = { hanau: 'HNU', hamm: 'HMM', luebeck: 'LÜB', luebbecke: 'LBB', bielefeld: 'BFD', kreuztal: 'KTL' }; // the others: first letters of the city
const NAMES = ['Lena', 'Tim', 'Aylin', 'Jakob', 'Marie', 'Deniz', 'Greta', 'Milan', 'Pia', 'Samir', 'Hanna', 'Luis', 'Elif', 'Theo', 'Frieda', 'Nils', 'Jana', 'Kofi', 'Romy', 'Anton', 'Leyla', 'Mats'];
const NUMBERS = [1, 4, 7, 9, 11, 15, 21], SKIN = ['#f3c9a5', '#8d5a3b', '#e0a679', '#f7d7bd', '#5d3a26', '#a86f48'], HAIR = ['#3a2414', '#d9a441', '#17120f', '#b5502a', '#5a3820'], CUT = ['ponytail', 'short', 'long', 'curly', 'bun'];

export function lookOf(club) {
  const n = (club.league - 1) * 18 + club.place - 1, [shirt, accent] = club.colours.map((c) => COLOUR[c]), at = (list, i) => list[i % list.length];
  const dark = [shirt, accent].find((c) => c !== COLOUR.white && c !== COLOUR.yellow), kit = (s, a) => ({ shirt: s, shorts: dark, accent: a, keeper: '#35c26b' });
  return {
    short: SHORT[club.id] || club.city.slice(0, 3).toUpperCase(), pattern: at(PATTERN, n), crest: { shape: at(SHAPE, n), symbol: at(SYMBOL, n), color: shirt === COLOUR.white ? accent : shirt },
    colors: kit(shirt, accent), spare: [kit(accent, shirt), kit('#ffffff', dark), kit('#e0313d', '#ffffff'), kit('#1f2a5a', '#ffffff'), kit('#ffd23f', '#1f2a5a')],
    players: NUMBERS.map((nr, i) => ({ name: at(NAMES, n * 5 + i), nr, look: { skin: at(SKIN, n + i), hair: at(HAIR, n + i * 2), hairStyle: at(CUT, n + i) } })),
    style: at(STYLE, n * 5),
  };
}
