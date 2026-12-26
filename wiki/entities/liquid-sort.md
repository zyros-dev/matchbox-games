---
title: Liquid sort
created: 2026-12-26
updated: 2026-12-26
type: entity
tags: [game, feel]
sources: [raw/transcripts/owner-feedback-2026-12-26.md]
---

# Liquid sort


The first game, and always first in the menu. Endless levels made from a seed and checked by a solver. It has its own interface and does not use [[kit]].

The first game in TypeScript ([[tech-stack]]) and in the Ember look ([[art-direction]]). The owner judges it before the rest follow.

## Rules added
Hidden layers: from level 8 on every fourth level, from level 20 on every second. The numbers are in `hiddenOn` in `src/games/liquid/rules.ts`. Optional save fields `hid` and `quiet` were added; sound is now on by default.

Levels are pinned by a test: a level number must always give the same board.

## Ideas for depth
Magic Sort hides lower layers until they are uncovered. Its later levels use taller bottles. New rules should arrive one at a time, as in [[flow-and-difficulty]].

## Feedback, 26 December 2026
The owner: mechanics are not deep or creative enough. More colors is not a new puzzle. Proposed, not approved yet: chapters of about ten levels that each add a rule (odd sizes, locked corks, labeled bottles, mixing, ice, one-way bottles), and choosing levels that can't be beaten by pouring without thinking.
