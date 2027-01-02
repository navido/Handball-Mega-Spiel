// The rules of the league career: three leagues, fixtures, results, tables, promotion and relegation. No DOM, no Math.random, no clock.
// Every function leaves its arguments alone and returns something new. See docs/architecture.md, "League career".
//
// Saved form of all careers: { version: 1, slots: [3 x career | null] }. A career:
//   { team: clubId | 'own', seed, difficulty,
//     teams: 10 | 18, legs: 1 | 2,                     length of the running season
//     leagues: [3 x [18 ids]],                         seats, the best first. The first `teams` of each league play, the others rest and wait in a queue
//     clubs: { id: { strength: 0..1 } },
//     fans: 0..1,                                      how full the stadium of the child is, see league-fans.js
//     season: { nr, lists: [3 x [ids]],                who plays, in the order of the draw
//               plan: [day][match] = [home, away],     places in `lists`, the same plan for all three leagues
//               results: [day][league - 1][match] = [goals of home, goals of away],       only the days that were played
//               scorers: [day] = [3 x text] | null,    who has scored, see league-pack.js. null = nobody knows, for example in a save of version 5.5
//               euro: cup | null },                    the Eurotops of this season, see euro.js. null only in the running season of a save of version 5.6 or older
//     history: [{ season, league, place, teams, legs, difficulty, mark,                   one entry for each finished season
//                 euro?: { winner: id, stage: one of STAGES | null },                     who has won the Eurotops, and how far the child has come. null = it was not in it
//                 best?: { player: 0..6, goals } }] }                                     the best scorer of the child's team in this season of the league
import { createRng } from './rng.js';
import { CLUBS, clubOf, clubStyle, LEAGUE_LEVELS, LEAGUE_SIZE, OWN } from './clubs.js';
import { FORM_DAYS, withForm } from './league-form.js';
import { cleanCup, cupRound, cupStatus, cupWinner, drawCup, euroDays, finalCity, GERMANS, isCupOver, isIn, playRound, ROUNDS, roundsPlayed, STAGES, winnerOfMatch } from './euro.js';
import { EURO_CLUBS, euroClubOf } from './euro-clubs.js';
import { euroLevelIn } from './euro-sim.js';
import { afterMatch, afterSeason, FANS, fillOf, isFans } from './league-fans.js';
import { grow } from './league-growth.js';
import { pack, SQUAD, unpack } from './league-pack.js';
import { drawScorers, rankScorers } from './league-scorers.js';
import { simulate } from './league-sim.js';
import { STARS } from './world.js';

export const CAREER_KEY = 'handball-mega-spiel-career-1';
export const SLOTS = 3;
export const LEAGUES = [1, 2, 3];
// The four lengths of a season, the shortest first. minutes: about 4 for each match.
export const LENGTHS = [[10, 1], [18, 1], [10, 2], [18, 2]].map(([teams, legs]) => ({ id: `${teams}x${legs}`, teams, legs, matches: (teams - 1) * legs, minutes: { 9: 35, 17: 70, 18: 70, 34: 135 }[(teams - 1) * legs] }));
export const MARKS = ['champion', 'up', 'down', 'stay'];
const MOVE = 2; // so many go up and down between two leagues
const SHORT = 10; // teams in the small form of a league

const mix = (...numbers) => numbers.reduce((h, n) => { const x = Math.imul(h ^ n, 0x9e3779b1); return x ^ (x >>> 15); }, 0x51f15e) >>> 0;
const shuffled = (list, rng) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const isLength = (teams, legs) => LENGTHS.some((l) => l.teams === teams && l.legs === legs);
const lengthFrom = (raw, old = LENGTHS[0]) => { const { teams, legs } = isLength(raw?.teams, raw?.legs) ? raw : old; return { teams, legs }; };
const difficultyFrom = (d, old = 'easy') => (typeof d === 'string' && Object.hasOwn(STARS, d) ? d : old);

// Circle method: everybody meets everybody once, and home and away take turns. With 2 legs the second half mirrors the first.
export function fixtures(teams, legs = 1) {
  const n = teams - 1, place = (i) => ((i % n) + n) % n;
  const first = Array.from({ length: n }, (_, day) => {
    const pairs = [day % 2 ? [n, day] : [day, n]];
    for (let k = 1; k < teams / 2; k++) pairs.push(k % 2 ? [place(day + k), place(day - k)] : [place(day - k), place(day + k)]);
    return pairs;
  });
  return legs === 2 ? [...first, ...first.map((day) => day.map(([h, a]) => [a, h]))] : first;
}

