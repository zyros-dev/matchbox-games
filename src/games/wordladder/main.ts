/** Word ladder: the page and the input. A wooden ladder, each word a row of tiles on a rung, the goal on a lit sign. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, land, pop } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { animatePresses, onTap } from '../../feel/touch.ts';
import { LIQUIDS } from '../../theme.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { climbArt, climber, nest, nestArt } from './art.ts';
import { LEVELS, type Level } from './levels.ts';
import { change, changed, levelAt, matching, solverFor } from './rules.ts';
import { KEPT, read, type State } from './save.ts';
import './wordladder.css';

const NOTES: Readonly<Record<number, string>> = {
  1: 'Tap the R, then tap C on the keys.',
  2: 'Each step has to make a real word.',
  3: 'A green bar means the letter fits the sign.',
  6: 'These words have four letters.',
  15: 'These words have five letters.',
};

const up = (word: string): string => word.toUpperCase();
const steps = (n: number): string => (n === 1 ? '1 step' : `${n} steps`);
const nestLevel = 1 + LEVELS.findIndex((l) => l.nests.length > 0);

/** Where everything goes, in stage pixels. */
function measure(width: number, height: number, puzzle: Level) {
  const n = puzzle.target.length;
  const side = width > height * 1.55;
  const keysW = side ? Math.min(width * 0.55, 470) : Math.min(width - 2, 540);
  const rowH = side
    ? Math.min(56, Math.floor((height - 6) / 3))
    : Math.round(Math.max(34, Math.min(54, height * 0.11)));
  const keysH = rowH * 3 + 4;
  const zoneW = side ? width - keysW - 6 : width;
  const zoneH = side ? height : height - keysH - 2;
  const climbW = Math.max(22, Math.min(36, zoneW * 0.085));
  const pitch = Math.floor(Math.min(66, (zoneW - 2 * (climbW + 14)) / n, zoneH * 0.33));
  const tall = Math.round(Math.max(30, Math.min(pitch * 1.12, zoneH * 0.3, 62)));
  const signH = Math.round(Math.max(28, tall * 0.84));
  const nestH = puzzle.nests.length ? (zoneH < 170 ? 22 : 30) : 0;
  const bar = 8;
  const gap = zoneH < 200 ? 2 : Math.min(14, Math.round(zoneH * 0.022));
  const pastH = Math.round(Math.max(28, Math.min(tall * 0.74, zoneH * 0.11)));
  const signTop = zoneH < 200 ? 1 : Math.min(14, Math.round(zoneH * 0.025));
  const under = signTop + signH + nestH + (zoneH < 200 ? 4 : 14);
  return {
    width,
    height,
    side,
    keysW,
    keysH,
    rowH,
    zoneW,
    zoneH,
    climbW,
    pitch,
    tall,
    signH,
    signTop,
    nestH,
    bar,
    gap,
    pastH,
    under,
    n,
    cx: zoneW / 2,
    ground: zoneH - (zoneH < 200 ? 0 : 8),
  };
}

type Box = ReturnType<typeof measure>;

/** Half the width of the ladder at height `y`: it leans away, so it narrows toward the top. */
const half = (box: Box, y: number): number =>
  (box.n * box.pitch) / 2 + box.climbW + 4 + 10 * Math.min(1, Math.max(0, y / box.zoneH));

