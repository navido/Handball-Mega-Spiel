# Handball Mega Spiel

Ein Handball-Actionspiel 4 gegen 4 plus Torwart für Kinder von 7 bis 10 Jahren. Es läuft im Browser auf dem iPhone, im Querformat und offline.

## Spielen

| Situation | Finger |
|---|---|
| Dein Team hat den Ball | Mitspieler antippen: Pass. Rechts ziehen: zielen. Loslassen: Wurf. Nach unten ziehen: abbrechen |
| Der Gegner hat den Ball | Gegner antippen: blocken oder Ball erobern |
| Dein Team hat den Ball oder der Gegner | Links ziehen: selbst laufen. Ohne Daumen laufen alle allein |
| Der Gegner wirft | In die Richtung des Balls wischen: Parade |

## Weltreise

Neun Länder von Deutschland bis Dänemark. Ein Sieg öffnet das nächste Land und schenkt ein Wappenbild oder Muster für das eigene Team. Leicht bringt 1 Stern, Mittel 2, Schwer 3.

Jedes Land hat ein eigenes Stadion mit eigenen Tribünen, eigenem Licht und Wetter. Vier sind unter freiem Himmel. Vor dem Spiel fliegt eine TV-Kamera um das Stadion und hinein. Antippen überspringt den Flug.

## Eigenes Team

Im Menü führt „Mein Team“ zu Name, Wappen, Trikot und Figuren. Der Würfel macht einen Vorschlag, der Pfeil nimmt ihn zurück. Alles bleibt nur auf dem Gerät.

## Entwickeln

    npm ci
    npm run dev        # baut und startet http://localhost:8080
    npm test           # alle Tests

`dist/index.html` ist das fertige Spiel. `dist/single.html` ist dasselbe Spiel als einzelne Datei.

- [Ziel und Etappen](docs/ziel.md)
- [Aufbau des Codes](docs/architecture.md)

## Fremde Software

[three.js](https://threejs.org) r128, MIT License. Teile von Figuren und Ton stammen aus Kick Manager (MIT License). Die Weltkarte stammt aus [Natural Earth](https://www.naturalearthdata.com) (gemeinfrei).
