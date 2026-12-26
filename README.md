# Matchbox puzzles

Calm single-player puzzle games for phones, with one menu. There are no timers and no reflex tests. Levels start easy and get harder slowly. The menu and Liquid sort are written in TypeScript with PixiJS. The other games are single HTML files and will move over.

Run it with any static server from this folder:

    python3 -m http.server 8000

then open http://localhost:8000. Progress is saved in the browser.

## Files

- `src/components/`: shared parts of the page, such as the frame around a game, buttons, pieces and icons.
- `src/feel/`: shared reactions: movement, sound, sparks and touch. Every button and piece uses them.
- `src/games/<id>/`: one folder per game. `src/pages/menu/`: the menu. `catalog.ts` there lists the games.
- `src/theme.ts`: every color and time. `src/lib/`: small tools. `src/pixi/`: drawing helpers for Liquid sort.
- `games/<id>.html`: the page of each game. Games that have not moved to `src/` yet are complete in this file and use `kit.js` and `kit.css`.
- `assets/`, `sw.js`: built by `npm run build`, and committed because the site is served from this branch.
- `tools/check.js`: wins every level of a game and checks screens and old saves: `node tools/check.js knots`. Needs Playwright.
- `wiki/`: guides and decisions. Start with `building-a-game`, `style-guide` and `juice-guide` in `wiki/concepts/`.
- `CLAUDE.md`, `.claude/skills/`: notes and third-party skills for the coding agent.

## Code checks

    npm ci
    npm run build    # after changing src/
    npm run check    # types, ESLint, Prettier, tests, and that assets/ is up to date
    npm run format   # tidy everything

The checks also run on GitHub for every push and pull request.
