---
title: Saved progress
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [saves, decision]
sources: [kit.js, games/liquid.html]
---

# Saved progress


Progress lives only in the browser's localStorage. The owner is fine with that.

| Key | Used by |
|---|---|
| `arcade-<id>` | games on [[kit]]: `{level, max, won[], state, snd, seen}` |
| `liquid-sort` | [[liquid-sort]] |
| `matchbox-last` | last game opened |
| `matchbox-install` | set once the home screen card has been shown |

- Never rename keys or change what existing fields mean. Adding an optional field is safe.
- On iPhone a home screen copy keeps its own progress, apart from the browser's. That is why `src/pages/menu/install.ts` offers it early, after the first win.
- Progress is tied to the web address. Moving the site would lose it.
- A game update must open saves made by the live version. The release check in [[publishing]] tests this.
