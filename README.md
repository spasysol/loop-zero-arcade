# LOOP//ZERO — 12 levels • 20-second loops • 3 enemy types • paradox system

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/spasysol/loop-zero-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/spasysol/loop-zero-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
![license MIT](https://img.shields.io/badge/license-MIT-green)

**Bounty:** [Make the best arcade game — best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000) ($100, free entry)

**Every loop makes you stronger. Every mistake stays.**

LOOP//ZERO is a top-down 2D action puzzle built around a **20-second time loop**. One character. Each loop records your movement and actions; when the timer hits zero the world resets, your previous loop becomes a **ghost** that repeats exactly what you did, and you cooperate with your ghosts to solve puzzles.

## How it plays

- **Move** with WASD / arrow keys (touch joystick on mobile). **E / Space** banks the loop early — your ghost starts repeating this loop right away.
- **Ghosts** replay your past loops tick-for-tick (fixed 60 Hz timestep, input log per tick). Stand on a pressure plate, bank the loop, and your ghost holds the plate while you walk through the door it opens. Ghosts are colour-coded per loop number and leave a fading trail.
- **Paradox meter**: sharing a tile with a ghost, or touching one, feeds the meter. At 100% the timeline collapses and the level restarts. Ghosts are real — walk around them.
- **Enemies — exactly three types**: **SENTINEL** patrols a fixed path; **HUNTER** chases the living player and ignores ghosts; **TIME EATER** drains the loop clock when close and steals 3 seconds on a touch.
- **Puzzles**: toggle switches, pressure plates, doors, timed gates, lasers, hazards, keys and key doors — 12 levels, each teaching or testing one clear idea. Level 10 runs on a shorter 12-second loop.
- **Scoring**: speed, loops used, ghosts that helped, paradox level and deaths. Best score is saved locally. 3 lives per run; losing them all ends the run with a game-over screen and final score.

## Screens

Score is always at the top, lives (♥♥♥) in the top-left corner, and the level/round number top-right. Screenshots in `screenshots/` show the title screen, live play with a ghost active, and the game-over screen with the final score.

## Play it

Open `game/index.html` in a desktop browser — pure HTML + CSS + JavaScript, Canvas 2D, zero dependencies, no build step, no network requests, runs offline from static files. Sound is synthesized with WebAudio (no audio files); **M** mutes, **R** restarts the level.

## Files

- `game/index.html`, `game/style.css` — page and cabinet frame
- `game/src/config.js` — shared constants (tile size, timing, colours)
- `game/src/levels.js` — the 12 level definitions
- `game/src/world.js` — one level's live state: movement, collision, devices, loop lifecycle
- `game/src/loop.js` — the time-loop recorder and loop timer
- `game/src/ghost.js` — ghost replay entities
- `game/src/enemies.js` — Sentinel, Hunter, Time Eater
- `game/src/paradox.js` — the paradox meter
- `game/src/scoring.js` — level scoring and best score
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/input.js` — keyboard + touch joystick input
- `game/src/render.js` — all Canvas 2D drawing: tiles, entities, HUD, menus
- `game/src/shots.js` — deterministic `?shot=start|play|ghosts|gameover` presets for screenshots
- `game/src/main.js` — game shell: fixed-timestep loop and screen state machine
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