// The child's team never rests: it gets the last seat that plays, the others move back by one.
function seatChild(list, team, teams) {
  const i = list.indexOf(team);
  if (i < teams) return list;
  const others = list.filter((id) => id !== team);
  return [...others.slice(0, teams - 1), team, ...others.slice(teams - 1)];
}
// Who has changed the league plays as strong as the new league allows. So every league stays stronger than the one below.
const settle = (leagues, clubs) => Object.fromEntries(leagues.flatMap((list, i) => list.map((id) => {
  const [low, high] = LEAGUE_LEVELS[i + 1], s = clubs?.[id]?.strength;
  return [id, { strength: Math.round(Math.min(high, Math.max(low, Number.isFinite(s) ? s : clubOf(id)?.strength ?? low)) * 1000) / 1000 }];
})));
function newSeason(base, nr) {
  const { seed, teams, legs, leagues } = base, rng = createRng(mix(seed, nr, 0));
  const season = { nr, lists: leagues.map((list) => shuffled(list.slice(0, teams), rng)), plan: fixtures(teams, legs), results: [], scorers: [], euro: null };
  return { ...season, euro: drawEuro({ ...base, season }) };
}

// choice: { team, teams, legs, difficulty, seed }. Everyone starts in league 3.
export function createCareer(choice) {
  const team = choice.team === OWN || clubOf(choice.team) ? choice.team : OWN, { teams, legs } = lengthFrom(choice), last = LEAGUES.length - 1;
  const leagues = LEAGUES.map((l) => CLUBS.filter((c) => c.league === l).map((c) => c.id)), from = leagues.findIndex((list) => list.includes(team));
  if (from < 0) leagues[last][LEAGUE_SIZE - 1] = team; // the own team: the last club leaves the career
  else if (from < last) { leagues[from][leagues[from].indexOf(team)] = leagues[last][0]; leagues[last][0] = team; }
  leagues[last] = seatChild(leagues[last], team, teams);
  const base = { team, seed: choice.seed >>> 0, difficulty: difficultyFrom(choice.difficulty), teams, legs, leagues, clubs: settle(leagues, null), fans: FANS.start };
  return { ...base, season: newSeason(base, 1), history: [] };
}
// The child may change it between two matches.
export const setDifficulty = (career, difficulty) => ({ ...career, difficulty: difficultyFrom(difficulty, career.difficulty) });

// Days count from 1. `played` is the number of finished matchdays.
export const matchdays = (career) => career.season.plan.length;
export const played = (career) => career.season.results.length;
export const isOver = (career) => played(career) >= matchdays(career);
// The league of a team in this season, also when it rests. 0 = not in this career
export const leagueOf = (career, id = career.team) => career.leagues.findIndex((list) => list.includes(id)) + 1;

// How strong a club plays in this season, as `level` of createMatch(). The clubs of a league always fill the whole range of
// LEAGUE_LEVELS, also with 10 teams: the weakest one is always easy for its league. The child's team counts as the middle.
export function levelOf(career, id) {
  const league = leagueOf(career, id) || LEAGUES.length, [low, high] = LEAGUE_LEVELS[league];
  const all = career.season.lists[league - 1].filter((c) => c !== career.team).map((c) => career.clubs[c].strength), least = Math.min(...all), most = Math.max(...all);
  const q = id === career.team || most - least < 1e-9 ? 0.5 : (career.clubs[id].strength - least) / (most - least);
  return low + (high - low) * Math.min(1, Math.max(0, q));
}

// --- The Eurotops inside of a career. The rules of the cup itself are in euro.js ---

