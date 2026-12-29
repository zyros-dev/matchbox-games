---
title: Tech stack
created: 2026-12-26
updated: 2026-12-29
type: concept
tags: [kit, testing, decision]
sources: [raw/transcripts/owner-feedback-2026-12-26.md, raw/transcripts/owner-feedback-2026-12-26-b.md]
---

# Tech stack

TypeScript everywhere. [[liquid-sort]] draws with PixiJS (2D WebGL). Ball run and Ember drop use Three.js, in one shared file of about 590 KB before compression. The other quick games use a plain 2D canvas, the other puzzles SVG and HTML, because PixiJS adds about 100 KB to each download. The first 15 moved on 26 December 2026.

## Rules
- TypeScript `strict`, plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noFallthroughCasesInSwitch`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`.
- typescript-eslint `strictTypeChecked` and `stylisticTypeChecked`. No warnings allowed. No `any`, no `!`, no unexplained disable comments.
- Game rules are pure functions in their own file with no drawing, so tests can run them without a browser.
- Anything read from storage is `unknown` until checked. See [[saves]].
- The site is served from `main`, so built files are committed. The checks rebuild them and fail if they differ.

## Layout and shared parts
The owner wants a tidy repo with shared components and one shared way to make things tactile. The folders and an example are in [[building-a-game]]. Colors and times live in `src/theme.ts`, reactions in `src/feel/`, page parts in `src/components/`. A style change should happen in one place.

`npm run build` writes `assets/`. Commit it. `npm run check` runs types, ESLint, Prettier, tests and compares the build.

## Lessons
- PixiJS draws the pieces on a see-through canvas. Buttons and invisible touch targets over the bottles are normal HTML, so screen readers and tests can use them.
- Draw glass and glows once onto a canvas with Path2D and reuse them as sprites. Only the liquid is redrawn each frame.
- Update the save before the animation starts. Animations only show what has already happened, so quick tapping and closing the app can't break a level.
- Stop the ticker when nothing moves, to save battery.
- `tools/build.mjs` leaves out the PixiJS parts no game uses, which cut Liquid sort from 169 to 128 KB. Code splitting made it larger.
