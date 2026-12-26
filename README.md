# Matchbox puzzles

Calm single-player puzzle games for phones, with one menu. There are no timers and no reflex tests. Levels start easy and get harder slowly. It is plain HTML, CSS and JavaScript with no build step.

Run it with any static server from this folder:

    python3 -m http.server 8000

then open http://localhost:8000. Progress is saved in the browser.

## Files

- `index.html`: the menu. `LEVELS` holds the level count of each game.
- `games/<id>.html`: one file per game.
- `kit.js`, `kit.css`: the frame the games share (level picker, saving, win screen, sound). Liquid sort came first and has its own.
- `tools/BRIEF.md`: how to make a new game.
- `tools/check.js`: wins every level of a game automatically and checks that it fits different screens. Needs Playwright: `node tools/check.js knots`. It does not cover Liquid sort.
- `CLAUDE.md`, `wiki/`: notes for the coding agent on decisions, art direction and lessons.
- `.claude/skills/`: third-party skills the agent uses, each with its license and origin.

## Code checks

    npm ci
    npm run check    # ESLint and Prettier
    npm run format   # tidy everything

Both also run on GitHub for every push and pull request.
