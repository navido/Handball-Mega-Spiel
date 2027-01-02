// Texts that more than one screen of the league career uses. See i18n.js.
import { CLUBS } from '../clubs.js';
import { EURO_CLUBS } from '../euro-clubs.js';

const ENGLISH = { koeln: 'Cologne', nuernberg: 'Nuremberg' }; // the other cities have the same name
const cities = (names = {}) => Object.fromEntries(CLUBS.map((c) => [`career.city.${c.id}`, names[c.id] || c.city]));
const europe = (key) => Object.fromEntries(EURO_CLUBS.map((c) => [`career.city.${c.id}`, c[key]]));

export default {
  de: {
    ...cities(), ...europe('city'),
    'career.leagues': 'Welche Liga?', 'career.leagueMine': '{league}, deine Liga',
    'career.menu': 'Karriere', 'career.back': 'Zurück',
    'career.league.1': '1. Liga', 'career.league.2': '2. Liga', 'career.league.3': '3. Liga',
    'career.place': 'Platz {n}', 'career.points': '{n} Punkte', 'career.seasonNr': 'Saison {n}', 'career.day': 'Spieltag {n} von {of}',
    'career.home': 'Heimspiel', 'career.away': 'Auswärtsspiel', 'career.ownTeam': 'Dein Team',
    'career.leave': 'Aufhören', 'career.toTable': 'Zur Tabelle',
    'career.end.win': '2 Punkte für dein Team!', 'career.end.draw': '1 Punkt für dein Team!', 'career.end.loss': 'Das nächste Spiel packst du!',
    // the Eurotops: round 1..6, and what the end card says after a match
    'career.cup': 'Eurotops', 'career.round.1': 'Gruppe, Spiel 1', 'career.round.2': 'Gruppe, Spiel 2', 'career.round.3': 'Gruppe, Spiel 3', 'career.round.4': 'Viertelfinale', 'career.round.5': 'Halbfinale', 'career.round.6': 'Finale',
    'career.finalIn': 'Finale in {city}', 'career.toCup': 'Zum Pokal!', 'career.toEuro': 'Zu den Eurotops', 'career.shootout': 'Siebenmeter: {a} zu {b}', 'career.pens': '{a} : {b} im Siebenmeterwerfen',
    'career.end.next': 'Weiter! Jetzt kommt: {round}', 'career.end.out': 'Du bist raus. Stark gespielt!', 'career.end.cup': 'Du hast die Eurotops gewonnen!',
    // how full the stadium of the child is, in percent
    'career.fans': 'Fans: {n}', 'career.percent': '{n} %', 'career.fansUp': 'Neue Fans!', 'career.fansFull': 'Ausverkauft!',
    'career.length': 'Wie lang?', 'career.teams': '{n} Teams', 'career.matches': '{n} Spiele', 'career.legs.1': 'einmal', 'career.legs.2': 'hin und zurück',
  },
  en: {
    ...cities(ENGLISH), ...europe('cityEn'),
    'career.leagues': 'Which league?', 'career.leagueMine': '{league}, your league',
    'career.menu': 'Career', 'career.back': 'Back',
    'career.league.1': 'League 1', 'career.league.2': 'League 2', 'career.league.3': 'League 3',
    'career.place': 'Place {n}', 'career.points': '{n} points', 'career.seasonNr': 'Season {n}', 'career.day': 'Matchday {n} of {of}',
    'career.home': 'Home match', 'career.away': 'Away match', 'career.ownTeam': 'Your team',
    'career.leave': 'Stop', 'career.toTable': 'To the table',
    'career.end.win': '2 points for your team!', 'career.end.draw': '1 point for your team!', 'career.end.loss': 'You’ll get the next one!',
    'career.cup': 'Eurotops', 'career.round.1': 'Group, match 1', 'career.round.2': 'Group, match 2', 'career.round.3': 'Group, match 3', 'career.round.4': 'Quarter-final', 'career.round.5': 'Semi-final', 'career.round.6': 'Final',
    'career.finalIn': 'Final in {city}', 'career.toCup': 'To the cup!', 'career.toEuro': 'To the Eurotops', 'career.shootout': 'Penalties: {a} to {b}', 'career.pens': '{a} : {b} on penalties',
    'career.end.next': 'You go on! Next: {round}', 'career.end.out': 'You are out. Well played!', 'career.end.cup': 'You have won the Eurotops!',
    'career.fans': 'Fans: {n}', 'career.percent': '{n}%', 'career.fansUp': 'New fans!', 'career.fansFull': 'Sold out!',
    'career.length': 'How long?', 'career.teams': '{n} teams', 'career.matches': '{n} matches', 'career.legs.1': 'once', 'career.legs.2': 'home and away',
  },
};
