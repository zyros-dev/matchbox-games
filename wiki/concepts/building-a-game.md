---
title: Building a game
created: 2026-12-26
updated: 2026-12-29
type: concept
tags: [kit, testing, game]
sources: [src/components/frame.ts, tools/check.js]
confidence: high
---

# Building a game

The playbook for making a new puzzle, or moving an old one. For a game that is one run, read [[building-a-quick-game]] instead. Read [[style-guide]] and [[juice-guide]] with it.

## Where things go
```
src/theme.ts            every color, spring and time
src/lib/                small tools: util, rng, spring
src/levels/             fixed levels, and levels made on the phone: [[generated-levels]]
src/feel/               how things react: feel, motion, sound, sparks, touch, drag
src/components/         shared parts: frame, button, piece, icons, matchbox, label (drawing the menu icons), match progress
src/pixi/               drawing helpers for games that use PixiJS (only Liquid sort)
src/three/              the 3D stage, for Ball run and Ember drop
src/pages/menu/         the menu
src/games/<id>/         one folder for each game
  info.ts                 name, color and menu icon. The icon is a function, so the game itself does not load it
  play.ts                 one level being played: moves, undo, saved state, hints. No page. Knots, Bookshelf, Arrows and Color connect
  rules.ts                what is allowed and what wins. Pure functions, no page
  levels.ts               the fixed first levels. Games since December 27 have none
  generate.ts, worker.ts  how the later ones are made on the phone, and the worker that does it
  solver.ts               if it needs one, for hints and tests
  save.ts                 read(unknown): a checked position or null
  art.ts                  the drawings, as SVG strings
  main.ts                 page and input. The only file that touches the document
  <id>.css                its styles
games/<id>.html         the page, written by the build from info.ts
test/<id>.test.ts       rules, levels and saves
```
Split a file when it passes about 400 lines. Import with the `.ts` ending. A part that two games need moves to `src/components/`.

## How to draw
SVG and HTML, or a plain 2D canvas for things like light and ropes. No PixiJS: it adds about 100 KB to a game, and the owner plays on a phone network. An Ember game should be under 60 KB.

## The frame
`Frame.open(game)` makes the page: progress, title, tools, options, level list, rule cards, win and lose cards, saves. A game fills `frame.stage`. Its types are in `src/components/frame.ts`, and [[code-notes]] has what they don't say. A complete example:

```ts
import { Frame, type Rules } from '../../components/frame.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive } from '../../feel/motion.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { onTap } from '../../feel/touch.ts';
import { at } from '../../lib/util.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { LEVELS } from './levels.ts';
import { read, type State } from './save.ts';
import './sample.css';

function sample(frame: () => Frame): Rules {
  let lamps: State['lamps'] = [];
  let past: State['past'] = [];
  let listening = false;

  const pieces = (): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>('.lamp')];
  const lit = (): number => lamps.filter(Boolean).length;

  const show = (): void => {
    pieces().forEach((e, i) => {
      e.classList.toggle('lit', at(lamps, i));
    });
    frame().tool('undo').disabled = !past.length;
    frame().progress(lit() / lamps.length);
  };

  const tap = (i: number): void => {
    if (frame().over) return;
    const e = at(pieces(), i);
    if (at(lamps, i)) {
      feel.refuse(e);
      frame().say('That lamp is already lit.');
      return;
    }
    past.push(lamps);
    lamps = lamps.map((on, k) => on || k === i);
    frame().save({ lamps, past });
    show();
    feel.finish(e, lit() - 1, frame().sparks, EMBERS);
    if (lit() === lamps.length) frame().win(`${past.length} taps`);
  };

  return {
    info,
    levels: new FixedLevels(LEVELS),
    lessons: [{ id: 'basics', title: 'Lamps', text: 'Tap every lamp to light it.', from: 1 }],
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: () => {
        lamps = past.pop() ?? lamps;
        frame().save({ lamps, past });
        show();
      } },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: () => {
        const next = pieces()[lamps.indexOf(false)];
        if (next) feel.pick(next);
      } },
    ],
    start: (level, saved) => {
      ({ lamps, past } = read(saved, level) ?? { lamps: Array.from({ length: level + 2 }, () => false), past: [] });
      const { stage } = frame();
      stage.innerHTML = `<div class="lamps">${lamps
        .map((_, i) => piece({ look: 'lamp', label: `Lamp ${i + 1}`, data: { i } }))
        .join('')}</div>`;
      if (!listening) {
        onTap(stage, '.lamp', (e) => {
          tap(Number(e.dataset['i']));
        });
        listening = true;
      }
      show();
      arrive(pieces());
    },
    resize: () => undefined,
    solve: () => {
      while (lit() < lamps.length) tap(lamps.indexOf(false));
    },
  };
}

void Frame.open(sample);
```
```ts
import { isRecord } from '../../lib/util.ts';
export interface State {
  lamps: boolean[];
  past: boolean[][];
}
export function read(v: unknown, level: number): State | null {
  if (!isRecord(v)) return null;
  const { lamps, past } = v;
  const row = (r: unknown): r is boolean[] => Array.isArray(r) && r.length === level + 2 && r.every((x) => typeof x === 'boolean');
  return row(lamps) && Array.isArray(past) && past.every(row) ? { lamps, past } : null;
}
```

