// How the 14 European teams of the Eurotops look and play. Everything is made by hand, one block per team, in the order of euro-clubs.js.
//
//   lookOf(club) -> { short, pattern, crest: { shape, symbol, color, path }, colors, spare: [kits], players: [7 x { name, nr, look }], style }
//   The same contract as lookOf() of club-looks.js: see the comment there. The short names are unique among all 68 teams and the world trip.
//
// A block in LOOKS has the form of club-looks.js:
//   short, style
//   crest: [shape, colour, symbol, path]   // path = the drawing. symbol = the nearest one of SYMBOLS, for code that does not know path
//   kit:   'shirt shorts accent pattern', away: 'shirt shorts accent'
//   team:  7 x 'name number look'. look = skin 1 (light) to 7 (dark), then hair colour (HAIR), then hair style (CUT). The first one is the keeper
//
// The drawings: a 24 x 24 box, one colour, fill-rule evenodd. A part inside another part is a hole.
// A crest shows the joke of the name. A team with a new name needs a new crest, short name and style, nothing else.
// This file must not import euro-clubs.js, which imports it.
import { tooClose } from './color.js';

const C = {
  white: '#ffffff', black: '#2b2b33', purple: '#7a3fc4', yellow: '#ffd23f', green: '#1f9d55', emerald: '#12805c',
  ocean: '#0a8fb8', blue: '#1478d4', royal: '#1f45b8', navy: '#1f2a5a', tomato: '#ff5a3c', red: '#e0313d', cherry: '#b3202e', wine: '#7d1628',
};
const HAIR = { k: '#17120f', d: '#3a2414', b: '#5a3820', r: '#b5502a', g: '#d9a441', p: '#e8579b', u: '#3d8bfd' }; // black, dark, brown, red, gold, pink, blue
const SKIN = ['#f7d7bd', '#f3c9a5', '#e0a679', '#c68a5e', '#a86f48', '#8d5a3b', '#5d3a26'];
const CUT = { s: 'short', c: 'curly', l: 'long', t: 'ponytail', b: 'bun' };
const KEEPER = ['#35c26b', C.yellow, '#ff6fb1'];
const PLAIN = ['white navy blue', 'red white white', 'navy navy white', 'yellow navy navy']; // the last spare kits of every team

