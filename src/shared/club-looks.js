// How the 54 clubs of the league career look and play. Everything is made by hand, one block per club, in the order of clubs.js.
//
//   lookOf(club) -> {                       // club = an entry of CLUBS in clubs.js. Always the same answer for the same club
//     short,                                // 3 capital letters, unique among the 54
//     pattern,                              // one of PATTERNS in team.js
//     crest: { shape, symbol, color, path }, // path = our own drawing. symbol = the nearest one of SYMBOLS in crest.js, for code that does not know path
//     colors: { shirt, shorts, accent, keeper }, // '#rrggbb'
//     spare: [{ shirt, shorts, accent, keeper }], // other kits for dressPair(): the away kit of the club, then plain ones
//     players: [7 x { name, nr, look: { skin, hair, hairStyle } }], // invented first names, girls and boys mixed, the first one is the keeper
//     style,                                // a key of STYLES in sim/tuning.js
//   }
//
// A block in LOOKS:
//   short, style
//   crest: [shape, colour, symbol, path]
//   kit:   'shirt shorts accent pattern', away: 'shirt shorts accent'   // colours are names from C
//   team:  7 x 'name number look'. look = skin 1 (light) to 7 (dark), then hair colour (HAIR), then hair style (CUT)
//
// The drawings: a 24 x 24 box, one colour, fill-rule evenodd. A part inside another part is a hole, so parts never overlap by accident.
// A crest is only 24 pixels wide in a table: big shapes, no thin lines.
// This file must not import clubs.js, which imports it.
import { tooClose } from './color.js';

const C = {
  white: '#ffffff', black: '#2b2b33', purple: '#7a3fc4', orange: '#ff7a1a', yellow: '#ffd23f', gold: '#f0ae1e',
  lime: '#8fd14a', green: '#1f9d55', emerald: '#12805c', forest: '#0f5f38',
  sky: '#6cc4f2', ocean: '#0a8fb8', blue: '#1478d4', royal: '#1f45b8', navy: '#1f2a5a',
  tomato: '#ff5a3c', red: '#e0313d', cherry: '#b3202e', wine: '#7d1628',
};
const HAIR = { k: '#17120f', d: '#3a2414', b: '#5a3820', r: '#b5502a', g: '#d9a441', p: '#e8579b', u: '#3d8bfd' }; // black, dark, brown, red, gold, pink, blue
const SKIN = ['#f7d7bd', '#f3c9a5', '#e0a679', '#c68a5e', '#a86f48', '#8d5a3b', '#5d3a26'];
const CUT = { s: 'short', c: 'curly', l: 'long', t: 'ponytail', b: 'bun' };
const KEEPER = ['#35c26b', C.yellow, '#ff6fb1'];
const PLAIN = ['white navy blue', 'red white white', 'navy navy white', 'yellow navy navy']; // the last spare kits of every club