// The German clubs of this season's cup. The seats of league 1 follow the last table, so they are the first two. In season 1 there was none: the strongest.
function germansOf({ leagues, clubs, teams, season }) {
  const list = leagues[0].slice(0, teams);
  return (season.nr === 1 ? list.sort((a, b) => clubs[b].strength - clubs[a].strength) : list).slice(0, GERMANS);
}
// The European teams have other good years in every career, see euro-sim.js.
const euroLevelOf = (career, id) => (euroClubOf(id) ? euroLevelIn(id, { seed: career.seed, nr: career.season.nr }) : levelOf(career, id));
const drawEuro = (career) => drawCup({ germans: germansOf(career), level: (id) => euroLevelOf(career, id), rng: createRng(mix(career.seed, career.season.nr, 0, 2)) });
// The round of the cup that comes before the next matchday, 0 = none
function dueRound({ season: { euro, plan, results } }) {
  return euro && !isCupOver(euro) && euroDays(plan.length)[roundsPlayed(euro)] <= results.length ? roundsPlayed(euro) + 1 : 0;
}
// The child's match in this round: { round, home, away, neutral, .. } | null
function euroMatch(career) {
  const round = dueRound(career), match = round && cupRound(career.season.euro, round).find((m) => m.home === career.team || m.away === career.team);
  return match ? { ...match, round } : null;
}
function playEuro(career, own = null) {
  const { season } = career, rng = createRng(mix(career.seed, season.nr, 0, 3, roundsPlayed(season.euro) + 1));
  return { ...career, season: { ...season, euro: playRound(season.euro, { level: (id) => euroLevelOf(career, id), rng, own }) } };
}
// Without the child the cup goes on by itself: all rounds up to today.
function settleEuro(career) {
  while (dueRound(career) && !euroMatch(career)) career = playEuro(career);
  return career;
}
// Does this team play in the Eurotops of this season? Also true when it is out already.
export const inEuro = (career, id = career.team) => !!career.season.euro && isIn(career.season.euro, id);

// score, shootout: [child, opponent]. Only when nextMatch() says 'euro', otherwise nothing changes. A draw in a knockout match needs a shoot-out.
export function recordEuro(career, score, shootout = null) {
  const match = !isOver(career) && euroMatch(career);
  if (!match) return career;
  const next = playEuro(career, { id: career.team, goals: [0, 1].map((i) => goals(score?.[i]) ?? 0), shootout });
  const winner = winnerOfMatch(cupRound(next.season.euro, match.round).find((m) => m.home === career.team || m.away === career.team));
  return settleEuro({ ...next, fans: afterMatch(career.fans, winner === career.team ? 'win' : winner ? 'loss' : 'draw') });
}
// The result of the child's next match, whatever it is. scorers count only in the league.
export const recordMatch = (career, { score, shootout = null, scorers = null }) => (nextMatch(career)?.competition === 'euro' ? recordEuro(career, score, shootout) : recordMatchday(career, score, scorers));

// The matches of a day, 1..matchdays(). goals is null before they are played.
// -> [{ home: id, away: id, goals: [home, away] | null, mine: the child plays }]
export function matchday(career, day, league = leagueOf(career)) {
  const { lists, plan, results } = career.season, list = lists[league - 1];
  return (plan[day - 1] || []).map(([h, a], i) => ({ home: list[h], away: list[a], goals: results[day - 1]?.[league - 1]?.[i] || null, mine: list[h] === career.team || list[a] === career.team }));
}

// What the next match of the child needs, or null when the season is over.
// competition: 'league' with day and of, or 'euro' with round (1..6), stage ('group' | 'quarter' | 'semi' | 'final') and neutral (the final: nobody is at home).
// knockout: a draw leads to a shoot-out.
// level, style, difficulty and help go to createMatch() as they are. There is no hidden help after defeats.
export function nextMatch(career) {
  if (isOver(career)) return null;
  const cup = euroMatch(career), day = played(career) + 1, { home, away } = cup || matchday(career, day).find((m) => m.mine), opponent = home === career.team ? away : home;
  const what = cup ? { competition: 'euro', round: cup.round, stage: ROUNDS[cup.round - 1], knockout: ROUNDS[cup.round - 1] !== 'group', neutral: cup.neutral } : { competition: 'league', day, of: matchdays(career), knockout: false, neutral: false };
  return { ...what, opponent, home: home === career.team, level: euroLevelOf(career, opponent), style: clubStyle(opponent), difficulty: career.difficulty, help: false };
}

// Who stands in the hall: the teams of the next match of the child, or of the last one when the season is over.
export function pairing(career) {
  const { home, away } = (!isOver(career) && euroMatch(career)) || matchday(career, Math.min(played(career) + 1, matchdays(career))).find((m) => m.mine);
  return { home, away, opponent: home === career.team ? away : home };
}

