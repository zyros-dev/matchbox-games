---
title: Mobile app playbook
created: 2026-12-26
updated: 2026-12-29
type: concept
tags: [ui, feel, performance, publishing, lesson]
sources: [raw/transcripts/owner-feedback-2026-12-26.md, raw/transcripts/owner-feedback-2026-12-26-b.md]
confidence: medium
---

# Mobile app playbook

What we learned here that holds for any phone app or game made as a website, not only for Matchbox. The owner wants to make more apps and to start from this. Copy `src/feel/`, `src/components/` and `src/theme.ts` along with it, then change the theme.

## Order of work
1. One sentence: who opens it, when, and for how long.
2. Design sheets, not finished screens: three, with the same parts in different styles. Pick one. See [[art-direction]].
3. Build one screen or game to the end, with its reactions. Play it on a real phone.
4. Put unfinished work on a hidden page of the real site, so that the owner can play it on their own phone within minutes. Short rounds of play and change beat long plans.
5. Only then build the rest, with shared parts and written guides. Agents work well in parallel from there, one worktree each.

## Feel
Juice belongs in every app, not as a last step. Every touch gets an answer, bigger events get bigger answers, and nothing makes the user wait. The table of events and the rules are in [[juice-guide]]. They hold for buttons, lists and forms as well as games.

## iPhone facts
- No vibration from a website. A hidden switch over a control gives one light tick. Confirmed on the owner's phone for taps. It does not tick when a drag ends, but it can be made to tick during one. Rules in [[juice-guide]].
- Put differences between phones in one shared place, on by default, and let nothing else know about them (owner). Here: `src/feel/haptics.ts` for touch, the frame for screen edges and long presses, `install.ts` for the home screen steps.
- When a phone behaves oddly, read the browser's source before writing a rule. A guess about the tick cost 15 games their feedback.
- An automatic check should tap and drag every kind of piece, as each kind of phone would, and fail if one is silent.
- `:active` can be skipped on quick taps. Set a class on `pointerdown` instead.
- Browser bars can't be hidden. Only an icon on the home screen gives a full screen.
- That icon has its own storage: progress from the browser does not come along. Offer it early.
- Safari can clear a site's data after about a week without a visit. Home screen apps are mostly spared.
- Adding to the home screen should be explained for Safari. Pages opened inside other apps often can't do it. `src/pages/menu/install.ts` finds out where it runs and changes the steps. Android browsers can offer a real button.
- Whether it runs from the home screen: `display-mode: standalone`, or `navigator.standalone` on older iPhones.

## Computers too
- Some people open a phone app on a computer. Nobody should hold a mouse button to steer or aim (owner): click once, then follow the mouse. Arrow keys as well.
- Without a hint under the pointer, a working page looks broken. See [[building-a-game]].
- Dragging feels different on every device: a sensitivity slider belongs in the options.

## Speed and offline
- Open from the phone's own copy and update in the background. Waiting for the network made every visit slow on 5G. See `src/sw.js` and [[publishing]].
- Watch the size of the first download. A drawing library can weigh more than the whole app. See [[tech-stack]].

## Keeping people
- Progress is never lost in an update. Never rename a storage key. See [[saves]].
- Next step in one tap, no accounts, no ads. The reward is the thing itself.
- Test difficulty with numbers: let a careless player play it many times. See [[flow-and-difficulty]].

## Several apps
GitHub Pages can host many, one for each repository or folder, each with its own icon and manifest. Pages under one address share browser storage, so start every storage key with the name of the app.
