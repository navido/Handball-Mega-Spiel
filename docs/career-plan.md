# Plan: who builds the league career

How the work from `career-goal.md` is split between agents. One lead agent plans, hands out and checks. About 95 other agents each have one small task.

**Status: steps 1 to 6 are done, version 5.7. The league and the Eurotops can be played, and the stadiums grow with the league and the fans. Step 7 has begun: until an agent has built a stadium, the standard one stands there. Step 8 is not done yet.**

## Rules for all agents

- **A sub-agent cannot start agents of its own. So the main session is the lead.**
- **One agent, one file.** An agent only writes its own files. Two agents never change the same file.
- **Shared files belong to the lead or to the integrator:** `src/main.js`, `src/ui/index.js`, `src/ui/css.js`, `src/shared/i18n.js`, `docs/architecture.md`, `package.json`.
- So every new screen brings its own styles, and the texts of the career get a file of their own. The foundation agent prepares this.
- Every agent delivers a test with its code. Nobody skips or weakens a test.
- Only the lead commits and pushes, after `npm test` is green.
- All rules of `CLAUDE.md` apply.

## The lead

| | |
|---|---|
| Model | Fable, for the lead only. All other agents run on Opus, so that the costs stay under control |
| Tasks | Writes the task for each agent, starts the agents, looks at every picture, sends weak work back, commits |
| Does not do | Build cities or screens itself. Otherwise nobody checks with fresh eyes |
| Check at the start | Can the lead start agents itself? One small test shows it. If not, the main session starts them and the lead writes the tasks and checks the results |

At most 8 agents run at the same time. The others wait and start when a place is free.

## The agents

| Step | Agent | Task | Number |
|---|---|---|---|
| 1 | Foundation | List of clubs as code, rules of the league, form of the saves, files for texts and styles, contract in `architecture.md` | 1 |
| 2 | Menu start | New button in the menu, screen with the 3 saves | 1 |
| 2 | Choice of team | 54 teams plus the own team, season length, difficulty | 1 |
| 2 | Tables | Table with 18 rows, zones for promotion and relegation, results of the matchday, rows that move | 1 |
| 2 | End of the season | Who goes up, who goes down, champion, start of the next season | 1 |
| 2 | Simulation | Results of all other matches, measured over many seasons | 1 |
| 2 | Crests, kits, players | Crest, colours and 7 players for each of the 54 teams | 1 |
| 3 | Integrator | Connects the parts in `main.js`, browser tests for a whole season | 1 |
| 4 | Top scorers | Scorer for every goal, list for each league | 1 |
| 4 | Form and development | Form during a season, teams get stronger or weaker | 1 |
| 5 | Eurotops rules | Groups, knockout, matchdays between those of the league | 1 |
| 5 | Eurotops screens | Groups, knockout tree, trophy cabinet | 1 |
| 5 | Shoot-out | Seven-metre shoot-out in `src/sim` | 1 |
| 5 | Ceremony | Ceremony for the Eurotops title | 1 |
| 5 | European teams | 14 invented teams. The proposal is in `career-europe.md`, and names can still change | 1 |
| 6 | Base for stadiums | Contract and building parts for stadiums, three sizes, stands that fill with fans, tool for preview pictures | 1 |
| 7 | Stadiums | One agent for each stadium with its city: 54 German and 14 European | 68 |
| 7 | Checkers | Each looks at 9 cities and did not build any of them | 6 |
| 8 | Speed | Triangles, draw calls, size of the file, older phones | 1 |
| 8 | Test player | Plays whole careers in all four season lengths and reports errors | 1 |

Together about 95 agents and the lead. Some steps needed one or two more than planned.

## The 68 stadiums

Each city gets its own stadium. An agent builds the whole stadium, like the 12 stadiums of the world trip today.

**Each agent delivers one file,** `src/view/cities/<city>.js`, with:

1. its own building from outside: shape, front, roof and entrance that fit the city
2. its own inside: form of the stands, walls, roof, colours, lamps
3. three sizes of the stadium for league 3, 2 and 1. It stays the same stadium and gets more stands, more light and a larger front
4. the landmark in 3D beside the stadium, seen during the TV flight before the match
5. a picture of the city on the wall inside, because a closed stadium hides the landmark during the match
6. light and ground around the stadium
7. the name of the stadium in German and English, and the greeting on the boards

The court, the goals, the boards and the fans are the same everywhere. So every match plays the same.

**Each agent gets:** its row from `career-teams.md`, the contract, the finished pattern stadium, and the tool for preview pictures.

**A city is finished when:**

- a person who knows the city names the landmark without help
- it stays within the limits for triangles and draw calls that the pattern stadium sets
- nobody can confuse the stadium with another one of the 54
- the landmark does not touch the stadium, the path or the flight of the camera, in all three sizes
- the stands leave the court free, and every seat row has a clear view
- its test is green and its preview pictures exist: outside and inside, each in all three sizes
- a checker has accepted it. After two rejections the lead decides

**Order:**

1. **Pattern:** Kassel with the Hercules. You approve it.
2. **Trial with 3 cities:** Berlin, Bielefeld and Aue, one from each kind: famous, castle, unusual. The lead measures time, cost and quality and improves the task. You approve them.
3. **League 1:** the other 16 cities
4. **League 2:** 18 cities
5. **League 3:** the other 16 cities
6. **Europe:** the 14 cities of the Eurotops

After each league you get one picture with all its cities.

## When you decide

| After | You see | You decide |
|---|---|---|
| Step 3 | The league can be played | Is it fun, is the table easy to read? |
| Step 5 | Eurotops and ceremony | Is the whole career right? |
| Pattern Kassel | Complete stadium in three sizes, with the Hercules | Is this the style for all cities? |
| Trial with 3 cities | Pictures, time and cost | Start the other 50 or change something? |
| Each league | One picture with all cities | Which cities must be done again? |

No step starts before the one before it is approved. Every step is a release of its own with a new version.

## Risks

- **The agents cannot see photos of the landmarks.** Wikipedia is blocked in this cloud environment. Without pictures small landmarks may look wrong. Please allow `de.wikipedia.org`, `commons.wikimedia.org` and `upload.wikimedia.org` before step 6. The photos are only for looking and never go into the game.
- **68 agents can make 68 styles.** That is why the pattern, the trial and the checkers come first.
- **Stadiums that look alike:** 68 halls need 68 ideas. Before the start the lead writes one short idea for each stadium, so that no two get the same shape.
- **Size of the game:** it must load fast and work offline. The trial shows how much each stadium adds.
- **Cost:** 68 agents are the largest part. The trial shows the real cost before the other 64 start.
- **Cut-off sessions:** the cloud machine can stop. Every finished city is committed at once, so nothing is lost.