// The stadium of that match: { id, league: 1..3, fill: 0..1, neutral }. id = the club whose stadium it is, 'own' for the own team.
// league says how big it is. The Eurotops are always played in the big size of league 1. The final is in a city where neither team is at home.
export function arenaOf(career) {
  const { home } = pairing(career), cup = isOver(career) ? null : euroMatch(career), { team, season: { euro, nr } } = career, league = cup ? 1 : leagueOf(career);
  if (cup?.neutral) return { id: finalCity(euro, career.seed + nr), league, fill: 1, neutral: true };
  const guest = () => { const rows = table(career, leagueOf(career, home)); return fillOf(rows.find((r) => r.id === home).place, rows.length, league); };
  return { id: home, league, fill: home === team ? career.fans : euroClubOf(home) ? 1 - 0.2 * (euroClubOf(home).place - 1) / (EURO_CLUBS.length - 1) : guest(), neutral: false };
}

// The last matches of a team in this season for withForm(), the newest first.
function lastMatches(career, id, league) {
  const { lists, plan, results } = career.season, list = lists[league - 1], me = list.indexOf(id), last = [];
  for (let day = results.length - 1; day >= Math.max(0, results.length - FORM_DAYS); day--) {
    const match = plan[day].findIndex((pair) => pair.includes(me)), side = plan[day][match].indexOf(me), result = results[day][league - 1][match];
    last.push({ goals: result[side], against: result[1 - side], home: side === 0, opponent: levelOf(career, list[plan[day][match][1 - side]]) });
  }
  return last;
}

// A matchday of the league, also when a match of the Eurotops should come first: recordMatch() takes the right one.
// score: [child, opponent], like state.score of the sim. All other matches of the day are simulated and stored.
// scorers: [[7 numbers], [7 numbers]], the goals of each player in the match of the child, the child's team first. A team whose
// numbers do not add up to the score, or that is missing, gets scorers like in a simulated match.
export function recordMatchday(career, score, scorers = null) {
  if (isOver(career)) return career;
  const day = played(career) + 1, rng = createRng(mix(career.seed, career.season.nr, day)), [us, them] = [0, 1].map((i) => goals(score?.[i]) ?? 0);
  const today = (home, away, league) => { const [h, a] = [home, away].map((id) => withForm(levelOf(career, id), lastMatches(career, id, league))); return { home: h, away: a }; };
  const results = LEAGUES.map((league) => matchday(career, day, league).map(({ home, away, mine }) => (mine
    ? (home === career.team ? [us, them] : [them, us])
    : simulate({ ...today(home, away, league), rng, league }))));
  // Every match has its own chance for the scorers, so they never change a result.
  const packed = LEAGUES.map((league) => matchday(career, day, league).flatMap(({ home, away, mine }, i) => {
    const result = results[league - 1][i], drawn = drawScorers({ home, away, goals: result, rng: createRng(mix(career.seed, career.season.nr, day, league, i)), league });
    const real = !mine ? [] : home === career.team ? [scorers?.[0], scorers?.[1]] : [scorers?.[1], scorers?.[0]];
    return drawn.map((counts, side) => pack(addsUp(real[side], result[side]) ? real[side] : counts));
  }).join(''));
  const fans = afterMatch(career.fans, us > them ? 'win' : us < them ? 'loss' : 'draw');
  return settleEuro({ ...career, fans, season: { ...career.season, results: [...career.season.results, results], scorers: [...career.season.scorers, packed] } });
}
const addsUp = (counts, sum) => Array.isArray(counts) && counts.length === SQUAD && counts.every((n) => goals(n) !== null) && counts.reduce((a, b) => a + b, 0) === sum;
const goals = (n) => (Number.isInteger(n) && n >= 0 && n <= 99 ? n : null);

