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

The service worker asks the network first, so players get updates on the next open.

## Lessons
- Give each agent its own branch or worktree from the start.
- Do not edit a script while it runs.
- Working checks do not prove a game is fun: [[good-puzzles]].
