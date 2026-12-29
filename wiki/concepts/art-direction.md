---
title: Art direction
created: 2026-12-26
updated: 2026-12-29
type: concept
tags: [art, brand, preference, menu]
sources: [raw/assets/ember-design-sheet.png, raw/transcripts/owner-feedback-2026-12-26.md, raw/transcripts/owner-feedback-2026-12-26-b.md]
confidence: high
---

# Art direction

**Status: decided.** The owner picked design sheet A, "Ember", first for the menu and [[liquid-sort]]. After playing those, the owner asked for it on every game. The owner saw all 15 in screenshots and was happy with them, before playing. How to draw it: [[style-guide]].

The sheet: `raw/assets/ember-design-sheet.png`. In code: `src/theme.ts` for values, `src/components/` for parts.

## Ember
- A quiet, dark plum room. The pieces are the only bright things in it. Amber is for the one main button, picked pieces and praise.
- Nunito 800 and 900, sentence case.
- Raised buttons with a darker foot that sink when pressed. Round corners everywhere.
- Wooden shelves hold things: bottles in the game, matchboxes in the menu.
- The match is the progress bar. Its flame moves along as parts of a level are finished.
- Matchboxes have a cream label with a picture, and a striking strip that shows progress. They slide open when tapped.
- Glass is thin (1.7 units, liquid almost touching it) with two soft highlights. The owner found the first version too thick and too shiny, and the amount of bounce about right.

## What the owner said on the way
- The first live art was too plain. Wants bold pieces, bounce and little interface, a tiny bit busier than a minimal puzzle app. Flat games can stay flat.
- Keep the matchboxes. No sharp corners. Do not copy reference apps.
- Rejected: a mockup too close to a reference app, seven texture sheets, and 3D, flat and character sheets ("all of them are terrible").
- "Less words more design sheets."

## Lessons
- A design sheet shows the parts: colors, lettering, button states, icons, pieces in each state, panels. A finished screen is not a design sheet.
- Three sheets with the same parts and different colors, type and shapes got an answer in one round. Many rough styles did not.
- Measure the screenshots the owner likes (palette, contrast, amount of detail) before drawing. Take the quality, not the parts.
- Polish one picture until it holds up at full size before making variations.

## Holds for every game
- Nothing thinner than about 3 px. At most four tools on screen. Restart, sound and levels go in the options card.

In 3D the same holds: Ball run rolls over giant matchboxes with a lid, striking strips and an open drawer of matches, which the owner asked for. Motion is in [[game-feel-rules]]. Tools are in [[tech-stack]].
