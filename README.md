# Neon Derby — Rooftop Cup

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/E29A/soccer-game-v2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/E29A/soccer-game-v2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A floodlit rooftop soccer derby: Solar District (yellow) vs Violet Heights
(purple), 6v6 on a full marked pitch with two goals, nets, a broadcast
score bug, match clock, momentum bar and a crowd that never sits down.

## Play

Open `game/index.html` in a desktop browser — fully offline, no build step.

- **WASD / arrows** move the ringed player
- **Mouse** aims; **click** plays a leading pass down the yellow lane
- **E** through ball into space
- **Hold Space / right-click** charges a shot, release to fire
- **Shift** sprint (drains the stamina arc), **F** slide tackle
- **Q / Tab** switch player, **P** pause, **R** rematch at full time

Depth systems: formation shape that shifts with the ball, two-man pressing,
goalkeeper angle play and diving saves, posts, corners, throw-ins, goal
kicks, stamina that weakens tired passes and shots, and a 90-minute match
(three real minutes) ending in a shots/passes/possession report.

## Layout

- `game/src/config.js` — pitch, kits, formation, tuning
- `game/src/world.js` — state, kickoff resets, screenshot scenes
- `game/src/actions.js` — passes, through balls, shots, tackles
- `game/src/ai.js` — pressing, shape, goalkeeper, CPU attacks
- `game/src/render.js` — stadium, kits, HUD
- `game/src/input.js`, `game/src/audio.js` — controls, synth sound
- `main.ts` — hand-in program that writes the dossier

MIT licensed. SPDX-License-Identifier: MIT
