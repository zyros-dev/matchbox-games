---
title: The kit
created: 2026-12-26
updated: 2026-12-26
type: entity
tags: [kit, ui, lesson]
sources: [kit.js, tools/BRIEF.md]
---

# The kit


`kit.js` and `kit.css` are the frame every game shares except [[liquid-sort]]: top bar, level picker, help, tools, win and lose cards, saving, sound. A change here reaches 15 games at once, so it is the place for shared [[game-feel-rules]].

- The menu opens each game in a full-screen iframe and picks it from the address hash.
- Games must fit any stage size without scrolling. `tools/check.js` wins every level and checks sizes.

## Lessons
- Cancel the win-card timer when the level changes, or the card appears over the next level.
- Ignore resize events under 50 px. The stage shrinks to nothing while a game closes, and games crash measuring it.
- Saving rules are in [[saves]].
