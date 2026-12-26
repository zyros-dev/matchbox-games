import { Frame, type Rules } from '../../components/frame.ts';
import { feel } from '../../feel/feel.ts';
import { buzz } from '../../feel/haptics.ts';
import { rush, sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { generator } from './generate.ts';
import { nearest } from './geometry.ts';
import { info } from './info.ts';
import { lesson } from './lesson.ts';
import { Play } from './play.ts';
import { isFree, type Board } from './rules.ts';
import { fresh, read } from './save.ts';
import { View } from './view.ts';
import './arrows.css';

const PRAISE_AT = 5;

function arrows(frame: () => Frame, levels: LevelSource<Board>): Rules {
  let play = new Play({ w: 1, h: 1, arrows: [] }, fresh());
  let view: View | null = null;
  let finger: number | null = null;
  let held: number | null = null;
  let streak = 0;
  let listening = false;
  let sightOn = false;

  const build = (): void => {
    finger = held = null;
    view?.build(play.board, play);
  };

  const depart = (id: number, won: boolean): void => {
    const e = view?.arrow(id)?.querySelector('.head');
    if (e) {
      const box = e.getBoundingClientRect();
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      frame().sparks.burst({ ...at, count: 8, colors: EMBERS, speed: 150, size: 6 });
    }
    view?.leave(id);
    rush(0.3, 500, 1500, 0.12);
    sound.note(streak);
    buzz(12);
    streak++;
    frame().progress(play.part);
    if (streak % PRAISE_AT === 0 && !won && view) {
      if (e) frame().praise(e, streak === PRAISE_AT ? 'Sharp eyes!' : 'On a roll!');
    }
    if (won) frame().win(play.matches === 3 ? 'All three matches kept' : `${play.matches} of 3 matches kept`);
  };

  const fire = (id: number): void => {
    if (frame().over || !view || view.isBusy(id) || play.gone.has(id)) return;
    view.calm();
    frame().say('');
    const outcome = play.fire(id);
    frame().save(play.state);
    if (outcome.kind === 'left') {
      depart(id, outcome.won);
      return;
    }
    streak = 0;
    view.bump(id, outcome.block.by, outcome.block.clear);
    view.matches(play.matches);
    sound.no();
    buzz(30);
    frame().say(outcome.cost ? 'Something is in the way.' : 'Still in the way.');
    if (outcome.lost) frame().lose('Out of matches', 'Tap an arrow only when its way out is clear.');
  };

  const under = (e: PointerEvent): number | null => {
    if (!view) return null;
    return nearest(view.grid, view.spot(e.clientX, e.clientY), play.gone, (id) => isFree(play.board, play.gone, id));
  };

  const hold = (id: number | null): void => {
    if (id === held) return;
    held = id;
    view?.hold(id, sightOn);
    if (id !== null) feel.over();
  };

  const listen = (stage: HTMLElement): void => {
    stage.addEventListener('pointerdown', (e) => {
      if (finger !== null || e.button !== 0 || frame().over) return;
      finger = e.pointerId;
      buzz(8);
      hold(under(e));
    });
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerId === finger) hold(under(e));
    });
    const release = (e: PointerEvent): void => {
      if (e.pointerId !== finger) return;
      finger = null;
      const id = held;
      hold(null);
      if (id !== null && e.type === 'pointerup') fire(id);
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
  };

  const hint = (): void => {
    const id = play.next();
    if (id === undefined || !view) return;
    view.calm();
    view.hint(id);
    sound.pick();
    frame().say('This one has a clear way out.');
  };

  return {
    info,
    levels,
    lessons: [lesson],
    tools: [{ id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint }],
    options: [
      {
        id: 'sight',
        label: 'Line ahead',
        change: (on) => {
          sightOn = on;
        },
      },
    ],
    start: (level, saved) => {
      const { stage } = frame();
      const board = levels.get(level);
      play = new Play(board, read(saved, board) ?? fresh());
      streak = 0;
      view ??= new View(stage);
      if (!listening) {
        listen(stage);
        listening = true;
      }
      build();
      frame().progress(play.part);
      if (level === 1) frame().say('Tap an arrow with a clear way out.');
    },
    resize: build,
    solve: async () => {
      while (!frame().over) {
        const id = play.next();
        if (id === undefined) return;
        fire(id);
        await new Promise((r) => setTimeout(r, 5));
      }
    },
  };
}

const levels = new EndlessLevels([], generator, new LevelWorker<Board>('arrows'));
void Frame.open((frame) => arrows(frame, levels));
