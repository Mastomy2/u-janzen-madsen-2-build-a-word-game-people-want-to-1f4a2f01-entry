# Chainspell — the word game where every word must link to the last

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Mastomy2/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Mastomy2/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Letters rain down onto a 7×6 board. Click touching tiles to spell a word — then the
twist kicks in: **your next word must start with the last letter of the word you just
spelled**. Keep the chain going and the multiplier grows (×2, ×3, ×4…). Words that use
the level's ⭐ **golden letter** score double, and long words pay length² × 10.

## How to play

1. Letters rain down. **Click touching tiles** to spell a word (3+ letters).
2. Press **Enter** or **Submit**. Real words score points.
3. **The twist:** your next word must **start with the last letter** of the word you
   just spelled — chain them and the multiplier grows!
4. Words with the **⭐ golden letter** score double.
5. Reach the target before time runs out. A full column costs a ♥. Three levels —
   clear them all to win!

Controls: mouse click tiles · **Enter** submit · **Backspace** undo tile ·
**Esc** clear selection · **H** help.

## Play it

No install, no network — just static files under `game/`:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged scenes of the real game (`shots.json`): `?shot=start` shows the
title and how-to-play, `?shot=play` a mid-game chain in progress, `?shot=end` the
winning end screen.

## Layout

- `game/index.html` — page shell, HUD, panels, overlays
- `game/styles.css` — warm paper-and-ink look, big readable letters
- `game/src/main.js` — game loop, input, scoring, levels, screenshot scenes
- `game/src/board.js` — 7×6 grid, falling letters, chain selection, collapse
- `game/src/words.js` — word list, letter bag, seeded RNG
- `game/src/render.js` — DOM board, HUD, panels, overlays
- `game/src/audio.js` — tiny WebAudio blips (no audio files)
- `game/src/shots.js` — the three screenshot scenes, built from real game rules
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
