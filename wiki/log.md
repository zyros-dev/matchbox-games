# Wiki Log

> Append-only. Format: `## [YYYY-MM-DD] action | subject`
> Actions: ingest, update, query, lint, create, archive, delete
> Past 500 entries, rename to log-YYYY.md and start fresh.

## [2026-12-26] create | Wiki initialized
- Domain: design, build and publishing of Matchbox puzzles
- Created SCHEMA.md, index.md, log.md

## [2026-12-26] ingest | Owner feedback, game-feel, difficulty-design and puzzle skills
- Added raw/transcripts/owner-feedback-2026-12-26.md
- Created matchbox, kit, liquid-sort, art-direction, game-feel-rules, good-puzzles, flow-and-difficulty, saves, publishing

## [2026-12-26] ingest | Owner feedback, second part, and the first design mockup
- Added raw/transcripts/owner-feedback-2026-12-26-b.md, raw/assets/direction-2026-12-26.png
- Rewrote art-direction. Created tech-stack. Updated index

## [2026-12-26] update | Art direction reopened, shared components
- The owner rejected the mockup in raw/assets/direction-2026-12-26.png and seven style sheets. Updated art-direction and index
- Added shared components to tech-stack

## [2026-12-26] update | Ember chosen, menu and Liquid sort rebuilt
- The owner picked design sheet A. Added raw/assets/ember-design-sheet.png. Rewrote art-direction
- Menu and Liquid sort moved to TypeScript. Updated tech-stack, liquid-sort, index

## [2026-12-26] update | Loading speed and touch
- The owner found pages slow on 5G and felt no touch feedback. Updated publishing, game-feel-rules, tech-stack

## [2026-12-26] update | iPhone tick confirmed
- The owner confirmed the hidden switch works. Updated game-feel-rules

## [2026-12-26] update | Thinner glass, deeper mechanics wanted
- Updated art-direction and liquid-sort with the owner's feedback

## [2026-12-26] update | Four new rules in Liquid sort
- Odd sizes, locks, mixing and one-way bottles, and measured difficulty. Updated liquid-sort and flow-and-difficulty

## [2026-12-26] update | Guides for all games, tidy folders
- The owner likes Liquid sort and wants the other 15 games in the same look, a tidy repo with shared components, one shared way to make things tactile, and guides for style and juice
- Created style-guide, juice-guide, building-a-game. Updated tech-stack, art-direction, game-feel-rules, index
- Moved code into src/lib, src/feel, src/pixi, src/pages. Added the shared frame, `feel` and `piece`

## [2026-12-26] update | Home screen card
- The owner worried that new players would not know how to install the site. The menu now offers it once, after a first win, and in a link at the end. Updated saves

## [2026-12-26] update | Playbook for future apps, new icon
- The owner wants the lessons to serve other apps too. Created mobile-app-playbook. Updated index, matchbox, building-a-game
- The home screen card now sends people to Safari or Chrome when needed. The icon is drawn from src/icon.svg by tools/icons.js

## [2026-12-26] update | All 15 games moved to TypeScript and Ember
- One Sonnet agent for each game, each in its own worktree, with the guides and an art brief. Same levels, rules and saves
- Added lessons to building-a-game and rule ideas to matchbox. Archived kit
- The owner's verdict on the looks is still to come

## [2026-12-26] update | First verdict on the 15 games
- The owner saw screenshots of all 15 and is happy with the look, no big issues at a glance. Playing them on a phone comes next

## [2026-12-26] fix | The iPhone tick in every game
- The owner felt no tick in Knots and wants one on nearly every tap. Causes: dragged pieces had none because of a guess in our guide, the Knots switches were smaller than the area that counts as a tap, and some pieces were redrawn before the finger lifted
- Read Safari's source and rewrote the rules in [[juice-guide]]. Tested with a model of that code, waiting for the owner's phone
- Also learned: an open app does not look for a new version until the menu is loaded again

## [2026-12-26] update | One shared touch property, live
- The owner asked for phone differences to be wrapped once, so nobody has to think about them. `button()` and `piece()` answer every touch, and `tools/check.js` fails if a piece is silent. Styles against long presses moved into the shared frame
- Updated mobile-app-playbook, juice-guide, building-a-game, publishing, matchbox. The owner is now playing through the games

## [2026-12-26] update | Ticks during a drag
- The owner felt no tick when dropping a dragged piece, and wants one at the pick-up and one at the drop. The guess that a drag ticks at the end was wrong. Moving the unseen switch past the finger makes it tick during the drag. Rewrote [[juice-guide]], split `src/feel/haptics.ts` from touch.ts
- The owner also wants about 2000 generated levels for each game, new rules arriving as fast as now, an endless feeling after that, and a progress bar on a curved scale

## [2026-12-26] update | Knots has 2000 levels
- The owner wants about 2000 generated levels in each game, from one seed (42), with an internal difficulty rating that bounces between 3 and 7, a hard level every three or four. The first levels keep their steady climb
- Knots is the first and the example: [[generated-levels]]. Curved progress bars. The other 14 games still have 40 to 60 levels

