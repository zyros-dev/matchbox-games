import { Frame, type Rules as GameRules } from '../../components/frame.ts';
import { hasMouse } from '../../lib/util.ts';
import { hapticSwitch, buzz } from '../../feel/haptics.ts';
import { feel } from '../../feel/feel.ts';
import { arrive } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { at } from '../../lib/util.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { lessonArt, modeArt } from './art.ts';
import { arrange, draw, type Geometry } from './board.ts';
import { reveal, sweep, tap } from './effects.ts';
import { generator } from './generate.ts';
import { info } from './info.ts';
import { listen } from './input.ts';
import {
  CROSS,
  EMPTY,
  FILL,
  autoCrossed,
  cellsOf,
  dimmed,
  doneLines,
  heightOf,
  isWon,
  paintStroke,
  set,
  strokeAt,
  type Cell,
  type Level,
  type Stroke,
} from './rules.ts';
import { KEPT, read } from './save.ts';
import { hint } from './solver.ts';
import './nonogram.css';

const MOUSE_TIPS: readonly string[] = [
  'Click a square to fill it.',
  'Hold and slide to fill a row.',
  'Right click marks an empty square.',
];
const TIPS: readonly string[] = ['Tap squares to fill them.', 'Slide to fill a row.', 'The cross marks empty squares.'];

