# Bramblewick, Twice

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/MakeFunWithSuuto/best-spot-the-difference-game-20261216-0400-202612161324/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/MakeFunWithSuuto/best-spot-the-difference-game-20261216-0400-202612161324/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A riso-printed spot the difference game, made for [make.fun](https://make.fun)'s
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400) bounty.

The town press of Bramblewick printed every street twice. The left picture is the proof, the right
one the reprint, and somewhere between them a cat changed colour, a window went dark or a crate
stack lost a box. Click what changed before the fuse along the top burns down.

![The hunt: three of seven found, the loupe closing on a fourth](screenshots/1-cover.jpg)

## What is in it

- 8 districts (Quayside, Lantern Market, Glasshouse, Rooftops, Reading Room, Orchard, Tide Pools,
  Station), each with its own riso inks, backdrop and recipe of props.
- 96 prints: every district in 3 tiers of 4 prints. Morning hides 5 changes on big props, Dusk 7,
  Lamplight 9 on smaller props with more of the quiet kinds. Clearing 2 prints of a tier opens the
  next one. A daily print picks a district and seed from the date.
- 10 kinds of change: gone, added, new colour, moved, bigger or smaller, turned around, tilted,
  one more or one fewer (windows, apples, flags, jars, books...), new pattern, light switched.
- 24 kinds of prop, all drawn in code: houses, boats, market stalls, lanterns, cats, kites, clocks,
  fish, shells, street lamps and more. Nothing is an image file.
- Every change is placed to be fair: never behind another prop, never touching another change's
  ring, and always inside the frame.

## How it plays

- Click a change on either print. A find stamps a pink numbered ring on both prints, throws ink,
  flashes, chimes and fills a card in the tray with what changed.
- A miss stamps a red cross, shakes the frame and burns 6 seconds off the fuse.
- Finds within 5 seconds of each other build a streak: points multiply and the chime climbs. Every
  third link earns a loupe back.
- The loupe (H) starts wide and closes in on a hidden change, magnifying the reprint where it rests.
  A print starts with 3, and a streak earns more.
- The twin cursor echoes your pointer on the other print, so you can compare the same spot.
- Stars for each cleared print come from the fuse left and the misses made. If the fuse burns out,
  the rest are ringed in amber.

## Controls

| Input | Action |
| --- | --- |
| Mouse | point and click a difference on either print |
| Arrow keys or WASD, then Space or Enter | steer the keyboard cursor and click |
| H | lift the loupe |
| P | pause (the prints are covered while paused) |
| R | restart the print |
| Enter | next print after a clear |
| Esc | back to the town map |
| M | sound on or off |
| Map: arrows, Enter, D | choose a print, open it, open the daily print |

## Run it

The game is static files under `game/` with no build step and no network requests.

```sh
node serve.ts          # then open http://localhost:8080
```

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json`. Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
The screenshots come from the game itself at `?shot=cover`, `?shot=lamplight`, `?shot=map` and
`?shot=cleared` (see `shots.json`).

## Source map

| File | Job |
| --- | --- |
| `game/src/main.js` | boots the canvas, runs the map and hunt screens from mouse and keyboard |
| `game/src/tuning.js` | every tunable number: layout, tiers, penalties, loupe, streak |
| `game/src/districts.js` | the 8 districts: inks, backdrops, prop recipes |
| `game/src/props.js` | the 24 props: size, the changes each can carry, how each is printed |
| `game/src/ink.js` | drawing primitives: shapes, overprinted patterns, halftone fields, glow |
| `game/src/scene.js` | lays out a print from its seed |
| `game/src/changes.js` | hides the differences fairly, harder by tier |
| `game/src/painter.js` | prints a panel: backdrop, props, off-register key ink, paper grain |
| `game/src/hunt.js` | the rules: finds, misses, streak, loupe, fuse, stars |
| `game/src/huntview.js` | the hunt screen: prints, rings, loupe, fuse, counter, tray |
| `game/src/mapview.js` | the town map of districts, tiers and stars |
| `game/src/effects.js` | splats, crosses, shake, flash, floating points |
| `game/src/audio.js` | synthesised sounds (Web Audio, no files) |
| `game/src/input.js` | mouse and keyboard to frame coordinates and actions |
| `game/src/progress.js` | stars and unlocks in localStorage |
| `game/src/shots.js` | the fixed screenshot scenes |

## License

MIT, see [LICENSE](LICENSE).
