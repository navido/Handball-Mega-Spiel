// All texts of the game. Both languages must have the same keys (tests/unit/i18n.test.js).
export const TEXTS = {
  de: {
    'title.a': 'Handball', 'title.b': 'Mega Spiel',
    'menu.play': 'Spielen', 'menu.difficulty': 'Wie schwer?',
    'difficulty.easy': 'Leicht', 'difficulty.normal': 'Mittel', 'difficulty.hard': 'Schwer',
    'sound.on': 'Ton ist an', 'sound.off': 'Ton ist aus', 'language.label': 'Sprache',
    'hud.pause': 'Pause', 'hud.half': '{n}. Halbzeit', 'hud.halfShort': '{n}. Hälfte',
    'hud.score': '{home} {a}, {away} {b}', 'hud.out': '{name}: noch {s} Sekunden Pause',
    'turn.attack': 'Angriff', 'turn.defend': 'Abwehr', 'turn.save': 'Jetzt wischen!', 'turn.throw': 'Wisch zum Tor!', 'turn.ready': 'Gleich halten!',
    'hint.pass': 'Tippe einen Mitspieler an: Pass!', 'hint.shoot': 'Wische zum Tor: Wurf!',
    'hint.defend': 'Tippe den Gegner an: Ball holen!', 'hint.save': 'Wische zum Ball: Halten!',
    'msg.goal': 'TOR!', 'msg.goalBy': '{name} trifft!', 'msg.conceded': 'Tor für {team}', 'msg.concededSub': 'Jetzt bist du dran!',
    'msg.save': 'GEHALTEN!', 'msg.saveSub': 'Super, {name}!', 'msg.saveAway': 'Knapp gehalten!',
    'msg.post': 'Pfosten!', 'msg.miss': 'Vorbei!', 'msg.block': 'Geblockt!', 'msg.steal': 'Ball erobert!', 'msg.lost': 'Ball weg!',
    'msg.foul': 'Foul!', 'msg.suspension': 'Zeitstrafe', 'msg.suspensionSub': '{name} muss kurz raus',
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
  },
  en: {
    'title.a': 'Handball', 'title.b': 'Mega Spiel',
    'menu.play': 'Play', 'menu.difficulty': 'How hard?',
    'difficulty.easy': 'Easy', 'difficulty.normal': 'Medium', 'difficulty.hard': 'Hard',
    'sound.on': 'Sound is on', 'sound.off': 'Sound is off', 'language.label': 'Language',
    'hud.pause': 'Pause', 'hud.half': 'Half {n}', 'hud.halfShort': 'Half {n}',
    'hud.score': '{home} {a}, {away} {b}', 'hud.out': '{name}: out for {s} more seconds',
    'turn.attack': 'Attack', 'turn.defend': 'Defend', 'turn.save': 'Swipe now!', 'turn.throw': 'Swipe to throw!', 'turn.ready': 'Get ready!',
    'hint.pass': 'Tap a team-mate: pass!', 'hint.shoot': 'Swipe at the goal: shoot!',
    'hint.defend': 'Tap the opponent: get the ball!', 'hint.save': 'Swipe to the ball: save!',
    'msg.goal': 'GOAL!', 'msg.goalBy': '{name} scores!', 'msg.conceded': 'Goal for {team}', 'msg.concededSub': 'Now it’s your turn!',
    'msg.save': 'SAVED!', 'msg.saveSub': 'Great, {name}!', 'msg.saveAway': 'So close!',
    'msg.post': 'Post!', 'msg.miss': 'Just wide!', 'msg.block': 'Blocked!', 'msg.steal': 'You got the ball!', 'msg.lost': 'Ball lost!',
    'msg.foul': 'Foul!', 'msg.suspension': 'Time penalty', 'msg.suspensionSub': '{name} has to sit out',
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
