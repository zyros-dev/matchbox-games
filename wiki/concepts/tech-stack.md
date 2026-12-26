---
title: Tech stack
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [kit, testing, decision]
sources: [raw/transcripts/owner-feedback-2026-12-26.md, raw/transcripts/owner-feedback-2026-12-26-b.md]
---

# Tech stack

Moving from hand-written HTML to TypeScript with PixiJS (2D WebGL drawing). Agreed as a direction on 26 December 2026. [[liquid-sort]] goes first. The other games stay on [[kit]] until their turn.

## Rules
- TypeScript `strict`, plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noFallthroughCasesInSwitch`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`.
- typescript-eslint `strictTypeChecked` and `stylisticTypeChecked`. No warnings allowed. No `any`, no `!`, no unexplained disable comments.
- Game rules are pure functions in their own file with no drawing, so tests can run them without a browser.
- Anything read from storage is `unknown` until checked. See [[saves]].
- The site is served from `main`, so built files are committed. The checks rebuild them and fail if they differ.

## Shared components
Requested by the owner. Shared parts live in `src/components/`, one per file, and games use them instead of drawing their own: button, top bar, level picker, options sheet, win screen, matchbox, particles, bottle, tile. Colors, sizes, springs and sounds come from one theme file, so a style change happens in one place. A part used by two games moves into the folder.

## For subagents
Read [[art-direction]], [[game-feel-rules]] and [[good-puzzles]] before touching a game. Report lessons so they can be added here.
