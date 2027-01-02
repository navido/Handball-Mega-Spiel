# Goal

We are building a handball action game for children aged 7 to 10. They play with their own team in halls all over the world.

**Version 1 is a success if test children start a second match without being asked.**

| Topic | Decision |
|---|---|
| Gameplay | Action, a full match of 4 against 4 plus keepers, against the computer. Two children can also play against each other on two phones in the same Wi-Fi. Two players change at half-time, so all seven get to play |
| Length | 3 to 5 minutes per match, two halves of 90 seconds |
| Format | Landscape |
| Clock | As in handball it keeps running after a goal, but at half speed until the throw-off. It stands still only for the six seven gesture |
| Attack | Players run automatically, the left thumb can steer them. Tap to pass. Drag to aim, let go to shoot |
| Defence | The left thumb can steer the defender. Tap to block and win the ball, swipe to save a shot |
| Rules | Goal area, seven-metre throws and suspensions. The game handles the rest automatically |
| Learning | Training with seven lessons and a practice match. Offered once to new players, always in the menu |
| Story | World trip, wins open new countries and halls. The World Cup is the final prize |
| League career | From the third German league to the first, with tables, promotion and relegation. The league, top scorers, teams that change over the years, and the Eurotops with their ceremony can be played. The stadiums grow and fill with fans. An own look for each of the 68 stadiums is being built. See `career-goal.md` |
| Teams | Own team with girls and boys |
| Style | 3D like Kick Manager |
| Technology | First a web app, later the same code in the App Store |
| Purpose | Hobby project |

## Assumptions

- No ads, no purchases, no accounts. The game collects no data. The 67 board is only a joke and advertises nothing.
- The game works offline.
- Short texts with symbols, in German and English.
- Opponents are invented teams.

## Stages

1. **One good match:** one hall, two teams, one complete match.
2. **Own team:** design the name, crest, kit and players.
3. **World trip:** countries with their own halls and opponents.
4. **App Store:** packaged as an iOS app. This needs a Mac with Xcode and an Apple developer account.

## Risks

- 10 players on the court may still be too small on an iPhone. Tests with real devices are needed.
- Blocking, winning the ball and saving may be too much for 7-year-olds. If tests show this, they only control the keeper.
