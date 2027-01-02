// Texts that more than one screen of the league career uses. See i18n.js.
import { CLUBS } from '../clubs.js';

const ENGLISH = { koeln: 'Cologne', nuernberg: 'Nuremberg' }; // the other cities have the same name
const cities = (names = {}) => Object.fromEntries(CLUBS.map((c) => [`career.city.${c.id}`, names[c.id] || c.city]));

export default {
  de: {
    ...cities(),
    'career.leagues': 'Welche Liga?', 'career.leagueMine': '{league}, deine Liga',
    'career.menu': 'Karriere', 'career.back': 'Zurück',
    'career.league.1': '1. Liga', 'career.league.2': '2. Liga', 'career.league.3': '3. Liga',
    'career.place': 'Platz {n}', 'career.points': '{n} Punkte', 'career.seasonNr': 'Saison {n}', 'career.day': 'Spieltag {n} von {of}',
    'career.home': 'Heimspiel', 'career.away': 'Auswärtsspiel', 'career.ownTeam': 'Dein Team',
    'career.arena': 'Arena {city}', 'career.ownArena': 'Deine Arena', 'career.leave': 'Aufhören', 'career.toTable': 'Zur Tabelle',
    'career.end.win': '2 Punkte für dein Team!', 'career.end.draw': '1 Punkt für dein Team!', 'career.end.loss': 'Das nächste Spiel packst du!',
    'career.length': 'Wie lang?', 'career.teams': '{n} Teams', 'career.matches': '{n} Spiele', 'career.legs.1': 'einmal', 'career.legs.2': 'hin und zurück',
  },
  en: {
    ...cities(ENGLISH),
    'career.leagues': 'Which league?', 'career.leagueMine': '{league}, your league',
    'career.menu': 'Career', 'career.back': 'Back',
    'career.league.1': 'League 1', 'career.league.2': 'League 2', 'career.league.3': 'League 3',
    'career.place': 'Place {n}', 'career.points': '{n} points', 'career.seasonNr': 'Season {n}', 'career.day': 'Matchday {n} of {of}',
    'career.home': 'Home match', 'career.away': 'Away match', 'career.ownTeam': 'Your team',
    'career.arena': '{city} Arena', 'career.ownArena': 'Your arena', 'career.leave': 'Stop', 'career.toTable': 'To the table',
    'career.end.win': '2 points for your team!', 'career.end.draw': '1 point for your team!', 'career.end.loss': 'You’ll get the next one!',
    'career.length': 'How long?', 'career.teams': '{n} teams', 'career.matches': '{n} matches', 'career.legs.1': 'once', 'career.legs.2': 'home and away',
  },
};
