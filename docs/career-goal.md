# Goal: league career

A second mode beside the world trip. The child leads a German team from the third league to the first and then wins the Eurotops, the cup of the best teams in Europe.

The matches are the same as in the world trip. What is new is everything between them: tables, points, results of the other teams, promotion and relegation.

**The mode is a success if test children look at the table after a match and start the next matchday without being asked.**

Status: stages 1 to 3 can be played, version 5.7. The base of stage 4 is in the game: the stadiums grow with the league and the fans. Stage 5, an own stadium for each of the 68 teams, is being built. Until then a team plays in a standard stadium in its colours. Everything under "Decisions" was agreed in the interview. Everything under "Assumptions" is a proposal.

## Decisions

| Topic | Decision |
|---|---|
| Focus | Promotion, tables and points. No transfers, no money, no training plans, no story texts |
| Teams | 54 German teams in 3 leagues. They follow real clubs, with funny names |
| Names and look | Funny name, similar colours, invented crest. No real logos, no real club names. Examples: HC Fjörde (Kiel), Hauptstadt Hunde (Berlin), Kassel MT (Melsungen) |
| Players | Invented first names, girls and boys mixed, as in the world trip. No link to real persons |
| Choice of team | Any of the 54 teams or the child's own team. Everyone starts in league 3. A team from a higher league swaps places with a team from league 3 |
| Season length | Four choices, see below. The child can change it before every new season, never during one |
| Playing | The child plays every own match. There is no button to skip or simulate it |
| Difficulty | The child chooses easy, normal, hard or legend as today. Every team also has its own strength, and each league is stronger than the one below |
| Promotion, relegation | For all teams. The child can also go down, but not below league 3 |
| Eurotops | Places 1 and 2 of league 1 play in it in the next season. Its matches lie between the matchdays of the league |
| Format of the Eurotops | 16 teams, 4 groups of 4. 3 group matches, then quarter-final, semi-final and final with one match each. At most 6 matches |
| Simulation | Results follow from strength, home advantage and form. Every goal has a scorer, and each league has a list of top scorers. Teams get a little stronger or weaker after each season |
| Stadiums | 68 different stadiums, one for each of the 54 German teams and the 14 European teams, each with its own building, roof and stands. They grow with the league and the fans. Wins bring fans, defeats cost a few. More fans fill the stands. Nothing to buy or manage |
| Cities | Each stadium shows its city, with a 3D landmark beside it, for example the Hercules in Kassel |
| Stadiums of the Eurotops | The 14 European teams have their own stadiums too, always in the big size. The boards say "EUROTOPS!" in every city. The final is in another European city every season, where neither team is at home |
| Draw in a knockout match | A seven-metre shoot-out without extra time. This is the only new part in a match |
| Model | The season 2026/27. The list of teams is in `career-teams.md` |
| End | Winning the Eurotops is the big final with a ceremony. Then the career goes on without an end, and a trophy cabinet collects the titles |
| Saves | 3 careers on one device |

## Season length

The shortest way to the Eurotops title takes 4 seasons: league 3, league 2, league 1, then league 1 with the Eurotops. Times assume 4 minutes per match.

| Choice | Matches per season | Time per season | Shortest way to the title |
|---|---|---|---|
| 10 teams, once against each | 9 | about 35 minutes | 42 matches, about 3 hours |
| 18 teams, once against each | 17 | about 70 minutes | 74 matches, about 5 hours |
| 10 teams, home and away | 18 | about 70 minutes | 78 matches, about 5 hours |
| 18 teams, home and away | 34 | about 2 hours 15 minutes | 142 matches, about 9.5 hours |

## One matchday

1. The career screen shows the next opponent, the own place and the table.
2. The child plays the match.
3. The game simulates all other matches of the matchday in all three leagues.
4. The screen shows the results of the own league. Then the table moves to the new places.
5. One tap starts the next matchday.

The tables and top scorers of the other leagues are always one tap away. After the last matchday the screen shows who goes up, who goes down and who plays in the Eurotops.

## Simulation: how we measure it

Measured on many simulated seasons with fixed seeds. The numbers are proposals.

- The same seed and the same results of the child give the same season.
- Results look like played matches. Since the clock keeps running after a goal, a match usually ends between 7:4 and 10:8. So the other teams also score about 4 to 12 goals, 8 on average, not 30.
- About 1 match in 10 is a draw.
- The strongest team wins the league in about half of the seasons. A team from the bottom third almost never does.
- Home teams win clearly more often than away teams of the same strength.
- The goals in the list of top scorers add up to the goals in the results.
- After 20 seasons the leagues are still close: no team runs away, and none falls without end.

## Assumptions

- A win gives 2 points, a draw 1. With equal points the goal difference decides, then the goals scored.
- Two teams go up and two go down between neighbouring leagues, for every season length.
- The own team takes the place of one team in league 3, so there are always 54 teams.
- With 10 teams per league, 24 teams rest. They stay saved. After each season the two lowest clubs that stay in a league rest, and two others come back, in turn. So every club plays within five seasons. The child's team never rests.
- When the season length changes, the leagues are filled again by the last places. The child's team always stays in the league that it has earned.
- The cities are real, the clubs are not. The city stands beside the name of the team.
- The 14 other teams of the Eurotops are invented European teams with funny names. The proposal is in `career-europe.md`.
- The home advantage counts only in simulated matches. In the child's matches only the hall and the fans change.
- There is no hidden help after two defeats, unlike in the world trip. The child can change the difficulty between two matches.
- A match that is stopped does not count. The child plays it again from the start.
- The career never changes the world trip, its stars or its prizes.
- All rules of `goal.md` stay: offline, no accounts, no tracking, short texts in German and English.

## Not part of this goal

- Transfers, money, contracts, injuries, sponsors
- A national cup, a play-off for promotion, the four groups of the real third league
- Live scores of the other halls during a match
- Careers for two children on two phones

## Stages

Each stage can be played and tested. `career-plan.md` says which agent builds what.

1. **League:** list of teams, simulation, tables, promotion and relegation, all season lengths, 3 saves. Played in halls that exist today.
2. **Top scorers, form and development** of the teams over many seasons.
3. **Eurotops:** groups, knockout, shoot-out, ceremony, trophy cabinet.
4. **Base for the stadiums:** they grow with the league and the fans. One complete stadium with its landmark as a pattern.
5. **All 68 stadiums,** league by league, then Europe. Until then a team plays in a standard stadium in its colours.

## Risks

- **68 stadiums are the largest part of the work.** The game has 12 today. Some small towns have no landmark that children know. Stage 5 comes last, so that the mode works without it.
- **Frame rate:** a frame in a match may use 110 draw calls and 250,000 triangles at most. Only the stadium of the current match may be built.
- **Rights:** similar names and colours can still bother a real club. The list of names needs a legal check before the App Store. "MT" is part of a real club name. Some modern buildings are protected as well.
- **Reading:** a table with 18 rows is a lot for 7-year-olds on an iPhone. The own row and its neighbours must be easy to find. Tests with children are needed.
- **Length:** 34 matches may be too many. The game should suggest a short season first.

## Open questions

None at the moment. The 54 names in `career-teams.md` are approved. Building starts only after this document is approved.
