# Sunny Cove Fishing 3D — 12 Species, 3 Spots, Shop & Quests, Catch Log, Tension Reel

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/micayuna/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/micayuna/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A bright 3D low-poly fishing game that plays offline in a desktop browser
from its own static files under `game/` — no network request, no build step.
Open `game/index.html` through any static HTTP server and play with keyboard
and mouse.

## How to play

- Move the mouse to aim the ring on the water. Hold Space or the mouse
  button to charge the cast power bar, release to cast the line and bobber.
- Watch the bobber: when a fish bites it dips and a big "!" appears.
  Click or press Space inside the bite window to hook the fish.
- Reel it in by holding and releasing: keep the line tension meter in the
  green zone while the fish fights. Too much red tension snaps the line.
- Every catch lands on the end of the line with a catch card (species,
  weight, coin value, rarity), enters the catch log, and counts toward
  the day's counter, coins and quests.

## What is in the game

- 12 fish species across common, uncommon, rare and legendary rarity,
  swimming visibly under clear turquoise water.
- 3 fishing spots (Sunny Cove, Lotus Bay, Sunset Falls) with their own
  palettes and rarer fish, unlocked as you earn.
- A fish shop: sell the day's catch, upgrade rod, bait and boat across
  3 levels each; gear changes cast power and rare-fish odds.
- 3 daily quests with progress and coin rewards.
- A day timer with morning, noon and sunset light plus light rain;
  time and weather change how fish bite.
- Procedural WebAudio sounds (splash, reel, catch, coins) and gentle
  music, with pause and mute.
- A drawn 3D world: layered mountains, colourful forest, wooden dock,
  fish-shop hut, boats, lily pads, rocks, flowers, birds and butterflies.

## Structure

- `game/index.html` — page shell and HUD panels.
- `game/src/species-and-gear.js` — species, bait, upgrades, spots.
- `game/src/world-scene.js` — sky, mountains, forest, dock, hut, angler.
- `game/src/fish-school.js` — the swimming fish.
- `game/src/casting-and-reeling.js` — cast, bite, hook, tension reel.
- `game/src/shop-quests-log.js` — catch log, shop, quests, day cycle.
- `game/src/hud-panels.js` — HUD, catch card, shop modal.
- `game/src/audio-sounds.js` — procedural sounds and music.
- `game/src/main-game.js` — game loop, input, state machine.
- `game/vendor/three.min.js` — vendored Three.js (MIT).
- `main.ts` + `vendor/makefun-game.ts` — hands `game/` and
  `screenshots/` to the grader with the dossier.

## License

MIT — see `LICENSE`.
