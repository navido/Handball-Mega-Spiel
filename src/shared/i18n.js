// All texts of the game. Both languages must have the same keys (tests/unit/i18n.test.js).
export const TEXTS = {
  de: {
    'title.a': 'Handball', 'title.b': 'Mega Spiel',
    'menu.play': 'Spielen', 'menu.difficulty': 'Wie schwer?',
    'difficulty.easy': 'Leicht', 'difficulty.normal': 'Mittel', 'difficulty.hard': 'Schwer',
    'sound.on': 'Ton ist an', 'sound.off': 'Ton ist aus', 'language.label': 'Sprache',
    'hud.pause': 'Pause', 'hud.half': '{n}. Halbzeit', 'hud.halfShort': '{n}. Hälfte',
    'hud.score': '{home} {a}, {away} {b}', 'hud.out': '{name}: noch {s} Sekunden Pause',
    'turn.attack': 'Angriff', 'turn.defend': 'Abwehr', 'turn.save': 'Jetzt wischen!', 'turn.throw': 'Zieh und ziel!', 'turn.ready': 'Gleich halten!',
    'hint.pass': 'Tippe einen Mitspieler an: Pass!', 'hint.move': 'Linker Daumen: Lauf selbst!', 'hint.shoot': 'Rechts ziehen, zielen, loslassen: Wurf!',
    'hint.defend': 'Tippe den Gegner an: Ball holen!', 'hint.save': 'Wische zum Ball: Halten!',
    'msg.goal': 'TOR!', 'msg.goalBy': '{name} trifft!', 'msg.conceded': 'Tor für {team}', 'msg.concededSub': 'Jetzt bist du dran!',
    'msg.save': 'GEHALTEN!', 'msg.saveSub': 'Super, {name}!', 'msg.saveAway': 'Knapp gehalten!',
    'msg.post': 'Pfosten!', 'msg.miss': 'Vorbei!', 'msg.block': 'Geblockt!', 'msg.steal': 'Ball erobert!', 'msg.lost': 'Ball weg!',
    'msg.stop': 'Gestoppt!', 'msg.foul': 'Foul!', 'msg.suspension': 'Zeitstrafe', 'msg.suspensionSub': '{name} muss kurz raus',
    'msg.seven': 'SIEBENMETER!', 'msg.sevenUs': 'Du darfst werfen!', 'msg.sevenThem': 'Du bist im Tor!',
    'msg.kickoff': 'Los geht’s!',
    'pause.title': 'Pause', 'pause.resume': 'Weiter', 'pause.restart': 'Neu starten', 'common.menu': 'Menü',
    'half.title': 'Halbzeit', 'half.lead': 'Du führst! Weiter so!', 'half.draw': 'Alles offen!', 'half.behind': 'Das holst du noch auf!',
    'half.next': 'Weiter',
    'end.win': 'Gewonnen!', 'end.draw': 'Unentschieden!', 'end.loss': 'Gut gekämpft!',
    'end.winSub': 'Schaffst du das nochmal?', 'end.drawSub': 'Holst du jetzt den Sieg?', 'end.lossSub': 'Das nächste Spiel packst du!',
    'end.again': 'Nochmal!', 'end.stars': '{n} von 3 Sternen',
    'stat.goals': 'Tore', 'stat.saves': 'Gehalten', 'stat.steals': 'Ball erobert',
    'rotate.text': 'Dreh dein Handy quer!',
    'menu.team': 'Mein Team', 'team.title': 'Mein Team', 'team.tab.crest': 'Wappen', 'team.tab.kit': 'Trikot', 'team.tab.player': 'Figuren',
    'team.done': 'Fertig', 'team.undo': 'Zurücknehmen', 'team.dice': 'Würfeln', 'team.name': 'Name', 'team.playerName': 'Name der Figur',
    'team.shape': 'Form', 'team.symbol': 'Bild', 'team.color': 'Farbe', 'team.shirt': 'Trikot', 'team.accent': 'Farbe 2', 'team.pattern': 'Muster',
    'team.shorts': 'Hose', 'team.keeper': '{name}, im Tor', 'team.number': 'Nummer', 'team.less': 'Kleinere Nummer', 'team.more': 'Größere Nummer',
    'team.hairStyle': 'Frisur', 'team.hair': 'Haare', 'team.skin': 'Haut',
    'team.names': 'Blitzfüchse,Turbotiger,Feuerdrachen,Sturmadler,Wirbelwölfe,Superbären,Sternenlöwen,Donnerkatzen,Powerpandas,Flitzefrösche',
    'color.white': 'Weiß', 'color.yellow': 'Gelb', 'color.orange': 'Orange', 'color.red': 'Rot', 'color.pink': 'Rosa', 'color.purple': 'Lila',
    'color.blue': 'Blau', 'color.green': 'Grün', 'color.navy': 'Dunkelblau', 'shape.shield': 'Schild', 'shape.round': 'Kreis',
    'shape.hexagon': 'Sechseck', 'shape.banner': 'Fahne', 'symbol.bolt': 'Blitz', 'symbol.fox': 'Fuchs', 'symbol.shark': 'Hai', 'symbol.paw': 'Pfote',
    'symbol.star': 'Stern', 'symbol.crown': 'Krone', 'symbol.flame': 'Flamme', 'symbol.heart': 'Herz', 'pattern.sides': 'Streifen an der Seite',
    'pattern.stripes': 'Längsstreifen', 'pattern.hoops': 'Querstreifen', 'pattern.sash': 'Schräger Streifen', 'pattern.half': 'Halb und halb',
    'hair.short': 'Kurz', 'hair.curly': 'Locken', 'hair.long': 'Lang', 'hair.ponytail': 'Zopf', 'hair.bun': 'Dutt',
  },
  en: {
    'title.a': 'Handball', 'title.b': 'Mega Spiel',
    'menu.play': 'Play', 'menu.difficulty': 'How hard?',
    'difficulty.easy': 'Easy', 'difficulty.normal': 'Medium', 'difficulty.hard': 'Hard',
    'sound.on': 'Sound is on', 'sound.off': 'Sound is off', 'language.label': 'Language',
    'hud.pause': 'Pause', 'hud.half': 'Half {n}', 'hud.halfShort': 'Half {n}',
    'hud.score': '{home} {a}, {away} {b}', 'hud.out': '{name}: out for {s} more seconds',
    'turn.attack': 'Attack', 'turn.defend': 'Defend', 'turn.save': 'Swipe now!', 'turn.throw': 'Drag and aim!', 'turn.ready': 'Get ready!',
    'hint.pass': 'Tap a team-mate: pass!', 'hint.move': 'Left thumb: run!', 'hint.shoot': 'Drag on the right, aim, let go: shoot!',
    'hint.defend': 'Tap the opponent: get the ball!', 'hint.save': 'Swipe to the ball: save!',
    'msg.goal': 'GOAL!', 'msg.goalBy': '{name} scores!', 'msg.conceded': 'Goal for {team}', 'msg.concededSub': 'Now it’s your turn!',
    'msg.save': 'SAVED!', 'msg.saveSub': 'Great, {name}!', 'msg.saveAway': 'So close!',
    'msg.post': 'Post!', 'msg.miss': 'Just wide!', 'msg.block': 'Blocked!', 'msg.steal': 'You got the ball!', 'msg.lost': 'Ball lost!',
    'msg.stop': 'Stopped!', 'msg.foul': 'Foul!', 'msg.suspension': 'Time penalty', 'msg.suspensionSub': '{name} has to sit out',
    'msg.seven': 'PENALTY!', 'msg.sevenUs': 'You take the throw!', 'msg.sevenThem': 'You are in goal!',
    'msg.kickoff': 'Here we go!',
    'pause.title': 'Pause', 'pause.resume': 'Continue', 'pause.restart': 'Restart', 'common.menu': 'Menu',
    'half.title': 'Half-time', 'half.lead': 'You are ahead! Keep going!', 'half.draw': 'It’s all level!', 'half.behind': 'You can still catch up!',
    'half.next': 'Continue',
    'end.win': 'You win!', 'end.draw': 'It’s a draw!', 'end.loss': 'Well played!',
    'end.winSub': 'Can you do it again?', 'end.drawSub': 'Can you win the next one?', 'end.lossSub': 'You’ll get the next one!',
    'end.again': 'Play again!', 'end.stars': '{n} of 3 stars',
    'stat.goals': 'Goals', 'stat.saves': 'Saves', 'stat.steals': 'Balls won',
    'rotate.text': 'Turn your phone sideways!',
    'menu.team': 'My team', 'team.title': 'My team', 'team.tab.crest': 'Crest', 'team.tab.kit': 'Kit', 'team.tab.player': 'Players',
    'team.done': 'Done', 'team.undo': 'Undo', 'team.dice': 'Roll the dice', 'team.name': 'Name', 'team.playerName': 'Player name',
    'team.shape': 'Shape', 'team.symbol': 'Picture', 'team.color': 'Colour', 'team.shirt': 'Shirt', 'team.accent': 'Colour 2',
    'team.pattern': 'Pattern', 'team.shorts': 'Shorts', 'team.keeper': '{name}, in goal', 'team.number': 'Number', 'team.less': 'Lower number',
    'team.more': 'Higher number', 'team.hairStyle': 'Style', 'team.hair': 'Hair', 'team.skin': 'Skin',
    'team.names': 'Flash Foxes,Turbo Tigers,Fire Dragons,Storm Eagles,Wild Wolves,Super Bears,Star Lions,Thunder Cats,Power Pandas,Speedy Frogs',
    'color.white': 'White', 'color.yellow': 'Yellow', 'color.orange': 'Orange', 'color.red': 'Red', 'color.pink': 'Pink', 'color.purple': 'Purple',
    'color.blue': 'Blue', 'color.green': 'Green', 'color.navy': 'Dark blue', 'shape.shield': 'Shield', 'shape.round': 'Circle',
    'shape.hexagon': 'Hexagon', 'shape.banner': 'Flag', 'symbol.bolt': 'Lightning', 'symbol.fox': 'Fox', 'symbol.shark': 'Shark', 'symbol.paw': 'Paw',
    'symbol.star': 'Star', 'symbol.crown': 'Crown', 'symbol.flame': 'Flame', 'symbol.heart': 'Heart', 'pattern.sides': 'Side stripes',
    'pattern.stripes': 'Stripes', 'pattern.hoops': 'Hoops', 'pattern.sash': 'Sash', 'pattern.half': 'Half and half', 'hair.short': 'Short',
    'hair.curly': 'Curly', 'hair.long': 'Long', 'hair.ponytail': 'Ponytail', 'hair.bun': 'Bun',
  },
};

// German is the default. Only an English device starts in English.
export function detectLanguage(tag = globalThis.navigator?.language) {
  return /^en\b/i.test(tag || '') ? 'en' : 'de';
}

let language = detectLanguage();
export const getLanguage = () => language;
export function setLanguage(lang) { if (TEXTS[lang]) language = lang; return language; }

export function t(key, vars = {}) {
  const text = TEXTS[language][key] ?? TEXTS.de[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}
