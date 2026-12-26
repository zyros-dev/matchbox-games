import { Frame, type Rules } from '../../components/frame.ts';
import { piece } from '../../components/piece.ts';
import { buzz } from '../../feel/haptics.ts';
import { sound, tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { calmMotion } from '../../lib/util.ts';
import { paintOf, paleOf } from './art.ts';
import { turnDir } from './board.ts';
import { generator } from './generate.ts';
import { info } from './info.ts';
import { listen } from './input.ts';
import { lessons } from './lessons.ts';
import { floorOf, graphOf, replay, slide, type Dir, type Level, type Position } from './rules.ts';
import { read, write } from './save.ts';
import { Solver } from './solver.ts';
import { View } from './view.ts';
import './mazepaint.css';

const NAMES = ['up', 'right', 'down', 'left'] as const;
const LONG = 6;

function mazepaint(frame: () => Frame, levels: LevelSource<Level>): Rules {
  let level: Level;
  let number = 1;
  let moves: Dir[] = [];
  let here: Position = { at: 0, painted: new Set() };
  let floor = 1;
  let solver: Solver;
  let plan: Dir[] = [];
  let view: View;
  let drawn: View | null = null;
  let mark: HTMLElement;
  let listening = false;
  let finished = false;
  let praise = false;
  let streak = 0;
  let turn = 0;

  const full = (): boolean => here.painted.size === floor;

  const status = (): void => {
    frame().sub(`${moves.length} ${moves.length === 1 ? 'move' : 'moves'}`);
    frame().progress(here.painted.size / floor);
    frame().tool('undo').disabled = !moves.length || full();
    frame().tool('hint').disabled = full();
  };

  const celebrate = (): void => {
    if (finished || !full() || frame().over) return;
    finished = true;
    view.burst();
    const box = mark.getBoundingClientRect();
    frame().sparks.burst({
      x: box.x,
      y: box.y,
      count: 34,
      colors: [paintOf(number), paleOf(paintOf(number)), ...EMBERS],
      speed: 360,
      life: 1,
    });
    const n = moves.length;
    frame().win(n <= level.par ? `${n} moves. Great rolling!` : `${n} moves. A good number is ${level.par}.`);
  };

  const thud = (dir: Dir, cells: number): void => {
    tone({ from: 165, to: 70, length: 0.11, loud: 0.1 + Math.min(cells, 6) * 0.02 });
    tone({ from: 620, to: 260, length: 0.03, loud: 0.04, wave: 'triangle' });
    buzz(10);
    if (calmMotion()) return;
    const x = [0, 3, 0, -3][dir] ?? 0;
    const y = [-3, 0, 3, 0][dir] ?? 0;
    frame()
      .stage.querySelector('canvas')
      ?.animate({ translate: ['0 0', `${x}px ${y}px`, '0 0'] }, 150);
  };

  const placeMark = (): void => {
    const { x, y } = view.spot(here.at);
    mark.style.left = `${x}px`;
    mark.style.top = `${y}px`;
  };

  const roll = (dir: Dir): void => {
    const made = slide(level, here.at, dir);
    if (!made) {
      view.bump(turnDir(view.geo, dir));
      sound.no();
      return;
    }
    const painted = new Set(here.painted);
    for (const cell of made.path) painted.add(cell);
    const fresh = painted.size - here.painted.size;
    view.roll([here.at, ...made.path]);
    here = { at: made.end, painted };
    moves.push(dir);
    plan = plan[0] === dir ? plan.slice(1) : [];
    frame().save(write(moves));
    frame().say('');
    status();
    placeMark();
    buzz(8);
    sound.slide(0.12);
    streak = fresh ? streak + 1 : 0;
    if (fresh) sound.note(streak - 1);
    praise = fresh >= LONG && !full();
  };

  const swipe = (screen: Dir): void => {
    if (frame().over || full()) return;
    roll(turnDir(view.geo, screen));
  };

  const idle = (): void => {
    celebrate();
    if (praise && !frame().over) frame().praise(mark, 'Long one!');
    praise = false;
  };

  const undo = (): void => {
    if (frame().over || full() || !moves.length) return;
    moves.pop();
    const before = replay(level, moves);
    if (!before) return;
    const gone = here.at;
    here = before;
    plan = [];
    streak = 0;
    praise = false;
    frame().save(write(moves));
    frame().say('');
    view.rewind(before.painted, [gone, before.at]);
    status();
    placeMark();
    sound.drop();
  };

  const hint = (): void => {
    if (frame().over || full()) return;
    if (!plan.length) plan = solver.solve(here) ?? [];
    const [next] = plan;
    if (next === undefined) return;
    const screen = turnDir(view.geo, next);
    view.hint(screen);
    frame().say(`Swipe ${NAMES[screen]}.`);
  };

  const tap = (): void => {
    if (frame().over) return;
    view.bump(2);
    sound.tick();
    frame().say('Swipe to roll the ball.');
  };

  return {
    info,
    levels,
    lessons,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (n, saved) => {
      const mine = ++turn;
      number = n;
      level = levels.get(n);
      floor = floorOf(level).length;
      solver = new Solver(level, graphOf(level));
      moves = read(saved, level) ?? [];
      here = replay(level, moves) ?? { at: level.start, painted: new Set([level.start]) };
      plan = [];
      finished = false;
      praise = false;
      streak = 0;
      const { stage } = frame();
      status();
      stage.innerHTML =
        '<div class="mz-board"><canvas aria-hidden="true"></canvas>' +
        piece({ look: 'mz-pad dragged', label: 'Swipe to roll the ball' }) +
        '<i class="mz-mark"></i></div>';
      const canvas = stage.querySelector('canvas');
      const found = stage.querySelector<HTMLElement>('.mz-mark');
      if (!canvas || !found) throw new Error('No board');
      mark = found;
      drawn?.stop();
      view = new View(canvas, level, paintOf(n), { thud, idle });
      drawn = view;
      view.layout(stage.clientWidth, stage.clientHeight);
      view.reset(here.painted, here.at);
      placeMark();
      if (!listening) {
        listen(stage, { swipe, tap });
        listening = true;
      }
      if (n === 1 && !moves.length) frame().say('Swipe anywhere to roll.');
      if (full())
        setTimeout(() => {
          if (mine === turn) celebrate();
        }, 300);
    },
    resize: () => {
      const { stage } = frame();
      if (view.fits(stage.clientWidth, stage.clientHeight)) return;
      view.layout(stage.clientWidth, stage.clientHeight);
      placeMark();
    },
    solve: () => {
      for (const dir of solver.solve(here) ?? []) roll(dir);
    },
  };
}

const levels = new EndlessLevels([], generator, new LevelWorker<Level>('mazepaint'));
void Frame.open((frame) => mazepaint(frame, levels));
