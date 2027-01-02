# Handball Mega Spiel

[![Pages](https://github.com/navido/Handball-Mega-Spiel/actions/workflows/pages.yml/badge.svg)](https://github.com/navido/Handball-Mega-Spiel/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A 3D handball game for children aged 7 to 10. It runs in the browser, is made for the iPhone in landscape, and works offline.

This is an open source hobby project that I build for my nephews. It has no ads, no purchases, no accounts and no tracking.

**[Play the game](https://navido.github.io/Handball-Mega-Spiel/)**

![A match in the game](docs/screenshot.jpg)

## Features

- **Full matches:** 4 against 4 plus keepers, against the computer, with two referees and three difficulty levels. The first win in Denmark opens a fourth one, "Legend", where the opponent learns from you. A half lasts 90 seconds.
- **On fire:** after three goals in a row a team burns until the other one scores. Every shot is then a fast spin throw, also from far away.
- **Training:** seven short lessons with stars teach every move, and the last one is a practice match. New players are asked on the first start, and the menu always has it.
- **World trip:** twelve countries from Germany to Denmark, and every opponent is stronger than the one before. Each win opens the next country and unlocks a crest symbol or shirt pattern. The trip starts on a 3D world map.
- **League career:** lead one of 54 German clubs or your own team from the third league to the first, with tables, results, top scorers, promotion and relegation. The other teams have good and bad runs and change from season to season. Your stadium grows with the league, and wins bring more fans. Four lengths of a season, and three careers can be saved.
- **Eurotops:** the best two teams of the first league play against 14 teams from all over Europe, in groups and knockout matches. A draw leads to a seven-metre shoot-out. The winners get a ceremony, and a trophy cabinet collects everything you have won.
- **World Cup:** a world ranking, a golden cup and a ceremony on a Viking podium.
- **Stadiums:** each of the twelve countries has its own stands, light and weather. In the league career every one of the 68 clubs has a stadium of its own: a rubber boot in Gummersbach, a sleeping dog in Berlin, a thundercloud in Athens, each beside the landmark of its city. The stadiums grow with the league and fill with fans. A TV camera flies in before the match.
- **Coin toss:** star or ball? Two referees toss a coin in the spotlights, filmed in three different ways. The winner throws off.
- **Duel:** two phones in the same Wi-Fi or hotspot connect directly with two QR codes, without a server. Each child plays with the own team.
- **Own team:** choose the name, crest, kit and players. Everything stays on the device.
- **Two languages:** German and English.

## Controls

| Situation | Touch |
|---|---|
| Run | Drag on the left. Without your thumb, the players run on their own |
| Pass | Tap a team-mate |
| Shoot | Drag on the right to aim, let go to shoot, pull down to cancel |
| Defend | Tap an opponent to block or win the ball |
| Save | Swipe in the direction of the ball |

## Development

You need [Node.js](https://nodejs.org) 22.

```sh
npm ci
npm run dev   # build and serve at http://localhost:8080
npm test      # run all tests
```

The build creates `dist/index.html` and `dist/single.html`, which is the same game as a single file.

- [Goal and stages](docs/goal.md)
- [Architecture](docs/architecture.md)

## Credits

- Written with [Claude](https://claude.com/claude-code).
- [three.js](https://threejs.org) r128, MIT License.
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT License, and [jsQR](https://github.com/cozmo/jsQR), Apache License 2.0, for the QR codes.
- Parts of the figures and the sound come from Kick Manager, MIT License.
- The world map comes from [Natural Earth](https://www.naturalearthdata.com), public domain.

## License

[MIT](LICENSE)
