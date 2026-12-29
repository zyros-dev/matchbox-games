---
title: Game feel rules
created: 2026-12-26
updated: 2026-12-29
type: concept
tags: [feel, sound, ui]
sources: [.claude/skills/game-feel/SKILL.md, https://unpkg.com/ios-haptics@3.1.1/README.md]
confidence: medium
---

# Game feel rules


Condensed from the `game-feel` skill for touch puzzles.

- Scale the reaction to the event. Small: tap, pick up. Medium: a pour, a placed piece. Large: a finished piece or a won level.
- Buttons squash on press and spring back past their size.
- Overshoot for things that pop in, ease-out for things that settle.
- Never block input. A tap during an animation finishes it and counts.
- Every effect returns to rest exactly.
- With reduced motion on, the result must still be clear without movement. The same goes for sound off.
- Praise should be short and varied, and mean something: a level won, not every tap.

What to call and when is in [[juice-guide]].

Used in [[liquid-sort]].

## Touch on iPhone
The owner plays on an iPhone and noticed at once that taps gave no feedback.
- Websites can't vibrate an iPhone. Flipping a real switch gives a small tick, so `hapticSwitch` in `src/feel/haptics.ts` lays an unseen one over each control. The owner felt it on their iPhone on 26 December 2026. Use it on every game's controls and pieces. It ticks once, as the finger lifts, and only for real taps.
- Never put it on something that scrolls: a switch may hold on to the touch.
- Do not rely on `:active` for presses. Safari can skip it on quick taps. Use `animatePresses`.
