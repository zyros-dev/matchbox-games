---
title: Publishing
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [publishing, testing, lesson]
sources: [.github/workflows/check.yml, sw.js]
---

# Publishing


`main` is the live site, usually within a minute or two. Someone is playing.

Before a push to `main`: `npm run check`; `node tools/check.js <id>` for changed games; open each game from the menu, win a level and return; open saves from the live version (see [[saves]]). Unfinished work goes to a branch.

Players see the saved copy first. A release appears by itself a few seconds after the menu loads, or when they return to the menu from a game. An app that was only in the background does not look for one: close it fully and open it again. Checking on return was offered to the owner, not decided.

## Lessons
- Give each agent its own branch or worktree from the start.
- Do not edit a script while it runs.
- Working checks do not prove a game is fun: [[good-puzzles]].
- GitHub Pages already compresses files, but lets browsers trust them for only 10 minutes. The old service worker asked the network first, so every visit waited. Now `src/sw.js` opens from the phone and fetches releases in the background. It checks a hash of every file, because the server can send old files just after a release.
- `npm run build` writes `sw.js`. Run it after changing any file the site serves, or players keep the old copy. `npm run check` catches this.

## The test page
`try/` on `main` is a built copy of the branch `new-games`, for the owner to play: `/matchbox-games/try/`. The menu does not link to it. It shares saves with the real app. Build it on the branch with `node tools/try.mjs <folder>/try`, never by hand. Remove it once the new games are live.
