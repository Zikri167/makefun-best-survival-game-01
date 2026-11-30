# EMBERFALL — Survive the Hollow

![best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![rank](https://make.fun/badge/best-survival-game-20261130-2200/Zikri167/makefun-best-survival-game-01/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/Zikri167/makefun-best-survival-game-01/reward.svg)

Entry for [best-survival-game-20261130-2200](https://make.fun/c/best-survival-game-20261130-2200) on [make.fun](https://make.fun).

A complete 2D canvas survival game that plays offline in a desktop browser. You are Wren, a forager stranded in a misty valley — the Hollow. Gather wood, stone, berries, fiber and mushrooms by day; raise a campfire, a torch and a shelter before dark; keep your health and hunger up; and when night falls, the grey wolves come out of the north pines.

- **Day and night:** a full clock — dawn, golden afternoon, dusk, and a cold dark night lit only by fire.
- **Health and hunger:** hunger always drains; the night cold drains health away from warmth; shelter slowly heals.
- **Inventory:** wood, stone, berries, fiber and mushrooms, gathered with the axe.
- **Gathered and built:** chop trees, mine rock, pick berries; craft a campfire, a torch, a shelter, and berry stew at the fire.
- **Threat on screen:** wolves stalk, circle the firelight, and lunge — one axe hit sends them yelping home.
- **Goal:** survive 3 days in the Hollow.

## Play

Serve `game/` with any static server and open `game/index.html`, or run `node serve.ts` and open http://localhost:8080.

- **WASD / arrows** — move (Shift to sprint, burns hunger faster)
- **Click or Space** — swing the axe: chop, mine, pick, or drive off a wolf
- **E** — eat a berry (+18 hunger)
- **1** — campfire (4 wood + 2 stone) · **2** — torch (2 wood + 1 fiber) · **3** — shelter (8 wood + 4 fiber) · **4** — berry stew at a campfire (2 berry + 1 mushroom, +45 hunger)

## Layout

- `game/index.html` — the page; `game/src/main.js` — loop and input; `game/src/world.js` — the valley and its clock; `game/src/player.js` — the forager; `game/src/wolves.js` — the pack; `game/src/render.js` — all canvas art and the HUD; `game/src/shots.js` — the staged screenshot scenes; `game/src/config.js` + `game/src/random.js` — tuning and the seeded source.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code: dawn gathering, midday berry picking, the campfire-and-shelter afternoon, and the first night with wolves at the firelight.