- `start` begins with an empty sub line. Call `frame().sub()` before you measure the stage, because the line changes its height.
- `frame()` works from the first `start` on. Do not call it while the game object is being made.
- A tapped piece is `piece()` with `onTap`. For a drawing with many parts, lay `piece()` buttons without art over one SVG.
- A dragged piece is `piece({ look: 'dragged' })` with `Drag` from `src/feel/drag.ts`. A short touch without movement must work as a tap.
- Rebuild the stage in `start`. After a move, change what changed, so pieces can travel.
- `lessons`: the basics from level 1, then one for each new rule at the level that brings it, with a small drawing. A player sees each card once.

## On a computer
People also play with a mouse. The owner found Nonogram broken there, though every click worked: nothing on screen said so.
- Show what is under the pointer: outline the piece and light up what belongs to it.
- Pointer cursor over what can be clicked. Right click for the second action, if there is one, and stop the browser's own menu.
- Say "click", not "tap": `hasMouse()` in `src/lib/util.ts`.
- The unseen switch for iPhone ticks is not needed with a mouse. Hide it with `@media (hover: hover) and (pointer: fine)` where it covers a board.
- Test at 1200 x 760 with a browser that has no touch.

## Lessons from moving 15 games
- Class names of the shared parts are taken: `card`, `tick`, `lesson`, `word`, `shelf`, `row`, `btn`, `main`, `levels`. Put a game's styles under its own class.
- Cancel pending timers in `start`, or the last level's animation lands on the next one.
- A move with several beats goes through a queue. A new tap runs the rest at once. Dropping it can lose a win.
- Put animations on an inner element or an inner `<g>`, apart from the one that places the piece.
- A drawing covered by a `piece()` never gets the touch itself. Work out what was hit from the coordinates.
- Dragging: carry the piece a little above its landing cells, or the finger and the piece hide them. Keep the bottom row reachable.
- Test drags with real touch events (CDP `Input.dispatchTouchEvent`).
- Canvas games can use `feel` through unseen `piece()` buttons.
- Replacing the `innerHTML` of a piece also removes its switch. Add `hapticSwitch()` again. `tools/check.js` reports a silent piece.
- Text selection, the long-press menu and the tick are handled in the shared frame and `src/feel/haptics.ts`. Never write code for one kind of phone in a game.
- `check.js` measures buttons only. For a board that is dragged on, look at the cell size on 320x418 yourself.

## Rules for a move from the old version
- Levels, order and rules stay exactly the same. Players are half way through them. The save key, `state` format and `rng` stay the same too: see [[saves]].
- Ideas for better levels or deeper rules go in the report, not in the code.
- At most two special rules on a level (owner).

## Checks
1. `npx tsc && npx eslint src/games/<id> test/<id>.test.ts && npx prettier --check src/games/<id> test/<id>.test.ts && node --test test/<id>.test.ts`
2. `node tools/check.js <id> <outdir>`: fits six screens, every level can be won, positions from old saves carry on, every kind of piece answers taps and drags (`tools/touch.js`). It bundles in memory. Do not run `npm run build` or commit `assets/` and `sw.js` on a game branch: they are built once when branches are joined.
3. `node tools/side.js <id> <outdir>`: the same position before and after. The pieces must be in the same places.
4. Play with real taps through `tools/play.js`: an early, a middle and a late level, without `solve()`. Try wrong moves, undo, hint, restart, reload and turning the phone. Look at the screenshots.

The machine is shared. `play.js` waits for a free seat, so close every browser. Keep each script under a minute.
