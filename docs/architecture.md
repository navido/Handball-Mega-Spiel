# Architecture

ES modules, bundled by `build.mjs` into one `dist/index.html`. The parts talk only through this contract.

    input --commands--> sim --state, events--> view, ui, audio

`src/main.js` owns the loop and connects the parts. `src/duel.js` and `src/net/` connect two phones, see Duel. No part imports another part. All may import `src/shared/`.

## Space

- x: along the court, -20 to 20. z: across, -10 to 10. y: up. Goals at x = -20 and x = 20.
- HOME (team 0, the child) always attacks +x. AWAY (team 1) always attacks -x. No change of sides.
- The camera always looks towards +x. So **screen right is +z**. It slides along x with the play:
  - attack: behind the attackers, opponent goal at the top of the screen.
  - defence: behind the own goal. Shots fly towards the viewer.

## Line-up

4 against 4 plus keepers. Each team has seven players, so two always sit on the bench. `LINEUP` in `src/shared/constants.js` says who plays in which half and in which place. LW and RW play the first half, LB and RB the second half. GK, CB and PV play the whole match.
`offCourt(player)` is true for the bench and for a suspension. Use it before you treat a player as somebody on the court.

## Teams: `src/shared/team.js`

The child's team has a saved form with names of colours, shapes and symbols:

    { name, crest: { shape, symbol, color }, kit: { shirt, accent, shorts, pattern }, players: [7 x { name, nr, look }] }

    rivalTeam(anything, ownName) -> opponent // the saved team of the child on the other phone, for dressTeams()
    cleanTeam(anything) -> saved form    // repairs old or broken data. Every change goes through it
    dressTeams(saved, opponent) -> teams // [home, away] for sim, view and ui
    readyTeam(saved) -> ready team
    dressPair(own, opponent) -> teams    // like dressTeams, with two ready teams

A ready team is `{ id, name, short, pattern, crest, colors: { shirt, shorts, accent, keeper }, players }` with colours as '#rrggbb'.
`dressTeams` gives the opponent a spare kit when the shirts look too similar, and picks keeper colours that stand out.
`src/shared/crest.js` holds the crest paths for SVG and canvas. Names are typed by children: show them as text, never as HTML.
`main.js` stores the saved form on the device only.

## World trip: `src/shared/world.js`

`COUNTRIES` is the route: `{ id, team, level, style, rewards: { symbols, patterns } }`. Texts are `country.<id>` and `style.<style>`, names of the stadiums are `hall.<id>`. The stadiums are in `src/view/`, see View.
Progress is `{ stars: { id: 1..4 }, losses: { id: n }, cup?: 1..4 }`. `main.js` stores it on the device only.

    cleanProgress(anything), isOpen(progress, id), nextCountry(progress), lockedBy(progress, 'symbols' | 'patterns', value)
    recordResult(progress, id, score, difficulty) -> { progress, stars, next, rewards, finished, cup }  // cup = new level of the World Cup or 0
    worldCup(progress) -> 0..4, cupGoal(progress) -> { level, done, of } | null
    ranking(progress) -> [13 x { place, id | null, team | null, wins, stars }], placeOf(progress)
    isLegendOpen(progress), playable(progress, difficulty), legendWins(progress)

- A win opens the next country. Stars show the difficulty of the best win: easy 1, normal 2, hard 3, legend 4. The total counts at most 3 per country.
- The first win in Denmark opens the mode "legend". `playable()` must clean a saved choice, because it can still be locked.
- The World Cup is as good as the weakest win over all countries: bronze, silver, gold, diamond (`METALS`).
- The ranking needs no data from outside. Every new country moves the child up by one place, up to 1. `id: null` is the child.
- Every country is stronger than the one before: `level` rises in equal steps. `tests/unit/sim-ladder.test.js` measures it with whole matches.
- Kenya, India and Iceland came later (`ADDED` in `world.js`). They stand before Denmark, so Denmark stays the last country. `cup` keeps a World Cup that was won before.
- Nothing is ever taken away. After two defeats in a country the opponent gets a little weaker until the next win.

`src/shared/map.js` is the map: `PLACES`, `COAST`, `ROUTE` and `along(leg, t)`, in points of a 1000 x 640 picture. `src/shared/land.js` holds the coast lines.
`src/shared/ceremony.js` holds the times and places of the ceremony. The CSS delays in `.hms-final` follow them by hand.

## Training: `src/shared/school.js`

`LESSONS` is the order: move, pass, shoot, defend, save, seven, match. The last one is a short real match (`PRACTICE`), always easy. The others are drills of the sim.
All lessons are open from the start and can be repeated. The menu has a button for them. New players are asked once whether they want to learn the game first, on the first "play" or "career" (`askNew()` in `main.js`). New is who has played nothing yet: no lesson, no match of the world trip, no matchday of a career. After the answer the child lands where it wanted to go: "play now" leads there at once, and the button at the end of the training leads there too. In the menu this wish is forgotten, and the training leads to the world trip again.
Saved form: `{ stars: { lessonId: 1..3 }, asked: bool }`. `main.js` stores it on the device only. The training never changes the progress of the world trip.

    cleanSchool(anything), nextLesson(school), schoolStars(school)
    isNewPlayer(school, progress, careers) -> bool
    drillStars(state.drill) -> 1..3       // few mistakes = more stars. In 'move' the time counts
    createTasks() -> { list: [{ id, need, done }], event(ev), stars }   // the tasks of the practice match
    recordLesson(school, id, stars) -> { school, stars, next, finished }

For tests: `?welcome=0` leaves out the question to new players.

## League career

The second mode beside the world trip, see `career-goal.md`. Stage 1 (the league) is finished and can be played: three saves, all four lengths of a season, tables, promotion and relegation. Stage 2 (top scorers, form, development of the clubs) is finished since version 5.6, stage 3 (the Eurotops) since version 5.7. Every match is played in the stadium of the home team, which grows with the league and fills with fans. Most stadiums are still the standard one, see Stadiums of the clubs.

| File | What it does |
|---|---|
| `src/shared/rng.js` | seeded random numbers, also for the sim |
| `src/shared/clubs.js` | the 54 clubs: names, cities, order, strength |
| `src/shared/club-looks.js` | crests, kits, players and style of the clubs |
| `src/shared/league.js` | the rules: fixtures, results, tables, promotion, saved form |
| `src/shared/league-sim.js` | results of all matches that the child does not play |
| `src/shared/league-form.js` | how the last matches change the strength of a team |
| `src/shared/league-scorers.js` | who scores in simulated matches, order of the top scorers |
| `src/shared/league-growth.js` | new strengths of the clubs after a season |
| `src/shared/league-fans.js` | the fans: how full the stadiums are |
| `src/shared/league-pack.js` | writes the goals of seven players in two or three letters |
| `src/shared/euro.js`, `euro-sim.js`, `euro-clubs.js`, `euro-looks.js`, `shootout.js` | the Eurotops, see there |
| `src/shared/texts/career-common.js` | texts that several parts use, also the end card, the pause and the TV intro |
| `src/shared/texts/career-start.js`, `-pick.js`, `-table.js`, `-season.js`, `-scorers.js`, `-euro.js`, `-cabinet.js`, `-champion.js` | texts of one screen each |
| `src/ui/career/index.js`, `src/ui/career/parts.js` | connect the screens; shared parts, and texts that must fit |
| `src/ui/career/start.js` | the 3 saves |
| `src/ui/career/pick.js` | choice of team, length, difficulty |
| `src/ui/career/table.js` | home screen of the career: tables, results, next match |
| `src/ui/career/season.js` | end of a season |
| `src/ui/career/scorers.js` | top scorers of each league |
| `src/ui/career/euro.js`, `cabinet.js`, `champion.js` | Eurotops, trophy cabinet, ceremony |
| `src/main.js` | the running career, its matches, storage |

Each file has a unit test. `tests/e2e/career.spec.js` plays whole seasons in the real game.

### Clubs: `src/shared/clubs.js`

    CLUBS: [54 x { id, name, city, colours: [words], league: 1..3, place: 1..18, strength: 0..1 }]   // at the start of a career, best first
    OWN = 'own'                       // id of the child's own team
    LEAGUE_LEVELS = { 1: [0.6, 1], 2: [0.3, 0.65], 3: [0, 0.35] }, LEAGUE_SIZE = 18
    clubOf(id) -> club | null
    clubTeam(id) -> ready team | null // the form of TEAMS, see Teams. Always the same object, do not change it
    clubStyle(id) -> key of STYLES    // 'balanced' for 'own'

`clubTeam()` and `clubStyle()` also know the 14 European teams, so every screen can show them. `CLUBS` and `clubOf()` are only the 54 clubs of the leagues.

Names and order are approved in `career-teams.md`. Names are the same in both languages. `city` is the German name; for texts use `career.city.<id>`. The names of the real clubs must not appear in the code; a test checks it.

### Looks: `src/shared/club-looks.js`

    lookOf(club) -> { short, pattern, crest: { shape, symbol, color, path? }, colors: { shirt, shorts, accent, keeper }, spare: [kits], players: [7 x { name, nr, look: { skin, hair, hairStyle } }], style }

The only export. Every club is made by hand: one block for each in `LOOKS`, with its own crest, kit, away kit, style and seven players. The comment in the file says what each value may be.

- `crest.path` is a drawing of its own in a 24 x 24 box (SVG path data, `evenodd`). `crestSvg()` and `drawCrest()` use it instead of `SYMBOLS[symbol]`. So new symbols need no change in `crest.js` and do not appear in the team editor.
- `tests/unit/clubs.test.js` checks the form, and that every pair of teams can be told apart with `dressPair()`.
- The file must not import `clubs.js`, which imports it.

### Simulation: `src/shared/league-sim.js`

    simulate({ home, away, rng, league }) -> [goals of home, goals of away]

`home` and `away` are levels from `levelOf()`, 0..1 and in one league at most 0.4 apart. `league.js` has already put the form into them with `withForm()`. `rng` is the only source of chance, and any number of draws is fine. The home advantage is inside of `simulate()`. A match is a row of attacks, each one a goal or not. `tests/unit/league-sim.test.js` measures the goals of `career-goal.md`: each team 4 to 12 goals, 7.8 on average, about 1 draw in 10, the best team wins the league in about half of the seasons. Measure whole seasons with `createCareer()`, `recordMatchday()` and `nextSeason()`.
`simulate()` knows nothing about form or scorers.

### Form: `src/shared/league-form.js`

    withForm(level, last) -> level
    FORM_DAYS = 5
      // last: the last matches of the team in this season, the newest first, at most FORM_DAYS:
      //       [{ goals, against, home: bool, opponent: level }]

- Form is never stored. `recordMatchday()` computes it from the stored results before every simulated match and passes the answer to `simulate()` as `home` or `away`.
- Without matches the level stays as it is, so every season starts fresh.
- The answer may leave 0..1, because only the difference counts. `opponent` is the strength of the other team without form.
- Form counts only in simulated matches. `nextMatch().level` is the plain strength, so the child's matches are as hard as before.
- Each match counts as its points minus the points that were to be expected, the newest one most. So form brings runs but never a snowball: over a season it is zero for strong and weak teams.
- At most 0.12 for five wins that nobody has expected. A league is 0.35 to 0.4 wide.
- Measured over 500 seasons with 18 teams, home and away: 43% of the teams have five wins in a row once in a season, 38% without form. The strongest team is champion in 45%, 50% without form. `tests/unit/league-form.test.js` checks it.
- The targets of `tests/unit/league-sim.test.js` must still be met with form.

### Scorers: `src/shared/league-scorers.js`

    drawScorers({ home: id, away: id, goals: [home, away], rng, league }) -> [[7 numbers], [7 numbers]]   // home first, each adds up to its goals
    rankScorers({ matches: [{ home: id, away: id, scorers }], team }) -> [{ place, id, player: 0..6, goals, mine }]

- Every club has a star and a second shooter. They come only from the id of the club and the position, so they are the same in every match, season and career. **Never change the id of a club or the order of its players:** the stars depend on both. The own team has no star: where its real scorers are missing, all field players score alike.
- The star makes about 20 to 38% of the goals of its club. The best one of a league has 2.6 to 3.6 goals in a match on average. `tests/unit/league-scorers.test.js` measures whole seasons.
- `player` is the place in `players` of the team, the position is `ROLES[player]`, 0 is the keeper. Every player of a club is the same person for the whole career.
- Every match has its own `rng`, made from the seed, the season, the day, the league and the match. So scorers never change a result.
- The players of 'own' are not known here. Names come from `teamFor(id, own).players[player].name` in the UI.
- The same number of goals gives the same place: 1, 2, 2, 4.
- Screens and tests call `topScorers()` and `scorersOf()` of `league.js`, not these two.

### Development: `src/shared/league-growth.js`

    grow({ clubs, order, before, after, team, rng }) -> { id: strength }
      // clubs: { id: { strength } } of the season that is over. order: [3 x [ids]], the final tables, only who has played
      // before, after: [3 x [18 ids]], all seats of the old and the next season