// Who has scored on a day: [match] = [[7 numbers], [7 numbers]], home first, in the order of matchday(). null = not played or not known
export function scorersOf(career, day, league = leagueOf(career)) {
  const text = career.season.scorers[day - 1]?.[league - 1], all = text === undefined ? null : unpack(text, career.season.results[day - 1][league - 1].flat());
  return all && career.season.plan[day - 1].map((_, i) => [all[2 * i], all[2 * i + 1]]);
}
// The top scorers of a league in this season, everybody with a goal. player: 0..6, the place in `players` of the team
// -> [{ place, id, player, goals, mine }], the best first. Days without known scorers are missing, see scorerDays()
export function topScorers(career, league = leagueOf(career)) {
  const matches = career.season.results.flatMap((_, i) => {
    const day = scorersOf(career, i + 1, league);
    return day ? matchday(career, i + 1, league).map(({ home, away }, k) => ({ home, away, scorers: day[k] })) : [];
  });
  return rankScorers({ matches, team: career.team });
}
// The best scorer of the child's team in this season -> { player, goals } | null
export function bestScorer(career) {
  const best = topScorers(career).find((r) => r.mine);
  return best ? { player: best.player, goals: best.goals } : null;
}
// How many matchdays of this season count for topScorers(). Less than played() in a season that began in version 5.5.
export const scorerDays = (career) => career.season.scorers.filter(Boolean).length;

// The table after so many days, normally now. table(career, league, played(career) - 1) is the one before the last matchday.
// -> [{ place, id, mine, played, wins, draws, losses, goalsFor, goalsAgainst, diff, points, zone: 'up' | 'down' | null }], the best first
export function table(career, league = leagueOf(career), days = played(career)) {
  const seats = career.leagues[league - 1];
  const rows = new Map(career.season.lists[league - 1].map((id) => [id, { place: 0, id, mine: id === career.team, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, diff: 0, points: 0, zone: null }]));
  for (let day = 1; day <= Math.min(days, played(career)); day++) for (const m of matchday(career, day, league)) {
    for (const [id, f, a] of [[m.home, m.goals[0], m.goals[1]], [m.away, m.goals[1], m.goals[0]]]) {
      const r = rows.get(id);
      r.played++; r.goalsFor += f; r.goalsAgainst += a; r.diff = r.goalsFor - r.goalsAgainst;
      r[f > a ? 'wins' : f < a ? 'losses' : 'draws']++; r.points = r.wins * 2 + r.draws;
    }
  }
  const list = [...rows.values()].sort((a, b) => b.points - a.points || b.diff - a.diff || b.goalsFor - a.goalsFor || seats.indexOf(a.id) - seats.indexOf(b.id));
  return list.map((r, i) => ({ ...r, place: i + 1, zone: league > 1 && i < MOVE ? 'up' : league < LEAGUES.length && i >= list.length - MOVE ? 'down' : null }));
}
// A career in a few words, for the list of the saves and for headlines.
export function overview(career) {
  const league = leagueOf(career), row = table(career, league).find((r) => r.mine);
  return { team: career.team, season: career.season.nr, league, place: row.place, points: row.points, played: played(career), of: matchdays(career), over: isOver(career) };
}

// What the end of the season brings, or null while it runs. The numbers 1..3 are the leagues that the clubs leave.
// -> { season, league, place, mark, nextLeague,  the child. mark: see MARKS, 'champion' = first in league 1
//      champion: id, up: { 2: [2 ids], 3: [2 ids] }, down: { 1: [2 ids], 2: [2 ids] },
//      rest: { 1: [2 ids], 2: .., 3: .. },       with 10 teams: the two lowest of each league who stay in it rest next season. Never the child
//      back: { 1: [2 ids], 2: .., 3: .. },       and the two who have waited longest play again. Both are empty with 18 teams
//      euro: { next: [2 ids], qualified: bool,   who plays in the Eurotops of the next season, and whether the child does
//              winner: id | null, stage: one of STAGES | null } }   the Eurotops of this season: who has won, how far the child has come
export function seasonEnd(career) {
  if (!isOver(career)) return null;
  const order = LEAGUES.map((l) => table(career, l).map((r) => r.id)), { team, teams } = career, league = leagueOf(career), place = order[league - 1].indexOf(team) + 1;
  const up = { 2: order[1].slice(0, MOVE), 3: order[2].slice(0, MOVE) }, down = { 1: order[0].slice(-MOVE), 2: order[1].slice(-MOVE) };
  const moving = new Set([up, down].flatMap((way) => Object.values(way).flat()));
  const turn = (pick) => Object.fromEntries(LEAGUES.map((l) => [l, pick(l - 1)]));
  const back = turn((i) => career.leagues[i].slice(teams, teams + MOVE)), rest = turn((i) => (teams < LEAGUE_SIZE ? order[i].filter((id) => id !== team && !moving.has(id)).slice(-MOVE) : []));
  const step = up[league]?.includes(team) ? -1 : down[league]?.includes(team) ? 1 : 0;
  const cup = career.season.euro, next = order[0].slice(0, GERMANS);
  const euro = { next, qualified: next.includes(team), winner: cup && cupWinner(cup), stage: cup && cupStatus(cup, team)?.stage || null };
  return { season: career.season.nr, league, place, mark: league === 1 && place === 1 ? 'champion' : step < 0 ? 'up' : step > 0 ? 'down' : 'stay', nextLeague: league + step, champion: order[0][0], up, down, rest, back, euro };
}

