---
title: Code notes
created: 2026-12-26
updated: 2027-01-02
type: concept
tags: [saves, levels, decision, lesson]
sources: [src/feel/haptics.ts, src/feel/touch.ts, src/components/frame.ts, tools/play.js]
---

# Code notes

There are no comments in the code (owner, 26 December 2026): they fill the context of whoever reads it. Good names and small functions say what code does, tests guard what must hold, and what neither can say is here. `npm run check` refuses comments. Only `prettier-ignore` and lint directives are allowed.

## Never change
- Save keys and fields: [[saves]]. Lesson ids are saved too.
- The fixed levels and their order, in every `levels.ts`. Arrows, Maze paint, One line, Color connect, Nonogram and Bus go have none: there the recipe in `generate.ts` makes level 1 too, so changing it changes all their levels. Players are part way through them, and saved positions refer to them.
- `rng(seed)` in `src/lib/rng.ts`, and the seeds in `src/games/liquid/seeds.ts`. Every level comes from them.
- The order of the liquid colors in `src/theme.ts`: it is part of the save format. Restyling is fine.

## How the fixed levels are written
| Game | Format |
|---|---|
| Ant colony | Digs allowed, then rows. `N` nest, `o` food, `#` stone, `~` clay (2 digs), `r` red ant, `+` honeydew, `s` soldier ants, `.` soil |
| Bookshelf | `swaps allowed,fewest needed\|rules=books\|...`. A book is color, height 1 to 5, number (0 is none), `*` if chained |
| Dungeon | Map, items, turns of torchlight, fewest turns that clear the room |
| Island builder | Map, tiles in order, target, best score found, a solution (cells in base 36), share of greedy games that win |
| Knots | `c` holes on a 100 x 120 board, `r` ropes [hole, hole, longest reach], `f` ends on iron plates, `m` fewest moves, `s` a solution [end, hole]. Rope i has ends 2i and 2i+1 |
| Letter garden | Letters, words as word + row + column + direction (`a` across, `d` down), other accepted words |
| Number merge | Marbles, stamps, wanted numbers, difficulty as log2(1/p) for random legal play |
| Parking jam | 36 cells by row, gates (side + row or column), par. `.` empty, `#` tree, `X Y Z` taxis, `a` to `p` other vehicles |
| Suitcase | Rows of the case (`.` lining, `#` pocket), hinge column, measured difficulty, things as `thing:start turn,solution turn,x,y` |
| Terrarium | Width, board with rooted things, a full solution, difficulty. One letter per space: `.` empty, `#` stone, `L` lamp, `W` dish, or a plant. The shelf is what the solution adds |
| Train yard | Entrance lane, rows of lanes, station color by lane, train (front first), `loose` if the order can change. A cell is a direction (`<`, up, `>`) or a switch: kind, start direction, other direction. Kinds: `h` stays, `f` flips after each carriage, `H F` bolted, `k j` joined to the next one in the row |
| Word ladder | Start, target, then words blocked by nests |
| Bus go | `wxh:bays\|walls\|x.y.len.dir.color,...\|queue`. `cap = len * 2`. Planters never block cars in generated levels |

## Phones
- An iPhone browser can't vibrate, but a real switch ticks when it flips. An unseen one lies over every control. A tap flips it when the finger lifts. In a drag Safari flips it when the finger crosses its middle, so `buzz` moves the switch to the other side of the finger. Safari follows a finger only after 200 ms.
- An iPhone can't tick once the finger has left, so a drop ticks when the finger slows down over a landing place. Android vibrates at the drop.
- Setting `checked` by script makes Safari forget the drag. A redrawn piece keeps its switch in the page until the finger has left.
- The switch sends its own click after every touch. `isKeyPress` tells it from a keyboard or a screen reader, otherwise a touch counts twice.
- A switch blocks scrolling. `swipe` in `src/feel/touch.ts` lets a list scroll from it.
- Safari often skips `:active` on a quick tap, so presses add the class `pressed`.
- iPhones blur a strip below the status bar: the menu title starts under it.
- Brave on iPhone calls itself Safari. Pages opened inside other apps can't be trusted to add a full-screen icon.

## Mouse
- Steering games lock the pointer on the first click (`requestPointerLock` in `src/components/pad.ts`), so it cannot run out of screen or press something by accident. If a browser refuses the lock, the game goes on and follows the visible pointer.
- `pointerlockchange` without a lock pauses the run. That is how Esc works.
- Movement comes from `movementX`, touch from the difference of positions.

## Order of things
- A game must not draw before its first `start`. An option's `change` is called once before that.
- Save first, animate after. A slow answer must check that it still belongs to the current board.
- Set the line under the title before measuring the stage: it changes the height.

## Tools
| Command | What it does |
|---|---|
| `node tools/check.js <id> [folder]` | Fits every screen, levels can be won, old saves carry on, every piece answers a touch |
| `node tools/runs.js <id> [folder]` | The same for a quick game: screens, bots, same seed same run, restart |
| `node tools/try.mjs <folder>/try` | Builds the test page: [[publishing]] |
| `node tools/curve.js <id> <out.png> [last]` | Makes levels as the phone does, prints times and distances, draws the difficulty |
| `node tools/side.js <id> <folder> [levels]` | The same half played level before and after a change |
| `node tools/make-levels.mjs [levels]` | Picks seeds for Liquid sort |
| `node tools/icons.js` | Draws `icon-*.png` from `src/icon.svg` |

`tools/play.js` opens a game in a phone-sized browser without a build: `const { page, shot, close } = await open('knots', { w: 320, h: 630, level: 60 })`. Other options: `state`, `save`, `old`, `sharp`, `browser`. Its few ports are seats: a script waits until one is free. `tools/bundle.mjs` leaves out PixiJS parts that no game uses, puts Three.js in one `shared-*.js` for the 3D games, and must give the same files wherever `node_modules` is.