- `nextSeason()` calls it once. Then it puts every strength into the range of the new league (`LEAGUE_LEVELS`) and keeps three decimals. An id that is missing in the answer keeps its strength.
- `levelOf()` stretches the clubs that play over the whole range. So inside of a league only the order and the distances count. A club that is pushed out of the range only stands at its edge.
- The strength at the start of the career is `clubOf(id).strength`. The strength of the child's team counts nowhere.
- Each year every club drifts a little to the middle, learns from a place above or below its strength, and has good or bad luck. Who goes up is one of the weaker ones in the new league, who goes down one of the stronger ones. The child's team is left out.
- Target: no club runs away, none falls without end, promoted clubs can stay, the champion changes. `tests/unit/league-growth.test.js` measures it in careers of 20 seasons:

| | 10 teams, once | 18 teams, once | 10 teams, twice | 18 teams, twice |
|---|---|---|---|---|
| Titles of the best club in league 1 | 5.2 | 6.0 | 4.3 | 3.3 |
| Different champions | 9.3 | 8.1 | 10.1 | 8.7 |
| Promoted to league 1 and straight down again | 56% | 30% | 54% | 36% |
| Relegated from league 1 and back within four years | 62% | 65% | 68% | 61% |

- Without development the best club wins 8.5 of 20 titles (18 teams, once).
- Who rests changes as well. A club that comes back is on average in the middle of its league, and can be weak or strong.

### Fans: `src/shared/league-fans.js`

    FANS = { start: 0.35, least: 0.15, most: 1, win: 0.06, draw: 0.01, loss: -0.03, up: 0.1, down: -0.1 }
    afterMatch(fans, 'win' | 'draw' | 'loss') -> fans, afterSeason(fans, mark) -> fans
    fillOf(place, of, league) -> 0..1                  // another German club: 0.95 for the first of league 1, 0.45 for the last of league 3

- `career.fans` says which part of the child's stadium is full. Every match counts, also in the Eurotops. A shoot-out is a win or a defeat.
- It can be sold out. Nothing else depends on the fans: no money, no better players.
- The screens show only good news: the end card says "Neue Fans!" after a win, and the home screen shows the number before a home match.
- A save of version 5.6 or older gets the number that its seasons and matches would have brought.

### Rules: `src/shared/league.js`

All functions are pure: they return a new career and leave the old one alone. Days count from 1. A league is 1, 2 or 3. A team is a club id or 'own'.

    createCareer({ team, teams: 10|18, legs: 1|2, difficulty, seed }) -> career    // everyone starts in league 3
    setDifficulty(career, difficulty) -> career        // allowed between two matches
    nextMatch(career) -> { competition: 'league', day, of, .. } | { competition: 'euro', round: 1..6, stage: 'group'|'quarter'|'semi'|'final', .. } | null   // null = the season is over
                         // both have: opponent: id, home: bool, neutral: bool (only the final), knockout: bool (a draw leads to a shoot-out), level, style, difficulty, help: false
    pairing(career) -> { home: id, away: id, opponent: id }   // of the next match, or of the last one when the season is over
    arenaOf(career) -> { id, league: 1..3, fill: 0..1, neutral }   // the stadium of this match. id = the club that owns it. In the Eurotops league is always 1, the big size
    recordMatchday(career, [child, opponent], scorers?) -> career   // like state.score, also in an away match. Simulates and stores all other matches
                                                       // scorers: [[7 numbers], [7 numbers]], goals of each player, the child's team first
    recordMatch(career, { score, shootout?, scorers? }) -> career   // the next match, whatever it is: recordMatchday() or recordEuro(). main.js uses only this one
    recordEuro(career, [child, opponent], shootout?) -> career      // only when nextMatch() says 'euro', otherwise nothing changes
    inEuro(career, id = the child) -> bool             // plays in the Eurotops of this season, also when it is out already
    nextSeason(career, { teams, legs, difficulty }) -> career   // only after the last matchday, otherwise nothing changes

    matchdays(career), played(career) -> number        // of this season
    isOver(career) -> bool
    leagueOf(career, id = the child) -> 1..3 | 0       // 0 = not in this career. Resting clubs have a league too
    matchday(career, day, league = of the child) -> [{ home: id, away: id, goals: [home, away] | null, mine: bool }]
    table(career, league = of the child, days = played) -> [{ place, id, mine, played, wins, draws, losses, goalsFor, goalsAgainst, diff, points, zone: 'up'|'down'|null }]
    topScorers(career, league = of the child) -> [{ place, id, player: 0..6, goals, mine }]   // everybody with a goal, the best first
    bestScorer(career) -> { player: 0..6, goals } | null   // of the child's team in this season of the league
    scorersOf(career, day, league = of the child) -> [match] = [[7 numbers], [7 numbers]] | null   // home first. null = not played or not known
    scorerDays(career) -> number                       // so many days of this season have scorers. Less than played() in a season that began in version 5.5
    overview(career) -> { team, season, league, place, points, played, of, over }
    levelOf(career, id) -> 0..1
    seasonEnd(career) -> null | { season, league, place, mark, nextLeague, champion: id, up: { 2: [ids], 3: [ids] }, down: { 1: [ids], 2: [ids] }, rest: { 1: [ids], 2: [ids], 3: [ids] }, back: the same,
                                     euro: { next: [2 ids], qualified: bool, winner: id | null, stage: 'group'|'quarter'|'semi'|'final'|'winner'|null } }
                                                       // euro.next = who plays in the next Eurotops, qualified = the child does. winner and stage: the cup of this season
                                                       // the numbers are the leagues that the clubs leave, or rest and come back in. mark: 'champion'|'up'|'down'|'stay'

    cleanCareers(anything) -> { version: 1, slots: [3 x career | null] }   // repairs old or broken data, never throws
    putCareer(careers, slot, career | null) -> careers // null deletes it
    CAREER_KEY, SLOTS = 3, LEAGUES = [1, 2, 3], LENGTHS = [4 x { id: '10x1', teams, legs, matches, minutes }], MARKS
    fixtures(teams, legs) -> [day][match] = [home, away]

- Each of the three leagues always has 18 seats, so a career has 54 teams. With 10 teams per league the first 10 seats play, and the last 8 of each league rest. A resting club stays in its league.
- With 10 teams every league takes turns after each season, on top of promotion and relegation. The two lowest clubs that stay in the league rest: places 7 and 8 in leagues 1 and 2, places 9 and 10 in league 3. The two that have waited longest come back. The resting clubs of a league are a queue, so nobody rests for more than four seasons in a row, and all 54 clubs play within five seasons.
- The child never rests. When it stands on one of these places, the next club above it rests. Who has gone up or down plays in the new league in the next season.
- The queue is the order of the last 8 seats, nothing else is stored. So saves of older versions just go on. With 18 teams nobody rests. When the next season has 10 teams again, the lowest clubs of the long season form the queue.
- Of the 10 teams of a league about 6 play there again in the next season in leagues 1 and 3, and 4 in league 2.
- After a season the seats follow the last places. Clubs that have changed the league or come back from a rest, and the child, sit in the first 10. So they also play when the next season has fewer teams.
- A win gives 2 points, a draw 1. Then count the difference, the goals scored and the seat.
- League 3 has no zone 'down', because nobody can leave it.
- `strength` is stored for every club. Who changes the league gets at least the lowest and at most the highest strength of the new one. `levelOf()` stretches the clubs that play over the whole range of `LEAGUE_LEVELS`.
- Every goal has a scorer. When the scorers of the child's match are missing or do not add up to the score, `drawScorers()` decides them for this team.
- The same seed and the same results of the child give the same career. But results and fixtures are stored and never computed again, so a new version of the game cannot change the past.

Saved form of a career (the key is `CAREER_KEY`, `main.js` stores `{ version, slots }` on the device only):

    { team, seed, difficulty, teams, legs,
      leagues: [3 x [18 ids]],                          // the seats
      clubs: { id: { strength } },                      // changes after every season, see Development
      fans: 0..1,                                       // see Fans
      season: { nr, lists: [3 x [ids]],                 // who plays, in the order of the draw
                plan: [day][match] = [home, away],      // places in lists, the same for all leagues
                results: [day][league - 1][match] = [goals, goals],
                scorers: [day] = [3 x text] | null,     // one text for each league, see below. As long as results
                euro: { groups: [4 x [4 ids]], results: [round - 1][match] = [goals, goals] | [goals, goals, shoot-out, shoot-out] } | null },   // see Eurotops
      history: [{ season, league, place, teams, legs, difficulty, mark, euro?: { winner: id, stage | null }, best?: { player, goals } }] }   // for the trophy cabinet

The scorers stand beside the results, not inside of them, so the results look the same as in version 5.5. `pack()` turns the goals of seven players into the number of one way to share them, written in letters: two letters for up to 8 goals, three for up to 20. A text holds all teams of a league and day, in the order of `matchday()`. `unpack()` needs the results to read it and answers null when they do not fit. Read scorers only with `scorersOf()`.

A day without known scorers is null: all days that were played in version 5.5, and days with broken data. Results are never lost because of scorers.

Size: a career with 34 matchdays in its first season needs 17 KB, 5 KB of it for the scorers. Every later season adds about 0.1 KB. The scorers of a season are gone when the next one starts.

New stages add fields, and `cleanCareers()` fills them in when they are missing. It drops every field that it does not know, so a new field must be added there too. Do not rename or remove a field, and never change the id of a club or the order of its players.

### Screens: `src/ui/career/`

Each screen file exports three things: `<name>Html`, `<name>Css` and `create<Name>(node, on) -> { render(), set(data) }`. `set()` comes right before the screen opens, `render()` after a change of the language. Both keep working when they are called again. `node` is the element with `data-screen`.

| File | Screen | Data for `set()` | Calls `on` |
|---|---|---|---|
| `start.js` | `careerStart` | `{ slots: [3 x career or null], own }` | `open(slot)`, `create(slot)`, `remove(slot)` after the question |
| `pick.js` | `careerPick` | `{ slot, own, difficulty }` | `start(slot, { team, teams, legs, difficulty })` |
| `table.js` | `careerTable` | `{ career, own, moved: bool }` | `play()`, `end()` when the season is over, `difficulty(d)`, `scorers(league)`, `euro()`, `cabinet()` |
| `season.js` | `careerSeason` | `{ career, own }` | `next({ teams, legs, difficulty })` |
| `scorers.js` | `careerScorers` | `{ career, own, league }`, the league that the table shows | `back()` |
| `euro.js` | `careerEuro` | `{ career, own, moved }` | `back()`, `cabinet()`, `party()` |
| `cabinet.js` | `careerCabinet` | `{ career, own }` | `back()`, to the screen that has opened it: the table, the Eurotops, or the table after the ceremony |
| `champion.js` | `careerChampion` | `{ career, own }` | `done()` |

`own` is the child's own team as a ready team, in every screen. `slot` is 0..2. `moved` is true right after a matchday: show its results, then move the rows from `table(career, league, played(career) - 1)` to `table(career, league)`. On the first matchday there are no old places, so nothing moves. Before the first match of a season nobody has earned a place: the table shows the teams in the order of their names, and the saves show only the league. The list of top scorers opens from the table and leads back to it. `ui/career/index.js` does this alone, `main.js` does not notice. On the way back the table gets no `set()`, so it stands as the child has left it, without the movements that were already shown. The focus goes back to the button that has opened the list. A screen computes what it shows with the functions of `league.js` and never changes a career.

Rules for the screens:

- `data-act` only for two buttons: `quit` (to the menu) and `career` (to the 3 saves). `ui/index.js` handles them. Every other button has an attribute of its own (`data-do`, `data-club`, ...) and a listener on `node`. An unknown `data-act` is an error.
- The protection against taps by accident works for these listeners too.
- `data-t="key"` fills in a text, `data-l="key"` the aria-label, but only for elements in the html string and with keys without variables. Everything else uses `t()` in `render()`.
- Buttons of one choice stand directly in an element with `role="radiogroup"` and have `role="radio"`, `aria-checked` and `tabIndex`. Then the arrow keys work.
- The main button has the class `go`. It gets the focus when the screen opens.
- Names of teams go into the page as text, never as HTML. Use `fillTeam()`.
- CSS: every rule starts with the class of the screen: `.hms-cstart`, `.hms-cpick`, `.hms-ctable`, `.hms-cseason`, `.hms-cscorers`, `.hms-ceuro`, `.hms-ccabinet`, `.hms-cchampion`. `.hms-career` is on all eight, see `partsCss`. The names of animations start with the same word and have no further hyphen, for example `hms-ctableClimb`. Animations run from another state to the normal style, because reduced motion switches them off.
- The page does not scroll. A part that scrolls needs the class `scroll`. The screens must work from 568 x 320 to 932 x 430 points, with a notch on both sides (`--sl`, `--sr`, `--st`, `--sb`).
- Icons: `ICONS` in `src/ui/icons.js` has `table`, `up`, `down`, `back`, `trash`, `plus`, `euro` (the Eurotops), `cabinet` (the trophies) and `fans` for the career. A further one lives in the file of the screen.
- Texts: keys start with `career.start.`, `career.pick.`, `career.table.`, `career.season.`, `career.scorers.`, `career.euro.`, `career.cabinet.` or `career.champion.`, the same as the file. Common ones are in `career-common.js`: `career.league.<n>`, `career.place` {n}, `career.points` {n}, `career.seasonNr` {n}, `career.day` {n} {of}, `career.home`, `career.away`, `career.city.<id>` and more. Every key needs German and English with the same variables.

