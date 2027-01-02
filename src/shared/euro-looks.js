// How the 14 European teams of the Eurotops look and play.
// STUB: kits and short names are real, the crests use symbols of the team editor, and all teams have the same players.
// The agent "European teams" draws the crests and names the players, in the form of club-looks.js.
//
//   lookOf(club) -> { short, pattern, crest: { shape, symbol, color, path? }, colors, spare: [kits], players: [7 x { name, nr, look }], style }
//   The same contract as lookOf() of club-looks.js: see the comment there. The short names are unique among all 68 teams.
// This file must not import euro-clubs.js, which imports it.
import { tooClose } from './color.js';

const C = { white: '#ffffff', black: '#2b2b33', purple: '#7a3fc4', yellow: '#ffd23f', green: '#1f9d55', blue: '#1478d4', royal: '#1f45b8', navy: '#1f2a5a', red: '#e0313d', cherry: '#b3202e' };
const KEEPER = ['#35c26b', C.yellow, '#ff6fb1'];
const PLAIN = ['white navy blue', 'red white white', 'navy navy white', 'yellow navy navy']; // the last spare kits of every team
// short, style, crest: [shape, symbol, colour], kit: 'shirt shorts accent pattern', away: 'shirt shorts accent'
const LOOKS = {
  barcelona: ['MOL', 'tempo', ['shield', 'paw', 'royal'], 'royal navy cherry stripes', 'yellow royal cherry'],
  veszprem: ['WIN', 'power', ['round', 'star', 'red'], 'red white white sides', 'white red red'],
  paris: ['SEI', 'moves', ['shield', 'crown', 'navy'], 'navy navy red sash', 'white navy red'],
  aalborg: ['AAL', 'passes', ['round', 'anchor', 'cherry'], 'cherry white white half', 'white cherry cherry'],
  lissabon: ['SAR', 'catch', ['shield', 'anchor', 'green'], 'green black white hoops', 'black green green'],
  szeged: ['PIR', 'counter', ['round', 'star', 'blue'], 'blue white white sash', 'white blue blue'],
  nantes: ['KEK', 'early', ['shield', 'star', 'purple'], 'purple white white dots', 'white purple purple'],
  kielce: ['KEI', 'wall', ['round', 'paw', 'yellow'], 'yellow blue blue sides', 'blue yellow yellow'],
  trondheim: ['THR', 'keeper', ['shield', 'crown', 'red'], 'red blue blue half', 'white blue red'],
  bukarest: ['BUE', 'balanced', ['round', 'star', 'cherry'], 'white cherry cherry hoops', 'cherry white white'],
  zagreb: ['KAT', 'jump', ['shield', 'paw', 'blue'], 'blue white white checks', 'white blue blue'],
  athen: ['DON', 'power', ['round', 'bolt', 'black'], 'yellow black black zigzag', 'black yellow yellow'],
  porto: ['BRI', 'sprint', ['shield', 'star', 'royal'], 'royal white white stripes', 'white royal royal'],
  goeteborg: ['ZIM', 'jump', ['round', 'star', 'black'], 'black yellow yellow sides', 'yellow black black'],
};
const TEAM = [['Alex', 1], ['Nika', 4], ['Milo', 7], ['Sara', 9], ['Leo', 11], ['Ana', 14], ['Jan', 17]].map(([name, nr], i) => ({
  name, nr, look: { skin: ['#f7d7bd', '#f3c9a5', '#e0a679', '#c68a5e'][i % 4], hair: ['#3a2414', '#17120f', '#5a3820', '#d9a441'][i % 4], hairStyle: ['short', 'ponytail', 'curly', 'long'][i % 4] },
}));

const kitOf = (words) => {
  const [shirt, shorts, accent] = words.split(' ').map((w) => C[w]);
  return { shirt, shorts, accent, keeper: KEEPER.find((c) => !tooClose(c, shirt, 180)) };
};
export function lookOf({ id }) {
  const [short, style, [shape, symbol, color], kit, away] = LOOKS[id];
  return { short, style, pattern: kit.split(' ')[3], crest: { shape, symbol, color: C[color] }, colors: kitOf(kit), spare: [away, ...PLAIN].map(kitOf), players: TEAM };
}