// Parts that come back: a disc or oval, a band of water
const n = (v) => Math.round(v * 100) / 100;
const o = (x, y, a, b = a) => `M${n(x - a)} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const water = (y, h = 2.6) => `M0 ${y}c2-1.700 4-1.700 6 0s4 1.700 6 0 4-1.700 6 0 4 1.700 6 0v${h}c-2 1.700-4 1.700-6 0s-4-1.700-6 0-4 1.700-6 0-4-1.700-6 0z`;

const LOOKS = {
  barcelona: { // a newt with mosaic tiles on its back
    short: 'MOL', style: 'passes',
    crest: ['round', 'royal', 'paw', `M12 0c1.500 0 2.300 1 3 2.300 1 1.800 1.500 3.200.3 4.700l3.700-1.200.3-3.300 1.700.9L22.700 2l.3 2-1.800.7-.5 3L15.500 9.500c.4 1.500.3 2.800-.1 4l4.600 1.300.8 2.900 1.900.4-.7 1.900-1.900-.3-1.500 1.300-.6-1.900-.4-2.300-3.300-.8c-1 2-2.300 2.700-1.700 4.300.5 1.200 2.500 1 2.500-.5 0-.8-.6-1-1.200-1l.4-1.800c1.800 0 3 1.300 2.900 3-.2 4.300-6.400 4.500-7.200 1-.5-2.200.2-3.600-1-5l-3.300.8-.4 2.300-.6 1.900-1.500-1.300-1.900.3-.7-1.900 1.900-.4.8-2.900 4.600-1.300c-.4-1.200-.5-2.500-.1-4L3.300 7.700l-.5-3L1 4l.3-2 1.700 1.400 1.700-.9.3 3.300L8.700 7c-1.200-1.500-.7-2.900.3-4.700C9.700 1 10.500 0 12 0z${o(10.300, 4, 0.8)}${o(13.700, 4, 0.8)}M12 6.500l1.900 2L12 10.500l-1.900-2zM12 11.300l1.900 2-1.900 2-1.900-2z`],
    kit: 'royal navy cherry checks', away: 'cherry white navy',
    team: ['Laia 1 2dt', 'Marc 4 3ks', 'Nerea 7 3bl', 'Youssef 10 5kc', 'Carla 15 2rb', 'Pau 18 1bs', 'Lucia 22 4kc'],
  },
  veszprem: { // a cream puff
    short: 'WIN', style: 'tempo',
    crest: ['round', 'red', 'cup', `M2 9C1 6.500 3 4.300 5 4.300 5.500 2 8 .8 10 1.300c2-1.700 5-1.500 6.300.3C18.500 1.300 20 3 20 4.800c2.200.3 3 2.700 2 4.200zM8.5 6.9Q10.1 7.1 11.1 7.2Q12.1 7.2 13 7Q13.9 6.8 14.6 6.2Q15.3 5.7 15.2 4.9Q15 4 14.4 3.5Q13.8 2.9 13.1 3.1Q12.4 3.3 11.6 3.9L12 4.7Q12.8 4.3 13.1 4.3Q13.4 4.3 13.6 4.5Q13.7 4.7 13.8 4.9Q13.9 5.1 13.6 5.2Q13.3 5.3 12.6 5.5Q11.9 5.8 11 5.9Q10.1 6.1 8.5 6.3zM2.800 10.300c1-.3 2 0 2.700.5 1.800-.9 3.500-.9 4.800 0 1.200-.9 2.800-.9 4 0 1.300-.9 3-.9 4.500 0 .8-.5 1.600-.7 2.400-.5 3.300.5 3.300 5.300.3 5.800-1 2-3.500 2.200-4.700.8-1.200 2-4 2.200-5.300.3-1.500 1.700-4 1.400-5-.4-1.300 1-3.300.5-4-1C-.3 15.600-.3 10.800 2.800 10.300zM2.700 18.600c1.200.3 2.300.1 3.400-.5 1.700 1.700 4.200 1.700 5.600.5 1.700 1.400 4.200 1.100 5.500-.4 1.200.7 2.600.8 4 .3-.4 3.500-2.800 5.300-6.200 5.300H9c-3.500 0-5.900-1.700-6.300-5.200z`],
    kit: 'red white white half', away: 'white red red',
    team: ['Bence 12 1bs', 'Reka 3 2dl', 'Mate 6 3ks', 'Dora 9 1gb', 'Levente 11 2rc', 'Anna 17 4kt', 'Kinga 24 1rl'],
  },
  paris: { // a royal crown on the waves of the river
    short: 'SEI', style: 'balanced',
    crest: ['shield', 'navy', 'crown', `M3.500 12.500 2 5l5.300 3L12 1.800 16.700 8 22 5l-1.500 7.500zM3.500 13.700h17v2.300h-17z${o(12, 10, 1.500)}${water(18.500, 2.600)}`],
    kit: 'navy navy red stars', away: 'white navy red',
    team: ['Manon 16 1bl', 'Jules 2 2ds', 'Awa 5 7kb', 'Karim 8 4kc', 'Camille 13 2rt', 'Enzo 19 3ks', 'Lea 21 1gc'],
  },
  aalborg: { // a slippery eel
    short: 'AAL', style: 'moves',
    crest: ['banner', 'cherry', 'shark', `M23.7 6.2Q23.6 5.3 23.3 4.7Q23.1 4.1 22.4 3.5Q21.6 2.9 20.5 2.3Q19.5 1.7 18 1.4Q16.5 1.1 14.9 0.9Q13.2 0.8 11.3 0.9Q9.4 1 7.6 1.5Q5.7 2 4.3 3.4Q2.9 4.7 2.5 6.8Q2.1 8.9 3.4 10.5Q4.7 12.1 6.4 13Q8.2 14 10.2 14.3Q12.2 14.6 13.6 14.7Q15.1 14.9 15.6 15.3Q16.2 15.7 16.3 15.8Q16.5 15.8 16.2 16.2Q16 16.6 15.1 17.3Q14.2 18 13.1 18.3Q12 18.7 10.7 18.8Q9.4 18.8 7.5 18.3Q5.6 17.8 2.2 16.6L1.8 17.4Q4.7 19.7 6.6 20.8Q8.6 22 10.5 22.2Q12.4 22.4 14.1 22Q15.8 21.6 17.4 20.7Q18.9 19.8 20 18.2Q21.1 16.6 20.5 14.7Q20 12.8 18.5 11.5Q16.9 10.3 15 9.9Q13 9.5 11.4 9.3Q9.8 9 8.8 8.5Q7.8 7.9 7.4 7.7Q7.1 7.5 7.2 7.5Q7.4 7.6 7.8 7.2Q8.3 6.8 9.2 6.6Q10.2 6.4 11.5 6.4Q12.8 6.4 14 6.7Q15.2 7.1 16.4 7.5Q17.5 7.9 18.6 8Q19.7 8.2 20.6 8.2Q21.5 8.3 22.2 8Q22.8 7.7 23.5 7z${o(19.800, 4.600, 1.100)}M15 2.300c1.200 1.500 1.200 3 0 4.600l-1.200-.4c.8-1.400.8-2.600 0-3.800z${o(22.300, 11.300, 1.600)}${o(2, 12.800, 1.900)}`],
    kit: 'cherry white white zigzag', away: 'white cherry cherry',
    team: ['Anton 1 1gs', 'Frida 4 1gt', 'Magnus 6 2bc', 'Signe 9 1rl', 'Amir 14 4ks', 'Maja 20 2db', 'Liv 25 1gl'],
  },
  lissabon: { // an open tin with two sardines
    short: 'ÖLS', style: 'wall',
    crest: ['hexagon', 'emerald', 'shark', `M3 7.500h18a3 3 0 0 1 3 3V20a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3v-9.500a3 3 0 0 1 3-3zM3 9.300a1.200 1.200 0 0 0-1.200 1.200V20A1.200 1.200 0 0 0 3 21.200h18a1.200 1.200 0 0 0 1.200-1.200v-9.500A1.200 1.200 0 0 0 21 9.300zM3 12.600c2.500-3 9-3.200 13.500-.6l4-2v5.200l-4-2c-4.500 2.600-11 2.400-13.500-.6zM3 18c2.500-3 9-3.200 13.500-.6l4-2v5.200l-4-2c-4.500 2.600-11 2.400-13.500-.6z${o(6.500, 12.200, 0.8)}${o(6.500, 17.600, 0.8)}M3 2h18a2.200 2.200 0 0 1 0 4.400H3A2.200 2.200 0 0 1 3 2z`],
    kit: 'green white white stripes', away: 'white green green',
    team: ['Nuno 12 3ks', 'Ines 3 2dl', 'Mamadu 7 7ks', 'Leonor 10 3bt', 'Tiago 13 4kc', 'Marta 18 1rb', 'Beatriz 23 5kc'],
  },
  szeged: { // a paprika as a pirate
    short: 'PIR', style: 'counter',
    crest: ['shield', 'blue', 'flame', `M11 5.300c.2-2.200-1-3.200-3-3.700L10 0c3 .8 4.500 2.700 4.500 5.300zM8.500 6.500c1.300-.6 2.500-.4 3.500.5 1-.9 2.200-1.100 3.500-.5 3.500-1.500 7 .5 7 5 0 3.300-1.300 5.700-2.800 8-1 1.700-1.500 3.500-3.200 3.900-1.200.3-2.200-.1-2.900-.8-.5.900-1 1.400-1.600 1.400s-1.100-.5-1.600-1.400c-.7.7-1.700 1.100-2.900.8-1.700-.4-2.200-2.200-3.200-3.900-1.500-2.300-2.800-4.700-2.800-8 0-4.500 3.500-6.500 7-5zM2.700 8.900l18.600 3.600.3-1.500L3.500 7.500zM13.300 12.400h6.200c0 2.900-1 4.500-3 4.500s-3.200-1.600-3.200-4.500z${o(7.600, 13, 1.600)}M8 17.500c2.500 1.200 5.500 1.200 8 0-.7 2.400-2.300 3-4 3s-3.300-.6-4-3z`],
    kit: 'blue white white hoops', away: 'white blue blue',
    team: ['Lilla 16 1gt', 'Botond 2 2bs', 'Petra 5 2rc', 'Milan 8 3ks', 'Hanna 11 1bl', 'Adam 19 4kc', 'Zoltan 27 1ds'],
  },
  nantes: { // a biscuit with the hat of a captain
    short: 'KEK', style: 'early',
    crest: ['round', 'purple', 'cup', `M12 0c4 0 8 1.500 11 4-1 2-2.500 3-4.500 3.500h-13C3.500 7 2 6 1 4c3-2.500 7-4 11-4zM12 2.300a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM4 8.700h16c1.200.5 2 1.300 2 2.300H2c0-1 .8-1.800 2-2.300zM2.700 12.200h18.600c.2 1 .2 1.800.1 2.600a2.600 2.600 0 0 0-2.700 3.200 2.700 2.700 0 0 0-2.700 3.600c.1.400.3.700.5 1C15 23.500 13.500 24 12 24c-6 0-10.300-5-9.300-11.800z${o(8, 15.200, 1.400)}${o(14.800, 15.200, 1.400)}${o(6.800, 19, 0.9)}${o(10.200, 20.800, 0.9)}${o(13.500, 19.400, 0.9)}${o(21.300, 18.800, 0.9)}${o(19, 21.500, 1.100)}`],
    kit: 'purple white white dots', away: 'white purple purple',
    team: ['Gabin 1 1bs', 'Margot 4 1rl', 'Yanis 9 4kc', 'Louise 12 2gt', 'Ibrahim 15 7ks', 'Elodie 17 5kb', 'Mael 26 2dc'],
  },
  kielce: { // a wild boar runs
    short: 'KEI', style: 'sprint',
    crest: ['hexagon', 'yellow', 'paw', `M0 8.500C2 8.300 3 6.800 5 6c2.500-1 4.500-1.500 6.500-2.800L12 1l1.800 1.600L15 .8l1.300 2.400 2-1.400.2 3.400c1.500 1.500 2.300 3.500 3.300 6l1.700 2.300.5-.3v5h-3.500l-1.500-1c-1.200.9-2.700 1.300-4 1.300l2 2.300h3.500V23h-4.800l-4.200-4.300-.7 4.300H7.300l.2-4.700-1-.3L4.300 21.500l1 1.500H2L1 20.700l2.700-3.700C2.800 14.300 2.500 11.700 3 9.500L0 10.300z${o(18, 9.500, 1.100)}M17 15.500c1.800.2 2.800-.8 2.600-3.500 2 2 1.200 5-1.600 5z`],
    kit: 'yellow blue blue sides', away: 'blue yellow yellow',
    team: ['Kuba 12 1gs', 'Zosia 3 1gl', 'Antek 7 2bc', 'Hania 10 2dt', 'Bartek 14 1rs', 'Ola 20 3kb', 'Kalina 28 1bt'],
  },
  trondheim: { // a throne
    short: 'THR', style: 'keeper',
    crest: ['shield', 'red', 'crown', `M5.500 1 9 4l3-4 3 4 3.500-3v14.300h-13zM8 7.300v5.700h8V7.300a4 2.500 0 0 0-8 0zM0 11.500a2.300 2.300 0 0 1 4.500 0V16.500h15v-5a2.300 2.300 0 0 1 4.500 0V24h-4v-3.500H4V24H0z`],
    kit: 'red blue blue sash', away: 'white blue red',
    team: ['Solveig 16 1gb', 'Eirik 2 1gs', 'Marte 6 2bl', 'Henrik 8 2ds', 'Amina 13 6kt', 'Sivert 17 1rc', 'Jorunn 30 3kl'],
  },
  bukarest: { // a bookworm with glasses looks out of a book
    short: 'BÜC', style: 'catch',
    crest: ['banner', 'wine', 'star', `M7.1 12.6Q7 11.7 7 11.2Q7 10.8 6.9 10.5Q6.9 10.2 6.8 9.7L1.8 9.5Q1.7 10.2 1.6 10.7Q1.6 11.2 1.7 11.9Q1.9 12.5 2.1 13.4zM6.9 9.1Q7.3 8.2 7.5 7.8Q7.7 7.4 7.9 7.1Q8.2 6.8 8.7 6.1L5.3 2.5Q4.4 3.2 3.7 3.9Q3.1 4.6 2.8 5.4Q2.4 6.3 2.1 7.5zM8.6 5.8Q9.3 5.7 9.6 5.7Q9.9 5.7 10.1 5.7Q10.3 5.7 10.9 5.7L12.1 1.1Q11.2 0.8 10.5 0.6Q9.7 0.5 9 0.7Q8.2 0.8 7.4 1.2z${o(18, 6.200, 5.800)}${o(18.500, 5.300, 3.100)}${o(19, 5.500, 1.400)}M17 9.500h4.500c-.4 1-1.300 1.500-2.400 1.500s-1.900-.5-2.100-1.500zM0 14.500c4.500-.2 8.500.5 11.200 3V24C8.500 21.900 4.500 21.300 0 21.800zM24 14.500c-4.500-.2-8.500.5-11.200 3V24c2.700-2.100 6.700-2.700 11.200-2.200z`],
    kit: 'white cherry cherry hoops', away: 'cherry white white',
    team: ['Ioana 1 2dl', 'Andrei 5 3ks', 'Elena 7 4kt', 'Mihai 9 2bc', 'Daria 11 1rl', 'Radu 16 5ks', 'Matei 21 2gs'],
  },
  zagreb: { // a cat with a big necktie
    short: 'KAT', style: 'jump',
    crest: ['round', 'blue', 'fox', `M4.500 0l4 2.500h7L19.500 0l.7 5.500c0 3.700-3.400 5.800-8.200 5.800S3.800 9.200 3.800 5.500z${o(8.500, 5.600, 1.200, 1.500)}${o(15.500, 5.600, 1.200, 1.500)}M10.600 8h2.800L12 9.600zM8.800 12.300h6.400l-1.200 2.800h-4zM9.800 16.200h4.400l.5 1.300-6.300 2.700zM7.800 21.800l7.400-3.200 1.200 3.200L12 24zM7.300 12.200l1.300 3.300-2.400 6H1.500c0-4.500 2-8 5.800-9.300zM16.700 12.200l-1.300 3.300 2.400 6h4.700c0-4.500-2-8-5.800-9.300z`],
    kit: 'blue white white sash', away: 'white blue blue',
    team: ['Luka 12 2ds', 'Iva 4 1bt', 'Petar 6 1gs', 'Lucija 10 2rl', 'Marko 15 3kc', 'Tena 18 2db', 'Filip 31 1bs'],
  },
  athen: { // the thunderbolt of Zeus with wings
    short: 'DON', style: 'power',
    crest: ['shield', 'black', 'bolt', `M14.500 0 7.500 12.500h3.700L9 24l8-14.500h-3.900zM8.800 6.500C6 6 2.500 4.500 0 2c0 3.500 1 5.500 2.800 7-.7.2-1.300.2-2 0C1.500 11.500 3 13 5 13.700c-.5.4-1 .5-1.700.5 1 1.700 2.700 2.600 5.200 2.300l.4-2.500H5.200zM15.700 7.800C18.500 7 21.500 5 24 2c0 3.500-1 5.500-2.800 7 .7.2 1.300.2 2 0-.7 2.500-2.200 4-4.200 4.700.5.4 1 .5 1.700.5-1 1.700-2.700 2.600-5.400 2.300L19.500 8z`],
    kit: 'yellow black black zigzag', away: 'black yellow yellow',
    team: ['Nikos 1 4kc', 'Eleni 3 3dl', 'Giorgos 8 5ks', 'Danae 11 2bb', 'Kostas 14 3ds', 'Zoe 17 1rt', 'Petros 24 2bc'],
  },
  porto: { // a stamp with the sun over the sea
    short: 'BRI', style: 'passes',
    crest: ['banner', 'royal', 'star', `M1 1h2.44a1.22 1.22 0 0 0 2.44 0.00h2.44a1.22 1.22 0 0 0 2.44 0.00h2.44a1.22 1.22 0 0 0 2.44 0.00h2.44a1.22 1.22 0 0 0 2.44 0.00H23v2.44a1.22 1.22 0 0 0 0.00 2.44v2.44a1.22 1.22 0 0 0 0.00 2.44v2.44a1.22 1.22 0 0 0 0.00 2.44v2.44a1.22 1.22 0 0 0 0.00 2.44V23h-2.44a1.22 1.22 0 0 0 -2.44 0.00h-2.44a1.22 1.22 0 0 0 -2.44 0.00h-2.44a1.22 1.22 0 0 0 -2.44 0.00h-2.44a1.22 1.22 0 0 0 -2.44 0.00H1v-2.44a1.22 1.22 0 0 0 0.00 -2.44v-2.44a1.22 1.22 0 0 0 0.00 -2.44v-2.44a1.22 1.22 0 0 0 0.00 -2.44v-2.44a1.22 1.22 0 0 0 0.00 -2.44V1zM5 5h14v14H5zM5 14c2.300-1.700 4.700-1.700 7 0s4.700 1.700 7 0v5H5z${o(12, 9.300, 2.800)}`],
    kit: 'royal white white dots', away: 'white royal royal',
    team: ['Rita 16 3bt', 'Vasco 5 2ds', 'Joana 9 4kc', 'Miguel 11 3ks', 'Catarina 13 1rl', 'Andre 20 6kc', 'Iara 29 5kb'],
  },
  goeteborg: { // a moose with a cinnamon bun as its nose
    short: 'ZIM', style: 'power',
    crest: ['hexagon', 'black', 'lion', `M8 9.500C4 9.500.5 7 0 1.500l2.200 2L3 0l2 3.300L7 0l1 4c.4 1.700 1.300 2.500 4 2.500S15.600 5.700 16 4l1-4 2 3.300L21 0l.8 3.500 2.200-2C23.500 7 20 9.500 16 9.500l3.500.5c-.3 1.800-1.700 2.500-3.300 2.300l-.4.700a7 7 0 0 0-7.600 0l-.4-.7c-1.600.2-3-.5-3.300-2.300zM9.800 8.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200zM14.200 8.200a1.100 1.100 0 1 0 0 2.200 1.100 1.100 0 0 0 0-2.200z${o(12, 18.400, 5.600)}M11.6 18.6Q11.8 18.6 11.8 18.6Q11.8 18.6 11.7 18.6Q11.5 18.6 11.4 18.4Q11.2 18.3 11.3 17.9Q11.4 17.6 11.7 17.3Q12.1 17.1 12.6 17.2Q13.2 17.3 13.5 17.9Q13.9 18.5 13.7 19.2Q13.5 20 12.7 20.4Q11.9 20.8 11 20.6Q10 20.3 9.5 19.3Q9 18.3 9.8 15.8L8.5 15.4Q7.6 18.5 8.4 19.9Q9.1 21.4 10.6 21.8Q12.1 22.2 13.3 21.6Q14.6 20.9 14.9 19.6Q15.3 18.3 14.7 17.3Q14.1 16.2 13 16Q11.9 15.7 11.1 16.2Q10.2 16.8 10 17.7Q9.9 18.5 10.3 19.2Q10.8 19.8 11.5 19.9Q12.2 19.9 12.6 19.5Q13.1 19 13 18.2z`],
    kit: 'black yellow yellow stripes', away: 'yellow black black',
    team: ['Elsa 12 1gl', 'Nils 2 1gs', 'Samira 7 4kc', 'Viggo 9 2rs', 'Astrid 15 1rt', 'Axel 19 2bc', 'Ebba 33 1gb'],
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
