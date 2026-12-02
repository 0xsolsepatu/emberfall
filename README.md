# Emberfall

Catch the falling embers. Dodge the cinders. Chain one colour to multiply.

You are the keeper of the last lantern. Embers rain from the night sky —
catch them in your brass basket. Catch embers of the same colour in a row
and your chain grows, up to x8. A golden flare is worth 50 points times
your chain, but it falls fast. A pale wisp drifts sideways and is worth 25.
A cinder costs a life and breaks your chain — three cinders and the night
goes dark. Missing an ember breaks the chain too.

## How to play

- **Move:** ← → or A / D, or move the mouse
- **Dash:** Shift or X (a short burst of speed, brief cooldown)
- **Pause:** P or Esc
- **Mute:** M
- **Start / restart:** Space or click — restarts are instant

Each wave brings a new pattern — gentle rain, zigzag lanes, columns,
a spiral, a storm, meteors — falling faster and thicker as the night
goes on. Your score, your wave and your three lantern lives are always
on screen; game over shows your final score, your best, and how far
you got.

## Files

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/config.js` — tuning: speeds, points, colours, the field
- `game/src/random.js` — the seeded random source behind every wave
- `game/src/patterns.js` — the wave patterns: rain, zigzag, columns, spiral, storm, meteor
- `game/src/world.js` — the rules: catching, chains, lives, waves, scoring
- `game/src/render.js` — all the drawing: sky, keeper, embers, HUD, screens
- `game/src/audio.js` — synthesised sounds and music (WebAudio, no files)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=start|play|storm|end`)
- `game/src/main.js` — boot and the one game loop

Play it with any static server, for example `python3 -m http.server`
inside `game/`, then open http://localhost:8000 in desktop Chrome.
Screenshots: `?shot=start&seed=1`, `?shot=play&seed=1`,
`?shot=storm&seed=1`, `?shot=end&seed=1`.

All art, sounds, music and names are original, drawn and synthesised
in code for this game.
