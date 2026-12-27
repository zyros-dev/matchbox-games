import { Frame, type Rules } from '../../components/frame.ts';
import { feel } from '../../feel/feel.ts';
import { buzz } from '../../feel/haptics.ts';
import { arrive, pop, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { EMBERS, lessonArt } from './art.ts';
import { stroke } from './drag.ts';
import { CANDLE_FROM, generator } from './generate.ts';
import { hint, solution } from './hint.ts';
import { info } from './info.ts';
import { listen } from './input.ts';
import { freeFrom, squares, startOf, tap, won, type Level } from './rules.ts';
import { KEPT, read } from './save.ts';
import { crackle, hiss } from './sounds.ts';
import { View } from './view.ts';
import './blockfill.css';

const DEAD_END = 'Dead end. Slide back a little.';

function oneLine(frame: () => Frame, levels: LevelSource<Level>): Rules {
  let level: Level = levels.get(1);
  let line: readonly number[] = [];
  let past: (readonly number[])[] = [];
  let before: readonly number[] | null = null;
  let ahead: readonly number[] = [];
  let view: View;
  let forget: (() => void) | null = null;
  let measured = '';

  const end = (): number => at(line, line.length - 1);

  const show = (): void => {
    view.draw(line);
    view.show(ahead, end());
    const left = squares(level) - line.length;
    frame().sub(left ? `${left} ${left === 1 ? 'square' : 'squares'} to light` : 'All lit');
    frame().tool('undo').disabled = !past.length;
    frame().progress((line.length - 1) / (squares(level) - 1));
  };

  const keep = (): void => {
    frame().save({ line, past });
  };

  const followed = (next: readonly number[]): readonly number[] => {
    const added = next.slice(line.length);
    const along = next.length >= line.length && added.every((cell, k) => cell === ahead[k]);
    return along ? ahead.slice(added.length) : [];
  };

  const embers = (count: number): void => {
    if (calmMotion()) return;
    const { x, y } = view.onScreen(end());
    frame().sparks.burst({ x, y, count, colors: EMBERS, speed: 110, life: 0.5, size: 6 });
  };

  const finish = (): void => {
    ahead = [];
    frame().say('');
    show();
    view.celebrate(line);
    frame().win(`${squares(level)} squares, one line`);
  };

  const change = (next: readonly number[]): void => {
    if (frame().over || (next.length === line.length && next.every((c, k) => c === line[k]))) return;
    before ??= line;
    const grew = next.length > line.length;
    ahead = followed(next);
    line = next;
    buzz(6);
    if (grew) {
      crackle(line.length / squares(level));
      embers(3);
    } else sound.tick();
    if (won(level, line)) {
      commit();
      finish();
      return;
    }
    const stuck = !freeFrom(level, line).length;
    if (stuck && frame().stage.dataset['stuck'] !== 'yes') {
      hiss();
      pop(view.square(end()), 1.2);
    }
    frame().stage.dataset['stuck'] = stuck ? 'yes' : '';
    frame().say(stuck ? DEAD_END : '');
    keep();
    show();
  };

  const commit = (): void => {
    if (!before) return;
    past = [...past, before].slice(-KEPT);
    before = null;
    if (!frame().over) keep();
    frame().tool('undo').disabled = !past.length;
  };

  const press = (cell: number): boolean => {
    if (frame().over) return false;
    before = null;
    const move = tap(level, line, cell);
    if (move.outcome === 'same') {
      feel.pick(view.square(cell));
      return true;
    }
    if (move.outcome === 'far' || move.outcome === 'candle') {
      shake(view.square(cell), 5);
      sound.no();
      buzz(20);
      frame().say(move.outcome === 'candle' ? 'The candle comes last.' : 'Drag on from the flame.');
      return true;
    }
    change(move.line);
    return true;
  };

  const over = (cell: number, sideways: boolean): void => {
    if (!frame().over) change(stroke(level, line, cell, sideways));
  };

  const undo = (): void => {
    const last = past.at(-1);
    if (!last) return;
    past = past.slice(0, -1);
    line = last;
    ahead = [];
    frame().stage.dataset['stuck'] = '';
    frame().say('');
    sound.drop();
    keep();
    show();
  };

  const help = (): void => {
    const found = hint(level, line);
    const back = found.line.length < line.length;
    if (back) {
      change(found.line);
      commit();
    }
    ahead = found.next;
    show();
    feel.pick(view.square(end()));
    frame().say(back ? 'That way was a dead end. I took it back.' : 'Follow the dots.');
  };

  const solve = (): void => {
    const path = solution(level, line) ?? level.path;
    let same = 0;
    while (same < line.length && line[same] === path[same]) same++;
    if (same < line.length) press(at(path, same - 1));
    for (const cell of path.slice(line.length)) press(cell);
  };

  const layout = (): void => {
    const { stage } = frame();
    measured = `${stage.clientWidth} ${stage.clientHeight}`;
    view = new View(stage, level);
    show();
  };

  return {
    info,
    levels,
    lessons: [
      {
        id: 'basics',
        title: 'One line',
        text: 'Drag from the flame and light every square once. Slide back if you get stuck.',
        art: lessonArt(false),
        from: 1,
      },
      {
        id: 'candle',
        title: 'The candle',
        text: 'Your line has to end on the candle.',
        art: lessonArt(true),
        from: CANDLE_FROM,
      },
    ],
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: help },
    ],
    start: (n, saved) => {
      level = levels.get(n);
      const state = read(saved, level);
      line = state?.line ?? [startOf(level)];
      past = state?.past ?? [];
      before = null;
      ahead = [];
      forget?.();
      forget ??= listen(frame().stage, {
        view: () => view,
        press,
        over,
        end: commit,
        head: end,
      });
      frame().stage.dataset['stuck'] = '';
      if (n <= 2 && line.length === 1)
        frame().say(n === 1 ? 'Drag from the flame.' : 'Only the squares count, not the gaps.');
      frame().sub(' ');
      layout();
      arrive(frame().stage.querySelectorAll<SVGElement>('.bf-tile'), 14);
    },
    resize: () => {
      const { stage } = frame();
      if (measured === `${stage.clientWidth} ${stage.clientHeight}`) return;
      forget?.();
      commit();
      layout();
    },
    solve,
  };
}

const levels = new EndlessLevels([], generator, new LevelWorker<Level>('blockfill'));
void Frame.open((frame) => oneLine(frame, levels));
