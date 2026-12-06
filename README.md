# best-point-and-click-game-20261206-2000

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/akhmadfitriyanramadhan23-wq/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/akhmadfitriyanramadhan23-wq/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Last Lighthouse Keeper** — a complete original point-and-click adventure. Maren, 68, the last keeper of Gull Rock lighthouse, must light the great lamp before dusk dies and the storm takes the rock. Old sailor Bram waits at her cottage door — and he remembers everything you do.

![The Last Lighthouse Keeper — the cottage at dusk, Bram speaking](screenshots/1-cover.jpg)

## The game

Three named chapters, one chained story puzzle: take the brass key from its hook, unlock the storeroom under the tower, fill the oil lantern from the barrel (the lamp drinks a full can, no less), trade Bram a coil of rope for his storm matches — he mended his boat with rope last winter, and he tells you so — then climb to the lamp room and light the great lamp before the dusk meter runs out. Run out of dusk and the storm arrives in darkness; you retry from the last chapter checkpoint, never from scratch.

## Systems

- **Multi-scene navigation** — the Cottage, the Storeroom, and the Lamp Room, each a painted scene with its own hotspots and chapter banner.
- **Inventory + use** — click an item, then click where it belongs (or press U). Wrong pairings answer with a story hint, never a dead end.
- **NPC memory dialogue** — Bram's lines change after your first meeting, after you give him the rope, and after the lamp is lit. His advice lands in your journal.
- **Dusk countdown** — a live meter in the HUD; empty means a storm retry from checkpoint.
- **Clue journal + objectives** — a keeper's task list and a journal of everything Bram told you, always visible in the right-hand panel.

## Feel

Painted procedural art only (dusk skies, rain-lashed storm window, lamp glow, layered silhouettes — no borrowed art, no network requests), hotspots that pulse gold and name their verb on hover, a cursor that answers back, keyboard play throughout (Tab cycles hotspots, Enter activates, 1–9 select the satchel, U uses, Esc closes dialogue, M mutes), and a tiny WebAudio synth — wind, pickup chime, and the lamp's low hum once it burns. The win screen shows your time, clues found, and storms weathered, with a press-R restart.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, just static files under `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4g7knchf&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
