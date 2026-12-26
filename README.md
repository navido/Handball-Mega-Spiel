# Handball Mega Spiel

Ein Handball-Actionspiel 7 gegen 7 für Kinder von 7 bis 10 Jahren. Es läuft im Browser auf dem iPhone, im Querformat und offline.

## Spielen

| Situation | Finger |
|---|---|
| Dein Team hat den Ball | Mitspieler antippen: Pass. Zum Tor wischen: Wurf |
| Der Gegner hat den Ball | Gegner antippen: blocken oder Ball erobern |
| Der Gegner wirft | In die Richtung des Balls wischen: Parade |

## Entwickeln

    npm ci
    npm run dev        # baut und startet http://localhost:8080
    npm test           # alle Tests

`dist/index.html` ist das fertige Spiel. `dist/single.html` ist dasselbe Spiel als einzelne Datei.

- [Ziel und Etappen](docs/ziel.md)
- [Aufbau des Codes](docs/architecture.md)

## Fremde Software

[three.js](https://threejs.org) r128, MIT License. Teile von Figuren und Ton stammen aus Kick Manager (MIT License).
