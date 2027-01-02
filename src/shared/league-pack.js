// The goals of the seven players of a team in as few letters as possible, for the saves of the league career. No DOM, no chance, no clock.
// A season with 34 matchdays has 918 matches. Written as plain numbers their scorers would need about 30 KB, like this it is 5 KB.
//
// How: all ways to share so many goals among seven players are counted in a fixed order, and only the number of the way is stored.
// The goals of the team are known from the result. So up to 8 goals need two letters, up to 20 goals three.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const SQUAD = 7;

// In how many ways can so many players share these goals?
function ways(goals, players) {
  let n = 1;
  for (let i = 1; i < players; i++) n = (n * (goals + i)) / i; // always a whole number
  return n;
}
const lengthOf = (goals) => { let n = 1; for (let room = LETTERS.length; room < ways(goals, SQUAD); room *= LETTERS.length) n++; return n; };

// counts: [7 numbers], goals of each player -> letters
export function pack(counts) {
  let rest = counts.reduce((a, b) => a + b, 0), n = 0, text = '';
  const length = lengthOf(rest);
  for (let i = 0; i < SQUAD - 1; i++) {
    for (let c = 0; c < counts[i]; c++) n += ways(rest - c, SQUAD - 1 - i);
    rest -= counts[i];
  }
  for (let i = 0; i < length; i++) { text = LETTERS[n % LETTERS.length] + text; n = Math.floor(n / LETTERS.length); }
  return text;
}
// text: the packed teams one after the other. goals: what each of them has scored. -> [[7 numbers] for each team], or null when they do not fit
export function unpack(text, goals) {
  if (typeof text !== 'string') return null;
  const teams = [];
  let at = 0;
  for (const all of goals) {
    const end = at + lengthOf(all), counts = [];
    let n = 0, rest = all;
    for (; at < end; at++) { const k = at < text.length ? LETTERS.indexOf(text[at]) : -1; if (k < 0) return null; n = n * LETTERS.length + k; }
    if (n >= ways(all, SQUAD)) return null;
    for (let i = 0; i < SQUAD - 1; i++) {
      let c = 0;
      for (let w = ways(rest, SQUAD - 1 - i); n >= w; w = ways(rest - c, SQUAD - 1 - i)) { n -= w; c++; }
      counts.push(c); rest -= c;
    }
    teams.push([...counts, rest]);
  }
  return at === text.length ? teams : null;
}