## [2026-12-26] update | Seating plan: the guests fit
- Feedback from the owner: hard to scroll in the list of guests. Portraits blocked the swipe, and nearly every level scrolled. Now levels 1 to 12 fit at 320 x 630 and the rest scroll from anywhere: [[style-guide]]

## [2026-12-26] update | Night train removed
- The owner found it boring and beyond saving: it was reading, not playing. 15 games are left with [[liquid-sort]]. Added to the test in [[good-puzzles]]

## [2026-12-26] update | Favorites in the menu
- The owner asked for favorites that move to the top. New key `matchbox-favorites`: [[saves]]

## [2026-12-26] update | Levels made on the phone
- Knots and Number merge make every level after the first ones on the phone, in a worker, with shared classes in `src/levels/`. The stored lists and the tools that made them are gone. See [[generated-levels]].

## [2026-12-26] lint | Unused code and old pages
- Checked for unused files, exports and styles: one unused export, removed. Index, README and [[building-a-game]] still described stored levels: corrected.

## [2026-12-26] update | No comments in the code
- Owner: comments and doc comments fill the context for no reason. All 1326 removed (94,000 characters), and the lint check refuses new ones. What only comments knew is in [[code-notes]].

## [2026-12-26] update | Endless levels in more games
- Train yard, Seating plan, Light beam, Word ladder, Suitcase, Letter garden, One-room dungeon and Ant colony make their later levels on the phone. Lessons in [[generated-levels]].

## [2026-12-26] update | Every game is endless
- Bookshelf, Terrarium, Parking jam and Island builder joined: all 15 games make their later levels on the phone.
- Known and accepted: hard Bookshelf levels often come out easier than wanted. `fast.ts` in Parking jam holds at most 20 vehicles.

## [2026-12-26] update | Tidy up started
- `info.ts` for each game, `play.ts` for Knots and Bookshelf, `Drag` in `src/feel/`. See [[matchbox]].

## [2026-12-26] decision | No big rewrite
- The attempt to shrink the code to a third was measured and dropped, and the owner finds the code clean enough. See [[matchbox]].

## [2026-12-26] idea | Fast games, more puzzles, app stores
- Rough ideas from the owner, to be talked through. See [[matchbox]].

## [2026-12-26] create | New game ideas
- All ideas for new games moved from [[matchbox]] to [[new-game-ideas]], with the suggestions and the open questions.

## [2026-12-26] update | Eleven new games on a test page
- Branch `new-games`, played at `try/`. The owner says what stays. See [[publishing]].
- Bug found on the way: on narrow phones the glow of the flame covered the home button. Decoration needs `pointer-events: none`.

## [2026-12-27] update | Eleven new games go live
- 21 puzzles and 5 quick games. The test page is gone. What the owner said on the way is in [[new-game-ideas]].

## [2026-12-28] update | Ember hop, matchbox Ball run and mouse steering go live
- 21 puzzles and 6 quick games. Ball run is now a chain of tilted matchboxes. Ember hop is new. On computers the games follow the mouse without a held button. The test page is gone. See [[new-game-ideas]].

## [2026-12-29] update | Whole wiki brought up to date
- New: [[quick-games]], [[building-a-quick-game]] and the owner's feedback of 26 to 28 December in raw/transcripts. [[new-game-ideas]] now holds only what is not built.
- Updated: matchbox, saves, publishing, building-a-game, code-notes, tech-stack, mobile-app-playbook, juice-guide, flow-and-difficulty, generated-levels, good-puzzles, art-direction, game-feel-rules, liquid-sort, README and CLAUDE.md.

## [2026-12-29] update | The build is the same everywhere
- The checks on GitHub had failed after the last release. Cause and fix in [[publishing]].

## [2027-01-02] fix | Color connect release circle in top left
- Cause: `finger(-1, -1)` moved `.cc-finger` to `(-1, -1)` at the same moment it removed `.on`, so the 0.15 s fade-out ran outside the top-left corner of the SVG. Now `cx`/`cy` only update when `x >= 0`.

## [2027-01-02] create | Bus go puzzle game
- Added `src/games/busgo/` (`info`, `rules`, `save`, `solver`, `generate`, `worker`, `art`, `busgo.css`, `main`) and `test/busgo.test.ts`.
- Vehicles (minis 2 seats, cars 4 seats, buses 6 seats) leave a deadlock-free lot into 4 pickup bays to match passengers in the queue at the top. Planters arrive at level 12. Levels are made on the phone with `EndlessLevels` and verified by solver replay.

## [2027-01-02] update | Bus go harder levels and car artwork
- Owner feedback: first version was too easy and vehicles looked too plain.
- Raised density (70–92% fill), preferred blocking placements, lowered `first` to 20, moved buses to level 5, shrunk queue bursts, and rejected boards beaten by a 1-step greedy bot from level 4 onward.
- Redesigned `vehicleArt()` and `parkedArt()` with wing mirrors, framed windshields and side windows, headlights, brake lights, roof AC units on buses, upright shape marks, and a clean `filled/cap` pill beneath each parked car.
