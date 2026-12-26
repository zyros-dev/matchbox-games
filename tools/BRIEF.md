# Making one game for the arcade

A set of calm, single-player phone puzzle games. No reflexes, no time pressure, no multiplayer. Each game is ONE file: `games/<id>.html`. Touch no other game and do not edit kit.js, kit.css or tools/. If the kit has a bug, report it.

## Two guides to read before designing or writing

- `frontend-design skill` for the visual design. Do its two passes: a short plan (4-6 named colors, type, layout, the one memorable thing), then criticise that plan as generic or not and revise, then build. There is no client to ask; decide yourself. Pick your own display typeface from Google Fonts to suit your game's world (set --font); Fredoka in the skeleton is only a placeholder. Avoid every default look it lists.
- `https://tropes.fyi/tropes-md` for every word a player reads: help, messages, hints, win text, stories, clues, guests, customers. Before finishing, reread all your text against it. In particular no em dashes, no "not X, it's Y", no strings of clipped fragments, no quotable one-liners, no "quietly". Write plainly and specifically. Use sentence case.
  Both are style advice. This brief's rules win where they differ.

## Skeleton

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Knots</title>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&display=swap" />
    <link rel="stylesheet" href="../kit.css" />
    <style>
      :root {
        --bg: ..;
        --panel: ..;
        --ink: ..;
        --accent: ..;
        --accent-ink: ..;
      } /* own look */
    </style>
  </head>
  <body>
    <script src="../kit.js"></script>
    <script>
      {
        Kit.init({
          id: 'knots',
          title: 'Knots',
          levels: 40,
          how: ['One or two short sentences.'],
          tools: [
            { id: 'undo', label: 'Undo', on() {} },
            { id: 'restart', label: 'Restart', on() {} },
            { id: 'hint', label: 'Hint', on() {} },
          ], // at most 4; built-in icons: undo restart hint check rotate clear; else icon:'<path .../>' 24x24 stroke
          start(level, state) {}, // draw into Kit.stage. state = what you last passed to Kit.save, or null. Same level => same puzzle, always (use Kit.rng(level)).
          resize() {}, // stage changed size (rotation, browser bars): refit, never lose the game in progress
          solve() {}, // plays the CURRENT level to a win through the same functions a tap calls, using a real solution. May be async. For tests.
        });
      }
    </script>
  </body>
</html>
```

Kit: `Kit.stage` (element to fill), `Kit.win(text)`, `Kit.lose(text)`, `Kit.say(short message)`, `Kit.stat('4 moves')` under the level title, `Kit.save(jsonState)` after each move, `Kit.level`, `Kit.over`, `Kit.tool('undo').disabled=true`, `Kit.beep(freq,seconds,delay)` (respects the sound switch), `Kit.rng(seed)` -> f(), f.int(n), f.pick(a), f.shuffle(a), `Kit.esc`. The kit already draws home, level picker, help, sound, win card and lose card.

## Requirements

- At least 30 levels, 40+ if generated. Difficulty rises slowly: levels 1-3 teach by being nearly trivial, one new idea at a time, no jumps, last levels truly hard. Put the ramp in a visible function or table and measure it (solution length, branching...), don't guess.
- Every level is winnable: built from a solution, or proved by a solver. Generated levels start in under 0.6 s on a phone; heavy ones are precomputed into the file.
- Undo where a move can be regretted, restart, and a hint that truly helps from the current position (unless it makes no sense for the game).
- Fits with no page scroll from 280x653 and 320x418 to 852x340 sideways and 1200x760. The stage can be as small as 300x290: measure Kit.stage and lay out from that. Touch targets 44px where possible, never below 28px. Text 13px or more.
- Taps and drags use pointer events, with touch-action:none on dragged things and pointer capture. Never need hover, right click or a keyboard. Don't rely on color alone.
- No alert/confirm/prompt, no network except the font, no external libraries or images. Draw with SVG, canvas or CSS. All text from data is escaped.
- Looks like a finished product: its own world and palette (flat bold fields of color, one light direction, a little depth and shading, recognisable drawn objects, small satisfying animations). Not generic boxes on dark blue. No purple gradients, no emoji as icons. Animations off under prefers-reduced-motion, input never blocked for long.
- Original names, art and level content. Plain, readable code; no minifying.

## Prove it by playing

1. `node tools/check.js <id> <outdir>` must print OK. It checks fit, every level through solve(), and saving.
2. Then PLAY it as a person would. Write a script with `tools/play.js` that uses real taps or drags at real coordinates (never solve() or internal functions), screenshot after moves, and LOOK at the screenshots. Play at least an early, a middle and a late level to a win, deciding moves from what is on screen. Also try: wrong moves, undo, hint, restart, reload mid-level, rotating mid-level (page.setViewportSize).
3. Compare what you see with your design plan and both guides. Then ask honestly: is it clear what to do without reading help? Is it fun? Does it look good at 375x560 and 320x418? Is the ramp smooth? Fix and replay until yes.
   Machine is shared by many agents: 4 cores. Use one browser at a time, close it, keep any script under a minute, kill only processes you started. Work in your own scratch folder.