`parts.js` has:

    teamFor(id, own) -> ready team            // also for 'own'
    cityOf(id) -> text                        // 'own' -> "Your team"
    fillTeam(node, team) -> node              // crest and name
    lengthHtml, levelHtml                     // rows of buttons for the html string: length of the season, difficulty
    leaguesHtml                               // the small button for the league, for the html string
    createLeagues(node, { pick(league), open()? }) -> { render({ career, own }, league), close() }
    createChoice(node, onChange) -> { value: { teams, legs, difficulty }, set(value), render() }   // brings them to life

The league is a quiet choice, the same on the table and on the top scorers. Both open on the league of the child. One small button in the head (`[data-leagues]`) says which league is shown and opens the three leagues (`[data-league]`). It is yellow when it is not the league of the child. A tap on a league or beside them closes the choice, Enter and Escape as well. The arrow keys try the leagues and leave it open.

`createChoice()` writes into the first two children of each `[data-length]` button: the number of matches, and the number of teams with "once" or "home and away". A screen may replace these rows with its own, but every button needs these two children. More children stay as they are.

The pick screen has two pages. `[data-do=next]` goes from the team to the season. `[data-do=create]` is at the same place and starts the career, but not within 350 ms (`TURN_GUARD`), so that a double tap does not start it. Tests have to wait as well. `[data-do=team]` goes back.

In the result of the child's match both teams wear the kits of the match, from `dressPair()`. The child's team stands first there, also after an away match, so that the result reads the same as in the match and on the end card. A small house or bus says where it was. In all other results the home team stands first. `sides()` in `table.js` decides both, for the eyes and for screen readers. `matchday()` of `league.js` always gives the home team first.

The end of the season can be left with the two `data-act` buttons. The finished season stays in the save: the child finds it again behind the table and goes on from there.

 The difficulty "legend" (`data-v="legend"`) is hidden by `ui/index.js` until the world trip has opened it.

Look at a screen in the browser without the 3D view:

    mkdir -p /tmp/ui && cp dev/ui/index.html /tmp/ui/
    npx esbuild dev/ui/main.js --bundle --outfile=/tmp/ui/main.js
    then open /tmp/ui/index.html?career=table

`?career=start | pick | table | season | scorers | euro | cabinet | champion`. All buttons work, and a match ends at once with a random result. More options: `team`, `teams`, `legs`, `days` (played matchdays), `season`, `seed`, `lang`, `moved=1`, `legend=1`, `league` and `old=1` (a save of version 5.5) for `career=scorers`, `mood=champion | up | stay | down` plays the seasons that lead to this end, for `career=season`. `euro=<state>` puts the career into a state of the Eurotops, see `dev/ui/states.js`. For example `?career=table&teams=18&legs=2&days=20&moved=1&lang=de`. In the console `dev.log` lists the calls and `dev.careers` holds the saves. Two agents at the same time need two folders.

### The flow in `src/main.js`

    menu -> saves -> (new: pick) -> table -> intro, coin toss, match -> end card -> table with moved: true -> ... -> end of the season -> table of the next season

`slot` is the running career, 0..2, or null outside of the career, like `lesson` and `dueling`. `careers` holds all three. `createUI()` gets these options:

| Option | What happens |
|---|---|
| `onCareer()` | the question for a new player, see Training. Then the saves. The running career is forgotten, and the teams and the hall of the world trip come back |
| `onCareerOpen(slot)`, `onCareerCreate(slot, choice)` | the career runs, the table opens |
| `onCareerNew(slot)` | the choice of the team |
| `onCareerDelete(slot)` | deletes the save, shows the saves again |
| `onCareerDifficulty(d)` | stores it. The screen has changed already |
| `onCareerPlay()` | TV intro, coin toss, match |
| `onCareerTable()` | back to the table: from the end card with `moved: true`, from the pause without a result. From the end card of a match of the Eurotops it leads to their screen, after a won final to the ceremony |
| `onCareerChampion()`, `onCareerChampionDone()` | the ceremony of the Eurotops (again), and after it the trophy cabinet with the new cup. Its way back leads to the table |
| `onCareerEnd()`, `onCareerNext(choice)` | end of the season, next season |

- **Storage:** every change is stored at once, a result before the end card opens. There is nothing to store for a running match: after a reload it starts again.
- **Teams and hall:** the child is always HOME in the sim, also in an away match. `pairing(career)` says who plays where. `dressPair()` makes the teams, `arenaOf()` and `view.setStadium()` the stadium. `prepare()` does both, and both are set when the table opens, so the kick-off does not wait.
- **Match:** `opponent()` takes `level`, `style`, `difficulty` and `help` from `nextMatch()`.
- **Scorers:** `happen()` counts the 'goal' events of the running match in `scorers`, by team and `player % 7`. `kickoff()` starts at zero, `finishCareerMatch()` passes them to `recordMatch()`. Goals of a shoot-out do not count.
- **"Legend"** can be locked. `main.js` cleans the difficulty of all saves with `playable()` when the game starts, so every screen and the match get the clean one.
- **TV intro:** `ui.showIntro({ club, mine, round, neutral, hall })` shows `view.stadium.name`, the city when the name does not say it, and home or away match or the round of the Eurotops.
- **End card:** `ui.showEnd(state, { career: true })`: result, the shoot-out if there was one, new fans, one line, one button to the table. No stars, no cup, no "again".
- **Pause:** `ui.showPause({ career: true })`. "Restart" plays the match again from the coin toss, "Stop" leads to the table. Both store nothing.
- **Leaving:** `leaveCareer()` brings back everything of the world trip. The duel and the training start only in the menu, where no career runs.
- The career never changes the progress, the prizes or the difficulty of the world trip, and never calls `recordResult()`.
- For tests: `__game.careers`, `__game.career` (the running one or null), `__game.view.stadium`. The names and greetings of the stadiums still change, so a test reads them from there.

### Texts that must fit

The game ships no font. An iPhone shows SF Pro Rounded, every other device what it has, and that may be a quarter wider. So no layout may depend on the width of one font.

- `keepFitting()` in `ui/career/parts.js` looks after all screens of the career. A name of a team (`<u>`) or another text of its list `FIT` that is too wide for its box gets smaller, down to 75%. A text that fits stays as it is. No screen has to call it.
- A new text in one line that must not be cut goes into `FIT`, with `max-width:100%`.

### Tests of the career

- `league-sim.test.js`, `league-form.test.js`, `league-growth.test.js` and `league-scorers.test.js` measure whole seasons for all four lengths. When a limit no longer holds, find the reason first. Do not just widen it.
- `league-hooks.test.js` puts spies in the place of form, scorers, growth and simulation. It checks only how `league.js` calls them.
- `tests/unit/fixtures/careers-5.5.json` and `careers-5.6.json` were written by these versions. Never write them again with a newer one.

### Font of the browser tests

`playwright.config.js` gives Chromium the file `tests/e2e/fonts.conf`. With it the page finds only DejaVu Sans, and an emoji font. So the tests measure the same on every Linux computer and on GitHub. DejaVu Sans is wider than the fonts of phones: what fits with it fits everywhere.

- `tests/e2e/fonts.spec.js` fails when the font is missing. Then install the package `fonts-dejavu-core`.
- `E2E_FONT=system npm run test:e2e` uses the fonts of the computer instead, for example to see a layout with a narrow font. On a Mac it is the only way, because Chromium does not read the file there.

## Eurotops

The cup of the best 16 teams in Europe, stage 3 of `career-goal.md`. Finished since version 5.7.

### How it works

- **Who plays:** places 1 and 2 of league 1 play in the Eurotops of the next season, with the 14 European teams. In season 1 nobody has earned it yet, then the two strongest clubs of league 1 play.
- **Without the child** the cup runs in the background in every season. All its matches are simulated on the same days. So a child in league 3 finds real groups and a real winner behind the cup button, and the line that says how to get in.
- **With the child** its match of the round comes before the next matchday. `nextMatch()` says which competition it is. The other matches of the round are simulated when the child's result is recorded. Once the child is out, the cup goes on without it.
- **Calendar:** six rounds, each one after a matchday of the league, never two at once. The final is always right before the last matchday, so a season ends with the league.

| Matchdays of the league | Group 1, 2, 3 | Quarter-final | Semi-final | Final |
|---|---|---|---|---|
| 9 | after 1, 3, 4 | after 5 | after 7 | after 8 |
| 17 | after 3, 5, 8 | after 11 | after 13 | after 16 |
| 18 | after 3, 6, 9 | after 11 | after 14 | after 17 |
| 34 | after 6, 11, 17 | after 22 | after 28 | after 33 |

- **Groups:** 2 points and 1 point as in the league, then the difference, the goals, the place in the draw. Two go on.
- **Knockout:** the winner of a group plays the quarter-final at home. In the semi-final the team that is named first is at home. In the final nobody is: `neutral`, in the city of `finalCity()`.
- **Level of an opponent:** `euroLevelIn()` for a European team, which changes from season to season, `levelOf()` for the other German one. Form does not count in the Eurotops, and their goals do not count for the top scorers of the league.
- **Old saves:** a running season of version 5.5 or 5.6 gets a cup, and the rounds up to today are simulated. Only when the child is in it and the day of round 1 has come, this season has none (`euro: null`), because the child would have missed a match. Every screen must work with null.
- A broken cup in a save keeps the rounds before the first broken one. A cup with a team that no longer exists is treated like a missing one.

### Files

| Files | What they hold |
|---|---|
| `src/shared/euro.js`, `euro-sim.js` | rules, draw, calendar; results and strength of the teams |
| `src/shared/euro-clubs.js`, `euro-looks.js` | the 14 teams |
| `src/shared/shootout.js`, `src/sim/shootout.js`, `src/ui/shootout.js` | rules of the shoot-out, the shoot-out in the match, its scoreboard |
| `src/ui/career/euro.js`, `cabinet.js`, `champion.js` | the screens |
| `src/view/euro-podium.js`, `euro-cup.js` | the ceremony and its cup. The cup in the cabinet is a drawing of the same one |

Each has a unit test. `euro-balance.test.js` measures many seasons, `tests/e2e/euro.spec.js` plays them in the real game.

### The cup: `src/shared/euro.js`

Pure. It gets the two German clubs, a function for the strength and the random numbers, and never imports `league.js`.

    ROUNDS = ['group', 'group', 'group', 'quarter', 'semi', 'final']     // stage of the rounds 1..6
    STAGES = ['group', 'quarter', 'semi', 'final', 'winner'], GERMANS = 2
    euroDays(days) -> [6 numbers]                      // round i + 1 comes after this matchday. days = matchdays(career)
    seasonPlan(days) -> [{ competition: 'league', day } | { competition: 'euro', round }]   // the whole season in order
    drawCup({ germans: [2 ids], level(id), rng }) -> cup
    playRound(cup, { level(id), rng, own: { id, goals: [child, opponent], shootout: [child, opponent] | null } | null }) -> cup
    cleanCup(anything, germans) -> cup | null
    roundsPlayed(cup) -> 0..6, isCupOver(cup), isIn(cup, id)
    cupRound(cup, round) -> [{ home: id | null, away: id | null, goals: [n, n] | null, shootout: [n, n] | null, group: 0..3 | null, neutral }]
                                                       // 8 matches in a group round, then 4, 2, 1. null = nobody knows yet
    winnerOfMatch(match) -> id | null
    groupTable(cup, group, rounds = played) -> [{ place, id, played, wins, draws, losses, goalsFor, goalsAgainst, diff, points, zone: 'next' | null }]
    cupTree(cup) -> { quarter: [4], semi: [2], final: [1] }   // the winners of matches 1 and 2 meet in match 1 of the next round, those of 3 and 4 in match 2
    cupWinner(cup) -> id | null
    cupStatus(cup, id) -> { stage: one of STAGES, alive: bool } | null   // null = not in the cup
    podiumOf(cup) -> [winner, other finalist, third] | null
    finalCity(cup, nr) -> id of a European team | null  // where the final is played: another city every season, never that of a finalist. null = the finalists are not known

In `euro-sim.js`:

    EURO_LEVELS = [weakest, strongest]                 // on the scale of `level`. League 1 plays from 0.6 to 1
    euroLevel(id) -> 0..1                              // from the place in the document
    euroLevelIn(id, { seed, nr }) -> 0..1              // in season nr of this career. The levels are a ladder that stays, and the teams change their steps on it
    simulateTie({ home, away, rng, neutral, knockout }) -> { goals: [home, away], shootout: [home, away] | null }
    simulateShootout({ home, away, rng }) -> [home, away]

`league.js` always uses `euroLevelIn()`. In season 1 it is the same as `euroLevel()`. Nothing of it is stored.

### Teams: `src/shared/euro-clubs.js`, `src/shared/euro-looks.js`

    EURO_CLUBS: [14 x { id, name, city, cityEn, country, colours: [words], place: 1..14 }]   // the strongest first
    euroClubOf(id), euroTeam(id), euroStyle(id)        // only these 14. Everybody else uses clubTeam() and clubStyle() of clubs.js
    lookOf(club)                                       // in euro-looks.js, the same contract as lookOf() of club-looks.js

- A name is easy to swap: one line in `euro-clubs.js` and one in `career-europe.md`. A test compares both. The id is the German name of the city. It is also the name of the stadium file, so it stays as long as the city stays.
- City texts come from `city` and `cityEn`: `career.city.<id>`. Nothing else is to write.
- `euro-looks.js`: 14 crests drawn by hand (`crest.path`), kits, spare kits, short names that are unique among all 68 teams, and seven players each with names that fit the country, girls and boys mixed.

