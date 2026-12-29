# Matchbox puzzles

Phone puzzles and quick games, live on GitHub Pages from `main`.

## Start here, every session

The project wiki is in `wiki/` (`WIKI_PATH=wiki`). Before other work, read `wiki/SCHEMA.md`, `wiki/index.md` and the end of `wiki/log.md`, then the pages the task needs. The `llm-wiki` skill in `.claude/skills/` says how to maintain it. After a decision, a lesson or feedback from the owner, update the page and the log in the same commit.

Give every subagent the same instruction: read the wiki pages for its task first, and report what it learned so it can be added.

## Rules that must hold

- People are playing. Everything on `main` must work: test in a browser first, keep unfinished work on a branch.
- Never rename a saved-progress key or change its format. See `wiki/concepts/saves.md`.
- Everything is TypeScript in `src/`. Edit there, run `npm run build` and commit `assets/` and `sw.js`. For a new or changed game follow `wiki/concepts/building-a-game.md`, or `building-a-quick-game.md` if one run is the whole game. Use the shared parts in `src/components/` and the shared reactions in `src/feel/`. Never draw a second version of something that is already there.
- No comments and no doc comments, in any code. Use clear names and small functions. What code can't say goes in `wiki/concepts/code-notes.md`: read it before touching saves, levels or touch code.
- `npm run check` must pass, here and on GitHub: look at "Code checks" after every push to `main`.
- The repo is public. Keep personal details out of it, the wiki included.

## Skills in this repo

`llm-wiki` (the wiki), `game-feel` (bounce and feedback), `puzzle` (levels and solvers), `difficulty-design` (flow). Each folder has an ORIGIN file and its license. `game-feel` has Godot and Unity examples: use the ideas and timings, not the code.
