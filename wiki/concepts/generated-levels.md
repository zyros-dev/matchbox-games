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
- The owner wants the rating to bounce between about 3 and 7, often, all the way to the end. A first try from 2 to 6 felt too low and too slow. Only the first 50 or so levels climb steadily.
- `heat(level, first)` gives the wanted difficulty from 0 to 1: up to a hard level every three or four levels (never more than five apart), then straight down to an easy one. The peaks rise only a little (6.7 to 7).
- The rating: a simulated player who mostly makes sensible moves plays the level 40 times, and the rating is log2 of the average number of moves. Test the rating on the first levels: in Knots it climbs from 0.3 to 6.9 along the order they already had.
- Ratings are kept in `tools/ratings/<game>.txt`: measured, wanted. Not shown to players. Draw a chart from them before a release and show it to the owner.
- Find out early what makes the top of the range possible. In Knots a 7 needs nine ropes and at least four iron plates.

## Speed
- Knots takes about five minutes for all levels on four cores, once, not on the phone.
- What helped: a quick rating with 8 games before the full one, solving only boards that already have the right rating, and `tools/knots-fast.mjs`, which updates only the rope that moved (twice as fast, same answers as the game's solver). Profile first.

## Rules
- Never change `planOf`, `lay`, `heat` or `seedOf` after release. Every level would change under the players. A checksum in the test guards this. For something new, add a new range of levels.
- Whole numbers only in `lay`. `Math.sqrt` is safe. `hypot`, `sin`, `pow` and `log` can differ between phones, and then the stored solution would not fit.
- Change the mix of rules every ten levels. At most two special rules on one level (owner).
- Prove every level in the game's test: the stored solution wins by the real rules, no level appears twice. `tools/check.js` plays every 40th.

## Around the games
- Bars use `share(won, levels)`, a curve: 10 of 2000 shows as 10%, 48 as 29%, 300 as 62%.
- The menu says "12 solved", not "12 of 2000". The level list shows the levels reached and a few locked ones.
- A save from before, with every level won, goes on with the next level.
