# Emberfist Arena — 2 Fighters, 6 Moves Each, 2 Ultimates, Best of 3

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/stachurawoodka-art/makefun-fighting-game-v2/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/stachurawoodka-art/makefun-fighting-game-v2/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game that runs offline in a desktop browser
from its own files — no libraries, no network requests, no build step. Open
`game/index.html` and play.

**The match-up:** Kip the Ember Fox (fast, throws the Ember Bolt fireball)
versus Bramble the Stone Boar (slow, heavy, slams the ground with Quake
Slam), fought at the Ember Shrine at dusk — torii gate, paper lanterns,
drifting embers.

**What is in the game**

- 2 original fighters with distinct silhouettes, colours, speed and reach
- 6 moves each: punch, kick and a special, every one with its own range
  (84–134 px for strikes, 300–430 px for specials), damage, startup and
  recovery — the match-up rewards reading your opponent
- Block (no damage, blockstun), jump, hitstop, screen shake, hit sparks,
  floating damage numbers, combo counter, special meter (specials cost 50)
- 60-second timer, best of 3 rounds, KO / TIME UP / DRAW endings, winner
  screen with feats (Flawless Round, Comeback, Ultimate Finish), rematch
  and fighter change
- Character-select screen with stat bars (speed / power / health), move
  lists with ranges and damage, and both players' controls
- Synthesised WebAudio sound effects and a dusk-dojo music loop (M mutes)

**Controls**

| | Move | Jump | Block | Punch | Kick | Special |
|---|---|---|---|---|---|---|
| Player 1 | A / D | W | S | F | G | H |
| Player 2 | ← / → | ↑ | ↓ | , | . | / |

Click a fighter card to pick (Player 1 first, then Player 2), or press
Enter for a quick start. R rematches from the winner screen, C changes
fighters.

**Files**

- `game/index.html` — the page; `game/src/` holds the game, one job per
  file: `config.js` (fighters and frame data), `world.js` (the fight
  simulation), `render.js` (stage, fighters, HUD), `screens.js` (select and
  winner screens), `shots.js` (deterministic screenshot scenes), `input.js`,
  `audio.js`, `rng.js`, `main.js` (loop and screen state machine)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run it with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `tests/logic.test.mjs` — 20 Node tests for the combat rules
  (`node tests/logic.test.mjs`)

**Screenshots** are real renders of the game itself (`?shot=select|fight|
special|ko`), taken in headless Chrome.

Built for the [make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
All art, sound and code are original. MIT licensed.