// choice: { teams, legs, difficulty }, all optional. The next season, or the same career while this one still runs.
export function nextSeason(career, choice = {}) {
  const end = seasonEnd(career);
  if (!end) return career;
  const { team, teams } = career, order = LEAGUES.map((l) => table(career, l).map((r) => r.id));
  // Seats of a league: from above, who stays by place, from below and out of the queue, who rests. Who is new, who comes back or is the child
  // sits in the first 10, so that nobody who has earned this league rests when the next season has fewer teams.
  const leagues = LEAGUES.map((l) => {
    const from = end.down[l - 1] || [], more = [...(end.up[l + 1] || []), ...end.back[l]], room = SHORT - from.length - more.length;
    const gone = [...(end.up[l] || []), ...(end.down[l] || []), ...end.rest[l]], stay = order[l - 1].filter((id) => !gone.includes(id));
    const list = stay.includes(team) ? seatChild(stay, team, room) : stay, queue = career.leagues[l - 1].slice(teams + end.back[l].length);
    return [...from, ...list.slice(0, room), ...more, ...list.slice(room), ...queue, ...end.rest[l]];
  });
  const best = bestScorer(career);
  const history = [...career.history, { season: end.season, league: end.league, place: end.place, teams, legs: career.legs, difficulty: career.difficulty, mark: end.mark, ...(end.euro.winner && { euro: { winner: end.euro.winner, stage: end.euro.stage } }), ...(best && { best }) }];
  const grown = grow({ clubs: career.clubs, order, before: career.leagues, after: leagues, team, rng: createRng(mix(career.seed, end.season, 0, 1)) });
  const clubs = settle(leagues, Object.fromEntries(Object.entries(career.clubs).map(([id, club]) => [id, { strength: grown[id] ?? club.strength }])));
  const base = { ...career, ...lengthFrom({ teams, legs: career.legs, ...choice }, career), difficulty: difficultyFrom(choice.difficulty, career.difficulty), leagues, clubs, fans: afterSeason(career.fans, end.mark), history };
  return { ...base, season: newSeason(base, end.season + 1) };
}

// Accepts anything, for example old or broken saved data. What can be saved stays: a broken season starts again, a broken league is filled up.
export function cleanCareers(raw) {
  return { version: 1, slots: Array.from({ length: SLOTS }, (_, i) => cleanCareer(raw?.slots?.[i])) };
}
// A new list of careers with this one in its slot, null deletes it.
export const putCareer = (careers, slot, career) => ({ ...careers, slots: careers.slots.map((c, i) => (i === slot ? career : c)) });