### Shoot-out: `src/shared/shootout.js`, `src/sim/shootout.js`

The rules, for the sim and for simulated matches:

    THROWS = 5
    nextTeam(throws, first) -> 0 | 1                   // throws = [[bool], [bool]], true = goal
    winnerOf(throws) -> 0 | 1 | null                   // five throws each, it ends early when nobody can catch up, then one each
    goalsOf(throws) -> [n, n], throwAll(scores(team), first) -> throws, isResult(anything) -> bool
    isSudden(throws) -> bool                           // five each and nobody has won: every pair of throws can decide it
    throwerOf(team, n) -> player id                    // back players, wings, pivot, the keeper last, then again
    decider({ score, shootout }) -> [n, n]             // the score that says who has won, for a state or an event 'end'. Use it instead of `score`

In the match, when `createMatch()` got `shootout: true` and the second half ends in a draw:

1. `endHalf()` calls `startShootout(m)`. `state.shootout = { first, team, player, throws, score, sudden, winner }` exists from here to the end, also in the phase 'end'. The event 'shootout' tells who begins. Chance decides it, from `m.rng`.
2. **Phase 'shootout'** = the walk between two throws. `updateShootout(m, dt, end)` runs in every step of it. `state.shootout.team` and `possession` are the team that throws next, so the camera turns in time. The phase is short: a child does not want to wait.
3. **Phase 'seven'** = one throw, with `state.seven` exactly as in the match. So the same commands work ('aim', 'shoot', 'save'), with the same slow motion, chances and hints, and the input needs no change. Another player throws each time, see `throwerOf()`. The others wait at the middle line.
4. After each throw: `throws`, `score` and `winner` change, then comes the event 'throw', and 'sudden' once when the sudden death begins. For a moment one team is happy. A ball that the keeper parries is not played on. The result is a goal or no goal.
5. With a winner `end(m)` ends the match: phase 'end', event 'end' with `score` (the draw) and `shootout`. `settle()` makes the winners happy.

- `state.score`, `stats.goals` and the clock do not change in a shoot-out.
- The events 'goal' and 'seven' of a shoot-out have `shootout: true`, and the goal has the score of the shoot-out. `main.js` does not count it for the scorers and records no replay of it. Its messages are short, and 7:6 is no "six seven".
- No fire, no suspension and no six seven gesture. Who sits out a suspension may throw again.
- The same seed and commands give the same shoot-out. A match without `shootout: true` uses not one random number more than before.
- `tests/unit/shootout.test.js` measures it with simple children: who plays better wins more often on all four difficulties, a child that does nothing loses nearly always, and a whole shoot-out takes 45 to 100 seconds.

`src/ui/shootout.js` takes the place of the scoreboard, so that the goal stays free: a dot for every throw, at most the last five, a yellow ring around the team that throws, the goals, and the draw of the match small below them. Between two throws a word appears for the sudden death, and one at the end. It reads only `state.shootout` and `state.score`.

### Screens

The rules for screens in League career count here too.

- **`euro.js`** gets `{ career, own, moved }`. It has three views: `data-view="matches"`, `"groups"`, `"tree"`. It opens from the button with the cup and the star on the table, and by itself after a match of the child. Then `moved` is true: show the results of this round first (`roundsPlayed(cup)`), then the tables or the tree. Cases: the child is in it, is out, has won; it is not in it (say how to get in); `career.season.euro` is null. `back()` leads to the table, `cabinet()` opens the trophy cabinet, `party()` shows the ceremony again and is there only when the child has won this cup. A result after a shoot-out reads 9 : 9 with 4 : 3 beside it.
- **`cabinet.js`** gets `{ career, own }`. `trophiesOf(career)` lists everything from `history` and the running season, `recordOf(career)` is the best scorer in one season. Up to 50 seasons must fit, and an empty cabinet must make a child want to fill it.
- **`champion.js`** gets `{ career, own }`. The left half of the screen stays free for the podium, as in `.hms-final`. `done()` leads to the trophy cabinet.

### Ceremony: `src/view/euro-podium.js`

    createEuroPodium({ teams: [3 dressed teams], kitOf(team, index), level, high, calm })
      -> { scene, cam, mood, t, resize(w, h), burst(few), update(dt), dispose() }      // the same as createPodium() in podium.js

- `view.setPodium(teams, level, 'euro')` builds it, then the mode 'podium' shows it. `main.js` uses its mode 'final' for both ceremonies, and the same times of `src/shared/ceremony.js` for confetti and sound. They must stay true for this one too.
- It needs a place and a cup of its own, which nobody confuses with the harbour and the World Cup. Do not change `podium.js`, `trophy.js` and `ceremony.js`; say so when a part of them should be exported.
- Same limits as `podium.js`: at most 110 draw calls, everything is gone after `dispose()`, one still picture with reduced motion. `tests/e2e/ceremony.spec.js` shows how to check it.

### Stadiums and greeting

Every match is played in the stadium of the home team in the big size, the final in the city of `finalCity()`. In every city the boards say "EUROTOPS!", because `main.js` passes `hello` to `view.setStadium()`. The TV intro names the stadium and the round, for the final also the city.

### States for the dev page and the tests: `dev/ui/states.js`

    careerIn(kind, { team, teams, legs, difficulty, seed }) -> career
      // 'watch' (league 3) | 'qualified' | 'draw' | 'next' | 'groups' | 'quarter' | 'final' | 'won' | 'out' | 'years'
    playUntil(career, done(career), score(next)) -> career

For example `?career=euro&euro=groups`, `?career=euro&euro=final&view=tree`, `?career=table&euro=next`, `?career=cabinet&euro=years`, `?career=champion&euro=won`, `?career=season&euro=qualified`.

## Sim: `src/sim/index.js`

Pure JavaScript. No DOM, no `Math.random`, no `Date`. The same seed and commands give the same match. All chance comes from `createRng(seed)` in `src/shared/rng.js`.

    createMatch({ seed, difficulty: 'easy'|'normal'|'hard'|'legend', teams: [home, away], halfSeconds: 90, level: 0..1, style, help: bool, drill: null | lessonId, duel: bool, first: 0|1, shootout: bool }) -> match
                           // level, style and help shape the opponent, see tune() in tuning.js
                           // first = the team that throws off in the first half, the other one does in the second. A drill always starts with HOME
                           // shootout = a draw at the end leads to a shoot-out, see there. Never in a duel or a drill
    match.state            // read-only for others, same object every step
    match.step(dt)         // main calls it with STEP (1/60); main already applied state.slowmo
    match.command(cmd, team = 0) // returns true if accepted. team 1 only in a duel
    match.drainEvents()    // returns and clears the events since the last call

### State

    phase: 'kickoff' | 'play' | 'seven' | 'goal' | 'halftime' | 'shootout' | 'end'
    phaseT                 // seconds in this phase
    half: 1|2, clock       // clock = seconds left in this half, see Clock
    score: [n, n], possession: 0|1
    slowmo                 // 1 = normal, smaller while an opponent shot flies, and for a short time while the child aims
    passive                // true = passive play: the attack takes too long. The referees raise an arm
    controlled             // id of the ball carrier (attack) or the active defender (defence), or null.
                           // The active defender steps out to the ball, or follows the thumb of the child
    players[14]            // index = id. 0-6 HOME, 7-13 AWAY, each in ROLES order (0 and 7 = GK)
      { id, team, role, nr, name, x, z, y, face, speed, anim, animT, out, bench, side }
      // y = jump height of the feet; face = rotation about y, 0 looks to +z, PI/2 looks to +x
      // anim: 'idle'|'run'|'dribble'|'pass'|'shoot'|'jumpshot'|'block'|'tackle'|'save'|'cheer'|'sad'|'sixseven'|'spinshot'
      // animT = seconds since anim started; side = -1|0|1, direction of a save/block in z
      // out = seconds of suspension left. The player first runs to the side line and sits there at z = 11.
      // bench = true: does not play in this half, sits at z = 11 with out = 0
    ball { x, y, z, vx, vy, vz, owner, mode: 'held'|'pass'|'shot'|'loose', target }
      // owner = player id or null; target = receiver id during a pass
    passOptions: [{ id, open }]  // HOME attack only; open 0..1, 1 = safe
    fire: null | 0 | 1     // the team that burns after three goals in a row, until the other team scores
    ball.fire              // true = the ball burns: the burning team has it, or a spin throw is flying
    aim: null | { z, y, chance }  // the child aims: spot in the goal plane, chance of a goal 0..1 right now
    shot: null | { team, y, z, t, eta }  // where (goal plane) and when the current shot arrives. t = seconds since release, eta = seconds left
    seven: null | { team, shooter, ready }  // seven-metre throw; ready = shooter may throw
    stats: [{ shots, goals, saves, steals }, {…}]
    duel: bool, away: null | { controlled, passOptions, aim }  // two children: the same three things for the child of AWAY. Those above belong to HOME
    shootout: null | { first, team, player, throws: [[bool], [bool]], score: [n, n], sudden: bool, winner: 0|1|null }   // see Shoot-out. player = who throws now
    drill: null | { id, done, need, misses, t, target: null | { x, z } }  // a lesson of the training. target = the star to run to

### Commands

    { type: 'pass', to: id }                 // HOME has the ball
    { type: 'shoot', z: -1..1, h: 0..1 }     // aim: -1/1 = left/right post, 0/1 = floor/crossbar. Also for a seven-metre throw
    { type: 'aim', z: -1..1, h: 0..1 }       // shows where 'shoot' with the same values would go. z: null ends it.
                                             // Accepted (true) only while a HOME player could shoot
    { type: 'move', x: -1..1, z: -1..1 }     // thumb stick, stays until the next 'move'. Steers the HOME ball carrier or the
                                             // active defender. 0, 0 = they run alone again
    { type: 'defend', target: id | null }    // AWAY has the ball. Tap an opponent: a defender tackles or blocks, the steered one if near. null = ball carrier
    { type: 'save', z: -1..1, h: 0..1 }      // AWAY shot is in the air, or their seven-metre throw is near
    { type: 'resume' }                       // leaves 'halftime'

### Clock

`clockPace()` in `rules.js` says how fast the clock runs: clock seconds per second of the match.

| When | Pace |
|---|---|
| From the throw-off on, also before and after a seven-metre throw | 1 |
| After a goal: the phase 'goal' and the phase 'kickoff' that follows it | 0.5 (`TIME.slowClock`) |
| During the six seven gesture (somebody has the anim 'sixseven', only at 7:6 and 6:7) | 0. After it 0.5 as after every goal |
| Before the throw-off of a half, at half-time, in a shoot-out and in the drills | 0 |

- A half has 90 seconds on the clock. A normal goal costs about 2 of them, not 4.
- **Slow motion:** the clock counts seconds of the match, not of the room. While a shot flies or the child aims, the whole match is slower, and so is the clock. After a goal `slowmo` is always 1, so the two never multiply. A replay, a pause and the short stop after a hit hold the match, so they hold the clock too.
- A suspension runs with the clock, also at half speed.
- **The time is over during a shot or before a seven-metre throw:** the throw still counts. Then the half is over, and nobody gets a rebound.
- **The time is over during the joy about a goal:** the goal counts. Nobody runs back, the scorers cheer to the end of `TIME.goal`, and only then comes the whistle.
- **The time is over on the way to the throw-off:** the whistle comes at once. With less than `TIME.lastKickoff` seconds left there is no throw-off any more: the teams stand ready, and the whistle comes at most 2 seconds later. So no throw-off is whistled off in the same moment.
- The HUD shows the clock a little paler in the phases 'goal' and 'kickoff' (`isClockCalm()` in `src/ui/logic.js`). So a slow or standing clock looks calm and not broken.
- In a duel only the host counts. The guest shows the clock of the snapshots.
- `tests/unit/sim-clock.test.js` checks all of this.

### Defence of HOME: `src/sim/defence.js`

- The active defender goes to the ball carrier or follows the thumb. A thumb that points roughly to the ball carrier leads the defender in front of the opponent, not past them.
- If the way to the goal is open behind the active defender, the nearest other one closes it. The rest mark the other opponents, the most dangerous first.
- A defender in the way slows the ball carrier. With a free way AWAY waits `clearWait` seconds (tuning.js) before the shot, so the child can react.
- AWAY defends with `moveDefence()` in `src/sim/ai.js`.

### Attack of AWAY: `thinkAway()` in `src/sim/ai.js`

- Fast break (`isBreak`): AWAY comes near the goal while at most two defenders are back. Then it runs straight on and shoots. One pass is allowed, only past a defender to somebody who is free.
- With a free way at the goal area AWAY never passes. If a defender stands beside the shooter, the shot comes a little later, so the child can still tackle.

### Drills: `src/sim/drills.js`

`DRILLS` says for every lesson who plays, where they stand, which commands count and how often the child has to do it.
One try: everybody runs to the places (phase 'kickoff'), then 'play' or 'seven', then a result, then the next try. After the last one comes 'end'.
The clock stands still. There are no fouls, no passive play and no automatic passes or shots of HOME, so a drill waits for the child as long as needed.
A tackle from the front always wins the ball, and a correct swipe always saves. The normal match does not change.

