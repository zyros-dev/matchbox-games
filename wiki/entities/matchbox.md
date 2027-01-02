---
title: Matchbox puzzles
created: 2026-12-26
updated: 2027-01-02
type: entity
tags: [collection, brand, decision]
sources: [raw/transcripts/owner-feedback-2026-12-26.md]
---

# Matchbox puzzles


A collection of single-player games for phones, also playable on a computer, live at https://zyros-dev.github.io/matchbox-games/. The matchbox idea stays: the owner likes it as a brand. It should look and feel juicier. See [[art-direction]].

## Games in the menu
28 games: 22 puzzles without timers and 6 quick games.
- Sorting and logic: [[liquid-sort]], Bookshelf, Parking jam, Bus go (`busgo`), Knots, Train yard, Light beam, Arrows, Maze paint, One line (`blockfill`), Fruit merge
- Clues and placing: Suitcase, Terrarium, Seating plan, Nonogram, Color connect
- Words and numbers: Word ladder, Letter garden, Number merge
- Strategy: One-room dungeon, Island builder, Ant colony
- [[quick-games]], always last (owner): Tower, Ball run, Ember drop, Ember hop, Snake, Piano tiles

The menu (owner): a star on each box moves the game to a Favorites shelf at the top. No large box for one game: the owner had it removed.

## Cut on 26 December 2026
- Repair bench, Odd one out, Emoji phrases: agreed with the owner.
- Tea shop, Pocket golf, Tiny aquarium: the agent's call. Tea shop was filling gauges, golf was aiming, and the aquarium repeated Terrarium. The last two never went live.
- Night train: the owner's call after playing it. It was mostly reading, and that is not fun.

Saves for cut games stay on players' phones, so a game can come back. The reasons are in [[good-puzzles]].

## The puzzles added on 27 December 2026
- Arrows: tap an arrow and it flies out, unless another blocks it. Harder by being more tangled, never smaller.
- Maze paint: a ball rolls until a wall and paints what it crosses.
- One line: one line covers every square. Square boards were dull (owner), so boards are figures, rooms with doors, corridors and grown shapes.
- Color connect: join dots of the same color and fill the grid.
- Nonogram: numbers say which squares are filled. With a mouse: click fills, right click marks a cross, and the square under the pointer and its numbers light up. The owner did not know how to place anything before that.

## Next
Ideas for more games: [[new-game-ideas]]. Raised earlier and not built: queens, Sokoban, no-guess Minesweeper, Slitherlink, bridges.

## Ideas for deeper rules (from the agents, not approved)
Each has to change how the player thinks, with two special rules on a level at most.

| Game | Ideas |
|---|---|
| Ant colony | Roots a tunnel can't turn in. Two nests whose tunnels may not touch |
| Bookshelf | A tag that fixes the book at one end. Two shelves with the same height pattern |
| Dungeon | Oil tiles that catch fire. A candle monster that gives a turn of light if hit last |
| Island builder | Hold one tile back. A bonus for closing a space with one kind |
| Knots | A post no rope may cross. A rope that must end on top |
| Letter garden | A thorn petal that must start or end a word. A petal that wilts after a few words |
| Light beam | A crystal that needs light from two sides. A shutter that opens while its crystal is lit |
| Number merge | A cracked marble that must be used soon. A tag that wants a color |
| Parking jam | Taxis that leave in order. Cars that only roll forward |
| Seating plan | Two guests who swap at dessert. A host who copies a neighbor's wish |
| Suitcase | A passport that must touch the edge. A fragile thing that needs soft neighbors |
| Terrarium | Frosted glass that halves light. A mirror that turns it |
| Train yard | A bridge each carriage raises or lowers. A turntable to wait on |
| Word ladder | A letter that locks once it is right. A word the ladder must pass through |

## The shape of the code (started 26 December 2026)
- Done for all games: `info.ts` holds name, color and icon. The menu and `games/<id>.html` come from it.
- Done for Knots and Bookshelf: `play.ts` holds the moves, undo, saved state and hints, without any screen code, so tests can play it. `main.ts` draws and listens. Picking up, moving and dropping is `Drag` in `src/feel/drag.ts`.
- Next, once the owner has felt the two on a phone: the same split for the other games that drag (Ant colony, Dungeon, Letter garden, Number merge, Parking jam, Seating plan, Suitcase, Terrarium), then the ones that only tap. Liquid sort last.
- Not planned: one undo class for all. Each undo is three or four lines and the saves differ.
- Tried and dropped on 26 December 2026: cutting the TypeScript from 30,000 lines to 10,000 with one engine for all games. Shared saves came out even. Shared search and rules for three games saved 4%, and made Bookshelf slower. The games have less in common than it looks. Do not start this again without a new idea.
- How to check a rewrite: make the same random taps and drags in the old and the new build, and compare the saved state and the words on screen after each.

## App stores (talked about, not decided)
- Capacitor around the same code, not a rewrite in Swift or Flutter. The website stays.
- The name must change for a store: Matchbox is a Mattel brand. Save keys and the web address stay.
- A backup code for progress comes first, since a store app cannot read the progress in the browser.
- Suggested: no ads, Android first.

## Ideas for other apps (owner, 26 December 2026, not started)
The aim is something to open instead of doom scrolling, without ads. The owner is thinking about:
- an idle game: ten seconds of tapping, then back hours later, with growth that feels exponential and resets
- quick reaction games: these became [[quick-games]] inside Matchbox
- a Tetris trainer, with a better interface than an earlier version
What carries over is in [[mobile-app-playbook]]. Open question: one app or several. Ask before starting any of them.
