# Matchbox puzzles

Phone puzzle games, live on GitHub Pages from `main`.

## Start here, every session

The project wiki is in `wiki/` (`WIKI_PATH=wiki`). Before other work, read `wiki/SCHEMA.md`, `wiki/index.md` and the end of `wiki/log.md`, then the pages the task needs. The `llm-wiki` skill in `.claude/skills/` says how to maintain it. After a decision, a lesson or feedback from the owner, update the page and the log in the same commit.

Give every subagent the same instruction: read the wiki pages for its task first, and report what it learned so it can be added.

## Rules that must hold

- People are playing. Everything on `main` must work: test in a browser first, keep unfinished work on a branch.
- Never rename a saved-progress key or change its format. See `wiki/concepts/saves.md`.
- The menu and Liquid sort are TypeScript in `src/`. Edit there, run `npm run build` and commit `assets/`. Games move there one by one: see `wiki/concepts/building-a-game.md`. Use the shared parts in `src/components/` and the shared reactions in `src/feel/`. Never draw a second version of something that is already there.
- `npm run check` must pass.
- The repo is public. Keep personal details out of it, the wiki included.

## Skills in this repo

`llm-wiki` (the wiki), `game-feel` (bounce and feedback), `puzzle` (levels and solvers), `difficulty-design` (flow). Each folder has an ORIGIN file and its license. `game-feel` has Godot and Unity examples: use the ideas and timings, not the code.