### Events

    { type, team?, player?, ... }
    'whistle', 'kickoff', 'pass', 'catch', 'intercept' , 'steal', 'shot', 'save', 'post', 'miss', 'block',
    'goal' {team, player, score, shootout?}, 'foul' {team, player}, 'suspension' {team, player}, 'seven' {team, player, shootout?},
    'stop' {team, player} = a tackle without a steal or a foul: the attacker has to stop for a moment,
    'passive' {team} = the warning for passive play, once per attack,
    'tactic' {team: 1, plan: 'press' | 'memory'} = only in "legend": a second defender comes, or the keeper has learned from a shot,
    'fire' {team} = this team burns now, told with the next kick-off. 'shot' and 'goal' of a spin throw have fire: true,
    'drill' {id, good, done} = a try of the training was right or wrong,
    'shootout' {team} = it begins, this team throws first,
    'throw' {team, player, good, score} = a throw of the shoot-out is over, score = of the shoot-out,
    'sudden' {score} = from now on every throw of the shoot-out can decide it,
    'halftime', 'end' {score, shootout?: [n, n]}, 'bounce' {player? = dribble}

When a goal makes the score 7:6 or 6:7 (`isSixSeven` in `src/shared/constants.js`), the scorer gets the anim 'sixseven' for `TIME.sixSeven`.
The phase 'goal' is longer by that time. The scorer looks to -x, the others step aside, and the view moves the camera in front of the scorer.

Fouls, seven-metre throws and the end of a half also send 'whistle'.

Passive play: after `TIME.passiveWarn` seconds of an attack `state.passive` is true until the shot or the end of the attack. After `TIME.passive` seconds HOME shoots alone.
A shot that the child did not ask for, also a seven-metre throw, is weak (`WEAK` in `tuning.js`): the keeper nearly always holds it.

Saves: in a part of them (`PARRY` in `tuning.js`) the ball bounces off the keeper, for HOME more often than for AWAY. Then both teams can get it. Weak shots are always held, and in the training a save ends the try.

Fire (`FIRE` in `tuning.js`): after three goals in a row a team burns until the other team scores, also after half-time. Both teams can burn. Every throw is then a spin throw (anim 'spinshot', a seven-metre throw without the turn): 20 % faster and with a 20 % higher chance of a goal. Passes are 10 % faster. HOME may shoot from 20 instead of 14 metres, but the keeper is much stronger against far shots. `state.aim.chance` includes all of this. The drills have no fire.

After the whistle at half-time and at the end `settle()` in `rules.js` ends all jumps, and who has landed in the goal area runs out. Only then everybody stands still.

### Legend: `src/sim/legend.js`

The opponent learns during the match. The values in `tuning.js` switch every part on. With 0 no random number is used, so the other modes stay the same.

- The mode is hard from the start, so the countries differ less than in the other modes (`LEGEND_GROWTH` in `tuning.js`).
- `memory`: the keeper is stronger near the last four shots. `state.aim.chance` includes it, so the aim marker shows it.
- `read`: AWAY shoots to the side where the child saves less.
- `press`: in some attacks two defenders go to the ball. Then a team-mate is free.
- `rush`: AWAY attacks faster while it is behind.

## Duel: two phones

Two phones in the same Wi-Fi or hotspot connect directly (WebRTC). There is no server: the two connection codes travel as QR codes. The phone that invites is the host and runs the sim. The other one is the guest.

| File | What it does |
|---|---|
| `src/duel.js` | the way to the connection: codes, camera, version check. Then it hands the messages to `main.js` |
| `src/net/code.js` | connection data <-> short text. Only known fields in a strict form reach the SDP |
| `src/net/link.js` | WebRTC without STUN or TURN, so it works only in the same network. Channel `sure` is ordered, `fast` may lose data |
| `src/net/qr.js` | draws and reads QR codes. The pictures of the camera stay on the phone |
| `src/net/mirror.js` | the match from the side of AWAY |
| `src/net/snapshot.js` | state <-> lists of numbers, and the picture between two snapshots |
| `src/net/remote.js` | `hostMatch` and `guestMatch`: both look like the match of the sim |

- **Mirror:** the guest gets the state with -x and with the teams swapped. So each child is HOME on the own phone, attacks +x and wears the own kit. View, ui, audio and input do not know which phone they are on. z stays, so left and right are the same on both.
- **Sim:** `m.human` says which teams are played by a child. The decisions depend on it, not on HOME or AWAY. A new rule must treat both children alike; `tests/unit/sim-duel.test.js` measures it. `DUEL` in `tuning.js` has the numbers. Both throws need the longer wind-up of AWAY, both keepers get slow motion, and only a right swipe holds shots into the corners.
- **Time:** the host sends 30 snapshots per second with its clock. The guest shows them 0.07 seconds later and moves softly between them. The slow motion is already in them.
- **Messages:** `hi` (version, team), `lobby` (hall), `start` (hall, snapshot), `s` (snapshot), `e` (events), `c` (command), `pause`, `resume`, `next` (second half, with a snapshot from the host), `again`, `bye`. The number of a snapshot counts on over all matches of a connection, so late ones are ignored.
- Everything from the other phone is checked: `unpack()`, `cleanEvent()`, `mirrorCommand()`, `cleanTeam()`.
- The host chooses the hall from the countries that are open there. A duel has no replay, no TV intro and no stop after a hit, because both phones must keep the same time. It never changes the world trip.
- The code is a link to the game, so the camera app of the other phone can open it. In a frame (previews) browsers block camera and connection, and the game says so.

## Coin toss: `src/shared/toss.js`

The coin decides who throws off. Mode 'toss' of `main.js` comes before every match against the computer, after the TV intro and also after "again" and "restart". The training has none.

    createToss({ scene: 0..2, random }) -> toss   // main owns it and moves its time
    toss { scene, up, t, since, pick, winner, stage: 'come' | 'ask' | 'throw' | 'show', done }   // since = seconds since the choice, -1 before
    toss.choose(0 | 1)       // star or ball for HOME. AWAY gets the other side
    toss.step(dt) -> ['beat' | 'throw' | 'land' | 'show']
    toss.finish() -> 0 | 1   // ends it at once: the team that throws off
    nextScene(last) -> 0..2  // never the same twice in a row. `main.js` stores the last one with the settings

- The result is random and fixed before the throw. Nobody can change it, and both teams win half of the tosses.
- After `TOSS.wait` seconds without a choice the game chooses.
- The button "next" ends it at any time. If the child has not seen the result, the ui event 'first' {team} says it in the match.
- A duel has no scene, because both phones must keep the same time. The host tosses the coin, and both phones get the event 'first'.
- For tests: `?scene=0..2` chooses the scene, `?first=0|1` the team when there is no scene. `?intro=0` also leaves out the coin toss, and then HOME throws off.

## Goal replay: `src/shared/replay.js`

Pure JavaScript. The match waits during a replay and goes on where it was.

    createRecorder().step(state, events) -> clip | null   // main calls it after every step. A clip comes once per goal, 0.9 s after it
    createPlayer(clip) -> { state, step(dt) -> events, done }   // state has the fields that the view needs
    highlightOf(goal, seen) -> 'late' | 'far' | 'corner' | null  // why a goal is shown without being asked

- A replay starts alone only after a special goal of the child: at most two per match, never twice in a row. A decisive goal in the last 15 seconds always counts.
- A goal of the opponent never starts alone. With reduced motion nothing starts alone.
- After every goal a button shows it, until the next attack. The pause card keeps the button for the last goal.
- A tap ends the replay. For tests: `?replay=0` leaves out the automatic ones.

## View: `src/view/index.js`

    createView(canvas, { teams, hall: countryId }) -> view
    view.render(state, dt)               // draws one frame. dt = real seconds. Handles all smoothing
    view.event(ev)                       // confetti, net movement, shake
    view.resize(width, height, left, bottom) // left = width of the notch, bottom = height of the home bar. The markers of the map keep away from both
    view.project(x, y, z) -> { sx, sy }  // CSS pixels in the canvas
    view.pick(sx, sy, { team, exclude }) -> id | null   // generous: nearest player within about 60 px
    view.setMode('menu' | 'team' | 'intro' | 'match' | 'replay' | 'map' | 'podium') // intro = TV flight from outside into the stadium, menu = slow camera flight through the hall, team = preview for the editor
    view.showPlayer(index | null)        // team mode: one player of HOME close up, or three players
    view.setHall(countryId, hello = null) // builds the stadium of another country. hello = another greeting on the boards, for a borrowed hall
    view.hello                           // the greeting that stands there now
    view.setStadium(clubId, { size, fill, hello }) // builds the stadium of a club, see Stadiums of the clubs. hello as in setHall()
    view.stadium                         // the stadium of a club that stands now, or null
    view.setTeams(teams)                 // new clothes, looks, boards and crowd without a restart
    view.intro() -> { t, open, done }    // seconds of the flight, open air or not, flight is over
    view.startToss(toss)                 // mode 'toss', see Coin toss. Every other mode ends it
    view.startReplay(clip)               // mode 'replay' with its own low camera, see Goal replay
    view.timeScale() -> 0..1             // factor for the game time of this frame. Below 1 only for a moment after a save, post, block or goal.
                                         // Counts real seconds, always 1 with reduced motion
    view.trophy(stars, where)            // 1..4 = bronze, silver, gold or diamond, 0 = hide. setMode hides it too
                                         // where: 'card' = cup beside the end card, 'table' = World Cup beside the ranking
    view.setMap({ progress, chosen, color, open, fly }) // for the mode 'map'. open = the camera glides down, fly = the plane flies to the next country
    view.mapSpots() -> [{ id, x, y }]    // CSS pixels: where the markers of the ui stand
    view.setPodium([first, second, third], level, cup = 'world') // cup 'euro' = the Eurotops, see euro-podium.js. For the mode 'podium'. Every other mode removes it
    view.podiumT                         // seconds since the ceremony began, -1 = none
    view.setQuality('low' | 'medium' | 'high') // medium: no reflections on the floor. low: also no finished picture (post.js)
    view.stats() -> { calls, triangles, shapes, pictures, shaders, polished, joke }  // joke = the boards show the "six seven" joke now
                                         // polished = number of players with gloss, 0 in 'low'

### Stadiums

This is about the 12 stadiums of the world trip. Those of the clubs have their own section below. `stadium.js` makes a plan from both, and `hall.js`, `outside.js` and `index.js` only read this plan.

| File in `src/view` | What it holds |
|---|---|
| `hall.js`, `halls.js` | the inside: court, boards, benches, goals; `HALLS` = colours and wall pictures of every country |
| `stands.js` | the steps, seats and decoration of the stands, one kind per country |
| `room.js` | walls, roof and lamps of closed halls |
| `places.js`, `outside.js`, `shapes.js` | the building from outside and the land around it. `open` = no roof, the land stays visible in the match |
| `moods.js` | sun, sky, mist, weather and colours of every country |
| `crowd.js` | the audience: fans, flags, scarves, banners and the walking fans. All of it moves in the vertex shader |
| `fans.js` | paths of the walking fans, places of the stairs (`AISLES`), who sits in which block (`blockOf`), who holds what (`dressSeats`), the wave (`wavePlace`), what the crowd feels (`crowdMood`). No three.js |
| `show.js` | light show of the entrance, camera flashes, goal colours on the stands. Draws nothing while nothing happens |
| `flight.js` | path of the camera in the TV intro |
| `toss.js`, `toss-film.js` | the coin toss: coin and people; places, flight of the coin and cameras without three.js |
| `paint.js`, `weather.js`, `post.js` | shaders: painted materials and sky, particles and light beams, finished picture (ink lines, mist, blur, glow), reflections on the floor |

The other files: `index.js` is the view itself, `figure.js` and `anim.js` build and move the players, `bench.js` says who sits, `camera.js` moves the camera,
`anim-move.js` holds steps, lean, braking and landing, `anim-throw.js` the throws, `anim-mood.js` celebrations, bench and idle, `anim-style.js` the style of every player, `anim-pose.js` the joint limits,
`referee.js` says where the referees run, what they show and what they wear, without three.js,
`impact.js` holds the numbers of a hit (stop, zoom, net, trail, sparks) without three.js, `trophy.js` the cup of the end screen,
`polish.js` is the material of the players, `light.js` the light of the hall, of the players and of the stands, `noise.js` the noise picture for fabric and hair, `boards.js` says where the boards stand,
`effects.js` holds the ball, the shadows and the confetti, `markers.js` the marks on the court, `joke.js` the joke on the boards, `geo.js` the tools for geometry.

- The ground and the floor of the court have no depth. They are drawn first, in the order sky -20, ground -15, shadows -14, floor -10. `post.js` works out their distance from the height 0.
- See-through effects use `veil()` in `effects.js`. It leaves the alpha channel alone, so the marks of the players stay.
- `hall.crowd.cheer(level, team)`: the fans of `team` are happy, the others slump at big moments. Without a team everybody cheers.
- `house.uHouse` in `light.js` is the brightness of the stands and the crowd, 1 = as bright as the court. `stage.uDim` dims things that get no light from the scene.
- Flags and banners stay behind the front edge of the stands.
- The throws in `anim-throw.js` depend only on `animT`. `WINDUP` there must be equal to the times in `tuning.js`; a test checks it.
- The zoom after a hit is at most 4 % and comes on top of the camera layout, which always counts with the fixed field of view.
- Objects on the layer `MIRROR` are reflected by the floor.
- `main.js` lowers the quality in two steps when the device is too slow.
- Budget for one frame in a match: at most 110 draw calls and 250,000 triangles in 'high'. A test checks it.

