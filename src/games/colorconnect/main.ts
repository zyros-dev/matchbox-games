import { Frame, type Lesson, type Rules } from '../../components/frame.ts';
import { piece } from '../../components/piece.ts';
import { Drag, type Finger } from '../../feel/drag.ts';
import { feel } from '../../feel/feel.ts';
import { buzz } from '../../feel/haptics.ts';
import { arrive, pop, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { at } from '../../lib/util.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { boardArt, centre, hexOf, lessonArt, knobShape, lineShape, nameOf } from './art.ts';
import { FIRST_WALLS, generator } from './generate.ts';
import { info } from './info.ts';
import { begin, reach, shown, type Stroke } from './play.ts';
import {
  allJoined,
  covered,
  empty,
  isWon,
  joined,
  lay,
  nextHint,
  parse,
  read,
  remember,
  same,
  tidy,
  type Level,
  type Paths,
} from './rules.ts';
import { solution } from './solver.ts';
import './colorconnect.css';

const NOTES: Readonly<Record<number, string>> = {
  1: 'Drag from a dot to its twin.',
  2: 'Every square has to be filled.',
  3: 'Draw over a line to cut it.',
};
const LONG = 12;
const MIDDLE = 0.42;
const SAMPLE = 5;

const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Color connect',
    text: 'Join each pair of dots with a line. Lines never cross, and together they fill every square.',
    art: lessonArt(false),
    from: 1,
  },
  {
    id: 'walls',
    title: 'Walls',
    text: 'A line cannot go through a wall. It has to go around.',
    art: lessonArt(true),
    from: FIRST_WALLS,
  },
];

interface Held {
  readonly stroke: Stroke;
  x: number;
  y: number;
}

