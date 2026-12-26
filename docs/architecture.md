# Architecture

ES modules, bundled by `build.mjs` into one `dist/index.html`. The parts talk only through this contract.

    input --commands--> sim --state, events--> view, ui, audio

`src/main.js` owns the loop and connects the parts. No part imports another part. All may import `src/shared/`.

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

    cleanTeam(anything) -> saved form    // repairs old or broken data. Every change goes through it
    dressTeams(saved, opponent) -> teams // [home, away] for sim, view and ui

A ready team is `{ id, name, short, pattern, crest, colors: { shirt, shorts, accent, keeper }, players }` with colours as '#rrggbb'.
`dressTeams` gives the opponent a spare kit when the shirts look too similar, and picks keeper colours that stand out.
`src/shared/crest.js` holds the crest paths for SVG and canvas. Names are typed by children: show them as text, never as HTML.
`main.js` stores the saved form on the device only.

## World trip: `src/shared/world.js`

`COUNTRIES` is the route: `{ id, team, level, style, rewards: { symbols, patterns } }`. Texts are `country.<id>` and `style.<style>`, halls are in `src/view/halls.js`.
Progress is `{ stars: { id: 1..3 }, losses: { id: n } }`. `main.js` stores it on the device only.

    cleanProgress(anything), isOpen(progress, id), nextCountry(progress), lockedBy(progress, 'symbols' | 'patterns', value)
    recordResult(progress, id, score, difficulty) -> { progress, stars, next, rewards, finished }

- A win opens the next country. Stars show the difficulty of the best win: easy 1, normal 2, hard 3.
- Nothing is ever taken away. After two defeats in a country the opponent gets a little weaker until the next win.

## Sim: `src/sim/index.js`

Pure JavaScript. No DOM, no `Math.random`, no `Date`. The same seed and commands give the same match.

    createMatch({ seed, difficulty: 'easy'|'normal'|'hard', teams: [home, away], halfSeconds: 90, level: 0..1, style, help: bool }) -> match
                           // level, style and help shape the opponent, see tune() in tuning.js
    match.state            // read-only for others, same object every step
    match.step(dt)         // main calls it with STEP (1/60); main already applied state.slowmo
    match.command(cmd)     // returns true if accepted
    match.drainEvents()    // returns and clears the events since the last call

### State

    phase: 'kickoff' | 'play' | 'seven' | 'goal' | 'halftime' | 'end'
    phaseT                 // seconds in this phase
    half: 1|2, clock       // clock = seconds left in this half, runs only in 'play' and 'seven'
    score: [n, n], possession: 0|1
    slowmo                 // 1 = normal, smaller while an opponent shot flies, and for a short time while the child aims
    controlled             // id of the ball carrier (attack) or the active defender (defence), or null.
                           // The active defender steps out to the ball, or follows the thumb of the child
    players[14]            // index = id. 0-6 HOME, 7-13 AWAY, each in ROLES order (0 and 7 = GK)
      { id, team, role, nr, name, x, z, y, face, speed, anim, animT, out, bench, side }
      // y = jump height of the feet; face = rotation about y, 0 looks to +z, PI/2 looks to +x
      // anim: 'idle'|'run'|'dribble'|'pass'|'shoot'|'jumpshot'|'block'|'tackle'|'save'|'cheer'|'sad'|'sixseven'
      // animT = seconds since anim started; side = -1|0|1, direction of a save/block in z
      // out = seconds of suspension left. The player first runs to the side line and sits there at z = 11.
      // bench = true: does not play in this half, sits at z = 11 with out = 0
    ball { x, y, z, vx, vy, vz, owner, mode: 'held'|'pass'|'shot'|'loose', target }
      // owner = player id or null; target = receiver id during a pass
    passOptions: [{ id, open }]  // HOME attack only; open 0..1, 1 = safe
    aim: null | { z, y, chance }  // the child aims: spot in the goal plane, chance of a goal 0..1 right now
    shot: null | { team, y, z, t, eta }  // where (goal plane) and when the current shot arrives. t = seconds since release, eta = seconds left
    seven: null | { team, shooter, ready }  // seven-metre throw; ready = shooter may throw
    stats: [{ shots, goals, saves, steals }, {…}]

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

### Defence of HOME: `src/sim/defence.js`

- The active defender goes to the ball carrier or follows the thumb. A thumb that points roughly to the ball carrier leads the defender in front of the opponent, not past them.
- If the way to the goal is open behind the active defender, the nearest other one closes it. The rest mark the other opponents, the most dangerous first.
- A defender in the way slows the ball carrier. With a free way AWAY waits `clearWait` seconds (tuning.js) before the shot, so the child can react.
- AWAY defends with `moveDefence()` in `src/sim/ai.js`.