### Stadiums of the clubs: `src/view/cities/`

Every club of the league career has its own stadium: 54 German and 14 European ones. **One club, one file:** `src/view/cities/<id>.js`. Whoever builds a stadium replaces this one file and touches nothing else.
Read "Know this by heart" and "How to work" first, then `src/view/cities/kassel.js` (the pattern: the Cascade Arena). `dev/view/example.js` is a round circus, `berlin.js` is an animal, `aue.js` has figures in the corners. Look at the sheet of `--parts`. The rest of this section is the reference.

| File | What it holds |
|---|---|
| `cities/<id>.js` | one stadium. A file that calls `standard()` is a stub, `stub: true` |
| `cities/index.js` | `CITIES` = all files by id and `own` for the child's team, `EUROPE` = the 14 European ids. It never changes for a stadium |
| `kit/parts.js` | building parts for outside and inside. **The only import that a stadium file may have** |
| `kit/stands.js`, `kit/room.js`, `kit/niche.js` | the tools `s` and `r` below |
| `kit/moods.js` | light and weather to choose from |
| `kit/rules.js` | all limits as numbers |
| `kit/stadium.js`, `stadium.js` | turn a file, or a country of the world trip, into the plan that `hall.js` builds |

The ids: the German ones are those of `src/shared/clubs.js`. The European ones are the German names of the cities in small letters, like `koeln`:
`barcelona veszprem paris aalborg lissabon szeged nantes kielce trondheim bukarest zagreb athen porto goeteborg`. The order is that of `career-europe.md`.

#### Know this by heart

The short part. The rest of this section is for looking things up.

**What works**

- **One sentence first:** "The building IS a ..." (a hill of water, a circus, a dog). Write one function for its plan and use it outside, inside, for the steps of the roof and for the paths around the house. `cutOf()` and `ringOf()` are such plans.
- **The corners beside the goal** are in almost every picture of a match, and once more in the mirror of the floor. Put the character there: `corner: false` in `tier()` leaves them empty, and `niche()` builds in them, see "The corners beside the goal".
- **The floor mirrors** walls and lamps. Long bright shapes on the walls and lines of light under the roof make the court beautiful.
- **Strong contrast:** arches and windows need dark blue panes. Pale yellow on pale stone is lost.
- **Landmark:** strong dark colours, and two or three features, larger than in reality.
- **Soft things are `blob()`, round bars are `tube()`.** `loft` has flat faces and stands upright, so an animal made of it looks cut from wood.
- **Which part for what:** `extrude` with axis 'y' for terraces and pools, and with `holes` for the rings of a roof. `arcade` with n 1 for a gate. `onWall` for slanting walls. `battlement` with thin teeth for a railing. `loft` for a smooth hill, because `hill()` is uneven. `statue` and one or two extra pieces for a pose. `ribbon` with a list of colours for the front of an upper tier.

**Traps**

| Trap | What to do |
|---|---|
| Parts below the ground shine through it: ground and court have no depth | Outside a part may reach 1 m below 0, so that hills and bodies close with the ground (`blob(..., { low: -0.5 })`). Inside nothing goes below 0. The test checks both |
| Open frames, gaps and missing walls | In the flight one sees the court, the goals and the players behind them. Stands, crowd and room are not drawn there, so behind a gap the hall is empty. Close it with a lit pane, or show it on purpose |
| A sign, a face or a tip is cut off | At 4.6 s of the flight the upper edge of the picture cuts at 38 m over the front (x -40), 43 m over the middle (x 0), 49 m over the rear (x 40). Sizes 1 and 2 are almost never cut. In size 3 faces and signs stay below 38 m. High tips also become pale, because the picture is soft near its edges |
| Smoke | In `air` it is half see-through and pale. `smoke(shell, ...)` gives solid white clouds that are seen better. Both may rise from the building |
| A railing at d = 0 blocks the stairs | `rail(0, y, color, { gaps: true })`, also for `front` and `step`. The stairs are at x = -8.5, 5.5 and 19.5 |
| The wall picture flickers, or things stick through it | It hangs 0.12 m in front of the wall. With anything painted or built on that wall: `mural({ out: 0.7 })` |
| A dark gap between the far wall and the roof | `r.shell(..., { end: colour })` closes it. With `r.ceiling()` above `H` the walls must be as high as the ceiling |
| Clouds and large shapes under the roof | In `r.lamps` they stay white and mirror in the floor. In `r.beams` they get little light and turn brown |
| White things vanish in the sky, above all with snow | `mist: [colour, density, height, haze]`: lower the second value, in winter from 0.012 to about 0.004, and take a stronger blue for `top` and `low` |
| `put({ turn: PI })` mirrors left and right | see the table under "Parts" |
| Two colours in the same place flicker | let attached blocks begin 0.1 m inside the wall, and give layers 2 cm distance |
| Seats too close | 0.55 m between two fans. `tier()` keeps it, `seat()` and `sit()` do not |

**Budgets to plan with.** The bytes are the tightest limit: 10,000 after minifying. Aim for 8,500 in the first version, because the corrections need the rest.

| | Head and ground | House | Landmark | Stands | Room | Picture | In reserve |
|---|---|---|---|---|---|---|---|
| A building | 2,400 | 2,000 | 1,300 | 900 | 1,000 | 1,500 | 900 |
| A figure (animal, object) | 1,500 | 3,500 | 1,100 | 900 | 900 | 1,200 | 900 |

What saves bytes: colours in constants at the top. One helper for the motif of the stadium, used outside, inside and on the landmark. Loops over lists of numbers instead of many calls. The large parts of the kit instead of own shapes. `brush(g)` in the picture. Few different parts, because each name in the import costs 10 to 15 bytes. Comments and line breaks are free.

Triangles are the second limit, outside (50,000 in all sizes) as well as inside (105,000 in size 3). The test prints who uses them. What things cost:

| Outside | Triangles | Inside | Triangles |
|---|---|---|---|
| small figure, `statue` | 350 to 400 | a fan | 92, from the sixth row on 65 |
| `beast` | 280 | everything in `room` | counts twice, because the floor mirrors it |
| `tree` / `fir` / `poplar` | 178 / 46 / 52 | `b.ball()` | 120. As a lamp `b.ball(r, o, 6, 4)`: 36 |
| `gabled` / with beams | 44 / 260 | `b.box`, `block`, `beam` | 12. A woven or tiled wall of `quad`: 2 each |
| `blob` / with seg 10, rows 6 | 396 / 100 | chair of `tier()` or `s.chair()` | 4. Own chairs of two boxes: 24 |
| one bay of an `arcade` | 56 | `tube` with 8 sides | 16 for each piece + 12 |
| `fountain`, `smoke`, 12 m of `fall` | 400 to 480 | round `windows` | 9 each |

In size 3 about 950 seats are enough. Each one costs 65 to 92 triangles when it is taken.

#### How to work

    STADIUM=kassel node --test tests/unit/cities.test.js                  // the test for one stadium, about 5 seconds. Several: STADIUM=kassel,aue
    node scripts/stadium-preview.mjs kassel --out <folder>                // four sheets of pictures and the numbers, about 1 minute
    node scripts/stadium-preview.mjs kassel --size 0 --out <folder>       // only the studies: landmark, plan from above, three fronts, wall picture. 2 seconds
    node scripts/stadium-preview.mjs kassel --size 3 --out <folder>       // only one size, 20 seconds
    node scripts/stadium-preview.mjs --parts --out <folder>               // the larger building parts, each one with the lines that build it
    node scripts/stadium-preview.mjs league1 --sheet --out <folder>       // compares clubs: a list of ids, league1, league2, league3, europe or all

Test and preview run the same checks. Both print the bytes of the file and every number of the test with its limit beside it, so you see how much is left. Lines with `LOOK AT THIS` do not make the test red: they name a place that is probably ugly, such as a hole in the roof, a flickering wall picture or a sign that is cut off.

Look at the pictures after every change: three of the flight, one when it comes in, attack, fast break, menu, the roof from the court upwards, and empty stands. The test finds what breaks the game, but it does not see whether a stadium is beautiful. A stadium is finished when:

- somebody who knows the city names the landmark without help,
- nobody can confuse it with another stadium: a shape, a roof and a front of its own. A box with another colour is not enough,
- all three sizes are clearly the same stadium, and each one is grander than the one before,
- the test is green.

#### The file

    import { block, dome, tower } from '../kit/parts.js';
    export default {
      id: 'kassel',                                     // name of the file
      name: { de, en },                                 // name of the stadium, at most 22 letters, no second one may have it. Not the name of a real hall, sponsor or club
      hello: { de, en },                                // greeting on the boards, at most 14 letters, like 'MOIN!'
      colors: ['#e0313d', '#ffffff'],                   // colours of the club, every function gets them
      look: { out, wood, area },                        // floor: beside the court, the court, the goal area of the opponent. `area` stays warm: the own one is blue, so a child knows the direction
      mood: { like: 'gold', weather: 'leaves' },        // light outside. Every value of moods.js can be changed, for example mist: [colour, density, height, haze]
      light: 'warm', floor: 'warm',                     // light inside, and light on the floor. Also as { like: 'warm', ... }
      hall: ({ pick }) => ({ x: pick(30, 34, 41), z: pick(20.5, 24, 31), h: pick(13, 14, 18) }), // inner size. These are the values without `hall`
      ground(o) {},                                     // land around the stadium. The same in all sizes
      house(o) {},                                      // the building
      landmark: { name: { de, en }, at: [80, -120], turn: -0.3, scale: 1, build(l) {} },
      stands(s) {},                                     // steps and seats
      room(r) {},                                       // walls, roof, lamps
      mural(g, w, h) {},                                // the picture of the city, painted on a canvas of 1024 x 256 points. Another size: art: [1024, 512]
      glass: true,                                      // optional: a roof of glass, so that the land stays visible in the match. Needs look.steps: [colour, colour]
    };

`open: true` (no roof, no `room`, no `mural`) exists for European clubs only. German clubs always have a closed hall.

Every function gets one object. These fields are in all of them:

- `size` = 1 small sports hall (league 3), 2 hall (league 2), 3 big arena (league 1). European clubs are only built with 3.
- `pick(a, b, c)` = the value for the size. `grow` = 0, 0.5, 1.
- `rnd()` = 0..1 and `rnd(a, b)`: the same numbers every time. `dice(seed)` makes more of them. Never `Math.random`.
- `colors` = those of the file. `X`, `Z`, `H` = inner size of the hall.

The functions keep nothing between two calls. Texts stand in the file in both languages, so that 68 builders never edit one text file. This is the only exception from `i18n.js`.

#### Space

The axes are those of the court, see Space. Metres, y up. The fans come from -x. The TV flight comes from the right front, (78, 62, 176), goes around to (-108, 33, 64) and ends in front of the door at (-46, 8.5, 3). So it shows **the front (-x) and the long side (+z)**, and behind the stadium the land at -z and +x.

| What | Limits |
|---|---|
| Building (`shell`, `lamp`, `glass`) | x from -50 to 41 / 49 / 57, z up to ±31 / ±37 / ±43, height up to 30 / 38 / 50 for size 1 / 2 / 3, at most 1 m below the ground. The front stands at about x = -37 in all sizes, a porch may reach -43. So a stadium grows to the back, to the sides and up |
| Landmark and land | stay out of the plot of size 3, in all sizes. Only smoke in `air` may float over it. `o.free(x, z, metres)` says where there is room |
| Way of the fans | x from -138 to -44, z ±5, free up to 5 m. Paint it on the ground. Flags of both teams stand at z = ±20, x from -88 to -50 |
| TV flight | 2.5 m around the camera are free |
| Landmark | visible with its top for at least 1.8 seconds in the flight. Good: **40 to 55 m high, at about x 80, z -120**, larger than in reality. Low and wide ones, like a bridge, may be longer |
| Hall inside | far wall x 27–33 / 31–39 / 36–45, side walls z 17–24 / 20–29 / 25–35, height 13–16 / 13–19 / 14–26 |
| Free air | \|z\| < 15.1, x < 25.1, up to 11.5 m: court, boards, benches, referees, spotlights and all cameras of match, replay, coin toss and menus. Only the roof may hang over it |
| Seats | 120–420 / 330–800 / 700–1350, 0.55 m between two of them, at least 40 on the left and 40 on the right side, because there the fans of the two teams sit |

**Why not higher than 55 m:** the flight has a soft blur like a photo of a small model (`post.js`). It is strongest near the upper and lower edge of the picture, up to 92 % there, and grows with the distance. A landmark of 70 m becomes pale at the top, and the edge cuts it off.
**Where:** at x 80, z -120 it stands right of the stadium at the start of the flight and left of it at the end. When a high part stands at the rear corner of the biggest size, it covers a landmark at x 82 in the first picture: x 90 to 96 helps, or z -150 to -160. Around x 120 to 130 the biggest size covers it at the end. Beyond x 150 it is outside the first pictures.
The test counts a moment only when half of the landmark is in the picture, it is large enough, and its highest point is neither behind the building nor above 96 % of the height of the picture.

Boards, benches, goals, court, walking fans, crowd, flags of the teams and the light show come from the system and are the same everywhere. The ceremony has a scene of its own.

#### `ground(o)` and `house(o)`

`o` has one Builder for every material. A shape in a Builder costs triangles, but never a draw call.

