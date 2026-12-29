# hammer-and-house

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/youan666-lang/hammer-and-house/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/youan666-lang/hammer-and-house/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Hammer & House — a complete curling match in the browser.** Four ends, eight stones a side, the hammer throwing last. Aim with the mouse, hold for power, set the curl with A/D, and sweep with SPACE while your stone slides: friction, curl, takeouts and house scoring are all simulated. The sheet is seen from above — house, both teams' stones, brush trails, end, hammer and score on screen.

## Play

Open `game/index.html` in a desktop browser; no network needed. Source is split by job: `game/src/config.js` (sheet and tuning), `physics.js` (friction, curl, collisions, scoring), `render.js` (ice, house, stones, HUD) and `main.js` (match flow, rival skip, input).

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=75k23xv8&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
