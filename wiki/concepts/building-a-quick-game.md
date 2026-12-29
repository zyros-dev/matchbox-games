---
title: Building a quick game
created: 2026-12-29
updated: 2026-12-29
type: concept
tags: [game, feel, difficulty, testing, preference, lesson]
sources: [raw/transcripts/owner-feedback-2026-12-28.md, src/components/run.ts, src/components/pad.ts, tools/runs.js]
confidence: high
---

# Building a quick game

What the owner wants from a game that is one run, and the shared code for it. The games are in [[quick-games]]. Puzzles are built differently: [[building-a-game]].

## What the owner wants
- **Fast and hard at once.** No slow start. Every special thing shows up within about 30 seconds.
- **Nothing pointless.** A stretch that needs no reaction has to go.
- **The boosters are the difficulty climb** and cannot be avoided, where a game has them (Ball run). In a game with a score that is a height they are optional.
- **Patterns, not scatter.** Build from groups of 4 to 10 pieces that are recognised at a glance: a staircase, a zigzag, two ways where the risky one pays more. Never the same group twice in a row.
- **Honest scores.** A multiplier that everybody hits only inflates the number.
- **Nothing lasts forever.** Standing still must end a run.
- **Fair.** No obstacle where it can hardly be avoided. Seeing far ahead matters more than being slow.
- **Bounce in every part**, not only in the hero.
- No easy, medium and hard. One mode, so that scores can be compared.
- Take the idea of a known game, never its look, name or levels.

## The frame
`Run.open(make)` in `src/components/run.ts` draws score, best, rules, options, end card and today's run, and saves (see [[saves]]). A game gives:

| Part | Rule |
|---|---|
| `begin(random, kept)` | Resets everything. Can come in the middle of a run |
| `step(dt)` | Always 1/120 s. All rules, no page |
| `draw(dt)` | Once a frame. Effects only |
| `resize(room)` | The world keeps its own units, the drawing scales. A run may not be easier on a large screen |
| `touch` | See below |
| `bot(skill)` | 0 careless, 0.5 like a person, 1 very good. Its own dice, never the game's |

- `info.ts` has `kind: 'run'`. `firstTouchPlays` lets the first touch start and play at once.
- All chance comes from `random`: the same seed and play give the same run. Decoration may use `Math.random`.
- `run().best` is the score to beat, for a line at the player's best.
- Draw on a 2D canvas (`Board` in `board.ts`) where that is enough. Three.js through `Stage3D` in `src/three/scene.ts`: Ball run and Ember drop share its large file.
- Usual files: `rules.ts` (the world), `course.ts` and `groups.ts` (what comes next), `view.ts`, `bot.ts`, `main.ts` (thin).

## Input
`Pad` in `src/components/pad.ts` handles fingers, mouse and keys. A game only says what it wants:

| Name | From |
|---|---|
| `down`, `move`, `up` | Finger, or mouse with the button held |
| `swipe` | Swipe or arrow keys |
| `glide` | Left and right arrow, held |
| `lane` | D F J K or arrows |
| `drop` | Space or down arrow |
| `hover` | Mouse without the button, for aiming |

- `steers: true` for games steered by dragging. It adds the Sensitivity slider (`pull`, half to double, for drags and arrow keys). On a computer one click locks the mouse, after that it steers freely. Esc pauses and gives it back, and so does the end of a run. Use the `by` of `move`, not the position.
- Games that aim, such as Fruit merge, use `hover` and drop on a click. The pointer stays visible.
- Nobody should have to hold a button to steer (owner).
- `hasMouse()` in `src/lib/util.ts` picks the words: "Click" or "Tap".

## A feeling of speed
Speed that is only a number is not felt. The owner called a version tame that was faster than the one before. It takes all of these:
1. a surge of about a second, not a jump to the new speed
2. a burst of the field of view
3. a view that settles **wider than before**. If it returns to the old view, the player reads it as speed lost
4. streaks, flame and trail that grow with the speed and stay

Seeing further makes higher speeds playable. In Ball run the fog hid the track long before it ended.

## Bounce
- Landings: squash, a smaller second hop, the thing underneath dips and springs back, sparks, a thud, `buzz`, the camera gives a little.
- Keep it in the drawing (`bounce.ts` in Ball run, `reactions.ts` in Ember hop). The rules do not know it, so it never changes steering or fairness.
- Bigger jumps give bigger reactions.

## Power-ups and special things
- One color and outline each, readable at a glance. Show what is active on the hero, with a warning before it ends, not as text.
- One at a time. Fairness has to hold in the moment one ends.
- Place the first ones close to the easy way: set wide of it, they killed beginners.
- Things that move look different from things that stand (owner).

## Proving it is fair
- Tests over many seeds and at every speed: each needed place can be reached by a finger with limited speed (8 units a second in Ball run, 5 on tilts) and 0.2 to 0.3 s of reaction.
- Measure clear distances with what is drawn, frames and edges included, not only with what the rules use.
- A run without steering ends in seconds.
- `node tools/runs.js <id> [folder]`: six screens, bots, same seed same run, restart, errors. Aim for skill 0 in a few seconds, 0.5 at 30 to 60 s, 1 for minutes.
- Bots get better when obstacles spread out at high speed, people do not. Trust the owner's play over the bot.
- Judge 3D close up at three times sharpness. The first ball looked fine small and rough on a phone.
- Take a row of pictures 60 ms apart through a landing or a boost, and look at them.

Related: [[juice-guide]], [[flow-and-difficulty]].