| Builder | For |
|---|---|
| `ground` | flat areas at y = 0, painted in the order of the calls: first `disc(ground, 0, 0, 720, 720, colour)` for everything. A clear blue moves like water |
| `land`, `glow` | scenery: lit, and shining by itself |
| `air` | half see-through smoke and steam, also over the building. Solid clouds: `smoke(shell, ...)` or `smoke(land, ...)` |
| `shell`, `lamp`, `glass` | the building: lit, shining (windows), see-through panes |

- **`house()` may paint on the ground too.** It gets `ground`, and it runs after `ground()`, so its areas lie on top. Everything around the house that grows with the size belongs there: pool, garden, paths, a square. `ground()` is the same in all sizes, so there it would be covered by the big house or lie far away from the small one.
- **Water that flows:** a blue without any red, from about `#0080c0` to `#00c0ff`, moves down in `lamp`, `glow` and the `glow` and `lamps` of the hall. `WATER` is such a colour, and `fall()` and `fountain()` use it. Any other blue there stands still, as in Kassel.

- `o.sign({ text, at, w, h, turn, back, ink })` writes on the building, at most 4 signs. Without `text` it is the name of the stadium. `turn` = -PI / 2 over the entrance, 0 on the long side.
- The same things in different sizes: give `pick()` to lengths and numbers, and add parts with `if (size > 1)`: towers, a second roof, masts, more windows.

#### `landmark.build(l)`

`l` has `land` and `glow`. Build at the origin, standing on y = 0, with the front to +z. The system puts it at `at` = [x, z] or [x, z, y], turns it by `turn` (radians: -0.5 looks a little to the entrance) and scales it. `at` can be a function `(k) => k.pick([..], [..], [..])` when a size needs another place.
A landmark needs its two or three typical features, exaggerated, and strong contrast. Small details are lost in the flight.

#### `stands(s)`

Sides: `'left'` (z < 0), `'far'` (behind the goal), `'right'`. u = metres along a side: x from -16 to 25, or z from -15.1 to 15.1. d = metres behind the front edge. The match camera mostly shows the first three to five rows, so the character belongs there: seats, edges, colours.

    s.tier({ at: 0, rows: 6, run: 0.95, y: 0.6, rise: 0.6, color, seat, paint, space: 0.98, gap, sides: 'all', corner: 'round', u, edge, float: 0, stairs, walk }) -> { d, y }

- The usual way to build. It makes steps, seats, places and stairs, and returns its end, where the next tier can begin. The first tier starts at `at: 0` with `y` below 1.2.
- `seat`: `'chair'`, `'bench'`, `'cushion'`, `'log'`, `'none'`, or a function `([x, y, z], face, { u, side, row })` that builds one. `s.chair(place, face, color)` in it is the usual chair, 4 triangles.
- `paint` = colour of the seats: a colour, a list for blocks, or `(u, row, side) => colour` for stripes, waves and pictures. In corners u = 99 and side = `'corner'`. `color` = colour of the steps, also as a list for the rows. `edge` = a thin line in front of every row.
- `corner`: `'round'`, `'cut'`, `'square'` or `false`. `u: { left: [-10, 20] }` makes a side shorter. `gap(u, row, side)` leaves places out. `float` = thickness of an upper tier that hangs in the air.
- Low-level: `s.step(d, w, h, color, { y0, sides, corner, len, u, b, gaps })`, `s.box(side, u0, u1, y0, y1, d0, d1, color, builder)`, `s.seat(side, u, y, d)`, `s.at(side, u, y, d)` -> [x, y, z], `s.along(d, space, (u, side, [x, y, z], face, i) => {}, { sides, y, u })`, `s.free(u, side)` = not on the stairs.
- Decoration: `s.rail(d, y, color, { sides, t, h, u, gaps })`, `s.front(d, y0, y1, color, { sides, corner, w, len, gaps })`; `gaps: true` leaves the stairs free, which every railing in front of or inside the first tier needs, `s.ribbon(d, y, h, color, { sides, len })` = a bar of light, `s.drape(side, u0, u1, y, h, d, colors)`, `s.flag(x, y, z, color, size)`, `s.corners((x, z, side) => {})`.
- `s.screens()` = two video walls in the corners with a live picture. They need free corners and cost 4 draw calls.
- Builders: `s.solid` and `s.glow`. `s.shirts` = shirt colours of the two teams.

**Fans:** build all places. The system fills them: `fill` 0 takes 12 % of the places, 1 takes 97 %. The same fans always come first, friends sit together and the front fills first. So empty places must look good too.

#### The corners beside the goal

`s.niche(b, (b, q, sit) => {}, { m, y, scale })` and `r.niche(...)` build the same thing in both corners, at the origin, with the front (+z) turned by 45 degrees to the court. q = -1 left, 1 right. `b` is a Builder or a list. The place is (25.1 + m, 15.1 + m), m = 2.2 / 3.3 / 5 for size 1 / 2 / 3 without an option.

- The tiers need `corner: false`, or a `gap` for side `'corner'`.
- What worked in Aue: a figure of 8.6 / 9 / 10.8 m with the normal m, on a round foot with a radius of 2.1 / 2.8 / 3.4 m.
- The corner is as deep as the hall allows: X - 25.2 and Z - 15.2. With a hall of 31 x 21, 35 x 25 and 43 x 33 that is about 6 x 6, 10 x 10 and 18 x 18 m.
- `const p = r.cut(metres, { color })` builds walls with slanting corners and returns their points. `[p[1], p[2]]` and `[p[3], p[4]]` are the slanting walls, for `onWall`, `arcade` or `fall`. Behind a figure leave room: cut 3.5 / 8 / 13 m worked.
- **A hut with fans inside:** `sit(x, y, z)`, only in `stands(s)`, adds a place for a fan in the coordinates of the hut. He looks to the court.

      niche(solid, (b, q, sit) => { block(b, -2.5, 0, -2.5, 2.5, 1, 0, WOOD); for (const x of [-1.2, 0, 1.2]) sit(x, 1, -0.8); });

  Without `niche`: `s.seat('far', u, y, d, face)` with u = z, d = x - 25.18 and face = the same angle as `turn` in `put()`.

#### `room(r)`

The far wall is at x = `r.X`, the side walls at z = ±`r.Z`, the height is `r.H`. There is no wall behind the camera. Builders: `r.walls` and `r.glow` always stay, `r.beams` and `r.lamps` are the roof, which is hidden when the camera is above it.

- **Walls:** `r.plain({ color, side, band, y, h })`, `r.band(y, h, color)`, `r.round([[x, z], ...], { color, h, y })` for a wall with corners or curves, `r.pillars({ color, w, step, h, sides, from, seg })`, `r.on('far' | 'left' | 'right', (b, length) => {}, builder)` = coordinates of a wall: x from its left end, y up, z into the hall. The third argument may be a list: `r.on('left', ([b, g], length) => {}, [r.walls, r.glow])` for a candle with its flame. `r.wallOf.far`, `.left`, `.right` are the same walls for `onWall`. `r.cut()` and `r.niche()`: see the corners above.
- **The picture of the city:** `r.mural({ on: 'far', from, to, y0, y1, part, frame, out: 0.12 })`, from and to in metres from the left end of the wall. `r.picture([12 numbers], [u0, u1])` takes any four corners, for a bent wall. It may hang several times. **It must hang low,** right above the last row behind the goal: its lower edge 1.2 to 5.5 m above the floor. An upper tier belongs on the left and right side, not in front of the picture.
  **When it is seen:** behind the menus (at least 2 % of the screen) and when the flight comes in (at least 0.8 %), in all sizes. In a match only while the ball is far from the goal: in a fast break the camera sees the far wall up to about 6 m above the floor. So in the small hall leave out the stand behind the goal, and the picture fills at least 3 % of the screen in a fast break. In the larger halls the stand covers most of it. In an attack at the goal the camera looks down and sees the far wall only up to about 1.5 m, so nobody sees the picture there. Seats, edges and the corners carry the character then.
- **Roof:** `r.ceiling(color, y)`, `r.trusses({ color, shade, step, h, y })`, `r.arches({ color, step, foot, w, flat })`, `r.purlins([[z, y], ...], color, w)`, `r.shell((u, v) => metres, { y, nx, nz, color, end })` for tents, waves and vaults. `end` = colour of the wall that closes the gap between the walls and a roof that is higher, for example the triangle under a gable.
- **Lamps:** `r.strips({ rows, step, l, w, y, color })`, `r.pendants({ shape: 'ball' | 'box' | 'cone' | 'drum', rows, step, r, y, color })`, `r.ring({ x, z, rx, rz, y, w, color, e })`. A larger size has more light. Everything here counts twice: lamps need few segments.

`mural(g, w, h)` paints with `const { box, disk, poly, sky } = brush(g)` and the usual functions of a canvas context, without pictures and without `g.canvas`. Large shapes, clear colours, no text, the landmark in the middle. Paint the whole area, also the sky.

#### Parts

All take a Builder first. A colour is `'#rrggbb'`. A `wall` is `[[x0, z0], [x1, z1]]` from its left to its right end for somebody in front of it. `wallsOf(x0, z0, x1, z1)` gives `{ front, side, rear, far }` of a block. A `box` is `[x0, z0, x1, z1]`.

| Kind | Parts |
|---|---|
| Tools | `put(b, { at, turn, scale, rot }, (b) => {})` moves what fn builds, `copies(b, [{ at, turn, scale, rot, light }], (b) => {})` = the same thing many times and fast, `onWall(b, wall, (b, length) => {}, y)`, `spread(rnd, n, box, ok, fn)`, `dice(seed)`, `arcOf(p, q, rise, n, flat)`, `brush(g)` for the wall picture |
| Plans | `cutOf(x0, x1, z, cut)` = a rectangle without its corners, `ringOf(n, { x, z, rx, rz, e })` = a round plan, `starOf(n, r, q)` = a star or a fort, `sidesOf(plan)` = all its walls, looking to the outside |
| Solids | `block(b, x0, y0, z0, x1, y1, z1, color)`, `extrude(b, [[u, v], ...], { axis, from, to, color, edge, holes })` = any outline becomes a solid, `loft(b, [[y, rx, rz, color], ...], { seg, e, at, from, to, skip })` = any round or angular body, `post`, `cone`, `beam(b, p, q, width, color)`, `path` = square bars through points, `arch(b, p, q, rise, width, color, n, flat)`, `quad`, `face`. Methods: `b.box(w, h, d, { color, at, rot })`, `b.ball(r, { color, at, scale }, w, h)` |
| Round and soft | `blob(b, [x, y, z], [half sizes], color, { e, seg, rows, taper, rot, low })` = a smooth body: animals, food, cushions. `tube(b, [p, q, ...], r, color, { top, seg, tip, point })` = a round bar through points: horns, tails, legs, spouts, pipes, and with `seg: 6, tip` a pencil. `arcOf()` gives the points of a curve |
| Fronts | `arcade` (`point: true` = pointed arches), `windows` (`round: true` or `'point'`), `colonnade`, `battlement`, `steps`, `timber`, `clock` |
| Large pieces | `rampart` = wall of a castle with towers, `temple` = also only the front of a palace with `m: 0`, `nave` = long house of a church, `bridge` = with pylons and cables. A viaduct is an `arcade` |
| Roofs | `gableRoof`, `vaultRoof`, `hipRoof`, `sawRoof`, `dome`, `tent`, `onion`, `sheet(b, box, { y, nx, nz, height: (u, v) => metres, color })` = every other form |
| Towers, figures | `tower({ at, y, seg, parts, roof })`, roof 'spire', 'tent', 'dome', 'onion', 'crown' or 'lamp' = a lighthouse, `lattice`, `wheel`, `sails` = of a windmill, or a propeller, `statue`, `beast`, `eiffel`, `flagpole` |
| Land | `hill`, `road`, `disc`, `field`, `gabled`, `house`, `tree`, `poplar`, `fir`, `palm`, `acacia`, `hedge`, `lamppost`, `boat`, `ship` |
| Water, smoke | `fall(b, u0, u1, y0, y1, d, foam, color)` in the coordinates of a wall, `fountain(b, x, y, z, h, r, color)`, `smoke(air, x, y, z, { h, r, drift })` |

**How `put()` turns.** `turn` is the angle about the vertical axis, `rot: [x, y, z]` tilts before that, as in `b.box` and `b.ball`: `[0.3, 0, 0]` nods to the front, `[0, 0, 0.3]` leans to the local -x.

| `turn` | the front, local +z, looks to | local +x points to |
|---|---|---|
| 0 | +z, the long side | +x |
| PI / 2 | +x | -z |
| PI | -z | -x |
| -PI / 2 | -x, to the fans | +z |

Example: the leaf of a door in the front wall (x = -41), built from its hinge along local +x: `block(b, 0, 0, -0.2, 5, 9, 0.2, RED)`. With the hinge at z = -6 `turn: -PI / 2` closes it, because +x then points to +z. `turn: PI` opens it to the fans, `turn: PI - 0.5` opens it further than 90 degrees.

The options with their defaults stand above each part in `kit/parts.js` and `shapes.js`. A new large part needs a sample in `dev/view/parts.js`: the sheet of `--parts` shows it and the test builds it.

