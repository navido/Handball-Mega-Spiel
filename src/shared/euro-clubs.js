// The 14 European teams of the Eurotops, the strongest first. The list and its reasons are in docs/career-europe.md.
// Here is what the rules need. How a team looks and plays is in euro-looks.js, how strong it is in euro-sim.js.
//
// To swap a name, change it here and in the document, nothing else. To swap a whole team, give it a new id: a running cup in a save
// that still has the old id is then dropped or drawn again, see cleanCup() in euro.js.
import { lookOf } from './euro-looks.js';

// id, name, city in German, city in English, country, colours, hall of the world trip until the team has its own stadium
const LIST = [
  ['barcelona', 'Mosaik Molche', 'Barcelona', 'Barcelona', 'spain', 'blue red', 'france'],
  ['veszprem', 'HC Windbeutel', 'Veszprém', 'Veszprém', 'hungary', 'red white', 'iceland'],
  ['paris', 'Seine Majestät', 'Paris', 'Paris', 'france', 'navy red', 'france'],
  ['aalborg', 'HC Aalglatt', 'Aalborg', 'Aalborg', 'denmark', 'red white', 'denmark'],
  ['lissabon', 'Ölsardinen', 'Lissabon', 'Lisbon', 'portugal', 'green white', 'france'],
  ['szeged', 'Paprika Piraten', 'Szeged', 'Szeged', 'hungary', 'blue white', 'denmark'],
  ['nantes', 'Keks Kapitäne', 'Nantes', 'Nantes', 'france', 'purple white', 'france'],
  ['kielce', 'Flinke Keiler', 'Kielce', 'Kielce', 'poland', 'yellow blue', 'norway'],
  ['trondheim', 'HC Thronheim', 'Trondheim', 'Trondheim', 'norway', 'red blue', 'norway'],
  ['bukarest', 'Bücherwürmer', 'Bukarest', 'Bucharest', 'romania', 'red white', 'france'],
  ['zagreb', 'Krawatten Kater', 'Zagreb', 'Zagreb', 'croatia', 'blue white', 'france'],
  ['athen', 'HC Donnerkeil', 'Athen', 'Athens', 'greece', 'yellow black', 'france'],
  ['porto', 'HC Briefmarke', 'Porto', 'Porto', 'portugal', 'blue white', 'france'],
  ['goeteborg', 'Zimt Elche', 'Göteborg', 'Gothenburg', 'sweden', 'yellow black', 'denmark'],
];
export const FINAL_HALL = 'germany'; // the hall of the final, where nobody is at home
// { id, name, city, cityEn, country, colours: [words], hall: countryId, place: 1..14 }
export const EURO_CLUBS = LIST.map(([id, name, city, cityEn, country, colours, hall], i) => ({ id, name, city, cityEn, country, colours: colours.split(' '), hall, place: i + 1 }));
const BY_ID = new Map(EURO_CLUBS.map((c) => [c.id, c])), ready = new Map();
export const euroClubOf = (id) => BY_ID.get(id) || null;

// A ready team in the form of TEAMS in teams.js, always the same object. null = no such team. Screens use clubTeam() of clubs.js, which knows all 68.
export function euroTeam(id) {
  const club = euroClubOf(id);
  if (club && !ready.has(id)) {
    const { short, pattern, crest, colors, spare, players } = lookOf(club);
    ready.set(id, { id, name: club.name, short, pattern, crest, colors, spare, players });
  }
  return ready.get(id) || null;
}
export const euroStyle = (id) => (euroClubOf(id) ? lookOf(euroClubOf(id)).style : 'balanced');
