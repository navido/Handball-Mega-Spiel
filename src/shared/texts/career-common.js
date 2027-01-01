// Texts that more than one screen of the league career uses. See i18n.js.
import { CLUBS } from '../clubs.js';

const ENGLISH = { koeln: 'Cologne', nuernberg: 'Nuremberg' }; // the other cities have the same name
const cities = (names = {}) => Object.fromEntries(CLUBS.map((c) => [`career.city.${c.id}`, names[c.id] || c.city]));

export default {
  de: {
    ...cities(),
    'career.menu': 'Karriere', 'career.back': 'Zurück',
    'career.league.1': '1. Liga', 'career.league.2': '2. Liga', 'career.league.3': '3. Liga',
    'career.place': 'Platz {n}', 'career.points': '{n} Punkte', 'career.seasonNr': 'Saison {n}', 'career.day': 'Spieltag {n} von {of}',
    'career.home': 'Heimspiel', 'career.away': 'Auswärtsspiel', 'career.ownTeam': 'Dein Team',
    'career.length': 'Wie lang?', 'career.teams': '{n} Teams', 'career.matches': '{n} Spiele', 'career.legs.1': 'einmal', 'career.legs.2': 'hin und zurück',
  },
  en: {
    ...cities(ENGLISH),
    'career.menu': 'Career', 'career.back': 'Back',
    'career.league.1': 'League 1', 'career.league.2': 'League 2', 'career.league.3': 'League 3',
    'career.place': 'Place {n}', 'career.points': '{n} points', 'career.seasonNr': 'Season {n}', 'career.day': 'Matchday {n} of {of}',
    'career.home': 'Home match', 'career.away': 'Away match', 'career.ownTeam': 'Your team',
    'career.length': 'How long?', 'career.teams': '{n} teams', 'career.matches': '{n} matches', 'career.legs.1': 'once', 'career.legs.2': 'home and away',
  },
};
