// The 54 clubs of the league career. Names and order are approved in docs/career-teams.md, 18 for each league, the strongest first.
// Here is what the rules need. How a club looks and plays is in club-looks.js.
import { lookOf } from './club-looks.js';
import { euroClubOf, euroStyle, euroTeam } from './euro-clubs.js';
import { COUNTRIES } from './world.js';

// The strength of the clubs in each league, [weakest, strongest]. It is also the `level` of a match, see tune() in sim/tuning.js.
export const LEAGUE_LEVELS = { 1: [0.6, 1], 2: [0.3, 0.65], 3: [0, 0.35] };
export const LEAGUE_SIZE = 18;
export const OWN = 'own'; // id of the child's own team in a career

// id, name, city in German (the English one is in texts/career-common.js), colours
const LIST = [
  // league 1
  ['magdeburg', 'HC Halbkugel', 'Magdeburg', 'green red'],
  ['berlin', 'Hauptstadt Hunde', 'Berlin', 'green white'],
  ['kiel', 'HC Fjörde', 'Kiel', 'black white'],
  ['flensburg', 'HC Punktesammler', 'Flensburg', 'blue white red'],
  ['gummersbach', 'TV Gummibach', 'Gummersbach', 'blue white'],
  ['kassel', 'Kassel MT', 'Kassel', 'red white'],
  ['lemgo', 'HC Dicke Lippe', 'Lemgo', 'blue white'],
  ['mannheim', 'Neckar Miezen', 'Mannheim', 'yellow blue'],
  ['hannover', 'HC Leinen Los', 'Hannover', 'green black'],
  ['nuernberg', 'Franken Flitzer', 'Nürnberg', 'navy red'],
  ['stuttgart', 'TV Spätzle', 'Stuttgart', 'blue white'],
  ['eisenach', 'Wartburg Wichtel', 'Eisenach', 'blue yellow'],
  ['hamburg', 'HC Franzbrötchen', 'Hamburg', 'blue red'],
  ['goeppingen', 'HC Göppelgänger', 'Göppingen', 'green white'],
  ['wetzlar', 'Lahn Linsen', 'Wetzlar', 'green white'],
  ['wuppertal', 'Schwebe Schafe', 'Wuppertal', 'blue white'],
  ['bietigheim', 'Viadukt Igel', 'Bietigheim', 'blue white'],
  ['balingen', 'Alb Träumer', 'Balingen', 'red black'],
  // league 2
  ['leipzig', 'Lerchen Leipzig', 'Leipzig', 'green white'],
  ['dresden', 'Elbflorentiner', 'Dresden', 'navy yellow'],
  ['luebeck', 'Marzipan Möwen', 'Lübeck', 'red white'],
  ['potsdam', 'Schloss Spatzen', 'Potsdam', 'red white'],
  ['minden', 'Grün-Weiß Danke', 'Minden', 'green white'],
  ['hamm', 'Hammer Hämmer', 'Hamm', 'red white'],
  ['coburg', 'Veste Feste', 'Coburg', 'yellow black'],
  ['nordhorn', 'Nashorn Lingen', 'Nordhorn', 'red white'],
  ['essen', 'HC Mahlzeit', 'Essen', 'red black'],
  ['hagen', 'Hagebutten Hagen', 'Hagen', 'green yellow'],
  ['ludwigshafen', 'Pfalz Käuze', 'Ludwigshafen', 'red white'],
  ['luebbecke', 'Mühlen Mäuse', 'Lübbecke', 'red black'],
  ['dormagen', 'Zons Zwerge', 'Dormagen', 'red white'],
  ['huettenberg', 'TV Hüttenkäse', 'Hüttenberg', 'blue white'],
  ['aschaffenburg', 'TV Riesenwall', 'Aschaffenburg', 'blue white'],
  ['kreuztal', 'HC Fernweh', 'Kreuztal', 'red white'],
  ['emsdetten', 'Ems Enten', 'Emsdetten', 'blue yellow'],
  ['dessau', 'Propeller Biber', 'Dessau', 'red blue'],
  // league 3
  ['rostock', 'Kutter Krabben', 'Rostock', 'blue yellow'],
  ['aue', 'Aua Erzgebirge', 'Aue', 'purple white'],
  ['stralsund', 'HC Strahlsund', 'Stralsund', 'blue white'],
  ['braunschweig', 'Eulenspiegler', 'Braunschweig', 'blue yellow'],
  ['oranienburg', 'HC Orangenburg', 'Oranienburg', 'orange white'],
  ['hildesheim', 'Rosen Rabauken', 'Hildesheim', 'green yellow'],
  ['wilhelmshaven', 'Willis Hafen', 'Wilhelmshaven', 'yellow black'],
  ['aurich', 'Tee Titanen', 'Aurich', 'blue white'],
  ['bielefeld', 'HC Gibtsgarnicht', 'Bielefeld', 'red black'],
  ['krefeld', 'Samt Pfoten', 'Krefeld', 'black yellow'],
  ['saarlouis', 'Saar Schwenker', 'Saarlouis', 'red blue'],
  ['hanau', 'Grimm Grizzlys', 'Hanau', 'blue white'],
  ['gelnhausen', 'Barbarossa Bärte', 'Gelnhausen', 'red white'],
  ['koeln', 'Heinzelmännchen', 'Köln', 'red black'],
  ['konstanz', 'Bodensee Bojen', 'Konstanz', 'blue yellow'],
  ['wuerzburg', 'HC Würzig', 'Würzburg', 'green white'],
  ['heilbronn', 'Neckar Trauben', 'Heilbronn', 'red white'],
  ['pforzheim', 'Gold Hamster', 'Pforzheim', 'blue white'],
];
// { id, name, city, colours: [2 or 3 words], league: 1..3, place: 1..18, strength: 0..1 } at the start of a career
export const CLUBS = LIST.map(([id, name, city, colours], i) => {
  const league = Math.floor(i / LEAGUE_SIZE) + 1, place = (i % LEAGUE_SIZE) + 1, [low, high] = LEAGUE_LEVELS[league];
  return { id, name, city, colours: colours.split(' '), league, place, strength: Math.round((high - (high - low) * (place - 1) / (LEAGUE_SIZE - 1)) * 1000) / 1000 };
});
const BY_ID = new Map(CLUBS.map((c) => [c.id, c])), ready = new Map();
export const clubOf = (id) => BY_ID.get(id) || null;

// clubOf() knows only the 54 German clubs. The next three also know the 14 European teams of the Eurotops (euro-clubs.js).

// A club as a team in the form of TEAMS in teams.js, for dressTeams() and dressPair(). null = no such club
export function clubTeam(id) {
  const club = clubOf(id);
  if (club && !ready.has(id)) {
    const { short, pattern, crest, colors, spare, players } = lookOf(club);
    ready.set(id, { id, name: club.name, short, pattern, crest, colors, spare, players });
  }
  return ready.get(id) || euroTeam(id);
}
// How a club plays: a key of STYLES in sim/tuning.js.
export const clubStyle = (id) => (clubOf(id) ? lookOf(clubOf(id)).style : euroStyle(id));
// The hall of a team, until the clubs get their own stadiums: the German hall of the world trip.
// A hall from another country, for example the open stadium of Kenya for Heilbronn, only confuses. A European team borrows a hall too.
export const hallOf = (id) => euroClubOf(id)?.hall ?? COUNTRIES[0].id;
