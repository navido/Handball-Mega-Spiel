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
All lessons are open from the start and can be repeated. The menu has a button for them. New players are asked once, on the first "play" (`isNew()` in `main.js`).
Saved form: `{ stars: { lessonId: 1..3 }, asked: bool }`. `main.js` stores it on the device only. The training never changes the progress of the world trip.

    cleanSchool(anything), nextLesson(school), schoolStars(school)
    drillStars(state.drill) -> 1..3       // few mistakes = more stars. In 'move' the time counts
    createTasks() -> { list: [{ id, need, done }], event(ev), stars }   // the tasks of the practice match
    recordLesson(school, id, stars) -> { school, stars, next, finished }

For tests: `?welcome=0` leaves out the question to new players.

## Sim: `src/sim/index.js`

Pure JavaScript. No DOM, no `Math.random`, no `Date`. The same seed and commands give the same match.

    createMatch({ seed, difficulty: 'easy'|'normal'|'hard'|'legend', teams: [home, away], halfSeconds: 90, level: 0..1, style, help: bool, drill: null | lessonId, duel: bool, first: 0|1 }) -> match
                           // level, style and help shape the opponent, see tune() in tuning.js
                           // first = the team that throws off in the first half, the other one does in the second. A drill always starts with HOME
    match.state            // read-only for others, same object every step
    match.step(dt)         // main calls it with STEP (1/60); main already applied state.slowmo
    match.command(cmd, team = 0) // returns true if accepted. team 1 only in a duel
    match.drainEvents()    // returns and clears the events since the last call

### State

    phase: 'kickoff' | 'play' | 'seven' | 'goal' | 'halftime' | 'end'
    phaseT                 // seconds in this phase
    half: 1|2, clock       // clock = seconds left in this half, runs only in 'play' and 'seven'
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
    'goal' {team, player, score}, 'foul' {team, player}, 'suspension' {team, player}, 'seven' {team},
    'stop' {team, player} = a tackle without a steal or a foul: the attacker has to stop for a moment,
    'passive' {team} = the warning for passive play, once per attack,
    'tactic' {team: 1, plan: 'press' | 'memory'} = only in "legend": a second defender comes, or the keeper has learned from a shot,
    'fire' {team} = this team burns now, told with the next kick-off. 'shot' and 'goal' of a spin throw have fire: true,
    'drill' {id, good, done} = a try of the training was right or wrong,
    'halftime', 'end' {score}, 'bounce' {player? = dribble}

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
    view.setHall(countryId)              // builds the stadium of another country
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
    view.setPodium([first, second, third], level) // for the mode 'podium'. Every other mode removes it
    view.podiumT                         // seconds since the ceremony began, -1 = none
    view.setQuality('low' | 'medium' | 'high') // medium: no reflections on the floor. low: also no finished picture (post.js)
    view.stats() -> { calls, triangles, polished, joke }  // joke = the boards show the "six seven" joke now
                                         // polished = number of players with gloss, 0 in 'low'

### Stadiums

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

    createUI(root, { teams, team, progress, settings, onWorld, onTeamOpen, onTeam(saved team), onTeamFocus(index | null), onTeamDone, onStart({country, difficulty}), onChoose(countryId), onRank, onFinal, onSkip, onTossPick(0 | 1), onTossDone, onReplay, onReplayDone, onSchool, onLesson(id), onPause, onResume, onRestart, onQuit, onHalftimeDone, onSettings(settings), project }) -> ui
    ui.showMenu() / ui.showWorld(countryId) / ui.showTeam() / ui.showIntro(countryId) / ui.showMatch() / ui.showPause(duel) / ui.showHalftime(state) / ui.showEnd(state, result of recordResult)
    ui.showRank() / ui.showFinal() // world ranking, ceremony of the World Cup (rank.js)
    ui.moveMap(view.mapSpots())   // every frame of the map
    ui.showWelcome() / ui.showSchool() / ui.showLesson(state, { ...result of recordLesson, id, tasks })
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

The training is `src/ui/school.js`. The team editor is `src/ui/team.js`. It covers the left 60 % of the screen; the preview is the view on the right.

`settings` = `{ sound: bool, language: 'de'|'en', difficulty }`. `main.js` stores them. Texts live in `src/shared/i18n.js`: `t(key, vars)`, `setLanguage(lang)`, `getLanguage()`.

## Audio: `src/audio/index.js`

`main.js` sends two more events: 'ceremony' at the start of the ceremony, 'champion' when the cup lands. During the coin toss it sends 'toss' {part, won, floor} with the parts of toss.step().

    createAudio() -> { unlock(), setOn(bool), event(ev), update(state), intro(view.intro() | null), pause(bool) }

Web Audio only. Recorded sounds are in `src/audio/samples/` (only CC0, see `CREDITS.md` there). `build.mjs` puts them into the bundle as base64, so there is no request.
Every recording has a synthetic sound behind it, which plays when the file is missing. `mix.js` holds the pure decisions: excitement, crowd layers, drums, stereo side.
