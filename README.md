# Matchbox puzzles

Calm single-player puzzle games for phones, with one menu. There are no timers and no reflex tests. Levels start easy and get harder slowly. The menu and Liquid sort are written in TypeScript with PixiJS. The other games are single HTML files and will move over.

Run it with any static server from this folder:

    python3 -m http.server 8000

then open http://localhost:8000. Progress is saved in the browser.

## Files

- `src/`: TypeScript for the menu, Liquid sort and the shared components. `src/menu/catalog.ts` lists the games.
- `assets/`: built from `src/` by `npm run build`, and committed because the site is served from this branch.
- `games/<id>.html`: one page per game.
- `kit.js`, `kit.css`: the frame the games share (level picker, saving, win screen, sound). Liquid sort does not use it.
- `tools/BRIEF.md`: how to make a new game.
- `tools/check.js`: wins every level of a game automatically and checks that it fits different screens. Needs Playwright: `node tools/check.js knots`. It does not cover Liquid sort.
- `CLAUDE.md`, `wiki/`: notes for the coding agent on decisions, art direction and lessons.
- `.claude/skills/`: third-party skills the agent uses, each with its license and origin.

## Code checks

    npm ci
    npm run build    # after changing src/
    npm run check    # types, ESLint, Prettier, tests, and that assets/ is up to date
    npm run format   # tidy everything

The checks also run on GitHub for every push and pull request.
