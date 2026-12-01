# Embervale: Last Light

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/kiw33/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/kiw33/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original top-down 2D survival game for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).
It plays offline in a desktop browser from static files — no build step, no
network request, no library.

## The game

You are a wanderer in the valley of Embervale. Gather wood, stone and berries
by day, build a campfire before dark, and survive three days of wolves, rain
and cold. Live to see the dawn of day 4 and the valley is yours.

- **Day / night cycle** — 150-second days; dusk brings the wolves, dawn sends
  them fleeing to the treeline.
- **Health, hunger, warmth** — hunger always drains, the night is cold, rain
  is colder, and a lit campfire warms you back up.
- **Gather & build** — chop pines and oaks for wood, crack rocks for stone,
  pick berries; craft a campfire (5 wood + 3 stone), a torch (2 wood) and a
  spear (2 wood + 2 stone).
- **Crafting that answers danger** — berry stew heals, roast meat (cooked at
  a fire) fills hunger, firelight holds wolves at bay, a spear drives them off.
  A slain wolf leaves meat behind.
- **Weather** — clear days, cold rain, dawn fog.
- **Synthesised sound** — every effect and the campfire crackle are made with
  WebAudio; there are no audio files.

## Controls

- **WASD / arrows** — move
- **Click / SPACE** — swing the axe or spear (gather, fight)
- **1–5** or click a crafting row — craft (campfire, torch, spear, stew, roast)
- **E** — eat a berry · **F** — relight a cold campfire (2 wood, standing close)
- **R** — restart after a win or a loss

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the kit's
`vendor/makefun-game.ts`.

## Screenshots

Deterministic staged frames, taken from the game's own code in headless
Chromium — `?shot=day`, `?shot=night`, `?shot=start` (see `shots.json`):

- `1-day.jpg` — midday gathering beside a lit campfire (cover)
- `2-night.jpg` — deep night: fire blazing, wolves closing in, torch lit
- `3-start.jpg` — the title screen

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG and state hashing
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio effects and fire crackle
- `game/src/world.js` — valley generation, day/night clock, weather
- `game/src/entities.js` — player, wolves, campfires, floating text
- `game/src/crafting.js` — recipes and what they do
- `game/src/render.js` — canvas drawing, light, HUD, title and end screens
- `game/src/main.js` — game loop, state machine, screenshot staging
- `main.ts` — the hand-in program · `serve.ts` — local static server
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