const listOf = (v) => (Array.isArray(v) ? v : []);
const within = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
function cleanCareer(raw) {
  const team = raw?.team;
  if (team !== OWN && !clubOf(team)) return null; // nobody knows whose career it was
  const { teams, legs } = lengthFrom(raw), seen = new Set();
  const leagues = LEAGUES.map((_, i) => listOf(raw.leagues?.[i]).filter((id) => (id === team || clubOf(id)) && !seen.has(id) && seen.add(id)).slice(0, LEAGUE_SIZE));
  if (!leagues.flat().includes(team)) leagues[2] = [...leagues[2].slice(0, LEAGUE_SIZE - 1), team];
  const missing = CLUBS.map((c) => c.id).filter((id) => !leagues.flat().includes(id));
  for (const list of leagues) while (list.length < LEAGUE_SIZE) list.push(missing.shift());
  const mine = leagues.findIndex((list) => list.includes(team));
  leagues[mine] = seatChild(leagues[mine], team, teams);
  const history = listOf(raw.history).filter((h) => within(h?.season, 1, 9999) && within(h.league, 1, 3) && isLength(h.teams, h.legs) && within(h.place, 1, h.teams) && MARKS.includes(h.mark))
    .map(({ season, league, place, teams: n, legs: l, difficulty, mark, euro, best }) => ({ season, league, place, teams: n, legs: l, difficulty: difficultyFrom(difficulty), mark, ...cleanTitle(euro), ...(within(best?.player, 0, SQUAD - 1) && within(best.goals, 1, 9999) && { best: { player: best.player, goals: best.goals } }) }));
  const base = { team, seed: Number(raw.seed) >>> 0, difficulty: difficultyFrom(raw.difficulty), teams, legs, leagues, clubs: settle(leagues, raw.clubs), fans: isFans(raw.fans) ? raw.fans : null };
  const career = { ...base, season: cleanSeason(raw.season, base, (history[history.length - 1]?.season || 0) + 1), history };
  return { ...career, fans: career.fans ?? fansSoFar(career) };
}
// A save of version 5.6 or older does not know its fans: what the past seasons and the matches of this one would have brought.
function fansSoFar(career) {
  const before = career.history.reduce((fans, h) => afterSeason(fans, h.mark), FANS.start);
  return career.season.results.reduce((fans, _, i) => {
    const { home, goals: [a, b] } = matchday(career, i + 1).find((m) => m.mine), d = home === career.team ? a - b : b - a;
    return afterMatch(fans, d > 0 ? 'win' : d < 0 ? 'loss' : 'draw');
  }, before);
}
// Seasons before version 5.7 have no Eurotops, and neither has an entry whose team nobody knows.
const cleanTitle = (euro) => (euro?.winner === OWN || clubOf(euro?.winner) || euroClubOf(euro?.winner) ? { euro: { winner: euro.winner, stage: STAGES.includes(euro.stage) ? euro.stage : null } } : {});
function cleanSeason(raw, career, nr) {
  const { teams, legs, leagues } = career, fresh = newSeason(career, within(raw?.nr, 1, 9999) ? raw.nr : nr);
  const lists = LEAGUES.map((_, i) => [...listOf(raw?.lists?.[i])]);
  if (!lists.every((list, i) => list.length === teams && leagues[i].slice(0, teams).every((id) => list.includes(id)))) return fresh;
  if (!isPlan(raw.plan, teams, legs)) return { ...fresh, lists }; // without the plan nobody knows who has played whom
  const plan = raw.plan.map((day) => day.map(([h, a]) => [h, a])), results = [];
  for (const day of listOf(raw.results).slice(0, plan.length)) { // all days before the first broken one
    const clean = LEAGUES.map((_, i) => listOf(day?.[i]).slice(0, teams / 2).map((m) => [goals(m?.[0]), goals(m?.[1])]));
    if (!clean.every((list) => list.length === teams / 2 && !list.flat().includes(null))) break;
    results.push(clean);
  }
  // Broken scorers never cost a result: then this day has none.
  const scorers = results.map((day, i) => { const texts = LEAGUES.map((_, l) => raw.scorers?.[i]?.[l]); return texts.every((text, l) => unpack(text, day[l].flat())) ? texts : null; });
  return cleanEuro({ ...career, season: { nr: fresh.nr, lists, plan, results, scorers, euro: null } }, raw.euro).season;
}
// A season of an older version gets a cup, and the rounds up to today are played. Only when the child would already have missed
// a match there is none: then the Eurotops start with the next season.
function cleanEuro(career, raw) {
  const saved = cleanCup(raw, germansOf(career)), euro = saved || drawEuro(career), { results, plan } = career.season;
  if (!saved && isIn(euro, career.team) && results.length >= euroDays(plan.length)[0]) return career;
  return settleEuro({ ...career, season: { ...career.season, euro } });
}
// Everybody plays once a day, and every pair meets once per leg.
function isPlan(plan, teams, legs) {
  if (!Array.isArray(plan) || plan.length !== (teams - 1) * legs) return false;
  const met = new Map();
  for (const day of plan) {
    const all = listOf(day).flatMap((m) => listOf(m).slice(0, 2));
    if (listOf(day).length !== teams / 2 || all.length !== teams || new Set(all).size !== teams || !all.every((i) => within(i, 0, teams - 1))) return false;
    for (const [h, a] of day) { const key = Math.min(h, a) * 100 + Math.max(h, a); met.set(key, (met.get(key) || 0) + 1); }
  }
  return [...met.values()].every((n) => n === legs);
}