function nonogram(frame: () => Frame, levels: LevelSource<Level>): GameRules {
  let level: Level = { w: 1, s: '#', name: '' };
  let now = EMPTY;
  let past: string[] = [];
  let marking = false;
  let geo: Geometry = { cell: 1, font: 14, left: 0, top: 0, width: 0, height: 0 };
  let cells: HTMLElement[] = [];
  let bands: HTMLElement[] = [];
  let stroke: Stroke | null = null;
  let before = now;
  let cancel: (() => void) | null = null;
  let lighting = 0;
  let free = 0;

  const paint = (): void => {
    const auto = autoCrossed(level, now);
    const done = doneLines(level, now);
    cells.forEach((e, i) => {
      e.classList.toggle('on', now[i] === FILL);
      e.classList.toggle('x', now[i] === CROSS);
      e.classList.toggle('auto', auto.has(i));
    });
    bands.forEach((e, line) => {
      e.classList.toggle('done', at(done, line));
      const dim = dimmed(level, now, line);
      [...e.children].forEach((n, k) => n.classList.toggle('used', dim[k] ?? at(done, line)));
    });
    frame().tool('undo').disabled = !past.length;
    frame().progress((done.filter(Boolean).length - free) / Math.max(1, done.length - free));
  };

  const showMode = (): void => {
    const button = frame().tool('mode');
    if (!button.querySelector('.halves')) button.innerHTML = modeArt() + hapticSwitch();
    button.classList.toggle('marking', marking);
    button.setAttribute('aria-label', marking ? 'Marking crosses. Switch to fill.' : 'Filling. Switch to crosses.');
  };

  const layout = (): void => {
    const { stage } = frame();
    geo = arrange(stage.clientWidth, stage.clientHeight, level);
    stage.innerHTML = draw(geo, level);
    cells = [...stage.querySelectorAll<HTMLElement>('.cell')];
    bands = [...stage.querySelectorAll<HTMLElement>('.band')];
    paint();
  };

  const celebrate = (old: string): void => {
    const was = doneLines(level, old);
    const fresh = doneLines(level, now)
      .map((done, line) => (done && !was[line] ? line : -1))
      .filter((line) => line >= 0);
    if (!fresh.length) return;
    for (const line of fresh)
      sweep(
        cellsOf(level, line).map((i) => at(cells, i)),
        frame().sparks,
      );
    sound.cork(doneLines(level, now).filter(Boolean).length - free);
    buzz(30);
    if (fresh.length > 2 && !isWon(level, now))
      frame().praise(at(cells, at(cellsOf(level, at(fresh, 0)), 0)), 'Lovely!');
  };

  const unlight = (): void => {
    window.clearTimeout(lighting);
    for (const e of frame().stage.querySelectorAll('.lit, .here')) e.classList.remove('lit', 'here');
  };

  const showWin = (): void => {
    const { stage } = frame();
    unlight();
    frame().say('');
    stage.querySelector('.nono')?.classList.add('won');
    const grid = stage.querySelector<HTMLElement>('.grid');
    if (grid) reveal(stage, grid);
  };

  const commit = (old: string): void => {
    if (now === old) return;
    past = [...past, old].slice(-KEPT);
    frame().save({ now, past });
    paint();
    celebrate(old);
    if (!isWon(level, now)) return;
    showWin();
    frame().win(level.name || 'A pattern');
  };

  const change = (next: string): void => {
    let count = 0;
    let turned = -1;
    for (let i = 0; i < next.length; i++) {
      if (next[i] === FILL) count++;
      if (next[i] !== now[i]) turned = i;
    }
    if (turned < 0) return;
    now = next;
    paint();
    const cell = next[turned] as Cell;
    if (cell === FILL) sound.note(count % 10);
    else if (cell === CROSS) sound.tick();
    else sound.drop();
    tap(at(cells, turned));
    buzz(8);
  };

  const under = (x: number, y: number, clamp: boolean): number | null => {
    const box = frame().stage.getBoundingClientRect();
    const h = heightOf(level);
    let column = Math.floor((x - box.x - geo.left) / geo.cell);
    let row = Math.floor((y - box.y - geo.top) / geo.cell);
    if (clamp) {
      column = Math.max(0, Math.min(level.w - 1, column));
      row = Math.max(0, Math.min(h - 1, row));
    }
    return column < 0 || row < 0 || column >= level.w || row >= h ? null : row * level.w + column;
  };

  const press = (i: number, other = false): boolean => {
    if (frame().over) return false;
    frame().say('');
    before = now;
    stroke = strokeAt(now, i, marking !== other);
    change(paintStroke(level, before, stroke, i));
    return true;
  };

  const aim = (i: number | null): void => {
    for (const e of frame().stage.querySelectorAll('.aim')) e.classList.remove('aim');
    if (i === null || frame().over) return;
    at(cells, i).classList.add('aim');
    at(bands, Math.floor(i / level.w)).classList.add('aim');
    at(bands, heightOf(level) + (i % level.w)).classList.add('aim');
  };

  const release = (): void => {
    if (!stroke) return;
    stroke = null;
    commit(before);
  };

  const undo = (): void => {
    const last = past.pop();
    if (last === undefined || stroke) return;
    now = last;
    frame().save({ now, past });
    frame().say('');
    sound.drop();
    paint();
  };

  const help = (): void => {
    if (stroke) return;
    const found = hint(level, now);
    if (!found) return;
    unlight();
    const old = now;
    now = set(now, found.cell, found.to);
    const h = heightOf(level);
    const lines = found.wrong ? [found.line, h + (found.cell % level.w)] : [found.line];
    for (const line of lines) {
      at(bands, line).classList.add('lit');
      for (const i of cellsOf(level, line)) at(cells, i).classList.add('lit');
    }
    const cell = at(cells, found.cell);
    cell.classList.add('here');
    feel.pick(cell);
    const name = found.line < h ? `row ${found.line + 1}` : `column ${found.line - h + 1}`;
    frame().say(
      found.wrong
        ? 'That square was wrong.'
        : found.to === FILL
          ? `Look at ${name}. This one is filled.`
          : `Look at ${name}. This one is empty.`,
    );
    commit(old);
    lighting = window.setTimeout(unlight, 2600);
  };

  const touch = (i: number): void => {
    if (press(i)) release();
  };

  return {
    info,
    levels,
    lessons: [
      {
        id: 'basics',
        title: 'Numbers make a picture',
        text: 'Each number is that many filled squares in a row. Leave a gap between two groups.',
        art: lessonArt(),
        from: 1,
      },
    ],
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      {
        id: 'mode',
        label: 'Fill or cross',
        icon: 'clear',
        act: () => {
          marking = !marking;
          showMode();
          sound.tick();
        },
      },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: help },
    ],
    start: (n, saved) => {
      window.clearTimeout(lighting);
      cancel?.();
      stroke = null;
      marking = false;
      level = levels.get(n);
      const state = read(saved, level);
      now = state?.now ?? EMPTY.repeat(level.s.length);
      past = state ? [...state.past] : [];
      free = doneLines(level, EMPTY.repeat(level.s.length)).filter(Boolean).length;
      cancel ??= listen(frame().stage, {
        cell: under,
        width: () => level.w,
        begin: press,
        aim,
        over: (i) => {
          if (stroke && !frame().over) change(paintStroke(level, before, stroke, i));
        },
        end: release,
      });
      showMode();
      if (!past.length) frame().say((hasMouse() ? MOUSE_TIPS : TIPS)[n - 1] ?? '');
      layout();
      arrive(bands, 14);
      if (isWon(level, now)) {
        showWin();
        frame().win(level.name || 'A pattern');
      }
    },
    resize: () => {
      const { stage } = frame();
      if (stage.clientWidth === geo.width && stage.clientHeight === geo.height) return;
      cancel?.();
      release();
      layout();
      if (frame().over) showWin();
    },
    solve: () => {
      marking = false;
      showMode();
      for (let i = 0; i < level.s.length && !frame().over; i++) {
        const filled = level.s[i] !== EMPTY;
        while (!frame().over && (now[i] === FILL) !== filled) touch(i);
      }
    },
  };
}

const levels = new EndlessLevels<Level>([], generator, new LevelWorker<Level>('nonogram'));
void Frame.open((frame) => nonogram(frame, levels));
