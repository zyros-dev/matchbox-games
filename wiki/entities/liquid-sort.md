---
title: Liquid sort
created: 2026-12-26
updated: 2026-12-29
type: entity
tags: [game, feel]
sources: [raw/transcripts/owner-feedback-2026-12-26.md]
---

# Liquid sort


The first game, and always first in the menu. Endless levels made from a seed and checked by a solver. It has its own page and save format, and does not use the shared frame.

The first game in TypeScript ([[tech-stack]]) and in the Ember look ([[art-direction]]). The owner judged it first, then the rest followed.

## Special rules
The owner's limit: **one or two special rules on a level, never more.** Hidden layers count.

| Rule | How it works | What the player has to plan |
|---|---|---|
| Odd sizes | Bottles hold 2 to 5 units. A color is finished when all of it fills one bottle | What fits where |
| Locks | A bottle opens when the color on its tag is finished | Which color comes first |
| Mixing | One unit each of two colors become two of a third | How much to mix and how much to keep |
| One-way | Liquid goes into a funnel bottle and never out | When to commit |
| Hidden | Lower layers show "?" until uncovered | Keeping options open |

Left out: labeled bottles (one-way does the same job better) and ice (too close to locks).

## Levels
- `planOf` in `src/games/liquid/levels.ts`: five plain levels, then chapters of eight. A chapter shows its rule alone, then with a second rule. It ends on its hardest level and the next one starts easy.
- `tools/make-levels.mjs` picks a seed per level. It plays each candidate 60 times like someone who pours without thinking, and keeps the one whose win rate fits the plan, from about 70% down to 3%. More colors alone did not make levels hard: many random boards could be won without thinking.
- Changing `seeds.ts` or `lay` changes levels for players. A level in progress is safe, because its board and rules are in the save (`T` and `set`).
- Optional save fields: `hid`, `quiet`, `set` (this level's rules), `met` (rules already explained). Saves without `set` play as plain levels.
- Hints come from a depth-first search, so they win but can take a long way round.

## Feedback, 26 December 2026
The owner: mechanics were not deep or creative enough. Asked for four new rules, with at most one or two per level. Verdict on them still to come.
