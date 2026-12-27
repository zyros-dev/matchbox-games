---
title: New game ideas
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [game, decision, preference]
sources: []
---

# New game ideas

Talked through with the owner on 26 December 2026. The games the owner likes are built and live. The ones suggested by Claude are not started.

## What the owner said

- The first rule, no quick reflexes, is lifted. Fast games are the category that is missing.
- The app is for a few idle minutes, in the car or instead of scrolling.
- Fast games need few mechanics. The depth comes from getting good.
- A fast game is a run, like a roguelike, not a list of levels. New things may appear the deeper a run goes.
- No easy, medium and hard. Everyone plays the same game, so that scores can be compared.
- Build many at once, rough but playable. The owner plays them all and says what stays.
- Take the idea of a game, never its look or its levels.

## Fast games the owner likes

| Game | How it plays | Our version (suggested) |
|---|---|---|
| Tower | A block slides in, a tap drops it. What hangs over is cut off, so the next one is smaller | Stacked matchboxes. Perfect drops in a row grow the box back a little |
| Ball run | Seen from behind, a ball rolls down a three-lane track in the sky, avoids blocks and gets faster. Boosters speed it up | An ember on a track of matchsticks. Boosters give more points but more speed |
| Bouncing ball | A ball bounces down a round tower through gaps in the floors. Some parts have spikes | An ember. Falling through several floors at once smashes the next one |
| Snake | The classic | Not worked out |
| Piano tiles | Tap the dark tiles as they scroll down | Old classical tunes, free to use. Test the sound delay on phones first |
| Fruit merge | Drop fruit, two of a kind merge into a larger one | Hard to balance: a computer player runs many games first, then the owner judges the feel |

## Puzzles the owner likes

| Game | How it plays | Notes |
|---|---|---|
| Arrows | Tap an arrow and it flies out, unless another one blocks it | Must be large enough to tap without zooming. Tap anywhere along the arrow. Harder by being more tangled, not smaller |
| Maze paint | A ball rolls until it hits a wall and paints every square | One swipe a move |
| Block fill | One line from one fixed start covers every square. Some squares are missing | A burning fuse |
| Multicolor fill | Fill the whole grid with lines of several colors | |
| Color connect | Join the dots of the same color | Close to multicolor fill |
| Nonograms | Numbers beside a grid say which squares to fill | |

## Suggested by Claude, not picked by the owner

- Classics: Hopper (cross roads and rivers a tap at a time), Jumper (bounce up platforms), Flappy (one tap), Knife throw (matches into a spinning log), Zigzag (tap to turn on a narrow path), Brick breaker (one aimed shot, a stream of balls).
- Games that ads promise and never deliver: Pull the pin, Crowd runner (gates that add or multiply), Hole (swallow things and grow), Survivors (you only move, it attacks by itself, an upgrade at each level, runs of about five minutes).
- The owner once tapped an ad for a game like Vampire Survivors and got an idle game instead.
- Possible line for a store page: the games from the ads, but real, and with no ads.
- Claude's favorites: Survivors, Pull the pin, Hopper, Knife throw. Survivors is the largest job.

## How they could be built (suggested)

- What all fast games share: best score, restart in under a second, and a daily run that is the same for everyone and needs no server.
- Test the batch on a private page, so that players never see unfinished games.
- Three.js for the games in 3D: Ball run and Bouncing ball, perhaps Tower. No Unity or Godot.
- A small physics library, probably Matter.js, for Fruit merge.

## What the owner said about the first versions

All eleven are live since 27 December 2026.

- The quick games do not go at the top of the menu.
- Ball run: steer freely with the finger, not in three slots. The first ball looked rough. Judge 3D at three times sharpness, close up.
- Runs started too slowly. Quick games must be brisk from the first second: the starting speeds went up by about half.
- Fruit merge sits with the puzzles. The first crate was too big: average runs lasted over five minutes.
- Arrow keys on a computer. `Pad` turns keys into `swipe`, `glide`, `lane` and `drop`; a game only says which it wants.
- Ember drop: fragile floors, spikes and hiding spikes almost from the start. Three floors in one fall ignite the ball, and the tower is built from runs of gaps so that this happens often: every 7 seconds for an average player. Points of a fall are held until banked and lost on a second bounce on the same floor.
- Tower is good, keep it as it is.
- Quick games start hard and show every special thing in the first half minute. In Ball run the speed strips are the whole climb and cannot be missed. Nothing may be there that needs no reaction.
- One line: the sliding feels good, but square boards are dull. Boards are now figures, rooms with doors, corridors and grown shapes.
- Games steered by dragging set `steers: true` and get a Sensitivity slider in the menu. `Run` scales the drag and the arrow keys, the game does nothing. Saved per game as `pull`.
- Ember drop: about five floors must be visible below the ball, on wide screens too. Multiplier tiles carry a floating sign so they are seen from above.
- Endless towers and tracks are built from patterns: groups of 4 to 10 pieces that belong together and are recognised at a glance, not piece by piece. In Ember drop they are in `stairs.ts` and `lines.ts`; `deal.ts` picks and joins them.
- A multiplier that multiplies a pot again and again explodes. Ignition multiplies the present fall only, the x2 coin the whole pot.
- Ball run is a downhill chain of tilted matchboxes. No box on narrow or steep ones, holes well inside, rails on the first three.
- A feeling of speed needs three things: a surge of about a second that can be felt, a burst of the field of view, and a view that settles wider than before. A burst that returns to the old view reads as speed lost. A change without a burst reads as nothing.
- Landings need weight: `bounce.ts` hops and squashes the ball and dips the camera. It is drawing only, the rules do not know it.
- Nobody should hold a mouse button to steer. Games with `steers` lock the mouse on one click and follow it until the run ends or Esc pauses. Games that aim use `hover` and drop on a click. Both live in `pad.ts`.
- Ember hop: the score is height only. Multipliers inflate a score and mean nothing if everybody must hit them. No platform lasts forever, power-ups bring the variety, and the bounce has to show in every part. A first power-up far from the path kills beginners.

## Open questions

- Which of the suggested games does the owner want? They may add more.

Related: [[matchbox]], [[good-puzzles]], [[building-a-game]].