### Events

    { type, team?, player?, ... }
    'whistle', 'kickoff', 'pass', 'catch', 'intercept' , 'steal', 'shot', 'save', 'post', 'miss', 'block',
    'goal' {team, player, score}, 'foul' {team, player}, 'suspension' {team, player}, 'seven' {team},
    'stop' {team, player} = a tackle without a steal or a foul: the attacker has to stop for a moment,
    'halftime', 'end' {score}, 'bounce' {player? = dribble}

When a goal makes the score 7:6 or 6:7 (`isSixSeven` in `src/shared/constants.js`), the scorer gets the anim 'sixseven' for `TIME.sixSeven`.
The phase 'goal' is longer by that time. The scorer looks to -x, the others step aside, and the view moves the camera in front of the scorer.

Fouls, seven-metre throws and the end of a half also send 'whistle'.

## View: `src/view/index.js`

    createView(canvas, { teams }) -> view
    view.render(state, dt)               // draws one frame. dt = real seconds. Handles all smoothing
    view.event(ev)                       // confetti, net movement, shake
    view.resize(width, height)
    view.project(x, y, z) -> { sx, sy }  // CSS pixels in the canvas
    view.pick(sx, sy, { team, exclude }) -> id | null   // generous: nearest player within about 60 px
    view.setMode('menu' | 'team' | 'match') // menu = slow camera flight through the hall, team = preview for the editor
    view.showPlayer(index | null)        // team mode: one player of HOME close up, or three players
    view.setHall(countryId)              // builds another hall, also createView(canvas, { teams, hall })
    view.setTeams(teams)                 // new clothes, looks, boards and crowd without a restart
    view.setQuality('low' | 'high')
    view.stats() -> { calls, triangles, polished, joke }  // joke = the boards show the "six seven" joke now
                                         // polished = number of meshes with gloss, 0 in 'low'

How the picture is made. There is one extra pass (the mirror) and no full-screen effects:

- `src/view/polish.js` adds small parts to the Lambert shaders. Figures: gloss, bright edge, fabric, strands of hair. Floor: a slope and a roughness for every board (normal and roughness map), worn areas, soft reflections of the lamps. Walls: noise. It also holds the film curve, which only changes bright spots, so shirts keep their colours.
- `src/view/noise.js` makes the one noise picture for all surfaces. Read it in several sizes, then no repeat shows.
- `src/view/mirror.js` draws players, ball and goals (layer `MIRRORED`) once more into a picture of 256 x 128 for the varnish of the floor. Players outside the picture or on the bench are left out.
- `'low'` switches off gloss, mirror and real shadows. The brighter middle of the floor stays.
- The light rays below the lamps show only in the menu and the team editor. In a match they would cover the play.
- `src/view/light.js` holds the numbers about lamps and floor, and the light of a country (`light` in `halls.js`).
- `Builder.tint()` paints shade into the vertex colours: below the chin, under the arms, on the steps of the stands. This costs nothing per frame.
- Markers, ball shadow and trail ignore the haze (`fog: false`), because the child must see them well.
- Budget for one frame in a match: at most 84 draw calls and 180,000 triangles. A test checks it.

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

    createUI(root, { teams, team, progress, settings, onWorld, onTeamOpen, onTeam(saved team), onTeamFocus(index | null), onTeamDone, onStart({country, difficulty}), onPause, onResume, onRestart, onQuit, onHalftimeDone, onSettings(settings), project }) -> ui
    ui.showMenu() / ui.showWorld(countryId) / ui.showTeam() / ui.showMatch() / ui.showPause() / ui.showHalftime(state) / ui.showEnd(state, result of recordResult)
    ui.setTeams(teams)        // after onTeam and in another country
    ui.setProgress(progress)
    ui.update(state)          // every frame; only touch the DOM when a value changed
    ui.event(ev)              // short messages such as "TOR!"
    ui.hint(kind, ok)         // input reports a gesture, so the finger hints know what the child has learned
    ui.setLanguage('de'|'en')

The team editor is `src/ui/team.js`. It covers the left 60 % of the screen; the preview is the view on the right.

`settings` = `{ sound: bool, language: 'de'|'en', difficulty }`. `main.js` stores them. Texts live in `src/shared/i18n.js`: `t(key, vars)`, `setLanguage(lang)`, `getLanguage()`.

## Audio: `src/audio/index.js`

    createAudio() -> { unlock(), setOn(bool), event(ev), update(state), pause(bool) }

Web Audio only, no files.
