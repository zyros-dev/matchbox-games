---
title: Juice guide
created: 2026-12-26
updated: 2027-01-02
type: concept
tags: [feel, sound, ui, preference]
sources: [src/feel/, raw/transcripts/owner-feedback-2026-12-26.md, raw/transcripts/owner-feedback-2026-12-26-b.md]
confidence: high
---

# Juice guide

Why and how a game reacts to the player. Quick games need more of it: [[building-a-quick-game]]. In code: `src/feel/`. Background reading: [[game-feel-rules]].

## Why
- The owner asked for it by name: tactile buttons, bounce, congratulations. The old games were fair puzzles that felt dead.
- A reaction is an answer. It says the touch arrived, whether it was allowed, and whether it helped. Without one, players tap twice and trust the game less.
- A puzzle has long quiet stretches of thinking. Small rewards on the way keep a player in the flow, and a big one at the end makes them want the next level.
- Juice carries information. If a movement says nothing, leave it out.

## The ladder
The reaction grows with the event. If everything celebrates, nothing does.

| Event | Movement | Sound and touch | Call |
|---|---|---|---|
| Touch a button | Sinks, springs back | Tick | `button()` does it |
| Pick a piece | Lifts or swells, amber glow | High ping | `feel.pick` |
| Place or move a piece | Glides, squashes on landing | Low thud | `glideFrom`, then `feel.place` |
| Not possible | Shakes sideways | Dull note | `feel.refuse`, and `frame.say` if the reason is not plain |
| A part is finished | Swells, embers, the flame moves on | A chord that rises each time | `feel.finish`, `frame.progress` |
| A clever step (sometimes) | A word over the piece | | `frame.praise` |
| Level won | Matches fly, card springs up | Fanfare | `frame.win` |
| Lost | Card, no drama | Two falling notes | `frame.lose`, only in games that can be lost |

## Rules
- Answer within one frame. Act on the touch, not on the release, for pieces that are only tapped: `onTap`.
- Never make the player wait. Save the new position first, then animate. A tap during an animation counts, and finishes the animation.
- Overshoot once and settle. 250 to 420 ms for most things. Nothing longer than 600 ms except the win.
- Moved pieces travel. A piece that jumps from one place to another loses the player.
- Things that belong together react together: when a car leaves, its neighbors rock a little.
- Dragging: the piece stays under the finger, lifts, and shows where it will land. A wrong drop glides home.
- Everything ends exactly where it began. No drifting.
- `calmMotion()` turns movement off, and the game must still be clear. Sound off must be fine too.
- Idle screens are still. The flame is the only thing that moves by itself.
- Keep rising chord and praise counters across turns, not reset per animation batch. Moving a piece between two containers needs one travel sequence, never simultaneous `leaving`, `entering`, `pick`, and `place`.

## Touch on phones
- iPhone sites can't vibrate. A hidden switch over a control gives one small tick as the finger lifts. The owner felt it and wants it everywhere. `button()` and `piece()` include it.
- One property, on by default: `button()` and `piece()` answer every touch, and `buzz()` and `feel` do the rest. The differences between phones live only in `src/feel/haptics.ts`. A game decides nothing, and `tools/check.js` fails if a piece is silent. The owner asked for this.
- A drag gives one tick at the pick-up and one at the drop (owner). Call `feel.over()` when the piece comes over a place where it can land. Android buzzes at the drop itself. An iPhone ticks there when the finger slows down.
- How the iPhone tick works, from Safari's source (`CheckboxSwitch.cpp`) and the owner's phone:
  - The touch must start on the switch. Make the switch as large as the area that counts as a tap, and let nothing drawn on top take the touch (`pointer-events: none`).
  - A tap ticks when the finger lifts, if the switch is still in the page. A drag does not tick when the finger lifts. The owner tried it.
  - During a drag, after 200 ms, it ticks each time the finger crosses the middle of the switch. `haptics.ts` moves the unseen switch past the finger, so it ticks when we want.
  - The switch sends a click with `detail` 0 after every touch, like a keyboard. Use `isKeyPress(e)` or one touch counts twice.
  - A switch blocks scrolling. In a list that can scroll, call `tickIfItFits(list)`. If tapping there matters, leave a small switch on part of each row, like the portraits in Seating plan.
  - A tick started by code (`label.click()`) no longer works in new versions of iOS.
- Safari skips `:active` on quick taps. `.btn` uses a class for its pressed look instead.

## Sound
Short, quiet, made in code: `src/feel/sound.ts`. Notes from one scale, so they never clash. A game may add one or two sounds of its own from `tone` and `rush`, for its own material: wood, glass, paper, stone.

## Judge it
Record a move as a row of screenshots 60 to 80 ms apart and look: does it lift, travel, land? Then turn the sound off and play a level. If you can't tell from the picture alone what just happened, fix that first.
