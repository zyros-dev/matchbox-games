---
title: Tech stack
created: 2026-12-26
updated: 2026-12-26
type: concept
tags: [kit, testing, decision]
sources: [raw/transcripts/owner-feedback-2026-12-26.md, raw/transcripts/owner-feedback-2026-12-26-b.md]
---

# Tech stack

Moving from hand-written HTML to TypeScript with PixiJS (2D WebGL drawing). Agreed as a direction on 26 December 2026. The menu and [[liquid-sort]] have moved. The other games stay on [[kit]] until their turn.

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

## How it is laid out
- `src/theme.ts` holds every color and motion value. The build turns the colors into CSS variables.
- `src/components/` holds shared parts. `src/menu/` is the menu. `src/games/<id>/` is a game: `rules.ts`, `save.ts`, `layout.ts`, `stage.ts` (PixiJS) and `main.ts` (page and input).
- `npm run build` writes `assets/`. Commit it. `npm run check` runs types, ESLint, Prettier, tests and compares the build.

## Lessons
- PixiJS draws the pieces on a see-through canvas. Buttons and invisible touch targets over the bottles are normal HTML, so screen readers and tests can use them.
- Draw glass and glows once onto a canvas with Path2D and reuse them as sprites. Only the liquid is redrawn each frame.
- Update the save before the animation starts. Animations only show what has already happened, so quick tapping and closing the app can't break a level.
- Stop the ticker when nothing moves, to save battery.
- PixiJS adds about 570 KB before compression. Share one bundle once a third game uses it.
- `tools/build.mjs` leaves out the PixiJS parts no game uses, which cut Liquid sort from 169 to 128 KB. Code splitting made it larger.
