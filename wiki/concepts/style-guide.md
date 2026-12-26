---
title: Style guide
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [art, ui]
sources: [raw/assets/ember-design-sheet.png, src/theme.ts]
confidence: high
---

# Style guide

How to draw a game in the Ember look. The reasons are in [[art-direction]]. Movement and sound are in [[juice-guide]].

Look at `raw/assets/ember-design-sheet.png` and open Liquid sort before drawing anything.

## The idea
A dark plum room at night, lit by a match. The room is calm and the pieces glow. If you squint at a screenshot, you should see the puzzle and one amber button.

## Color
Use the variables from `src/theme.ts`. Never write a new background, panel or text color in a game.

| Use | Color |
|---|---|
| Room | `--night`, `--dusk`, `--deep`. The page draws it. A game never paints a full background |
| Boards, panels, trays | `--plum` to `--plum-low`, foot `--plum-edge` |
| Empty cells and slots | `--shadow` at 40 to 60%, so they look sunk into the board |
| Wood: shelves, tables, signs | `--wood`, `--wood-low`, light edge `--wood-light` |
| Paper: labels, tags, notes | `--label`, ink `--glow-ink` |
| Text | `--cream`. Second line `--dim` |
| Amber `--glow` | The hint button, picked pieces, lit things, praise. Nothing else |
| Pieces | `LIQUIDS` in `src/theme.ts`: ten bright colors that are easy to tell apart, each with its own shape |

Colors that carry meaning also need a shape, number or icon, always or through a "Shapes on colors" switch.

## Shape and light
- Round corners on everything: about a quarter of the height of a small piece, 22 px on buttons, 30 px on cards.
- Light comes from above. A piece has a gradient that is a little lighter on top, a thin light edge on top, and a darker foot 4 to 6 px high. That foot is what makes it look touchable.
- Two or three tones for each part. One soft highlight. No photo textures, no outlines round everything, no gray shadows (use `rgb(10 2 14 / 0.45)`).
- Nothing thinner than 3 px at phone size. Few, large details beat many small ones.
- Give each game one place from its own world: a shelf, a table, a jar. Everything stands on or in something.
- Draw things people recognize at 40 px. A car needs windows, lights and wheels. A colored block with a name is not a car.

## Words
- Nunito 800 and 900, sentence case. 13 px at least, 16 px for sentences.
- The picture explains. On screen there is a level title, at most one line under it, and one short message line.
- Plain, short sentences. No emojis, no em dashes, no jokes that explain themselves. Rules cards are one or two sentences.

## Screen
- Frame parts are in `src/components/frame.ts`: do not add bars, headings or panels of your own around the stage.
- At most three tools plus options. Restart, sound, levels and rules are in the options.
- The puzzle takes all the room it can. Center it, and keep 12 px free at the edges.
- Fingers need 44 px. 36 px is the least on a crowded board, 28 px on the very smallest screens.

## Test
Put a screenshot beside one of Liquid sort at the same size. It should look like the same shop made both. Then ask what is plain, what is too small, and what could go.

## Lists that scroll
- First make everything fit: smaller pieces, less empty space. The owner found scrolling the guest list in Seating plan hard, and it hid guests.
- A touch switch blocks scrolling. `swipe(area, selector)` in `src/feel/touch.ts` lets a swipe that starts on one scroll the list.
- Test at 320 x 630. Phones set to larger text are that narrow.
