# Matchbox puzzles

Single-player games for phones, with one menu. They also work on a computer with a mouse and arrow keys. There are 21 puzzles, without timers, and 6 quick games. Puzzle levels start easy and get harder slowly. In the quick games and Fruit merge one run lasts until you lose, and you play for your best score. Everything is written in TypeScript. Liquid sort draws with PixiJS, Ball run and Ember drop with Three.js, the other games with SVG, HTML and canvas.

Run it with any static server from this folder:

    python3 -m http.server 8000

then open http://localhost:8000. Progress is saved in the browser.

## Files

- `src/components/`: shared parts of the page, such as the frame around a game, buttons, pieces and icons.
- `src/feel/`: shared reactions: movement, sound, sparks and touch. Every button and piece uses them.
- `src/games/<id>/`: one folder per game. `src/pages/menu/`: the menu. `catalog.ts` there puts the games on shelves. A game's name, color and icon are in its own `info.ts`.
- `src/levels/`: the fixed first levels, and the generator that makes the rest on the phone. The newest puzzles make all of their levels.
- `src/components/run.ts`: the frame around a quick game. `frame.ts` is the one around a puzzle.
- `src/theme.ts`: every color and time. `src/lib/`: small tools. `src/pixi/`: drawing helpers for Liquid sort. `src/three/`: the 3D stage.
- `games/<id>.html`: the small page that loads each game, written by the build.
- `assets/`, `sw.js`: built by `npm run build`, and committed because the site is served from this branch.
- `tools/check.js`: wins every level of a game and checks screens, old saves and touch feedback: `node tools/check.js knots`. Needs Playwright. `tools/runs.js` does the same for a quick game. `tools/try.mjs` builds a page for testing unfinished games.
- `wiki/`: guides and decisions. Start with `building-a-game` or `building-a-quick-game`, `style-guide` and `juice-guide` in `wiki/concepts/`.
- `CLAUDE.md`, `.claude/skills/`: notes and third-party skills for the coding agent.

## Code checks

    npm ci
    npm run build    # after changing src/
    npm run check    # types, ESLint, Prettier, tests, and that assets/ is up to date
    npm run format   # tidy everything

The checks also run on GitHub for every push and pull request.
