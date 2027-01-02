// The child's own team: the saved form, its checks, and the step from there to a team that can play.
//
// Saved form: { name, crest: { shape, symbol, color }, kit: { shirt, accent, shorts, pattern },
//               players: [7 x { name, nr, look: { skin, hair, hairStyle } }] }   colours are names from PALETTE
import { TEAMS } from './teams.js';
import { SHAPES, SYMBOLS } from './crest.js';
import { tooClose } from './color.js';

export const PALETTE = {
  white: '#ffffff', yellow: '#ffd23f', orange: '#ff7a1a', red: '#e0313d', pink: '#ff6fb1',
  purple: '#7a3fc4', blue: '#1478d4', green: '#1f9d55', navy: '#1f2a5a',
};
export const PATTERNS = ['sides', 'stripes', 'hoops', 'sash', 'half', 'stars', 'dots', 'checks', 'zigzag'];
export const HAIR_STYLES = ['short', 'curly', 'long', 'ponytail', 'bun'];
export const SKINS = ['#f7d7bd', '#f3c9a5', '#e0a679', '#c68a5e', '#a86f48', '#8d5a3b', '#5d3a26'];
export const HAIR_COLORS = ['#17120f', '#3a2414', '#5a3820', '#b5502a', '#d9a441', '#e8579b', '#3d8bfd'];
export const TEAM_NAME_MAX = 14, PLAYER_NAME_MAX = 9, NR_MAX = 99;

export function defaultTeam() {
  const t = TEAMS.blitz;
  return {
    name: t.name, crest: { shape: 'shield', symbol: 'bolt', color: 'navy' },
    kit: { shirt: 'orange', accent: 'white', shorts: 'navy', pattern: 'sides' },
    players: t.players.map((p) => ({ name: p.name, nr: p.nr, look: { ...p.look } })),
  };
}

// Letters of all languages, digits and a few signs. A name without a letter or digit is no name.
export function cleanName(value, max, fallback) {
  const s = [...String(typeof value === 'string' ? value : '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .!'’-]/gu, '').replace(/ +/g, ' ').trim()].slice(0, max).join('').trim();
  return /[\p{L}\p{N}]/u.test(s) ? s : fallback;
}

// Next free shirt number in this direction, 1 to 99.
export function nextNumber(players, index, step) {
  const used = new Set(players.filter((_, i) => i !== index).map((p) => p.nr));
  let nr = players[index].nr;
  do nr = ((nr - 1 + step + NR_MAX) % NR_MAX) + 1; while (used.has(nr));
  return nr;
}

// Accepts anything, for example old or broken saved data, and returns a complete valid team.
export function cleanTeam(raw) {
  const base = defaultTeam(), src = raw && typeof raw === 'object' ? raw : {};
  const has = (list, v) => (Array.isArray(list) ? list.includes(v) : typeof v === 'string' && Object.prototype.hasOwnProperty.call(list, v));
  const pick = (list, v, fallback) => (has(list, v) ? v : fallback);
  const players = [];
  base.players.forEach((d, i) => {
    const p = src.players?.[i] || {}, look = p.look || {};
    const free = (n) => Number.isInteger(n) && n >= 1 && n <= NR_MAX && !players.some((q) => q.nr === n);
    let nr = free(p.nr) ? p.nr : d.nr;
    while (!free(nr)) nr = (nr % NR_MAX) + 1;
    players.push({
      name: cleanName(p.name, PLAYER_NAME_MAX, d.name), nr,
      look: { skin: pick(SKINS, look.skin, d.look.skin), hair: pick(HAIR_COLORS, look.hair, d.look.hair), hairStyle: pick(HAIR_STYLES, look.hairStyle, d.look.hairStyle) },
    });
  });
  return {
    name: cleanName(src.name, TEAM_NAME_MAX, base.name),
    crest: { shape: pick(SHAPES, src.crest?.shape, base.crest.shape), symbol: pick(SYMBOLS, src.crest?.symbol, base.crest.symbol), color: pick(PALETTE, src.crest?.color, base.crest.color) },
    kit: {
      shirt: pick(PALETTE, src.kit?.shirt, base.kit.shirt), accent: pick(PALETTE, src.kit?.accent, base.kit.accent),
      shorts: pick(PALETTE, src.kit?.shorts, base.kit.shorts), pattern: pick(PATTERNS, src.kit?.pattern, base.kit.pattern),
    },
    players,
  };
}