`mood`: morning, day, gold, dusk, night, grey (rain), winter (snow), autumn (leaves), spring (petals), south. `weather`: null, rain, snow, petals, leaves, confetti, sand, dust. `sun` = direction [x, y, z] with z ≥ 0.3, otherwise the side in the picture is dark.
`light`: warm, cool, sunny, soft, gold, show. `floor`: these and violet, rose, ice. The names of the countries work everywhere too.

#### Budgets

| | Size 1 | Size 2 | Size 3 | Why |
|---|---|---|---|---|
| Triangles inside | 60,000 | 85,000 | 105,000 | stands + 2 × room, because the floor mirrors it, + full crowd. Players, shadows, goals and effects need about 122,000 more in a match and 140,000 behind the menus. The limit is 250,000 |
| Triangles outside | 50,000 | 50,000 | 50,000 | land, building and landmark. The flight needs about 75,000 more |
| of them the landmark | 15,000 | 15,000 | 15,000 | |
| Draw calls | – | – | – | nothing to count: at most 93 in a match, 98 with video walls and a glass roof. The limit is 110 |
| Size of the file | 10,000 bytes | | | after minifying, so comments and line breaks are free |

68 files at the limit make the game about 2.1 MB instead of 1.4 MB, or 780 KB instead of 470 KB compressed (a file of 10,000 bytes adds 4 to 5 KB, measured with Kassel and the example). The start takes the same time (measured with files of 9,000 bytes and a processor four times slower).
With `glass` or `open` the land counts twice inside, so keep it below 15,000.

#### In the view

    view.setStadium(id, { size: 1..3, fill: 0..1, hello: null | text })  // hello = another greeting than that of the file, for the Eurotops. Builds the stadium of a club. 'own' = of the child's team, in its shirt colours. An unknown id gets the same
    view.stadium -> { id, size, fill, name, landmark } | null  // name and landmark in the language of the game. null in a country of the world trip
    view.setHall(countryId)                           // back to a hall of the world trip

- The old stadium is removed completely before the new one is built. `tests/e2e/stadiums.spec.js` checks this over 50 changes. The same id, size and fill again do nothing.
- When a stadium file fails, the match goes on in the stadium `own`, with a warning in the console.
- Call `setTeams()` before `setStadium('own')`, because the stadium takes the colours of HOME.
- In the TV flight of a closed hall stands and crowd are not drawn.

#### In the career

`prepare()` in `main.js` builds the stadium of the next match while the screens of the career are open: `arenaOf(career)` says which one, `sizeOf(league)` in `kit/rules.js` how big it is (league 3 -> 1, 2 -> 2, 1 -> 3), and how full it is comes from Fans. The size belongs to the league of the match, so the child's own stadium grows after a promotion. The teams are set before it. `leaveCareer()` goes back to the country with `setHall()`.

It works with stubs and with finished files. Tests must not expect a name, a greeting or a landmark, because they change when a stadium gets built.

### World map: `src/view/atlas.js`

| File in `src/view` | What it holds |
|---|---|
| `atlas.js` | scene and camera of its own, plane, route, ships, clouds (`cloudX`) |
| `atlas-data.js` | bakes the land into a picture: coast, distance to the coast, sand or ice, woods. No three.js |
| `atlas-props.js` | landmarks, mountains, trees, clouds, ships and the plane |
| `atlas-paint.js` | shaders and light of the map |

- Positions are in units of 100 points. The shaders multiply by `SCALE`, because `post.js` measures in metres.
- The world bends away behind z = -1.2. Every projection must use `drop(z)`.
- The picture goes through `post.js` like the stadiums from outside. On 'low' it is drawn directly.
- `atlas.due` allows about 30 pictures per second. With reduced motion there is a new picture only after a change.
- After the map `lit = ''` makes `setLight()` bring back the mood of the hall.
- The ui draws the markers and texts. The camera stands still after its glide, so the markers are easy to hit.

### Ceremony: `src/view/podium.js`

- It has a scene, a camera and 13 figures of its own, so the figures of the match stay untouched.
- The scene is drawn 6 times as large, so that ink and mist of `post.js` fit. The figures carry no mark and get ink lines.
- With reduced motion it is one still picture.

### Stands: `src/view/stands.js`

`STAND_OF` gives every country its kind of stands. No kind is used twice.

    buildSeats(kind, b, glow, look, shirts) -> { seats, heightAt }
      // b, glow = Builder of geo.js for the lit parts and for the lamps. buildSeats adds the shapes to them
      // look = HALLS[country], shirts = the shirt colours of both teams
      // seats = [[x, y, z, face, random 0..1]], one per spectator
      // heightAt(d) = height of the step d metres behind the front edge. 0 in front of the stands, and it never goes down

- The front edge is at z = 15.18 and -15.18 on the long sides and at x = 25.18 behind the far goal. Nothing may stand in front of it.
- Nobody sits on the stairs. They are at the three x values in `AISLES`, on both long sides.
- The side behind the camera has no stands in the match. `outside.js` shows simple ones there during the TV flight.

`fans.js` gives the place of the walking fan i at the time t. Both functions fill and return `out`.

    streetFan(i, t, roof, out) -> { x, y, z, face, size }     // outside. roof = true: around the stadium, otherwise along the path to the entrance
    standFan(i, t, heightAt, out) -> { x, y, z, face, size, walk } // inside: behind the boards, and up and down the stairs

### Referees: `src/view/referee.js`

The two referees belong to the picture only. The sim does not know them, so they never touch the ball and nobody can tap them.

- They are the figures 14 and 15. Each one keeps one half: in the half of the attack a referee stands beside the goal, the other one follows the play at the opposite side line.
- Each one runs on a track outside the court (`track()`): behind the goal line, round the corner and along the side line. So they never meet a player and never have to dodge. They start only when the ball has moved a real distance. They never stand in front of the camera at 7:6.
- Signals come from the events: foul = arm in the direction of the attack, seven = arm to the mark, goal, suspension and end of a half = arm up with a whistle. `state.passive` = arm up without a whistle.
- `refereeShirt(teams)` picks a colour that nobody on the court wears.
- They have only the soft shadow and no reflection on the floor. This keeps a frame inside the budget.
- The menu and the team editor show no referees. After a cut (replay, new match) they stand at the right place at once.

### Players and the finished picture

- The style of the players does not depend on the style of the stadium: no ink lines, no mist, no blur and no change of colours. A child must see them clearly in every country.
- Their material is `polishFigure()` in `polish.js`: fabric, strands of hair, highlights and a bright edge. `'low'` switches these off. The vertex attribute `gloss` says how shiny a part is.
- They have their own light, `light` in `halls.js`, with pale colours so that shirts keep their colours. The hall and the crowd use the lights of the scene. A film curve only changes bright spots.
- The material writes a mark into the alpha channel: 0 for players, 1 for everything else. `post.js` keeps the marked pixels as they are.
- `mark` in `paint.js` is 1 only while `post.js` draws the scene. Without `post.js` (quality 'low' or no WebGL 2) and in the reflections it is 0, so the players are opaque.
- `Builder.tint()` paints shade into the vertex colours of the figures: below the chin, under the arms. This costs nothing per frame.
- The floor reflects only players who are in the picture and not on the bench.
- In the TV flight outside, `post.js` changes the whole picture, players too.
- `HALL_LIGHT` in `light.js` gives every country a pale hall light of its own. Only the TV flight outside uses the sun of `moods.js`.
- `FLOOR_LIGHT` in `light.js` gives the floor the mood of the country, in the flight and in the match: warm in the middle, coloured at the edge, with streaks of the lamps. It never changes the players.
- `wall.js` draws the two video walls of the arena (USA): a live picture, the score, and the crest of the scorers after a goal. `post.js` makes the live picture only in a hall with walls. On `'low'` the walls show the team colours.
- The ball and the goals use `glossy()`, buildings use `painted()`, walls inside `walled()`, stands `housed()`, boards and lamps `dimmed()`, the land uses `ground()`. They have no mark.

### Coin toss

- Three films: a crane shot with a coin in the hand, a camera on the shoulder with a coin that dances on the floor, and a camera under the roof.
- It is dark (`TOSS_DARK` in `light.js`), only the six spotlights of `show.js` shine on the centre (`tossAim`). `show.dark` goes from 1 to 0 when the match starts: then the playing light comes on.
- `spotlight` in `polish.js` makes everybody outside the centre dark. `stage.uEve` turns the sky of an open stadium into an evening.
- The two referees and the players are the figures of the match. `toss.js` has a state of its own for them, so the match stays untouched.
- With reduced motion there are still pictures with cuts.

### TV intro

Mode 'intro' of `main.js` runs before a match that starts from the map, not after "again" or "restart". The match waits. The coin toss follows. `src/shared/intro.js` holds the times.
The path is in `src/view/flight.js`. A coloured band of the ui hides the cut into a closed hall. A tap ends the intro. With reduced motion there is one still picture instead of the flight.
For tests: `?intro=0` leaves it out, `?quality=low` starts with the simple picture.

The boards around the court sometimes show a "six seven" joke instead of the teams. `src/view/joke.js` decides when:
first after 10 to 25 seconds, then for 6.7 seconds, then again after 25 to 50 seconds. It only changes the picture and never the match.

## Input: `src/input/index.js`

    createInput(element, { view, getState, onCommand, onHint }) -> { setEnabled(bool), destroy() }

What a gesture means depends on the state:

| State | Tap | Drag on the left | Drag on the right |
|---|---|---|---|
| HOME has the ball | pass to the tapped player | steer the ball carrier | aim, lift the finger to shoot |
| AWAY has the ball | tackle or block | steer the active defender | save, if a shot may come |
| AWAY shot in the air or AWAY seven | - | save in this direction | save in this direction |
| HOME seven, ready | - | aim, lift the finger to throw | aim, lift the finger to throw |

- Left means the left 42 % of the screen. The stick appears under the thumb. Steering is optional.
- The aim depends only on the movement of the finger, not on the player. Pulling down or going back to the start cancels.
- One finger can steer while another one taps or aims.
- `onHint(kind, ok)`: kind is 'move', 'pass', 'shoot', 'defend' or 'save'.

## UI: `src/ui/index.js`

    createUI(root, { teams, team, progress, settings, onWorld, onTeamOpen, onTeam(saved team), onTeamFocus(index | null), onTeamDone, onStart({country, difficulty}), onChoose(countryId), onRank, onFinal, onSkip, onTossPick(0 | 1), onTossDone, onReplay, onReplayDone, onSchool, onLesson(id), onCareer, onCareer...(), onPause, onResume, onRestart, onQuit, onHalftimeDone, onSettings(settings), project }) -> ui
    ui.showMenu() / ui.showWorld(countryId) / ui.showTeam() / ui.showIntro(countryId | { club, mine, round, neutral, hall }) / ui.showMatch() / ui.showPause({ duel, career }) / ui.showHalftime(state) / ui.showEnd(state, result of recordResult | { duel } | { career: true, euro, fans: { now, before } })
    ui.showRank() / ui.showFinal() // world ranking, ceremony of the World Cup (rank.js)
    ui.moveMap(view.mapSpots())   // every frame of the map
    ui.showWelcome('world' | 'career') / ui.showSchool() / ui.showLesson(state, { ...result of recordLesson, id, tasks })
    ui.startLesson(id | null) // before showMatch(): shows the task instead of the score, and the finger for the gestures of this lesson
    ui.setSchool(school) / ui.setTasks(tasks.list)
    ui.offerReplay(any, now) / ui.showReplay({ team, player, why })
    ui.updateIntro(view.intro()) // every frame of the intro
    ui.showToss(toss) / ui.updateToss(toss) // the coin toss (toss.js), update every frame
    ui.setTeams(teams)        // after onTeam and in another country
    ui.setProgress(progress)
    ui.update(state)          // every frame; only touch the DOM when a value changed
    ui.event(ev)              // short messages such as "TOR!"
    ui.hint(kind, ok)         // input reports a gesture, so the finger hints know what the child has learned
    ui.setLanguage('de'|'en')
    ui.link.link(step) / ui.link.warn(key) / ui.link.copied() / ui.link.lobby({ hall, host, choice }) // two phones (link.js). onLink and on.<action>() report the buttons

After a new screen no tap counts for a moment (0.15 or 0.5 seconds), so that a child who still swipes presses nothing by accident. The time of the tap decides, not a timer: on a slow device a timer comes late. `ui.ready` says whether taps count.

The league career is `src/ui/career/`, its options and `ui.career` are in League career. The training is `src/ui/school.js`. The team editor is `src/ui/team.js`. It covers the left 60 % of the screen; the preview is the view on the right.

`settings` = `{ sound: bool, language: 'de'|'en', difficulty }`. `main.js` stores them. Texts live in `src/shared/i18n.js`, those of the league career in `src/shared/texts/`: `t(key, vars)`, `setLanguage(lang)`, `getLanguage()`.

## Audio: `src/audio/index.js`

`main.js` sends two more events: 'ceremony' at the start of the ceremony, 'champion' when the cup lands. During the coin toss it sends 'toss' {part, won, floor} with the parts of toss.step().

    createAudio() -> { unlock(), setOn(bool), event(ev), update(state), intro(view.intro() | null), pause(bool) }

Web Audio only. Recorded sounds are in `src/audio/samples/` (only CC0, see `CREDITS.md` there). `build.mjs` puts them into the bundle as base64, so there is no request.
Every recording has a synthetic sound behind it, which plays when the file is missing. `mix.js` holds the pure decisions: excitement, crowd layers, drums, stereo side.