function wordLadder(frame: () => Frame): Rules {
  let puzzle = levelAt(1);
  let solver = solverFor(puzzle);
  let rungs: string[] = [puzzle.first];
  let past: string[][] = [];
  let box = measure(360, 500, puzzle);
  let picked = -1;
  let tip: { rung?: number; word?: string; key?: string } | null = null;
  /** Where each rung was drawn last, to let the ladder slide. */
  let tops: number[] = [];
  let climberAt: { x: number; y: number } | null = null;
  let listening = false;

  const word = (): string => at(rungs, rungs.length - 1);
  const find = (selector: string): HTMLElement | null => frame().stage.querySelector<HTMLElement>(selector);
  const tiles = (): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>('.wl-tile')];
  const state = (): State => ({ rungs, past: past.slice(-KEPT) });

  /** Show which tile is picked and which hint is showing, without drawing the ladder again. */
  const mark = (): void => {
    tiles().forEach((tile, i) => {
      tile.classList.toggle('picked', i === picked);
      tile.setAttribute('aria-pressed', String(i === picked));
    });
    for (const key of frame().stage.querySelectorAll<HTMLElement>('.wl-key'))
      key.classList.toggle('hinted', tip?.key === key.dataset['c']);
    for (const row of frame().stage.querySelectorAll<HTMLElement>('.wl-past'))
      row.classList.toggle('hinted', tip?.rung === Number(row.dataset['rung']));
  };

  const letters = (w: string, below: string | undefined): { letter: string; look: string }[] =>
    Array.from(w, (c, i) => ({
      letter: up(c),
      look: `${below !== undefined && below[i] !== c ? 'fresh' : ''} ${c === puzzle.target[i] ? 'fits' : ''}`,
    }));

  const moveClimber = (top: number, hop: boolean): void => {
    const e = find('.wl-climber');
    if (!e) return;
    const h = Math.min(box.tall * 1.12, box.climbW * 1.65);
    const to = { x: box.cx + (box.n * box.pitch) / 2 + 1, y: top + box.tall - h };
    Object.assign(e.style, { left: `${to.x}px`, top: `${to.y}px`, width: `${box.climbW}px`, height: `${h}px` });
    const from = climberAt;
    climberAt = to;
    if (!hop || !from || calmMotion()) return;
    const dx = from.x - to.x;
    const dy = from.y - to.y;
    e.animate(
      [
        { translate: `${dx}px ${dy}px`, scale: '1.15 0.8' },
        { translate: `${dx / 2}px ${Math.min(dy, 0) - 22}px`, scale: '0.9 1.12', offset: 0.45 },
        { translate: '0 0', scale: '1.15 0.82', offset: 0.82 },
        { translate: '0 0', scale: '1 1' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
  };

  const tally = (): void => {
    frame().sub(`${steps(rungs.length - 1)}, shortest ${solver.best}`);
  };

  /** Draw the rungs and the words on them. With `moved`, they slide from where they were. */
  const draw = (moved = false): void => {
    const layer = find('.wl-rungs');
    if (!layer) return;
    const { cx, n, pitch, tall, pastH, bar, gap, under, ground } = box;
    const last = rungs.length - 1;
    const step = pastH + bar + gap;
    const top = Math.max(under, ground - tall - bar - last * step);
    const left = cx - (n * pitch) / 2;
    const next: number[] = [];
    const rung = (i: number, y: number, over: string): string => {
      const w = half(box, y) * 2;
      return `<div class="wl-rung ${over}" data-move="${i}" style="left:${cx - w / 2}px;width:${w}px;top:${y}px;height:${bar}px"></div>`;
    };
    let html = '';
    // Empty rungs above: the way up.
    for (let k = 1; top - k * step + pastH >= under - 4; k++) {
      next[last + k] = top - k * step;
      html += rung(last + k, top - k * step + pastH, 'bare');
    }
    for (let i = last - 1; i >= 0; i--) {
      const y = top + tall + bar + gap + (last - 1 - i) * step;
      if (y + pastH + bar > ground + 3) break;
      next[i] = y;
      const w = at(rungs, i);
      const cells = letters(w, rungs[i - 1])
        .map((l) => `<span class="wl-cell ${l.look}" style="width:${pitch}px"><b>${l.letter}</b></span>`)
        .join('');
      html +=
        rung(i, y + pastH, '') +
        piece({
          look: 'wl-past',
          label: `Climb back down to ${w}`,
          data: { rung: i, move: i },
          art: cells,
          style: `left:${left}px;width:${n * pitch}px;top:${y}px;height:${pastH}px;font-size:${Math.min(pastH * 0.66, pitch * 0.62)}px`,
        });
    }
    next[last] = top;
    html += rung(last, top + tall, 'now');
    html += `<div class="wl-now" data-move="${last}" style="left:${left}px;top:${top}px;height:${tall}px;width:${n * pitch}px;font-size:${Math.min(tall * 0.66, pitch * 0.74)}px">${letters(
      word(),
      rungs[last - 1],
    )
      .map((l, i) =>
        piece({
          look: `wl-tile wl-cell ${l.look}`,
          label: `Letter ${i + 1}, ${l.letter}${l.look.includes('fits') ? ', fits the sign' : ''}`,
          data: { i },
          art: `<b>${l.letter}</b>`,
          style: `width:${pitch}px`,
        }),
      )
      .join('')}</div>`;
    layer.innerHTML = html;

    if (moved && !calmMotion())
      for (const e of layer.querySelectorAll<HTMLElement>('[data-move]')) {
        const i = Number(e.dataset['move']);
        const from = tops[i];
        const to = next[i];
        if (to === undefined) continue;
        if (from === undefined)
          e.animate(
            [
              { translate: '0 -26px', opacity: 0 },
              { translate: '0 0', opacity: 1 },
            ],
            { duration: 260, easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)' },
          );
        else if (from !== to)
          e.animate([{ translate: `0 ${from - to}px` }, { translate: '0 0' }], {
            duration: 260,
            easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)',
          });
      }
    tops = next;
    moveClimber(top, moved);

    find('.wl-sign')
      ?.querySelectorAll('.wl-goal')
      .forEach((e, i) => e.classList.toggle('lit', word()[i] === puzzle.target[i]));
    mark();
    frame().tool('undo').disabled = !past.length;
    tally();
    frame().progress((solver.best - solver.away(word())) / solver.best);
  };

  const build = (): void => {
    const { stage } = frame();
    box = measure(stage.clientWidth, stage.clientHeight, puzzle);
    const { zoneW, zoneH, cx, n, signH, signTop, keysW, keysH, rowH } = box;
    const signPitch = Math.min(box.pitch, Math.round(signH * 1.05), 48);
    const signW = n * signPitch + 22;
    const rail = (dir: number): string => {
      const x = (y: number): number => cx + dir * (half(box, y) + 2);
      const d = `M${x(signTop + signH / 2)} ${signTop + signH / 2}L${x(zoneH)} ${zoneH - 3}`;
      return `<path d="${d}" class="wl-rail-edge"/><path d="${d}" class="wl-rail"/><path d="${d}" class="wl-rail-light"/>`;
    };
    // A narrow stage cannot hold ten keys in a row, so it gets three rows of nine in alphabetical order.
    const rows = keysW / 10 < 28 ? ['abcdefghi', 'jklmnopqr', 'stuvwxyz'] : ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    const keyW = keysW / at(rows, 0).length;
    const keys = rows
      .map(
        (row) =>
          `<div class="wl-keyrow">${Array.from(row)
            .map((c) =>
              piece({
                look: 'wl-key',
                label: up(c),
                data: { c },
                art: `<b>${up(c)}</b>`,
                style: `width:${keyW}px;height:${rowH}px`,
              }),
            )
            .join('')}</div>`,
      )
      .join('');
    const nestTags = puzzle.nests
      .map(
        (w) => `<span class="wl-nest" role="img" aria-label="${w} is blocked by a wasp nest">${nest()}${up(w)}</span>`,
      )
      .join('');
    stage.innerHTML = `<div class="wl" style="--fit:${LIQUIDS[3].hex};--no:${LIQUIDS[0].hex}">
      <svg class="wl-scene" viewBox="0 0 ${box.width} ${box.height}" aria-hidden="true">
        <ellipse cx="${cx}" cy="${zoneH - 2}" rx="${half(box, zoneH) + 18}" ry="${Math.min(9, zoneH * 0.03)}" class="wl-floor"/>
        ${rail(-1)}${rail(1)}
      </svg>
      <div class="wl-sign" role="img" aria-label="Goal word: ${puzzle.target}" style="left:${cx - signW / 2}px;top:${signTop}px;width:${signW}px;height:${signH}px;font-size:${Math.min(signH * 0.62, signPitch * 0.74)}px">${Array.from(
        puzzle.target,
      )
        .map((c) => `<span class="wl-goal" style="width:${signPitch}px">${up(c)}</span>`)
        .join('')}</div>
      <div class="wl-nests" style="width:${zoneW}px;top:${signTop + signH + 2}px;height:${box.nestH}px">${nestTags}</div>
      <div class="wl-rungs"></div>
      <div class="wl-climber">${climber()}</div>
      <div class="wl-keys" style="width:${keysW}px;height:${keysH}px;left:${box.side ? zoneW + 4 : (box.width - keysW) / 2}px;top:${box.side ? (box.height - keysH) / 2 : box.height - keysH}px">${keys}</div>
    </div>`;
    tops = [];
    climberAt = null;
    draw();
  };

  const pickTile = (i: number): void => {
    if (frame().over || picked === i) return;
    picked = i;
    tip = null;
    mark();
    const tile = at(tiles(), i);
    feel.pick(tile);
    frame().say(`Choose a letter to replace the ${up(word()[i] ?? '')}.`);
  };

  /** The refused word shakes and drops off the ladder. */
  const fallOff = (wrong: string, i: number): void => {
    const row = find('.wl-now');
    if (!row || calmMotion()) return;
    const ghost = document.createElement('div');
    ghost.className = 'wl-now wl-ghost';
    ghost.style.cssText = row.style.cssText;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = Array.from(wrong)
      .map(
        (c, k) => `<span class="wl-cell ${k === i ? 'wrong' : ''}" style="width:${box.pitch}px"><b>${up(c)}</b></span>`,
      )
      .join('');
    row.parentElement?.parentElement?.append(ghost);
    const away = box.tall * 1.5;
    ghost
      .animate(
        [
          { translate: '0 0' },
          { translate: '-8px 0', offset: 0.1 },
          { translate: '8px 0', offset: 0.2 },
          { translate: '-6px 0', offset: 0.3 },
          { translate: '4px 0', offset: 0.4, rotate: '0deg', opacity: 1 },
          { translate: `20px ${away}px`, rotate: '14deg', opacity: 0 },
        ],
        { duration: 600, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)', fill: 'forwards' },
      )
      .addEventListener('finish', () => {
        ghost.remove();
      });
  };

  const settle = (next: string[]): void => {
    past.push(rungs);
    rungs = next;
    picked = -1;
    tip = null;
    frame().save(state());
  };

  const type = (letter: string): void => {
    if (frame().over) return;
    const row = find('.wl-now');
    if (!row) return;
    if (picked < 0) {
      frame().say('Tap a letter in the word first.');
      feel.refuse(row);
      return;
    }
    const i = picked;
    const made = change(puzzle, rungs, i, letter);
    switch (made.kind) {
      case 'same':
        frame().say(`That letter is already ${up(letter)}.`);
        feel.refuse(at(tiles(), i));
        return;
      case 'nest':
      case 'unknown':
        frame().say(
          made.kind === 'nest' ? `${up(made.word)} has a wasp nest.` : `${up(made.word)} is not in the word list.`,
        );
        feel.refuse(row);
        fallOff(made.word, i);
        return;
      case 'back':
        settle(made.rungs);
        draw(true);
        feel.drop();
        frame().say(`Back down to ${up(made.word)}.`);
        return;
      case 'up': {
        const before = matching(word(), puzzle.target);
        settle(made.rungs);
        frame().say('');
        draw(true);
        const tile = at(tiles(), i);
        const now = matching(made.word, puzzle.target);
        const current = find('.wl-now');
        if (current) feel.place(current);
        sound.note(made.rungs.length - 2);
        if (!calmMotion())
          tile.animate(
            [
              { transform: 'perspective(300px) rotateX(-180deg)', filter: 'brightness(0.6)' },
              { transform: 'perspective(300px) rotateX(-90deg)', offset: 0.45 },
              { transform: 'perspective(300px) rotateX(18deg)', offset: 0.8 },
              { transform: 'perspective(300px) rotateX(0)', filter: 'brightness(1)' },
            ],
            { duration: 420, delay: 70, fill: 'backwards', easing: 'ease-out' },
          );
        if (now > before) {
          const spot = tile.getBoundingClientRect();
          frame().sparks.burst({
            x: spot.x + spot.width / 2,
            y: spot.y + spot.height / 2,
            count: 14,
            colors: EMBERS,
            speed: 220,
          });
        }
        if (made.won) finish();
        else if (now > before && now === puzzle.target.length - 1) frame().praise(tile, 'So close');
        return;
      }
    }
  };

  const climbDown = (i: number): void => {
    if (frame().over) return;
    settle(rungs.slice(0, i + 1));
    draw(true);
    const row = find('.wl-now');
    if (row) land(row);
    feel.drop();
    frame().say(`Back down to ${up(word())}.`);
  };

  /** The climber jumps up to the sign. */
  const finish = (): void => {
    const e = find('.wl-climber');
    const sign = find('.wl-sign');
    const n = rungs.length - 1;
    const best = n > solver.best ? `The shortest ladder takes ${solver.best}.` : 'No ladder is shorter.';
    frame().win(`${up(puzzle.first)} to ${up(puzzle.target)} in ${steps(n)}. ${best}`);
    if (!sign) return;
    sign.classList.add('won');
    pop(sign, 1.12);
    for (const goal of sign.children) goal.classList.add('lit');
    if (!e || !climberAt || calmMotion()) return;
    const rise = box.signTop + box.signH - climberAt.y - e.offsetHeight;
    // Beside the sign where there is room, on its corner where there is not.
    const over = Math.min(sign.offsetLeft + sign.offsetWidth + 2, box.zoneW - e.offsetWidth) - climberAt.x;
    e.animate(
      [
        { translate: '0 0' },
        { translate: `${over * 0.5}px ${rise - 34}px`, offset: 0.55, scale: '0.9 1.15' },
        { translate: `${over}px ${rise}px`, offset: 0.85, scale: '1.15 0.85' },
        { translate: `${over}px ${rise}px`, scale: '1 1' },
      ],
      { duration: 560, delay: 160, easing: 'ease-out', fill: 'forwards' },
    );
  };

  const undo = (): void => {
    const before = past.pop();
    if (!before) return;
    rungs = before;
    picked = -1;
    tip = null;
    frame().save(state());
    frame().say('');
    draw(true);
    feel.drop();
  };

  /** First press points at the letter to change, the second at the key to use. */
  const hint = (): void => {
    const w = word();
    const next = solver.nextWord(w);
    if (next === null) return;
    const i = changed(w, next);
    const rung = rungs.indexOf(next);
    if (rung >= 0) {
      picked = -1;
      tip = { rung };
      mark();
      sound.pick();
      frame().say(`Go back down to ${up(next)}.`);
      return;
    }
    if (tip?.word === w && picked === i) {
      const key = next[i] ?? '';
      tip.key = key;
      mark();
      sound.pick();
      const e = find(`.wl-key[data-c="${key}"]`);
      if (e) pop(e, 1.25);
      frame().say(`Change ${up(w[i] ?? '')} to ${up(key)} to make ${up(next)}.`);
      return;
    }
    picked = i;
    tip = { word: w };
    mark();
    feel.pick(at(tiles(), i));
    frame().say(`Change the ${up(w[i] ?? '')}. Hint again for more.`);
  };

  const tapped = (e: HTMLElement): void => {
    const { c, i, rung } = e.dataset;
    if (c !== undefined) type(c);
    else if (i !== undefined) pickTile(Number(i));
    else if (rung !== undefined) climbDown(Number(rung));
  };

  return {
    id: 'wordladder',
    title: 'Word ladder',
    levels: new FixedLevels(LEVELS),
    lessons: [
      {
        id: 'basics',
        title: 'Climb to the sign',
        text: 'Tap a letter, then a key. Each rung changes one letter and has to be a real word.',
        art: climbArt(),
        from: 1,
      },
      {
        id: 'nest',
        title: 'Wasp nests',
        text: 'Some words have a wasp nest. You cannot climb on them.',
        art: nestArt(),
        from: nestLevel,
      },
    ],
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (level, saved) => {
      puzzle = levelAt(level);
      solver = solverFor(puzzle);
      const kept = read(saved, puzzle);
      rungs = kept?.rungs ?? [puzzle.first];
      past = kept?.past ?? [];
      picked = -1;
      tip = null;
      const { stage } = frame();
      // The line under the title changes the height of the stage, so it must be there before anything is measured.
      tally();
      build();
      if (!listening) {
        listening = true;
        onTap(stage, '.wl-key, .wl-tile, .wl-past', tapped);
        animatePresses('.wl-key, .wl-tile');
        // A real keyboard also works: letters, arrows to choose a letter, Backspace to undo.
        addEventListener('keydown', (e) => {
          if (frame().over || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.veil:not([hidden])'))
            return;
          const n = puzzle.target.length;
          if (/^[a-z]$/i.test(e.key)) type(e.key.toLowerCase());
          else if (e.key === 'ArrowRight') pickTile((picked + 1) % n);
          else if (e.key === 'ArrowLeft') pickTile(picked <= 0 ? n - 1 : picked - 1);
          else if (e.key === 'Backspace') undo();
        });
      }
      if (rungs.length < 2) {
        const [a, b] = puzzle.nests;
        frame().say(
          b !== undefined
            ? `${up(a ?? '')} and ${up(b)} have wasp nests.`
            : a !== undefined
              ? `${up(a)} has a wasp nest.`
              : (NOTES[level] ?? ''),
        );
      }
      const row = find('.wl-now');
      if (row) arrive(tiles());
    },
    resize: () => {
      const { stage } = frame();
      if (stage.clientWidth !== box.width || stage.clientHeight !== box.height) build();
    },
    solve: () => {
      while (!frame().over) {
        const w = word();
        const next = solver.nextWord(w);
        if (next === null) return;
        const i = changed(w, next);
        if (picked !== i) pickTile(i);
        type(next[i] ?? '');
      }
    },
  };
}

void Frame.open(wordLadder);
