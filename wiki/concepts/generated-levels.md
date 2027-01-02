---
title: Generated levels
created: 2026-12-26
updated: 2027-01-02
type: concept
tags: [levels, difficulty, decision]
sources: [src/levels/generator.ts, src/levels/supply.ts, src/levels/background.ts, src/games/knots/generate.ts]
---

# Generated levels

In the 15 older games the first 48 or so levels are fixed. Arrows, Maze paint, One line, Color connect and Nonogram have no fixed levels and make all of them. After them the phone makes every level itself, without end (owner). Nothing is made ahead or stored in the repo. [[liquid-sort]] was first and has its own code. Knots is the example to copy.

## The parts, in src/levels/
- `Recipe` (interface): what a game knows. `attempt(ask)` lays out one level from one seed, rates it, proves that it can be solved, or gives null.
- `Procedural`: the shared search. Tries seeds for a level until one is close to the wanted rating, and keeps the closest. A `Generator`.
- `LevelWorker`: runs a generator in a worker. `serve(generator)` is the other side, in the game's `worker.ts`.
- `EndlessLevels`: fixed levels first, then made ones. It is a `LevelSource`, and a game gets one passed in: `knots(frame, levels)`. The frame only knows `LevelSupply`.
- The frame prepares the next level while this one is played. When it is not ready the page says "Making the level...". Without a worker the page makes the level itself.

## Difficulty
- The owner wants the rating to bounce between about 3 and 7, often, without end. A first try from 2 to 6 felt too low and too slow. Only the first 50 or so levels climb steadily.
- `heat(level, first)` gives the wanted difficulty from 0 to 1: up to a hard level every three or four levels, then straight down to an easy one.
- A rating is log2 of how much trouble a simulated player has, or an exact chance if the game allows it. Test it on the first levels: it has to climb with them, near 0 at the start and near 7 for the last five.
- In Knots a 7 needs nine ropes and at least four iron plates. In Number merge an exact pass forward gives the chance of every end board, so the wanted numbers are picked last.

## Rules
- One seed, 42. The same number gives the same level: `rng(seed)`, no clock, no `Math.random`, no limits in time. Limit the tries instead.
- `sin`, `pow` and `log` can differ a little between phones. Round what comes out of them.
- Changing a recipe changes the levels, and a half played one starts again. Won levels stay won. Avoid it anyway.
- Change the mix of rules every ten levels. At most two special rules on one level (owner). No new rules, and no larger boards than the hardest fixed level.
- Speed on this machine: half under 0.05 s, nine of ten under 0.6 s, worst under 2.5 s. Look quickly first, rate fully only what can win, solve last.

## Lessons from the games
- Measure each mix of rules on hard levels by itself. In Suitcase the hinge and the wet things make a case easier, so hard levels use other pairs.
- When nothing comes near, change a nearly good board a little instead of starting over: that made One-room dungeon fast enough.
- In a hot loop a shared `list[i] ?? 0` helper used on several kinds of array is slow. Reading in place halved the time in Ant colony.
- Words: `plain.ts` in Word ladder and `words.ts` in Letter garden hold hand-filtered lists. Grim words may be typed but are never asked for. Notices for word lists are in `THIRD-PARTY-NOTICES.txt`.
- `check.js` and level times mean little on a busy machine: two at a time at most.
- Checking `rayClear` against static walls during placement guarantees walls never block a vehicle in play. Keep lesson text honest about what walls do.
- Monte Carlo `log2(1/p)` ratings suffer winner's curse near `6.5` with low trial counts (1 win vs 0 or 4 wins swings the score by over 1.5). Use 200+ trials at hard goals.

## Doing it for a game
1. `generate.ts`: a class with the `Recipe`, and `export const generator = new Procedural(new MyRecipe())`.
2. `worker.ts`: `serve(generator)`. The build finds it by its name.
3. `main.ts`: `new EndlessLevels(LEVELS, generator, new LevelWorker('id'))`, passed into the game. Use `levels.get(n)`, and give `save.ts` the level, not its number.
4. Test about 40 levels and a few far away: solved by the real rules, near the wanted rating, all different, the same twice.
5. `node tools/curve.js <game> <out.png>` prints the times and distances and draws the curve. `node tools/check.js <game>` plays it. Look at a few levels at 320x630.

If the top of the range cannot be reached, say so with numbers. Do not stretch the scale to hide it.

## Decisions
- 2026-12-26: a list of 2000 levels made ahead was built, released for Knots, and dropped the same day. The owner prefers levels made on the phone: no cap, a lighter download, less to maintain.

Bars use `share(won, FAR)`, a curve: 10 shows as 10%. The menu says "12 solved".

The rules for how levels should rise are in [[flow-and-difficulty]].
