---
title: Saved progress
created: 2026-12-26
updated: 2026-12-29
type: concept
tags: [saves, decision]
sources: [src/components/frame.ts, src/games/liquid/save.ts]
---

# Saved progress


Progress lives only in the browser's localStorage. The owner is fine with that.

| Key | Used by |
|---|---|
| `arcade-<id>`, puzzles | through `src/components/frame.ts`: `{level, max, won[], state, snd, seen}` |
| `arcade-<id>`, [[quick-games]] and Fruit merge | through `src/components/run-save.ts`: `{best, runs, day, dayBest, daily, kept, quiet, seen, pull}`. `kept` is a run in progress (only Fruit merge uses it), `pull` the sensitivity |
| `liquid-sort` | [[liquid-sort]] |
| `matchbox-last` | last game opened |
| `matchbox-favorites` | ids of starred games, in the order they were starred |
| `matchbox-install` | set once the home screen card has been shown |

- Never rename keys or change what existing fields mean. Adding an optional field is safe.
- On iPhone a home screen copy keeps its own progress, apart from the browser's. That is why `src/pages/menu/install.ts` offers it early, after the first win.
- If the rules of a quick game change so much that old bests no longer compare, keep them anyway and tell the owner.
- A test page at `try/` shares these keys with the real app. A new game played there first keeps its saves.
- Progress is tied to the web address. Moving the site would lose it.
- A game update must open saves made by the live version. The release check in [[publishing]] tests this.
