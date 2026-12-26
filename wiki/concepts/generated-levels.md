---
title: Generated levels
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [levels, difficulty, decision]
sources: [src/lib/endless.ts, src/games/knots/generate.ts, tools/make-knots.mjs]
---

# Generated levels

The owner wants about 2000 levels in each game, made by code. New rules keep arriving as fast as in the first levels. After that it should feel endless. [[liquid-sort]] was first, Knots is the example to copy.

## How it works
- The first levels stay exactly as they are: they climb steadily and bring the rules. Players are half way through them.
- `generate.ts`: `planOf(level)` says what a level should be like, `lay(plan, seed)` lays it out. Both run on the phone, in about a millisecond.
- One seed, 42 (owner). `seedOf(level, attempt)` gives every level its own numbers from it.
- `tools/make-<game>.mjs` runs here, once. It lays out many tries for each level, rates and solves them, and keeps the one closest to the wanted difficulty. No time limits in it, so the same run gives the same levels. It never touches a level that exists.
- `endless.ts`: one short line for each level: which try, and the solution. The phone never has to search. 1952 Knots levels are 12 KB.
- `levelOf(level)` in `levels.ts` hides the difference from the game.

## Difficulty
- The owner wants ups and downs, with easy levels among the hard ones all the way. Only the first 50 or so climb steadily.
- `heat(level, first)` gives the wanted difficulty from 0 to 1, in five different waves of ten levels. The peaks rise slowly. After a very hard level comes a rest.
- `tools/rate-<game>.mjs` measures it: a simulated player who mostly makes sensible moves plays the level 40 times, and the rating is log2 of the average number of moves. Test the rating on the first levels: in Knots it climbs from 0.3 to 6.7 along the order they already had.
- Ratings are kept in `tools/ratings/<game>.txt`: measured, wanted. Not shown to players. Draw a chart from them before a release.
- Set the peaks near the last of the first levels. Otherwise the first hundred generated ones feel like a step back.

## Speed
- Knots takes 90 seconds for all levels on four cores. Rating took 70% of the time, so a quick look with 8 games comes first and the full rating only for boards that are close. Profile before making it cleverer.

## Rules
- Never change `planOf`, `lay`, `heat` or `seedOf` after release. Every level would change under the players. A checksum in the test guards this. For something new, add a new range of levels.
- Whole numbers only in `lay`. `Math.sqrt` is safe. `hypot`, `sin`, `pow` and `log` can differ between phones, and then the stored solution would not fit.
- Change the mix of rules every ten levels. At most two special rules on one level (owner).
- Prove every level in the game's test: the stored solution wins by the real rules, no level appears twice. `tools/check.js` plays every 40th.

## Around the games
- Bars use `share(won, levels)`, a curve: 10 of 2000 shows as 10%, 48 as 29%, 300 as 62%.
- The menu says "12 solved", not "12 of 2000". The level list shows the levels reached and a few locked ones.
- A save from before, with every level won, goes on with the next level.