const shortOf = (name) => [...name.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase()].slice(0, 3).join('');
const KEEPERS = [PALETTE.yellow, '#35c26b', PALETTE.pink, PALETTE.purple, PALETTE.orange];
const keeperColor = (first, avoid) => [first, ...KEEPERS].find((c) => !avoid.some((a) => tooClose(a, c, 180)));

// Saved team -> a ready team, in the same form as an entry of TEAMS.
export function readyTeam(saved) {
  const color = (name) => PALETTE[name];
  return {
    id: 'own', name: saved.name, short: shortOf(saved.name), pattern: saved.kit.pattern,
    crest: { ...saved.crest, color: color(saved.crest.color) },
    colors: { shirt: color(saved.kit.shirt), shorts: color(saved.kit.shorts), accent: color(saved.kit.accent), keeper: PALETTE.yellow },
    players: saved.players,
  };
}

// Saved team + opponent -> [home, away], ready for sim, view and UI.
export const dressTeams = (saved, opponent) => dressPair(readyTeam(saved), opponent);

// The same with two ready teams, for example two clubs of the league career. The child is always the first one and keeps its kit.
// The opponent changes its shirts when they look like the child's. Each keeper stands out from all others.
export function dressPair(own, opponent) {
  const { shirt, accent } = own.colors, kits = [opponent.colors, ...(opponent.spare || [])];
  // with a large pattern the second colour counts as well
  const seen = own.pattern === 'sides' ? [shirt] : [shirt, accent];
  const away = kits.find((k) => !seen.some((c) => tooClose(c, k.shirt))) || kits.find((k) => !tooClose(shirt, k.shirt)) || kits[0];
  const keeper = keeperColor(own.colors.keeper, [shirt, away.shirt]);
  return [{ ...own, colors: { ...own.colors, keeper } }, { ...opponent, colors: { ...away, keeper: keeperColor(away.keeper, [shirt, away.shirt, keeper]) } }];
}

// The saved team of the child on the other phone as an opponent for dressTeams(). own = name of the team on this phone.
export function rivalTeam(raw, own) {
  const t = cleanTeam(raw), [shirt, accent, shorts] = [t.kit.shirt, t.kit.accent, t.kit.shorts].map((c) => PALETTE[c]);
  const name = t.name === own ? `${t.name} 2` : t.name;
  const kit = (s, a) => ({ shirt: s, shorts, accent: a, keeper: PALETTE.green });
  return {
    id: 'rival', name, short: name === t.name ? shortOf(name) : `${shortOf(name).slice(0, 2)}2`, pattern: t.kit.pattern,
    crest: { ...t.crest, color: PALETTE[t.crest.color] }, players: t.players, colors: kit(shirt, accent),
    spare: [...(accent === shirt ? [] : [kit(accent, shirt)]), kit(PALETTE.white, PALETTE.navy), kit(PALETTE.navy, PALETTE.white), kit(PALETTE.yellow, PALETTE.navy)],
  };
}

// Dice. part: 'crest' | 'kit' | 'player'. names: possible team names. symbols, patterns: what is unlocked. random: () => 0..1
export function shuffle(team, part, { index = 0, names = [], symbols = SYMBOLS, patterns = PATTERNS, random = Math.random } = {}) {
  const any = (list, not) => { const l = (Array.isArray(list) ? list : Object.keys(list)).filter((v) => v !== not); return l[Math.floor(random() * l.length)]; };
  if (part === 'crest') {
    return cleanTeam({ ...team, name: any(names, team.name), crest: { shape: any(SHAPES), symbol: any(symbols, team.crest.symbol), color: any(PALETTE) } });
  }
  if (part === 'kit') {
    const shirt = any(PALETTE, team.kit.shirt);
    return cleanTeam({ ...team, kit: { shirt, accent: any(PALETTE, shirt), shorts: any(PALETTE), pattern: any(patterns) } });
  }
  const look = { skin: any(SKINS), hair: any(HAIR_COLORS), hairStyle: any(HAIR_STYLES, team.players[index].look.hairStyle) };
  return cleanTeam({ ...team, players: team.players.map((p, i) => (i === index ? { ...p, look } : p)) });
}
