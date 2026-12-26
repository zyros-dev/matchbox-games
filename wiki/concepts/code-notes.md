---
title: Code notes
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [saves, levels, decision, lesson]
sources: [src/feel/haptics.ts, src/feel/touch.ts, src/components/frame.ts, tools/play.js]
---

# Code notes

There are no comments in the code (owner, 26 December 2026): they fill the context of whoever reads it. Good names and small functions say what code does, tests guard what must hold, and what neither can say is here. `npm run check` refuses comments. Only `prettier-ignore` and lint directives are allowed.

## Never change
- Save keys and fields: [[saves]]. Lesson ids are saved too.
- The fixed levels and their order, in every `levels.json`. Players are part way through them, and saved positions refer to them.
- `rng(seed)` in `src/lib/rng.ts`, and the seeds in `src/games/liquid/seeds.json`. Every level comes from them.
- The order of the liquid colors in `src/theme.ts`: it is part of the save format. Restyling is fine.

## How the fixed levels are written
Each game keeps them in `levels.json`. `levels.ts` says what one level holds with the parsers of `src/engine/read.ts`, and `levelsFrom` checks every level when the game loads.

| Game | What the fields hold |
|---|---|
| Ant colony | `digs` allowed, `rows`. `N` nest, `o` food, `#` stone, `~` clay (2 digs), `r` red ant, `+` honeydew, `s` soldier ants, `.` soil |
| Bookshelf | `swaps` allowed, `fewest` needed, `shelves` of `rules` and `books`. A book is color, height 1 to 5, number (0 is none), `*` if chained |
| Dungeon | `map`, `items`, `turns` of torchlight, `best`: the fewest turns that clear the room |
| Island builder | `map`, `tiles` in order, `target`, `best` score found, a `solution` (cells in base 36) |
| Knots | `c` holes on a 100 x 120 board, `r` ropes [hole, hole, longest reach], `f` ends on iron plates, `m` fewest moves, `s` a solution [end, hole]. Rope i has ends 2i and 2i+1 |
| Letter garden | `letters`, `words` as word + row + column + direction (`a` across, `d` down), `extra` accepted words |
| Light beam | `mirrors` to turn, `difficulty`, `rows`, `bolted` pairs that turn together |
| Number merge | `marbles`, `stamps`, `wanted` numbers, `difficulty` as log2(1/p) for random legal play |
| Parking jam | `rows`, `gates` (side + row or column), `par`. `.` empty, `#` tree, `X Y Z` taxis, `a` to `p` other vehicles |
| Suitcase | `rows` of the case (`.` lining, `#` pocket), `hinge` column, things as id, start turn, solution turn and place. Trip names are in `trips.json` |
| Terrarium | Width, board with rooted things, a full solution, difficulty. One letter per space: `.` empty, `#` stone, `L` lamp, `W` dish, or a plant. The shelf is what the solution adds |
| Train yard | `entry` lane, `rows` of lanes, `stations` color by lane, `train` (front first), `loose` if the order can change. A cell is a direction (`<`, up, `>`) or a switch: kind, start direction, other direction. Kinds: `h` stays, `f` flips after each carriage, `H F` bolted, `k j` joined to the next one in the row |
| Word ladder | `first` and `target` words, then `nests`: words that are blocked |

## Phones
- An iPhone browser can't vibrate, but a real switch ticks when it flips. An unseen one lies over every control. A tap flips it when the finger lifts. In a drag Safari flips it when the finger crosses its middle, so `buzz` moves the switch to the other side of the finger. Safari follows a finger only after 200 ms.
- An iPhone can't tick once the finger has left, so a drop ticks when the finger slows down over a landing place. Android vibrates at the drop.
- Setting `checked` by script makes Safari forget the drag. A redrawn piece keeps its switch in the page until the finger has left.
- The switch sends its own click after every touch. `isKeyPress` tells it from a keyboard or a screen reader, otherwise a touch counts twice.
- A switch blocks scrolling. `swipe` in `src/feel/touch.ts` lets a list scroll from it.
- Safari often skips `:active` on a quick tap, so presses add the class `pressed`.
- iPhones blur a strip below the status bar: the menu title starts under it.
- Brave on iPhone calls itself Safari. Pages opened inside other apps can't be trusted to add a full-screen icon.

## Order of things
- A game must not draw before its first `start`. An option's `change` is called once before that.
- Save first, animate after. A slow answer must check that it still belongs to the current board.
- Set the line under the title before measuring the stage: it changes the height.

## Tools
| Command | What it does |
|---|---|
| `node tools/check.js <id> [folder]` | Fits every screen, levels can be won, old saves carry on, every piece answers a touch |
| `node tools/curve.js <id> <out.png> [last]` | Makes levels as the phone does, prints times and distances, draws the difficulty |
| `node tools/side.js <id> <folder> [levels]` | The same half played level before and after a change |
| `node tools/make-levels.mjs [levels]` | Picks seeds for Liquid sort |
| `node tools/icons.js` | Draws `icon-*.png` from `src/icon.svg` |

`tools/play.js` opens a game in a phone-sized browser without a build: `const { page, shot, close } = await open('knots', { w: 320, h: 630, level: 60 })`. Other options: `state`, `save`, `old`, `sharp`, `browser`. Its few ports are seats: a script waits until one is free. `tools/bundle.mjs` leaves out PixiJS parts that no game uses.