function colorConnect(frame: () => Frame, levels: LevelSource<string>): Rules {
  let L: Level = { size: 4, dots: [], walls: [] };
  let paths: Paths = [];
  let past: readonly Paths[] = [];
  let drawn: Paths = [];
  let answer: Paths | null = null;
  let drag: Drag<Held> | null = null;

  const find = <T extends Element>(selector: string): T[] => [...frame().stage.querySelectorAll<T>(selector)];
  const lineEl = (c: number): SVGGElement => at(find<SVGGElement>('.cc-line'), c);
  const dotEls = (c: number): SVGGElement[] => find<SVGGElement>(`.cc-dot[data-k="${c}"]`);
  const count = (now: Paths): number => L.dots.filter((_, c) => joined(L, now, c)).length;

  const show = (now: Paths): void => {
    const cells = find<SVGGElement>('.cc-cell');
    const tints = new Map<number, number>();
    now.forEach((path, c) => {
      const before = drawn[c];
      const done = joined(L, now, c);
      if (before?.join() !== path.join()) {
        const g = lineEl(c);
        const d = lineShape(L.size, path);
        for (const p of g.children) p.setAttribute('d', d);
        g.classList.remove('drawn');
      }
      lineEl(c).classList.toggle('done', done);
      lineEl(c).lastElementChild?.setAttribute('d', done ? '' : knobShape(L.size, path));
      for (const cell of path.length > 1 ? path : []) tints.set(cell, c);
    });
    cells.forEach((g, cell) => {
      const c = tints.get(cell);
      g.classList.toggle('full', c !== undefined);
      if (c !== undefined) g.lastElementChild?.setAttribute('fill', hexOf(c));
      g.classList.remove('missing');
    });
    drawn = now;
    frame().tool('undo').disabled = !past.length;
    const full = now.reduce((sum, p, c) => sum + (joined(L, now, c) ? p.length : 0), 0);
    frame().progress(full / (L.size * L.size));
  };

  const celebrate = (c: number, now: Paths): void => {
    for (const dot of dotEls(c)) pop(dot, 1.22);
    const head = dotEls(c)[1];
    if (head) feel.finish(head, count(now) - 1, frame().sparks, [hexOf(c), '#fff3cf']);
    if (at(now, c).length >= LONG && !isWon(L, now)) frame().praise(lineEl(c), 'Long one!');
  };

  const react = (before: Paths, now: Paths): void => {
    L.dots.forEach((_, c) => {
      if (joined(L, now, c) && !joined(L, before, c)) celebrate(c, now);
    });
    const drawing = drag?.held?.stroke.color;
    if (now.some((path, c) => c !== drawing && path.length < at(before, c).length)) {
      sound.drop();
      buzz(12);
    }
  };

  const tell = (): void => {
    const missing = L.size * L.size - covered(paths);
    if (!allJoined(L, paths) || !missing) return;
    frame().say(`All joined, nice. ${missing === 1 ? 'One square is' : `${missing} squares are`} empty.`);
    const used = new Set(paths.flat());
    find<SVGGElement>('.cc-cell').forEach((g, cell) => {
      g.classList.toggle('missing', !used.has(cell));
    });
  };

  const commit = (next: Paths): void => {
    const clean = tidy(next);
    const before = tidy(paths);
    if (!same(clean, before)) past = remember(past, before);
    paths = clean;
    frame().save({ paths, past });
    show(paths);
    if (isWon(L, paths)) {
      find<SVGGElement>('.cc-dot').forEach((dot, i) => {
        window.setTimeout(() => {
          pop(dot, 1.25);
        }, i * 25);
      });
      frame().win(`${L.dots.length} lines, every square filled.`);
    } else tell();
  };

  const finger = (x: number, y: number): void => {
    const ring = find<SVGCircleElement>('.cc-finger')[0];
    ring?.classList.toggle('on', x >= 0);
    if (x >= 0) {
      ring?.setAttribute('cx', String(x));
      ring?.setAttribute('cy', String(y));
    }
  };

  const ringAt = (stroke: Stroke): void => {
    const head = stroke.path.at(-1);
    if (head === undefined) return;
    find<SVGCircleElement>('.cc-finger')[0]?.setAttribute('fill', hexOf(stroke.color));
    finger(...centre(L.size, head));
  };

  const squareAt = (x: number, y: number, middle: number): number => {
    const box = find<HTMLElement>('.cc-squares')[0]?.getBoundingClientRect();
    if (!box) return -1;
    const fx = ((x - box.x) / box.width) * L.size;
    const fy = ((y - box.y) / box.height) * L.size;
    const col = Math.floor(fx);
    const row = Math.floor(fy);
    if (col < 0 || row < 0 || col >= L.size || row >= L.size) return -1;
    if (Math.max(Math.abs(fx - col - 0.5), Math.abs(fy - row - 0.5)) > middle) return -1;
    return row * L.size + col;
  };

  const advance = (stroke: Stroke, cell: number): void => {
    const before = shown(L, stroke);
    if (!reach(L, stroke, cell)) return;
    const now = shown(L, stroke);
    feel.over();
    sound.tick();
    show(now);
    ringAt(stroke);
    react(before, now);
  };

  const refuse = (cell: number): void => {
    const square = find<SVGGElement>('.cc-cell')[cell];
    if (square) shake(square, 9);
    sound.no();
    buzz(20);
    frame().say('Start from a dot or from a line.');
  };

  const hand = {
    grab: (_: Element, { x, y }: Finger): Held | null => {
      if (frame().over) return null;
      const cell = squareAt(x, y, 0.5);
      if (cell < 0) return null;
      const stroke = begin(L, paths, cell);
      if (!stroke) {
        refuse(cell);
        return null;
      }
      frame().say('');
      const now = shown(L, stroke);
      show(now);
      ringAt(stroke);
      const dot = dotEls(stroke.color).find((d) => Number(d.dataset['at']) === cell);
      if (dot) feel.pick(dot);
      else {
        sound.pick();
        buzz(8);
      }
      return { stroke, x, y };
    },
    move: (held: Held, to: Finger): void => {
      if (frame().over) return;
      const box = find<HTMLElement>('.cc-squares')[0]?.getBoundingClientRect();
      if (!box) return;
      const many = Math.ceil(Math.hypot(to.x - held.x, to.y - held.y) / (box.width / L.size / SAMPLE));
      const { x, y } = held;
      held.x = to.x;
      held.y = to.y;
      for (let k = 1; k <= many; k++) {
        const cell = squareAt(x + ((to.x - x) * k) / many, y + ((to.y - y) * k) / many, MIDDLE);
        if (cell >= 0) advance(held.stroke, cell);
      }
      if (isWon(L, shown(L, held.stroke))) {
        drag?.forget();
        end(held.stroke);
      }
    },
    drop: (held: Held): void => {
      end(held.stroke);
    },
  };

  const end = (stroke: Stroke): void => {
    finger(-1, -1);
    if (frame().over) return;
    const next = shown(L, stroke);
    if (joined(L, next, stroke.color) || at(next, stroke.color).length < 2) feel.drop();
    else {
      sound.place();
      buzz(12);
    }
    commit(next);
  };

  const undo = (): void => {
    const last = past.at(-1);
    if (!last) return;
    past = past.slice(0, -1);
    paths = last;
    frame().say('');
    frame().save({ paths, past });
    sound.slide();
    show(paths);
  };

  const hint = (): void => {
    drag?.forget();
    finger(-1, -1);
    answer ??= solution(L);
    if (!answer) return;
    show(paths);
    const c = nextHint(paths, answer);
    if (c < 0) return;
    const repair = at(paths, c).length > 1;
    const next = lay(L, paths, c, at(answer, c));
    frame().say(`${repair ? 'Fixed' : 'Drew'} the ${nameOf(c)} line.`);
    const before = paths;
    drawn = drawn.map((p, k) => (k === c ? [] : p));
    commit(next);
    const g = lineEl(c);
    for (const p of g.children) p.setAttribute('pathLength', '1');
    g.classList.add('drawn');
    window.setTimeout(() => {
      g.classList.remove('drawn');
      for (const p of g.children) p.removeAttribute('pathLength');
    }, 550);
    react(before, paths);
  };

  const fit = (): void => {
    const { stage } = frame();
    const board = stage.querySelector<HTMLElement>('.cc-board');
    if (!board) return;
    const side = Math.max(160, Math.min(stage.clientWidth - 16, stage.clientHeight - 8, 620));
    board.style.width = board.style.height = `${side}px`;
  };

  const build = (): void => {
    const squares = Array.from({ length: L.size * L.size }, (_, c) => {
      const dot = L.dots.findIndex((d) => d.includes(c));
      const where = `Row ${Math.floor(c / L.size) + 1}, column ${(c % L.size) + 1}`;
      return piece({ look: 'dragged cc-square', label: dot < 0 ? where : `${where}, ${nameOf(dot)} dot` });
    });
    const grid = `grid-template: repeat(${L.size}, 1fr) / repeat(${L.size}, 1fr)`;
    frame().stage.innerHTML = `<div class="cc-board">${boardArt(L)}<div class="cc-squares" style="${grid}">${squares.join('')}</div></div>`;
    drag = new Drag(at(find<HTMLElement>('.cc-board'), 0), hand);
    fit();
  };

  return {
    info,
    levels,
    lessons: LESSONS,
    tools: [
      {
        id: 'undo',
        label: 'Undo',
        icon: 'undo',
        act: () => {
          drag?.forget();
          finger(-1, -1);
          undo();
        },
      },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (level, saved) => {
      L = parse(levels.get(level));
      const kept = read(L, saved);
      const keep = kept !== null && !isWon(L, kept.paths);
      paths = keep ? kept.paths : empty(L);
      past = keep ? kept.past : [];
      drawn = empty(L);
      answer = null;
      build();
      show(paths);
      arrive(find<SVGGElement>('.cc-dot'), 40);
      const note = NOTES[level];
      if (note !== undefined && !past.length) frame().say(note);
      else tell();
    },
    resize: fit,
    solve: () => {
      answer ??= solution(L);
      answer?.forEach((path) => {
        const stroke = begin(L, paths, at(path, 0));
        if (!stroke || frame().over) return;
        for (const cell of path.slice(1)) advance(stroke, cell);
        end(stroke);
      });
    },
  };
}

const levels = new EndlessLevels([], generator, new LevelWorker<string>('colorconnect'));
void Frame.open((frame) => colorConnect(frame, levels));