// Parts of drawings that come back: a disc or oval, a band of water, a spiral (radius 4.6 x size, starts in the middle; side = 1 or -1)
const n = (v) => Math.round(v * 100) / 100;
const o = (x, y, a, b = a) => `M${n(x - a)} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const water = (y, h = 2.6) => `M0 ${y}c2-1.700 4-1.700 6 0s4 1.700 6 0 4-1.700 6 0 4 1.700 6 0v${h}c-2 1.700-4 1.700-6 0s-4-1.700-6 0-4 1.700-6 0-4-1.700-6 0z`;
const spiral = (x, y, side, size = 1) => {
  const turn = side > 0 ? 1 : 0, back = 1 - turn, at = (to) => n(x + side * to * size), arc = (r, sweep, to) => `A${n(r * size)} ${n(r * size)} 0 0 ${sweep} ${at(to)} ${y}`;
  return `M${x} ${y}${arc(1.3, turn, 2.6)}${arc(2.6, turn, -2.6)}${arc(3.6, turn, 4.6)}${arc(4.6, turn, -4.6)}H${at(-3.4)}${arc(3.4, back, 3.4)}${arc(2.4, back, -1.4)}${arc(1.4, back, 1.4)}${arc(0.7, back, 0)}z`;
};

const LOOKS = {
  // ---------- league 1 ----------
  magdeburg: { // the two hemispheres that horses could not pull apart
    short: 'KUG', style: 'wall',
    crest: ['round', 'green', 'star', `M8.500 3.500a8.500 8.500 0 0 0 0 17zM9.400 1.500h1.800v21H9.400zM15.500 3.500a8.500 8.500 0 0 1 0 17zM12.800 1.500h1.800v21h-1.800z`],
    kit: 'green forest red half', away: 'white forest green',
    team: ['Merle 12 2gt', 'Jaron 4 1bs', 'Samira 7 4kl', 'Ole 9 1gs', 'Thea 11 2rb', 'Malik 18 6kc', 'Ronja 23 1bl'],
  },
  berlin: { // a dog
    short: 'HUN', style: 'sprint',
    crest: ['shield', 'forest', 'fox', `M6 2.500C2.500 2.500.5 6 .5 10.500c0 3 .5 6 2.500 6s2.500-3.500 2.500-6C5.500 7 5.500 4.500 7 3zM18 2.500c3.500 0 5.500 3.500 5.500 8 0 3-.5 6-2.500 6s-2.500-3.500-2.500-6C18.500 7 18.500 4.500 17 3zM8.500 2.500h7C17 5 17 8 17.300 12c.3 6-1.800 10.500-5.300 10.500S6.400 18 6.700 12C7 8 7 5 8.500 2.500z${o(9.6, 9.5, 1.2)}${o(14.4, 9.5, 1.2)}M9.300 13.500h5.400L12 17z`],
    kit: 'forest white white sides', away: 'white forest forest',
    team: ['Emre 1 3ks', 'Jule 3 1gt', 'Noel 8 6kc', 'Zeynep 10 3kl', 'Fiete 14 1rs', 'Ama 19 7kb', 'Lotte 27 2bt'],
  },
  kiel: { // steep rocks on both sides of the water
    short: 'FJÖ', style: 'tempo',
    crest: ['shield', 'black', 'anchor', `M0 16.500V8l4.500-6.500 6.300 15zM24 16.500V5.500l-4-4.500-6.800 15.500z${water(19.6)}`],
    kit: 'white black black stripes', away: 'black black white',
    team: ['Hauke 16 1gs', 'Svea 2 1gl', 'Tarek 5 4kc', 'Wiebke 9 2rt', 'Joris 13 2bs', 'Nele 17 1bb', 'Idris 24 7ks'],
  },
  flensburg: { // a traffic light: three points
    short: 'PKT', style: 'catch',
    crest: ['banner', 'royal', 'star', `M8 .5h8a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V2.500a2 2 0 0 1 2-2z${o(12, 5, 2.3)}${o(12, 10.8, 2.3)}${o(12, 16.6, 2.3)}M10.500 21.800h3V24h-3zM5 3v4L1.500 3zM5 9v4L1.500 9zM5 15v4l-3.500-4zM19 3v4l3.500-4zM19 9v4l3.500-4zM19 15v4l3.500-4z`],
    kit: 'royal white red hoops', away: 'white royal royal',
    team: ['Beeke 1 1gb', 'Momme 6 2bs', 'Ayla 7 4kl', 'Lasse 10 1gc', 'Nuria 15 5dt', 'Piet 20 1rs', 'Smilla 22 2gl'],
  },
  gummersbach: { // a rubber boot in the stream
    short: 'GUM', style: 'jump',
    crest: ['round', 'blue', 'boomerang', `M7 .5h8.500V9c0 2.500 6.500 2 6.500 6.500v1.500H7zM8.500 2.500v1.800H14V2.500z${water(19.8, 2.4)}`],
    kit: 'blue navy white dots', away: 'yellow blue blue',
    team: ['Levin 12 2bs', 'Mathilda 4 1rl', 'Can 8 3kc', 'Paulina 11 2bt', 'Joel 14 6ks', 'Yara 21 4dl', 'Henri 25 1gs'],
  },
  kassel: { // strong like Hercules
    short: 'KMT', style: 'power',
    crest: ['shield', 'red', 'flame', 'M5 1.500h5.500c1.200 0 2 1 2 2.200v2.600c0 1-.8 1.700-1.800 1.700H8.800l.7 4.500C11 9.500 14 7.800 17 8.300c4.200.7 7 4.200 7 9.200V22H8.500C4 22 1.500 20 1.500 16L3 3.500c.1-1.200.9-2 2-2z'],
    kit: 'red white white sash', away: 'white red red',
    team: ['Finja 1 1gt', 'Arda 5 3ks', 'Carlotta 9 2dl', 'Moritz 10 1bs', 'Selma 13 4kc', 'Jannis 17 2rs', 'Efua 30 7kb'],
  },
  lemgo: { // a very big lip
    short: 'LIP', style: 'early',
    crest: ['round', 'sky', 'heart', `M0 11C3.500 5 8 2.500 12 5.500 16 2.500 20.500 5 24 11 18 11 15.500 9 12 10 8.500 9 6 11 0 11zM1.500 13c4.500 0 7-1.500 10.500-1s6 1 10.500 1C20.500 19.500 16.500 22.500 12 22.500S3.500 19.500 1.500 13z`],
    kit: 'sky royal white half', away: 'royal royal sky',
    team: ['Bruno 16 2bs', 'Lia 3 1gl', 'Hamza 7 4kc', 'Antonia 8 2dt', 'Keno 12 1gs', 'Dilara 18 3kb', 'Jonte 26 1rc'],
  },
  mannheim: { // a kitty
    short: 'MIZ', style: 'moves',
    crest: ['hexagon', 'yellow', 'lion', `M3 1.500 8.500 5.500h7L21 1.500 21.500 13c0 5.500-4.500 9.500-9.500 9.500S2.500 18.500 2.500 13z${o(7.8, 11.5, 1.5, 2)}${o(16.2, 11.5, 1.5, 2)}M10 15.500h4l-2 2.500zM0 15.500l6 1v1.200l-6 .3zM24 15.500l-6 1v1.200l6 .3z`],
    kit: 'yellow royal royal sides', away: 'royal royal yellow',
    team: ['Mina 1 3kb', 'Luca 4 2ds', 'Sude 9 3kl', 'Vincent 11 1gs', 'Alicia 15 5kc', 'Kerim 19 4ks', 'Fenja 28 1rt'],
  },
  hannover: { // a boat leaves the harbour
    short: 'LOS', style: 'counter',
    crest: ['banner', 'green', 'anchor', `M12 1.500 17.500 12h-11zM0 9.800l6 3.400h12l6-3.400-4.500 8.500h-15z${water(20.6, 1.8)}`],
    kit: 'green black black sash', away: 'black black green',
    team: ['Jette 12 1gt', 'Rafi 2 5kc', 'Helene 6 2bl', 'Torben 10 1rs', 'Nisa 14 4kt', 'Lennard 17 2gs', 'Abena 21 6kb'],
  },
  nuernberg: { // a fast shoe
    short: 'FLI', style: 'sprint',
    crest: ['shield', 'navy', 'bolt', 'M7.500 4.500h5.300c.5 3.200 3 5.500 6.700 6.500 2.800.7 4.200 2 4.300 4.500H6.500c0-4 0-7.500 1-11zM6.500 17h17.300c0 2.300-1 3.500-3 3.500h-12c-1.500 0-2.300-.8-2.300-2zM1.500 5.500H6v2H1.500zM0 9.700h5.200v2H0zM1.500 14H5v2H1.500z'],
    kit: 'navy red red zigzag', away: 'red navy navy',
    team: ['Valentin 1 2bs', 'Kiara 5 5kl', 'Xaver 7 1gs', 'Rosalie 9 1rt', 'Ilyas 16 4kc', 'Magda 20 2gb', 'Tayo 33 7ks'],
  },
  stuttgart: { // a hot bowl of noodles
    short: 'SPÄ', style: 'passes',
    crest: ['round', 'white', 'cup', `M1 14.500h22c0 5-3.200 8-7 9H8c-3.800-1-7-4-7-9zM1.800 13.300C2.500 8.500 6.500 5.500 12 5.500s9.500 3 10.200 7.800zM5 11.500c1.500.8 3-.2 3-1.700s1-2 2-1.500l.6-1.400C8.500 6 6.500 7.300 6.500 9.300c0 .8-.5 1.100-1 .8zM10.500 12c2 .8 3.800-.5 3.800-2.200 0-1 .7-1.300 1.500-.9l.7-1.400c-2-.9-3.700.5-3.700 2.200 0 .9-.8 1.300-1.700.9zM16.500 12.300c1.800.5 3.200-.7 3-2.300l-1.500.2c.1.600-.4.900-1.100.7zM7 0h1.800c0 1.800 1 2.200 0 4.300H7C8 2.500 7 2 7 0zM11.200 0H13c0 1.800 1 2.200 0 4.300h-1.800c1-1.800 0-2.300 0-4.300zM15.400 0h1.800c0 1.800 1 2.200 0 4.300h-1.800c1-1.800 0-2.300 0-4.300z`],
    kit: 'white blue blue hoops', away: 'blue blue white',
    team: ['Klara 16 1bt', 'Mert 3 3ks', 'Frida 8 1gl', 'Julius 10 2rs', 'Lamia 11 5kb', 'Silas 22 1bc', 'Hilal 24 4kl'],
  },
  eisenach: { // a gnome who cannot see under the hat
    short: 'WIC', style: 'moves',
    crest: ['shield', 'yellow', 'helmet', `M13.500 0C17 2.500 20 6.500 21 11.500H3C4.500 6.500 9 2 13.500 0z${o(12, 14, 2.200)}M4 12.700h4.500a3.700 3.700 0 0 0 7 0H20c.3 3-1 5.300-3 6.500l-1.700-.7L14 20.500 12 19.500 10 20.500l-1.300-2-1.700.7c-2-1.200-3.300-3.500-3-6.500zM10.800 21.500V24H4.500c0-1.700 1.200-2.500 3-2.500zM13.200 21.500V24h6.300c0-1.700-1.200-2.500-3-2.500z`],
    kit: 'blue yellow yellow checks', away: 'yellow blue blue',
    team: ['Matteo 12 3ds', 'Hedda 4 1gb', 'Jamil 7 6kc', 'Linnea 13 1rl', 'Konrad 15 2bs', 'Esra 18 3kt', 'Fabian 29 1gs'],
  },
  hamburg: { // the warm pastry with two spirals
    short: 'BRÖ', style: 'balanced',
    crest: ['hexagon', 'royal', 'heart', `M6.500 7.500C2.500 7.500 0 10.500 0 15s2.500 7.500 6.500 7.500c2.500 0 3.500-.7 5.500-.7s3 .7 5.500.7c4 0 6.500-3 6.500-7.500s-2.500-7.500-6.500-7.500c-2.300 0-3.500 1-4.600 2.200v7.800h-1.800V9.700C10 8.500 8.800 7.500 6.500 7.500z${spiral(5.700, 15, 1, 0.9)}${spiral(18.300, 15, -1, 0.9)}M6.500 0h2c0 2.200 1.100 2.800 0 5.500h-2c1.100-2.300 0-3.300 0-5.500zM11 0h2c0 2.200 1.100 2.800 0 5.500h-2c1.100-2.300 0-3.300 0-5.500zM15.500 0h2c0 2.200 1.100 2.800 0 5.500h-2c1.100-2.300 0-3.300 0-5.500z`],
    kit: 'royal royal red sides', away: 'red royal royal',
    team: ['Enno 1 1gs', 'Mariam 6 5kl', 'Jesper 8 2bc', 'Lilly 9 1gt', 'Yusuf 14 3ks', 'Greta 19 1rb', 'Kwame 23 7ks'],
  },
  goeppingen: { // the same child twice
    short: 'GÖP', style: 'passes',
    crest: ['round', 'emerald', 'star', `${o(6, 7, 5)}${o(4.2, 6.2, 1)}${o(7.8, 6.2, 1)}M3.500 8.700h5a2.500 2 0 0 1-5 0z${o(18, 7, 5)}${o(16.2, 6.2, 1)}${o(19.8, 6.2, 1)}M15.500 8.700h5a2.500 2 0 0 1-5 0zM.7 22c0-6 2-9 5.300-9s5.300 3 5.300 9zM12.700 22c0-6 2-9 5.300-9s5.300 3 5.300 9z`],
    kit: 'emerald white white stripes', away: 'white emerald emerald',
    team: ['Luzia 12 2bt', 'Luis 2 2bs', 'Ela 5 4kl', 'Eren 7 4ks', 'Tilly 11 1rc', 'Till 17 1rc', 'Naima 20 6kb'],
  },
  wetzlar: { // the lens of a camera
    short: 'LIN', style: 'keeper',
    crest: ['banner', 'forest', 'star', `M2 6h4l2-3.500h8L18 6h4a2 2 0 0 1 2 2v11.500a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z${o(12, 13.300, 6)}${o(12, 13.300, 4.200)}${o(12, 13.300, 1.800)}${o(20.500, 9.300, 1.100)}`],
    kit: 'green white white dots', away: 'white green green',
    team: ['Adam 1 3ks', 'Josefine 3 1gl', 'Bela 9 2bc', 'Ceyda 10 3kt', 'Hannes 13 1gs', 'Imani 16 7kc', 'Lovis 25 2rs'],
  },
  wuppertal: { // a sheep hangs on the rail
    short: 'MÄH', style: 'jump',
    crest: ['hexagon', 'blue', 'paw', `M3 0h18v2.300H3zM12.500 3.100h2.200v2.400h-2.200zM9 19.500A3.600 3.600 0 0 1 5.500 17c3.500-.5 4.300-3 3.800-5.500-.3-1.500-1.200-2.500-2.300-3a3.700 3.700 0 0 1 5-1.300 3.700 3.700 0 0 1 5.800.3 3.600 3.600 0 0 1 4.500 4.200 3.500 3.500 0 0 1-1.300 6 3.400 3.400 0 0 1-3 1.800zM4.500 9.500c2 0 3.500 1.300 3.500 3.300s-1.500 3.400-3.500 3.400S1 14.800 1 12.800s1.500-3.300 3.500-3.300zM8.700 20.400h2.100V24H8.700zM12 20.400h2.100V24H12zM15.300 20.400h2.100V24h-2.100z${o(3.600, 12.300, 0.8)}`],
    kit: 'ocean white white sides', away: 'white ocean ocean',
    team: ['Wanda 16 1gc', 'Burak 4 3ks', 'Elina 6 2bl', 'Oskar 8 1rs', 'Divya 12 5kt', 'Timo 15 2gs', 'Fatou 31 7kb'],
  },
  bietigheim: { // a hedgehog
    short: 'IGL', style: 'wall',
    crest: ['round', 'royal', 'volcano', `M1.500 19.500 0 15.500l2.700-.7L1 10.700l3.300.3L4 6.500l3.500 1.800L8.700 4l2.800 3L14 3.500l1.300 4L18.500 6l-.2 3.500L15.500 19.500zM19.300 10.300C21 11.500 21.500 14 24 16.800c0 1.800-1 2.700-2.800 2.700h-4.400zM4.500 20.500H9v2H4.500zM15 20.500h4.500v2H15z${o(20, 14.800, 0.9)}`],
    kit: 'royal white white zigzag', away: 'white royal royal',
    team: ['Nick 12 1bs', 'Alma 5 2gb', 'Devin 7 5kc', 'Maren 10 1rl', 'Sinan 14 3ks', 'Pauline 18 1bt', 'Jaro 22 2gs'],
  },
  balingen: { // the moon sleeps
    short: 'ALB', style: 'counter',
    crest: ['round', 'wine', 'flame', 'M11.500 1.500A10.800 10.800 0 1 0 22.500 16.500 9.700 9.700 0 0 1 11.500 1.500zM14.500 2h8v2.200L18 9h4.500v2.300h-8V9l4.500-4.700h-4.500z'],
    kit: 'cherry black black half', away: 'black black red',
    team: ['Annika 1 1gt', 'Ruben 2 2dc', 'Lejla 8 2bl', 'Jonah 11 6ks', 'Carla 13 1rb', 'Umut 19 3ks', 'Mira 27 4kl'],
  },

  // ---------- league 2 ----------
  leipzig: { // a lark sings
    short: 'LER', style: 'tempo',
    crest: ['shield', 'green', 'crane', `M7 6.500C7.500 4 9.500 3 11 3l3.500-2.500-.5 4C15.500 7.500 19 9.500 24 9.500 22.500 16 18 20 12.500 20 8 20 5 17 5.300 12.500 5.500 10 6.800 8.500 7 6.500zM6 5.500 1 3l4.800 4.500zM6.200 8.500.8 10l4.700 1zM10 20h2v4h-2zM14 20h2v4h-2zM11 11.500c3 1 5.500 1.200 8.500.8-2 3.700-8 4.200-8.500-.8z${o(10, 6.500, 1)}`],
    kit: 'lime forest white sides', away: 'white green green',
    team: ['Ferdinand 12 1gs', 'Mai 3 3kl', 'Karl 6 2bs', 'Leni 9 1gt', 'Omari 10 7kc', 'Tabea 17 2rb', 'Minh 21 3ks'],
  },
  dresden: { // a biscuit with almonds
    short: 'ELB', style: 'passes',
    crest: ['round', 'yellow', 'star', 'M12 1a11 11 0 1 0 11 11c-2.500.5-4.500-1-4.300-3.500-2.700.3-4.500-1.500-4-4C12.500 4 12 2.500 12 1zM5.500 8.500c1.500-2 4-2.300 5.500-1-1.300 2.300-3.800 2.700-5.500 1zM5 14c2-.8 4.200.3 4.700 2.500-2.200.8-4.400-.2-4.700-2.500zM12.500 11.500c2-.7 4 .2 4.700 2.300-2.200.8-4.200-.1-4.700-2.300zM12.500 19.500c.2-2.200 2-3.600 4.200-3.300-.1 2.300-2 3.800-4.200 3.300z'],
    kit: 'navy navy yellow sash', away: 'yellow navy navy',
    team: ['Elsa 1 1gb', 'Bao 4 3ks', 'Ottilie 7 1rl', 'Gustav 8 2bc', 'Rania 13 4kl', 'Emil 15 1gs', 'Zoe 20 6kt'],
  },
  luebeck: { // a gull over the sea
    short: 'MÖW', style: 'catch',
    crest: ['banner', 'red', 'crane', `M0 13.500l4-2.800C5 9 7 8.500 9 9.200 10.500 4.500 15 1 23 0c-.5 5.500-2.500 9-5.500 11.500 2.500 1 4.500 1.300 6.500 1.200-2 2.800-5 3.800-8 3.300-3.500 2.500-9 2-11.500-2zM7.500 7.500C7.500 4.500 5.500 1.500 1 .5c0 4 2 6.500 6.500 7zM12.500 9.500C14 6.500 16.500 4.500 20 3.500c-1 3-3 5-7.500 6z${o(6.300, 11.500, 0.9)}${water(20.500, 2)}`],
    kit: 'red white white hoops', away: 'white red red',
    team: ['Malte 16 1gs', 'Ebru 5 3kl', 'Klaas 9 2rs', 'Amelie 11 1bt', 'Noah 14 6kc', 'Insa 18 1gl', 'Ivo 24 2ds'],
  },
  potsdam: { // a sparrow with a crown
    short: 'SPA', style: 'tempo',
    crest: ['shield', 'cherry', 'crown', `M0 13.500l4.500-3C5.500 8.200 8 6.800 11 6.800c4.500 0 6.700 2.700 8.200 5.200L24 9l-1 6.500C22 20.500 17.500 23.500 12 23.500c-4.500 0-7.500-3-7.700-8zM6 5.800 5 .5l3.200 2L11 0l2.800 2.500 3.200-2-1 5.300zM11.500 14c2.500 1 5 1 7.500.3-1.500 4-7 4.500-7.500-.3z${o(8.700, 11.700, 1.200)}`],
    kit: 'cherry white white dots', away: 'white cherry cherry',
    team: ['Charlotte 12 1bl', 'Ali 2 4ks', 'Romy 7 1gt', 'Anton 10 2bs', 'Thandi 14 7kb', 'Mika 16 1gc', 'Derya 23 3kl'],
  },
  minden: { // somebody says thank you from the heart
    short: 'DAN', style: 'balanced',
    crest: ['banner', 'emerald', 'heart', 'M3 1h18a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-8l-6 5.500V18H3a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3zM12 16c4.500-3.500 6.300-5.500 6.300-8.200A3.300 3.300 0 0 0 12 6.200a3.300 3.300 0 0 0-6.300 1.600C5.700 10.500 7.500 12.500 12 16z'],
    kit: 'green white white half', away: 'white green green',
    team: ['Justus 1 2bs', 'Lara 4 1gl', 'Cem 8 3kc', 'Friederik 9 1gs', 'Nala 11 6kb', 'Peer 15 2rs', 'Ida 19 1bt'],
  },
  hamm: { // a hammer hits
    short: 'HAM', style: 'power',
    crest: ['round', 'red', 'bolt', `M5.500 1h11.300c3 0 5 1.500 6.200 4.500-2-.8-4-.8-6.200-.3V9H5.500zM8.700 10h4.600L14 24H8zM0 2.500l3.700 1v1.500L0 6zM3.800 11.500 5.500 10l.8 1.300-5 4zM1 9.500v-1.700l3.500-.3v1.500z`],
    kit: 'red red white checks', away: 'white red red',
    team: ['Hatice 12 3kl', 'Luk 3 1gs', 'Johanna 7 2bt', 'Dominik 10 2rs', 'Aisha 13 6kc', 'Bastian 17 1bs', 'Mathea 22 1gb'],
  },
  coburg: { // a fortress with a party hat
    short: 'FES', style: 'keeper',
    crest: ['shield', 'black', 'tower', `M12 0l4.300 8H7.700zM3 24V9.500h3.700V12h3.100V9.500h4.400V12h3.100V9.500H21V24h-5.500v-3.500a3.500 3.500 0 0 0-7 0V24z${o(3, 5, 1.500)}${o(21, 5, 1.500)}${o(6.500, 1.700, 1.300)}${o(17.500, 1.700, 1.300)}`],
    kit: 'yellow black black checks', away: 'black black yellow',
    team: ['Korbinian 1 1bs', 'Melek 6 3kt', 'Jakob 8 2gs', 'Veronika 9 1rl', 'Sami 14 5kc', 'Lene 20 2gb', 'Tobi 26 1bs'],
  },
  nordhorn: { // a rhino
    short: 'NAS', style: 'power',
    crest: ['hexagon', 'red', 'shark', `M1 3c.3 3.500 1.300 5.500 3.300 6.700L5.200 7l1.400 2.300c1-1 1.800-1.400 2.700-1.600L9.500 4.500l2.300 2.600C14.500 5.700 19 6 21.500 8.500c2 2 2.500 5 2.300 7.500v6H19.500v-4c-2.300.7-4.700.7-7 .2V22H8.200v-4.500c-2 .5-4.200.6-6 0C.5 16.800 0 14.500.6 12.500.9 11.500.7 10.500.4 9 0 7 .2 5 1 3z${o(6, 12.300, 1.100)}`],
    kit: 'tomato white white sides', away: 'white tomato red',
    team: ['Gerrit 16 1gs', 'Femke 2 1gt', 'Davud 5 4ks', 'Marlene 7 2bl', 'Tjark 11 1rc', 'Binta 15 7kb', 'Lars 28 2bs'],
  },
  essen: { // enjoy your meal
    short: 'MMM', style: 'early',
    crest: ['round', 'black', 'cup', `M0 2h1.100v5h.9V2h1.200v5h.9V2h1.100v6.700c0 1-.5 1.700-1.300 2.100V22H1.300V10.800C.5 10.400 0 9.700 0 8.700z${o(12, 12, 6.200)}${o(12, 12, 4.300)}${o(12, 12, 3.100)}M19.500 22V2C23 3 24 7 24 13h-2v9z`],
    kit: 'black black red half', away: 'red black black',
    team: ['Nils 12 1gs', 'Beyza 4 3kl', 'Maxim 9 2bs', 'Leonie 10 1rt', 'Jerome 13 6kc', 'Hannah 18 2gb', 'Kaan 21 3ks'],
  },
  hagen: { // two rose hips
    short: 'HAG', style: 'early',
    crest: ['shield', 'forest', 'flame', `M6 7.500c3.300 0 5.500 3 5.500 6.500 0 2.500-1.200 4.500-2.700 5.500l1.700 3.300-2.700-.6L6 24l-1.800-1.800-2.700.6 1.700-3.300C1.700 18.500.5 16.500.5 14 .5 10.500 2.700 7.500 6 7.500zM18 7.500c3.300 0 5.500 3 5.500 6.500 0 2.500-1.200 4.500-2.700 5.500l1.700 3.300-2.700-.6L18 24l-1.800-1.800-2.700.6 1.700-3.300c-1.500-1-2.700-3-2.700-5.500 0-3.500 2.200-6.500 5.500-6.500zM5 6.700C5.300 3.700 7.500 2 11 2V0h2v2c3.500 0 5.700 1.700 6 4.700h-2C16.700 5 15 4 12 4S7.300 5 7 6.700zM14.500 1.500C17 0 20.500 0 23.500 2c-2.500 2-6.500 2-9-.5zM9.500 1.500C7 0 3.500 0 .5 2c2.500 2 6.500 2 9-.5zM3.700 18.700h4.600v1.100H3.700zM15.700 18.700h4.600v1.100h-4.600z`],
    kit: 'emerald yellow yellow stripes', away: 'yellow emerald emerald',
    team: ['Aylin 1 3kt', 'Phil 7 1bs', 'Jolina 8 2gl', 'Rayan 10 4kc', 'Mara 12 1rb', 'Simon 16 1gs', 'Adjoa 24 7kc'],
  },
  ludwigshafen: { // an owl
    short: 'KÄU', style: 'keeper',
    crest: ['shield', 'wine', 'fox', `M3 1l5.500 2.800h7L21 1v13.500c0 5.500-4 9-9 9s-9-3.500-9-9z${o(7.800, 9.500, 3.500)}${o(7.800, 9.500, 1.700)}${o(16.200, 9.500, 3.500)}${o(16.200, 9.500, 1.700)}M10.500 13.500h3L12 16.800zM8 18h8l-4 3z`],
    kit: 'red wine white stripes', away: 'white red red',
    team: ['Lukas 12 2bs', 'Azra 3 2dl', 'Tom 6 1gs', 'Philippa 9 1rt', 'Salim 11 5ks', 'Nora 14 1gb', 'Gabriel 19 6kc'],
  },
  luebbecke: { // a mouse
    short: 'MÄU', style: 'tempo',
    crest: ['round', 'cherry', 'paw', `M0 18c1.500-4.500 4.500-6.300 7.700-6.600A4.700 4.700 0 1 1 15 11.800c4 1.200 5.500 4.500 5.500 8.700H2.500C1 20.500 0 19.500 0 18z${o(11.500, 8.300, 2.500)}${o(5.200, 15.800, 1.200)}M21.500 20.500v-2.300c.9-.8.6-2.200.1-3.900-.8-2.700-.1-5.600 2.400-6v2.500c-.6.300-.6 1.300-.2 2.700.3 1 .2 5.500-2.300 7z`],
    kit: 'red black black dots', away: 'black black red',
    team: ['Stine 1 1gl', 'Mirko 5 2ds', 'Ella 8 1bt', 'Okan 10 3kc', 'Wilma 15 2rb', 'Leander 17 1gs', 'Safiya 22 6kl'],
  },
  dormagen: { // a dwarf
    short: 'ZWE', style: 'wall',
    crest: ['banner', 'red', 'helmet', `M3.500 8.500C4 3.500 9 0 18.500 0c-1.500 2-.5 3.500.5 5 .7 1.200 1.300 2.300 1.500 3.500zM2 9.700h20C23.500 18 18.500 24 12 24S.5 18 2 9.700zM6 9.700v5c1.500 0 2.800.8 3.500 2.300h5c.7-1.500 2-2.300 3.500-2.300v-5z${o(8.500, 12, 1.200)}${o(15.500, 12, 1.200)}${o(12, 14.300, 2)}M9 19h6a3 2.200 0 0 1-6 0z`],
    kit: 'cherry white white hoops', away: 'white cherry cherry',
    team: ['Willem 12 1rs', 'Sena 4 3kt', 'Ben 7 2bs', 'Clara 9 1gl', 'Dario 13 3dc', 'Mathis 18 1gs', 'Nia 25 7kb'],
  },
  huettenberg: { // a piece of cheese with a door
    short: 'KÄS', style: 'moves',
    crest: ['shield', 'sky', 'pyramid', `M0 9.800 15.500 2c4.500.8 8 3.800 8.500 7.800zM0 11h24v11.500H16.500v-5a2.500 2.500 0 0 0-5 0v5H0z${o(4.500, 14.500, 1.900)}${o(8.500, 19, 1.500)}${o(20, 15, 1.800)}${o(15, 6.500, 1.500)}`],
    kit: 'blue white white checks', away: 'white blue blue',
    team: ['Nelly 16 1gb', 'Batu 2 3ks', 'Lisann 6 1bt', 'Elias 8 2bs', 'Soraya 11 4kl', 'Jost 14 1gc', 'Ayo 20 7ks'],
  },
  aschaffenburg: { // a giant looks over the wall
    short: 'RIE', style: 'wall',
    crest: ['banner', 'navy', 'tower', `M4 11.700V6L5.500 1.500 8 3.500 10 .3l2 2.700 2-2.700 2 3.200 2.500-2L20 6v5.700z${o(8.700, 8, 2.200)}${o(8.700, 8.500, 1)}${o(15.300, 8, 2.200)}${o(15.300, 8.500, 1)}M0 11.700V9.500a1.500 1.500 0 0 1 3 0v2.200zM21 11.700V9.500a1.500 1.500 0 0 1 3 0v2.200zM0 12.800h7.400v4.900H0zM8.600 12.800h6.800v4.900H8.600zM16.600 12.800H24v4.900h-7.400zM0 18.900h3.500v4.900H0zM4.700 18.900h6.700v4.900H4.700zM12.600 18.900h6.700v4.900h-6.700zM20.500 18.900H24v4.900h-3.500z`],
    kit: 'navy white sky hoops', away: 'sky navy navy',
    team: ['Kilian 1 1bs', 'Irem 7 3kl', 'Vitus 9 2gs', 'Sophie 10 1gt', 'Amadou 12 7kc', 'Magdalena 15 2rb', 'Nico 23 3ds'],
  },
  kreuztal: { // a suitcase with a plane on it
    short: 'FER', style: 'counter',
    crest: ['hexagon', 'cherry', 'boomerang', 'M2.500 6h19A2.500 2.500 0 0 1 24 8.500v12a2.500 2.500 0 0 1-2.500 2.500h-19A2.500 2.500 0 0 1 0 20.500v-12A2.500 2.500 0 0 1 2.500 6zM7 5V3a2.500 2.500 0 0 1 2.500-2.500h5A2.500 2.500 0 0 1 17 3v2h-2.300V2.800H9.300V5zM12 7.500c1 0 1.500 1.200 1.500 2.300v1.700l6 3.500v2.200l-6-1.900v2.700l1.800 1.400v1.400L12 20l-3.300.8v-1.400l1.800-1.400v-2.700l-6 1.900V15l6-3.500V9.800c0-1.100.5-2.300 1.500-2.300z'],
    kit: 'red red white zigzag', away: 'white red red',
    team: ['Annabel 12 1gl', 'Samuel 3 6ks', 'Lotta 5 1rt', 'Jonathan 8 2bs', 'Meryem 10 4kl', 'Erik 17 1gs', 'Chiara 21 3db'],
  },
  emsdetten: { // a duck
    short: 'ENT', style: 'passes',
    crest: ['round', 'yellow', 'crane', `M8 .5c3.500 0 5.700 2.500 5.700 5.700 0 1.600-.6 2.500-.6 3.600 2.900.5 7-.3 9.900-3.800 1.300 5.500.5 12.300-7 12.500H9c-4 0-6.300-2.700-6.300-5.700 0-2 1-3.500 2.300-4.600L0 7.800V5.500l2.500-.8C3 2.300 5 .5 8 .5z${o(7.300, 5, 1.200)}M10.500 12.500c3 .8 6 .6 8.700-.6-.7 4.300-7.200 5.300-8.700.6z${water(21, 1.6)}`],
    kit: 'blue blue yellow sides', away: 'yellow blue blue',
    team: ['Hinnerk 1 1gs', 'Leyla 4 3kl', 'Jan 7 2bs', 'Marit 9 1gb', 'Tuan 11 3ks', 'Karla 16 1rc', 'Musa 27 6ks'],
  },
  dessau: { // a beaver with a propeller on the head
    short: 'BIB', style: 'sprint',
    crest: ['shield', 'red', 'lion', `${o(6.500, 1.500, 4.700, 1.500)}${o(17.500, 1.500, 4.700, 1.500)}M11.200 1h1.600v3h-1.600zM5.800 7C7.300 5.300 9.500 4.500 12 4.500s4.700.8 6.200 2.500a2.500 2.500 0 1 1 2.300 3.800c1.800 2 2.500 4 2.500 6 0 4.700-4.500 7.200-11 7.200S1 21.500 1 16.800c0-2 .7-4 2.500-6A2.500 2.500 0 1 1 5.800 7z${o(8, 9.700, 1.300)}${o(16, 9.700, 1.300)}${o(12, 12.700, 2.800, 1.800)}M5.500 16.500h2.700v5h3.300v-5h1v5h3.300v-5h2.700C18.500 20.500 16 22.600 12 22.600S5.500 20.500 5.500 16.500z`],
    kit: 'red royal royal sash', away: 'royal royal red',
    team: ['Tilda 12 2gt', 'Arne 2 1rs', 'Linh 6 3kl', 'Oscar 8 2bc', 'Amira 13 4kb', 'Ludwig 18 1gs', 'Joana 30 5kc'],
  },

  // ---------- league 3 ----------
  rostock: { // a crab
    short: 'KRA', style: 'catch',
    crest: ['round', 'blue', 'shark', `M12 10.500c5 0 7.500 2.500 7.500 5.500s-3 6-7.500 6-7.500-3-7.500-6 2.500-5.500 7.500-5.500z${o(9.300, 14.500, 1.200)}${o(14.700, 14.500, 1.200)}M4.500.5 4.700 4.500 8.200 3a4.200 4.200 0 1 1-3.700-2.500zM19.500.5l-.2 4L15.800 3a4.200 4.200 0 1 0 3.700-2.500zM2.500 10.500h2l1.300 1.800-1.500 1.500zM21.500 10.500h-2l-1.300 1.800 1.500 1.500zM3.500 16.500v2L0 20v-2.500zM20.500 16.500v2L24 20v-2.500zM4.500 20l1.500 1.700L2.500 24H1zM19.500 20 18 21.700l3.500 2.300H23z`],
    kit: 'blue yellow yellow hoops', away: 'yellow blue blue',
    team: ['Bosse 16 1gs', 'Mila 3 1bl', 'Ismail 7 4ks', 'Tomke 9 1gt', 'Rico 12 2ds', 'Aminata 15 7kb', 'Frieder 22 2rc'],
  },
  aue: { // ouch: two plasters
    short: 'AUA', style: 'early',
    crest: ['hexagon', 'purple', 'heart', `M2.500 7.500a3.540 3.540 0 0 1 5-5l14 14a3.540 3.540 0 0 1-5 5zM16.500 2.500a3.540 3.540 0 0 1 5 5l-3.700 3.700-5-5zM7.500 21.500a3.540 3.540 0 0 1-5-5l3.700-3.700 5 5z${o(12, 9.700, 1)}${o(9.700, 12, 1)}${o(14.300, 12, 1)}${o(12, 14.300, 1)}`],
    kit: 'purple white white half', away: 'white purple purple',
    team: ['Nadja 1 1bt', 'Falk 5 1gs', 'Hira 8 4kl', 'Lorenz 10 2rs', 'Emilia 14 1gb', 'Jason 19 6kc', 'Pia 23 2bl'],
  },
  stralsund: { // a lighthouse with two beams
    short: 'STR', style: 'power',
    crest: ['shield', 'ocean', 'tower', 'M12 0l4 3.500H8zM9 4.500h6v3.700H9zM8.700 9.200h6.600l.5 3.500H8.200zM7.900 14.200h8.200l.5 3.600H7.400zM7.100 19.300h9.800l.7 4.700H6.400zM7.800 5.200V7.500L0 11V1.500zM16.200 5.200V7.500L24 11V1.500z'],
    kit: 'sky blue white stripes', away: 'blue blue white',
    team: ['Jorid 12 1gt', 'Malek 4 5kc', 'Undine 6 1rl', 'Steffen 9 2bs', 'Yagmur 11 3kl', 'Tamme 17 1gs', 'Esther 20 7kb'],
  },
  braunschweig: { // a joker with two bells
    short: 'EUL', style: 'moves',
    crest: ['banner', 'yellow', 'crown', `M6 11.500c0-2.300-.5-3.300-1.400-3.300S3.500 9.200 3.500 10.500H1.300C.5 5 3.500 1 7 1c2.700 0 4 2.300 5 5 1-2.700 2.300-5 5-5 3.500 0 6.500 4 5.700 9.500h-2.200c0-1.300-.2-2.300-1.100-2.300S18 9.200 18 11.500z${o(2.300, 13.500, 2.100)}${o(21.700, 13.500, 2.100)}M6 12.800h12V17c0 4-2.500 7-6 7s-6-3-6-7z${o(9.500, 15.500, 1.100)}${o(14.500, 15.500, 1.100)}M8.300 18.500h7.400a3.700 3.200 0 0 1-7.400 0z`],
    kit: 'royal yellow yellow checks', away: 'yellow royal royal',
    team: ['Till 1 1gs', 'Cosima 7 2bl', 'Aras 8 3kc', 'Lucie 10 1rt', 'Hendrik 13 1bs', 'Zahra 16 4kl', 'Joshua 29 6ks'],
  },
  oranienburg: { // an orange with the top of a castle
    short: 'ORA', style: 'balanced',
    crest: ['round', 'orange', 'star', `M5 0h3.500v2.200h1.700V0h3.600v2.200h1.700V0H19v5c3 1.700 4.700 5 4.700 8.200C23.700 19.500 18.500 24 12 24S.3 19.500.3 13.200C.3 10 2 6.700 5 5zM12.800 13V6.500a8 8 0 0 1 4.700 1.900zM13.900 14.100l4.700-4.700a8 8 0 0 1 2 4.700zM13.900 15.700h6.700a8 8 0 0 1-2 4.700zM12.800 16.800l4.700 4.700a8 8 0 0 1-4.700 1.500zM11.200 13V6.500a8 8 0 0 0-4.700 1.900zM10.100 14.100 5.400 9.400a8 8 0 0 0-2 4.700zM10.100 15.700H3.400a8 8 0 0 0 2 4.700zM11.200 16.800l-4.700 4.700a8 8 0 0 0 4.700 1.500z`],
    kit: 'orange white white stripes', away: 'white orange orange',
    team: ['Oda 12 1rb', 'Jannik 3 1gs', 'Shirin 5 3kl', 'Leopold 9 2bs', 'Vanessa 14 5kt', 'Quentin 18 1bc', 'Djamila 26 6kc'],
  },
  hildesheim: { // a rose
    short: 'ROS', style: 'early',
    crest: ['shield', 'green', 'lotus', `M3.500 2c2 0 3.300.5 4.500 1.500C9 1.800 10.500.5 12 0c1.500.5 3 1.800 4 3.500C17.200 2.500 18.500 2 20.500 2c1 7-2 13-8.500 13S2.500 9 3.500 2z${spiral(12, 8.500, 1)}M11 16h2v8h-2zM10 22.500C6.500 23 3 21 2 17c4-.5 7.200 1.500 8 5.500zM14 22.500c3.500.5 7-1.500 8-5.500-4-.5-7.200 1.500-8 5.500z`],
    kit: 'green yellow yellow sash', away: 'yellow green green',
    team: ['Richard 16 1bs', 'Rosa 2 2dl', 'Halil 6 3ks', 'Josephine 8 1gt', 'Emanuel 11 7kc', 'Ylvi 15 1gb', 'Bendix 24 2rs'],
  },
  wilhelmshaven: { // the cap of captain Willi
    short: 'WIL', style: 'balanced',
    crest: ['banner', 'black', 'anchor', `M12 1C5.500 1 0 3.500 0 7.800c0 2.400 2 4.200 4 5.200h16c2-1 4-2.800 4-5.200C24 3.500 18.500 1 12 1z${o(12, 3.900, 1.300)}M11.100 5.800h1.800v3.400c1-.3 1.700-1 1.900-2l1.900.5c-.5 2.400-2.200 3.900-4.700 3.900s-4.200-1.500-4.700-3.900l1.900-.5c.2 1 .9 1.700 1.900 2zM4.300 14.200h15.400V17H4.300zM3.300 18.200h17.400c1 0 1.500.8 1 1.700-1.300 2.400-5 3.300-9.700 3.300s-8.400-.9-9.700-3.300c-.5-.9 0-1.700 1-1.700z`],
    kit: 'yellow black black hoops', away: 'black black yellow',
    team: ['Willi 1 1gs', 'Neele 4 1rt', 'Hakim 7 5kc', 'Gesa 9 2gb', 'Onno 10 1bs', 'Songul 13 3kl', 'Ubbo 20 2gs'],
  },
  aurich: { // a teapot
    short: 'TEE', style: 'passes',
    crest: ['round', 'navy', 'cup', `M6.500 9.300h10.700c1.800 1.500 2.500 3.500 2.500 6 0 4.700-3.200 7.700-8 7.700-4 0-6.700-2-7.600-5.500C2.500 16.500 2 12.700 0 10.500L2.700 9c1.200 1 1.700 2.200 2.200 3.200.4-1.200.9-2.200 1.600-2.900zM7 8.200C7.500 5.700 9 4.500 11.800 4.500s4.300 1.200 4.800 3.700z${o(11.800, 2.500, 1.700)}M19.300 10c2.900-1 4.700.8 4.700 3.800s-1.500 5-4.200 5.400l.6-2.400c1.100-.4 1.500-1.500 1.500-3s-.7-2-1.800-1.600z`],
    kit: 'blue white white zigzag', away: 'white blue blue',
    team: ['Tomma 12 1gl', 'Habbo 5 1rs', 'Sila 8 3kt', 'Eike 10 2gs', 'Grace 14 7kb', 'Menno 17 1bc', 'Wiebe 21 1gt'],
  },
  bielefeld: { // nobody is there
    short: 'NIX', style: 'counter',
    crest: ['round', 'black', 'helmet', 'M6.500 7.500 7.500.8c2.500-1 6.500-1 9 0l1 6.700zM.5 8.700h23c0 2-4 3.100-11.500 3.100S.5 10.700.5 8.700zM2.500 13.300h8.700l.8.7.8-.7h8.700v2.500a4.200 4 0 0 1-8.200.7L12 15.700l-1.300.8a4.200 4 0 0 1-8.200-.7zM6.500 19.800l4.300 1.400h2.400l4.300-1.400V24l-4.300-1.200h-2.400L6.500 24z'],
    kit: 'black red red sides', away: 'red black black',
    team: ['Jorin 1 1gs', 'Alina 3 1bl', 'Jim 7 6kc', 'Elif 9 3kt', 'Marlon 11 2ds', 'Greta 19 1rb', 'Sharif 28 4ks'],
  },
  krefeld: { // a soft paw with a heart
    short: 'SAM', style: 'catch',
    crest: ['shield', 'gold', 'paw', `M12 23C6.500 19.500 4.500 17 4.500 14.300A3.900 3.900 0 0 1 12 12.700a3.900 3.900 0 0 1 7.500 1.600C19.500 17 17.500 19.500 12 23z${o(2.700, 9, 2.500, 3.200)}${o(8.500, 4.500, 2.700, 3.500)}${o(15.500, 4.500, 2.700, 3.500)}${o(21.300, 9, 2.500, 3.200)}`],
    kit: 'black yellow yellow dots', away: 'yellow black black',
    team: ['Malin 12 2gb', 'Yassin 2 4kc', 'Viola 6 1rl', 'Theodor 10 1bs', 'Sevda 13 3kt', 'Matti 16 1gs', 'Lou 22 6kl'],
  },
  saarlouis: { // a sausage on the swinging grill
    short: 'SAA', style: 'passes',
    crest: ['banner', 'royal', 'flame', `M10.700 0h2.600L23.500 12h-3.200L12 2.600 3.700 12H.5zM0 13h24v2.300H0zM8.500 7.500h7a2.200 2.200 0 0 1 0 4.400h-7a2.200 2.200 0 0 1 0-4.400zM4 24C1 21.500 2 18.500 4 16.500c.3 1.500 1 2.300 2 3C8 18.500 8.500 17 8 16.300c3 .7 4 2 4.300 3.700 1.200-.7 1.500-1.700 1.200-3.200 2 .7 3 1.700 3.500 3 1.300-.5 1.800-1.500 2-3.300 3 2.500 3.500 5.500 1 7.500z`],
    kit: 'tomato royal royal half', away: 'royal royal white',
    team: ['Matthieu 1 2bs', 'Celine 4 1gl', 'Nabil 8 4ks', 'Lucienne 9 5kc', 'Pascal 11 1rs', 'Hanna 15 1gt', 'Ousmane 25 7kc'],
  },
  hanau: { // a bear reads fairy tales
    short: 'GRI', style: 'wall',
    crest: ['shield', 'blue', 'lion', `M4.800 6.300A3 3 0 1 1 8.300 2.200a9 9 0 0 1 7.400 0 3 3 0 1 1 3.500 4.100c.9 1.500 1.300 3.300 1.100 5.200-.1 1.200-.5 2.300-1 3.200-2.700 0-5 .6-7.300 1.900-2.300-1.300-4.600-1.900-7.300-1.900-.5-.9-.9-2-1-3.200-.2-1.900.2-3.700 1.100-5.200z${o(8.800, 7.500, 1.300)}${o(15.200, 7.500, 1.300)}${o(12, 11.300, 2.400, 1.700)}M0 16c4.500-.7 8-.2 11.300 1.800V24C8 22 4.500 21.500 0 22.300zM24 16c-4.500-.7-8-.2-11.300 1.800V24c3.300-2 6.800-2.500 11.300-1.700z`],
    kit: 'navy sky white sides', away: 'white navy blue',
    team: ['Jakob 12 1bs', 'Henriette 3 1gt', 'Kemal 7 3kc', 'Greta 10 1rl', 'Hans 14 2gs', 'Dunja 18 4kb', 'Kofi 23 7ks'],
  },
  gelnhausen: { // the emperor with the beard
    short: 'BAR', style: 'keeper',
    crest: ['round', 'cherry', 'crown', `M4.500 7 3.500 0l4.500 3.300L12 0l4 3.300L20.500 0l-1 7z${o(8.500, 9.500, 1.300)}${o(15.500, 9.500, 1.300)}M2.500 8.500c.5 3.500 2.500 4.800 4.800 4 2-.8 3.500-.5 4.700.9 1.200-1.400 2.700-1.700 4.700-.9 2.300.8 4.300-.5 4.800-4C23 16.500 18.500 21 12 24 5.500 21 1 16.500 2.500 8.500zM9 15.500h6a3 2.300 0 0 1-6 0z`],
    kit: 'wine white white sash', away: 'white wine cherry',
    team: ['Friedrich 1 1rs', 'Lina 5 2gl', 'Anas 6 4kc', 'Beatrix 9 1rb', 'Otto 13 1rc', 'Mona 17 3kt', 'Dennis 20 6ks'],
  },
  koeln: { // a helpful gnome with a broom
    short: 'HEI', style: 'tempo',
    crest: ['hexagon', 'red', 'helmet', `M0 11C.5 4.500 5 .5 11.500 1.500c2 .3 3 1.700 3 3.500l-3-.3C13 6.500 13.500 8.500 13.500 11z${o(14.700, 7.300, 1.800)}M1.500 12.200H12V13.500a5.250 5.250 0 0 1-10.500 0zM0 24c0-3.300 2.500-4.500 6.800-4.500s6.700 1.200 6.700 4.500zM18.300 2h2.200v11.500h-2.200zM16.800 14.500H22l2 9.500h-9.200z${o(4.700, 14, 1)}${o(8.800, 14, 1)}`],
    kit: 'red black black stripes', away: 'black black red',
    team: ['Marie 12 1gt', 'Tarik 2 3ks', 'Billie 4 1rc', 'Jupp 8 2bs', 'Shanice 11 7kl', 'Korbin 14 2ds', 'Nele 22 1gb'],
  },
  konstanz: { // a buoy on the lake
    short: 'BOJ', style: 'jump',
    crest: ['round', 'ocean', 'anchor', `${o(15.400, 2.900, 2.700)}M12.700 6.300l4.200 1 .3 4-7-1.700zM9.500 11.200l7.900 2 .2 2.600-9.400-2.300zM7.400 15.100l10.300 2.600.2 1.700-11.900.1zM5 3.500l4.500-.3v1.800L6 7zM20 4.500l4-2v3.200l-3.700.6z${water(21, 1.700)}`],
    kit: 'ocean yellow yellow half', away: 'yellow ocean navy',
    team: ['Severin 16 1bs', 'Liv 3 1gl', 'Amir 7 4kc', 'Regula 10 2rt', 'Timon 12 1gs', 'Ayse 15 3kb', 'Beat 21 2bs'],
  },
  wuerzburg: { // hot pepper
    short: 'WÜR', style: 'early',
    crest: ['shield', 'emerald', 'flame', `M15.300 7.200c3.700-1.700 7.900.3 8 4.300C23.500 18.500 13 24 0 21.500c7.500-.5 12-4 12.300-9.500.1-2.300 1-4 3-4.800zM15.500 6C15.700 4 14.500 2.700 12.300 2L14 0c3.500 1 5.300 2.800 5 5.700-1.200-.2-2.300-.1-3.500.3z`],
    kit: 'white green green sides', away: 'green green white',
    team: ['Luise 1 1bl', 'Bennet 5 1gs', 'Ceren 8 3kt', 'Ignaz 9 2rs', 'Malaika 13 7kb', 'Anian 16 1bc', 'Eva 24 2gl'],
  },
  heilbronn: { // grapes
    short: 'TRA', style: 'passes',
    crest: ['round', 'wine', 'lotus', `${[[4.200, 9], [9.400, 9], [14.600, 9], [19.800, 9], [6.800, 13.500], [12, 13.500], [17.200, 13.500], [9.400, 18], [14.600, 18]].map(([x, y]) => o(x, y, 2.400)).join('')}${o(12, 21.9, 2.100)}M10.800 6V1h2v5zM13.800 5c.5-3.500 4-5.300 9-4.500C22 5 18 7 13.800 5z`],
    kit: 'white red red dots', away: 'red red white',
    team: ['Joschka 12 2bc', 'Lilith 4 1rl', 'Adnan 7 3ks', 'Emely 10 1gt', 'Veit 11 1gs', 'Nayla 17 5kb', 'Raphael 19 2ds'],
  },
  pforzheim: { // a hamster with full cheeks
    short: 'GOL', style: 'catch',
    crest: ['hexagon', 'gold', 'paw', `M12 4c3.500 0 5.800 1.300 7 3.700 3.200 1.300 5 4.300 5 7.800 0 5-4.500 8.500-12 8.500S0 20.500 0 15.500c0-3.500 1.800-6.500 5-7.800C6.200 5.300 8.500 4 12 4z${o(5, 3.500, 2.700)}${o(19, 3.500, 2.700)}${o(8.700, 9.500, 1.500)}${o(15.300, 9.500, 1.500)}M10.300 12.300h3.400L12 14.300zM9.500 16h2.200v3.500H9.500zM12.300 16h2.200v3.500h-2.200z${o(4.800, 15.800, 2.700)}${o(19.200, 15.800, 2.700)}`],
    kit: 'sky navy white dots', away: 'white navy blue',
    team: ['Goldie 1 1gc', 'Serkan 3 3ks', 'Lene 6 1bt', 'Kosta 9 2bs', 'Afia 13 7kb', 'Robin 18 1rs', 'Melina 23 3dl'],
  },
};

const kitOf = (words) => {
  const [shirt, shorts, accent] = words.split(' ').map((w) => C[w]);
  return { shirt, shorts, accent, keeper: KEEPER.find((c) => !tooClose(c, shirt, 180)) };
};
const playerOf = (text) => {
  const [name, nr, [skin, hair, cut]] = text.split(' ');
  return { name, nr: Number(nr), look: { skin: SKIN[skin - 1], hair: HAIR[hair], hairStyle: CUT[cut] } };
};

export function lookOf({ id }) {
  const { short, style, crest: [shape, color, symbol, path], kit, away, team } = LOOKS[id];
  return {
    short, style, pattern: kit.split(' ')[3], crest: { shape, symbol, color: C[color], path },
    colors: kitOf(kit), spare: [away, ...PLAIN].map(kitOf), players: team.map(playerOf),
  };
}
