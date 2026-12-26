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

## Sim: `src/sim/index.js`

Pure JavaScript. No DOM, no `Math.random`, no `Date`. The same seed and commands give the same match.

    createMatch({ seed, difficulty: 'easy'|'normal'|'hard', teams: [home, away], halfSeconds: 90 }) -> match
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
      // anim: 'idle'|'run'|'dribble'|'pass'|'shoot'|'jumpshot'|'block'|'tackle'|'save'|'cheer'|'sad'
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

### Events

    { type, team?, player?, ... }
    'whistle', 'kickoff', 'pass', 'catch', 'intercept' , 'steal', 'shot', 'save', 'post', 'miss', 'block',
    'goal' {team, player, score}, 'foul' {team, player}, 'suspension' {team, player}, 'seven' {team},
    'stop' {team, player} = a tackle without a steal or a foul: the attacker has to stop for a moment,
    'halftime', 'end' {score}, 'bounce' {player? = dribble}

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
    view.setTeams(teams)                 // new clothes, looks, boards and crowd without a restart
    view.setQuality('low' | 'high')
    view.stats() -> { calls, triangles }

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

    createUI(root, { teams, team, settings, onTeamOpen, onTeam(saved team), onTeamFocus(index | null), onTeamDone, onStart({difficulty}), onPause, onResume, onRestart, onQuit, onHalftimeDone, onSettings(settings), project }) -> ui
    ui.showMenu() / ui.showTeam() / ui.showMatch() / ui.showPause() / ui.showHalftime(state) / ui.showEnd(state)
    ui.setTeams(teams)        // after onTeam
    ui.update(state)          // every frame; only touch the DOM when a value changed
    ui.event(ev)              // short messages such as "TOR!"
    ui.hint(kind, ok)         // input reports a gesture, so the finger hints know what the child has learned
    ui.setLanguage('de'|'en')

The team editor is `src/ui/team.js`. It covers the left 60 % of the screen; the preview is the view on the right.

`settings` = `{ sound: bool, language: 'de'|'en', difficulty }`. `main.js` stores them. Texts live in `src/shared/i18n.js`: `t(key, vars)`, `setLanguage(lang)`, `getLanguage()`.

## Audio: `src/audio/index.js`

    createAudio() -> { unlock(), setOn(bool), event(ev), update(state), pause(bool) }

Web Audio only, no files.
